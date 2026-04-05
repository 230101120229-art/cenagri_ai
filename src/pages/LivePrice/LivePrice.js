import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import ChartComponent from '../../components/ChartComponent/ChartComponent';
import * as api from '../../services/api';
import useAppLanguage from '../../hooks/useAppLanguage';
import useLocalizedStrings from '../../hooks/useLocalizedStrings';
import './LivePrice.css';

const LIVE_PRICE_LOCAL_CACHE_KEY = 'live_price_snapshot_v1';
const LIVE_PRICE_LOCAL_CACHE_TTL_MS = 5 * 60 * 1000;
const LIVE_PRICE_UNIT_STORAGE_KEY = 'live_price_selected_unit_v1';
const LIVE_PRICE_COORD_CACHE_KEY = 'live_price_market_coords_v1';
const LIVE_PRICE_PAGE_SIZE = 48;
const LIVE_PRICE_CARD_BATCH = 12;
const LIVE_PRICE_TABLE_BATCH = 20;
const PRICE_UNIT_OPTIONS = [
  { value: 'quintal', label: 'Quintal', shortLabel: '/quintal', multiplier: 1, decimals: 0 },
  { value: 'kg', label: 'Kg', shortLabel: '/kg', multiplier: 0.01, decimals: 2 },
  { value: 'ton', label: 'Ton', shortLabel: '/ton', multiplier: 10, decimals: 0 },
];
const DISTANCE_FILTER_OPTIONS = [
  { value: 'all', label: 'Sab Distance' },
  { value: '25', label: '0-25 km' },
  { value: '50', label: '0-50 km' },
  { value: '100', label: '0-100 km' },
  { value: '250', label: '0-250 km' },
];

const COMMODITY_TYPO_MAP = {
  tamato: 'tomato',
  poteto: 'potato',
  potata: 'potato',
  onoin: 'onion',
  onionn: 'onion',
  cabage: 'cabbage',
  chilli: 'chilli',
  chillii: 'chilli',
};

const CROP_IMAGE_MAP = {
  tomato: 'https://images.unsplash.com/photo-1590080876846-cd6dffed0247?w=400&h=300&fit=crop&q=80',
  potato: 'https://images.unsplash.com/photo-1596103442097-8061a27633b7?w=400&h=300&fit=crop&q=80',
  onion: 'https://images.unsplash.com/photo-1473093295203-cad00df16e50?w=400&h=300&fit=crop&q=80',
  wheat: 'https://images.unsplash.com/photo-1595433707802-6b2626ef1c91?w=400&h=300&fit=crop&q=80',
  cabbage: 'https://images.unsplash.com/photo-1587834050520-95ec803dec94?w=400&h=300&fit=crop&q=80',
  carrot: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=400&h=300&fit=crop&q=80',
  chilli: 'https://images.unsplash.com/photo-1599599810694-a5d8c1c4be10?w=400&h=300&fit=crop&q=80',
  pepper: 'https://images.unsplash.com/photo-1563281577-e9cca8b5d9b0?w=400&h=300&fit=crop&q=80',
  brinjal: 'https://images.unsplash.com/photo-1609501676725-7186f017a4b8?w=400&h=300&fit=crop&q=80',
  cucumber: 'https://images.unsplash.com/photo-1610440899022-8502ba7dcff1?w=400&h=300&fit=crop&q=80',
  pumpkin: 'https://images.unsplash.com/photo-1599599810694-b3b29d1ea5e1?w=400&h=300&fit=crop&q=80',
  spinach: 'https://images.unsplash.com/photo-1515558141207-0bbed5167343?w=400&h=300&fit=crop&q=80',
  rice: 'https://images.unsplash.com/photo-1586190714817-c21eb88cb137?w=400&h=300&fit=crop&q=80',
  corn: 'https://images.unsplash.com/photo-1574943320219-553eb213f72d?w=400&h=300&fit=crop&q=80',
  sugarcane: 'https://images.unsplash.com/photo-1625625997701-b055e7d1e78c?w=400&h=300&fit=crop&q=80',
  apple: 'https://images.unsplash.com/photo-1560806e614ce0db7347c571670f169f19cf486f?w=400&h=300&fit=crop&q=80',
  banana: 'https://images.unsplash.com/photo-1587072211519-509d2968d8d5?w=400&h=300&fit=crop&q=80',
  mango: 'https://images.unsplash.com/photo-1553530667-cd301379e58e?w=400&h=300&fit=crop&q=80',
  grapes: 'https://images.unsplash.com/photo-1585518419759-49b76b27b69f?w=400&h=300&fit=crop&q=80',
  orange: 'https://images.unsplash.com/photo-1582979512210-99b6a53386f2?w=400&h=300&fit=crop&q=80',
  lemon: 'https://images.unsplash.com/photo-1580474168625-a3da1aeb7f42?w=400&h=300&fit=crop&q=80',
  cucumber: 'https://images.unsplash.com/photo-1610440899022-8502ba7dcff1?w=400&h=300&fit=crop&q=80',
};

const normalizeCommoditySearchTerm = (value = '') => {
  const trimmed = String(value || '').trim().toLowerCase();
  if (!trimmed) return '';
  return COMMODITY_TYPO_MAP[trimmed] || trimmed;
};

const getUnitConfig = (unit = 'quintal') => (
  PRICE_UNIT_OPTIONS.find((option) => option.value === unit) || PRICE_UNIT_OPTIONS[0]
);

const convertPriceByUnit = (value = 0, unit = 'quintal') => {
  const numericValue = Number(value || 0);
  const config = getUnitConfig(unit);
  return numericValue * config.multiplier;
};

const formatConvertedPrice = (value = 0, unit = 'quintal') => {
  const config = getUnitConfig(unit);
  const convertedValue = convertPriceByUnit(value, unit);
  return convertedValue.toLocaleString('en-IN', {
    minimumFractionDigits: config.decimals,
    maximumFractionDigits: config.decimals,
  });
};

const formatPriceRange = (minValue = 0, maxValue = 0, unit = 'quintal') => (
  `₹${formatConvertedPrice(minValue, unit)} – ₹${formatConvertedPrice(maxValue, unit)}`
);

const simplifyMarketLabel = (market = '') => {
  const raw = String(market || '').trim();
  if (!raw) return '';
  const noBracket = raw.replace(/\([^)]*\)/g, '').trim();
  const noApmc = noBracket.replace(/\bAPMC\b/gi, '').trim();
  return noApmc.replace(/\s{2,}/g, ' ').replace(/[,-]\s*$/, '').trim() || raw;
};

const formatShortCardDate = (value = '', language = 'hi') => {
  const text = String(value || '').trim();
  if (!text) return '';

  const now = new Date();
  const sameDayLabel = language === 'hi' ? 'आज' : 'Today';
  const isSameDay = (candidate) => (
    candidate.getDate() === now.getDate()
    && candidate.getMonth() === now.getMonth()
    && candidate.getFullYear() === now.getFullYear()
  );

  const monthHi = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
  const monthEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const slash = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (slash) {
    const day = Number(slash[1]);
    const monthIndex = Math.max(0, Math.min(11, Number(slash[2]) - 1));
    return language === 'hi' ? `${day} ${monthHi[monthIndex]}` : `${day} ${monthEn[monthIndex]}`;
  }

  const parsed = new Date(text);
  if (!Number.isNaN(parsed.getTime())) {
    if (isSameDay(parsed)) {
      return sameDayLabel;
    }
    const day = parsed.getDate();
    const monthIndex = parsed.getMonth();
    return language === 'hi' ? `${day} ${monthHi[monthIndex]}` : `${day} ${monthEn[monthIndex]}`;
  }

  return text;
};
const formatLiveSyncLabel = (timestamp, language = 'en') => {
  const ts = Number(timestamp || 0);
  if (!ts) {
    return language === 'hi' ? 'अभी अपडेट हुआ' : 'Updated just now';
  }

  const diffMs = Math.max(0, Date.now() - ts);
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) {
    return language === 'hi' ? 'अभी अपडेट हुआ' : 'Updated just now';
  }
  if (diffMinutes < 60) {
    return language === 'hi' ? `${diffMinutes} मिनट पहले अपडेट` : `Updated ${diffMinutes} min ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return language === 'hi' ? `${diffHours} घंटे पहले अपडेट` : `Updated ${diffHours}h ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return language === 'hi' ? `${diffDays} दिन पहले अपडेट` : `Updated ${diffDays}d ago`;
};

const getCropImageUrl = (commodity = '') => {
  const normalized = String(commodity || '').trim().toLowerCase();
  return CROP_IMAGE_MAP[normalized] || 'https://images.unsplash.com/photo-1625625997701-b055e7d1e78c?w=400&h=300&fit=crop&q=80';
};

const buildMarketDistanceKey = (item = {}) => {
  const market = String(item?.market || '').trim().toLowerCase();
  const state = String(item?.state || '').trim().toLowerCase();
  return `${market}__${state}`;
};

const haversineDistanceKm = (lat1, lon1, lat2, lon2) => {
  const toRadians = (deg) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2
    + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(a));
};

const getInitialPriceUnit = () => {
  try {
    const savedUnit = localStorage.getItem(LIVE_PRICE_UNIT_STORAGE_KEY);
    if (savedUnit && PRICE_UNIT_OPTIONS.some((option) => option.value === savedUnit)) {
      return savedUnit;
    }
  } catch (_) {
    // ignore localStorage access issues
  }
  return 'quintal';
};

const buildLiveTrendChart = (rows = []) => {
  const commoditySeries = new Map();

  rows.slice(0, 120).forEach((item) => {
    const commodity = item?.commodity || 'Commodity';
    const bucket = commoditySeries.get(commodity) || [];
    bucket.push(Number(item?.price || item?.modal_price || 0));
    commoditySeries.set(commodity, bucket);
  });

  const topCommodities = Array.from(commoditySeries.entries())
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 2);

  const colors = [
    ['rgba(34,197,94,1)', 'rgba(34,197,94,0.1)'],
    ['rgba(14,165,233,1)', 'rgba(14,165,233,0.1)'],
  ];

  return {
    labels: ['Latest 1', 'Latest 2', 'Latest 3', 'Latest 4', 'Latest 5', 'Latest 6', 'Latest 7'],
    datasets: topCommodities.map(([commodity, values], index) => ({
      label: commodity,
      data: values.slice(0, 7).reverse(),
      borderColor: colors[index]?.[0] || 'rgba(15,23,42,1)',
      backgroundColor: colors[index]?.[1] || 'rgba(15,23,42,0.1)',
      tension: 0.4,
      fill: false,
    })),
  };
};

const LivePrice = () => {
  const navigate = useNavigate();
  const appLanguage = useAppLanguage();
  const tl = useLocalizedStrings([
    'Loading live prices...',
    'Live Updates',
    'Listings',
    'Quick Search',
    'Search crop, market, or state (e.g., tomato, delhi, maharashtra)...',
    'Speak Search',
    'Listening...',
    'Use Live Location',
    'Detecting location...',
    'Live Location Map',
    'Use GPS to auto-fill nearby market/state filters.',
    'Location not detected yet.',
    'Detected Location',
    'Real-Time Market Data',
    'Live Market Prices',
    "From India's Best Markets",
    "Track real-time commodity prices from India's agricultural markets. Make data-driven decisions with live price updates from",
    'markets covering',
    'commodities.',
    'Please enter crop, market, or state for AI search.',
  ]);

  const [priceData, setPriceData] = useState([]);
  const [chartData, setChartData] = useState({});
  const [globalSearch, setGlobalSearch] = useState('');
  const [aiSearchSummary, setAiSearchSummary] = useState('');
  const [searchCommodity, setSearchCommodity] = useState('');
  const [searchLocation, setSearchLocation] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [priceAlerts, setPriceAlerts] = useState([]);
  const [sortBy, setSortBy] = useState('price-high');
  const [distanceFilter, setDistanceFilter] = useState('all');
  const [priceUnit, setPriceUnit] = useState(getInitialPriceUnit);
  const [marketCoordMap, setMarketCoordMap] = useState({});
  const [distanceByMarket, setDistanceByMarket] = useState({});
  const [distanceLoading, setDistanceLoading] = useState(false);
  const [showCommoditySuggestions, setShowCommoditySuggestions] = useState(false);
  const [showLocationSuggestions, setShowLocationSuggestions] = useState(false);
  const [searchHistory, setSearchHistory] = useState([]);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [activeVoiceField, setActiveVoiceField] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationInfo, setLocationInfo] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMoreData, setHasMoreData] = useState(true);
  const [cardVisibleCount, setCardVisibleCount] = useState(LIVE_PRICE_CARD_BATCH);
  const [tableVisibleCount, setTableVisibleCount] = useState(LIVE_PRICE_TABLE_BATCH);
  const [lastSyncAt, setLastSyncAt] = useState(Date.now());
  // When true, priceData is already filtered by backend — skip client-side re-filter
  const [searchMode, setSearchMode] = useState(false);
  const recognitionRefs = useRef({ commodity: null, location: null });

  const fetchLivePrices = useCallback(async ({ forceRefresh = false, silent = false, offset = 0, append = false } = {}) => {
    try {
      if (!silent) {
        setLoading(true);
      }
      if (append) {
        setLoadingMore(true);
      } else {
        setIsRefreshing(true);
      }

      const data = await api.fetchLivePrices({ limit: LIVE_PRICE_PAGE_SIZE, offset, forceRefresh });
      const syncTime = Date.now();
      
      const prices = data.data || [];
      setPriceData((current) => (append ? [...current, ...prices] : prices));
      setLastSyncAt(syncTime);
      setHasMoreData(Boolean(data?.has_more));
      if (!append) {
        setCardVisibleCount(LIVE_PRICE_CARD_BATCH);
        setTableVisibleCount(LIVE_PRICE_TABLE_BATCH);
      }
      if (!append && prices.length > 0) {
        localStorage.setItem(
          LIVE_PRICE_LOCAL_CACHE_KEY,
          JSON.stringify({ timestamp: Date.now(), data: prices })
        );
      }

      setChartData(buildLiveTrendChart(prices));

      setError(null);
    } catch (err) {
      console.error('Failed to fetch live prices:', err);
      setError('Could not fetch live prices right now. Please retry in a moment.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    const cachedRaw = localStorage.getItem(LIVE_PRICE_LOCAL_CACHE_KEY);
    if (cachedRaw) {
      try {
        const cached = JSON.parse(cachedRaw);
        const age = Date.now() - Number(cached?.timestamp || 0);
        if (Array.isArray(cached?.data) && cached.data.length > 0 && age < LIVE_PRICE_LOCAL_CACHE_TTL_MS) {
          setPriceData(cached.data);
          setLastSyncAt(Number(cached?.timestamp || Date.now()));
          setHasMoreData(cached.data.length >= LIVE_PRICE_PAGE_SIZE);
          setLoading(false);
        }
      } catch (_) {
        // ignore malformed cache entries
      }
    }

    fetchLivePrices({ silent: true });
  }, [fetchLivePrices]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceSupported(false);
      return;
    }

    const recognitionForCommodity = new SpeechRecognition();
    const recognitionForLocation = new SpeechRecognition();
    const recognitionForGlobal = new SpeechRecognition();
    const speechLang = appLanguage === 'hi' ? 'hi-IN' : 'en-IN';

    [recognitionForCommodity, recognitionForLocation, recognitionForGlobal].forEach((recognition) => {
      recognition.lang = speechLang;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onend = () => setActiveVoiceField(null);
      recognition.onerror = () => setActiveVoiceField(null);
    });

    recognitionForCommodity.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setSearchCommodity(transcript);
        setShowCommoditySuggestions(true);
      }
    };

    recognitionForLocation.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setSearchLocation(transcript);
        setShowLocationSuggestions(true);
      }
    };

    recognitionForGlobal.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setGlobalSearch(transcript);
      }
    };

    recognitionRefs.current = {
      commodity: recognitionForCommodity,
      location: recognitionForLocation,
      global: recognitionForGlobal,
    };
    setVoiceSupported(true);

    return () => {
      Object.values(recognitionRefs.current).forEach((recognition) => {
        if (recognition) {
          recognition.onresult = null;
          recognition.onend = null;
          recognition.onerror = null;
          recognition.stop();
        }
      });
    };
  }, [appLanguage]);

  useEffect(() => {
    try {
      localStorage.setItem(LIVE_PRICE_UNIT_STORAGE_KEY, priceUnit);
    } catch (_) {
      // ignore localStorage access issues
    }
  }, [priceUnit]);

  useEffect(() => {
    try {
      const cachedCoords = localStorage.getItem(LIVE_PRICE_COORD_CACHE_KEY);
      if (cachedCoords) {
        const parsed = JSON.parse(cachedCoords);
        if (parsed && typeof parsed === 'object') {
          setMarketCoordMap(parsed);
        }
      }
    } catch (_) {
      // ignore malformed cache entries
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LIVE_PRICE_COORD_CACHE_KEY, JSON.stringify(marketCoordMap));
    } catch (_) {
      // ignore localStorage access issues
    }
  }, [marketCoordMap]);

  useEffect(() => {
    const userLat = Number(locationInfo?.lat || 0);
    const userLng = Number(locationInfo?.lng || 0);
    // Always try to compute distances for display, even if location is not set
    // If location is missing, fallback to 'आपके पास' or 'अनुपलब्ध' in card

    const normalizedGlobalSearch = globalSearch.toLowerCase().trim();
    const dataForDistance = searchMode
      ? priceData
      : priceData.filter((item) => {
          const matchGlobal = normalizedGlobalSearch === ''
            || item.commodity.toLowerCase().includes(normalizedGlobalSearch)
            || item.market.toLowerCase().includes(normalizedGlobalSearch)
            || (item.state && item.state.toLowerCase().includes(normalizedGlobalSearch));
          const matchCommodity = searchCommodity === ''
            || item.commodity.toLowerCase().includes(searchCommodity.toLowerCase());
          const matchLocation = searchLocation === ''
            || item.market.toLowerCase().includes(searchLocation.toLowerCase())
            || (item.state && item.state.toLowerCase().includes(searchLocation.toLowerCase()));
          return matchGlobal && matchCommodity && matchLocation;
        });

    const uniqueItems = [];
    const seenKeys = new Set();
    dataForDistance.forEach((item) => {
      const key = buildMarketDistanceKey(item);
      if (!key || seenKeys.has(key)) return;
      seenKeys.add(key);
      uniqueItems.push(item);
    });

    let cancelled = false;

    const geocodeMarket = async (item) => {
      const key = buildMarketDistanceKey(item);
      if (!key) return null;

      const cached = marketCoordMap[key];
      if (cached?.lat && cached?.lng) {
        return { key, lat: Number(cached.lat), lng: Number(cached.lng) };
      }

      const query = [item.market, item.state, 'India'].filter(Boolean).join(', ');
      if (!query.trim()) return null;

      try {
        const response = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`
        );
        if (!response.ok) return null;
        const data = await response.json();
        const first = Array.isArray(data?.results) ? data.results[0] : null;
        if (!first?.latitude || !first?.longitude) return null;

        return {
          key,
          lat: Number(first.latitude),
          lng: Number(first.longitude),
        };
      } catch (_error) {
        return null;
      }
    };

    const computeDistances = async () => {
      setDistanceLoading(true);

      const freshCoordMap = { ...marketCoordMap };
      const nextDistanceMap = {};
      let coordMapChanged = false;

      const queue = uniqueItems.slice(0, 120);
      for (const item of queue) {
        if (cancelled) return;

        const key = buildMarketDistanceKey(item);
        if (!key) continue;

        let lat = Number(freshCoordMap[key]?.lat || 0);
        let lng = Number(freshCoordMap[key]?.lng || 0);

        if (!lat || !lng) {
          const resolved = await geocodeMarket(item);
          if (resolved?.lat && resolved?.lng) {
            lat = resolved.lat;
            lng = resolved.lng;
            freshCoordMap[key] = { lat, lng, market: item.market || '', state: item.state || '' };
            coordMapChanged = true;
          }
        }

        // Only compute distance if user location is set
        if (userLat && userLng && lat && lng) {
          nextDistanceMap[key] = haversineDistanceKm(userLat, userLng, lat, lng);
        }
      }

      if (!cancelled) {
        if (coordMapChanged) {
          setMarketCoordMap(freshCoordMap);
        }
        setDistanceByMarket(nextDistanceMap);
        setDistanceLoading(false);
      }
    };

    computeDistances();

    return () => {
      cancelled = true;
    };
  }, [
    searchMode,
    priceData,
    globalSearch,
    searchCommodity,
    searchLocation,
    locationInfo,
    marketCoordMap,
  ]);

  const toggleVoiceSearch = (field) => {
    if (!voiceSupported) return;

    if (activeVoiceField === field && recognitionRefs.current[field]) {
      recognitionRefs.current[field].stop();
      return;
    }

    if (activeVoiceField && recognitionRefs.current[activeVoiceField]) {
      recognitionRefs.current[activeVoiceField].stop();
    }

    try {
      recognitionRefs.current[field]?.start();
      setActiveVoiceField(field);
    } catch (_) {
      setActiveVoiceField(null);
    }
  };

  const getCommoditySuggestions = () => {
    if (!searchCommodity.trim()) return [];
    const uniqueCommodities = [...new Set(priceData.map(p => p.commodity))];
    return uniqueCommodities.filter(c =>
      c.toLowerCase().includes(searchCommodity.toLowerCase())
    ).slice(0, 8);
  };

  const getLocationSuggestions = () => {
    if (!searchLocation.trim()) return [];
    const uniqueLocations = [...new Set(priceData.map(p => p.market))];
    return uniqueLocations.filter(l =>
      l.toLowerCase().includes(searchLocation.toLowerCase())
    ).slice(0, 8);
  };

  const getStateFromLocation = (market) => {
    // Try to get state from data
    const item = priceData.find(p => p.market === market);
    return item?.state || '';
  };

  const addToSearchHistory = (commodity, location) => {
    const newSearch = { commodity, location, timestamp: new Date().toLocaleTimeString() };
    setSearchHistory(prev => [newSearch, ...prev.slice(0, 9)]);
    localStorage.setItem('priceSearchHistory', JSON.stringify([newSearch, ...JSON.parse(localStorage.getItem('priceSearchHistory') || '[]').slice(0, 9)]));
  };

  const handleAISearch = async () => {
    const query = globalSearch.trim() || `${searchCommodity} ${searchLocation}`.trim();
    if (!query) {
      setAiSearchSummary(tl('Please enter crop, market, or state for AI search.'));
      return;
    }
    try {
      setLoading(true);
      const res = await api.aiSearchMandi(query, appLanguage, 50);
      const parsed = res?.parsed || {};
      const rows = Array.isArray(res?.data) ? res.data : [];
      if (parsed.commodity) setSearchCommodity(parsed.commodity);
      if (parsed.market) {
        setSearchLocation(parsed.market);
      } else if (parsed.state) {
        setSearchLocation(parsed.state);
      }

      // Apply AI result rows directly so user sees button effect immediately.
      setPriceData(rows);
      setHasMoreData(false);
      setCardVisibleCount(LIVE_PRICE_CARD_BATCH);
      setTableVisibleCount(LIVE_PRICE_TABLE_BATCH);
      if (parsed.commodity || parsed.market || parsed.state) {
        addToSearchHistory(parsed.commodity || searchCommodity, parsed.market || parsed.state || searchLocation);
      }
      setAiSearchSummary(res?.summary || `Found ${rows.length} results`);
    } catch (err) {
      setAiSearchSummary(err?.response?.data?.detail || err?.message || 'AI search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleManualSearch = async () => {
    const hasCrop = searchCommodity.trim();
    const hasLocation = searchLocation.trim();
    const hasGlobal = globalSearch.trim();

    // No inputs at all — just reload fresh data
    if (!hasCrop && !hasLocation && !hasGlobal) {
      setSearchMode(false);
      fetchLivePrices({ forceRefresh: true, offset: 0, append: false });
      return;
    }

    try {
      setLoading(true);
      setIsRefreshing(true);

      // Use the backend filtered endpoint directly (passes state/commodity to Data.gov API)
      // This avoids searching only in the 200-record cache and handles misspellings/state names
      const rawCommodityQuery = hasCrop || hasGlobal || '';
      const normalizedCommodityQuery = normalizeCommoditySearchTerm(rawCommodityQuery);
      const stateQuery = hasLocation || hasGlobal || '';
      let usedCommodityQuery = rawCommodityQuery;

      let res = await api.fetchLivePrices({
        limit: 200,
        forceRefresh: true,
        commodity: rawCommodityQuery,
        state: stateQuery,
      });

      let rows = Array.isArray(res?.data) ? res.data : [];

      // Retry once with normalized commodity for common typos (e.g. tamato -> tomato)
      if (rows.length === 0 && rawCommodityQuery && normalizedCommodityQuery !== rawCommodityQuery.toLowerCase()) {
        res = await api.fetchLivePrices({
          limit: 200,
          forceRefresh: true,
          commodity: normalizedCommodityQuery,
          state: stateQuery,
        });
        rows = Array.isArray(res?.data) ? res.data : [];
        usedCommodityQuery = normalizedCommodityQuery;
      }

      // If commodity-only search returns 0, try without commodity (state-only)
      if (rows.length === 0 && hasCrop && hasLocation) {
        const fallbackRes = await api.fetchLivePrices({
          limit: 200,
          forceRefresh: true,
          state: stateQuery,
        });
        const fallbackRows = Array.isArray(fallbackRes?.data) ? fallbackRes.data : [];
        setPriceData(fallbackRows);
        setSearchMode(true);
        setAiSearchSummary(
          fallbackRows.length > 0
            ? `"${hasCrop}" ke exact results nahi mile. ${hasLocation} ke ${fallbackRows.length} results dikh rahe hain.`
            : `Koi result nahi mila. Dusra naam try karein.`
        );
      } else {
        setPriceData(rows);
        setSearchMode(true);
        setAiSearchSummary(
          rows.length > 0
            ? `${rows.length} results mile${hasCrop ? ` for "${hasCrop}"` : ''}${usedCommodityQuery && rawCommodityQuery && usedCommodityQuery !== rawCommodityQuery ? ` (auto-corrected to "${usedCommodityQuery}")` : ''}${hasLocation ? ` in ${hasLocation}` : ''}.`
            : `Koi result nahi mila. Spelling check karein ya dusra naam try karein.`
        );
      }

      setHasMoreData(false);
      setCardVisibleCount(LIVE_PRICE_CARD_BATCH);
      setTableVisibleCount(LIVE_PRICE_TABLE_BATCH);
      if (hasCrop || hasLocation) addToSearchHistory(hasCrop, hasLocation);
      setError(null);
    } catch (err) {
      setAiSearchSummary(err?.response?.data?.detail || err?.message || 'Search failed. Backend check karein.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
      setLoadingMore(false);
    }
  };

  const reverseGeocode = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${lat}&longitude=${lng}&language=en&format=json`
      );
      if (!response.ok) return null;
      const data = await response.json();
      const first = Array.isArray(data?.results) ? data.results[0] : null;
      return {
        market:
          first?.name ||
          first?.admin2 ||
          first?.admin1 ||
          '',
        state: first?.admin1 || '',
        displayName: first
          ? [first.name, first.admin1, first.country].filter(Boolean).join(', ')
          : '',
      };
    } catch (_err) {
      return null;
    }
  };

  const mapGeolocationError = (error) => {
    const code = error?.code;
    if (code === 1) {
      return appLanguage === 'hi'
        ? 'लोकेशन परमिशन deny है। Browser settings में allow करें।'
        : 'Location permission denied. Allow it in your browser settings.';
    }
    if (code === 2) {
      return appLanguage === 'hi'
        ? 'लोकेशन उपलब्ध नहीं है। GPS या नेटवर्क जांचें।'
        : 'Location unavailable. Check GPS or network and try again.';
    }
    if (code === 3) {
      return appLanguage === 'hi'
        ? 'लोकेशन request timeout हो गई। फिर कोशिश करें।'
        : 'Location request timed out. Please try again.';
    }
    return error?.message || 'Unable to detect location';
  };

  const handleUseLiveLocation = async () => {
    if (!navigator.geolocation) {
      setError(appLanguage === 'hi' ? 'इस ब्राउज़र में location support नहीं है।' : 'Geolocation is not supported in this browser.');
      return;
    }

    setLocating(true);

    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 0,
        });
      });

      const lat = Number(position?.coords?.latitude || 0);
      const lng = Number(position?.coords?.longitude || 0);
      const accuracy = Number(position?.coords?.accuracy || 0);
      const geo = await reverseGeocode(lat, lng);

      setLocationInfo({
        lat,
        lng,
        accuracy,
        displayName: geo?.displayName || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      });

      if (geo?.market) {
        setSearchLocation(geo.market);
      } else if (geo?.state) {
        setSearchLocation(geo.state);
      }

      setError(null);
    } catch (geoErr) {
      const msg = mapGeolocationError(geoErr);
      setError(appLanguage === 'hi' ? `लोकेशन नहीं मिली: ${msg}` : `Location detection failed: ${msg}`);
    } finally {
      setLocating(false);
    }
  };

  const getSortedData = () => {
    let sorted = [...distanceFilteredData];
    if (sortBy === 'price-high') {
      sorted.sort((a, b) => Number(b.price || b.modal_price || 0) - Number(a.price || a.modal_price || 0));
    } else if (sortBy === 'price-low') {
      sorted.sort((a, b) => Number(a.price || a.modal_price || 0) - Number(b.price || b.modal_price || 0));
    } else if (sortBy === 'distance-near') {
      sorted.sort((a, b) => {
        const distA = distanceByMarket[buildMarketDistanceKey(a)] ?? Number.POSITIVE_INFINITY;
        const distB = distanceByMarket[buildMarketDistanceKey(b)] ?? Number.POSITIVE_INFINITY;
        return distA - distB;
      });
    } else if (sortBy === 'distance-far') {
      sorted.sort((a, b) => {
        const distA = distanceByMarket[buildMarketDistanceKey(a)] ?? Number.NEGATIVE_INFINITY;
        const distB = distanceByMarket[buildMarketDistanceKey(b)] ?? Number.NEGATIVE_INFINITY;
        return distB - distA;
      });
    }
    return sorted;
  };

  const getTopCommodities = () => {
    const commodities = {};
    priceData.forEach(item => {
      if (!commodities[item.commodity]) {
        commodities[item.commodity] = item;
      }
    });
    return Object.values(commodities).slice(0, 5);
  };

  const getMarketStats = () => {
    return {
      totalMarkets: new Set(priceData.map(p => p.market)).size,
      totalCommodities: new Set(priceData.map(p => p.commodity)).size,
      activeListings: priceData.length,
      avgPrice: priceData.length
        ? Math.round(priceData.reduce((a, b) => a + Number(b.price || b.modal_price || 0), 0) / priceData.length)
        : 0,
    };
  };

  const addPriceAlert = (commodity) => {
    if (!priceAlerts.includes(commodity)) {
      setPriceAlerts([...priceAlerts, commodity]);
    }
  };

  const filteredData = searchMode
    // searchMode = data already filtered by backend; skip re-filtering to avoid double-filter / typo issues
    ? priceData
    : priceData.filter(item => {
        const normalizedGlobalSearch = globalSearch.toLowerCase().trim();
        const matchGlobal = normalizedGlobalSearch === ''
          || item.commodity.toLowerCase().includes(normalizedGlobalSearch)
          || item.market.toLowerCase().includes(normalizedGlobalSearch)
          || (item.state && item.state.toLowerCase().includes(normalizedGlobalSearch));
        const matchCommodity = searchCommodity === '' || item.commodity.toLowerCase().includes(searchCommodity.toLowerCase());
        const matchLocation = searchLocation === '' || item.market.toLowerCase().includes(searchLocation.toLowerCase()) || (item.state && item.state.toLowerCase().includes(searchLocation.toLowerCase()));
        return matchGlobal && matchCommodity && matchLocation;
      });

  const distanceFilteredData = (() => {
    if (distanceFilter === 'all') {
      return filteredData;
    }

    const maxDistance = Number(distanceFilter || 0);
    // If location not set, don't filter, just return all
    if (!maxDistance || !Number(locationInfo?.lat) || !Number(locationInfo?.lng)) {
      return filteredData;
    }

    return filteredData.filter((item) => {
      const distance = distanceByMarket[buildMarketDistanceKey(item)];
      return Number.isFinite(distance) && distance <= maxDistance;
    });
  })();

  const stats = getMarketStats();
  const unitConfig = getUnitConfig(priceUnit);
  const liveSyncLabel = formatLiveSyncLabel(lastSyncAt, appLanguage === 'hi' ? 'hi' : 'en');
  const topCommodities = getTopCommodities();
  const sortedFilteredData = getSortedData();
  const visibleCards = sortedFilteredData.slice(0, cardVisibleCount);
  const visibleTableRows = sortedFilteredData.slice(0, tableVisibleCount);
  const bestVisiblePrice = visibleCards.length
    ? Math.max(...visibleCards.map((row) => Number(row?.modal_price || row?.price || 0)))
    : null;
  const popularSearches = [...new Map(
    priceData
      .slice(0, 16)
      .map((item) => [`${item.commodity}__${item.market}`, { crop: item.commodity, location: item.market }])
  ).values()].slice(0, 4);

  const handleLoadMoreData = () => {
    fetchLivePrices({ offset: priceData.length, append: true });
  };

  const handleShowMoreCards = () => {
    setCardVisibleCount((current) => current + LIVE_PRICE_CARD_BATCH);
  };

  const handleShowMoreTableRows = () => {
    setTableVisibleCount((current) => current + LIVE_PRICE_TABLE_BATCH);
  };

  if (loading && priceData.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-14 h-14 border-4 border-teal-100 border-t-teal-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500 font-medium">Live mandi data aa raha hai...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Page Header ── */}
      <div className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse inline-block"></span>
                <span className="text-xs font-semibold text-green-600 uppercase tracking-wider">Live · India Mandi API</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 leading-tight">
                Mandi Live Bhav
              </h1>
              <p className="text-gray-400 text-sm">India ki mandi se seedha rate update</p>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => fetchLivePrices({ forceRefresh: true })}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition disabled:opacity-60 shadow-sm"
              >
                <span className={isRefreshing ? 'animate-spin' : ''}>🔄</span>
                {isRefreshing ? 'Update ho raha...' : 'Naya Rate Lao'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/price-alert')}
                className="inline-flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold px-4 py-2 rounded-xl transition"
              >
                🔔 Alerts
                {priceAlerts.length > 0 && (
                  <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{priceAlerts.length}</span>
                )}
              </button>
            </div>
          </div>

          {/* Stat Pills */}
          <div className="flex flex-wrap gap-2 mt-3">
            <span className="bg-teal-50 text-teal-700 px-3 py-1 rounded-full text-xs font-semibold">🏪 {stats.totalMarkets} Markets</span>
            <span className="bg-green-50 text-green-700 px-3 py-1 rounded-full text-xs font-semibold">🌾 {stats.totalCommodities} Crops</span>
            <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold">📋 {stats.activeListings} Listings</span>
            <span className="bg-orange-50 text-orange-700 px-3 py-1 rounded-full text-xs font-semibold">💰 Avg ₹{formatConvertedPrice(stats.avgPrice || 0, priceUnit)} {unitConfig.shortLabel}</span>
            <p className="text-xs text-gray-400">{priceData.length} record loaded · {liveSyncLabel} · ₹ {unitConfig.label} mein</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">

        {/* ── Error Bar ── */}
        {error && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
            <span>⚠️</span> {error}
          </div>
        )}

        {/* ── Search Card ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          {/* Primary search bar */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg">🔍</span>
              <input
                type="text"
                placeholder={tl('Search crop, market, or state (e.g., tomato, delhi, maharashtra)...')}
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleManualSearch()}
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 text-sm transition"
              />
            </div>
            <button
              type="button"
              onClick={() => toggleVoiceSearch('global')}
              disabled={!voiceSupported}
              title={voiceSupported ? tl('Speak Search') : 'Not supported'}
              className={`voice-icon-btn voice-icon-btn--global ${
                activeVoiceField === 'global' ? 'is-listening' : ''
              }`}
            >
              {activeVoiceField === 'global' ? '🛑' : '🎤'}
            </button>
            <button
              type="button"
              onClick={handleUseLiveLocation}
              disabled={locating}
              title={locating ? tl('Detecting location...') : tl('Use Live Location')}
              className="px-3.5 py-3 rounded-xl bg-gray-100 text-gray-600 hover:bg-teal-50 hover:text-teal-700 transition text-lg disabled:opacity-60"
            >
              {locating ? <span className="animate-spin inline-block">⌛</span> : '📍'}
            </button>
            <button
              type="button"
              onClick={handleAISearch}
              disabled={loading}
              className="px-4 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition disabled:opacity-60 whitespace-nowrap"
            >
              🤖 AI Search
            </button>
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Example: gehu, makka, tomato, delhi, bihar. Voice ke liye mic dabao.
          </p>

          {/* Location detected */}
          {locationInfo?.displayName && (
            <p className="mt-2 text-xs text-teal-700 flex items-center gap-1">
              <span>📍</span>
              <span>{locationInfo.displayName}</span>
            </p>
          )}

          {/* AI summary */}
          {aiSearchSummary && (
            <p className="mt-2 text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2">{aiSearchSummary}</p>
          )}

          {/* Divider */}
          <div className="border-t border-gray-100 my-4"></div>

          {/* Main Search Row - Crop & Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
            {/* Crop filter */}
            <div className="relative">
              <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">🌾 Fasal Ka Naam</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Jaise: Tomato, Gehu..."
                  value={searchCommodity}
                  onChange={(e) => { setSearchCommodity(e.target.value); setShowCommoditySuggestions(true); }}
                  onFocus={() => setShowCommoditySuggestions(true)}
                  onBlur={() => setTimeout(() => setShowCommoditySuggestions(false), 200)}
                  className="w-full pl-3 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 transition"
                />
                <button
                  type="button"
                  onClick={() => toggleVoiceSearch('commodity')}
                  disabled={!voiceSupported}
                  className={`voice-icon-btn voice-icon-btn--field absolute right-2 top-1/2 -translate-y-1/2 ${
                    activeVoiceField === 'commodity' ? 'is-listening' : ''
                  }`}
                  title={voiceSupported ? tl('Speak Search') : 'Not supported'}
                >
                  {activeVoiceField === 'commodity' ? '🛑' : '🎤'}
                </button>
                {showCommoditySuggestions && getCommoditySuggestions().length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-20 overflow-hidden">
                    {getCommoditySuggestions().map((commodity, idx) => (
                      <button key={idx} onClick={() => { setSearchCommodity(commodity); setShowCommoditySuggestions(false); }}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-teal-50 border-b last:border-0 flex justify-between items-center">
                        <span className="font-medium text-gray-800">{commodity}</span>
                        <span className="text-xs text-gray-400">{priceData.filter(p => p.commodity === commodity).length}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Location filter */}
            <div className="relative">
              <label className="block text-xs font-semibold text-gray-500 mb-1.5 uppercase tracking-wide">📍 Mandi / Rajya</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Jaise: Delhi, Maharashtra..."
                  value={searchLocation}
                  onChange={(e) => { setSearchLocation(e.target.value); setShowLocationSuggestions(true); }}
                  onFocus={() => setShowLocationSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowLocationSuggestions(false), 200)}
                  className="w-full pl-3 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 transition"
                />
                <button
                  type="button"
                  onClick={() => toggleVoiceSearch('location')}
                  disabled={!voiceSupported}
                  className={`voice-icon-btn voice-icon-btn--field absolute right-2 top-1/2 -translate-y-1/2 ${
                    activeVoiceField === 'location' ? 'is-listening' : ''
                  }`}
                  title={voiceSupported ? tl('Speak Search') : 'Not supported'}
                >
                  {activeVoiceField === 'location' ? '🛑' : '🎤'}
                </button>
                {showLocationSuggestions && getLocationSuggestions().length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-20 overflow-hidden">
                    {getLocationSuggestions().map((location, idx) => {
                      const state = getStateFromLocation(location);
                      return (
                        <button key={idx} onClick={() => { setSearchLocation(location); setShowLocationSuggestions(false); }}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-teal-50 border-b last:border-0">
                          <div className="flex justify-between items-center">
                            <span className="font-medium text-gray-800">{location}</span>
                            {state && <span className="text-xs text-gray-400">{state}</span>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Advanced Filters Collapsible */}
          <details className="live-price-filters-panel group mb-3">
            <summary className="cursor-pointer flex items-center justify-between py-2 px-3 bg-gradient-to-r from-teal-50 to-cyan-50 rounded-lg border border-teal-200 hover:border-teal-400 transition">
              <span className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                ⚙️ Advanced Filters
                {(priceUnit !== 'quintal' || sortBy !== 'price-high' || distanceFilter !== 'all') && (
                  <span className="inline-flex items-center justify-center w-5 h-5 bg-teal-600 text-white text-xs font-bold rounded-full">
                    {[priceUnit !== 'quintal', sortBy !== 'price-high', distanceFilter !== 'all'].filter(Boolean).length}
                  </span>
                )}
              </span>
              <span className="group-open:rotate-180 transition-transform duration-200">▼</span>
            </summary>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 pb-2">
              {/* Unit selector */}
              <div className="flex flex-col gap-2">
                <label className="block text-xs font-semibold text-gray-500 mb-0 uppercase tracking-wide">⚖️ Bhav Unit</label>
                <select
                  value={priceUnit}
                  onChange={(e) => setPriceUnit(e.target.value)}
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-teal-500 transition"
                >
                  {PRICE_UNIT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                <p className="text-[11px] text-gray-400 px-1">Base mandi rate quintal mein aata hai. Display yahan se convert hota hai.</p>
              </div>

              {/* Sort + Distance Filter */}
              <div className="flex flex-col gap-2">
                <label className="block text-xs font-semibold text-gray-500 mb-0 uppercase tracking-wide">📊 Kis Hisab Se Dekhein</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-teal-500 transition"
                >
                  <option value="price-high">💰 Sabse Upar Bhav</option>
                  <option value="price-low">🤑 Sabse Kam Bhav</option>
                  <option value="distance-near">📍 Sabse Nazdeek Mandi</option>
                  <option value="distance-far">🛣 Sabse Door Mandi</option>
                </select>
                <p className="text-[11px] text-gray-400 px-1">
                  {sortBy.includes('distance')
                    ? (locationInfo?.lat && locationInfo?.lng
                      ? (distanceLoading ? 'Nearby mandis distance nikal rahe hain...' : 'Sorted by your location distance.')
                      : 'Enable live location first (📍 button).')
                    : ''}
                </p>
              </div>

              {/* Distance Filter - Show only when distance sort is selected */}
              {(sortBy === 'distance-near' || sortBy === 'distance-far') && (
                <div className="flex flex-col gap-2">
                  <label className="block text-xs font-semibold text-gray-500 mb-0 uppercase tracking-wide">📏 Distance Range</label>
                  <select
                    value={distanceFilter}
                    onChange={(e) => setDistanceFilter(e.target.value)}
                    className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-teal-500 transition"
                  >
                    {DISTANCE_FILTER_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-3">
              <button 
                onClick={() => {
                  setSearchCommodity('');
                  setSearchLocation('');
                  setSortBy('price-high');
                  setDistanceFilter('all');
                  setPriceUnit('quintal');
                  setAiSearchSummary('');
                  setSearchMode(false);
                }}
                className="flex-1 bg-gray-300 text-gray-800 py-2 rounded-lg hover:bg-gray-400 font-semibold transition text-sm"
              >
                🔄 Reset Filters
              </button>
            </div>
          </details>

          {/* Search Actions */}
          <div className="flex gap-2 mb-3">
            <button
              type="button"
              onClick={handleManualSearch}
              disabled={loading}
              className="flex-1 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold py-2.5 rounded-xl transition disabled:opacity-50"
            >
              {loading || isRefreshing ? '⟳ Dhundh rahe...' : '🔎 Dhundo'}
            </button>
            <button
              type="button"
              onClick={async () => {
                setGlobalSearch('');
                setSearchCommodity('');
                setSearchLocation('');
                setSortBy('price-high');
                setDistanceFilter('all');
                setAiSearchSummary('');
                setSearchMode(false);
                await fetchLivePrices({ forceRefresh: false, offset: 0, append: false });
              }}
              className="px-3.5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 text-sm font-semibold rounded-xl transition"
              title="Clear all filters"
            >
              ✕
            </button>
          </div>

          {/* Recent + Popular searches */}
          {(searchHistory.length > 0 || popularSearches.length > 0) && (
            <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-2 items-center">
              {searchHistory.length > 0 && (
                <span className="text-xs text-gray-400 font-medium mr-1">⏱ Recent:</span>
              )}
              {searchHistory.slice(0, 4).map((s, idx) => (
                <button key={idx}
                  onClick={() => { setSearchCommodity(s.commodity); setSearchLocation(s.location); }}
                  className="text-xs bg-gray-100 hover:bg-teal-50 hover:text-teal-700 text-gray-600 px-3 py-1 rounded-full transition">
                  {s.commodity || 'All'}{s.location ? ` · ${s.location}` : ''}
                </button>
              ))}
              {popularSearches.length > 0 && (
                <>
                  <span className="text-xs text-gray-400 font-medium ml-2 mr-1">🔥 Popular:</span>
                  {popularSearches.map((s, idx) => (
                    <button key={idx}
                      onClick={() => { setSearchCommodity(s.crop); setSearchLocation(s.location); addToSearchHistory(s.crop, s.location); }}
                      className="text-xs bg-teal-50 hover:bg-teal-100 text-teal-700 px-3 py-1 rounded-full transition">
                      {s.crop} @ {s.location}
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>

        {/* ── Crop Quick Chips ── */}
        {topCommodities.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <span className="text-xs font-semibold text-gray-500 self-center mr-1 uppercase tracking-wide">Aaj ka Tez Trend:</span>
            {topCommodities.map((item, idx) => (
              <button
                key={idx}
                onClick={() => { setSearchCommodity(searchCommodity === item.commodity ? '' : item.commodity); setSearchLocation(''); addToSearchHistory(item.commodity, ''); }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border transition ${
                  searchCommodity === item.commodity
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-teal-400 hover:text-teal-700'
                }`}
              >
                <span>🌾</span>
                <span>{item.commodity}</span>
                <span className="text-xs opacity-70">₹{formatConvertedPrice(item.modal_price || item.price || 0, priceUnit)}</span>
              </button>
            ))}
            {(searchCommodity || searchLocation || globalSearch) && (
              <button onClick={() => { setSearchCommodity(''); setSearchLocation(''); setGlobalSearch(''); }}
                className="text-xs text-red-500 hover:text-red-700 px-2 py-1.5 rounded-full hover:bg-red-50 transition font-medium">
                ✕ Saaf Karo
              </button>
            )}
          </div>
        )}

        {/* ── Results Header ── */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {sortedFilteredData.length === 0 ? 'Koi Result Nahi' : `${sortedFilteredData.length} Result`}
              {(searchCommodity || searchLocation || globalSearch) && (
                <span className="ml-2 text-sm font-normal text-teal-600">
                  {searchCommodity && `for "${searchCommodity}"`}
                  {searchLocation && ` in ${searchLocation}`}
                </span>
              )}
            </h2>
            <p className="text-xs text-gray-400">{priceData.length} record loaded · Aaj update hua · ₹ {unitConfig.label} mein</p>
          </div>
        </div>

        {/* ── Price Cards ── */}
        {sortedFilteredData.length === 0 ? (
          <div className="bg-white border border-gray-100 rounded-2xl p-12 text-center shadow-sm">
            <div className="text-5xl mb-3">🌾</div>
            <p className="text-gray-600 font-medium">Koi result nahi mila.</p>
            <p className="text-sm text-gray-400 mt-1">Doosra crop naam ya market try karein</p>
            <button
              onClick={() => {
                setSearchCommodity('');
                setSearchLocation('');
                setGlobalSearch('');
                setSearchMode(false);
                fetchLivePrices({ forceRefresh: false });
              }}
              className="mt-4 text-sm text-teal-600 hover:underline font-medium">
              Filter hatao aur reload karo
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleCards.map((item, idx) => {
                const isAlerted = priceAlerts.includes(item.commodity);
                const price = Number(item.modal_price || item.price || 0);
                const minP = item.min_price || Math.round(price * 0.93);
                const maxP = item.max_price || Math.round(price * 1.07);
                const displayPrice = formatConvertedPrice(price, priceUnit);
                const distanceKm = distanceByMarket[buildMarketDistanceKey(item)];
                const isHigh = price >= (stats.avgPrice * 1.2);
                const isLow = price <= (stats.avgPrice * 0.8);
                const trendLabel = isHigh ? '🟢 उच्च दाम' : isLow ? '🔴 कम दाम' : '🟡 स्थिर';
                const trendTone = isHigh ? 'text-green-700' : isLow ? 'text-red-600' : 'text-amber-700';
                const trendArrow = isHigh ? '▲' : isLow ? '▼' : '●';
                const shortMarket = simplifyMarketLabel(item.market);
                const shortDate = formatShortCardDate(lastSyncAt, appLanguage === 'hi' ? 'hi' : 'en');
                const cardSyncLabel = formatLiveSyncLabel(lastSyncAt, appLanguage === 'hi' ? 'hi' : 'en');
                const isBestPrice = Number.isFinite(bestVisiblePrice) && price === bestVisiblePrice;
                const unitLabelHindi = priceUnit === 'kg' ? 'किलो' : unitConfig.shortLabel.replace('/', '');
                const cropImageUrl = getCropImageUrl(item.commodity);

                return (
                  <article key={idx} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md flex flex-col h-full">
                    {/* Image Section - Always top, fallback default */}
                    <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-slate-200 to-slate-300">
                      <img
                        src={cropImageUrl}
                        alt={item.commodity}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1625625997701-b055e7d1e78c?w=400&h=300&fit=crop&q=80'; }}
                      />
                      {/* Price Badge - Overlay */}
                      <div className="absolute top-3 right-3 rounded-lg bg-white/95 px-3 py-1.5 font-bold shadow-md">
                        <p className="text-lg text-slate-900">₹{displayPrice}</p>
                        <p className="text-[10px] text-slate-500">{priceUnit === 'kg' ? 'per kg' : 'per ' + unitConfig.label}</p>
                      </div>
                      {/* Best Price Badge */}
                      {isBestPrice && (
                        <div className="absolute bottom-3 left-3 rounded-lg bg-amber-500/95 px-2.5 py-1.5 font-bold text-white shadow-md text-xs">
                          🔥 सबसे अच्छा भाव
                        </div>
                      )}
                      {/* Trend Indicator */}
                      <div className={`absolute bottom-3 right-3 rounded-lg px-2.5 py-1.5 font-bold text-xs shadow-md ${isHigh ? 'bg-green-500/95 text-white' : isLow ? 'bg-red-500/95 text-white' : 'bg-amber-500/95 text-white'}`}>{trendLabel}</div>
                    </div>
                    {/* Content Section */}
                    <div className="flex-1 flex flex-col p-4">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="text-lg font-extrabold leading-tight text-slate-900 truncate">{item.icon || '🍎'} {item.commodity}</h3>
                      </div>
                      <p className="line-clamp-1 text-sm text-slate-600 mb-2">📍 {shortMarket}{item.state ? `, ${item.state}` : ''}</p>
                      <p className="text-base font-bold text-slate-800 mb-3">₹{formatConvertedPrice(minP, priceUnit)} – ₹{formatConvertedPrice(maxP, priceUnit)} / {unitLabelHindi}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs mb-3 pb-3 border-b border-slate-100">
                        {shortDate && <span className="text-slate-500">📅 {shortDate}</span>}
                        <span className="text-teal-700 font-medium">🕒 {cardSyncLabel}</span>
                        {Number.isFinite(distanceKm) && <span className="text-teal-700 font-medium">📍 {distanceKm.toFixed(1)} km</span>}
                        {!Number.isFinite(distanceKm) && (
                          locationInfo?.lat && locationInfo?.lng
                            ? <span className="text-slate-500">📍 अनुपलब्ध</span>
                            : <span className="text-slate-500">📍 आपके पास</span>
                        )}
                      </div>
                      <div className="mt-auto flex gap-2">
                        <button
                          type="button"
                          onClick={() => addPriceAlert(item.commodity)}
                          className="flex-1 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-700 transition hover:bg-teal-100"
                        >
                          🔔 Alert लगाओ
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchCommodity(item.commodity || '');
                            setSearchLocation(item.market || '');
                            addToSearchHistory(item.commodity || '', item.market || '');
                            setTableVisibleCount((current) => Math.max(current, LIVE_PRICE_TABLE_BATCH));
                            window.scrollTo({ top: document.body.scrollHeight * 0.62, behavior: 'smooth' });
                          }}
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                        >
                          📊 विवरण
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Load more row */}
            <div className="flex flex-wrap gap-3 justify-center pt-2">
              {cardVisibleCount < sortedFilteredData.length && (
                <button type="button" onClick={handleShowMoreCards}
                  className="px-5 py-2.5 bg-white border border-gray-200 hover:border-teal-400 text-gray-700 hover:text-teal-700 text-sm font-semibold rounded-xl transition shadow-sm">
                  Aur Dekho ({sortedFilteredData.length - cardVisibleCount} baki)
                </button>
              )}
              {hasMoreData && !globalSearch.trim() && !searchCommodity.trim() && !searchLocation.trim() && (
                <button type="button" onClick={handleLoadMoreData} disabled={loadingMore}
                  className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl transition shadow-sm disabled:opacity-60">
                  {loadingMore ? '⟳ Load ho raha...' : '⬇ Aur Mandi Data Lao'}
                </button>
              )}
            </div>
          </>
        )}

        {/* ── Price Trend Chart ── */}
        {chartData?.labels && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-gray-900">📈 Price Trend</h3>
                <p className="text-xs text-gray-400">Top 2 fasal trend. Base mandi value quintal mein hi hoti hai.</p>
              </div>
            </div>
            <ChartComponent data={chartData} />
          </div>
        )}

        {/* ── Compact Table ── */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-gray-900">📋 Market Rate Table</h3>
              <p className="text-xs text-gray-400">Har fasal ka detailed comparison {unitConfig.label} mein</p>
            </div>
            <span className="text-xs text-gray-400 bg-gray-50 px-3 py-1 rounded-full">{Math.min(tableVisibleCount, sortedFilteredData.length)} / {sortedFilteredData.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Crop</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Market</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">State</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">Price ({unitConfig.label})</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Min – Max ({unitConfig.label})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {visibleTableRows.map((item, idx) => {
                  const price = Number(item.modal_price || item.price || 0);
                  const minP = Number(item.min_price || 0);
                  const maxP = Number(item.max_price || 0);
                  const distanceKm = distanceByMarket[buildMarketDistanceKey(item)];
                  const isHigh = price >= (stats.avgPrice * 1.2);
                  const isLow = price <= (stats.avgPrice * 0.8);
                  return (
                    <tr key={idx} className="hover:bg-gray-50 transition">
                      <td className="px-4 py-3 font-semibold text-gray-800">
                        <div>{item.commodity}</div>
                        {Number.isFinite(distanceKm) && (
                          <div className="text-[11px] text-teal-600 font-medium mt-0.5">{distanceKm.toFixed(1)} km</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-500 truncate max-w-[120px]">{item.market || '—'}</td>
                      <td className="px-4 py-3 text-gray-400 hidden sm:table-cell">{item.state || '—'}</td>
                      <td className="px-4 py-3 text-right">
                        <span className={`font-bold ${isHigh ? 'text-green-600' : isLow ? 'text-red-500' : 'text-teal-600'}`}>
                          ₹{formatConvertedPrice(price, priceUnit)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-gray-400 text-xs hidden md:table-cell">
                        {minP > 0 || maxP > 0 ? formatPriceRange(minP, maxP, priceUnit) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {tableVisibleCount < sortedFilteredData.length && (
            <div className="px-5 py-3 border-t border-gray-100 text-center">
              <button type="button" onClick={handleShowMoreTableRows}
                className="text-sm text-teal-600 hover:text-teal-700 font-semibold hover:underline transition">
                Aur rows dekho ({sortedFilteredData.length - tableVisibleCount} baki)
              </button>
            </div>
          )}
        </div>

        {/* ── Bottom CTA ── */}
        <div className="bg-gradient-to-r from-teal-600 to-teal-700 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
          <div>
            <h3 className="font-bold text-white text-lg">Price Alerts Set Karo 🔔</h3>
            <p className="text-teal-100 text-sm mt-0.5">Apni pasand ki fasal ke liye alert add karo aur best rate pe becho</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/price-alert')}
            className="flex-shrink-0 bg-white text-teal-700 hover:bg-teal-50 font-bold px-6 py-2.5 rounded-xl transition text-sm shadow-sm"
          >
            📊 View Alerts {priceAlerts.length > 0 && `(${priceAlerts.length})`}
          </button>
        </div>

        {/* Voice note */}
        {!voiceSupported && (
          <p className="text-xs text-center text-rose-500">
            🎤 Voice search is not supported in this browser. Use Chrome/Edge on HTTPS or localhost.
          </p>
        )}

      </div>
    </div>
  );
};

export default LivePrice;
