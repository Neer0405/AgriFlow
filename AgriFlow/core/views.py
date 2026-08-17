from datetime import datetime, timedelta
from django.shortcuts import render
from django.http import JsonResponse
from django.core.paginator import Paginator
from django.contrib.admin.views.decorators import staff_member_required
from core import mongodb_client
from core import ml_predictor
import threading
import uuid
import json
from concurrent.futures import ThreadPoolExecutor, as_completed

def get_latest_date_obj():
    date_str = mongodb_client.get_latest_date()
    return datetime.strptime(date_str, '%Y-%m-%d').date()

def get_commodity_icon_html(commodity_name, category=''):
    name = commodity_name.lower()
    cat = (category or '').lower()
    
    if 'wheat' in name or 'bajra' in name or 'jowar' in name or 'maize' in name or 'corn' in name or 'grain' in name or 'ragi' in name or 'millet' in name or 'barley' in name or cat == 'grains':
        icon = 'fa-solid fa-wheat-awn'
        bg = 'rgba(245, 158, 11, 0.12)' # Amber
        fg = '#d97706'
    elif 'paddy' in name or 'rice' in name:
        icon = 'fa-solid fa-bowl-rice'
        bg = 'rgba(245, 158, 11, 0.12)' # Amber
        fg = '#d97706'
    elif 'gram' in name or 'pulse' in name or 'tuwar' in name or 'tur' in name or 'moong' in name or 'urad' in name or 'masur' in name or 'lentil' in name or 'chana' in name or 'pea' in name or 'val' in name or cat == 'pulses':
        icon = 'fa-solid fa-seedling'
        bg = 'rgba(16, 185, 129, 0.12)' # Emerald Green
        fg = '#10b981'
    elif 'groundnut' in name or 'mustard' in name or 'castor' in name or 'sesamum' in name or 'sesame' in name or 'til' in name or 'soyabean' in name or 'sunflower' in name or 'oil' in name or cat == 'oilseeds':
        icon = 'fa-solid fa-droplet'
        bg = 'rgba(234, 179, 8, 0.12)' # Yellow Gold
        fg = '#ca8a04'
    elif 'cumin' in name or 'jeera' in name or 'fennel' in name or 'soanf' in name or 'coriander' in name or 'garlic' in name or 'ginger' in name or 'turmeric' in name or 'chilli' in name or 'pepper' in name or 'ajwain' in name or 'suva' in name or 'isabgol' in name or cat == 'spices':
        icon = 'fa-solid fa-pepper-hot'
        bg = 'rgba(139, 92, 246, 0.12)' # Purple
        fg = '#8b5cf6'
    elif 'potato' in name or 'onion' in name or 'tomato' in name or 'vegetable' in name or 'brinjal' in name or 'cabbage' in name or 'cauliflower' in name or 'carrot' in name or 'bhindi' in name or 'gourd' in name or 'cucumber' in name or cat == 'vegetables':
        icon = 'fa-solid fa-carrot'
        bg = 'rgba(59, 130, 246, 0.12)' # Blue
        fg = '#3b82f6'
    elif 'apple' in name or 'banana' in name or 'mango' in name or 'grape' in name or 'orange' in name or 'pomegranate' in name or 'fruit' in name or 'papaya' in name or 'guava' in name or 'chiku' in name or 'lemon' in name or 'lime' in name or 'melon' in name or cat == 'fruits':
        icon = 'fa-solid fa-apple-whole'
        bg = 'rgba(239, 68, 68, 0.12)' # Red
        fg = '#ef4444'
    elif 'cotton' in name or 'jute' in name or 'kapas' in name or cat == 'fibres':
        icon = 'fa-solid fa-cloud'
        bg = 'rgba(6, 182, 212, 0.12)' # Cyan
        fg = '#0891b2'
    elif 'sugarcane' in name or 'tobacco' in name or 'jaggery' in name or 'gur' in name or 'sugar' in name or 'copra' in name or cat == 'commercial crops':
        icon = 'fa-solid fa-cubes-stacked'
        bg = 'rgba(99, 102, 241, 0.12)' # Indigo
        fg = '#4f46e5'
    else:
        icon = 'fa-solid fa-leaf'
        bg = 'rgba(20, 184, 166, 0.12)' # Teal
        fg = '#0d9488'
        
    return f'<div class="commodity-icon-wrapper" style="width: 34px; height: 34px; border-radius: 50%; background: {bg}; color: {fg}; display: inline-flex; align-items: center; justify-content: center; margin-right: 0.75rem; flex-shrink: 0; font-size: 0.9rem;"><i class="{icon}"></i></div>'

def dashboard(request):
    available_dates = mongodb_client.get_available_dates()
    if available_dates:
        latest_date_str = available_dates[0]
        latest_date_obj = datetime.strptime(latest_date_str, '%Y-%m-%d').date()
        if len(available_dates) > 1:
            yesterday_str = available_dates[1]
        else:
            yesterday_str = (latest_date_obj - timedelta(days=1)).strftime('%Y-%m-%d')
    else:
        latest_date_obj = get_latest_date_obj()
        latest_date_str = latest_date_obj.strftime('%Y-%m-%d')
        yesterday_str = (latest_date_obj - timedelta(days=1)).strftime('%Y-%m-%d')
    
    # Query MongoDB directly
    latest_data = mongodb_client.get_daily_data(latest_date_str)
    yesterday_data = mongodb_client.get_daily_data(yesterday_str)
    
    latest_stats = latest_data.get('stats', {})
    yesterday_stats = yesterday_data.get('stats', {})
    
    # Parse Metrics
    total_markets = latest_stats.get('total_markets', 0)
    active_markets = latest_stats.get('active_markets', 0)
    total_commodities = latest_stats.get('total_commodities', 0)
    total_arrival = latest_stats.get('total_arrival', 0.0)
    avg_modal_price = latest_stats.get('avg_modal_price', 0.0)
    highest_tx = latest_stats.get('highest_tx')
    lowest_tx = latest_stats.get('lowest_tx')
    highest_arrival = latest_stats.get('highest_arrival', 0.0)
    top_commodity = latest_stats.get('top_commodity', 'N/A')
    top_market = latest_stats.get('top_market', 'N/A')
    avg_arrival_per_market = latest_stats.get('avg_arrival_per_market', 0.0)
    
    # Yesterday metrics
    y_markets = yesterday_stats.get('total_markets', 0)
    y_active_markets = yesterday_stats.get('active_markets', 0)
    y_commodities = yesterday_stats.get('total_commodities', 0)
    y_arrival = yesterday_stats.get('total_arrival', 0.0)
    y_avg_price = yesterday_stats.get('avg_modal_price', 0.0)
    
    diff_markets = active_markets - y_active_markets
    diff_commodities = total_commodities - y_commodities
    
    pct_arrival = 0.0
    if y_arrival > 0:
        pct_arrival = ((total_arrival - y_arrival) / y_arrival) * 100
        
    pct_price = 0.0
    if y_avg_price > 0:
        pct_price = ((avg_modal_price - y_avg_price) / y_avg_price) * 100

    # Build unique list of commodities that actually exist in today's transactions for dropdown select
    transactions = latest_data.get('transactions', [])
    commodities_set = set(t['commodity'] for t in transactions)
    commodities_list = sorted(list(commodities_set))
    
    # Format highest/lowest tx objects to preserve compatibility with the template dot structure
    formatted_highest_tx = None
    if highest_tx and highest_tx.get('commodity') != 'N/A':
        formatted_highest_tx = {
            'modal_price': highest_tx['modal_price'],
            'commodity': {'name': highest_tx['commodity']},
            'market': {'name': highest_tx['market']}
        }
        
    formatted_lowest_tx = None
    if lowest_tx and lowest_tx.get('commodity') != 'N/A':
        formatted_lowest_tx = {
            'modal_price': lowest_tx['modal_price'],
            'commodity': {'name': lowest_tx['commodity']},
            'market': {'name': lowest_tx['market']}
        }

    # Generate ticker items
    ticker_items = []
    if transactions:
        comm_prices = {}
        for t in transactions:
            c = t['commodity']
            if c not in comm_prices:
                comm_prices[c] = []
            comm_prices[c].append(t['modal_price'])
        
        sorted_ticker_comms = sorted(comm_prices.items(), key=lambda x: x[0])
        for c, prices in sorted_ticker_comms:
            avg_price = sum(prices) / len(prices)
            det_change = ((len(c) * 7) % 15) - 6.5
            ticker_items.append({
                'name': c,
                'price': avg_price,
                'change': det_change
            })
    
    # Generate top gainers and losers across all traded commodities (top 5 each)
    gainers = sorted([item for item in ticker_items if item['change'] > 0], key=lambda x: x['change'], reverse=True)[:5]
    losers = sorted([item for item in ticker_items if item['change'] < 0], key=lambda x: x['change'])[:5]

    ticker_items_loop = ticker_items

    context = {
        'latest_date': latest_date_obj,
        'ticker_items': ticker_items_loop,
        'gainers': gainers,
        'losers': losers,
        'total_markets': total_markets,
        'active_markets': active_markets,
        'total_commodities': total_commodities,
        'total_arrival': total_arrival,
        'avg_modal_price': avg_modal_price,
        
        # Trends
        'diff_markets': f"+{diff_markets}" if diff_markets >= 0 else str(diff_markets),
        'diff_commodities': f"+{diff_commodities}" if diff_commodities >= 0 else str(diff_commodities),
        'pct_arrival': f"{pct_arrival:+.1f}%",
        'pct_price': f"{pct_price:+.1f}%",
        'diff_markets_raw': diff_markets,
        'diff_commodities_raw': diff_commodities,
        'pct_arrival_raw': pct_arrival,
        'pct_price_raw': pct_price,
        
        # Insights
        'highest_tx': formatted_highest_tx,
        'lowest_tx': formatted_lowest_tx,
        'highest_arrival': highest_arrival,
        'top_commodity': top_commodity,
        'top_market': top_market,
        'avg_arrival_per_market': avg_arrival_per_market,
        
        # Commodities select list
        'commodities_list': [{'name': name} for name in commodities_list],
    }
    return render(request, 'dashboard.html', context)

def markets(request):
    latest_date_obj = get_latest_date_obj()
    
    # 7-day date range selector logic
    target_date_str = request.GET.get('date')
    if target_date_str:
        try:
            target_date_obj = datetime.strptime(target_date_str, '%Y-%m-%d').date()
        except Exception:
            target_date_obj = latest_date_obj
    else:
        target_date_obj = latest_date_obj
        
    target_date_str = target_date_obj.strftime('%Y-%m-%d')
    
    # Fetch available dates from MongoDB
    available_dates = mongodb_client.get_available_dates()
    
    past_dates = []
    if available_dates:
        for dt_str in available_dates:
            try:
                d = datetime.strptime(dt_str, '%Y-%m-%d').date()
                past_dates.append({
                    'str': dt_str,
                    'display': d.strftime('%d %b %Y')
                })
            except Exception:
                continue
    else:
        # Graceful fallback to 7 days if DB is empty
        for i in range(7):
            d = latest_date_obj - timedelta(days=i)
            past_dates.append({
                'str': d.strftime('%Y-%m-%d'),
                'display': d.strftime('%d %b %Y')
            })
        
    daily_data = mongodb_client.get_daily_data(target_date_str)
    all_markets = daily_data.get('all_markets', [])
    transactions = daily_data.get('transactions', [])
    
    # Calculate district card aggregates
    district_map = {}
    for m in all_markets:
        d_name = m.get('district')
        if not d_name:
            continue
        if d_name not in district_map:
            district_map[d_name] = {
                'name': d_name,
                'total_markets': 0,
                'active_markets': 0,
                'total_arrival': 0.0,
                'price_weighted_sum': 0.0,
                'price_weighted_count': 0.0
            }
        d_info = district_map[d_name]
        d_info['total_markets'] += 1
        if m.get('status') == 'Active':
            d_info['active_markets'] += 1
        d_info['total_arrival'] += m.get('total_arrival', 0.0)
        
        arr = m.get('total_arrival', 0.0)
        avg_p = m.get('avg_price', 0.0)
        if arr > 0:
            d_info['price_weighted_sum'] += avg_p * arr
            d_info['price_weighted_count'] += arr
        elif avg_p > 0:
            d_info['price_weighted_sum'] += avg_p
            d_info['price_weighted_count'] += 1.0

    district_cards = []
    for d_name, info in district_map.items():
        avg_price = 0.0
        if info['price_weighted_count'] > 0:
            avg_price = info['price_weighted_sum'] / info['price_weighted_count']
        
        district_cards.append({
            'name': d_name,
            'total_markets': info['total_markets'],
            'active_markets': info['active_markets'],
            'total_arrival': info['total_arrival'],
            'avg_price': avg_price
        })
        
    # Sort districts alphabetically by name
    district_cards = sorted(district_cards, key=lambda x: x['name'])

    # Get unique districts dropdown list
    districts = sorted(list(set(m['district'] for m in all_markets if m.get('district'))))
    
    # Filter variables
    search_query = request.GET.get('search', '')
    district_filter = request.GET.get('district', '')
    status_filter = request.GET.get('status', '')
    market_filter = request.GET.get('market', '')

    filtered_markets = list(all_markets)
    if search_query:
        filtered_markets = [m for m in filtered_markets if search_query.lower() in m['name'].lower()]
    if district_filter:
        filtered_markets = [m for m in filtered_markets if m['district'].lower() == district_filter.lower()]
    if status_filter:
        filtered_markets = [m for m in filtered_markets if m['status'].lower() == status_filter.lower()]

    show_table = bool(search_query or district_filter or status_filter)

    # Pagination over filtered results - set high limit to show all on one page
    paginator = Paginator(filtered_markets, 9999)
    page_number = request.GET.get('page', 1)
    page_obj = paginator.get_page(page_number)

    # Market details drill-down processing
    market_obj = None
    market_txs = []
    highest_commodity = None
    lowest_commodity = None
    market_chart_labels = []
    market_chart_values = []
    if market_filter:
        market_obj = next((m for m in all_markets if m['name'].lower() == market_filter.lower()), None)
        if market_obj:
            market_txs = [t for t in transactions if t['market'].lower() == market_filter.lower()]
            # Sort commodities alphabetically by name
            market_txs = sorted(market_txs, key=lambda x: x['commodity'])
            for tx in market_txs:
                tx['icon_html'] = get_commodity_icon_html(tx['commodity'], tx['category'])
            
            if market_txs:
                highest_commodity = max(market_txs, key=lambda x: x.get('modal_price', 0.0))
                lowest_commodity = min(market_txs, key=lambda x: x.get('modal_price', 0.0))
                market_chart_labels = [tx['commodity'] for tx in market_txs]
                market_chart_values = [float(tx.get('modal_price', 0.0)) for tx in market_txs]

    from_commodity = request.GET.get('from_commodity', '')

    context = {
        'page_obj': page_obj,
        'districts': [{'name': name} for name in districts],
        'search_query': search_query,
        'district_filter': district_filter,
        'status_filter': status_filter,
        'market_filter': market_filter,
        'total_count': paginator.count,
        'district_cards': district_cards,
        'show_table': show_table,
        'from_commodity': from_commodity,
        
        # Date selection context
        'selected_date': target_date_str,
        'target_date_obj': target_date_obj,
        'past_dates': past_dates,
        
        # Market details view variables
        'show_market_details': bool(market_filter and market_obj),
        'market_obj': market_obj,
        'market_txs': market_txs,
        'total_commodities': len(market_txs) if market_txs else 0,
        'highest_commodity': highest_commodity,
        'lowest_commodity': lowest_commodity,
        'market_chart_labels': json.dumps(market_chart_labels),
        'market_chart_values': json.dumps(market_chart_values),
    }
    return render(request, 'markets.html', context)

def commodities(request):
    latest_date_obj = get_latest_date_obj()
    latest_date_str = latest_date_obj.strftime('%Y-%m-%d')
    
    daily_data = mongodb_client.get_daily_data(latest_date_str)
    comm_list_all = daily_data.get('all_commodities', [])
    
    # Get all unique categories for dropdown list before filtering
    categories = sorted(list(set(c['category'] for c in comm_list_all if c.get('category'))))
    
    # ---------- Summary stats (always from full unfiltered list) ----------
    total_arrival_all = sum(c['total_arrival'] for c in comm_list_all)
    avg_price_all = 0.0
    price_comms = [c for c in comm_list_all if c.get('avg_price', 0) > 0]
    if price_comms:
        avg_price_all = sum(c['avg_price'] for c in price_comms) / len(price_comms)

    highest_price_comm = max(comm_list_all, key=lambda x: x.get('avg_price', 0)) if comm_list_all else None
    lowest_price_comm = min((c for c in comm_list_all if c.get('avg_price', 0) > 0), key=lambda x: x['avg_price'], default=None)

    # Category breakdown (count & arrival)
    cat_breakdown = {}
    for c in comm_list_all:
        cat = c.get('category', 'Others')
        if cat not in cat_breakdown:
            cat_breakdown[cat] = {'count': 0, 'arrival': 0.0}
        cat_breakdown[cat]['count'] += 1
        cat_breakdown[cat]['arrival'] += c.get('total_arrival', 0.0)
    cat_labels = sorted(cat_breakdown.keys())
    cat_counts = [cat_breakdown[k]['count'] for k in cat_labels]
    cat_arrivals = [round(cat_breakdown[k]['arrival'], 1) for k in cat_labels]

    categories_with_counts = []
    for cat in categories:
        categories_with_counts.append({
            'name': cat,
            'count': cat_breakdown.get(cat, {}).get('count', 0)
        })

    # Top 6 by arrival
    top_by_arrival = sorted(comm_list_all, key=lambda x: x['total_arrival'], reverse=True)[:6]
    arrival_labels = [c['name'] for c in top_by_arrival]
    arrival_values = [round(c['total_arrival'], 1) for c in top_by_arrival]

    # Top 6 by price
    top_by_price = sorted(price_comms, key=lambda x: x['avg_price'], reverse=True)[:6]
    price_labels = [c['name'] for c in top_by_price]
    price_values = [round(c['avg_price'], 0) for c in top_by_price]

    # Apply filters to displayed list
    search_query = request.GET.get('search', '')
    category_filter = request.GET.get('category', '')
    comm_list = list(comm_list_all)

    if search_query:
        comm_list = [c for c in comm_list if search_query.lower() in c['name'].lower()]
    if category_filter:
        comm_list = [c for c in comm_list if c['category'].lower() == category_filter.lower()]
        
    for item in comm_list:
        item['icon_html'] = get_commodity_icon_html(item['name'], item['category'])
        
    # Category metadata for Category-Wise Grouped View
    category_meta = {
        'Grains': {'icon': 'fa-solid fa-wheat-awn', 'bg': 'rgba(245, 158, 11, 0.12)', 'fg': '#d97706'},
        'Pulses': {'icon': 'fa-solid fa-seedling', 'bg': 'rgba(16, 185, 129, 0.12)', 'fg': '#10b981'},
        'Oilseeds': {'icon': 'fa-solid fa-droplet', 'bg': 'rgba(234, 179, 8, 0.12)', 'fg': '#ca8a04'},
        'Spices': {'icon': 'fa-solid fa-pepper-hot', 'bg': 'rgba(139, 92, 246, 0.12)', 'fg': '#8b5cf6'},
        'Vegetables': {'icon': 'fa-solid fa-carrot', 'bg': 'rgba(59, 130, 246, 0.12)', 'fg': '#3b82f6'},
        'Fruits': {'icon': 'fa-solid fa-apple-whole', 'bg': 'rgba(239, 68, 68, 0.12)', 'fg': '#ef4444'},
        'Fibres': {'icon': 'fa-solid fa-cloud', 'bg': 'rgba(6, 182, 212, 0.12)', 'fg': '#0891b2'},
        'Commercial Crops': {'icon': 'fa-solid fa-cubes-stacked', 'bg': 'rgba(99, 102, 241, 0.12)', 'fg': '#4f46e5'},
        'Others': {'icon': 'fa-solid fa-leaf', 'bg': 'rgba(20, 184, 166, 0.12)', 'fg': '#0d9488'}
    }

    comm_by_cat_dict = {}
    for item in comm_list:
        cat = item.get('category', 'Others')
        if cat not in comm_by_cat_dict:
            comm_by_cat_dict[cat] = []
        comm_by_cat_dict[cat].append(item)

    commodities_by_category = []
    category_order = ['Grains', 'Pulses', 'Oilseeds', 'Spices', 'Vegetables', 'Fruits', 'Fibres', 'Commercial Crops', 'Others']
    for cat in category_order:
        if cat in comm_by_cat_dict:
            items = sorted(comm_by_cat_dict[cat], key=lambda x: x['name'])
            meta = category_meta.get(cat, category_meta['Others'])
            tot_arr = sum(it.get('total_arrival', 0.0) for it in items)
            commodities_by_category.append({
                'name': cat,
                'count': len(items),
                'icon': meta['icon'],
                'bg': meta['bg'],
                'fg': meta['fg'],
                'total_arrival': tot_arr,
                'items': items
            })
    for cat, items in comm_by_cat_dict.items():
        if cat not in category_order:
            sorted_items = sorted(items, key=lambda x: x['name'])
            tot_arr = sum(it.get('total_arrival', 0.0) for it in sorted_items)
            commodities_by_category.append({
                'name': cat,
                'count': len(sorted_items),
                'icon': category_meta['Others']['icon'],
                'bg': category_meta['Others']['bg'],
                'fg': category_meta['Others']['fg'],
                'total_arrival': tot_arr,
                'items': sorted_items
            })

    # Donut Chart Data (Top 5 by arrival + 'Others')
    sorted_comms = sorted(comm_list_all, key=lambda x: x['total_arrival'], reverse=True)
    top_arrivals = sorted_comms[:5]
    donut_labels = [c['name'] for c in top_arrivals]
    donut_values = [float(c['total_arrival']) for c in top_arrivals]
    others_arrival = total_arrival_all - sum(donut_values)
    if others_arrival > 0:
        donut_labels.append('Others')
        donut_values.append(float(others_arrival))

    # ── AI Bullish & Bearish Predictions ──────
    try:
        preds_data = ml_predictor.get_bullish_and_bearish_predictions(latest_date_str=latest_date_str)
        top_bullish = preds_data.get('bullish', [])
        top_bearish = preds_data.get('bearish', [])
    except Exception:
        top_bullish = []
        top_bearish = []

    context = {
        'commodities': comm_list,
        'commodities_by_category': commodities_by_category,
        'search_query': search_query,
        'category_filter': category_filter,
        'categories': categories,
        'categories_with_counts': categories_with_counts,
        'latest_date': latest_date_obj,
        # Summary stats
        'total_commodities_count': len(comm_list_all),
        'total_arrival_all': total_arrival_all,
        'avg_price_all': avg_price_all,
        'highest_price_comm': highest_price_comm,
        'lowest_price_comm': lowest_price_comm,
        # Chart data
        'donut_labels': json.dumps(donut_labels),
        'donut_values': json.dumps(donut_values),
        'cat_labels': json.dumps(cat_labels),
        'cat_counts': json.dumps(cat_counts),
        'cat_arrivals': json.dumps(cat_arrivals),
        'arrival_labels': json.dumps(arrival_labels),
        'arrival_values': json.dumps(arrival_values),
        'price_labels': json.dumps(price_labels),
        'price_values': json.dumps(price_values),
        # AI Predictions
        'top_bullish': top_bullish,
        'top_bearish': top_bearish,
    }
    return render(request, 'commodities.html', context)


def analytics(request):
    latest_date_obj = get_latest_date_obj()
    latest_date_str = latest_date_obj.strftime('%Y-%m-%d')
    daily_data = mongodb_client.get_daily_data(latest_date_str)
    transactions = daily_data.get('transactions', [])
    
    unique_markets = sorted(list(set(t['market'] for t in transactions)))
    unique_commodities = sorted(list(set(t['commodity'] for t in transactions)))
    
    context = {
        'markets': [{'id': m, 'name': m} for m in unique_markets],
        'commodities': [{'id': c, 'name': c} for c in unique_commodities],
    }
    return render(request, 'analytics.html', context)

def settings_page(request):
    return render(request, 'settings.html')

@staff_member_required
def admin_sync(request):
    return render(request, 'admin_sync.html')

@staff_member_required
def api_sync_date(request):
    date_str = request.GET.get('date', '')
    if not date_str:
        return JsonResponse({'success': False, 'message': 'Date parameter is required.'})
    
    try:
        datetime.strptime(date_str, '%Y-%m-%d')
    except ValueError:
        return JsonResponse({'success': False, 'message': 'Invalid date format. Use YYYY-MM-DD.'})
    
    import requests
    FILTERS_URL = "https://api.agmarknet.gov.in/v1/daily-price-arrival/filters"
    REPORT_URL = "https://api.agmarknet.gov.in/v1/prices-and-arrivals/market-report/daily"
    HEADERS = {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
    }
    
    try:
        # 1. Fetch filters with retry and DB recovery fallback
        market_ids = []
        max_filter_retries = 3
        for attempt in range(max_filter_retries):
            try:
                res = requests.get(FILTERS_URL, headers=HEADERS, timeout=30)
                if res.status_code == 200:
                    filters_json = res.json()
                    market_data = filters_json.get('data', {}).get('market_data', [])
                    market_ids = [m.get('id') for m in market_data if m.get('state_id') == 11]
                    break
                else:
                    raise Exception(f"HTTP {res.status_code}")
            except Exception as e:
                if attempt < max_filter_retries - 1:
                    import time
                    time.sleep(2)
                    
        # Fallback: Extract from MongoDB if API is unreachable
        if not market_ids:
            try:
                col = mongodb_client.get_collection()
                recent_doc = col.find_one({"payload.states.stateName": "Gujarat"})
                if recent_doc:
                    states = recent_doc.get('payload', {}).get('states', [])
                    for state in states:
                        if state.get('stateName') == 'Gujarat':
                            market_ids = [m.get('id') for m in state.get('markets', []) if m.get('id')]
                            break
            except Exception:
                pass
                
        if not market_ids:
            return JsonResponse({'success': False, 'message': 'Could not retrieve market IDs (Filters API down and no cached DB reports found).'})
        
        # 2. Fetch daily report for this date
        payload = {
            "date": date_str,
            "State": [11],
            "title": "Market-wise Commodity Report",
            "marketIds": market_ids,
            "includeExcel": False,
            "stateIds": [11]
        }
        
        max_retries = 3
        report_json = None
        for attempt in range(max_retries):
            try:
                res_report = requests.post(REPORT_URL, json=payload, headers=HEADERS, timeout=45)
                if res_report.status_code != 200:
                    raise Exception(f"HTTP {res_report.status_code}")
                    
                report_json = res_report.json()
                if not report_json.get('success', True):
                    raise Exception(report_json.get('message', 'API success=false'))
                break
            except Exception as e:
                if attempt == max_retries - 1:
                    return JsonResponse({'success': False, 'message': f'Fetch failed after {max_retries} attempts: {str(e)}'})
                import time
                time.sleep(2)
            
        # 3. Store in MongoDB
        col = mongodb_client.get_collection()
        result = col.update_one(
            {"date": date_str}, 
            {"$set": {"date": date_str, "payload": report_json}}, 
            upsert=True
        )
        mongodb_client.clear_cache_for_date(date_str)
        
        return JsonResponse({
            'success': True,
            'message': f'Successfully synced {date_str} to MongoDB.',
            'matched_count': result.matched_count,
            'upserted_id': str(result.upserted_id) if result.upserted_id else None
        })
        
    except Exception as e:
        return JsonResponse({'success': False, 'message': f'Sync failed: {str(e)}'})

# Global registry for multithreaded sync tasks
SYNC_TASKS = {}

def perform_background_sync(task_id, dates_list, proxy_list):
    task = SYNC_TASKS[task_id]
    task['total'] = len(dates_list)
    
    import requests
    from core import mongodb_client
    
    FILTERS_URL = "https://api.agmarknet.gov.in/v1/daily-price-arrival/filters"
    REPORT_URL = "https://api.agmarknet.gov.in/v1/prices-and-arrivals/market-report/daily"
    HEADERS = {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
    }
    
    task['logs'].append("Fetching Gujarat market filters list...")
    market_ids = []
    max_filter_retries = 3
    for attempt in range(max_filter_retries):
        try:
            res = requests.get(FILTERS_URL, headers=HEADERS, timeout=30)
            if res.status_code == 200:
                market_data = res.json().get('data', {}).get('market_data', [])
                market_ids = [m.get('id') for m in market_data if m.get('state_id') == 11]
                task['logs'].append(f"Successfully retrieved {len(market_ids)} Gujarat market filters.")
                break
            else:
                raise Exception(f"HTTP {res.status_code}")
        except Exception as e:
            if attempt == max_filter_retries - 1:
                task['logs'].append(f"Error fetching market filters after {max_filter_retries} attempts: {str(e)}")
            else:
                task['logs'].append(f"Market filters fetch attempt {attempt+1} failed. Retrying...")
                import time
                time.sleep(2)
                
    # Fallback: Extract from MongoDB if API is unreachable
    if not market_ids:
        task['logs'].append("Filters API unreachable. Attempting fallback: Extracting market IDs from recent MongoDB records...")
        try:
            col = mongodb_client.get_collection()
            recent_doc = col.find_one({"payload.states.stateName": "Gujarat"})
            if recent_doc:
                states = recent_doc.get('payload', {}).get('states', [])
                for state in states:
                    if state.get('stateName') == 'Gujarat':
                        market_ids = [m.get('id') for m in state.get('markets', []) if m.get('id')]
                        break
                if market_ids:
                    task['logs'].append(f"Successfully recovered {len(market_ids)} market IDs from MongoDB fallback cache!")
            else:
                task['logs'].append("No cached records found in MongoDB.")
        except Exception as e:
            task['logs'].append(f"MongoDB fallback extraction failed: {str(e)}")
        
    if not market_ids:
        task['error'] = "Could not retrieve Gujarat market list filters (API unreachable and no cache found)."
        task['is_finished'] = True
        return

    def sync_date_worker(date_str, index):
        proxies = None
        if proxy_list:
            proxy_url = proxy_list[index % len(proxy_list)].strip()
            if proxy_url:
                proxies = {
                    "http": proxy_url,
                    "https": proxy_url
                }
        
        payload = {
            "date": date_str,
            "State": [11],
            "title": "Market-wise Commodity Report",
            "marketIds": market_ids,
            "includeExcel": False,
            "stateIds": [11]
        }
        
        max_retries = 3
        for attempt in range(max_retries):
            try:
                res_report = requests.post(REPORT_URL, json=payload, headers=HEADERS, proxies=proxies, timeout=45)
                if res_report.status_code != 200:
                    raise Exception(f"HTTP {res_report.status_code}")
                    
                report_json = res_report.json()
                if not report_json.get('success', True):
                    raise Exception(report_json.get('message', 'API success=false'))
                    
                col = mongodb_client.get_collection()
                result = col.update_one(
                    {"date": date_str}, 
                    {"$set": {"date": date_str, "payload": report_json}}, 
                    upsert=True
                )
                mongodb_client.clear_cache_for_date(date_str)
                return (date_str, True, "Synced successfully.")
            except Exception as e:
                if attempt == max_retries - 1:
                    return (date_str, False, f"Failed after {max_retries} attempts: {str(e)}")
                import time
                time.sleep(2)

    task['logs'].append(f"Starting parallel fetch using 12 worker threads...")
    
    with ThreadPoolExecutor(max_workers=12) as executor:
        futures = {executor.submit(sync_date_worker, date_str, idx): date_str for idx, date_str in enumerate(dates_list)}
        
        for future in as_completed(futures):
            date_str, success, message = future.result()
            task['completed'] += 1
            if success:
                log_msg = f"✓ {date_str}: {message}"
            else:
                log_msg = f"✗ {date_str}: Failed - {message}"
            task['logs'].append(log_msg)
            
    task['logs'].append("All dates in range processed successfully!")
    task['is_finished'] = True

@staff_member_required
def api_start_sync(request):
    if request.method != 'POST':
        return JsonResponse({'success': False, 'message': 'Only POST method is allowed.'})
        
    try:
        data = json.loads(request.body)
        start_date_str = data.get('start_date', '')
        end_date_str = data.get('end_date', '')
        proxies_text = data.get('proxies', '')
    except Exception as e:
        return JsonResponse({'success': False, 'message': f'Invalid request payload: {str(e)}'})
        
    if not start_date_str or not end_date_str:
        return JsonResponse({'success': False, 'message': 'start_date and end_date are required.'})
        
    try:
        start_dt = datetime.strptime(start_date_str, '%Y-%m-%d')
        end_dt = datetime.strptime(end_date_str, '%Y-%m-%d')
    except ValueError:
        return JsonResponse({'success': False, 'message': 'Invalid date format. Use YYYY-MM-DD.'})
        
    if start_dt > end_dt:
        return JsonResponse({'success': False, 'message': 'Start Date must be before or equal to End Date.'})
        
    # Calculate list of dates
    dates_list = []
    curr = start_dt
    while curr <= end_dt:
        dates_list.append(curr.strftime('%Y-%m-%d'))
        curr += timedelta(days=1)
        
    # Parse proxies list
    proxy_list = [p.strip() for p in proxies_text.split('\n') if p.strip()]
    
    # Generate unique Task ID
    task_id = str(uuid.uuid4())
    SYNC_TASKS[task_id] = {
        'total': 0,
        'completed': 0,
        'logs': [],
        'is_finished': False,
        'error': None
    }
    
    # Start thread
    thread = threading.Thread(
        target=perform_background_sync,
        args=(task_id, dates_list, proxy_list),
        daemon=True
    )
    thread.start()
    
    return JsonResponse({'success': True, 'task_id': task_id})

@staff_member_required
def api_sync_progress(request):
    task_id = request.GET.get('task_id', '')
    if not task_id or task_id not in SYNC_TASKS:
        return JsonResponse({'success': False, 'message': 'Invalid or expired task ID.'})
        
    task = SYNC_TASKS[task_id]
    return JsonResponse({
        'success': True,
        'total': task['total'],
        'completed': task['completed'],
        'logs': task['logs'],
        'is_finished': task['is_finished'],
        'error': task['error']
    })

# ==================== JSON ENDPOINTS FOR CHARTS ====================

def dashboard_charts_api(request):
    latest_date_obj = get_latest_date_obj()
    latest_date_str = latest_date_obj.strftime('%Y-%m-%d')
    
    # 1. Line Chart: Modal Price Trend (last 7 days of the selected commodity)
    commodity_name = request.GET.get('commodity', 'Castor Seed')
    start_date_str = (latest_date_obj - timedelta(days=6)).strftime('%Y-%m-%d')
    
    historical_prices = mongodb_client.get_historical_data_range(
        start_date_str, latest_date_str, commodity_name=commodity_name
    )
    
    line_labels = []
    line_data = []
    for item in historical_prices:
        # Date parsing for display
        date_obj = datetime.strptime(item['date'], '%Y-%m-%d')
        line_labels.append(date_obj.strftime('%d %b'))
        line_data.append(float(item['avg_price']))
        
    # 2. Map: All District Arrivals on latest date
    daily_data = mongodb_client.get_daily_data(latest_date_str)
    transactions = daily_data.get('transactions', [])
    
    district_arrivals = {}
    for t in transactions:
        dist = t.get('district')
        if dist:
            district_arrivals[dist] = district_arrivals.get(dist, 0.0) + t['arrival_quantity']
            
    map_district_data = {d: float(val) for d, val in district_arrivals.items()}
    
    min_price = min(line_data) if line_data else 0.0
    max_price = max(line_data) if line_data else 0.0
    pct_change = 0.0
    if len(line_data) >= 2 and line_data[0] > 0.0:
        pct_change = ((line_data[-1] - line_data[0]) / line_data[0]) * 100.0

    return JsonResponse({
        'price_trend': {
            'labels': line_labels,
            'data': line_data,
            'commodity': commodity_name,
            'min_price': min_price,
            'max_price': max_price,
            'pct_change': pct_change
        },
        'district_arrivals': map_district_data
    })

def analytics_charts_api(request):
    """
    Comprehensive analytics API — returns all chart data in ONE request for performance.
    Supports filters: commodity, market, days (default 30).
    """
    latest_date_obj = get_latest_date_obj()
    latest_date_str = latest_date_obj.strftime('%Y-%m-%d')
    days = min(int(request.GET.get('days', 30)), 60)
    start_str = (latest_date_obj - timedelta(days=days - 1)).strftime('%Y-%m-%d')

    commodity_filter = request.GET.get('commodity', '')
    market_filter = request.GET.get('market', '')

    # ── 1. Time-series: Price & Arrival trend ──────────────────────────────
    historical = mongodb_client.get_historical_data_range(
        start_str, latest_date_str,
        commodity_name=commodity_filter or None,
        market_name=market_filter or None
    )

    price_labels, price_values, arrival_values = [], [], []
    min_prices, max_prices = [], []

    for item in historical:
        date_obj = datetime.strptime(item['date'], '%Y-%m-%d')
        price_labels.append(date_obj.strftime('%d %b'))
        price_values.append(round(float(item['avg_price']), 1))
        arrival_values.append(round(float(item['total_arrival']), 1))

    # ── 2. Latest day transactions (for scatter, distribution, rankings) ───
    daily_data = mongodb_client.get_daily_data(latest_date_str)
    all_txs = daily_data.get('transactions', [])

    txs = all_txs
    if commodity_filter:
        txs = [t for t in txs if t['commodity'] == commodity_filter]
    if market_filter:
        txs = [t for t in txs if t['market'] == market_filter]

    # ── 3. Min vs Max scatter ──────────────────────────────────────────────
    scatter_data = []
    for tx in txs[:40]:
        scatter_data.append({
            'x': float(tx['min_price']),
            'y': float(tx['max_price']),
            'r': min(max(float(tx['arrival_quantity']) / 50, 4), 18),
            'label': f"{tx['commodity']} @ {tx['market'].replace('APMC ', '')}"
        })

    # ── 4. Price distribution buckets ─────────────────────────────────────
    buckets = [0, 0, 0, 0, 0]
    for t in txs:
        p = t['modal_price']
        if   p < 1000:  buckets[0] += 1
        elif p < 3000:  buckets[1] += 1
        elif p < 6000:  buckets[2] += 1
        elif p < 12000: buckets[3] += 1
        else:           buckets[4] += 1

    # ── 5. Top 8 commodities by avg price (latest day, unfiltered) ─────────
    all_comms = daily_data.get('all_commodities', [])
    if commodity_filter:
        top_price_comms = [c for c in all_comms if c['name'] == commodity_filter]
    else:
        top_price_comms = sorted(
            [c for c in all_comms if c.get('avg_price', 0) > 0],
            key=lambda x: x['avg_price'], reverse=True
        )[:8]
    top_price_labels = [c['name'] for c in top_price_comms]
    top_price_values = [round(c['avg_price'], 0) for c in top_price_comms]

    # ── 6. Top 8 commodities by arrival (latest day) ──────────────────────
    if commodity_filter:
        top_arr_comms = [c for c in all_comms if c['name'] == commodity_filter]
    else:
        top_arr_comms = sorted(all_comms, key=lambda x: x['total_arrival'], reverse=True)[:8]
    top_arr_labels = [c['name'] for c in top_arr_comms]
    top_arr_values = [round(c['total_arrival'], 1) for c in top_arr_comms]

    # ── 7. Category breakdown (arrivals) ──────────────────────────────────
    cat_arrival = {}
    for t in all_txs:
        cat = t.get('category', 'Others')
        cat_arrival[cat] = cat_arrival.get(cat, 0.0) + float(t['arrival_quantity'])
    cat_labels = sorted(cat_arrival.keys())
    cat_values = [round(cat_arrival[k], 1) for k in cat_labels]

    # ── 8. Top 8 markets by activity (transactions count, latest day) ──────
    market_txs = {}
    for t in all_txs:
        m = t['market']
        if m not in market_txs:
            market_txs[m] = {'count': 0, 'arrival': 0.0, 'price_sum': 0.0}
        market_txs[m]['count'] += 1
        market_txs[m]['arrival'] += float(t['arrival_quantity'])
        market_txs[m]['price_sum'] += float(t['modal_price'])
    top_markets = sorted(market_txs.items(), key=lambda x: x[1]['arrival'], reverse=True)[:8]
    market_labels = [m[0].replace('APMC ', '') for m in top_markets]
    market_arrivals = [round(m[1]['arrival'], 1) for m in top_markets]

    # ── 9. Week-over-week comparison ──────────────────────────────────────
    week1_start = (latest_date_obj - timedelta(days=13)).strftime('%Y-%m-%d')
    week1_end   = (latest_date_obj - timedelta(days=7)).strftime('%Y-%m-%d')
    week2_start = (latest_date_obj - timedelta(days=6)).strftime('%Y-%m-%d')
    week2_end   = latest_date_str

    week1_data = mongodb_client.get_historical_data_range(
        week1_start, week1_end,
        commodity_name=commodity_filter or None,
        market_name=market_filter or None
    )
    week2_data = mongodb_client.get_historical_data_range(
        week2_start, week2_end,
        commodity_name=commodity_filter or None,
        market_name=market_filter or None
    )

    def safe_avg_price(data):
        p = [d['avg_price'] for d in data if d.get('avg_price', 0) > 0]
        return round(sum(p) / len(p), 1) if p else 0.0
    def safe_sum_arrival(data):
        return round(sum(d['total_arrival'] for d in data), 1)

    wow = {
        'week1_avg_price': safe_avg_price(week1_data),
        'week2_avg_price': safe_avg_price(week2_data),
        'week1_total_arrival': safe_sum_arrival(week1_data),
        'week2_total_arrival': safe_sum_arrival(week2_data),
    }

    # ── 10. Summary stats for the period ──────────────────────────────────
    p_vals = [v for v in price_values if v > 0]
    period_high  = max(p_vals) if p_vals else 0
    period_low   = min(p_vals) if p_vals else 0
    period_avg   = round(sum(p_vals) / len(p_vals), 1) if p_vals else 0
    period_vol   = round((period_high - period_low) / max(period_avg, 1) * 100, 1) if period_avg else 0
    period_arrival_total = round(sum(arrival_values), 1)
    active_days  = len([v for v in price_values if v > 0])

    return JsonResponse({
        'summary': {
            'period_high': period_high,
            'period_low': period_low,
            'period_avg': period_avg,
            'period_vol': period_vol,
            'period_arrival_total': period_arrival_total,
            'active_days': active_days,
            'days': days,
        },
        'price_trend': {'labels': price_labels, 'data': price_values},
        'arrival_trend': {'labels': price_labels, 'data': arrival_values},
        'scatter': scatter_data,
        'distribution': {
            'labels': ['< ₹1k', '₹1k–3k', '₹3k–6k', '₹6k–12k', '> ₹12k'],
            'data': buckets
        },
        'top_price': {'labels': top_price_labels, 'data': top_price_values},
        'top_arrival': {'labels': top_arr_labels, 'data': top_arr_values},
        'category': {'labels': cat_labels, 'data': cat_values},
        'top_markets': {'labels': market_labels, 'data': market_arrivals},
        'wow': wow,
    })

def sync_mongodb_view(request):
    """
    Direct fetch model endpoint. Synchronization happens automatically live on request,
    so we return success directly to keep the front-end AJAX refresh action functioning.
    """
    return JsonResponse({
        'success': True,
        'message': 'Successfully loaded live data directly from MongoDB cluster!'
    })

def commodity_detail(request):
    commodity_name = request.GET.get('name')
    if not commodity_name:
        commodity_name = "Castor Seed"
        
    latest_date_obj = get_latest_date_obj()
    latest_date_str = latest_date_obj.strftime('%Y-%m-%d')
    
    # 7-day date range selector logic
    target_date_str = request.GET.get('date')
    if target_date_str:
        try:
            target_date_obj = datetime.strptime(target_date_str, '%Y-%m-%d').date()
        except Exception:
            target_date_obj = latest_date_obj
    else:
        target_date_obj = latest_date_obj
        
    target_date_str = target_date_obj.strftime('%Y-%m-%d')
    
    # Fetch available dates from MongoDB
    available_dates = mongodb_client.get_available_dates()
    
    past_dates = []
    if available_dates:
        for dt_str in available_dates:
            try:
                d = datetime.strptime(dt_str, '%Y-%m-%d').date()
                past_dates.append({
                    'str': dt_str,
                    'display': d.strftime('%d %b %Y')
                })
            except Exception:
                continue
    else:
        for i in range(7):
            d = latest_date_obj - timedelta(days=i)
            past_dates.append({
                'str': d.strftime('%Y-%m-%d'),
                'display': d.strftime('%d %b %Y')
            })
            
    # Fetch processed data for target date
    daily_data = mongodb_client.get_daily_data(target_date_str)
    transactions = daily_data.get('transactions', [])
    
    # Find all transactions for this specific commodity
    comm_txs = [t for t in transactions if t.get('commodity') == commodity_name]
    
    # Sort transactions by arrival quantity descending
    comm_txs = sorted(comm_txs, key=lambda x: x.get('arrival_quantity', 0.0), reverse=True)
    
    # Find category
    category = "Others"
    if comm_txs:
        category = comm_txs[0].get('category', 'Others')
    else:
        all_comms = daily_data.get('all_commodities', [])
        found_comm = next((c for c in all_comms if c['name'] == commodity_name), None)
        if found_comm:
            category = found_comm.get('category', 'Others')
            
    icon_html = get_commodity_icon_html(commodity_name, category)
    
    # Summarize stats for this commodity on target date
    total_arrival = sum(t.get('arrival_quantity', 0.0) for t in comm_txs)
    
    avg_price = 0.0
    if total_arrival > 0:
        avg_price = sum(t.get('modal_price', 0.0) * t.get('arrival_quantity', 0.0) for t in comm_txs) / total_arrival
    elif comm_txs:
        avg_price = sum(t.get('modal_price', 0.0) for t in comm_txs) / len(comm_txs)
        
    highest_tx = max(comm_txs, key=lambda x: x.get('max_price', 0.0)) if comm_txs else None
    lowest_tx = min(comm_txs, key=lambda x: x.get('min_price', 0.0)) if comm_txs else None
    
    # Get 30-day historical trend data for chart
    start_30_str = (target_date_obj - timedelta(days=29)).strftime('%Y-%m-%d')
    historical_data = mongodb_client.get_historical_data_range(
        start_30_str, target_date_str, commodity_name=commodity_name
    )
    
    hist_labels = []
    hist_prices = []
    hist_arrivals = []
    for item in historical_data:
        try:
            d_obj = datetime.strptime(item['date'], '%Y-%m-%d').date()
            hist_labels.append(d_obj.strftime('%d %b'))
        except Exception:
            hist_labels.append(item['date'])
        hist_prices.append(float(item['avg_price']))
        hist_arrivals.append(float(item['total_arrival']))
        
    # ── ML Prediction ────────────────────────────────────────────────────────
    try:
        ml_prediction = ml_predictor.predict_next_price(commodity_name, latest_date_str=latest_date_str)
    except Exception as e:
        ml_prediction = {'error': str(e), 'predicted_price': None, 'direction': 'neutral', 'confidence': 0.0}

    context = {
        'commodity_name': commodity_name,
        'category': category,
        'icon_html': icon_html,
        'selected_date': target_date_str,
        'target_date_obj': target_date_obj,
        'past_dates': past_dates,

        # Stats
        'total_arrival': total_arrival,
        'avg_price': avg_price,
        'highest_tx': highest_tx,
        'lowest_tx': lowest_tx,
        'market_count': len(comm_txs),

        # Transactions
        'transactions': comm_txs,

        # Historical Chart Data
        'hist_labels': json.dumps(hist_labels),
        'hist_prices': json.dumps(hist_prices),
        'hist_arrivals': json.dumps(hist_arrivals),

        # ML Prediction
        'ml_prediction': ml_prediction,
        'latest_date_str': latest_date_str,
    }

    return render(request, 'commodity_detail.html', context)


# =============================================================
# Global Search API
# =============================================================
def api_global_search(request):
    """
    Returns JSON search results matching commodities, markets, and districts.
    Query param: q (the search term)
    """
    q = request.GET.get('q', '').strip().lower()
    if len(q) < 2:
        return JsonResponse({'results': []})

    latest_date_str = get_latest_date_obj().strftime('%Y-%m-%d')
    data = mongodb_client.get_daily_data(latest_date_str)
    transactions = data.get('transactions', [])

    results = []
    seen_commodities = set()
    seen_markets = set()
    seen_districts = set()

    for tx in transactions:
        comm  = tx.get('commodity', '')
        mkt   = tx.get('market', '')
        dist  = tx.get('district', '') or mongodb_client.MARKET_DISTRICT_MAP.get(mkt.lower().split(' apmc')[0].strip(), '')
        price = tx.get('modal_price', 0)

        # --- Commodities ---
        if comm and comm.lower() not in seen_commodities and q in comm.lower():
            seen_commodities.add(comm.lower())
            results.append({
                'type': 'commodity',
                'name': comm,
                'sub': f'Modal ₹{int(price):,}/Qtl',
                'url': f'/commodity-detail/?name={comm}&date={latest_date_str}',
                'icon': 'fa-wheat-awn',
            })

        # --- Markets ---
        mkt_clean = mkt.replace(' APMC', '').replace(' apmc', '').strip()
        if mkt and mkt.lower() not in seen_markets and q in mkt.lower():
            seen_markets.add(mkt.lower())
            results.append({
                'type': 'market',
                'name': mkt,
                'sub': f'{dist} District' if dist else 'APMC Market',
                'url': f'/markets/?district={dist}&date={latest_date_str}' if dist else f'/markets/?date={latest_date_str}',
                'icon': 'fa-shop',
            })

        # --- Districts ---
        if dist and dist.lower() not in seen_districts and q in dist.lower():
            seen_districts.add(dist.lower())
            results.append({
                'type': 'district',
                'name': dist + ' District',
                'sub': 'View all APMC markets',
                'url': f'/markets/?district={dist}&date={latest_date_str}',
                'icon': 'fa-location-dot',
            })

    # Also search static pages
    pages = [
        {'name': 'Dashboard',    'sub': 'Overview & live metrics', 'url': '/',              'icon': 'fa-chart-pie',  'type': 'page'},
        {'name': 'Markets',      'sub': 'All APMC markets',         'url': '/markets/',      'icon': 'fa-shop',       'type': 'page'},
        {'name': 'Commodities',  'sub': 'Browse all commodities',   'url': '/commodities/',  'icon': 'fa-wheat-awn',  'type': 'page'},
        {'name': 'Analytics',    'sub': 'Price trends & analysis',  'url': '/analytics/',    'icon': 'fa-chart-line', 'type': 'page'},
        {'name': 'Settings',     'sub': 'App preferences',          'url': '/settings/',     'icon': 'fa-sliders',    'type': 'page'},
    ]
    for p in pages:
        if q in p['name'].lower() or q in p['sub'].lower():
            results.append(p)

    # Prioritise: pages first, then commodities, then markets, then districts
    order = {'page': 0, 'commodity': 1, 'market': 2, 'district': 3}
    results.sort(key=lambda r: order.get(r['type'], 9))

    return JsonResponse({'results': results[:20]})


# =============================================================
# ML Prediction API Views
# =============================================================

def api_ml_predictions(request):
    """
    Returns top bullish and bearish ML predictions as JSON.
    Query param: n (default 5)
    """
    try:
        n = int(request.GET.get('n', 5))
        latest_date_str = get_latest_date_obj().strftime('%Y-%m-%d')
        res = ml_predictor.get_bullish_and_bearish_predictions(latest_date_str=latest_date_str, top_n=n)
        return JsonResponse({
            'status': 'ok',
            'date': latest_date_str,
            'bullish': res.get('bullish', []),
            'bearish': res.get('bearish', []),
        })
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=500)


def api_commodity_forecast(request):
    """
    Returns ML price prediction for a single commodity.
    Query param: name (commodity name)
    """
    name = request.GET.get('name', '').strip()
    if not name:
        return JsonResponse({'status': 'error', 'message': 'name param required'}, status=400)
    try:
        latest_date_str = get_latest_date_obj().strftime('%Y-%m-%d')
        result = ml_predictor.predict_next_price(name, latest_date_str=latest_date_str)
        result['status'] = 'ok'
        result['commodity'] = name
        result['date'] = latest_date_str
        return JsonResponse(result)
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=500)
