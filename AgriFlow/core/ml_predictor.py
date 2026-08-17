"""
AgriFlow ML Predictor
=====================
Full time-series ML pipeline for commodity price prediction.

Strategy
--------
1. Fetch all available historical data for a commodity from MongoDB.
2. Filter out Sundays (APMCs closed — no valid trading data).
3. Engineer features: price lags, rolling stats, arrival, day/month.
4. Train 5 models with TimeSeriesSplit cross-validation.
5. Select winner per commodity by lowest mean RMSE.
6. Predict next trading day price + direction + confidence.
7. Cache trained models in memory to avoid re-training per request.
"""

import math
import warnings
from datetime import datetime, timedelta

warnings.filterwarnings('ignore')

# ── Lazy-import scikit-learn so startup is never delayed ─────────────────────
def _sklearn():
    from sklearn.linear_model import Ridge, ElasticNet, HuberRegressor
    from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
    from sklearn.model_selection import TimeSeriesSplit
    from sklearn.preprocessing import StandardScaler
    from sklearn.pipeline import Pipeline
    import numpy as np
    return (Ridge, ElasticNet, HuberRegressor, RandomForestRegressor,
            GradientBoostingRegressor, TimeSeriesSplit, StandardScaler, Pipeline, np)

try:
    _sklearn()
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False

# ── Constants ────────────────────────────────────────────────────────────────
HISTORY_DAYS   = 30    # calendar-day lookback window (fast & focused)
MIN_RECORDS    = 6     # minimum non-Sunday trading records needed
LAG_DAYS       = [1, 3, 5, 7]
ROLL_WINDOWS   = [3, 5, 7]
N_SPLITS       = 3     # TimeSeriesSplit folds

# ── In-memory cache:  cache_key -> result dict ───────────────────────────────
_cache: dict = {}


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _is_sunday(date_str: str) -> bool:
    """Return True if YYYY-MM-DD is a Sunday (weekday == 6)."""
    try:
        return datetime.strptime(date_str, '%Y-%m-%d').weekday() == 6
    except Exception:
        return False


def _fetch_history(commodity_name: str, latest_date_str: str) -> list:
    """
    Fetch trading records from MongoDB for the past HISTORY_DAYS calendar days.
    Returns sorted-ascending list of { date, avg_price, total_arrival },
    with Sundays and zero-price days removed.
    """
    from core import mongodb_client

    start_str = (
        datetime.strptime(latest_date_str, '%Y-%m-%d') - timedelta(days=HISTORY_DAYS)
    ).strftime('%Y-%m-%d')

    raw = mongodb_client.get_historical_data_range(
        start_str, latest_date_str, commodity_name=commodity_name
    )

    # Exclude Sundays and zero/missing prices
    clean = [
        r for r in raw
        if not _is_sunday(r['date']) and float(r.get('avg_price', 0)) > 0
    ]
    clean.sort(key=lambda r: r['date'])
    return clean


def _build_features(records: list) -> tuple:
    """
    Build (X, y) from sorted daily records.
    Each row in X predicts the NEXT day's price (y[i] = price[i+1]).
    Features: price lags, rolling mean/std, arrival, price spread, seasonality.
    """
    prices   = [float(r['avg_price'])            for r in records]
    arrivals = [float(r.get('total_arrival', 0)) for r in records]
    dates    = [r['date']                        for r in records]

    max_lag = max(LAG_DAYS + ROLL_WINDOWS)
    X, y = [], []

    for i in range(max_lag, len(records) - 1):
        row = []

        # ── Lag features ─────────────────────────────────────────────────────
        for lag in LAG_DAYS:
            row.append(prices[i - lag])

        # ── Rolling mean ─────────────────────────────────────────────────────
        for w in ROLL_WINDOWS:
            win = prices[i - w + 1: i + 1]
            row.append(sum(win) / len(win))

        # ── Rolling std (volatility) ──────────────────────────────────────────
        for w in ROLL_WINDOWS:
            win = prices[i - w + 1: i + 1]
            mu  = sum(win) / len(win)
            row.append(math.sqrt(sum((p - mu) ** 2 for p in win) / len(win)))

        # ── Supply signal ─────────────────────────────────────────────────────
        row.append(arrivals[i])
        row.append(arrivals[i - 1] if i >= 1 else arrivals[i])

        # ── Price momentum (7-day) ────────────────────────────────────────────
        row.append(prices[i] - prices[i - 7])

        # ── Seasonality ───────────────────────────────────────────────────────
        try:
            d = datetime.strptime(dates[i], '%Y-%m-%d')
            row.append(d.weekday())   # 0=Mon … 5=Sat (no Sunday in data)
            row.append(d.month)
        except Exception:
            row.append(0)
            row.append(1)

        X.append(row)
        y.append(prices[i + 1])

    return X, y


def _last_feature_row(records: list):
    """Build the single feature row for 'today' to predict tomorrow."""
    prices   = [float(r['avg_price'])            for r in records]
    arrivals = [float(r.get('total_arrival', 0)) for r in records]
    dates    = [r['date']                        for r in records]

    i = len(records) - 1
    max_lag = max(LAG_DAYS + ROLL_WINDOWS)

    if i < max_lag:
        return None

    row = []

    for lag in LAG_DAYS:
        row.append(prices[i - lag])

    for w in ROLL_WINDOWS:
        win = prices[i - w + 1: i + 1]
        row.append(sum(win) / len(win))

    for w in ROLL_WINDOWS:
        win = prices[i - w + 1: i + 1]
        mu  = sum(win) / len(win)
        row.append(math.sqrt(sum((p - mu) ** 2 for p in win) / len(win)))

    row.append(arrivals[i])
    row.append(arrivals[i - 1] if i >= 1 else arrivals[i])
    row.append(prices[i] - prices[i - 7])

    try:
        d = datetime.strptime(dates[i], '%Y-%m-%d')
        row.append(d.weekday())
        row.append(d.month)
    except Exception:
        row.append(0)
        row.append(1)

    return row


def _rmse(actual, predicted) -> float:
    n = len(actual)
    if n == 0:
        return float('inf')
    return math.sqrt(sum((a - p) ** 2 for a, p in zip(actual, predicted)) / n)


def _make_candidate(name: str, sk: tuple):
    """Return a fresh unfitted model/pipeline for the given name."""
    Ridge, ElasticNet, HuberRegressor, RandomForestRegressor, \
        GradientBoostingRegressor, TimeSeriesSplit, StandardScaler, Pipeline, np = sk
    m = {
        'Ridge':
            Pipeline([('s', StandardScaler()), ('m', Ridge(alpha=1.0))]),
        'ElasticNet':
            Pipeline([('s', StandardScaler()), ('m', ElasticNet(alpha=0.5, l1_ratio=0.5, max_iter=2000))]),
        'Huber':
            Pipeline([('s', StandardScaler()), ('m', HuberRegressor(epsilon=1.35, max_iter=400))]),
        'RandomForest':
            RandomForestRegressor(n_estimators=60, max_depth=3, min_samples_leaf=3, random_state=42),
        'GradientBoosting':
            GradientBoostingRegressor(n_estimators=60, max_depth=2, min_samples_leaf=3,
                                      learning_rate=0.08, random_state=42),
    }
    return m[name]


def _train_and_select(X: list, y: list) -> dict:
    """
    Run TimeSeriesSplit CV for all 5 candidates.
    Refit the winner on all data.
    Returns { model, name, rmse, all_scores }.
    """
    sk  = _sklearn()
    np  = sk[-1]
    TimeSeriesSplit = sk[5]

    Xn = np.array(X)
    yn = np.array(y)

    tscv   = TimeSeriesSplit(n_splits=min(N_SPLITS, max(2, len(Xn) // 3)))
    scores = {}

    for name in ('Ridge', 'ElasticNet', 'Huber', 'RandomForest', 'GradientBoosting'):
        fold_errors = []
        for tr, vl in tscv.split(Xn):
            Xtr, Xvl = Xn[tr], Xn[vl]
            ytr, yvl = yn[tr], yn[vl]
            if len(Xtr) < 3 or len(Xvl) < 1:
                continue
            try:
                m = _make_candidate(name, sk)
                m.fit(Xtr, ytr)
                fold_errors.append(_rmse(yvl.tolist(), m.predict(Xvl).tolist()))
            except Exception:
                continue
        if fold_errors:
            scores[name] = sum(fold_errors) / len(fold_errors)

    best_name = min(scores, key=scores.get) if scores else 'Ridge'
    best_rmse = scores.get(best_name, float('inf'))

    # Retrain best model on full data
    best_model = _make_candidate(best_name, sk)
    best_model.fit(Xn, yn)

    return {'model': best_model, 'name': best_name, 'rmse': best_rmse, 'all_scores': scores}


# ─────────────────────────────────────────────────────────────────────────────
# Public API
# ─────────────────────────────────────────────────────────────────────────────

def predict_next_price(commodity_name: str, latest_date_str: str = None) -> dict:
    """
    Predict the next trading-day modal price for a commodity.

    Returns:
        predicted_price  (float | None)
        current_price    (float | None)
        change_pct       (float | None)
        direction        'up' | 'down' | 'neutral'
        confidence       float  0-100
        model_name       str | None
        rmse             float | None
        data_points      int
        error            str | None
    """
    if not SKLEARN_AVAILABLE:
        return {
            'predicted_price': None, 'current_price': None, 'change_pct': None,
            'direction': 'neutral', 'confidence': 0.0, 'model_name': None,
            'rmse': None, 'data_points': 0,
            'error': 'scikit-learn not installed. Run: pip install scikit-learn',
        }

    from core import mongodb_client

    if not latest_date_str:
        latest_date_str = mongodb_client.get_latest_date()

    cache_key = f'{commodity_name}::{latest_date_str}'
    if cache_key in _cache:
        return _cache[cache_key]

    def _store(result):
        _cache[cache_key] = result
        return result

    # 1. Fetch history (Sundays already stripped)
    records = _fetch_history(commodity_name, latest_date_str)

    if len(records) < MIN_RECORDS:
        return _store({
            'predicted_price': None,
            'current_price':   round(float(records[-1]['avg_price']), 0) if records else None,
            'change_pct':      None,
            'direction':       'neutral',
            'confidence':      0.0,
            'model_name':      None,
            'rmse':            None,
            'data_points':     len(records),
            'error':           f'Only {len(records)} trading days of history (need {MIN_RECORDS}+)',
        })

    # 2. Build features
    X, y = _build_features(records)

    if len(X) < 4:
        return _store({
            'predicted_price': None,
            'current_price':   round(float(records[-1]['avg_price']), 0),
            'change_pct':      None,
            'direction':       'neutral',
            'confidence':      0.0,
            'model_name':      None,
            'rmse':            None,
            'data_points':     len(records),
            'error':           'Not enough windowed rows for CV',
        })

    # 3. Train & select best model
    try:
        trained = _train_and_select(X, y)
    except Exception as e:
        return _store({
            'predicted_price': None, 'current_price': round(float(records[-1]['avg_price']), 0),
            'change_pct': None, 'direction': 'neutral', 'confidence': 0.0,
            'model_name': None, 'rmse': None, 'data_points': len(records),
            'error': str(e),
        })

    # 4. Build today's feature row → predict tomorrow
    last_row = _last_feature_row(records)
    if last_row is None:
        return _store({'error': 'Cannot build feature row', 'predicted_price': None,
                       'direction': 'neutral', 'confidence': 0.0, 'data_points': len(records)})

    import numpy as np
    raw_pred     = float(trained['model'].predict(np.array([last_row]))[0])
    pred_price   = max(round(raw_pred, 0), 0.0)
    current_price = round(float(records[-1]['avg_price']), 0)

    change_pct = round((pred_price - current_price) / current_price * 100, 2) if current_price else 0.0

    # Direction: ±0.75% threshold (noise floor)
    if change_pct > 0.75:
        direction = 'up'
    elif change_pct < -0.75:
        direction = 'down'
    else:
        direction = 'neutral'

    # Confidence: lower RMSE relative to historical price range = higher confidence
    prices      = [float(r['avg_price']) for r in records]
    price_range = max(prices) - min(prices)
    if price_range > 0 and trained['rmse'] < float('inf'):
        confidence = max(0.0, min(100.0, (1.0 - trained['rmse'] / price_range) * 100))
    else:
        confidence = 50.0

    return _store({
        'predicted_price': pred_price,
        'current_price':   current_price,
        'change_pct':      change_pct,
        'direction':       direction,
        'confidence':      round(confidence, 1),
        'model_name':      trained['name'],
        'rmse':            round(trained['rmse'], 2) if trained['rmse'] < float('inf') else None,
        'data_points':     len(records),
        'error':           None,
    })


def get_bullish_and_bearish_predictions(latest_date_str: str = None, top_n: int = 5) -> dict:
    """
    Evaluates active commodities in parallel and separates them into:
    - bullish: top commodities predicted to INCREASE in price (↑)
    - bearish: top commodities predicted to DECREASE in price (↓)
    """
    from core import mongodb_client
    from concurrent.futures import ThreadPoolExecutor, as_completed

    if not latest_date_str:
        latest_date_str = mongodb_client.get_latest_date()

    daily_data = mongodb_client.get_daily_data(latest_date_str)
    all_comms = [c for c in daily_data.get('all_commodities', []) if c.get('total_arrival', 0) > 0]

    # Evaluate top 25 active commodities for comprehensive bullish/bearish ranking
    candidates = sorted(all_comms, key=lambda c: c.get('total_arrival', 0), reverse=True)[:25]

    def _eval(comm):
        name = comm['name']
        pred = predict_next_price(name, latest_date_str)
        if pred.get('error') or pred.get('predicted_price') is None:
            return None
        return {
            'name':            name,
            'category':        comm.get('category', 'Others'),
            'current_price':   pred['current_price'],
            'predicted_price': pred['predicted_price'],
            'change_pct':      pred['change_pct'],
            'direction':       pred['direction'],
            'confidence':      pred['confidence'],
            'model_name':      pred['model_name'],
        }

    all_results = []
    with ThreadPoolExecutor(max_workers=8) as executor:
        futures = [executor.submit(_eval, c) for c in candidates]
        for f in as_completed(futures):
            res = f.result()
            if res:
                all_results.append(res)

    # 1. Bullish predictions (direction == 'up' or change_pct > 0), sorted by change_pct descending
    bullish_list = [r for r in all_results if r['direction'] == 'up' or r['change_pct'] > 0]
    bullish_list.sort(key=lambda x: (x['change_pct'], x['confidence']), reverse=True)

    # Fallback if no strict bullish items found
    if not bullish_list:
        bullish_list = sorted(all_results, key=lambda x: x['change_pct'], reverse=True)[:top_n]
    else:
        bullish_list = bullish_list[:top_n]

    # 2. Bearish predictions (direction == 'down' or change_pct < 0), sorted by change_pct ascending
    bearish_list = [r for r in all_results if r['direction'] == 'down' or r['change_pct'] < 0]
    bearish_list.sort(key=lambda x: (x['change_pct'], -x['confidence']))

    # Fallback if no strict bearish items found
    if not bearish_list:
        bearish_list = sorted(all_results, key=lambda x: x['change_pct'])[:top_n]
    else:
        bearish_list = bearish_list[:top_n]

    return {
        'bullish': bullish_list,
        'bearish': bearish_list,
    }


def get_best_commodities(latest_date_str: str = None, top_n: int = 5) -> list:
    """Backward-compatible helper returning top bullish predictions."""
    res = get_bullish_and_bearish_predictions(latest_date_str, top_n)
    return res.get('bullish', [])



def clear_cache():
    """Invalidate all cached predictions (call after data sync)."""
    global _cache
    _cache = {}
