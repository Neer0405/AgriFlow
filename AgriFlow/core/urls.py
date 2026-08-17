from django.urls import path
from . import views

urlpatterns = [
    path('', views.dashboard, name='dashboard'),
    path('markets/', views.markets, name='markets'),
    path('commodities/', views.commodities, name='commodities'),
    path('analytics/', views.analytics, name='analytics'),
    path('settings/', views.settings_page, name='settings'),
    path('admin-sync/', views.admin_sync, name='admin_sync'),
    path('commodity-detail/', views.commodity_detail, name='commodity_detail'),
    
    # API endpoints for charts/AJAX updates
    path('api/dashboard-charts/', views.dashboard_charts_api, name='dashboard_charts_api'),
    path('api/analytics-charts/', views.analytics_charts_api, name='analytics_charts_api'),
    path('api/sync/', views.sync_mongodb_view, name='sync_mongodb_api'),
    path('api/sync-date/', views.api_sync_date, name='api_sync_date'),
    path('api/start-sync/', views.api_start_sync, name='api_start_sync'),
    path('api/sync-progress/', views.api_sync_progress, name='api_sync_progress'),
    path('api/search/', views.api_global_search, name='api_global_search'),
    # ML Prediction endpoints
    path('api/ml-predictions/', views.api_ml_predictions, name='api_ml_predictions'),
    path('api/commodity-forecast/', views.api_commodity_forecast, name='api_commodity_forecast'),
]
