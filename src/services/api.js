import axios from 'axios';

// local backend default runs on 9000; env var can override when needed
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://127.0.0.1:9000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const AUTH_ENDPOINT_PREFIXES = ['/auth/login', '/auth/register', '/auth/store-register', '/auth/forgot-password', '/auth/forgot-password/request-otp'];

const isAuthEndpointRequest = (configOrError) => {
  const url = String(configOrError?.url || configOrError?.config?.url || '').trim().toLowerCase();
  if (!url) return false;
  return AUTH_ENDPOINT_PREFIXES.some((prefix) => url.startsWith(prefix));
};

api.interceptors.request.use((config) => {
  try {
    if (isAuthEndpointRequest(config)) {
      return config;
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (_err) {
    // If storage is unavailable, continue request without auth header.
  }
  return config;
});

const isAuthTokenError = (error) => {
  const statusCode = Number(error?.response?.status || 0);
  const detail = String(error?.response?.data?.detail || '').toLowerCase();
  if (statusCode !== 401) {
    return false;
  }
  return detail.includes('invalid or expired token')
    || detail.includes('invalid token')
    || detail.includes('expired token')
    || detail.includes('expired')
    || detail.includes('invalid token payload')
    || detail.includes('user not found for token')
    || detail.includes('missing or invalid authorization header');
};

const normalizeApiDetail = (detail) => {
  if (detail == null) return '';
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    const parts = detail
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          return item.msg || item.message || JSON.stringify(item);
        }
        return String(item);
      })
      .filter(Boolean);
    return parts.join(', ');
  }
  if (typeof detail === 'object') {
    return detail.msg || detail.message || JSON.stringify(detail);
  }
  return String(detail);
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Ensure UI never receives raw objects/arrays in error detail for rendering.
    try {
      if (error?.response?.data && 'detail' in error.response.data) {
        error.response.data.detail = normalizeApiDetail(error.response.data.detail);
      }
    } catch (_err) {
      // Keep original error untouched if normalization fails.
    }

    if (typeof window !== 'undefined' && isAuthTokenError(error) && !isAuthEndpointRequest(error)) {
      try {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      } catch (_err) {
        // Ignore storage cleanup failures and continue redirect flow.
      }

      const currentPath = window.location.pathname || '/';
      if (currentPath !== '/login') {
        const nextPath = encodeURIComponent(`${currentPath}${window.location.search || ''}`);
        window.location.assign(`/login?session=expired&next=${nextPath}`);
      }
    }
    return Promise.reject(error);
  }
);

const LIVE_PRICE_CACHE_TTL_MS = 45 * 1000;
let livePriceCache = {};

// Auth APIs
export const login = async (email, password) => {
  try {
    const operatingSystem = typeof window !== 'undefined'
      ? (
          window.navigator?.userAgentData?.platform
          || window.navigator?.platform
          || window.navigator?.userAgent
          || ''
        )
      : '';
    const response = await api.post('/auth/login', { email, password, operating_system: operatingSystem });
    return response.data;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

export const register = async (user) => {
  try {
    const response = await api.post('/auth/register', user);
    return response.data;
  } catch (error) {
    console.error('Register error:', error);
    throw error;
  }
};

export const forgotPassword = async (email, newPassword) => {
  throw new Error('Use requestPasswordResetOtp + confirmPasswordResetOtp flow');
};

export const requestPasswordResetOtp = async (email) => {
  try {
    const response = await api.post('/auth/forgot-password/request-otp', {
      email,
    });
    return response.data;
  } catch (error) {
    console.error('Request forgot password OTP error:', error);
    throw error;
  }
};

export const confirmPasswordResetOtp = async (email, otpCode, newPassword) => {
  try {
    const response = await api.post('/auth/forgot-password', {
      email,
      otp_code: otpCode,
      new_password: newPassword,
    });
    return response.data;
  } catch (error) {
    console.error('Confirm forgot password OTP error:', error);
    throw error;
  }
};

export const getUserProfile = async (userId, userContext = {}) => {
  try {
    const response = await api.get(`/profile/${userId}`, {
      params: {
        name: userContext?.name || '',
        email: userContext?.email || '',
        phone: userContext?.phone || '',
        location: userContext?.location || '',
        role: userContext?.role || 'farmer',
        created_at: userContext?.created_at || '',
      },
      timeout: 10000,
    });
    return response.data;
  } catch (error) {
    console.error('Get user profile error:', error);
    throw error;
  }
};

export const updateUserProfile = async (userId, payload, userContext = {}) => {
  try {
    const response = await api.patch(
      `/profile/${userId}`,
      {
        ...(payload || {}),
        user_context: userContext,
      },
      {
        timeout: 10000,
      }
    );
    return response.data;
  } catch (error) {
    console.error('Update user profile error:', error);
    throw error;
  }
};

export const changeUserPassword = async (userId, currentPassword, newPassword) => {
  try {
    const response = await api.post('/auth/change-password', {
      user_id: userId,
      current_password: currentPassword,
      new_password: newPassword,
    });
    return response.data;
  } catch (error) {
    console.error('Change password error:', error);
    throw error;
  }
};

export const getAccountNetworkSuggestions = async ({ role = 'all', query = '', limit = 30 } = {}) => {
  try {
    const response = await api.get('/auth/network/suggestions', {
      params: {
        role,
        q: query,
        limit,
      },
    });
    return response.data;
  } catch (error) {
    console.error('Get account network suggestions error:', error);
    throw error;
  }
};

export const getIncomingAccountRequests = async () => {
  try {
    const response = await api.get('/auth/network/requests/incoming');
    return response.data;
  } catch (error) {
    console.error('Get incoming account requests error:', error);
    throw error;
  }
};

export const getOutgoingAccountRequests = async () => {
  try {
    const response = await api.get('/auth/network/requests/outgoing');
    return response.data;
  } catch (error) {
    console.error('Get outgoing account requests error:', error);
    throw error;
  }
};

export const getAccountConnections = async () => {
  try {
    const response = await api.get('/auth/network/connections');
    return response.data;
  } catch (error) {
    console.error('Get account connections error:', error);
    throw error;
  }
};

export const sendAccountConnectionRequest = async ({ targetUserId, message = '' }) => {
  try {
    const response = await api.post('/auth/network/requests', {
      target_user_id: targetUserId,
      message,
    });
    return response.data;
  } catch (error) {
    console.error('Send account connection request error:', error);
    throw error;
  }
};

export const respondToAccountConnectionRequest = async (requestId, action) => {
  try {
    const response = await api.patch(`/auth/network/requests/${requestId}/respond`, {
      action,
    });
    return response.data;
  } catch (error) {
    console.error('Respond account connection request error:', error);
    throw error;
  }
};

export const cancelOutgoingAccountRequest = async (requestId) => {
  try {
    const response = await api.delete(`/auth/network/requests/${requestId}/cancel`);
    return response.data;
  } catch (error) {
    console.error('Cancel outgoing account request error:', error);
    throw error;
  }
};

export const removeAccountConnection = async (requestId) => {
  try {
    const response = await api.delete(`/auth/network/connections/${requestId}`);
    return response.data;
  } catch (error) {
    console.error('Remove account connection error:', error);
    throw error;
  }
};

export const getCenFriendSocialHubState = async () => {
  try {
    const response = await api.get('/auth/network/social-hub');
    return response.data;
  } catch (error) {
    console.error('Get CenFriend social hub state error:', error);
    throw error;
  }
};

export const saveCenFriendSocialHubState = async (statePayload) => {
  try {
    const response = await api.put('/auth/network/social-hub', statePayload || {});
    return response.data;
  } catch (error) {
    console.error('Save CenFriend social hub state error:', error);
    throw error;
  }
};

export const applyCenFriendVideoAction = async ({ videoId, action }) => {
  try {
    const response = await api.post('/auth/network/social-hub/video-action', {
      video_id: videoId,
      action,
    });
    return response.data;
  } catch (error) {
    console.error('Apply CenFriend video action error:', error);
    throw error;
  }
};

export const applyCenFriendFeedAction = async ({ postId, action, commentText = '' }) => {
  try {
    const response = await api.post('/auth/network/social-hub/feed-action', {
      post_id: postId,
      action,
      comment_text: commentText,
    });
    return response.data;
  } catch (error) {
    console.error('Apply CenFriend feed action error:', error);
    throw error;
  }
};

// Price APIs
export const fetchLivePrices = async ({ limit = 120, offset = 0, forceRefresh = false, commodity = '', state = '' } = {}) => {
  const now = Date.now();
  // Include commodity/state in cache key so filtered results are cached separately
  const cacheKey = `${offset}:${limit}:${commodity}:${state}`;
  const cachedEntry = livePriceCache[cacheKey];
  if (!forceRefresh && cachedEntry?.data && now - cachedEntry.timestamp < LIVE_PRICE_CACHE_TTL_MS) {
    return cachedEntry.data;
  }

  try {
    const params = { limit, offset, force_refresh: forceRefresh };
    if (commodity && commodity.trim()) params.commodity = commodity.trim();
    if (state && state.trim()) params.state = state.trim();

    const response = await api.get('/market-price/', { params });
    livePriceCache[cacheKey] = {
      timestamp: now,
      data: response.data,
    };
    return response.data;
  } catch (error) {
    console.error('Fetch prices error:', error);
    throw error;
  }
};

export const getPricePrediction = async (cropName, quantity, state = 'Maharashtra', language = 'en', month = null, market = null) => {
  try {
    const response = await api.post('/market-price/predict', null, {
      params: { crop_name: cropName, quantity, state, month, market, language },
    });
    return response.data;
  } catch (error) {
    console.error('Price prediction error:', error);
    throw error;
  }
};

export const getSupportedCommodities = async () => {
  try {
    const response = await api.get('/market-price/supported');
    return response.data;
  } catch (error) {
    console.error('Supported commodities error:', error);
    throw error;
  }
};

export const getHistoricalPrices = async (
  cropName,
  {
    state = 'Maharashtra',
    market = 'Pune',
    month = new Date().getMonth() + 1,
    year = new Date().getFullYear(),
  } = {}
) => {
  try {
    const response = await api.get('/market-price/historical', {
      params: {
        crop_name: cropName,
        state,
        market,
        month,
        year,
      },
    });

    const rows = response?.data?.data || [];
    return {
      status: response?.data?.status || 'success',
      data: {
        historical_data: rows.map((row) => ({
          month: row.Date || `${row.Month}/${row.Year}`,
          price: Number(row.Price) || 0,
        })),
      },
      raw: response?.data,
    };
  } catch (error) {
    console.error('Historical prices error:', error);
    throw error;
  }
};

export const getMarketRates = async (
  cropName,
  {
    state = 'Maharashtra',
    market = 'Pune',
    month = new Date().getMonth() + 1,
  } = {}
) => {
  try {
    const response = await api.get('/market-price/market-rates', {
      params: {
        crop_name: cropName,
        state,
        market,
        month,
      },
    });

    const rows = response?.data?.data || [];
    const sortedRows = [...rows].sort(
      (a, b) => new Date(b.Date).getTime() - new Date(a.Date).getTime()
    );
    const recentRows = sortedRows.slice(0, 12);

    const rates = recentRows.map((row, index) => {
      const next = recentRows[index + 1];
      const currentPrice = Number(row.Price) || 0;
      const nextPrice = Number(next?.Price) || currentPrice;
      const trend =
        currentPrice > nextPrice ? 'up' : currentPrice < nextPrice ? 'down' : 'stable';

      return {
        location: `${row.Market}, ${row.State} (${row.Date})`,
        price: currentPrice,
        volume: Number(((Number(row.MaxPrice) || currentPrice) - (Number(row.MinPrice) || currentPrice)).toFixed(2)),
        trend,
      };
    });

    const avgPrice =
      rates.length > 0
        ? rates.reduce((sum, item) => sum + item.price, 0) / rates.length
        : 0;

    return {
      status: response?.data?.status || 'success',
      data: {
        market_name: `${market}, ${state}`,
        rates,
        insights:
          rates.length > 0
            ? `Average rate for ${cropName} in ${market} is ₹${avgPrice.toFixed(0)} for month ${month}.`
            : `No rate entries available for ${cropName} in ${market} for month ${month}.`,
      },
      raw: response?.data,
    };
  } catch (error) {
    console.error('Market rates error:', error);
    throw error;
  }
};

export const getMarketAnalysisDashboard = async (
  {
    cropType = 'wheat',
    state = null,
    market = null,
    language = 'en',
    limit = 180,
  } = {}
) => {
  const buildDashboardFallback = (rows = []) => {
    const normalized = rows
      .map((item) => ({
        commodity: item.commodity || '',
        market: item.market || '',
        state: item.state || '',
        modal_price: Number(item.price || item.modal_price || 0),
        min_price: Number(item.min_price || item.price || item.modal_price || 0),
        max_price: Number(item.max_price || item.price || item.modal_price || 0),
        arrival_date: item.date || item.arrival_date || '',
      }))
      .filter((item) => item.modal_price > 0);

    const byMarket = new Map();
    normalized.forEach((item) => {
      const key = `${item.market}__${item.state}`;
      const bucket = byMarket.get(key) || { market: item.market, state: item.state, prices: [], count: 0 };
      bucket.prices.push(item.modal_price);
      bucket.count += 1;
      byMarket.set(key, bucket);
    });

    const topMarkets = Array.from(byMarket.values())
      .map((bucket) => {
        const avg = bucket.prices.reduce((sum, value) => sum + value, 0) / (bucket.prices.length || 1);
        const trend = avg > 3000 ? 'up' : avg < 1800 ? 'down' : 'stable';
        return {
          market: bucket.market,
          state: bucket.state,
          avg_price: Math.round(avg),
          samples: bucket.count,
          trend,
        };
      })
      .sort((a, b) => b.avg_price - a.avg_price)
      .slice(0, 8);

    const previewRows = normalized.slice(0, 16).map((item) => ({
      commodity: item.commodity,
      market: item.market,
      state: item.state,
      price: item.modal_price,
      min_price: item.min_price,
      max_price: item.max_price,
      date: item.arrival_date,
      trend: item.modal_price >= item.min_price ? '↑' : '→',
    }));

    const avgPrice = normalized.length
      ? Math.round(normalized.reduce((sum, item) => sum + item.modal_price, 0) / normalized.length)
      : 0;

    const trendSeries = previewRows.slice(0, 7).map((item, idx) => ({
      label: item.arrival_date || `D${idx + 1}`,
      avg_price: item.modal_price,
    }));

    const volumeSeries = previewRows.slice(0, 7).map((item, idx) => ({
      label: item.arrival_date || `D${idx + 1}`,
      volume_index: Math.max(1, Math.round((item.max_price - item.min_price) / 10)),
    }));

    return {
      status: 'success',
      source: 'live_mandi_api_client_fallback',
      using_real_mandi_api: true,
      using_historical_dataset: false,
      data_sources: {
        live_record_count: normalized.length,
        historical_record_count: 0,
        google_updates_count: 0,
      },
      summary: {
        records: normalized.length,
        total_markets: new Set(normalized.map((item) => item.market)).size,
        total_commodities: new Set(normalized.map((item) => item.commodity)).size,
        avg_modal_price: avgPrice,
        movement_up: previewRows.filter((item) => item.trend === 'up').length,
        movement_down: previewRows.filter((item) => item.trend === 'down').length,
        movement_stable: previewRows.filter((item) => item.trend === 'stable').length,
      },
      price_trend: trendSeries,
      volume_trend: volumeSeries,
      top_markets: topMarkets,
      preview_source: 'live_mandi_api',
      preview_rows: previewRows,
      ai_insights: {
        source: 'live_mandi_api_client_fallback',
        text: 'Dashboard fallback mode active. Showing live mandi snapshot and market aggregates from available records.',
      },
      google_market_updates: [],
      market_opportunities: topMarkets.slice(0, 3).map((item) => ({
        title: `${item.market}, ${item.state}`,
        avg_price: item.avg_price,
        trend: item.trend,
        score: item.avg_price,
      })),
      trading_signals: topMarkets.slice(0, 3).map((item) => ({
        signal: item.trend === 'up' ? 'buy' : item.trend === 'down' ? 'hold' : 'risk',
        label: item.trend === 'up' ? 'BUY' : item.trend === 'down' ? 'HOLD' : 'RISK',
        confidence: 70,
        reason: `Signal generated from current avg price in ${item.market}.`,
      })),
    };
  };

  try {
    const response = await api.get('/market-price/dashboard', {
      params: {
        crop_type: cropType,
        state,
        market,
        language,
        limit,
      },
    });

    if (response?.data?.status === 'success') {
      return response.data;
    }

    const live = await fetchLivePrices({ limit, offset: 0 });
    const allRows = live?.data || [];
    const filtered = allRows.filter((item) => {
      const matchCrop = !cropType || (item?.commodity || '').toLowerCase().includes(String(cropType).toLowerCase());
      const matchState = !state || (item?.state || '').toLowerCase().includes(String(state).toLowerCase());
      const matchMarket = !market || (item?.market || '').toLowerCase().includes(String(market).toLowerCase());
      return matchCrop && matchState && matchMarket;
    });
    return buildDashboardFallback(filtered);
  } catch (error) {
    console.error('Market analysis dashboard error:', error);
    throw error;
  }
};

// Prediction APIs
export const getCropAnalysis = async (cropName, region = 'general', currentConditions = '', language = 'en') => {
  try {
    const response = await api.get('/prediction/crop-analysis', {
      params: { crop_name: cropName, region, current_conditions: currentConditions, language },
    });
    return response.data;
  } catch (error) {
    console.error('Crop analysis error:', error);
    throw error;
  }
};

export const predictYield = async (cropName, areaHectares, region = 'general', weatherConditions = '', language = 'en') => {
  try {
    const response = await api.post('/prediction/yield-prediction', null, {
      params: { crop_name: cropName, area_hectares: areaHectares, region, weather_conditions: weatherConditions, language },
    });
    return response.data;
  } catch (error) {
    console.error('Yield prediction error:', error);
    throw error;
  }
};

export const detectDiseaseRisk = async (cropName, region = 'general', season = 'current', language = 'en') => {
  try {
    const response = await api.get('/prediction/disease-detection', {
      params: { crop_name: cropName, region, season, language },
    });
    return response.data;
  } catch (error) {
    console.error('Disease detection error:', error);
    throw error;
  }
};

// Crop Yield Agentic AI APIs
export const getCropYieldHealth = async () => {
  try {
    const response = await api.get('/crop-yield/health');
    return response.data;
  } catch (error) {
    console.error('Crop yield health error:', error);
    throw error;
  }
};

export const getCropYieldSupported = async () => {
  try {
    const response = await api.get('/crop-yield/supported');
    return response.data;
  } catch (error) {
    console.error('Crop yield supported error:', error);
    throw error;
  }
};

export const trainCropYieldModel = async (csvPath) => {
  try {
    const response = await api.post('/crop-yield/train', {
      csv_path: csvPath,
    });
    return response.data;
  } catch (error) {
    console.error('Crop yield train error:', error);
    throw error;
  }
};

export const predictCropYield = async (payload) => {
  try {
    const response = await api.post('/crop-yield/predict', payload);
    return response.data;
  } catch (error) {
    console.error('Crop yield predict error:', error);
    throw error;
  }
};

export const getCropYieldAgentPlan = async (payload) => {
  try {
    const response = await api.post('/crop-yield/agent-plan', payload);
    return response.data;
  } catch (error) {
    console.error('Crop yield agent plan error:', error);
    throw error;
  }
};

// Quality APIs (with Gemini Vision)
export const analyzeQualityFromImage = async (file, cropType = 'general', language = 'en') => {
  try {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await api.post('/quality/analyze-image', formData, {
      params: { crop_type: cropType, language },
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  } catch (error) {
    console.error('Quality analysis error:', error);
    throw error;
  }
};

export const analyzeQualityFromText = async (cropType, description, language = 'en') => {
  try {
    const response = await api.post('/quality/analyze-text', null, {
      params: { crop_type: cropType, description, language },
    });
    return response.data;
  } catch (error) {
    console.error('Quality text analysis error:', error);
    throw error;
  }
};

export const getQualitySupportedCrops = async () => {
  try {
    const response = await api.get('/quality/supported-crops');
    return response.data;
  } catch (error) {
    console.error('Quality supported crops error:', error);
    throw error;
  }
};

// Advisory APIs (Chat/Guidance)
export const getFarmingAdvisory = async (question, context = '', language = 'en', profile = null) => {
  try {
    const params = { question, context, language };
    if (profile) {
      params.profile = typeof profile === 'string' ? profile : JSON.stringify(profile);
    }
    const response = await api.post('/advisory/ask', null, { params });
    return response.data;
  } catch (error) {
    console.error('Farming advisory error:', error);
    throw error;
  }
};

export const getMarketInsights = async (cropType, language = 'en') => {
  try {
    const response = await api.get('/advisory/market-insights', {
      params: { crop_type: cropType, language },
    });
    return response.data;
  } catch (error) {
    console.error('Market insights error:', error);
    throw error;
  }
};

export const getFarmingTips = async (cropName, topic = 'general', language = 'en') => {
  try {
    const response = await api.post('/advisory/farming-tips', null, {
      params: { crop_name: cropName, topic, language },
    });
    return response.data;
  } catch (error) {
    console.error('Farming tips error:', error);
    throw error;
  }
};

export const getSeasonalGuide = async (cropName, season, language = 'en') => {
  try {
    const response = await api.post('/advisory/seasonal-guide', null, {
      params: { crop_name: cropName, season, language },
    });
    return response.data;
  } catch (error) {
    console.error('Seasonal guide error:', error);
    throw error;
  }
};

export const getSupportedLanguages = async () => {
  try {
    const response = await api.get('/advisory/supported-languages');
    return response.data;
  } catch (error) {
    console.error('Language support error:', error);
    throw error;
  }
};

// Storage, Transport, Buyers, Alerts (placeholder for now)
export const getStorageOptions = async () => {
  try {
    const response = await api.get('/storage/');
    return response.data;
  } catch (error) {
    console.error('Storage options error:', error);
    throw error;
  }
};

export const getStoreDashboardData = async () => {
  try {
    const response = await api.get('/storage/dashboard');
    return response.data;
  } catch (error) {
    console.error('Store dashboard fetch error:', error);
    throw error;
  }
};

export const createStoreInventoryItem = async (payload) => {
  try {
    const response = await api.post('/storage/dashboard/inventory', payload);
    return response.data;
  } catch (error) {
    console.error('Create store inventory error:', error);
    throw error;
  }
};

export const updateStoreInventoryItem = async (itemId, payload) => {
  try {
    const response = await api.patch(`/storage/dashboard/inventory/${itemId}`, payload);
    return response.data;
  } catch (error) {
    console.error('Update store inventory error:', error);
    throw error;
  }
};

export const deleteStoreInventoryItem = async (itemId) => {
  try {
    const response = await api.delete(`/storage/dashboard/inventory/${itemId}`);
    return response.data;
  } catch (error) {
    console.error('Delete store inventory error:', error);
    throw error;
  }
};

export const getTransportOptions = async () => {
  try {
    const response = await api.get('/transport/');
    return response.data;
  } catch (error) {
    console.error('Transport options error:', error);
    throw error;
  }
};

export const getTransporterDashboardData = async () => {
  try {
    const response = await api.get('/transport/dashboard');
    return response.data;
  } catch (error) {
    console.error('Transport dashboard fetch error:', error);
    throw error;
  }
};

export const acceptTransportDashboardBooking = async (bookingId) => {
  try {
    const response = await api.post(`/transport/dashboard/bookings/${bookingId}/accept`);
    return response.data;
  } catch (error) {
    console.error('Accept transport booking error:', error);
    throw error;
  }
};

export const rejectTransportDashboardBooking = async (bookingId) => {
  try {
    const response = await api.post(`/transport/dashboard/bookings/${bookingId}/reject`);
    return response.data;
  } catch (error) {
    console.error('Reject transport booking error:', error);
    throw error;
  }
};

export const updateTransportDashboardBookingStatus = async (bookingId, status = null) => {
  try {
    const response = await api.patch(`/transport/dashboard/bookings/${bookingId}/status`, {
      status,
    });
    return response.data;
  } catch (error) {
    console.error('Update transport booking status error:', error);
    throw error;
  }
};

export const updateTransportDashboardDeliveryProof = async (bookingId, payload) => {
  try {
    const response = await api.patch(`/transport/dashboard/bookings/${bookingId}/proof`, payload);
    return response.data;
  } catch (error) {
    console.error('Update transport delivery proof error:', error);
    throw error;
  }
};

export const updateTransportDashboardVehicle = async (payload) => {
  try {
    const response = await api.patch('/transport/dashboard/vehicle', payload);
    return response.data;
  } catch (error) {
    console.error('Update transport vehicle error:', error);
    throw error;
  }
};

export const getBuyers = async () => {
  try {
    const response = await api.get('/buyers/');
    return response.data;
  } catch (error) {
    console.error('Buyers error:', error);
    throw error;
  }
};

export const getSellerProducts = async (sellerId = null, { onlyAvailable = false } = {}) => {
  try {
    const response = await api.get('/buyers/seller/products', {
      params: {
        seller_id: sellerId || undefined,
        only_available: onlyAvailable,
      },
    });
    return response.data;
  } catch (error) {
    console.error('Get seller products error:', error);
    throw error;
  }
};

export const createSellerProduct = async (payload) => {
  try {
    const response = await api.post('/buyers/seller/products', payload);
    return response.data;
  } catch (error) {
    console.error('Create seller product error:', error);
    throw error;
  }
};

export const updateSellerProduct = async (productId, payload) => {
  try {
    const response = await api.patch(`/buyers/seller/products/${productId}`, payload);
    return response.data;
  } catch (error) {
    console.error('Update seller product error:', error);
    throw error;
  }
};

export const deleteSellerProduct = async (productId, sellerId) => {
  try {
    const response = await api.delete(`/buyers/seller/products/${productId}`, {
      params: { seller_id: sellerId },
    });
    return response.data;
  } catch (error) {
    console.error('Delete seller product error:', error);
    throw error;
  }
};

export const getSellerDashboardData = async (sellerId) => {
  try {
    const response = await api.get('/buyers/seller/dashboard', {
      params: { seller_id: sellerId },
    });
    return response.data;
  } catch (error) {
    console.error('Get seller dashboard data error:', error);
    throw error;
  }
};

export const updateSellerOrderStatus = async (orderId, sellerId, status) => {
  try {
    const response = await api.patch(`/buyers/seller/orders/${encodeURIComponent(orderId)}/status`, {
      seller_id: sellerId,
      status,
    });
    return response.data;
  } catch (error) {
    console.error('Update seller order status error:', error);
    throw error;
  }
};

export const getBuyerDashboardData = async () => {
  try {
    const response = await api.get('/buyers/dashboard');
    return response.data;
  } catch (error) {
    console.error('Buyer dashboard fetch error:', error);
    throw error;
  }
};

export const buyBuyerDashboardProduct = async (productId, payload = {}) => {
  try {
    const response = await api.post(`/buyers/dashboard/products/${productId}/buy`, payload);
    return response.data;
  } catch (error) {
    console.error('Buy dashboard product error:', error);
    throw error;
  }
};

export const toggleBuyerDashboardFavorite = async (productId) => {
  try {
    const response = await api.post(`/buyers/dashboard/favorites/${productId}/toggle`);
    return response.data;
  } catch (error) {
    console.error('Toggle dashboard favorite error:', error);
    throw error;
  }
};

export const markBuyerDashboardProductViewed = async (productId) => {
  try {
    const response = await api.post(`/buyers/dashboard/viewed/${productId}`);
    return response.data;
  } catch (error) {
    console.error('Mark dashboard viewed product error:', error);
    throw error;
  }
};

export const addBuyerDashboardCartItem = async (productId, quantity = 1) => {
  try {
    const response = await api.post('/buyers/dashboard/cart', {
      product_id: productId,
      quantity,
    });
    return response.data;
  } catch (error) {
    console.error('Add dashboard cart item error:', error);
    throw error;
  }
};

export const updateBuyerDashboardCartItem = async (productId, quantity = 1) => {
  try {
    const response = await api.patch(`/buyers/dashboard/cart/${productId}`, {
      product_id: productId,
      quantity,
    });
    return response.data;
  } catch (error) {
    console.error('Update dashboard cart item error:', error);
    throw error;
  }
};

export const removeBuyerDashboardCartItem = async (productId) => {
  try {
    const response = await api.delete(`/buyers/dashboard/cart/${productId}`);
    return response.data;
  } catch (error) {
    console.error('Remove dashboard cart item error:', error);
    throw error;
  }
};

export const checkoutBuyerDashboardCart = async () => {
  try {
    const response = await api.post('/buyers/dashboard/cart/checkout');
    return response.data;
  } catch (error) {
    console.error('Checkout dashboard cart error:', error);
    throw error;
  }
};

export const createBuyerDashboardAddress = async (payload) => {
  try {
    const response = await api.post('/buyers/dashboard/addresses', payload);
    return response.data;
  } catch (error) {
    console.error('Create dashboard address error:', error);
    throw error;
  }
};

export const updateBuyerDashboardAddress = async (addressId, payload) => {
  try {
    const response = await api.patch(`/buyers/dashboard/addresses/${addressId}`, payload);
    return response.data;
  } catch (error) {
    console.error('Update dashboard address error:', error);
    throw error;
  }
};

export const setBuyerDashboardDefaultAddress = async (addressId) => {
  try {
    const response = await api.patch(`/buyers/dashboard/addresses/${addressId}/default`);
    return response.data;
  } catch (error) {
    console.error('Set default dashboard address error:', error);
    throw error;
  }
};

export const deleteBuyerDashboardAddress = async (addressId) => {
  try {
    const response = await api.delete(`/buyers/dashboard/addresses/${addressId}`);
    return response.data;
  } catch (error) {
    console.error('Delete dashboard address error:', error);
    throw error;
  }
};

export const updateBuyerDashboardSettings = async (payload) => {
  try {
    const response = await api.patch('/buyers/dashboard/settings', payload);
    return response.data;
  } catch (error) {
    console.error('Update dashboard settings error:', error);
    throw error;
  }
};

export const createPriceAlert = async (payload = {}) => {
  try {
    const response = await api.post('/alerts/set', payload);
    return response.data;
  } catch (error) {
    console.error('Create price alert error:', error);
    throw error;
  }
};

export const listPriceAlerts = async ({ userId = '', userEmail = '' } = {}) => {
  try {
    const response = await api.get('/alerts/list', {
      params: {
        user_id: userId || undefined,
        user_email: userEmail || undefined,
      },
    });
    return response.data;
  } catch (error) {
    console.error('List price alerts error:', error);
    throw error;
  }
};

export const deletePriceAlert = async (alertId, { userId = '', userEmail = '' } = {}) => {
  try {
    const response = await api.delete(`/alerts/${alertId}`, {
      params: {
        user_id: userId || undefined,
        user_email: userEmail || undefined,
      },
    });
    return response.data;
  } catch (error) {
    console.error('Delete price alert error:', error);
    throw error;
  }
};

export const checkPriceAlerts = async ({ userId = '', userEmail = '', sendSms = false } = {}) => {
  try {
    const response = await api.post('/alerts/check', null, {
      params: {
        user_id: userId || undefined,
        user_email: userEmail || undefined,
        send_sms: sendSms,
      },
    });
    return response.data;
  } catch (error) {
    console.error('Check price alerts error:', error);
    throw error;
  }
};

export const setPriceAlert = async (cropName, priceThreshold, language = 'en') => {
  try {
    const response = await createPriceAlert({
      crop_name: cropName,
      target_price: priceThreshold,
      condition: 'above',
      language,
    });
    return response;
  } catch (error) {
    console.error('Price alert error:', error);
    throw error;
  }
};

export const askGlobalAIAssistant = async (
  question,
  {
    module = 'general',
    context = '',
    language = 'en',
  } = {}
) => {
  try {
    const response = await api.post('/ai/query', null, {
      params: { question, module, context, language },
    });
    return response.data;
  } catch (error) {
    if (error?.response?.status === 404) {
      try {
        const advisoryResponse = await api.post('/advisory/ask', null, {
          params: { question, context, language },
        });

        const advisoryText =
          advisoryResponse?.data?.advisory ||
          advisoryResponse?.data?.data?.reply ||
          '';

        return {
          status: 'success',
          data: {
            reply: advisoryText,
            source: advisoryResponse?.data?.source || 'advisory_fallback',
            module,
            language,
          },
        };
      } catch (fallbackError) {
        console.error('Global AI assistant fallback error:', fallbackError);
        throw fallbackError;
      }
    }

    console.error('Global AI assistant error:', error);
    throw error;
  }
};

export const translateUIBatch = async (
  texts = [],
  {
    targetLanguage = 'hi',
    sourceLanguage = 'auto',
  } = {}
) => {
  try {
    const response = await api.post('/ai/translate-batch', {
      texts,
      target_language: targetLanguage,
      source_language: sourceLanguage,
    });
    return response.data;
  } catch (error) {
    console.error('AI batch translation error:', error);
    throw error;
  }
};

export const aiSearchMandi = async (query, language = 'en', limit = 50) => {
  try {
    const response = await api.get('/market-price/ai-search', {
      params: { query, language, limit },
    });
    return response.data;
  } catch (error) {
    console.error('AI mandi search error:', error);
    throw error;
  }
};

export const suggestAlertThresholds = async (
  crop,
  {
    market = '',
    days = 7,
    currentPrice = 0,
    language = 'en',
  } = {}
) => {
  try {
    const response = await api.get('/alerts/suggest-thresholds', {
      params: { crop, market, days, current_price: currentPrice, language },
    });
    return response.data;
  } catch (error) {
    console.error('Alert threshold AI error:', error);
    throw error;
  }
};

export const matchBuyersAI = async (
  crop,
  {
    quality = 'grade a',
    state = '',
    quantity = 0,
    language = 'en',
  } = {}
) => {
  try {
    const response = await api.get('/buyers/match-ai', {
      params: { crop, quality, state, quantity, language },
    });
    return response.data;
  } catch (error) {
    console.error('Buyer matching AI error:', error);
    throw error;
  }
};

export const optimizeTransportRoute = async (
  origin,
  destination,
  {
    commodity = 'general',
    weight = 0,
    language = 'en',
  } = {}
) => {
  try {
    const response = await api.get('/transport/optimize-route', {
      params: { origin, destination, commodity, weight, language },
    });
    return response.data;
  } catch (error) {
    console.error('Transport optimization AI error:', error);
    throw error;
  }
};

export const getTransportRouteIntelligence = async ({
  originLat,
  originLng,
  destinationLat,
  destinationLng,
  distanceKm,
  vehicleType = 'truck',
} = {}) => {
  try {
    const response = await api.get('/transport/route-intelligence', {
      params: {
        origin_lat: originLat,
        origin_lng: originLng,
        destination_lat: destinationLat,
        destination_lng: destinationLng,
        distance_km: distanceKm,
        vehicle_type: vehicleType,
      },
    });
    return response.data;
  } catch (error) {
    console.error('Transport route intelligence error:', error);
    throw error;
  }
};

export const getLocalWorkers = async ({ location = '', skill = 'all' } = {}) => {
  try {
    const response = await api.get('/local-services/workers', {
      params: { location, skill },
    });
    return response.data;
  } catch (error) {
    console.error('Get local workers error:', error);
    throw error;
  }
};

export const bookLocalWorker = async ({ workerId, requesterName = '', days = 1 } = {}) => {
  try {
    const response = await api.post('/local-services/workers/book', {
      worker_id: workerId,
      requester_name: requesterName,
      days,
    });
    return response.data;
  } catch (error) {
    console.error('Book local worker error:', error);
    throw error;
  }
};

export const getLocalEquipment = async ({ location = '', equipmentType = 'all' } = {}) => {
  try {
    const response = await api.get('/local-services/equipment', {
      params: { location, equipment_type: equipmentType },
    });
    return response.data;
  } catch (error) {
    console.error('Get local equipment error:', error);
    throw error;
  }
};

export const getEquipmentDashboardData = async ({ location = '', equipmentType = 'all' } = {}) => {
  try {
    const response = await api.get('/local-services/equipment/dashboard', {
      params: { location, equipment_type: equipmentType },
    });
    return response.data;
  } catch (error) {
    console.error('Get equipment dashboard error:', error);
    throw error;
  }
};

export const getGeocodeCoordinates = async ({ query = '', country = 'India' } = {}) => {
  try {
    const response = await api.get('/local-services/geocode', {
      params: { query, country },
    });
    return response.data;
  } catch (error) {
    console.error('Geocode lookup error:', error);
    throw error;
  }
};

export const bookLocalEquipment = async ({
  equipmentId,
  requesterName = '',
  days = 1,
  bookingDate = '',
  timeSlot = '',
  location = '',
  paymentMethod = 'UPI',
} = {}) => {
  try {
    const response = await api.post('/local-services/equipment/book', {
      equipment_id: equipmentId,
      requester_name: requesterName,
      days,
      booking_date: bookingDate || undefined,
      time_slot: timeSlot || undefined,
      location: location || undefined,
      payment_method: paymentMethod || 'UPI',
    });
    return response.data;
  } catch (error) {
    console.error('Book local equipment error:', error);
    throw error;
  }
};

export const addLocalEquipment = async (payload = {}) => {
  try {
    const response = await api.post('/local-services/equipment', payload);
    return response.data;
  } catch (error) {
    console.error('Add local equipment error:', error);
    throw error;
  }
};

export const updateLocalEquipment = async (equipmentId, payload = {}) => {
  try {
    const response = await api.patch(`/local-services/equipment/${equipmentId}`, payload);
    return response.data;
  } catch (error) {
    console.error('Update local equipment error:', error);
    throw error;
  }
};

export const deleteLocalEquipment = async (equipmentId) => {
  try {
    const response = await api.delete(`/local-services/equipment/${equipmentId}`);
    return response.data;
  } catch (error) {
    console.error('Delete local equipment error:', error);
    throw error;
  }
};

export const updateEquipmentBookingStatus = async (bookingId, payload = {}) => {
  try {
    const response = await api.patch(`/local-services/equipment/bookings/${bookingId}`, payload);
    return response.data;
  } catch (error) {
    console.error('Update equipment booking error:', error);
    throw error;
  }
};

export const updateEquipmentPayment = async (paymentId, payload = {}) => {
  try {
    const response = await api.patch(`/local-services/equipment/payments/${paymentId}`, payload);
    return response.data;
  } catch (error) {
    console.error('Update equipment payment error:', error);
    throw error;
  }
};

export const getLocalCropProducts = async ({ location = '', category = 'all' } = {}) => {
  try {
    const response = await api.get('/local-services/products', {
      params: { location, category },
    });
    return response.data;
  } catch (error) {
    console.error('Get local crop products error:', error);
    throw error;
  }
};

export const buyLocalCropProduct = async ({ productId, buyerName = '', quantity = 1 } = {}) => {
  try {
    const response = await api.post('/local-services/products/buy', {
      product_id: productId,
      buyer_name: buyerName,
      quantity,
    });
    return response.data;
  } catch (error) {
    console.error('Buy local crop product error:', error);
    throw error;
  }
};

export const addLocalCropProductToCart = async ({ productId, quantity = 1 } = {}) => {
  try {
    const response = await api.post('/local-services/products/cart', {
      product_id: productId,
      quantity,
    });
    return response.data;
  } catch (error) {
    console.error('Add local crop product to cart error:', error);
    throw error;
  }
};

export const updateLocalCropProductCartItem = async ({ productId, quantity = 1 } = {}) => {
  try {
    const response = await api.patch(`/local-services/products/cart/${productId}`, {
      product_id: productId,
      quantity,
    });
    return response.data;
  } catch (error) {
    console.error('Update local crop product cart item error:', error);
    throw error;
  }
};

export const removeLocalCropProductCartItem = async (productId) => {
  try {
    const response = await api.delete(`/local-services/products/cart/${productId}`);
    return response.data;
  } catch (error) {
    console.error('Remove local crop product cart item error:', error);
    throw error;
  }
};

export const checkoutLocalCropProductCart = async () => {
  try {
    const response = await api.post('/local-services/products/cart/checkout');
    return response.data;
  } catch (error) {
    console.error('Checkout local crop product cart error:', error);
    throw error;
  }
};

export const createLocalShopProduct = async (payload = {}) => {
  try {
    const response = await api.post('/local-services/products/manage', payload);
    return response.data;
  } catch (error) {
    console.error('Create local shop product error:', error);
    throw error;
  }
};

export const updateLocalShopProduct = async (productId, payload = {}) => {
  try {
    const response = await api.patch(`/local-services/products/manage/${productId}`, payload);
    return response.data;
  } catch (error) {
    console.error('Update local shop product error:', error);
    throw error;
  }
};

export const deleteLocalShopProduct = async (productId) => {
  try {
    const response = await api.delete(`/local-services/products/manage/${productId}`);
    return response.data;
  } catch (error) {
    console.error('Delete local shop product error:', error);
    throw error;
  }
};

export const updateLocalShopOrderStatus = async (orderId, status) => {
  try {
    const response = await api.patch(`/local-services/products/orders/${orderId}/status`, { status });
    return response.data;
  } catch (error) {
    console.error('Update local shop order status error:', error);
    throw error;
  }
};

export const getLaborDashboard = async ({ location = '' } = {}) => {
  try {
    const response = await api.get('/local-services/labor/dashboard', {
      params: { location },
    });
    return response.data;
  } catch (error) {
    console.error('Get labor dashboard error:', error);
    throw error;
  }
};

export const getMyPostedLaborJobs = async () => {
  try {
    const response = await api.get('/local-services/labor/my-posted');
    return response.data;
  } catch (error) {
    console.error('Get my posted labor jobs error:', error);
    throw error;
  }
};

export const createLaborJob = async ({ workType, location, wagePerDay, scheduledDate = '', notes = '', days = 1 } = {}) => {
  try {
    const response = await api.post('/local-services/labor/jobs', {
      work_type: workType,
      location,
      wage_per_day: wagePerDay,
      scheduled_date: scheduledDate,
      notes,
      days,
    });
    return response.data;
  } catch (error) {
    console.error('Create labor job error:', error);
    throw error;
  }
};

export const acceptLaborJob = async (jobId) => {
  try {
    const response = await api.post(`/local-services/labor/jobs/${jobId}/accept`);
    return response.data;
  } catch (error) {
    console.error('Accept labor job error:', error);
    throw error;
  }
};

export const updateLaborJobStatus = async (jobId, status) => {
  try {
    const response = await api.patch(`/local-services/labor/jobs/${jobId}/status`, {
      status,
    });
    return response.data;
  } catch (error) {
    console.error('Update labor job status error:', error);
    throw error;
  }
};

export const getLaborJobMessages = async (jobId) => {
  try {
    const response = await api.get(`/local-services/labor/jobs/${jobId}/messages`);
    return response.data;
  } catch (error) {
    console.error('Get labor job messages error:', error);
    throw error;
  }
};

export const sendLaborJobMessage = async (jobId, text) => {
  try {
    const response = await api.post(`/local-services/labor/jobs/${jobId}/messages`, { text });
    return response.data;
  } catch (error) {
    console.error('Send labor job message error:', error);
    throw error;
  }
};

export const getLaborReminderSettings = async () => {
  try {
    const response = await api.get('/local-services/labor/reminder-settings');
    return response.data;
  } catch (error) {
    console.error('Get labor reminder settings error:', error);
    throw error;
  }
};

export const updateLaborReminderSettings = async ({ defaultTime, autoEnabled, jobTimes } = {}) => {
  try {
    const payload = {};
    if (typeof defaultTime === 'string') payload.default_time = defaultTime;
    if (typeof autoEnabled === 'boolean') payload.auto_enabled = autoEnabled;
    if (jobTimes && typeof jobTimes === 'object') payload.job_times = jobTimes;

    const response = await api.put('/local-services/labor/reminder-settings', payload);
    return response.data;
  } catch (error) {
    console.error('Update labor reminder settings error:', error);
    throw error;
  }
};

export const getLaborPayoutSummary = async ({ format = 'json' } = {}) => {
  try {
    const response = await api.get('/local-services/labor/payout-summary', {
      params: { format },
      responseType: format === 'csv' ? 'text' : 'json',
    });
    return response.data;
  } catch (error) {
    console.error('Get labor payout summary error:', error);
    throw error;
  }
};

export const getStorageCapacityForecast = async (
  crop,
  {
    quantity = 0,
    season = 'current',
    language = 'en',
  } = {}
) => {
  try {
    const response = await api.get('/storage/capacity-forecast', {
      params: { crop, quantity, season, language },
    });
    return response.data;
  } catch (error) {
    console.error('Storage forecast AI error:', error);
    throw error;
  }
};

export const getWeatherForecast = async (
  location,
  {
    days = 7,
    units = 'metric',
  } = {}
) => {
  const normalizedLocation = String(location || '').trim();
  try {
    const response = await api.get('/weather/forecast', {
      params: { location: normalizedLocation, days, units },
    });
    return response.data;
  } catch (error) {
    const shouldRetryWithCountry =
      Number(error?.response?.status || 0) === 400
      && normalizedLocation.length > 0
      && !normalizedLocation.includes(',');

    if (shouldRetryWithCountry) {
      try {
        const retryResponse = await api.get('/weather/forecast', {
          params: { location: `${normalizedLocation},IN`, days, units },
        });
        return retryResponse.data;
      } catch (retryError) {
        console.error('Weather forecast retry error:', retryError);
      }
    }

    console.error('Weather forecast error:', error);
    throw error;
  }
};

export const getWeatherHealth = async () => {
  try {
    const response = await api.get('/weather/health');
    return response.data;
  } catch (error) {
    console.error('Weather health error:', error);
    throw error;
  }
};

export const subscribeWeatherAlerts = async (payload) => {
  try {
    const response = await api.post('/weather/subscribe', payload);
    return response.data;
  } catch (error) {
    console.error('Weather subscribe error:', error);
    throw error;
  }
};

export const checkWeatherAlerts = async (
  location,
  {
    days = 7,
    minRisk = 'medium',
    sendSms = false,
    onlyPhone = '',
  } = {}
) => {
  try {
    const response = await api.post('/weather/check-alerts', null, {
      params: {
        location,
        days,
        min_risk: minRisk,
        send_sms: sendSms,
        only_phone: onlyPhone || undefined,
      },
    });
    return response.data;
  } catch (error) {
    console.error('Weather alert check error:', error);
    throw error;
  }
};

export const getWeatherSubscribers = async () => {
  try {
    const response = await api.get('/weather/subscribers');
    return response.data;
  } catch (error) {
    console.error('Weather subscriber list error:', error);
    throw error;
  }
};

export const getWeatherNews = async (
  location,
  {
    language = 'en',
    limit = 8,
  } = {}
) => {
  try {
    const response = await api.get('/weather/news', {
      params: { location, language, limit },
    });
    return response.data;
  } catch (error) {
    console.error('Weather news error:', error);
    throw error;
  }
};

export const getPersonalizedFarmerNews = async (
  location,
  {
    language = 'en',
    limit = 12,
    offset = 0,
    interests = '',
    role = '',
    search = '',
    nearbyOnly = false,
    feedTab = 'all',
  } = {}
) => {
  try {
    const response = await api.get('/weather/farmer-news', {
      params: {
        location,
        language,
        limit,
        offset,
        interests,
        search,
        nearby_only: nearbyOnly,
        feed_tab: feedTab,
        role: role || undefined,
      },
    });
    return response.data;
  } catch (error) {
    console.error('Personalized farmer news error:', error);
    throw error;
  }
};

export const getDashboardStateHealth = async () => {
  try {
    const response = await api.get('/health/dashboard-state');
    return response.data;
  } catch (error) {
    console.error('Dashboard state health error:', error);
    throw error;
  }
};

export const getDashboardStateRoundtrip = async () => {
  try {
    const response = await api.get('/health/dashboard-state/roundtrip');
    return response.data;
  } catch (error) {
    console.error('Dashboard state roundtrip error:', error);
    throw error;
  }
};

export const listDashboardStateScopes = async () => {
  try {
    const response = await api.get('/admin/db/dashboard-state/scopes');
    return response.data;
  } catch (error) {
    console.error('List dashboard-state scopes error:', error);
    throw error;
  }
};

export const getDashboardStateScope = async (scope) => {
  try {
    const response = await api.get('/admin/db/dashboard-state', {
      params: { scope },
    });
    return response.data;
  } catch (error) {
    console.error('Get dashboard-state scope error:', error);
    throw error;
  }
};

export const upsertDashboardStateScope = async (scope, payload) => {
  try {
    const response = await api.put('/admin/db/dashboard-state', {
      scope,
      payload,
    });
    return response.data;
  } catch (error) {
    console.error('Upsert dashboard-state scope error:', error);
    throw error;
  }
};

export const deleteDashboardStateScope = async (scope) => {
  try {
    const response = await api.delete('/admin/db/dashboard-state', {
      params: { scope },
    });
    return response.data;
  } catch (error) {
    console.error('Delete dashboard-state scope error:', error);
    throw error;
  }
};

export const runWeatherDailyJob = async () => {
  try {
    const response = await api.post('/weather/run-daily-job');
    return response.data;
  } catch (error) {
    console.error('Run weather daily job error:', error);
    throw error;
  }
};

export const getSoilHealth = async () => {
  try {
    const response = await api.get('/soil/health');
    return response.data;
  } catch (error) {
    console.error('Soil health error:', error);
    throw error;
  }
};

export const getSDGDashboardData = async (role = 'farmer') => {
  try {
    const response = await api.get('/sdg/dashboard', {
      params: { role },
    });
    return response.data;
  } catch (error) {
    console.error('SDG dashboard error:', error);
    throw error;
  }
};

export const getSoilDistricts = async () => {
  try {
    const response = await api.get('/soil/districts');
    return response.data;
  } catch (error) {
    console.error('Soil districts error:', error);
    throw error;
  }
};

export const getSoilMicronutrientProfile = async (district = '') => {
  try {
    const response = await api.get('/soil/micronutrients', {
      params: {
        district: district || undefined,
      },
    });
    return response.data;
  } catch (error) {
    console.error('Soil micronutrient profile error:', error);
    throw error;
  }
};

export const analyzeSoilProfile = async (payload) => {
  try {
    const response = await api.post('/soil/analyze', payload);
    return response.data;
  } catch (error) {
    console.error('Soil analysis error:', error);
    throw error;
  }
};

// ─────────────────────────────────────────────
// DATABASE HEALTH
// ─────────────────────────────────────────────
export const getDatabaseHealth = async () => {
  try {
    const response = await api.get('/health/db');
    return response.data;
  } catch (error) {
    console.error('Database health error:', error);
    throw error;
  }
};

// ─────────────────────────────────────────────
// AUTH – ADMIN USER MANAGEMENT
// ─────────────────────────────────────────────
export const getAllUsers = async () => {
  try {
    const response = await api.get('/auth/users');
    return response.data;
  } catch (error) {
    console.error('Get all users error:', error);
    throw error;
  }
};

export const getUsersByRole = async (role) => {
  try {
    const response = await api.get(`/auth/users/role/${role}`);
    return response.data;
  } catch (error) {
    console.error('Get users by role error:', error);
    throw error;
  }
};

export const getUsersSegregated = async () => {
  try {
    const response = await api.get('/auth/users/segregated');
    return response.data;
  } catch (error) {
    console.error('Get segregated users error:', error);
    throw error;
  }
};

export const getUserById = async (userId) => {
  try {
    const response = await api.get(`/auth/users/${userId}`);
    return response.data;
  } catch (error) {
    console.error('Get user error:', error);
    throw error;
  }
};

export const deleteUser = async (userId) => {
  try {
    const response = await api.delete(`/auth/users/${userId}`);
    return response.data;
  } catch (error) {
    console.error('Delete user error:', error);
    throw error;
  }
};

export const updateUserSettings = async (userId, payload) => {
  try {
    const response = await api.patch(`/auth/users/${userId}`, payload);
    return response.data;
  } catch (error) {
    console.error('Update user settings error:', error);
    throw error;
  }
};

export const getUsersAdminSettings = async () => {
  try {
    const response = await api.get('/auth/admin/users-settings');
    return response.data;
  } catch (error) {
    console.error('Get users admin settings error:', error);
    throw error;
  }
};

export const updateUserAdminSettings = async (userId, payload) => {
  try {
    const response = await api.patch(`/auth/users/${userId}/admin-settings`, payload);
    return response.data;
  } catch (error) {
    console.error('Update user admin settings error:', error);
    throw error;
  }
};

export const getAuthAudit = async (role = 'all') => {
  try {
    const response = await api.get('/auth/admin/auth-audit', { params: { role } });
    return response.data;
  } catch (error) {
    console.error('Get auth audit error:', error);
    throw error;
  }
};

export const resetAuthFailures = async (email) => {
  try {
    const response = await api.post('/auth/admin/auth-audit/reset-failures', { email });
    return response.data;
  } catch (error) {
    console.error('Reset auth failures error:', error);
    throw error;
  }
};

export const importUsers = async (rows, createdBy = 'admin-panel') => {
  try {
    const response = await api.post('/auth/admin/import-users', {
      rows,
      created_by: createdBy,
    });
    return response.data;
  } catch (error) {
    console.error('Import users error:', error);
    throw error;
  }
};

export const getAdminNetworkOverview = async () => {
  try {
    const response = await api.get('/auth/admin/network/overview');
    return response.data;
  } catch (error) {
    console.error('Get admin network overview error:', error);
    throw error;
  }
};

export const getAdminNetworkSettings = async () => {
  try {
    const response = await api.get('/auth/admin/network/settings');
    return response.data;
  } catch (error) {
    console.error('Get admin network settings error:', error);
    throw error;
  }
};

export const updateAdminNetworkSettings = async (payload = {}) => {
  try {
    const response = await api.put('/auth/admin/network/settings', payload);
    return response.data;
  } catch (error) {
    console.error('Update admin network settings error:', error);
    throw error;
  }
};

export default api;
