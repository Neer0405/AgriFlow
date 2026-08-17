// -------------------------------------------------------------
// AgriFlow Javascript Core — v2.0 Premium
// -------------------------------------------------------------

document.addEventListener('DOMContentLoaded', function () {
    // Language & Weight Unit Toggles (Set state first)
    initI18n();

    // Page charts
    initDashboardCharts();
    initAnalyticsCharts();
    initCommodityDonutChart();
    initMarketCommoditiesChart();

    // v2.0 Premium features
    initLiveClock();
    initDarkMode();
    initSearchOverlay();
    initSidebarStatus();
    initCountUpAnimations();
    initTableSort();
    initAnimateIn();

    // Sync button
    initSyncButton();
});

/* =============================================================
   Live Clock
   ============================================================= */
function initLiveClock() {
    const el = document.getElementById('clockTime');
    if (!el) return;
    function tick() {
        const now = new Date();
        const h = String(now.getHours()).padStart(2, '0');
        const m = String(now.getMinutes()).padStart(2, '0');
        const s = String(now.getSeconds()).padStart(2, '0');
        el.textContent = h + ':' + m + ':' + s;
    }
    tick();
    setInterval(tick, 1000);
}

/* =============================================================
   Dark Mode & Theme Management
   ============================================================= */
window.agriCharts = window.agriCharts || [];

function registerChart(chart) {
    if (!chart) return;
    if (!window.agriCharts.includes(chart)) {
        window.agriCharts.push(chart);
    }
    if (chart.data && chart.data.labels && !chart._rawOriginalLabels) {
        chart._rawOriginalLabels = [...chart.data.labels];
    }
    if (chart.data && chart.data.datasets) {
        chart.data.datasets.forEach(ds => {
            if (ds.label && !ds._rawLabel) ds._rawLabel = ds.label;
        });
    }
    if (currentLang === 'gu') {
        translateSingleChart(chart, 'gu');
    }
}

function translateSingleChart(chart, lang) {
    if (!chart || !chart.data) return;
    if (!chart._rawOriginalLabels && chart.data.labels) {
        chart._rawOriginalLabels = [...chart.data.labels];
    }
    if (chart._rawOriginalLabels) {
        chart.data.labels = chart._rawOriginalLabels.map(lbl => translateText(lbl, lang));
    }
    if (chart.data.datasets) {
        chart.data.datasets.forEach(ds => {
            if (ds.label && !ds._rawLabel) ds._rawLabel = ds.label;
            if (ds._rawLabel) {
                ds.label = translateText(ds._rawLabel, lang);
            }
        });
    }
    chart.update();
}

function updateAllChartTranslations(lang) {
    if (!window.agriCharts) return;
    window.agriCharts.forEach(chart => {
        try {
            translateSingleChart(chart, lang);
        } catch (e) {}
    });
}

function updateAllChartThemes(isDark) {
    const gridColor = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)';
    const tickColor = isDark ? 'rgba(255,255,255,0.65)' : '#64748b';
    if (!window.agriCharts) return;
    window.agriCharts.forEach(chart => {
        try {
            if (chart.options && chart.options.scales) {
                Object.values(chart.options.scales).forEach(scale => {
                    if (scale.grid) scale.grid.color = gridColor;
                    if (scale.ticks) scale.ticks.color = tickColor;
                });
            }
            chart.update();
        } catch (e) {}
    });
}

function setDarkMode(on) {
    if (typeof on === 'undefined') {
        on = !document.body.classList.contains('dark-theme') && !document.documentElement.classList.contains('dark-theme');
    }
    document.documentElement.classList.toggle('dark-theme', on);
    document.body.classList.toggle('dark-theme', on);
    localStorage.setItem('agriflow_dark', on ? 'true' : 'false');

    const headerBtn = document.getElementById('headerDarkModeBtn');
    if (headerBtn) {
        const icon = headerBtn.querySelector('i');
        if (icon) icon.className = on ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
        headerBtn.style.borderColor = on ? 'var(--warning)' : 'var(--border-color)';
        headerBtn.style.color = on ? 'var(--warning)' : 'var(--text-primary)';
    }

    const pageToggle = document.getElementById('darkModeTogglePage');
    if (pageToggle) pageToggle.checked = on;

    const mainToggle = document.getElementById('darkModeToggle');
    if (mainToggle) mainToggle.checked = on;

    updateAllChartThemes(on);
}

function initDarkMode() {
    const isDark = localStorage.getItem('agriflow_dark') === 'true';
    if (isDark) {
        document.documentElement.classList.add('dark-theme');
        document.body.classList.add('dark-theme');
    }
    setDarkMode(isDark);

    const toggle = document.getElementById('darkModeToggle');
    if (toggle) {
        toggle.checked = isDark;
        toggle.addEventListener('change', function () {
            setDarkMode(toggle.checked);
        });
    }
    const pageToggle = document.getElementById('darkModeTogglePage');
    if (pageToggle) {
        pageToggle.checked = isDark;
        pageToggle.addEventListener('change', function () {
            setDarkMode(pageToggle.checked);
        });
    }
}

/* =============================================================
   Global Search Overlay — backend-powered
   ============================================================= */
const TYPE_CONFIG = {
    commodity: { label: 'Commodity', color: '#10b981', bg: 'rgba(16,185,129,0.1)', icon: 'fa-wheat-awn' },
    market:    { label: 'Market',    color: '#3b82f6', bg: 'rgba(59,130,246,0.1)',  icon: 'fa-shop' },
    district:  { label: 'District',  color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', icon: 'fa-location-dot' },
    page:      { label: 'Page',      color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)', icon: 'fa-compass' },
};

function openSearch() {
    const overlay = document.getElementById('searchOverlay');
    if (!overlay) return;
    overlay.classList.add('active');
    setTimeout(function() {
        const inp = document.getElementById('globalSearchInput');
        if (inp) { inp.focus(); inp.select(); }
    }, 80);
}

function closeSearch() {
    const overlay = document.getElementById('searchOverlay');
    if (overlay) overlay.classList.remove('active');
}

function closeSearchOnBackdrop(e) {
    if (e.target.id === 'searchOverlay') closeSearch();
}

function renderSearchHint() {
    return '<div class="search-no-results" id="searchHint">' +
        '<i class="fa-solid fa-magnifying-glass" style="font-size:1.5rem;color:var(--text-muted);display:block;margin-bottom:0.6rem;"></i>' +
        '<strong style="display:block;margin-bottom:0.3rem;font-size:0.9rem;">Search everything</strong>' +
        '<span style="font-size:0.78rem;color:var(--text-muted);">Commodities · Markets · Districts · Pages</span>' +
        '</div>';
}

function renderSearchLoading() {
    return '<div class="search-no-results">' +
        '<i class="fa-solid fa-circle-notch fa-spin" style="font-size:1.5rem;color:var(--primary);display:block;margin-bottom:0.5rem;"></i>' +
        '<span style="font-size:0.85rem;color:var(--text-secondary);">Searching...</span>' +
        '</div>';
}

function renderSearchResults(results, q) {
    if (!results.length) {
        return '<div class="search-no-results">' +
            '<i class="fa-regular fa-face-sad-tear" style="font-size:1.5rem;color:var(--text-muted);display:block;margin-bottom:0.5rem;"></i>' +
            'No results for <strong>"' + q + '"</strong></div>';
    }

    // Group by type
    const groups = {};
    results.forEach(function(r) {
        if (!groups[r.type]) groups[r.type] = [];
        groups[r.type].push(r);
    });

    const typeOrder = ['page', 'commodity', 'market', 'district'];
    let html = '';

    typeOrder.forEach(function(type) {
        if (!groups[type]) return;
        const cfg = TYPE_CONFIG[type] || TYPE_CONFIG.page;
        html += '<div class="search-result-group">' + cfg.label + 's</div>';
        groups[type].forEach(function(r) {
            const iconCfg = TYPE_CONFIG[r.type] || cfg;
            html += '<a class="search-result-item" href="' + r.url + '" onclick="closeSearch()">' +
                '<div class="search-result-icon" style="background:' + iconCfg.bg + ';color:' + iconCfg.color + ';">' +
                    '<i class="fa-solid ' + (r.icon || iconCfg.icon) + '"></i>' +
                '</div>' +
                '<div style="flex:1;min-width:0;">' +
                    '<div class="search-result-text">' + r.name + '</div>' +
                    '<div class="search-result-sub">' + (r.sub || '') + '</div>' +
                '</div>' +
                '<span style="font-size:0.62rem;font-weight:700;padding:0.15rem 0.45rem;border-radius:4px;background:' + iconCfg.bg + ';color:' + iconCfg.color + ';white-space:nowrap;">' +
                    iconCfg.label +
                '</span>' +
            '</a>';
        });
    });

    return html;
}

function initSearchOverlay() {
    // Keyboard shortcut Ctrl+K / Escape
    document.addEventListener('keydown', function (e) {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); openSearch(); }
        if (e.key === 'Escape') closeSearch();
    });

    const input   = document.getElementById('globalSearchInput');
    const results = document.getElementById('searchResults');
    if (!input || !results) return;

    results.innerHTML = renderSearchHint();

    let debounceTimer = null;

    input.addEventListener('input', function () {
        const q = this.value.trim();
        clearTimeout(debounceTimer);

        if (q.length < 2) {
            results.innerHTML = renderSearchHint();
            return;
        }

        results.innerHTML = renderSearchLoading();

        debounceTimer = setTimeout(function() {
            fetch('/api/search/?q=' + encodeURIComponent(q))
                .then(function(r) { return r.json(); })
                .then(function(data) {
                    results.innerHTML = renderSearchResults(data.results || [], q);
                })
                .catch(function() {
                    results.innerHTML = '<div class="search-no-results">Search unavailable.</div>';
                });
        }, 280);
    });

    // Clear input on open so user can type fresh
    const headerTrigger = document.getElementById('headerSearchTrigger');
    if (headerTrigger) {
        headerTrigger.addEventListener('click', function() {
            openSearch();
        });
    }
}


/* =============================================================
   Sidebar Live Status
   ============================================================= */
function initSidebarStatus() {
    const sidebarActive = document.getElementById('sidebarActiveMarkets');
    const sidebarUpdate = document.getElementById('sidebarLastUpdate');

    if (sidebarActive) {
        const allMetrics = document.querySelectorAll('.metric-value');
        if (allMetrics.length) {
            const raw = allMetrics[0].textContent.replace(/[^\d]/g, '');
            sidebarActive.textContent = raw || '—';
        }
    }

    if (sidebarUpdate) {
        const dateBadge = document.querySelector('.date-badge');
        if (dateBadge) {
            const txt = dateBadge.textContent.trim().replace(/\s+/g,' ');
            const parts = txt.split(' ');
            sidebarUpdate.textContent = (parts.slice(-3).join(' ')) || '—';
        } else {
            const now = new Date();
            const mo = now.toLocaleString('en', { month: 'short' });
            sidebarUpdate.textContent = now.getDate() + ' ' + mo;
        }
    }
}

/* =============================================================
   Count-Up Animation for Metric Values
   ============================================================= */
function initCountUpAnimations() {
    document.querySelectorAll('.metric-value').forEach(function(el) {
        const text = el.textContent.trim();
        const num = parseFloat(text.replace(/[^0-9.]/g, ''));
        if (isNaN(num) || num === 0) return;
        const isPrice = text.includes('₹');
        const isDecimal = text.includes('.');
        const duration = 900;
        const steps = 45;
        let step = 0;
        const original = text;
        const timer = setInterval(function() {
            step++;
            const progress = step / steps;
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = num * eased;
            if (isPrice) {
                el.textContent = '₹' + Math.round(current).toLocaleString('en-IN');
            } else if (isDecimal) {
                el.textContent = current.toFixed(1);
            } else {
                el.textContent = Math.round(current).toLocaleString();
            }
            if (step >= steps) {
                clearInterval(timer);
                el.textContent = original;
            }
        }, duration / steps);
    });
}

/* =============================================================
   Table Sorting
   ============================================================= */
function initTableSort() {
    document.querySelectorAll('.sortable-header').forEach(function(th) {
        th.addEventListener('click', function () {
            const table = th.closest('table');
            if (!table) return;
            const colIdx = Array.from(th.parentElement.children).indexOf(th);
            const tbody = table.querySelector('tbody');
            if (!tbody) return;
            const rows = Array.from(tbody.querySelectorAll('tr'));
            const isAsc = th.classList.contains('sort-asc');
            table.querySelectorAll('.sortable-header').forEach(function(h) {
                h.classList.remove('sort-asc', 'sort-desc');
            });
            rows.sort(function(a, b) {
                const aText = (a.children[colIdx] ? a.children[colIdx].textContent : '').replace(/[₹,]/g, '').trim();
                const bText = (b.children[colIdx] ? b.children[colIdx].textContent : '').replace(/[₹,]/g, '').trim();
                const aNum = parseFloat(aText);
                const bNum = parseFloat(bText);
                if (!isNaN(aNum) && !isNaN(bNum)) return isAsc ? bNum - aNum : aNum - bNum;
                return isAsc ? bText.localeCompare(aText) : aText.localeCompare(bText);
            });
            th.classList.add(isAsc ? 'sort-desc' : 'sort-asc');
            rows.forEach(function(r) { tbody.appendChild(r); });
        });
    });
}

/* =============================================================
   Entrance Animations
   ============================================================= */
function initAnimateIn() {
    const elements = document.querySelectorAll('.metric-card, .chart-card, .insight-card, .district-card, .settings-card');
    elements.forEach(function(el, i) {
        el.classList.add('animate-in');
        el.style.animationDelay = (0.04 * (i % 10)) + 's';
    });
}



// Color getters based on current theme state
function getTextColor() {
    return '#64748b';
}

function getGridColor() {
    return '#e2e8f0';
}

// Gujarat District Heatmap Variables
let gujaratMap;
let mapMarkersGroup;

const districtCoords = {
    'Ahmedabad': [23.0225, 72.5714],
    'Amreli': [21.6032, 71.2223],
    'Anand': [22.5645, 72.9289],
    'Aravalli': [23.5419, 73.1350],
    'Banaskantha': [24.2697, 72.1793],
    'Bharuch': [21.7051, 72.9959],
    'Bhavnagar': [21.7645, 72.1519],
    'Botad': [22.1705, 71.6684],
    'Chhota Udaipur': [22.3106, 74.0089],
    'Dahod': [22.8373, 74.2494],
    'Dang': [20.7964, 73.6880],
    'Devbhoomi Dwarka': [22.2471, 68.9686],
    'Gandhinagar': [23.2156, 72.6369],
    'Gir Somnath': [20.9159, 70.3630],
    'Jamnagar': [22.4707, 70.0577],
    'Junagadh': [21.5222, 70.4579],
    'Kheda': [22.7526, 72.6841],
    'Kutch': [23.7337, 69.8597],
    'Mahisagar': [23.1655, 73.7278],
    'Mehsana': [23.5880, 72.3693],
    'Morbi': [22.8122, 70.8236],
    'Narmada': [21.8711, 73.5029],
    'Navsari': [20.9467, 72.9520],
    'Panchmahal': [22.7578, 73.6183],
    'Patan': [23.8493, 72.1266],
    'Porbandar': [21.6417, 69.6093],
    'Rajkot': [22.3039, 70.8022],
    'Sabarkantha': [23.7236, 72.9080],
    'Surat': [21.1702, 72.8311],
    'Surendranagar': [22.7284, 71.6370],
    'Tapi': [21.1147, 73.3857],
    'Vadodara': [22.3072, 73.1812],
    'Valsad': [20.5993, 72.9342]
};

/* =============================================================
   Dashboard Page Charts (7-day Price Trend + Top 10 Arrivals)
   ============================================================= */
function initDashboardCharts() {
    const priceTrendCtx = document.getElementById('modalPriceTrend');
    const mapContainer = document.getElementById('gujaratMap');
    if (!priceTrendCtx || !mapContainer) return;

    // Initialize Map if not already initialized
    if (!gujaratMap) {
        gujaratMap = L.map('gujaratMap', {
            attributionControl: false, // disable Leaflet attribution logo/link
            zoomControl: false,       // disable zoom buttons
            scrollWheelZoom: false,   // disable scroll zoom
            doubleClickZoom: false,   // disable double-click zoom
            dragging: false,          // disable dragging/panning
            boxZoom: false,           // disable box zoom
            keyboard: false,          // disable keyboard navigation
            touchZoom: false,         // disable touch zoom
            zoomSnap: 0.1,            // enable fractional zoom sizing
            zoomDelta: 0.1
        }).setView([22.3, 71.8], 7.3); // Center of Gujarat
        if (gujaratMap.attributionControl) {
            gujaratMap.attributionControl.remove();
        }
    }

    const commoditySelect = document.getElementById('commoditySelect');

    // Fetch and populate charts
    function loadData() {
        const commodity = commoditySelect ? commoditySelect.value : 'Castor Seed';
        fetch(`/api/dashboard-charts/?commodity=${encodeURIComponent(commodity)}`)
            .then(res => res.json())
            .then(data => {
                renderPriceTrendChart(data.price_trend);
                renderGujaratMap(data.district_arrivals);
            });
    }

    if (commoditySelect) {
        commoditySelect.addEventListener('change', loadData);
    }

    loadData();
}

function renderPriceTrendChart(trendData) {
    if (!trendData) return;
    window._lastTrendData = trendData;

    const canvas = document.getElementById('modalPriceTrend');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    if (window.priceTrendChart) {
        window.priceTrendChart.destroy();
    }

    // Update Stats elements
    const maxVal = trendData.max_price !== undefined ? trendData.max_price : 0;
    const minVal = trendData.min_price !== undefined ? trendData.min_price : 0;
    const changeVal = trendData.pct_change !== undefined ? trendData.pct_change : 0;

    const maxEl = document.getElementById('trendMaxPrice');
    const minEl = document.getElementById('trendMinPrice');
    const changeEl = document.getElementById('trendChangePct');

    const divisor = currentUnit === '20kg' ? 5 : 1;
    const unitStr = currentUnit === '20kg' ? (currentLang === 'gu' ? '/20 કિગ્રા' : '/20kg') : (currentLang === 'gu' ? '/ક્વિ' : '/Qtl');

    if (maxEl) maxEl.innerText = '₹' + Math.round(maxVal / divisor).toLocaleString('en-IN') + unitStr;
    if (minEl) minEl.innerText = '₹' + Math.round(minVal / divisor).toLocaleString('en-IN') + unitStr;
    if (changeEl) {
        changeEl.innerText = (changeVal >= 0 ? '+' : '') + changeVal.toFixed(1) + '%';
        if (changeVal > 0) {
            changeEl.style.color = 'var(--primary)';
        } else if (changeVal < 0) {
            changeEl.style.color = 'var(--danger)';
        } else {
            changeEl.style.color = 'var(--text-secondary)';
        }
    }

    // Gradient filling for line
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, 'rgba(16, 185, 129, 0.3)');
    gradient.addColorStop(1, 'rgba(16, 185, 129, 0.0)');

    const displayLabels = (trendData.labels || []).map(l => translateText(l, currentLang));

    window.priceTrendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: displayLabels,
            datasets: [{
                label: currentLang === 'gu' ? 'મોડલ ભાવ' : 'Modal Price',
                data: trendData.data,
                borderColor: '#10b981',
                borderWidth: 3,
                backgroundColor: gradient,
                fill: true,
                tension: 0.35,
                pointBackgroundColor: '#10b981',
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    padding: 12,
                    cornerRadius: 8,
                    font: { family: 'Inter' },
                    callbacks: {
                        label: function(context) {
                            const d = currentUnit === '20kg' ? 5 : 1;
                            const val = Math.round(context.parsed.y / d);
                            const titleStr = currentLang === 'gu' ? 'મોડલ ભાવ: ₹' : 'Modal Price: ₹';
                            const uStr = currentUnit === '20kg' ? (currentLang === 'gu' ? '/20 કિગ્રા' : '/20kg') : (currentLang === 'gu' ? '/ક્વિ' : '/Qtl');
                            return `${titleStr}${val.toLocaleString('en-IN')}${uStr}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: getGridColor(), borderDash: [5, 5] },
                    ticks: { color: getTextColor(), font: { family: 'Inter', size: 10 } }
                },
                y: {
                    grid: { color: getGridColor(), borderDash: [5, 5] },
                    ticks: {
                        color: getTextColor(),
                        font: { family: 'Inter', size: 10 },
                        callback: function(value) {
                            const d = currentUnit === '20kg' ? 5 : 1;
                            const val = Math.round(value / d);
                            return '₹' + val.toLocaleString('en-IN');
                        }
                    }
                }
            }
        }
    });
    window.priceTrendChart._rawLabels = trendData.labels;
}

function normalizeDistrictName(name) {
    if (!name) return '';
    let n = name.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
    if (n === 'ahmadabad') return 'ahmedabad';
    if (n === 'banaskantha' || n === 'banas_kantha') return 'banaskantha';
    if (n === 'sabarkantha' || n === 'sabar_kantha') return 'sabarkantha';
    if (n === 'panchmahals' || n === 'panchmahal') return 'panchmahal';
    if (n === 'dohad') return 'dahod';
    if (n === 'kachchh' || n === 'raanofkachchh') return 'kutch';
    if (n === 'thedangs' || n === 'dang' || n === 'dangs') return 'dangs';
    if (n === 'girsomnath') return 'girsomnath';
    if (n === 'devbhoomidwarka' || n === 'devbhumidwarka' || n === 'dwarka') return 'devbhumidwarka';
    if (n === 'chotaudaipur' || n === 'chhotaudepur' || n === 'chhotaudaipur') return 'chhotaudepur';
    if (n === 'mahesana' || n === 'mehsana') return 'mehsana';
    return n;
}

let geoJsonLayer;

function renderGujaratMap(districtArrivals) {
    if (!gujaratMap) return;
    
    // Clear previous geojson layer
    if (geoJsonLayer) {
        gujaratMap.removeLayer(geoJsonLayer);
    }

    // Find max arrival value to scale colors
    let maxArrival = 0;
    for (const dist in districtArrivals) {
        if (districtArrivals[dist] > maxArrival) {
            maxArrival = districtArrivals[dist];
        }
    }
    if (maxArrival === 0) maxArrival = 1.0;

    // Heatmap colors: soft translucent mint-green base for 0 arrivals, transitioning to deep emerald
    function getDistrictColor(arrivalsVal) {
        if (arrivalsVal === 0) return '#d1fae5'; // light theme primary-light mint
        const ratio = arrivalsVal / maxArrival;
        if (ratio > 0.75) return '#064e3b'; // Very High (Deep Forest Green)
        if (ratio > 0.50) return '#059669'; // High
        if (ratio > 0.25) return '#10b981'; // Medium
        return '#34d399'; // Low (Mint Green)
    }

    // Load boundaries from local static GeoJSON file
    fetch('/static/js/gujarat.geojson')
        .then(res => res.json())
        .then(geoJsonData => {
            geoJsonLayer = L.geoJSON(geoJsonData, {
                style: function (feature) {
                    const rawName = feature.properties.dtname || feature.properties.NAME_2 || feature.properties.district || feature.properties.NAME;
                    const normName = normalizeDistrictName(rawName);
                    
                    let arrivalsVal = 0;
                    for (const key in districtArrivals) {
                        if (normalizeDistrictName(key) === normName) {
                            arrivalsVal = districtArrivals[key];
                            break;
                        }
                    }

                    return {
                        fillColor: getDistrictColor(arrivalsVal),
                        weight: 1.0, // thinner boundaries
                        opacity: 1,
                        color: '#ffffff', // white boundary line
                        fillOpacity: 0.85
                    };
                },
                onEachFeature: function (feature, layer) {
                    const rawName = feature.properties.dtname || feature.properties.NAME_2 || feature.properties.district || feature.properties.NAME;
                    const normName = normalizeDistrictName(rawName);
                    
                    let displayName = rawName;
                    let arrivalsVal = 0;
                    for (const key in districtArrivals) {
                        if (normalizeDistrictName(key) === normName) {
                            displayName = key;
                            arrivalsVal = districtArrivals[key];
                            break;
                        }
                    }

                    const translatedDistrict = translateText(displayName, currentLang);
                    const arrivalsLabel = currentLang === 'gu' ? 'આવક:' : 'Arrivals:';
                    const popupContent = `
                        <div style="font-family: 'Outfit', sans-serif; font-size: 0.85rem; line-height: 1.4;">
                            <h4 style="margin: 0 0 0.35rem 0; font-size: 0.95rem; font-weight: 700; color: #0f172a;">${translatedDistrict}</h4>
                            <div style="display: flex; justify-content: space-between; gap: 1rem;">
                                <span style="color: #64748b;">${arrivalsLabel}</span>
                                <strong style="color: #10b981;">${arrivalsVal.toFixed(2)} MT</strong>
                            </div>
                        </div>
                    `;

                    layer.bindTooltip(popupContent, {
                        sticky: true,
                        direction: 'auto',
                        opacity: 0.98,
                        className: 'premium-tooltip'
                    });

                    layer.on({
                        mouseover: function (e) {
                            layer.setStyle({
                                fillOpacity: 0.95,
                                weight: 3.0, // thicker border highlight
                                color: '#047857' // deep contrast outline
                            });
                        },
                        mouseout: function (e) {
                            layer.setStyle({
                                fillOpacity: 0.85,
                                weight: 1.0,
                                color: '#ffffff'
                            });
                        }
                    });
                }
            }).addTo(gujaratMap);

            // Auto-adjust map zoom and bounds to fit the state boundaries perfectly
            if (geoJsonLayer) {
                gujaratMap.fitBounds(geoJsonLayer.getBounds(), { padding: [15, 15] });
            }
        })
        .catch(err => console.error("Error rendering GeoJSON choropleth:", err));

    // Invalidate map size to ensure container alignments are correct
    setTimeout(() => {
        if (gujaratMap) {
            gujaratMap.invalidateSize();
        }
    }, 200);
}

/* =============================================================
   Commodities Donut Chart
   ============================================================= */
function initCommodityDonutChart() {
    const donutCtx = document.getElementById('topCommoditiesDonut');
    if (!donutCtx) return;

    // Grab labels and data from data attributes injected in HTML
    const labels = JSON.parse(donutCtx.getAttribute('data-labels') || '[]');
    const values = JSON.parse(donutCtx.getAttribute('data-values') || '[]');

    const donutChart = new Chart(donutCtx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: [
                    '#10b981', // Emerald
                    '#3b82f6', // Blue
                    '#f59e0b', // Amber
                    '#8b5cf6', // Purple
                    '#64748b'  // Slate / Others
                ],
                borderWidth: 2,
                borderColor: document.body.classList.contains('dark-theme') ? '#111827' : '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: getTextColor(),
                        font: { family: 'Inter', size: 11 },
                        padding: 15
                    }
                },
                tooltip: {
                    padding: 12,
                    cornerRadius: 8
                }
            },
            cutout: '65%'
        }
    });
    registerChart(donutChart);
}

/* =============================================================
   Analytics Page Charts (Tabs and Quad Layout)
   ============================================================= */
function initAnalyticsCharts() {
    const tabsContainer = document.querySelector('.analytics-tabs');
    if (!tabsContainer) return;

    window.analyticsCharts = {};

    const commoditySelect = document.getElementById('analyticCommodity');
    const marketSelect = document.getElementById('analyticMarket');

    // Tab switcher
    const tabButtons = document.querySelectorAll('.tab-button');
    tabButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            tabButtons.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            const tabId = this.getAttribute('data-tab');
            // Hide or show containers as needed (or filter visual charts)
            showActiveCharts(tabId);
        });
    });

    function showActiveCharts(tabId) {
        const cards = document.querySelectorAll('.analytics-grid-quad > .chart-card');
        cards.forEach((card, idx) => {
            // Simply highlight/fade or toggle structure
            // In our layout we show all 4 widgets but can highlight/focus based on the active tab
            card.style.opacity = '1';
            card.style.transform = 'scale(1)';
            
            if (tabId === 'price' && idx !== 0 && idx !== 2) {
                card.style.opacity = '0.5';
            } else if (tabId === 'arrival' && idx !== 1) {
                card.style.opacity = '0.5';
            } else if (tabId === 'market' && idx === 3) {
                card.style.opacity = '0.5';
            }
        });
    }

    function loadAnalyticsData() {
        const commId = commoditySelect ? commoditySelect.value : '';
        const mktId = marketSelect ? marketSelect.value : '';

        fetch(`/api/analytics-charts/?commodity=${commId}&market=${mktId}`)
            .then(res => res.json())
            .then(data => {
                renderPriceTrend30(data.price_trend);
                renderArrivalTrend30(data.arrival_trend);
                renderMinMaxScatter(data.scatter);
                renderPriceDistribution(data.distribution);
            });
    }

    if (commoditySelect) commoditySelect.addEventListener('change', loadAnalyticsData);
    if (marketSelect) marketSelect.addEventListener('change', loadAnalyticsData);

    loadAnalyticsData();
}

function renderPriceTrend30(data) {
    const ctx = document.getElementById('priceTrend30').getContext('2d');
    if (window.analyticsCharts.priceTrend) window.analyticsCharts.priceTrend.destroy();

    window.analyticsCharts.priceTrend = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.labels,
            datasets: [{
                label: 'Avg Modal Price',
                data: data.data,
                borderColor: '#8b5cf6', // Info Purple
                borderWidth: 2,
                pointRadius: 0,
                fill: false,
                tension: 0.2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { color: getGridColor() }, ticks: { color: getTextColor(), font: { size: 9 } } },
                y: { grid: { color: getGridColor() }, ticks: { color: getTextColor(), font: { size: 9 } } }
            }
        }
    });
    registerChart(window.analyticsCharts.priceTrend);
}

function renderArrivalTrend30(data) {
    const ctx = document.getElementById('arrivalTrend30').getContext('2d');
    if (window.analyticsCharts.arrivalTrend) window.analyticsCharts.arrivalTrend.destroy();

    const gradient = ctx.createLinearGradient(0, 0, 0, 200);
    gradient.addColorStop(0, 'rgba(59, 130, 246, 0.4)');
    gradient.addColorStop(1, 'rgba(59, 130, 246, 0.01)');

    window.analyticsCharts.arrivalTrend = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.labels,
            datasets: [{
                label: 'Arrivals (MT)',
                data: data.data,
                borderColor: '#3b82f6', // Secondary Blue
                borderWidth: 2.5,
                backgroundColor: gradient,
                fill: true,
                pointRadius: 0,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { color: getGridColor() }, ticks: { color: getTextColor(), font: { size: 9 } } },
                y: { grid: { color: getGridColor() }, ticks: { color: getTextColor(), font: { size: 9 } } }
            }
        }
    });
    registerChart(window.analyticsCharts.arrivalTrend);
}

function renderMinMaxScatter(dataPoints) {
    const ctx = document.getElementById('minMaxScatter').getContext('2d');
    if (window.analyticsCharts.scatter) window.analyticsCharts.scatter.destroy();

    window.analyticsCharts.scatter = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'Commodity Prices',
                data: dataPoints,
                backgroundColor: '#ef4444', // Red dots
                pointRadius: 6,
                pointHoverRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const p = context.raw;
                            return `${p.label}: Min ₹${p.x}, Max ₹${p.y}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: { display: true, text: 'Min Price (Rs/Qtl)', color: getTextColor(), font: { size: 10 } },
                    grid: { color: getGridColor() },
                    ticks: { color: getTextColor(), font: { size: 9 } }
                },
                y: {
                    title: { display: true, text: 'Max Price (Rs/Qtl)', color: getTextColor(), font: { size: 10 } },
                    grid: { color: getGridColor() },
                    ticks: { color: getTextColor(), font: { size: 9 } }
                }
            }
        }
    });
    registerChart(window.analyticsCharts.scatter);
}

function renderPriceDistribution(distData) {
    const ctx = document.getElementById('priceDistributionChart').getContext('2d');
    if (window.analyticsCharts.distribution) window.analyticsCharts.distribution.destroy();

    window.analyticsCharts.distribution = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: distData.labels,
            datasets: [{
                data: distData.data,
                backgroundColor: ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'],
                borderWidth: 2,
                borderColor: document.body.classList.contains('dark-theme') ? '#111827' : '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: getTextColor(), font: { size: 10 }, padding: 10 }
                }
            },
            cutout: '60%'
        }
    });
    registerChart(window.analyticsCharts.distribution);
}

/* =============================================================
   Sync Live Data Manager
   ============================================================= */
function initSyncButton() {
    const syncBtn = document.getElementById('syncDataBtn');
    if (!syncBtn) return;

    syncBtn.addEventListener('click', function () {
        const originalHtml = syncBtn.innerHTML;
        // Show loading spinner
        syncBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Syncing...';
        syncBtn.disabled = true;

        fetch('/api/sync/')
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    showToast(data.message, 'success');
                    setTimeout(() => {
                        window.location.reload();
                    }, 1000);
                } else {
                    showToast('Sync failed: ' + data.message, 'error');
                    syncBtn.innerHTML = originalHtml;
                    syncBtn.disabled = false;
                }
            })
            .catch(err => {
                showToast('Network error occurred during sync: ' + err, 'error');
                syncBtn.innerHTML = originalHtml;
                syncBtn.disabled = false;
            });
    });
}


/* =============================================================
   APMC Market Price Comparison Chart
   ============================================================= */
function initMarketCommoditiesChart() {
    const canvas = document.getElementById('marketCommoditiesChart');
    if (!canvas) return;

    let labels = [];
    let values = [];
    try {
        const labelsEl = document.getElementById('marketChartLabels');
        const valuesEl = document.getElementById('marketChartValues');
        if (labelsEl && valuesEl) {
            labels = JSON.parse(labelsEl.textContent || '[]');
            values = JSON.parse(valuesEl.textContent || '[]');
        } else {
            labels = JSON.parse(canvas.getAttribute('data-labels') || '[]');
            values = JSON.parse(canvas.getAttribute('data-values') || '[]');
        }
    } catch (e) {
        console.error('Error parsing market commodities chart data:', e);
    }

    if (!Array.isArray(labels) || labels.length === 0) return;

    const ctx = canvas.getContext('2d');

    const displayLabels = labels.map(l => translateText(l, currentLang));

    if (window.marketCommoditiesChart && typeof window.marketCommoditiesChart.destroy === 'function') {
        window.marketCommoditiesChart.destroy();
    }

    window.marketCommoditiesChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: displayLabels,
            datasets: [{
                label: currentLang === 'gu' ? 'મોડલ ભાવ' : 'Modal Price',
                data: values,
                backgroundColor: 'rgba(16, 185, 129, 0.85)',
                borderColor: '#10b981',
                borderWidth: 1.5,
                borderRadius: 6,
                borderSkipped: 'start',
                maxBarThickness: 24
            }]
        },
        options: {
            indexAxis: 'y', // Renders horizontally
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(17, 24, 39, 0.95)',
                    titleColor: '#fff',
                    bodyColor: '#10B981',
                    bodyFont: { family: 'Outfit', weight: 'bold' },
                    padding: 10,
                    cornerRadius: 8,
                    displayColors: false,
                    callbacks: {
                        label: function(context) {
                            const labelStr = currentLang === 'gu' ? 'મોડલ ભાવ: ₹' : 'Modal Price: ₹';
                            const unitStr = currentUnit === '20kg' ? (currentLang === 'gu' ? '/20 કિગ્રા' : '/20kg') : (currentLang === 'gu' ? '/ક્વિ' : '/Qtl');
                            return `${labelStr}${context.parsed.x.toLocaleString('en-IN')}${unitStr}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(226, 232, 240, 0.6)',
                        borderDash: [5, 5]
                    },
                    ticks: {
                        color: '#64748b',
                        font: { family: 'Outfit', size: 10 }
                    }
                },
                y: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: '#1e293b',
                        font: { family: 'Outfit', size: 11, weight: '600' }
                    }
                }
            }
        }
    });

    window.marketCommoditiesChart._rawLabels = labels;
}

/* =============================================================
   Sleek Toast Notification Helper
   ============================================================= */
window.showToast = function(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast-message toast-${type}`;

    // Select icon based on status
    let iconClass = 'fa-solid fa-circle-check';
    if (type === 'error') {
        iconClass = 'fa-solid fa-circle-xmark';
    } else if (type === 'info') {
        iconClass = 'fa-solid fa-circle-info';
    }

    toast.innerHTML = `
        <i class="${iconClass} toast-icon"></i>
        <div class="toast-text">${message}</div>
    `;

    container.appendChild(toast);

    // Slide in after a microtask delay
    setTimeout(() => {
        toast.classList.add('show');
    }, 50);

    // Slide out and remove after 4 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        // Wait for CSS transitions to finish before removing from DOM
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 4000);
}

/* =============================================================
   Internationalization (i18n) – English / Gujarati Translation
   & Weight Unit Conversion (Quintal 100kg / 20kg)
   ============================================================= */

const GU_TRANSLATIONS = {
    // --- Sidebar & Navigation ---
    'Agriculture Intelligence': 'કૃષિ ઇન્ટેલિજન્સ',
    'Dashboard': 'ડેશબોર્ડ',
    'Markets': 'બજારો',
    'Commodities': 'કોમોડિટીઝ',
    'Analytics': 'એનાલિટિક્સ',
    'Settings': 'સેટિંગ્સ',
    'Admin Sync': 'એડમિન સિન્ક',
    'MAIN': 'મુખ્ય',
    'SYSTEM': 'સિસ્ટમ',

    // --- Search & Header ---
    'Search commodities, markets...': 'કોમોડિટીઝ, બજારો શોધો...',
    'Search commodities, markets, districts...': 'કોમોડિટીઝ, બજારો, જિલ્લાઓ શોધો...',
    'Type to search commodities and markets...': 'કોમોડિટીઝ અને બજારો શોધવા માટે ટાઈપ કરો...',
    'Searching...': 'શોધાઈ રહ્યું છે...',
    'No results for': 'માટે કોઈ પરિણામ નથી',
    'Search unavailable.': 'શોધ ઉપલબ્ધ નથી.',

    // --- Dashboard ---
    'Welcome to AgriFlow': 'AgriFlow માં આપનું સ્વાગત છે 👋',
    'Gujarat Agricultural Market Intelligence Dashboard': 'ગુજરાત કૃષિ બજાર ઇન્ટેલિજન્સ ડેશબોર્ડ',
    'Live Prices': 'લાઇવ ભાવ',
    'Ticker Price': 'ટિકર ભાવ',
    'Total Markets': 'કુલ બજારો',
    'Active Markets': 'સક્રિય બજારો',
    'Total Commodities': 'કુલ કોમોડિટીઝ',
    'Total Arrivals': 'કુલ આવક',
    'Total Arrivals:': 'કુલ આવક:',
    'Average Modal Price': 'સરેરાશ મોડલ ભાવ',
    'from yesterday': 'ગઈકાલથી',
    'compared to yesterday': 'ગઈકાલની સરખામણીમાં',
    'Modal Price Trend (7 Days)': 'મોડલ ભાવ વલણ (૭ દિવસ)',
    '7-Day High:': '૭-દિવસ ઊંચો:',
    '7-Day Low:': '૭-દિવસ નીચો:',
    'Trend Change:': 'વલણ ફેરફાર:',
    'Gujarat District Arrivals Heatmap (MT)': 'ગુજરાત જિલ્લા આવક હીટમેપ (MT)',
    'Market Insights': 'બજાર આંતરદૃષ્ટિ',
    'Highest Price Today': 'આજનો સૌથી ઊંચો ભાવ',
    'Lowest Price Today': 'આજનો સૌથી નીચો ભાવ',
    'Highest Arrival': 'સૌથી વધુ આવક',
    'Top Commodity': 'ટોચની કોમોડિટી',
    'Top Market': 'ટોચનું બજાર',
    'Average Arrival': 'સરેરાશ આવક',
    'By Arrival Quantity': 'આવક જથ્થા પ્રમાણે',
    'Per Active Market': 'પ્રતિ સક્રિય બજાર',
    'Top Price Gainers Today': 'આજના ટોચના ભાવ ગેઇનર્સ',
    'Top Price Losers Today': 'આજના ટોચના ભાવ લૂઝર્સ',
    'No gainers data available today.': 'આજે કોઈ ગેઇનર ડેટા ઉપલબ્ધ નથી.',
    'No losers data available today.': 'આજે કોઈ લૂઝર ડેટા ઉપલબ્ધ નથી.',

    // --- Markets ---
    'Districts Overview': 'જિલ્લાઓની ઝાંખી',
    'Click on a district card below to drill down and view its APMC markets and live daily prices.': 'APMC બજારો અને દૈનિક ભાવ જોવા માટે નીચેના જિલ્લા કાર્ડ પર ક્લિક કરો.',
    'APMC Markets:': 'APMC બજારો:',
    'Active Trades:': 'સક્રિય વેપાર:',
    'Avg Modal Price:': 'સરેરાશ મોડલ ભાવ:',
    'Search markets...': 'બજારો શોધો...',
    'All Districts': 'બધા જિલ્લાઓ',
    'All Status': 'બધી સ્થિતિ',
    'Active': 'સક્રિય',
    'No Arrivals': 'કોઈ આવક નથી',
    'No Arrival': 'કોઈ આવક નથી',
    'Apply Filter': 'ફિલ્ટર લાગુ કરો',
    'Clear': 'સાફ કરો',
    'Back': 'પાછળ',
    'Back to Districts': 'જિલ્લાઓ પર પાછા જાઓ',
    'APMC Market': 'APMC બજાર',
    'District': 'જિલ્લો',
    'District:': 'જિલ્લો:',
    'Daily Price Sheet for': 'માટે દૈનિક ભાવપત્રક',
    'active': 'સક્રિય',
    'Showing markets in': 'આમાં બજારો દર્શાવી રહ્યા છીએ:',
    'district': 'જિલ્લો',
    'filtered search': 'ફિલ્ટર કરેલ શોધ',
    'markets found': 'બજારો મળ્યા',
    'Crops Traded': 'વેપાર થયેલ પાક',
    'Top Value Crop': 'ટોચના મૂલ્યનો પાક',
    'Daily Traded Commodities & Prices': 'દૈનિક વેપાર થયેલ કોમોડિટીઝ અને ભાવ',
    'Commodity': 'કોમોડિટી',
    'Category': 'શ્રેણી',
    'Arrival Quantity (MT)': 'આવક જથ્થો (MT)',
    'Min Price (₹/Qtl)': 'ન્યૂનતમ ભાવ (₹/ક્વિ)',
    'Max Price (₹/Qtl)': 'મહત્તમ ભાવ (₹/ક્વિ)',
    'Modal Price (₹/Qtl)': 'મોડલ ભાવ (₹/ક્વિ)',
    'Modal Price Comparison (₹/Qtl)': 'મોડલ ભાવ સરખામણી (₹/ક્વિ)',
    'Avg Price': 'સરેરાશ ભાવ',
    'No arrivals recorded today.': 'આજે કોઈ આવક નોંધાઈ નથી.',
    'Activity Level': 'પ્રવૃત્તિ સ્તર',
    'Inactive': 'અસક્રિય',
    'High': '🔥 ઉચ્ચ',
    'Medium': 'મધ્યમ',

    // --- Commodities & Predictions ---
    'Search commodities...': 'કોમોડિટીઝ શોધો...',
    'All Categories': 'બધી શ્રેણીઓ',
    'Filter': 'ફિલ્ટર',
    'Total Arrival': 'કુલ આવક',
    'Total Arrival (MT)': 'કુલ આવક (MT)',
    'Average Modal Price (₹/Qtl)': 'સરેરાશ મોડલ ભાવ (₹/ક્વિ)',
    'Top Commodity by Arrival Share': 'આવક હિસ્સા પ્રમાણે ટોચની કોમોડિટી',
    'Commodity Details': 'કોમોડિટી વિગતો',
    'No commodities found.': 'કોઈ કોમોડિટીઝ મળી નથી.',
    'as of': 'સુધીમાં',
    'Metric Tonnes (MT)': 'મેટ્રિક ટન (MT)',
    'per Quintal': 'પ્રતિ ક્વિન્ટલ',
    'Arrival Share by Commodity': 'કોમોડિટી પ્રમાણે આવક હિસ્સો',
    'Top Commodities by Arrival': 'આવક પ્રમાણે ટોચની કોમોડિટીઝ',
    'Top Commodities by Price': 'ભાવ પ્રમાણે ટોચની કોમોડિટીઝ',
    'Category Breakdown': 'શ્રેણી વાઈઝ વિતરણ',
    'Commodities per Category': 'પ્રતિ શ્રેણી કોમોડિટીઝ',
    'Arrival (MT)': 'આવક (MT)',
    'Arrival Share': 'આવક હિસ્સો',
    'items': 'વસ્તુઓ',
    'Clear Filter': 'ફિલ્ટર સાફ કરો',
    'Top Bullish Predictions': 'ટોચની બુલિશ આગાહીઓ',
    'Price Expected to Increase ↑': 'ભાવ વધવાની અપેક્ષા ↑',
    'BULLISH': 'બુલિશ',
    'Top Bearish Predictions': 'ટોચની બેરિશ આગાહીઓ',
    'Price Expected to Decrease ↓': 'ભાવ ઘટવાની અપેક્ષા ↓',
    'BEARISH': 'બેરિશ',
    'conf.': 'વિશ્વાસ',
    'No bullish predictions for today.': 'આજે કોઈ બુલિશ આગાહી નથી.',
    'No bearish predictions for today.': 'આજે કોઈ બેરિશ આગાહી નથી.',

    // --- Commodity Details Page ---
    'AI Price Prediction': 'AI ભાવ આગાહી',
    'Next Trading Day Forecast': 'આગામી વેપાર દિવસનું પૂર્વાનુમાન',
    'trading days used': 'વેપાર દિવસોનો ઉપયોગ',
    'Current Price': 'વર્તમાન ભાવ',
    'Predicted Tomorrow': 'આવતીકાલનો અંદાજિત ભાવ',
    'Expected Change': 'અપેક્ષિત ફેરફાર',
    'Bullish': 'બુલિશ',
    'Bearish': 'બેરિશ',
    'Neutral': 'તટસ્થ',
    'Model Confidence': 'મોડેલ વિશ્વાસપાત્રતા',
    'Prediction Unavailable': 'આગાહી ઉપલબ્ધ નથી',
    'Not enough historical data to generate a reliable forecast.': 'વિશ્વસનીય પૂર્વાનુમાન માટે પૂરતો ઐતિહાસિક ડેટા નથી.',
    'AI predictions are based on historical price patterns and should not be used as sole financial advice. Actual market prices depend on many real-world factors.': 'AI અંદાજો ઐતિહાસિક ભાવ પેટર્ન પર આધારિત છે અને તેનો ઉપયોગ એકમાત્ર નાણાકીય સલાહ તરીકે થવો જોઈએ નહીં. વાસ્તવિક બજારના ભાવો ઘણા વાસ્તવિક પરિબળો પર આધારિત છે.',
    'Change Date:': 'તારીખ બદલો:',
    'Back to Commodities': 'કોમોડિટીઝ પર પાછા જાઓ',
    'Total Arrivals Today': 'આજની કુલ આવક',
    'Weighted Avg Price': 'ભારિત સરેરાશ ભાવ',
    'Arrived across': 'આવક થયેલ બજારો:',
    'APMC markets': 'APMC બજારો',
    'Calculated state-wide': 'રાજ્ય સ્તરે ગણતરી કરેલ',
    'At': 'ખાતે',
    'Price Range Gauge': 'ભાવ શ્રેણી ગેજ',
    'Min / Avg / Max for today': 'આજ માટે ન્યૂનતમ / સરેરાશ / મહત્તમ',
    'Avg': 'સરેરાશ',
    '30-Day Price & Arrival Trends': '૩૦-દિવસ ભાવ અને આવક વલણ',
    'Market-wise Arrivals & Prices': 'બજાર-વાર આવક અને ભાવ',
    'Search markets or districts...': 'બજારો અથવા જિલ્લાઓ શોધો...',
    'No market arrivals found for this crop on the selected date.': 'પસંદ કરેલ તારીખે આ પાક માટે કોઈ બજાર આવક મળી નથી.',
    'Commodity Report for': 'માટે કોમોડિટી અહેવાલ',
    'Min Price': 'ન્યૂનતમ ભાવ',
    'Modal Price': 'મોડલ ભાવ',
    'Max Price': 'મહત્તમ ભાવ',

    // --- Analytics ---
    'Price Analytics': 'ભાવ એનાલિટિક્સ',
    'Arrival Analytics': 'આવક એનાલિટિક્સ',
    'Market Analytics': 'બજાર એનાલિટિક્સ',
    'Commodity Analytics': 'કોમોડિટી એનાલિટિક્સ',
    'Select Commodity': 'કોમોડિટી પસંદ કરો',
    'Select Market': 'બજાર પસંદ કરો',
    'All Commodities': 'બધી કોમોડિટીઝ',
    'All Markets': 'બધા બજારો',
    'Modal Price Trend (30 Days)': 'મોડલ ભાવ વલણ (૩૦ દિવસ)',
    'Arrival Trend (30 Days)': 'આવક વલણ (૩૦ દિવસ)',
    'Minimum vs Maximum Price Distribution': 'ન્યૂનતમ vs મહત્તમ ભાવ વિતરણ',
    'Price Ranges Share (Latest)': 'ભાવ શ્રેણી હિસ્સો (નવીનતમ)',
    'Period': 'સમયગાળો',
    '7 Days': '૭ દિવસ',
    '14 Days': '૧૪ દિવસ',
    '30 Days': '૩૦ દિવસ',
    '60 Days': '૬૦ દિવસ',
    'Refresh': 'રિફ્રેશ કરો',
    'Loading analytics data…': 'એનાલિટિક્સ ડેટા લોડ થઈ રહ્યો છે...',
    'Period High': 'સમયગાળા ઊંચો',
    'Modal price peak': 'મોડલ ભાવ પીક',
    'Period Low': 'સમયગાળા નીચો',
    'Modal price trough': 'મોડલ ભાવ તળિયું',
    'Period Avg': 'સમયગાળા સરેરાશ',
    'Average modal price': 'સરેરાશ મોડલ ભાવ',
    'Price Volatility': 'ભાવ અસ્થિરતા',
    'High-low range %': 'ઊંચા-નીચા શ્રેણી %',
    'MT for period': 'સમયગાળા માટે MT',
    'Active Days': 'સક્રિય દિવસો',
    'Trading days in period': 'સમયગાળામાં વેપારના દિવસો',
    'Previous Week Avg Price': 'અગાઉના અઠવાડિયાનો સરેરાશ ભાવ',
    'This Week Avg Price': 'આ અઠવાડિયાનો સરેરાશ ભાવ',
    'Previous Week Arrival': 'અગાઉના અઠવાડિયાની આવક',
    'This Week Arrival': 'આ અઠવાડિયાની આવક',
    'Change': 'ફેરફાર',
    'Modal Price Trend': 'મોડલ ભાવ વલણ',
    'Arrival Volume Trend': 'આવક જથ્થાનું વલણ',
    'Arrival by Category': 'શ્રેણી પ્રમાણે આવક',
    'Today (MT)': 'આજે (MT)',
    'Price Range Distribution': 'ભાવ શ્રેણી વિતરણ',
    'Today\'s transactions': 'આજના વેપાર',
    'Top Markets by Arrival': 'આવક પ્રમાણે ટોચના બજારો',
    'MT today': 'આજે MT',
    '₹/Qtl today': 'આજે ₹/ક્વિ',
    'Min vs Max Price Scatter': 'ન્યૂનતમ vs મહત્તમ ભાવ સ્કેટર',
    'Bubble size = Arrival volume · Today\'s transactions': 'બબલ સાઈઝ = આવક જથ્થો · આજના વેપાર',

    // --- Settings ---
    'Profile & Dashboard Preferences': 'પ્રોફાઇલ અને ડેશબોર્ડ પસંદગીઓ',
    'Dashboard Preferences': 'ડેશબોર્ડ પસંદગીઓ',
    'Customize your default filters and district views': 'તમારા ડિફોલ્ટ ફિલ્ટર્સ અને જિલ્લા વિઝ્યુઅલ કસ્ટમાઇઝ કરો',
    'Language & Display': 'ભાષા અને ડિસ્પ્લે',
    'Language, price unit, and appearance settings': 'ભાષા, ભાવ એકમ અને દેખાવના સેટિંગ્સ',
    'Language': 'ભાષા',
    'Weight Unit': 'વજન એકમ',
    'Choose your preferred language': 'તમારી પસંદગીની ભાષા પસંદ કરો',
    'Price display unit for all pages': 'બધા પૃષ્ઠો માટે ભાવ ડિસ્પ્લે એકમ',
    'Default Filter District': 'ડિફોલ્ટ ફિલ્ટર જિલ્લો',
    'Default Filter Market': 'ડિફોલ્ટ ફિલ્ટર બજાર',
    'Save Preferences': 'પસંદગીઓ સાચવો',
    'Dark Mode': 'ડાર્ક મોડ',
    'Switch to a dark color scheme': 'ડાર્ક કલર સ્કીમ પર સ્વિચ કરો',
    'Administrative Actions': 'વહીવટી ક્રિયાઓ',
    'Data synchronization and admin tools': 'ડેટા સમન્વયન અને એડમિન સાધનો',
    'Synchronize agricultural reports within a customized date range from the AGMARKNET filters database directly into MongoDB.': 'AGMARKNET ફિલ્ટર ડેટાબેઝમાંથી કસ્ટમાઇઝ્ડ તારીખ શ્રેણીમાં કૃષિ અહેવાલોને MongoDB માં સમન્વયિત કરો.',
    'Synchronize agricultural reports within a customized date range from the AGMARKNET database directly into MongoDB.': 'AGMARKNET ડેટાબેઝમાંથી કસ્ટમાઇઝ્ડ તારીખ શ્રેણીમાં કૃષિ અહેવાલોને MongoDB માં સમન્વયિત કરો.',
    'Open Admin Panel': 'એડમિન પેનલ ખોલો',
    'Open Admin Sync Panel': 'એડમિન સિન્ક પેનલ ખોલો',
    'Preferences saved successfully!': 'પસંદગીઓ સફળતાપૂર્વક સાચવવામાં આવી!',

    // --- Admin Sync Page ---
    'AGMARKNET Range Synchronizer': 'AGMARKNET શ્રેણી સિન્ક્રોનાઇઝર',
    'Fetch historical daily price reports and store them in MongoDB using parallel threads.': 'સમાંતર થ્રેડ્સનો ઉપયોગ કરીને હિસ્ટોરિકલ દૈનિક ભાવ રિપોર્ટ્સ મેળવો અને તેમને MongoDB માં સ્ટોર કરો.',
    'Quick Actions:': 'ઝડપી ક્રિયાઓ:',
    'Sync Today\'s Data': 'આજનો ડેટા સિન્ક કરો',
    'Sync Yesterday\'s Data': 'ગઈકાલનો ડેટા સિન્ક કરો',
    'Start Date': 'શરૂઆતની તારીખ',
    'End Date': 'અંત તારીખ',
    'Proxies List (Optional - One proxy per line)': 'પ્રોક્સી યાદી (વૈકલ્પિક - લીટી દીઠ એક પ્રોક્સી)',
    'Back to Settings': 'સેટિંગ્સ પર પાછા જાઓ',
    'Start Range Sync': 'તારીખ શ્રેણી સિન્ક શરૂ કરો',
    'Syncing Progress': 'સિન્ક પ્રગતિ',
    'Preparing...': 'તૈયારી કરી રહ્યા છીએ...',
    'Sync Action Log': 'સિન્ક એક્શન લોગ',

    // --- Weight unit labels (dynamic swap) ---
    'Min Price (₹/20kg)': 'ન્યૂનતમ ભાવ (₹/20kg)',
    'Max Price (₹/20kg)': 'મહત્તમ ભાવ (₹/20kg)',
    'Modal Price (₹/20kg)': 'મોડલ ભાવ (₹/20kg)',
    'Modal Price Comparison (₹/20kg)': 'મોડલ ભાવ સરખામણી (₹/20kg)',
    'Average Modal Price (₹/20kg)': 'સરેરાશ મોડલ ભાવ (₹/20kg)',
    'Lowest Price': 'સૌથી નીચો ભાવ',
    'Highest Price': 'સૌથી ઊંચો ભાવ',
};

/* --- Dynamic Data Translations (Commodity Names, Districts, Categories, Market Places) --- */
const GU_DATA = {
    // --- APMC Market Town & City Base Names ---
    'Bagasara': 'બગસરા', 'Khambha': 'ખંભા', 'Rajkot': 'રાજકોટ', 'Amreli': 'અમરેલી',
    'Dhari': 'ધારી', 'Chalala': 'ચલાલા', 'Anand': 'આણંદ', 'Halvad': 'હળવદ',
    'Khedbrahma': 'ખેડબ્રહ્મા', 'Gondal': 'ગોંડલ', 'Jetpur': 'જેતપુર', 'Mahuva': 'મહુવા',
    'Bhavnagar': 'ભાવનગર', 'Unjha': 'ઊંઝા', 'Deesa': 'ડીસા', 'Palanpur': 'પાલનપુર',
    'Mehsana': 'મહેસાણા', 'Kadi': 'કડી', 'Visnagar': 'વિસનગર', 'Patan': 'પાટણ',
    'Radhanpur': 'રાધનપુર', 'Harij': 'હારીજ', 'Chanasma': 'ચાણસ્મા', 'Siddhpur': 'સિદ્ધપુર',
    'Surat': 'સુરત', 'Vadodara': 'વડોદરા', 'Bharuch': 'ભરૂચ', 'Ankleshwar': 'અંકલેશ્વર',
    'Nadiad': 'નડિયાદ', 'Kheda': 'ખેડા', 'Borsad': 'બોરસદ', 'Petlad': 'પેટલાદ',
    'Khambhat': 'ખંભાત', 'Dahod': 'દાહોદ', 'Godhra': 'ગોધરા', 'Halol': 'હાલોલ',
    'Junagadh': 'જૂનાગઢ', 'Veraval': 'વેરાવળ', 'Kodinar': 'કોડીનાર', 'Una': 'ઊના',
    'Mangrol': 'માંગરોળ', 'Keshod': 'કેશોદ', 'Manavdar': 'માણાવદર', 'Dhoraji': 'ધોરાજી',
    'Upleta': 'ઉપલેટા', 'Jasdan': 'જસદણ', 'Botad': 'બોટાદ', 'Gadhada': 'ગઢડા',
    'Limbdi': 'લીંબડી', 'Wadhwan': 'વઢવાણ', 'Surendranagar': 'સુરેન્દ્રનગર', 'Dhrangadhra': 'ધ્રાંગધ્રા',
    'Chotila': 'ચોટીલા', 'Morbi': 'મોરબી', 'Wankaner': 'વાંકાનેર', 'Bhuj': 'ભુજ',
    'Anjar': 'અંજાર', 'Rapar': 'રાપર', 'Gandhidham': 'ગાંધીધામ', 'Mundra': 'મુન્દ્રા',
    'Nakhatrana': 'નખત્રાણા', 'Mandvi': 'માંડવી', 'Babra': 'બાબરા', 'Savarkundla': 'સાવરકુંડલા',
    'Rajula': 'રાજુલા', 'Lathi': 'લાઠી', 'Damnagar': 'દામનગર', 'Timbi': 'ટીંબી',
    'Bhesan': 'ભેસાણ', 'Visavadar': 'વિસાવદર', 'Malia Hatina': 'માળિયા હાટીના', 'Vanthli': 'વંથલી',
    'Talala': 'તાલાલા', 'Gariyadar': 'ગારિયાધાર', 'Palitana': 'પાલીતાણા', 'Sihor': 'સિહોર',
    'Taleja': 'તળાજા', 'Talaja': 'તળાજા', 'Vyara': 'વ્યારા', 'Songadh': 'સોનગઢ',
    'Bardoli': 'બારડોલી', 'Valod': 'વાલોડ', 'Nizar': 'નિઝર', 'Uchhal': 'ઉચ્છલ',
    'Navsari': 'નવસારી', 'Bilimora': 'બીલીમોરા', 'Chikhli': 'ચીખલી', 'Vansda': 'વાંસદા',
    'Valsad': 'વલસાડ', 'Vapi': 'વાપી', 'Pardi': 'પારડી', 'Dharampur': 'ધરમપુર',
    'Ahwa': 'આહવા', 'Vaghai': 'વાઘઈ', 'Lunawada': 'લુણાવાડા', 'Balasinor': 'બાલાસિનોર',
    'Santrampur': 'સંતરામપુર', 'Modasa': 'મોડાસા', 'Bayad': 'બાયડ', 'Idar': 'ઇડર',
    'Khedbrahma': 'ખેડબ્રહ્મા', 'Himatnagar': 'હિંમતનગર', 'Prantij': 'પ્રાંતિજ', 'Talod': 'તલોદ',
    'Bhiloda': 'ભિલોડા', 'Meghraj': 'મેઘરજ', 'Dhanera': 'ધાનેરા', 'Tharad': 'થરાદ',
    'Bhabhar': 'ભાભર', 'Diyodar': 'દિયોદર', 'Shihori': 'શિહોરી', 'Thara': 'થરા',

    // --- APMC Market Full Variations (APMC First & APMC Last) ---
    'APMC Bagasara': 'બગસરા APMC', 'Bagasara APMC': 'બગસરા APMC',
    'APMC KHAMBHA': 'ખંભા APMC', 'APMC Khambha': 'ખંભા APMC', 'Khambha APMC': 'ખંભા APMC',
    'Rajkot APMC': 'રાજકોટ APMC', 'APMC Rajkot': 'રાજકોટ APMC',
    'Rajkot(Veg.Sub Yard) APMC': 'રાજકોટ (શાકભાજી સબ યાર્ડ) APMC',
    'Rajkot (Veg.Sub Yard) APMC': 'રાજકોટ (શાકભાજી સબ યાર્ડ) APMC',
    'dhari APMC': 'ધારી APMC', 'Dhari APMC': 'ધારી APMC', 'APMC Dhari': 'ધારી APMC',
    'Dhari(Chalala) APMC': 'ધારી (ચલાલા) APMC', 'Dhari (Chalala) APMC': 'ધારી (ચલાલા) APMC',
    'Amreli APMC': 'અમરેલી APMC', 'APMC Amreli': 'અમરેલી APMC',
    'The Agricultural Produce Market Committee-Amreli': 'અમરેલી APMC',
    'APMC ANAND': 'આણંદ APMC', 'APMC Anand': 'આણંદ APMC', 'Anand APMC': 'આણંદ APMC',
    'APMC HALVAD': 'હળવદ APMC', 'Halvad APMC': 'હળવદ APMC',
    'APMCKHEDBRAHMA': 'ખેડબ્રહ્મા APMC', 'Khedbrahma APMC': 'ખેડબ્રહ્મા APMC',

    // --- Commodity Names (100% Comprehensive Coverage) ---
    'Castor Seed': 'એરંડા', 'Cotton': 'કપાસ', 'Cotton Seed': 'કપાસિયા',
    'Groundnut': 'મગફળી', 'Groundnut (Pod)': 'મગફળી (શીંગ)', 'Groundnut Pods (Raw)': 'કાચી મગફળી',
    'Wheat': 'ઘઉં', 'Wheat Flour': 'ઘઉંનો લોટ', 'Cumin Seed': 'જીરું',
    'Cumin': 'જીરું', 'Cumin(Jeera)': 'જીરું', 'Fennel Seed': 'વરિયાળી',
    'Fennel': 'વરિયાળી', 'Fennel (Sauf)': 'વરિયાળી', 'Sesame': 'તલ',
    'Sesamum(Sesame,Gingelly,Til)': 'તલ', 'Sesame Seed': 'તલ', 'Mustard': 'રાઈ',
    'Mustard Oil': 'રાઈનું તેલ', 'Mustard Seed': 'રાઈ', 'Soyabean': 'સોયાબીન',
    'Soybean': 'સોયાબીન', 'Bajra(Pearl Millet/Cumbu)': 'બાજરી', 'Bajra': 'બાજરી',
    'Pearl Millet': 'બાજરી', 'Jowar(Sorghum)': 'જુવાર', 'Jowar': 'જુવાર',
    'Sorghum': 'જુવાર', 'Maize': 'મકાઈ', 'Corn': 'મકાઈ',
    'Rice': 'ચોખા', 'Paddy(Dhan)(Common)': 'ડાંગર', 'Paddy': 'ડાંગર',
    'Onion': 'ડુંગળી', 'Onion Green': 'લીલી ડુંગળી', 'Potato': 'બટાકા',
    'Potato (Red)': 'બટાકા (લાલ)', 'Tomato': 'ટામેટા', 'Tomato(Tamatar)': 'ટામેટા',
    'Garlic': 'લસણ', 'Ginger(Green)': 'આદુ', 'Ginger': 'આદુ',
    'Ginger(Dry)': 'સૂંઠ', 'Turmeric': 'હળદર', 'Turmeric (raw)': 'કાચી હળદર',
    'Coriander Seed': 'ધાણા', 'Coriander': 'ધાણા', 'Coriander(Leaves)': 'કોથમીર',
    'Fenugreek Seed': 'મેથી', 'Fenugreek': 'મેથી', 'Methi Seeds': 'મેથી',
    'Bengal Gram(Gram)(Whole)': 'ચણા', 'Gram': 'ચણા', 'Chickpea': 'ચણા',
    'Chana': 'ચણા', 'Gram Raw(Chholia)': 'લીલા ચણા', 'Gram Dal': 'ચણા દાળ',
    'Arhar (Tur/Red Gram)(Whole)': 'તુવેર', 'Tur': 'તુવેર', 'Pigeon Pea': 'તુવેર',
    'Arhar Dal': 'તુવેર દાળ', 'Green Gram (Moong)(Whole)': 'મગ', 'Moong': 'મગ',
    'Moong Dal': 'મગ દાળ', 'Green Gram': 'મગ', 'Black Gram (Urd Beans)(Whole)': 'અડદ',
    'Urad': 'અડદ', 'Urad Dal': 'અડદ દાળ', 'Black Gram': 'અડદ',
    'Isabgol': 'ઇસબગુલ', 'Isabgul (Psyllium)': 'ઇસબગુલ', 'Guar Seed': 'ગુવાર બી',
    'Guar': 'ગુવાર', 'Guar Gum': 'ગુવાર ગમ', 'Cluster Beans': 'ગુવાર',
    'Banana': 'કેળા', 'Banana - Loss': 'કેળા', 'Mango': 'કેરી',
    'Mango (Kesar)': 'કેસર કેરી', 'Mango(Hapus/Alphonso)': 'હાફુસ કેરી', 'Papaya': 'પપૈયા',
    'Guava': 'જામફળ', 'Pomegranate': 'દાડમ', 'Lemon': 'લીંબુ',
    'Lime': 'લીંબુ', 'Lemon(Citrus Limon)': 'લીંબુ', 'Coconut': 'નારિયેળ',
    'Coconut Oil': 'નારિયેળ તેલ', 'Copra': 'કોપરા', 'Chilli(Red)': 'લાલ મરચું',
    'Red Chilli': 'લાલ મરચું', 'Green Chilli': 'લીલું મરચું', 'Chillies': 'મરચું',
    'Brinjal': 'રીંગણ', 'Lady Finger': 'ભીંડા', 'Okra(Ladies Finger)': 'ભીંડા',
    'Cabbage': 'કોબી', 'Cauliflower': 'ફુલાવર', 'Carrot': 'ગાજર',
    'Bitter gourd': 'કારેલા', 'Bitter Gourd': 'કારેલા', 'Bottle gourd': 'દૂધી',
    'Bottle Gourd': 'દૂધી', 'Ridge gourd(Tori)': 'તુરિયા', 'Pumpkin': 'કોળું',
    'Cucumber': 'કાકડી', 'Drumstick': 'સરગવો', 'Spinach': 'પાલક',
    'Radish': 'મૂળા', 'Sweet Potato': 'શક્કરિયા', 'Peas(Green)': 'લીલા વટાણા',
    'Green Peas': 'લીલા વટાણા', 'Ajwain': 'અજમો', 'Dill Seed(Suva)': 'સુવાદાણા',
    'Dill Seed': 'સુવાદાણા', 'Dry Chillies': 'સૂકા મરચા', 'Tamarind Fruit': 'આમલી',
    'Sugarcane': 'શેરડી', 'Jaggery': 'ગોળ', 'Jaggery(Gur)': 'ગોળ',
    'Sugar': 'ખાંડ', 'Arecanut(Betelnut/Supari)': 'સોપારી', 'Betel Nut': 'સોપારી',
    'Safflower': 'કરડી', 'Sunflower Seed': 'સૂર્યમુખી', 'Linseed': 'અળસી',
    'Niger Seed (Ramtil)': 'રામતિલ', 'Tobacco': 'તમાકુ', 'Dry Tobacco': 'સૂકો તમાકુ',
    'Mango (Raw-Loss)': 'કાચી કેરી', 'Dates(Kharek)': 'ખારેક', 'Dates': 'ખજૂર',
    'Watermelon': 'તરબૂચ', 'Muskmelon': 'ખરબૂજા', 'Apple': 'સફરજન',
    'Grapes': 'દ્રાક્ષ', 'Sapota(Chiku)': 'ચીકુ', 'Milk': 'દૂધ',
    'Ghee': 'ઘી', 'Lentil (Masur)(Whole)': 'મસૂર', 'Masur Dal': 'મસૂર દાળ',
    'Kulthi(Horse Gram)': 'કુળથી', 'Moth': 'મઠ', 'Til Oil': 'તલ તેલ',
    'Castor Oil': 'એરંડા તેલ', 'Groundnut Oil': 'મગફળીનું તેલ', 'Bhindi(Ladies Finger)': 'ભીંડા',
    'Cummin Seed(Jeera)': 'જીરું', 'Barley(Jau)': 'જવ', 'Barley': 'જવ',
    'Beetroot': 'બીટ', 'Amaranthus': 'રાજગરો', 'Rajgira': 'રાજગરો',
    'Ajwan': 'અજમો', 'Bhindi': 'ભીંડા', 'Cummin': 'જીરું',
    'Cummin Seed': 'જીરું', 'Capsicum': 'શિમલા મરચું', 'Papaya(Raw)': 'કાચું પપૈયું',
    'Yam (Suran)': 'સૂરણ', 'Colocasia': 'અળવી', 'Ivy Gourd (Tendli)': 'ટીંડોળા',
    'Tinda': 'ટીંડા', 'Snake Gourd': 'પડવળ', 'Ash Gourd': 'કોળું',
    'Tuvar(Tur)': 'તુવેર', 'Tur Dal': 'તુવેર દાળ', 'Val(Field Beans)': 'વાલ',
    'Field Bean': 'વાલ', 'Cowpea (Lobia/Karamani)': 'ચોળી', 'Lobia': 'ચોળી',
    'Horse Gram': 'કુળથી', 'Math': 'મઠ', 'Chiku(Sapota)': 'ચીકુ',
    'Custard Apple': 'સીતાફળ', 'Fig': 'અંજીર', 'Jackfruit': 'ફણસ',
    'Pineapple': 'અનાનસ', 'Orange': 'સંતરા', 'Sweet Orange': 'મોસંબી',
    'Ber(Zizyphus/Jujube)': 'બોર', 'Indian Beans (Valor)': 'વાલોર', 'Valor': 'વાલોર',
    'Cluster beans(Guar)': 'ગુવાર', 'Guar(Cluster Beans)': 'ગુવાર', 'Methi(Fenugreek Leaves)': 'મેથી ભાજી',
    'Raddish': 'મૂળા', 'Taro': 'અળવી', 'Long Melon(Kakri)': 'કાકડી',
    'Kakri': 'કાકડી', 'Pointed gourd (Parval)': 'પરવળ', 'Parval': 'પરવળ',
    'Sponge Gourd': 'ગલકા', 'White Peas': 'સફેદ વટાણા', 'Dry Peas': 'સૂકા વટાણા',
    'Kolam Rice': 'કોલમ ચોખા', 'Sona Masuri Rice': 'સોના મસૂરી ચોખા', 'Basmati Rice': 'બાસમતી ચોખા',
    'Corriander seed': 'ધાણા', 'Corriander(Leaves)': 'કોથમીર', 'Black Pepper': 'મરી',
    'Cloves': 'લવિંગ', 'Cardamom': 'એલચી', 'Nutmeg': 'જાયફળ',
    'Cinnamon': 'તજ', 'Dry Ginger': 'સૂંઠ', 'Copra Tukda': 'કોપરા ટુકડા',
    'Soanf': 'વરિયાળી', 'Suva(Dill Seed)': 'સુવાદાણા', 'Methi(Fenugreek Seeds)': 'મેથી',
    'Methi Seed': 'મેથી', 'Rai': 'રાઈ', 'Rai(Mustard)': 'રાઈ',
    'Paddy(Dhan)(Basmati)': 'ડાંગર (બાસમતી)', 'Paddy(Common)': 'ડાંગર (સામાન્ય)', 'Paddy(Basmati)': 'ડાંગર (બાસમતી)',
    'Ragi (Finger Millet)': 'રાગી', 'Foxtail Millet(Navane)': 'કાંગ (કોદરા)', 'Millets': 'મોટા અનાજ',
    'Groundnut pods(raw)': 'કાચી મગફળી', 'Ground Nut Seed': 'મગફળી', 'Groundnut(Split)': 'મગફળી',
    'Raya': 'રાયડો', 'Rayee': 'રાઈ', 'Taramira': 'તારામેરા',
    'Sunflower/Sunflower Seed': 'સૂર્યમુખી', 'Ambada Seed': 'અંબાડી બી', 'Coconut Seed': 'કોપરા બી',
    'Big Gram': 'મોટા ચણા', 'Kabuli Chana(Chickpeas-White)': 'કાબુલી ચણા', 'Red gram/Arhar/Tur(whole)': 'તુવેર',
    'Pegeon Pea(Arhar Fali)': 'તુવેર શીંગ', 'Red gram split/Arhar dal/Tur dal': 'તુવેર દાળ', 'Green Gram(Moong)(Whole)': 'મગ',
    'Green Gram Dal(Moong Dal)': 'મગ દાળ', 'Black Gram(Urd Beans)(Whole)': 'અડદ', 'Black Gram Dal(Urd Dal)': 'અડદ દાળ',
    'Lentil(Masur)(Whole)': 'મસૂર', 'Cowpea(Lobia/Karamani)': 'ચોળી', 'Cowpea(Veg)': 'લીલી ચોળી',
    'Alasande Gram': 'ચોળી', 'Other Pulses': 'અન્ય કઠોળ', 'Field Pea': 'વટાણા',
    'Peas(Dry)': 'સૂકા વટાણા', 'Peas Wet': 'લીલા વટાણા', 'Pea Pod/Pea Cod/हरी मटर': 'લીલા વટાણા શીંગ',
    'Mataki': 'મઠ', 'Moath Dal': 'મઠ દાળ', 'Avare Dal': 'વાલોર દાળ',
    'Chapparad Avare': 'પાપડી', 'Indian Beans(Seam)': 'વાલોર પાપડી', 'Surat Beans(Papadi)': 'સુરતી પાપડી',
    'Swan Phali(Flat Bean)': 'પાપડી શીંગ', 'Isabgul(Psyllium)': 'ઇસબગુલ', 'Chili Red': 'લાલ મરચું',
    'Chilly Capsicum': 'શિમલા મરચું', 'Turmeric(raw)': 'કાચી હળદર', 'Tamarind Seed': 'આમલી બી',
    'Asalia': 'આસાલિયો', 'Chicory(Chikori/Kasni)': 'કાસની (ચિકોરી)', 'Mint(Pudina)': 'ફુદીનો',
    'Ladies Finger': 'ભીંડા', 'Turnip': 'શલગમ', 'Ridgeguard(Tori)': 'તુરિયા',
    'Sponge gourd': 'ગલકા', 'Pointed gourd(Parval)': 'પરવળ', 'Little gourd(Kundru)': 'કુન્દરૂ',
    'Round gourd': 'ટીંડા', 'Snakeguard': 'પડવળ', 'Spiny Gourd / Kartali(Kantola)': 'કંટોલા',
    'Cucumbar(Kheera)': 'કાકડી', 'Rat Tail Radish(Mogari)': 'મોગરી', 'Elephant Yam(Suran)/Amorphophallus': 'સૂરણ',
    'Yam(Ratalu)': 'રતાળુ', 'Colacasia': 'અળવી', 'Methi(Leaves)': 'મેથી ભાજી',
    'Rajgir': 'રાજગરો', 'Guar Seed(Cluster Beans Seed)': 'ગુવાર બી', 'Cluster beans': 'ગુવાર',
    'Leafy Vegetable': 'પાંદડાવાળા શાકભાજી', 'Beans': 'ફણસી', 'French Beans(Frasbean)': 'ફણસી (ફ્રેન્ચ બીન્સ)',
    'Banana - Green': 'કાચા કેળા', 'Mango(Raw-Ripe)': 'કાચી-પાકી કેરી', 'Chikoos(Sapota)': 'ચીકુ',
    'Seetapal': 'સીતાફળ', 'Ramphal': 'રામફળ', 'Mousambi(Sweet Lime)': 'મોસંબી',
    'Ber(Zizyphus/Borehannu)': 'બોર', 'Water Melon': 'તરબૂચ', 'Karbuja(Musk Melon)': 'ખરબૂજા',
    'Amla(Nelli Kai)': 'આમળાં', 'Strawberry': 'સ્ટ્રોબેરી', 'Sabu Dan': 'સાબુદાણા',
    'Sanai/Sunhemp': 'શણ (સણ)', 'Ground Nut Oil': 'મગફળીનું તેલ', 'Tender Coconut': 'લીલું નારિયેળ',

    // --- Gujarat District Names & Spellings ---
    'Ahmedabad': 'અમદાવાદ', 'Ahmadabad': 'અમદાવાદ',
    'Amreli': 'અમરેલી',
    'Anand': 'આણંદ',
    'Aravalli': 'અરવલ્લી', 'Arvalli': 'અરવલ્લી',
    'Banaskantha': 'બનાસકાંઠા', 'Banas Kantha': 'બનાસકાંઠા',
    'Bharuch': 'ભરૂચ',
    'Bhavnagar': 'ભાવનગર',
    'Botad': 'બોટાદ',
    'Chhota Udaipur': 'છોટા ઉદેપુર', 'Chota Udaipur': 'છોટા ઉદેપુર', 'Chhota Udepur': 'છોટા ઉદેપુર',
    'Dahod': 'દાહોદ', 'Dohad': 'દાહોદ',
    'Dang': 'ડાંગ', 'Dangs': 'ડાંગ', 'The Dangs': 'ડાંગ',
    'Devbhoomi Dwarka': 'દેવભૂમિ દ્વારકા', 'Devbhumi Dwarka': 'દેવભૂમિ દ્વારકા',
    'Gandhinagar': 'ગાંધીનગર',
    'Gir Somnath': 'ગીર સોમનાથ',
    'Jamnagar': 'જામનગર',
    'Junagadh': 'જૂનાગઢ',
    'Kheda': 'ખેડા',
    'Kutch': 'કચ્છ', 'Kachchh': 'કચ્છ',
    'Mahisagar': 'મહીસાગર',
    'Mehsana': 'મહેસાણા', 'Mahesana': 'મહેસાણા',
    'Morbi': 'મોરબી',
    'Narmada': 'નર્મદા',
    'Navsari': 'નવસારી',
    'Panchmahal': 'પંચમહાલ', 'Panch Mahals': 'પંચમહાલ',
    'Patan': 'પાટણ',
    'Porbandar': 'પોરબંદર',
    'Rajkot': 'રાજકોટ',
    'Sabarkantha': 'સાબરકાંઠા', 'Sabar Kantha': 'સાબરકાંઠા',
    'Surat': 'સુરત',
    'Surendranagar': 'સુરેન્દ્રનગર',
    'Tapi': 'તાપી',
    'Vadodara': 'વડોદરા',
    'Valsad': 'વલસાડ',

    // --- Category Names ---
    'Oil Seeds': 'તેલીબિયાં', 'Cereals': 'અનાજ', 'Pulses': 'કઠોળ',
    'Spices': 'મસાલા', 'Vegetables': 'શાકભાજી', 'Fruits': 'ફળો',
    'Fibres': 'રેસા', 'Condiments and Spices': 'મસાલા',
    'Other': 'અન્ય', 'Others': 'અન્ય', 'Cash Crops': 'રોકડિયા પાક',
    'Dry Fruits': 'સૂકા મેવા', 'Plantation Crop': 'વાવેતર પાક',
    'Forest Products': 'વન ઉત્પાદનો', 'Grains': 'અનાજ',
    'Oilseeds': 'તેલીબિયાં', 'Commercial Crops': 'વ્યાપારી પાક',

    // --- APMC Market Town Names ---
    'APMC ANAND': 'APMC આણંદ', 'APMC HALVAD': 'APMC હળવદ', 'APMCKHEDBRAHMA': 'APMC ખેડબ્રહ્મા',
    'Abadasa APMC': 'અબડાસા APMC', 'Ahmedabad APMC': 'અમદાવાદ APMC',
    'Ahmedabad(Chimanbhai Patal Market Vasana) APMC': 'અમદાવાદ (ચિમનભાઈ પટેલ માર્કેટ વાસણા) APMC',
    'Ahmedabad(Flower Market Jamalpur) APMC': 'અમદાવાદ (ફૂલ બજાર જમાલપુર) APMC',
    'Ahmedabad(Fruit Market, Naroda) APMC': 'અમદાવાદ (ફળ બજાર, નરોડા) APMC',
    'Ahmedabad(Manekchowk) APMC': 'અમદાવાદ (માણેકચોક) APMC',
    'Ahmedabad(Rajnagar sub yard) APMC': 'અમદાવાદ (રાજનગર સબ યાર્ડ) APMC',
    'Ahwa-Dang APMC': 'આહવા-ડાંગ APMC', 'Amirgadh APMC': 'અમીરગઢ APMC', 'Amod APMC': 'અમોદ APMC',
    'Anand(Veg,Yard,Anand) APMC': 'આણંદ (શાકભાજી યાર્ડ, આણંદ) APMC', 'Anjar APMC': 'અંજાર APMC',
    'Anjar(Veg,Sub Yard) APMC': 'અંજાર (શાકભાજી સબ યાર્ડ) APMC', 'Anklav APMC': 'આંકલાવ APMC',
    'Ankleshwar APMC': 'અંકલેશ્વર APMC', 'Babra APMC': 'બાબરા APMC', 'Bachau APMC': 'ભચાઉ APMC',
    'Bagasara APMC': 'બગસરા APMC', 'Balasinor APMC': 'બાલાસિનોર APMC', 'Banaskantha APMC': 'બનાસકાંઠા APMC',
    'Bardoli APMC': 'બારડોલી APMC', 'Bardoli(Kadod) APMC': 'બારડોલી (કડોદ) APMC',
    'Bardoli(Madhi) APMC': 'બારડોલી (મઢી) APMC', 'Baruch Vagara APMC': 'ભરૂચ વાગરા APMC',
    'Barvala APMC': 'બરવાળા APMC', 'Bavla APMC': 'બાવળા APMC', 'Bayad APMC': 'બાયડ APMC',
    'Bayad(Demai) APMC': 'બાયડ (ડેમાઈ) APMC', 'Bayad(Sadamba) APMC': 'બાયડ (સાડંબા) APMC',
    'Becharaji APMC': 'બેચરાજી APMC', 'Bhabhar APMC': 'ભાભર APMC', 'Bhanvad APMC': 'ભાણવડ APMC',
    'Bharuch APMC': 'ભરૂચ APMC', 'Bhatiya APMC': 'ભાટિયા APMC', 'Bhavnagar APMC': 'ભાવનગર APMC',
    'Bhesan APMC': 'ભેસાણ APMC', 'Bhiloda APMC': 'ભિલોડા APMC', 'Bhuj APMC': 'ભુજ APMC',
    'Bilimora APMC': 'બીલીમોરા APMC', 'Bilimora(Gandevi) APMC': 'બીલીમોરા (ગણદેવી) APMC',
    'Bodeliu APMC': 'બોડેલી APMC', 'Borsad APMC': 'બોરસદ APMC', 'Borsad(Asodar) APMC': 'બોરસદ (અસોદર) APMC',
    'Borsad(Veg Yard Barsad) APMC': 'બોરસદ (શાકભાજી યાર્ડ બોરસદ) APMC', 'Botad APMC': 'બોટાદ APMC',
    'Botad(Bhabarkot) APMC': 'બોટાદ (ભાભરકોટ) APMC', 'Botad(Haddad) APMC': 'બોટાદ (હડદડ) APMC',
    'Chachack  APMC': 'ચચક APMC', 'Chansama APMC': 'ચાણસ્મા APMC', 'Chhota Udaipur APMC': 'છોટાઉદેપુર APMC',
    'Chikhali APMC': 'ચીખલી APMC', 'Chikli(Khorgam) APMC': 'ચીખલી (ખોરગામ) APMC',
    'Chotial(Veg,Yard) APMC': 'ચોટીલા (શાકભાજી યાર્ડ) APMC', 'Chotila APMC': 'ચોટીલા APMC',
    'Chotila(Veg,Yard Chotila) APMC': 'ચોટીલા (શાકભાજી યાર્ડ ચોટીલા) APMC',
    'Dabhoi(Kayavarohan) APMC': 'ડભોઈ (કાયાવરોહણ) APMC', 'Daboi APMC': 'ડભોઈ APMC',
    'Dahod APMC': 'દાહોદ APMC', 'Dahod(Garbada) APMC': 'દાહોદ (ગરબાડા) APMC',
    'Dahod(Himalaya) APMC': 'દાહોદ (હિમાલયા) APMC', 'Dahod(Jesavada) APMC': 'દાહોદ (જેસાવાડા) APMC',
    'Dahod(Veg. Market) APMC': 'દાહોદ (શાકભાજી માર્કેટ) APMC', 'Damnagar APMC': 'દામનગર APMC',
    'Danta APMC': 'દાંતા APMC', 'Dasada Patadi APMC': 'દસાડા પાટડી APMC',
    'Davgadbaria(Piplod) APMC': 'દેવગઢબારિયા (પીપલોદ) APMC', 'Dediyapada APMC': 'ડેડિયાપાડા APMC',
    'Deesa APMC': 'ડીસા APMC', 'Deesa(Bhildi) APMC': 'ડીસા (ભીલડી) APMC',
    'Deesa(Deesa Veg Yard) APMC': 'ડીસા (ડીસા વેજ યાર્ડ) APMC', 'Dehgam APMC': 'દહેગામ APMC',
    'Dehgam(Rekhiyal) APMC': 'દહેગામ (રખીયાલ) APMC', 'Derol APMC': 'ડેરોલ APMC',
    'Derol(Adadara) APMC': 'ડેરોલ (અડાદરા) APMC', 'Derol(Vejalpur) APMC': 'ડેરોલ (વેજલપુર) APMC',
    'Devgadhbaria APMC': 'દેવગઢબારિયા APMC', 'Dhandhuka APMC': 'ધંધુકા APMC',
    'Dhandkuka(Dholera) APMC': 'ધંધુકા (ધોલેરા) APMC', 'Dhanera APMC': 'ધાનેરા APMC',
    'Dhanera(Samarwada) APMC': 'ધાનેરા (સમરવાડા) APMC',
    'Dhanera(Veg,Yard Dhanera) APMC': 'ધાનેરા (શાકભાજી યાર્ડ ધાનેરા) APMC', 'Dhansura APMC': 'ધનસુરા APMC',
    'Dharampur(veg) APMC': 'ધરમપુર (શાકભાજી) APMC', 'Dhari APMC': 'ધારી APMC',
    'Dhari(Chalala) APMC': 'ધારી (ચલાલા) APMC', 'Dholka APMC': 'ધોળકા APMC',
    'Dholka(Koth) APMC': 'ધોળકા (કોઠ) APMC', 'Dholka(Market Yard Veg) APMC': 'ધોળકા (માર્કેટ યાર્ડ શાકભાજી) APMC',
    'Dhoraji APMC': 'ધોરાજી APMC', 'Dhragradhra APMC': 'ધ્રાંગધ્રા APMC', 'Dhrol APMC': 'ધ્રોલ APMC',
    'Diyodar APMC': 'દિયોદર APMC', 'Gadada APMC': 'ગઢડા APMC', 'Gariyadar APMC': 'ગારિયાધાર APMC',
    'Garudeshwal APMC': 'ગરુડેશ્વર APMC', 'Godhra APMC': 'ગોધરા APMC', 'Godhra Kakanpur APMC': 'ગોધરા કાકનપુર APMC',
    'Godhra(Timbaroad) APMC': 'ગોધરા (ટીમ્બારોડ) APMC', 'Gogamba APMC': 'ગોગાંબા APMC',
    'Gogamba(Similiya) APMC': 'ગોગાંબા (સીમલીયા) APMC', 'Gondal APMC': 'ગોંડલ APMC',
    'Gondal(Veg.market Gondal) APMC': 'ગોંડલ (શાકભાજી માર્કેટ ગોંડલ) APMC', 'Hadad     APMC': 'હડદ APMC',
    'Halol APMC': 'હાલોલ APMC', 'Harij APMC': 'હારીજ APMC', 'Hasot APMC': 'હાંસોટ APMC',
    'Hasot(Elav) APMC': 'હાંસોટ (ઇલાવ) APMC', 'Himatnagar APMC': 'હિંમતનગર APMC',
    'Himatnagar(Gambhoi) APMC': 'હિંમતનગર (ગાંભોઈ) APMC',
    'Himatnagar(Veg.Market Himatnagar) APMC': 'હિંમતનગર (શાકભાજી માર્કેટ હિંમતનગર) APMC',
    'Idar APMC': 'ઇડર APMC', 'Idar(Jadar) APMC': 'ઇડર (જાદર) APMC', 'Jam Jodhpur APMC': 'જામજોધપુર APMC',
    'Jam Khambalia APMC': 'જામખંભાળિયા APMC', 'Jambusar APMC': 'જંબુસર APMC',
    'Jambusar(Kaavi) APMC': 'જંબુસર (કાવી) APMC', 'Jamkandorna APMC': 'જામકંડોરણા APMC',
    'Jamnagar APMC': 'જામનગર APMC', 'Jasdan APMC': 'જસદણ APMC', 'Jasdan(Vichhiya) APMC': 'જસદણ (વિછીયા) APMC',
    'Jetpur APMC': 'જેતપુર APMC', 'Jetpur(Dist.Rajkot) APMC': 'જેતપુર (રાજકોટ) APMC',
    'Upleta APMC': 'ઉપલેટા APMC', 'Jetpur-Pavi APMC': 'જેતપુર-પાવી APMC', 'Jhagadiya APMC': 'ઝઘડિયા APMC',
    'Jhalod APMC': 'ઝાલોદ APMC', 'Jodiya APMC': 'જોડિયા APMC', 'Junagadh APMC': 'જૂનાગઢ APMC',
    'Junagadh(Veg,Yard, Junagadh) APMC': 'જૂનાગઢ (શાકભાજી યાર્ડ જૂનાગઢ) APMC', 'K.Mandvi APMC': 'કચ્છ માંડવી APMC',
    'KUKARMUNDA APMC': 'કુકરમુંડા APMC', 'Kadi APMC': 'કડી APMC',
    'Kadi(Kadi cotton Yard) APMC': 'કડી (કપાસ યાર્ડ કડી) APMC', 'Kalawad APMC': 'કાલાવડ APMC',
    'Kalediya APMC': 'કલેડિયા APMC', 'Kalol APMC': 'કલોલ APMC',
    'Kalol(Veg,Market,Kalol) APMC': 'કલોલ (શાકભાજી માર્કેટ કલોલ) APMC', 'Kapadanj(Moti Jaher) APMC': 'કપડવંજ (મોટી ઝેર) APMC',
    'Kapadvanj APMC': 'કપડવંજ APMC', 'Karjan APMC': 'કરજણ APMC', 'Kathlal APMC': 'કઠલાલ APMC',
    'Kawant APMC': 'કવાંટ APMC', 'Keshod APMC': 'કેશોદ APMC', 'Khambha APMC': 'ખંભા APMC',
    'Khambhat APMC': 'ખંભાત APMC', 'Khambhat(Grain Market) APMC': 'ખંભાત (અનાજ માર્કેટ) APMC',
    'Khambhat(Veg Yard Khambhat) APMC': 'ખંભાત (શાકભાજી યાર્ડ ખંભાત) APMC', 'Khanpur APMC': 'ખાનપુર APMC',
    'Kheda APMC': 'ખેડા APMC', 'Kheda(Nayaka) APMC': 'ખેડા (નાયકા) APMC',
    'Khedbrahma(Lambadia) APMC': 'ખેડબ્રહ્મા (લાંબડિયા) APMC', 'Khedbrahma(Posina) APMC': 'ખેડબ્રહ્મા (પોશીના) APMC',
    'Kodinar APMC': 'કોડીનાર APMC', 'Kodinar(Dollasa) APMC': 'કોડીનાર (ડોળાસા) APMC',
    'Kosamba APMC': 'કોસંબા APMC', 'Kosamba(Vankal) APMC': 'કોસંબા (વાનકલ) APMC',
    'Kosamba(Zangvav) APMC': 'કોસંબા (ઝાંઝવાવ) APMC', 'Kutiyana APMC': 'કુતિયાણા APMC',
    'Lakhani APMC': 'લાખાણી APMC', 'Lakhtar APMC': 'લખતર APMC', 'Lalpur APMC': 'લાલપુર APMC',
    'Lathi APMC': 'લાઠી APMC', 'Limbdi APMC': 'લીંબડી APMC', 'Limkheda APMC': 'લીમખેડા APMC',
    'Lunavada APMC': 'લુણાવાડા APMC', 'Lunawada APMC': 'લુણાવાડા APMC', 'Lunavada(Kobamba) APMC': 'લુણાવાડા (કોબાંબા) APMC',
    'Mahuva APMC': 'મહુવા APMC', 'Mahuva(Anaval) APMC': 'મહુવા (અનાવલ) APMC',
    'Mahuva(Station Road) APMC': 'મહુવા (સ્ટેશન રોડ) APMC', 'Malia Hatina APMC': 'માળિયા હાટીના APMC',
    'Malpur APMC': 'માલપુર APMC', 'Manavdar APMC': 'માણાવદર APMC', 'Mandal APMC': 'માણ્ડલ APMC',
    'Mandvi APMC': 'માંડવી APMC', 'Mandvi(Amba Paradi) APMC': 'માંડવી (આંબા પારડી) APMC',
    'Mangrol APMC': 'માંગરોળ APMC', 'Mansa APMC': 'માણસા APMC', 'Mansa(Manas Veg Yard) APMC': 'માણસા (માણસા વેજ યાર્ડ) APMC',
    'Matar APMC': 'માતર APMC', 'Matar(Limbasi) APMC': 'માતર (લીંબાસી) APMC', 'Meghraj APMC': 'મેઘરજ APMC',
    'Meghraj(Rellavada) APMC': 'મેઘરજ (રેલ્લાવાડા) APMC', 'Mehmadabad APMC': 'મહેમદાવાદ APMC',
    'Mehmadabad(Veg ,market) APMC': 'મહેમદાવાદ (શાકભાજી માર્કેટ) APMC', 'Mehsana APMC': 'મહેસાણા APMC',
    'Mehsana(Jornang) APMC': 'મહેસાણા (જોરનાંગ) APMC', 'Mehsana(Mehsana Veg) APMC': 'મહેસાણા (મહેસાણા વેજ) APMC',
    'Modasa APMC': 'મોડાસા APMC', 'Modasa(Tintoi) APMC': 'મોડાસા (ટીંટોઈ) APMC', 'Modasar APMC': 'મોડાસર APMC',
    'Morbi APMC': 'મોરબી APMC', 'Morva Hafad APMC': 'મોરવા હડફ APMC', 'Muli APMC': 'મૂલી APMC',
    'Mundra APMC': 'મુન્દ્રા APMC', 'Nadiad APMC': 'નડિયાદ APMC', 'Nadiyad(Chaklasi) APMC': 'નડિયાદ (ચકલાસી) APMC',
    'Nadiyad(Piplag) APMC': 'નડિયાદ (પીપલગ) APMC', 'Nakhatrana APMC': 'નખત્રાણા APMC',
    'Nasvadi APMC': 'નસવાડી APMC', 'Navsari APMC': 'નવસારી APMC', 'Nizar APMC': 'નિઝર APMC',
    'Nizar(Rumkitalav) APMC': 'નિઝર (રૂમકીતળાવ) APMC', 'Padra APMC': 'પાદરા APMC',
    'Palanpur APMC': 'પાલનપુર APMC', 'Palanpur(Veg,Yard Palanpur) APMC': 'પાલનપુર (શાકભાજી યાર્ડ પાલનપુર) APMC',
    'Palitana APMC': 'પાલીતાણા APMC', 'Panthawada APMC': 'પંથવાડા APMC', 'Panvad APMC': 'પાનવડ APMC',
    'Pardi APMC': 'પારડી APMC', 'Pardi(Motavagachiya) APMC': 'પારડી (મોટાવાઘછીયા) APMC',
    'Pardi(Rohinee) APMC': 'પારડી (રોહિણી) APMC', 'Pardi(Ugvada) APMC': 'પારડી (ઉગવાડા) APMC',
    'Pardi(Vapi) APMC': 'પારડી (વાપી) APMC', 'Patan APMC': 'પાટણ APMC',
    'Patan(Veg,Yard Patan) APMC': 'પાટણ (શાકભાજી યાર્ડ પાટણ) APMC', 'Petlad APMC': 'પેટલાદ APMC',
    'Petlad(Veg Yard, Petlad) APMC': 'પેટલાદ (શાકભાજી યાર્ડ પેટલાદ) APMC', 'Porbandar APMC': 'પોરબંદર APMC',
    'Prantij APMC': 'પ્રાંતિજ APMC', 'Prantij(Salala) APMC': 'પ્રાંતિજ (સાલાલા) APMC',
    'Radhanpur APMC': 'રાધનપુર APMC', 'Radheja APMC': 'રાંધેજા APMC', 'Rajpipla APMC': 'રાજપીપળા APMC',
    'Rajula (Dungar) APMC': 'રાજુલા (ડુંગર) APMC', 'Rajula APMC': 'રાજુલા APMC', 'Rampura APMC': 'રામપુરા APMC',
    'Randheja(Chiloda) APMC': 'રાંધેજા (ચિલોડા) APMC',
    'Randheja(Veg.Market Gandhinagar) APMC': 'રાંધેજા (શાકભાજી બજાર ગાંધીનગર) APMC', 'Ranpur APMC': 'રાણપુર APMC',
    'Rapar APMC': 'રાપર APMC', 'S.Mandvi APMC': 'સુરત માંડવી APMC', 'Sami APMC': 'સમી APMC',
    'Sanad APMC': 'સાણંદ APMC', 'Santrampur APMC': 'સંતરામપુર APMC', 'Santrampur(Fathaepura) APMC': 'સંતramપુર (ફતેપુરા) APMC',
    'Savarkundla APMC': 'સાવરકુંડલા APMC', 'Savli APMC': 'સાવલી APMC', 'Savli(Desar) APMC': 'સાવલી (ડેસર) APMC',
    'Savli(Samlaya) APMC': 'સાવલી (સામલયા) APMC', 'Sayala APMC': 'સાયલા APMC', 'Selemba APMC': 'સેલેમ્બા APMC',
    'Selemba(Navgam Javli) APMC': 'સેલેમ્બા (નવગામ જાવલી) APMC', 'Shehra APMC': 'શહેરા APMC',
    'Shinor APMC': 'શિનોર APMC', 'Siddhpur APMC': 'સિદ્ધપુર APMC', 'Sojitra APMC': 'સોજિત્રા APMC',
    'Songadh APMC': 'સોનગઢ APMC', 'Songadh(Badarpada) APMC': 'સોનગઢ (બદરપાડા) APMC',
    'Songadh(Umrada) APMC': 'સોનગઢ (ઉમરડા) APMC', 'Surat APMC': 'સુરત APMC',
    'Talalagir APMC': 'તાલાલાગીર APMC', 'Taleja APMC': 'તળાજા APMC', 'Talod APMC': 'તલોદ APMC',
    'Talod(Harsol) APMC': 'તલોદ (હરસોલ) APMC', 'Tarapur APMC': 'તારાપુર APMC', 'Tejgarh APMC': 'તેજગઢ APMC',
    'Thalkala APMC': 'થલકલા APMC', 'Thara APMC': 'થરા APMC', 'Thara(Shihori) APMC': 'થરા (શિહોરી) APMC',
    'Tharad(Rah) APMC': 'થરાદ (રાહ) APMC', 'Thasara APMC': 'ઠાસરા APMC', 'Thasara(Dokar) APMC': 'ઠાસરા (ડોકર) APMC',
    'The Agricultural Produce Market Committee-Amreli': 'ધ એગ્રીકલ્ચરલ પ્રોડ્યુસ માર્કેટ કમિટી-અમરેલી',
    'Tilakwada APMC': 'તિલકવાડા APMC', 'Timbi APMC': 'ટીંબી APMC', 'Uchhal APMC': 'ઉચ્છલ APMC',
    'Uchhal(Karod) APMC': 'ઉચ્છલ (કરોડ) APMC', 'Umreth APMC': 'ઉમરેઠ APMC', 'Unava APMC': 'ઉનાવા APMC',
    'Vadali APMC': 'વડાલી APMC', 'Vadgam APMC': 'વડગામ APMC', 'Vadhvan APMC': 'વઢવાણ APMC',
    'Vadnagar APMC': 'વડનગર APMC', 'Vadnagar(Kheralu) APMC': 'વડનગર (ખેરાલુ) APMC',
    'Vadodara APMC': 'વડોદરા APMC', 'Vadodara(Navapura) APMC': 'વડોદરા (નવાપુરા) APMC',
    'Vadodara(Sayajipura) APMC': 'વડોદરા (સાયજીપુરા) APMC', 'Vaghai APMC': 'વાઘઈ APMC',
    'Vagodiya APMC': 'વાઘોડિયા APMC', 'Valia APMC': 'વાલીયા APMC', 'Valia(Nethrang) APMC': 'વાલીયા (નેત્રંગ) APMC',
    'Valod APMC': 'વાલોડ APMC', 'Valod(Buhari) APMC': 'વાલોડ (બુહારી) APMC', 'Valsad(Dungari) APMC': 'વલસાડ (ડુંગરી) APMC',
    'Vankaner APMC': 'વાંકાનેર APMC', 'Vankaner(Sub yard) APMC': 'વાંકાનેર (સબ યાર્ડ) APMC',
    'Vansda APMC': 'વાંસદા APMC', 'Vansda(Limzar) APMC': 'વાંસદા (લીમઝર) APMC', 'Varahi APMC': 'વારાહી APMC',
    'Vav APMC': 'વાવ APMC', 'Vijapur APMC': 'વિજાપુર APMC', 'Vijapur(Gojjariya) APMC': 'વિજાપુર (ગોઝારિયા) APMC',
    'Vijapur(Kukarvada) APMC': 'વિજાપુર (કુકરવાડા) APMC', 'Vijapur(Ladol) APMC': 'વિજાપુર (લાડોલ) APMC',
    'Vijapur(Vegetable) APMC': 'વિજાપુર (શાકભાજી) APMC', 'Vijaynagar(Kundlakap) APMC': 'વિજયનગર (કુંડલાકાપ) APMC',
    'Viramgam APMC': 'વિરમગામ APMC', 'Virpur APMC': 'વીરપુર APMC', 'Vyara(Paati) APMC': 'વ્યારા (પાટી) APMC',
    'Vyra APMC': 'વ્યારા APMC', 'Zalod(Sanjeli) APMC': 'ઝાલોદ (સંજેલી) APMC', 'Zalod(Zalod) APMC': 'ઝાલોદ (ઝાલોદ) APMC',
    'Amreli APMC': 'અમરેલી APMC', 'Junagadh APMC': 'જૂનાગઢ APMC',
    'Bhesan APMC': 'ભેસાણ APMC', 'Malia Hatina APMC': 'માળિયા હાટીના APMC',
    'Manavdar APMC': 'માણાવદર APMC', 'Vanthli APMC': 'વંથલી APMC',
    'Bhavnagar APMC': 'ભાવનગર APMC', 'Nadiad APMC': 'નડિયાદ APMC',
    'Bavla APMC': 'બાવળા APMC', 'Visnagar APMC': 'વિસનગર APMC',
    'Dhrol APMC': 'ધ્રોલ APMC', 'Mahuva APMC': 'મહુવા APMC',
    'Keshod APMC': 'કેશોદ APMC', 'Dhoraji APMC': 'ધોરાજી APMC',
    'Visavadar APMC': 'વિસાવદર APMC',
    'Anand APMC': 'આણંદ APMC', 'Borsad APMC': 'બોરસદ APMC',
    'Anklav APMC': 'આંકલાવ APMC',
    'Khambhat APMC': 'ખંભાત APMC', 'Petlad APMC': 'પેટલાદ APMC',
    'Sojitra APMC': 'સોજિત્રા APMC', 'Tarapur APMC': 'તારાપુર APMC', 'Umreth APMC': 'ઉમરેઠ APMC',
    'Modasa APMC': 'મોડાસા APMC', 'Himatnagar APMC': 'હિંમતનગર APMC',
    'Godhra APMC': 'ગોધરા APMC', 'Lunawada APMC': 'લુણાવાડા APMC',
    'Dahod APMC': 'દાહોદ APMC', 'Bardoli APMC': 'બારડોલી APMC',
    'Anjar APMC': 'અંજાર APMC', 'Bhuj APMC': 'ભુજ APMC',
    'Gandhidham APMC': 'ગાંધીધામ APMC', 'Mundra APMC': 'મુન્દ્રા APMC',
    'Dhanera APMC': 'ધાનેરા APMC', 'Tharad APMC': 'થરાદ APMC',
    'Halvad APMC': 'હળવદ APMC', 'Dhrangadhra APMC': 'ધ્રાંગધ્રા APMC',
    'Wadhwan APMC': 'વઢવાણ APMC', 'Vadhvan APMC': 'વઢવાણ APMC',
    'Chotila APMC': 'ચોટીલા APMC', 'Botad APMC': 'બોટાદ APMC',
    'Kodinar APMC': 'કોડીનાર APMC', 'Veraval APMC': 'વેરાવળ APMC',
    'Una APMC': 'ઊના APMC', 'Mangrol APMC': 'માંગરોળ APMC',
    'Talala APMC': 'તાલાલા APMC', 'Palitana APMC': 'પાલીતાણા APMC',
    'Sihor APMC': 'સિહોર APMC', 'Dabhoi APMC': 'ડભોઈ APMC',
    'Padra APMC': 'પાદરા APMC', 'Savli APMC': 'સાવલી APMC',
    'Navsari APMC': 'નવસારી APMC', 'Bilimora APMC': 'બીલીમોરા APMC',
    'Valsad APMC': 'વલસાડ APMC', 'Vapi APMC': 'વાપી APMC',
    'Kadi APMC': 'કડી APMC', 'Vijapur APMC': 'વિજાપુર APMC',
    'Patan APMC': 'પાટણ APMC', 'Sidhpur APMC': 'સિદ્ધપુર APMC',

    // Extra district name variants from DB
    'Chhota Udepur': 'છોટા ઉદેપુર', 'Dangs': 'ડાંગ',
    'Devbhumi Dwarka': 'દેવભૂમિ દ્વારકા',

    // --- Status / misc ---
    'active': 'સક્રિય', 'No Arrival': 'કોઈ આવક નથી',
    'No data found.': 'કોઈ ડેટા મળ્યો નથી.',
    'No district data found.': 'કોઈ જિલ્લા ડેટા મળ્યો નથી.',
    'No markets found matching the filters.': 'ફિલ્ટર્સ સાથે મેળ ખાતા કોઈ બજારો મળ્યા નથી.',
    'No pricing data available to plot.': 'પ્લોટ કરવા માટે કોઈ ભાવ ડેટા ઉપલબ્ધ નથી.',
};

// Build reverse map for GU_DATA
const EN_DATA = {};
Object.keys(GU_DATA).forEach(key => {
    EN_DATA[GU_DATA[key]] = key;
});

// Reverse mapping EN←GU (for switching back)
const EN_ORIGINALS = {};
Object.keys(GU_TRANSLATIONS).forEach(key => {
    EN_ORIGINALS[GU_TRANSLATIONS[key]] = key;
});

// Intelligent, multi-pass lookup helper
function translateText(text, lang) {
    if (text === null || text === undefined) return '';
    const str = typeof text === 'string' ? text : String(text);
    // Normalize all whitespace variants (non-breaking space, double spaces) to single space
    const cleanText = str.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleanText) return str;

    try {
        if (lang === 'gu') {
            // 1. Direct dictionary lookup
            if (GU_DATA[cleanText]) return GU_DATA[cleanText];
            if (GU_TRANSLATIONS[cleanText]) return GU_TRANSLATIONS[cleanText];

            // 2. Case-insensitive dictionary lookup
            const lower = cleanText.toLowerCase();
            for (const key in GU_DATA) {
                if (key.toLowerCase().replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim() === lower) {
                    return GU_DATA[key];
                }
            }
            for (const key in GU_TRANSLATIONS) {
                if (key.toLowerCase().replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim() === lower) {
                    return GU_TRANSLATIONS[key];
                }
            }

            // 3. Smart Market Name translator for dynamic APMC strings
            if (/APMC|Market|Yard|Committee/i.test(cleanText)) {
                let place = cleanText;

                // Strip prefixes and suffixes
                place = place.replace(/^The Agricultural Produce Market Committee-?/i, '');
                place = place.replace(/^APMC[\s\u00a0\-_]*/i, '').replace(/[\s\u00a0\-_]*APMC$/i, '');
                place = place.replace(/^APMC/i, '').replace(/APMC$/i, '').trim();

                // Extract sub-yard descriptor in parentheses if present
                let subInfo = '';
                const subYardsMap = {
                    'Veg.Sub Yard': 'શાકભાજી સબ યાર્ડ',
                    'Veg,Sub Yard': 'શાકભાજી સબ યાર્ડ',
                    'Veg. Yard': 'શાકભાજી યાર્ડ',
                    'Veg Yard': 'શાકભાજી યાર્ડ',
                    'Veg.market': 'શાકભાજી માર્કેટ',
                    'Veg.Market': 'શાકભાજી માર્કેટ',
                    'Veg,Market': 'શાકભાજી માર્કેટ',
                    'Fruit Market': 'ફળ બજાર',
                    'Flower Market': 'ફૂલ બજાર',
                    'Grain Market': 'અનાજ માર્કેટ',
                    'Sub yard': 'સબ યાર્ડ',
                    'Veg': 'શાકભાજી'
                };
                const bracketMatch = place.match(/\((.*?)\)/);
                if (bracketMatch) {
                    const rawSub = bracketMatch[1].trim();
                    const translatedSub = subYardsMap[rawSub] || GU_DATA[rawSub] || GU_TRANSLATIONS[rawSub] || rawSub;
                    subInfo = ' (' + translatedSub + ')';
                    place = place.replace(bracketMatch[0], '').trim();
                }

                // Look up town / place name
                let guPlace = GU_DATA[place] || GU_TRANSLATIONS[place];
                if (!guPlace) {
                    const placeLower = place.toLowerCase();
                    for (const k in GU_DATA) {
                        if (k.toLowerCase() === placeLower) {
                            guPlace = GU_DATA[k];
                            break;
                        }
                    }
                }

                if (guPlace) {
                    return guPlace + subInfo + ' APMC';
                }

                // Fallback: substring matching for embedded town names
                for (const key in GU_DATA) {
                    if (key.length > 2 && !key.includes('(') && !key.includes('APMC') && place.toLowerCase().includes(key.toLowerCase())) {
                        const escapedKey = key.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
                        const regex = new RegExp('\\b' + escapedKey + '\\b', 'gi');
                        place = place.replace(regex, GU_DATA[key]);
                    }
                }

                if (!place.includes('APMC') && !place.includes('એપીએમસી')) {
                    place = place + subInfo + ' APMC';
                }
                return place.trim();
            }

            return cleanText;
        } else {
            // Reverse Translation (GU -> EN)
            if (EN_DATA[cleanText]) return EN_DATA[cleanText];
            if (EN_ORIGINALS[cleanText]) return EN_ORIGINALS[cleanText];

            const cleanGu = cleanText.replace(/\s*APMC$/i, '').trim();
            if (EN_DATA[cleanGu]) return EN_DATA[cleanGu] + ' APMC';

            return cleanText;
        }
    } catch (err) {
        console.warn('translateText error for:', text, err);
        return cleanText;
    }
}

// Current state
let currentLang = localStorage.getItem('agriflow_lang') || 'en';
let currentUnit = localStorage.getItem('agriflow_unit') || 'qtl';

/* --- Apply Language --- */
function applyLanguage(lang) {
    currentLang = lang;
    localStorage.setItem('agriflow_lang', lang);

    // 1. Translate all [data-i18n] labelled elements
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (lang === 'gu') {
            let lookupKey = key;
            if (currentUnit === '20kg') {
                lookupKey = key.replace('₹/Qtl', '₹/20kg');
            }
            const translated = GU_TRANSLATIONS[lookupKey] || GU_TRANSLATIONS[key];
            if (translated) el.textContent = translated;
        } else {
            let restoreKey = key;
            if (currentUnit === '20kg') {
                restoreKey = key.replace('₹/Qtl', '₹/20kg');
            }
            el.textContent = restoreKey;
        }
    });

    // 2. Handle placeholder translations
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.getAttribute('data-i18n-placeholder');
        if (lang === 'gu' && GU_TRANSLATIONS[key]) {
            el.placeholder = GU_TRANSLATIONS[key];
        } else {
            el.placeholder = key;
        }
    });

    // 3. Translate dynamic data: crop names (.crop-name)
    document.querySelectorAll('.crop-name').forEach(el => {
        if (lang === 'gu') {
            if (!el.getAttribute('data-en')) el.setAttribute('data-en', el.textContent.trim());
            el.textContent = translateText(el.getAttribute('data-en'), 'gu');
        } else if (el.getAttribute('data-en')) {
            el.textContent = el.getAttribute('data-en');
        }
    });

    // 4. Translate district card titles
    document.querySelectorAll('.district-card-title span:first-child').forEach(el => {
        if (lang === 'gu') {
            if (!el.getAttribute('data-en')) el.setAttribute('data-en', el.textContent.trim());
            el.textContent = translateText(el.getAttribute('data-en'), 'gu');
        } else if (el.getAttribute('data-en')) {
            el.textContent = el.getAttribute('data-en');
        }
    });

    // 5. Translate district stat values (district name in market cards)
    document.querySelectorAll('.district-stat-val').forEach(el => {
        const text = el.textContent.trim();
        // Only translate if it's a known district name (no numbers/symbols)
        if (text && !text.includes('₹') && !text.includes('MT') && !text.match(/^\d/)) {
            if (lang === 'gu') {
                if (!el.getAttribute('data-en')) el.setAttribute('data-en', text);
                const translated = translateText(el.getAttribute('data-en'), 'gu');
                if (translated !== el.getAttribute('data-en')) el.textContent = translated;
            } else if (el.getAttribute('data-en')) {
                el.textContent = el.getAttribute('data-en');
            }
        }
    });

    // 6. Translate ticker commodity names
    document.querySelectorAll('.ticker-comm-name').forEach(el => {
        if (lang === 'gu') {
            if (!el.getAttribute('data-en')) el.setAttribute('data-en', el.textContent.trim());
            el.textContent = translateText(el.getAttribute('data-en'), 'gu');
        } else if (el.getAttribute('data-en')) {
            el.textContent = el.getAttribute('data-en');
        }
    });

    // 7. Translate select option texts (commodity/market selectors)
    document.querySelectorAll('#commoditySelect option, #analyticCommodity option, #analyticMarket option').forEach(opt => {
        if (opt.getAttribute('data-i18n')) return; // Skip already handled
        if (lang === 'gu') {
            if (!opt.getAttribute('data-en')) opt.setAttribute('data-en', opt.textContent.trim());
            opt.textContent = translateText(opt.getAttribute('data-en'), 'gu');
        } else if (opt.getAttribute('data-en')) {
            opt.textContent = opt.getAttribute('data-en');
        }
    });

    // 8. Translate category badges
    document.querySelectorAll('.badge.badge-info').forEach(el => {
        if (lang === 'gu') {
            if (!el.getAttribute('data-en')) el.setAttribute('data-en', el.textContent.trim());
            el.textContent = translateText(el.getAttribute('data-en'), 'gu');
        } else if (el.getAttribute('data-en')) {
            el.textContent = el.getAttribute('data-en');
        }
    });

    // 9. Translate insight labels & values (market names / commodity names in dashboard cards)
    document.querySelectorAll('.insight-label, .insight-value').forEach(el => {
        // Only translate text nodes (skip elements with child data-price-qtl spans)
        if (el.querySelector('[data-price-qtl]') || el.querySelector('[data-unit-label]')) return;
        const text = el.textContent.trim();
        if (text && !text.includes('₹') && !text.includes('MT') && !text.match(/^[\d.]+$/)) {
            if (lang === 'gu') {
                if (!el.getAttribute('data-en')) el.setAttribute('data-en', text);
                const translated = translateText(el.getAttribute('data-en'), 'gu');
                if (translated !== el.getAttribute('data-en')) el.textContent = translated;
            } else if (el.getAttribute('data-en')) {
                el.textContent = el.getAttribute('data-en');
            }
        }
    });

    // 10. Translate gainers/losers commodity names
    document.querySelectorAll('.settings-card div[style*="dashed"] span:first-child').forEach(el => {
        if (el.style.fontWeight === '600' || el.style.fontWeight === 'bold') {
            if (lang === 'gu') {
                if (!el.getAttribute('data-en')) el.setAttribute('data-en', el.textContent.trim());
                el.textContent = translateText(el.getAttribute('data-en'), 'gu');
            } else if (el.getAttribute('data-en')) {
                el.textContent = el.getAttribute('data-en');
            }
        }
    });

    // 11. Translate market card h3 names (APMC market name)
    document.querySelectorAll('.market-card h3').forEach(el => {
        if (lang === 'gu') {
            if (!el.getAttribute('data-en')) el.setAttribute('data-en', el.textContent.trim());
            const translated = translateText(el.getAttribute('data-en'), 'gu');
            if (translated !== el.getAttribute('data-en')) el.textContent = translated;
        } else if (el.getAttribute('data-en')) {
            el.textContent = el.getAttribute('data-en');
        }
    });

    // 12. Universal data-translate handler (catches all tagged dynamic data)
    document.querySelectorAll('[data-translate]').forEach(el => {
        if (lang === 'gu') {
            if (!el.getAttribute('data-en')) el.setAttribute('data-en', el.textContent.trim());
            el.textContent = translateText(el.getAttribute('data-en'), 'gu');
        } else if (el.getAttribute('data-en')) {
            el.textContent = el.getAttribute('data-en');
        }
    });

    // 13. Translate ALL select option texts (district/market/commodity/category/date dropdowns)
    document.querySelectorAll('select.table-select option, select.form-control option, select.chart-select option').forEach(opt => {
        if (opt.getAttribute('data-i18n')) return; // Skip already handled
        const val = opt.value;
        if (!val && !opt.getAttribute('data-translate')) return; // Skip empty-value options without data-translate
        if (lang === 'gu') {
            if (!opt.getAttribute('data-en')) opt.setAttribute('data-en', opt.textContent.trim());
            let text = opt.getAttribute('data-en');
            let translated = translateText(text, 'gu');
            if (translated === text) {
                // Try month replacements for dates
                const months = {
                    'January': 'જાન્યુઆરી', 'February': 'ફેબ્રુઆરી', 'March': 'માર્ચ', 'April': 'એપ્રિલ',
                    'May': 'મે', 'June': 'જૂન', 'July': 'જુલાઈ', 'August': 'ઓગસ્ટ',
                    'September': 'સપ્ટેમ્બર', 'October': 'ઓક્ટોબર', 'November': 'નવેમ્બર', 'December': 'ડિસેમ્બર',
                    'Jan': 'જાન્યુ', 'Feb': 'ફેબ્રુ', 'Mar': 'માર્ચ', 'Apr': 'એપ્રિલ', 'Jun': 'જૂન', 'Jul': 'જુલાઈ',
                    'Aug': 'ઓગસ્ટ', 'Sep': 'સપ્ટે', 'Oct': 'ઓક્ટો', 'Nov': 'નવે', 'Dec': 'ડિસે'
                };
                for (const [enMonth, guMonth] of Object.entries(months)) {
                    text = text.replace(enMonth, guMonth);
                }
                translated = text;
            }
            opt.textContent = translated;
        } else if (opt.getAttribute('data-en')) {
            opt.textContent = opt.getAttribute('data-en');
        }
    });

    // 14. Translate dynamic date fields
    document.querySelectorAll('.date-translate').forEach(el => {
        if (el.querySelector('[data-price-qtl]') || el.querySelector('[data-unit-label]')) return;
        if (lang === 'gu') {
            if (!el.getAttribute('data-en')) el.setAttribute('data-en', el.textContent.trim());
            let text = el.getAttribute('data-en');
            const months = {
                'January': 'જાન્યુઆરી', 'February': 'ફેબ્રુઆરી', 'March': 'માર્ચ', 'April': 'એપ્રિલ',
                'May': 'મે', 'June': 'જૂન', 'July': 'જુલાઈ', 'August': 'ઓગસ્ટ',
                'September': 'સપ્ટેમ્બર', 'October': 'ઓક્ટોબર', 'November': 'નવેમ્બર', 'December': 'ડિસેમ્બર',
                'Jan': 'જાન્યુ', 'Feb': 'ફેબ્રુ', 'Mar': 'માર્ચ', 'Apr': 'એપ્રિલ', 'Jun': 'જૂન', 'Jul': 'જુલાઈ',
                'Aug': 'ઓગસ્ટ', 'Sep': 'સપ્ટે', 'Oct': 'ઓક્ટો', 'Nov': 'નવે', 'Dec': 'ડિસે'
            };
            for (const [enMonth, guMonth] of Object.entries(months)) {
                text = text.replace(enMonth, guMonth);
            }
            el.textContent = text;
        } else if (el.getAttribute('data-en')) {
            el.textContent = el.getAttribute('data-en');
        }
    });

    // 15. Translate commodity card titles in card view
    document.querySelectorAll('.commodity-card-name').forEach(el => {
        if (lang === 'gu') {
            if (!el.getAttribute('data-en')) el.setAttribute('data-en', el.textContent.trim());
            el.textContent = translateText(el.getAttribute('data-en'), 'gu');
        } else if (el.getAttribute('data-en')) {
            el.textContent = el.getAttribute('data-en');
        }
    });

    // 16. Translate category badges
    document.querySelectorAll('[data-category-badge]').forEach(el => {
        if (lang === 'gu') {
            if (!el.getAttribute('data-en')) el.setAttribute('data-en', el.textContent.trim());
            el.textContent = translateText(el.getAttribute('data-en'), 'gu');
        } else if (el.getAttribute('data-en')) {
            el.textContent = el.getAttribute('data-en');
        }
    });

    // 17. Translate pagination summary text ("Showing 1 to 20 of 100 entries")
    document.querySelectorAll('.pagination-info').forEach(el => {
        const start = el.getAttribute('data-start');
        const end = el.getAttribute('data-end');
        const total = el.getAttribute('data-total');
        if (start && end && total) {
            if (lang === 'gu') {
                el.textContent = `${total} માંથી ${start} થી ${end} એન્ટ્રી દર્શાવી રહ્યા છીએ`;
            } else {
                el.textContent = `Showing ${start} to ${end} of ${total} entries`;
            }
        }
    });

    // 18. Apply localized weight unit labels
    const unitLabel = currentUnit === '20kg' ? (lang === 'gu' ? '/20 કિગ્રા' : '/20kg') : (lang === 'gu' ? '/ક્વિ' : '/Qtl');
    document.querySelectorAll('[data-unit-label]').forEach(el => {
        el.textContent = unitLabel;
    });

    // Update html lang attribute
    document.documentElement.lang = lang === 'gu' ? 'gu' : 'en';

    // Sync header and sidebar buttons if updateSidebarLangBtns exists
    if (typeof updateSidebarLangBtns === 'function') {
        updateSidebarLangBtns(lang);
    }

    // Broadcast languageChanged custom event
    window.dispatchEvent(new CustomEvent('languageChanged', { detail: { lang: lang } }));

    // Update Chart translations
    updateAllChartTranslations(lang);
}

/* --- Update All Chart Translations --- */
function updateAllChartTranslations(lang) {
    // 1. Market Commodities Bar Chart (horizontal bar chart in markets.html)
    if (window.marketCommoditiesChart && window.marketCommoditiesChart._rawLabels) {
        window.marketCommoditiesChart.data.labels = window.marketCommoditiesChart._rawLabels.map(l => translateText(l, lang));
        window.marketCommoditiesChart.update();
    }

    // 2. Price Trend 7-Day Line Chart (dashboard.html)
    if (window._lastTrendData) {
        renderPriceTrendChart(window._lastTrendData);
    } else if (window.priceTrendChart && window.priceTrendChart._rawLabels) {
        window.priceTrendChart.data.labels = window.priceTrendChart._rawLabels.map(l => translateText(l, lang));
        window.priceTrendChart.update();
    }

    // 3. Commodity Category Donut Chart (dashboard.html)
    if (window.commodityDonutChart && window.commodityDonutChart._rawLabels) {
        window.commodityDonutChart.data.labels = window.commodityDonutChart._rawLabels.map(l => translateText(l, lang));
        window.commodityDonutChart.update();
    }

    // 4. Analytics page charts (analytics.html)
    if (window.AC && window.AC.charts) {
        for (const key in window.AC.charts) {
            const chart = window.AC.charts[key];
            if (chart && chart._rawLabels) {
                chart.data.labels = chart._rawLabels.map(l => translateText(l, lang));
                chart.update();
            }
        }
    }
}

/* --- Apply Weight Unit --- */
function applyWeightUnit(unit) {
    currentUnit = unit;
    localStorage.setItem('agriflow_unit', unit);

    const divisor = unit === '20kg' ? 5 : 1;
    const unitLabel = unit === '20kg' ? (currentLang === 'gu' ? '/20 કિગ્રા' : '/20kg') : (currentLang === 'gu' ? '/ક્વિ' : '/Qtl');

    // Recalculate all price elements
    document.querySelectorAll('[data-price-qtl]').forEach(el => {
        const basePrice = parseFloat(el.getAttribute('data-price-qtl'));
        if (isNaN(basePrice)) return;
        const converted = Math.round(basePrice / divisor);
        el.textContent = '₹' + converted.toLocaleString('en-IN');
    });

    // Swap all unit labels
    document.querySelectorAll('[data-unit-label]').forEach(el => {
        el.textContent = unitLabel;
    });

    // Update table headers and tags that contain price unit references
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (key && (key.includes('₹/Qtl') || key.includes('₹/20kg'))) {
            let newKey = unit === '20kg' ? key.replace('₹/Qtl', '₹/20kg') : key.replace('₹/20kg', '₹/Qtl');
            if (currentLang === 'gu') {
                let translated = GU_TRANSLATIONS[newKey] || GU_TRANSLATIONS[key];
                if (!translated) {
                    translated = translateText(newKey, 'gu');
                }
                el.textContent = translated || newKey;
            } else {
                el.textContent = newKey;
            }
        }
    });

    // Dispatch global event for page charts to re-render with the new unit
    window.dispatchEvent(new CustomEvent('weightUnitChanged', { detail: { unit: unit } }));

    // Re-render chart translations / unit values if needed
    updateAllChartTranslations(currentLang);
}

/* --- Initialize Toggle Controls --- */
function initI18n() {
    // Language Toggle
    const langToggle = document.getElementById('langToggle');
    if (langToggle) {
        const langBtns = langToggle.querySelectorAll('.toggle-btn');
        langBtns.forEach(btn => {
            if (btn.getAttribute('data-val') === currentLang) {
                langBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            }
            btn.addEventListener('click', () => {
                langBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                applyLanguage(btn.getAttribute('data-val'));
            });
        });
    }

    // Weight Unit Toggle
    const unitToggle = document.getElementById('unitToggle');
    if (unitToggle) {
        const unitBtns = unitToggle.querySelectorAll('.toggle-btn');
        unitBtns.forEach(btn => {
            if (btn.getAttribute('data-val') === currentUnit) {
                unitBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            }
            btn.addEventListener('click', () => {
                unitBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                applyWeightUnit(btn.getAttribute('data-val'));
            });
        });
    }

    // Apply saved preferences on page load
    if (currentLang !== 'en') {
        applyLanguage(currentLang);
    }
    if (currentUnit !== 'qtl') {
        applyWeightUnit(currentUnit);
    }
}
