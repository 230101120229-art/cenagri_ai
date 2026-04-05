import { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import useAppLanguage from '../../hooks/useAppLanguage';
import useLocalizedStrings from '../../hooks/useLocalizedStrings';
import { getQuickFeaturesForRole } from '../../config/featureCatalog';
import { fetchLivePrices, getFarmingAdvisory, getPersonalizedFarmerNews, getWeatherForecast } from '../../services/api';
import { getDashboardRouteForRole, normalizeRole } from '../../utils/roleRouting';
import { detectCurrentAddress } from '../../utils/locationAutofill';

/* Sidebar is handled globally by the Navbar component — no duplicate here */

const ONBOARDING_STEPS = {
  farmer: [
    { id: 'farmer_live_prices', label: 'Check Live Prices for your main crop' },
    { id: 'farmer_alert', label: 'Set one Price Alert target' },
    { id: 'farmer_ai', label: 'Run one AI advisory query' },
  ],
  buyer: [
    { id: 'buyer_orders', label: 'Open Orders and review pending entries' },
    { id: 'buyer_market', label: 'Compare at least 2 mandi markets' },
    { id: 'buyer_storage', label: 'Check storage availability for current lot' },
  ],
  transporter: [
    { id: 'transport_jobs', label: 'Open Transport Jobs board' },
    { id: 'transport_weather', label: 'Review weather risk before dispatch' },
    { id: 'transport_bookings', label: 'Check My Bookings and prioritize route' },
  ],
  store: [
    { id: 'store_requests', label: 'Review new Storage Requests' },
    { id: 'store_capacity', label: 'Check warehouse capacity utilization' },
    { id: 'store_quality', label: 'Run one Quality Detector check' },
  ],
};

const getOnboardingStorageKey = (role) => `home_onboarding_v1_${role}`;
const WEATHER_ROTATION_INTERVAL_MS = 5000;
const WEATHER_REFRESH_INTERVAL_MS = 10 * 60 * 1000;
const WEATHER_LOCATION_CACHE_KEY = 'home_weather_location_v1';
const WEATHER_LOCATION_CACHE_TTL_MS = 6 * 60 * 60 * 1000;

const normalizeLocationText = (value) => String(value || '').trim();

const getUserPreferredWeatherLocation = (user) => {
  const directLocation = normalizeLocationText(user?.location);
  if (directLocation) {
    return directLocation;
  }

  const cityLike = normalizeLocationText(user?.city || user?.district || user?.village || user?.town || user?.market);
  const stateLike = normalizeLocationText(user?.state || user?.state_name);

  if (cityLike && stateLike) {
    return `${cityLike}, ${stateLike}`;
  }
  if (cityLike) {
    return cityLike;
  }
  if (stateLike) {
    return stateLike;
  }

  return '';
};

const readCachedWeatherLocation = () => {
  try {
    const raw = localStorage.getItem(WEATHER_LOCATION_CACHE_KEY);
    if (!raw) {
      return '';
    }
    const parsed = JSON.parse(raw);
    const cachedAt = Number(parsed?.cachedAt || 0);
    const query = normalizeLocationText(parsed?.query);
    if (!query || Date.now() - cachedAt > WEATHER_LOCATION_CACHE_TTL_MS) {
      return '';
    }
    return query;
  } catch (_error) {
    return '';
  }
};

const writeCachedWeatherLocation = (query) => {
  try {
    const normalized = normalizeLocationText(query);
    if (!normalized) {
      return;
    }
    localStorage.setItem(
      WEATHER_LOCATION_CACHE_KEY,
      JSON.stringify({ query: normalized, cachedAt: Date.now() })
    );
  } catch (_error) {
    // Ignore storage errors in private mode.
  }
};

const getLocationTitle = (query) => {
  const normalized = normalizeLocationText(query);
  if (!normalized) {
    return 'Pune';
  }
  return normalized.split(',')[0]?.trim() || normalized;
};

const getLocalizedRiskLabel = (riskText, mode) => {
  const raw = String(riskText || '').toLowerCase();
  if (mode === 'en') {
    return riskText;
  }
  if (raw.includes('high')) {
    return mode === 'hi' ? 'उच्च जोखिम' : 'High Risk';
  }
  if (raw.includes('moderate')) {
    return mode === 'hi' ? 'मध्यम जोखिम' : 'Moderate Risk';
  }
  if (raw.includes('low')) {
    return mode === 'hi' ? 'कम जोखिम' : 'Low Risk';
  }
  return riskText;
};

const TOPIC_ICON_BY_KEY = {
  crop: '🌾',
  image: '📷',
  equipment: '🚜',
  weather: '🌦',
  market: '📈',
  subsidy: '🏛',
  irrigation: '💧',
  technology: '🛰',
  general: '🧭',
};

const DASHBOARD_TOPIC_FALLBACKS = [
  {
    id: 'fallback-crop-image',
    title: 'Crop Image Quality Check',
    summary: 'Upload crop photo and get instant quality grading and sale readiness signal.',
    topicKey: 'image',
    actionPath: '/quality-detector',
    link: '',
    imageUrl: '',
  },
  {
    id: 'fallback-equipment',
    title: 'Nearby Equipment Booking',
    summary: 'Find tractor and farm tools available around your location with fast booking.',
    topicKey: 'equipment',
    actionPath: '/equipment-hub',
    link: '',
    imageUrl: '',
  },
  {
    id: 'fallback-weather',
    title: 'Mausam Risk Alert',
    summary: 'Track district weather risk and plan irrigation or harvest window smartly.',
    topicKey: 'weather',
    actionPath: '/weather-center',
    link: '',
    imageUrl: '',
  },
  {
    id: 'fallback-market',
    title: 'Live Mandi Pulse',
    summary: 'Compare mandi prices quickly and decide best market timing for your crop.',
    topicKey: 'market',
    actionPath: '/live-price',
    link: '',
    imageUrl: '',
  },
];

const inferTopicKey = (item) => {
  const text = `${item?.ai_category || ''} ${item?.title || ''} ${item?.summary || ''}`.toLowerCase();
  if (text.includes('equipment') || text.includes('tractor') || text.includes('machinery')) return 'equipment';
  if (text.includes('image') || text.includes('disease') || text.includes('quality')) return 'image';
  if (text.includes('crop') || text.includes('seed') || text.includes('farming')) return 'crop';
  if (text.includes('weather') || text.includes('rain') || text.includes('temperature')) return 'weather';
  if (text.includes('price') || text.includes('mandi') || text.includes('market')) return 'market';
  if (text.includes('subsidy') || text.includes('yojana') || text.includes('policy')) return 'subsidy';
  if (text.includes('irrigation') || text.includes('water')) return 'irrigation';
  if (text.includes('drone') || text.includes('tech') || text.includes('ai')) return 'technology';
  return 'general';
};

const getTopicActionPath = (topicKey) => {
  if (topicKey === 'equipment') return '/equipment-hub';
  if (topicKey === 'image') return '/quality-detector';
  if (topicKey === 'weather') return '/weather-center';
  if (topicKey === 'market') return '/live-price';
  if (topicKey === 'crop') return '/farming-advisor';
  return '/kisan-news';
};

const HOME_STATIC_TEXT = [
  'AI Powered Agriculture Platform',
  'Make Better Crop Decisions With Live Data',
  'Monitor mandi prices, track weather risk, and use AI guidance to improve yield, timing, and profitability.',
  'Kaam Shuru Karo',
  'Aaj ka Rate Dekho',
  'Mandis Tracked',
  'Forecast Accuracy',
  'AI Monitoring',
  'Top Live Mandi',
  'Weather Risk',
  'Farmer Workflow Focus',
  'Match crop timing with mandi momentum and weather risk before harvest decisions.',
  'AI Advisor',
  'Price Alerts',
  'Buyer Workflow Focus',
  'Track mandi spread, close orders quickly, and lock storage before price spikes.',
  'Open Orders',
  'Find Storage',
  'Transport Workflow Focus',
  'Monitor weather-linked route risk and convert bookings into daily dispatch plans.',
  'Open Transport Board',
  'My Bookings',
  'Store Workflow Focus',
  'Prioritize incoming storage requests and balance warehouse capacity in real time.',
  'Storage Requests',
  'Store Dashboard',
  'Moderate Rain',
  'Heat Stress',
  'Good Moisture',
  'Rain',
  'Check Live Prices for your main crop',
  'Set one Price Alert target',
  'Run one AI advisory query',
  'Open Orders and review pending entries',
  'Compare at least 2 mandi markets',
  'Check storage availability for current lot',
  'Open Transport Jobs board',
  'Review weather risk before dispatch',
  'Check My Bookings and prioritize route',
  'Review new Storage Requests',
  'Check warehouse capacity utilization',
  'Run one Quality Detector check',
  'Farmer Quick Actions:',
  'Fasal Becho',
  'Rate Dekho',
  'Machine Book',
  'AI Salah',
  'Welcome back',
];

const Home = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const language = useAppLanguage();
  const tl = useLocalizedStrings(HOME_STATIC_TEXT);

  const defaultMandiData = [];

  const defaultWeatherData = [
    { region: 'Punjab', temp: '29 C', rain: '40%', risk: 'Moderate Rain', color: 'text-amber-600' },
    { region: 'Maharashtra', temp: '33 C', rain: '18%', risk: 'Heat Stress', color: 'text-red-600' },
    { region: 'Karnataka', temp: '27 C', rain: '62%', risk: 'Good Moisture', color: 'text-emerald-600' },
  ];

  const defaultAiInsights = [
    {
      title: 'Sowing Window Suggestion',
      detail: 'Best maize sowing window in your belt: next 5 to 7 days based on rain and soil trend.',
      action: '/farming-advisor',
    },
    {
      title: 'Price Timing Alert',
      detail: 'Wheat market momentum indicates better sale opportunity in upcoming week.',
      action: '/price-alert',
    },
    {
      title: 'Crop Mix Recommendation',
      detail: 'AI suggests adding pulses to reduce risk and improve seasonal cash flow stability.',
      action: '/prediction',
    },
  ];

  const [liveMandiData, setLiveMandiData] = useState(defaultMandiData);
  const [weatherData, setWeatherData] = useState(defaultWeatherData);
  const [aiInsights, setAiInsights] = useState(defaultAiInsights);
  const [homeDataStatus, setHomeDataStatus] = useState({
    mandi: 'loading',
    weather: 'loading',
    ai: 'loading',
    topics: 'loading',
  });
  const [liveTopicCards, setLiveTopicCards] = useState(DASHBOARD_TOPIC_FALLBACKS);
  const userRole = useMemo(() => normalizeRole(user?.role || user?.userType || 'farmer'), [user]);
  const [onboardingProgress, setOnboardingProgress] = useState({});
  const [weatherRotationIndex, setWeatherRotationIndex] = useState(0);
  const [weatherLocationQuery, setWeatherLocationQuery] = useState('Pune,IN');
  const [uiVoice] = useState(() => {
    const saved = localStorage.getItem('home_ui_voice');
    if (saved === 'hi' || saved === 'en') {
      return saved;
    }
    if (saved === 'hinglish') {
      localStorage.setItem('home_ui_voice', 'en');
      return 'en';
    }
    return language === 'hi' ? 'hi' : 'en';
  });

  const uiText = useMemo(() => {
    if (uiVoice === 'hi') {
      return {
        greeting: 'नमस्ते किसान भाई 🙏',
        heroTitle: 'बेहतर खेती के निर्णय लें',
        heroSubtitle: 'आज का मंडी भाव, मौसम और AI सलाह एक ही जगह।',
        ctaPrimary: 'शुरू करें',
        ctaSecondary: 'आज के भाव देखें',
        madeInIndia: 'भारतीय किसानों के लिए बनाया गया',
        simpleNav: [
          { label: 'घर', path: '/' },
          { label: 'बाजार भाव', path: '/live-price' },
          { label: 'मौसम', path: '/weather-center' },
          { label: 'AI सलाह', path: '/farming-advisor' },
          { label: 'मेरा खाता', path: getDashboardRouteForRole(userRole) },
        ],
        mandiCard: 'बाजार भाव',
        weatherCard: 'मौसम',
        aiCard: 'AI सलाह',
        todayWeather: 'आज का मौसम',
        caution: 'सावधानी रखें',
        aiQuickTip: 'आज की सलाह',
        assistantTitle: 'एआई किसान सहायक',
        assistantPoints: ['फसल की तस्वीर अपलोड करें', 'समस्या बताएं', 'तुरंत समाधान पाएं'],
        askAi: 'AI से पूछें',
        alertsTitle: 'वास्तविक समय अलर्ट',
        alertOne: 'आज मंडी में दाम बढ़ा',
        alertTwo: 'बारिश आने वाली है',
        trustTitle: 'क्यों भरोसा करें',
        trustOne: '500+ मंडी डेटा',
        trustTwo: '10,000+ किसान जुड़े',
        trustThree: 'सरकारी डेटा आधारित',
        localCrops: 'स्थानीय फसलें',
        cropItems: 'गेहूं · चावल · मक्का',
        governmentTag: 'सरकार',
        locationLabel: 'वर्तमान स्थान',
        languageLabel: 'भाषा',
        helpline: 'किसान हेल्पलाइन: 1800-180-1551',
      };
    }

    if (uiVoice === 'en') {
      return {
        greeting: 'Namaste Farmer',
        heroTitle: 'Make Better Farming Decisions',
        heroSubtitle: 'Today\'s mandi prices, weather, and AI guidance in one place.',
        ctaPrimary: 'Get Started',
        ctaSecondary: 'See Today\'s Prices',
        madeInIndia: 'Made for Indian Farmers',
        simpleNav: [
          { label: 'Home', path: '/' },
          { label: 'Mandi Prices', path: '/live-price' },
          { label: 'Weather', path: '/weather-center' },
          { label: 'AI Advice', path: '/farming-advisor' },
          { label: 'My Account', path: getDashboardRouteForRole(userRole) },
        ],
        mandiCard: 'Mandi Price',
        weatherCard: 'Weather',
        aiCard: 'AI Advice',
        todayWeather: 'Today\'s Weather',
        caution: 'Stay alert',
        aiQuickTip: 'AI quick tip',
        assistantTitle: 'AI Kisan Assistant',
        assistantPoints: ['Upload crop photo', 'Describe your issue', 'Get instant solution'],
        askAi: 'Ask AI Now',
        alertsTitle: 'Real-time Alerts',
        alertOne: 'Mandi prices are up today',
        alertTwo: 'Rain expected soon',
        trustTitle: 'Why Farmers Trust Us',
        trustOne: '500+ mandi datasets',
        trustTwo: '10,000+ farmers connected',
        trustThree: 'Backed by government data',
        localCrops: 'Popular crops',
        cropItems: 'Wheat · Rice · Maize',
        governmentTag: 'Gov',
        locationLabel: 'Current location',
        languageLabel: 'Language',
        helpline: 'Farmer Helpline: 1800-180-1551',
      };
    }

    return {
      greeting: 'Namaste Kisan Bhai 🙏',
      heroTitle: 'Behtar Kheti ke Faisle Lo',
      heroSubtitle: 'Aaj ka mandi bhav, mausam aur AI salah ek hi jagah.',
      ctaPrimary: 'Shuru Karo',
      ctaSecondary: 'Aaj ka Bhav Dekho',
      madeInIndia: 'Made for Indian Farmers',
      simpleNav: [
        { label: 'Home', path: '/' },
        { label: 'Mandi Bhav', path: '/live-price' },
        { label: 'Mausam', path: '/weather-center' },
        { label: 'AI Salah', path: '/farming-advisor' },
        { label: 'Mera Khata', path: getDashboardRouteForRole(userRole) },
      ],
      mandiCard: 'Mandi Bhav',
      weatherCard: 'Mausam',
      aiCard: 'AI Salah',
      todayWeather: 'Aaj ka Mausam',
      caution: 'Savdhani Rakhein',
      aiQuickTip: 'Aaj ki Salah',
      assistantTitle: 'AI Kisan Sahayak',
      assistantPoints: ['Fasal ki photo daalo', 'Problem batao', 'Turant solution pao'],
      askAi: 'AI se Pucho',
      alertsTitle: 'Real-time Alerts',
      alertOne: 'Aaj mandi mein daam badha',
      alertTwo: 'Barish aane wali hai',
      trustTitle: 'Kisan Bharosa',
      trustOne: '500+ mandi data',
      trustTwo: '10,000+ kisan jude',
      trustThree: 'Sarkari data based',
      localCrops: 'Local fasalein',
      cropItems: 'Gehu · Chawal · Makka',
      governmentTag: 'Sarkar',
      locationLabel: 'Vartaman Sthan',
      languageLabel: 'Bhasha',
      helpline: 'Kisan Helpline: 1800-180-1551',
    };
  }, [uiVoice, userRole]);

  useEffect(() => {
    let isActive = true;

    const preferredLocation = getUserPreferredWeatherLocation(user);
    if (preferredLocation) {
      setWeatherLocationQuery(preferredLocation);
    }

    const hydrateWeatherLocation = async () => {
      const cached = readCachedWeatherLocation();
      if (cached && isActive) {
        setWeatherLocationQuery((prev) => (prev === cached ? prev : cached));
      }

      if (!navigator?.geolocation) {
        return;
      }

      try {
        const location = await detectCurrentAddress();
        if (!isActive) {
          return;
        }

        const detectedQuery = normalizeLocationText(
          location?.city && location?.state
            ? `${location.city}, ${location.state}`
            : location?.city || location?.address
        );
        if (detectedQuery) {
          setWeatherLocationQuery(detectedQuery);
          writeCachedWeatherLocation(detectedQuery);
        }
      } catch (_error) {
        // Keep current/fallback location when detection fails.
      }
    };

    hydrateWeatherLocation();

    return () => {
      isActive = false;
    };
  }, [user]);

  useEffect(() => {
    let isActive = true;

    const loadHomeData = async () => {
      try {
        const mandiResponse = await fetchLivePrices({ limit: 12 });
        const mandiRows = Array.isArray(mandiResponse?.data) ? mandiResponse.data : [];
        if (isActive && mandiRows.length > 0) {
          setLiveMandiData(
            mandiRows.slice(0, 4).map((row) => ({
              crop: row.commodity || 'Crop',
              mandi: row.market || 'Mandi',
              price: `₹${Number(row.price || 0).toLocaleString('en-IN')}/q`,
              change: row.change || 'N/A',
              trend: row.trend === '↑' ? 'up' : row.trend === '↓' ? 'down' : 'up',
            }))
          );
          setHomeDataStatus((prev) => ({ ...prev, mandi: 'live' }));
        } else if (isActive) {
          setHomeDataStatus((prev) => ({ ...prev, mandi: 'fallback' }));
        }
      } catch (error) {
        if (isActive) {
          setHomeDataStatus((prev) => ({ ...prev, mandi: 'fallback' }));
        }
      }

      const loadWeatherData = async () => {
      try {
        const weatherResponse = await getWeatherForecast(weatherLocationQuery || 'Pune,IN', { days: 3 });
        const weatherRows = weatherResponse?.data?.daily_forecast || weatherResponse?.daily_forecast || [];
        const weatherLocation = weatherResponse?.data?.location?.name || weatherResponse?.location?.name || 'Region';
        if (isActive && weatherRows.length > 0) {
          setWeatherData(
            weatherRows.slice(0, 3).map((day, index) => {
              const riskLevel = (day?.risk?.risk_level || 'low').toLowerCase();
              const riskColor =
                riskLevel === 'high' ? 'text-red-600' : riskLevel === 'medium' ? 'text-amber-600' : 'text-emerald-600';
              return {
                region: index === 0 ? `${weatherLocation} Today` : `${weatherLocation} +${index}d`,
                temp: `${Math.round(Number(day?.temperature?.max || day?.temperature?.day || 0))} C`,
                rain: `${Math.round(Number(day?.rainfall_mm || 0))}%`,
                risk: riskLevel === 'high' ? 'High Risk' : riskLevel === 'medium' ? 'Moderate Risk' : 'Low Risk',
                color: riskColor,
              };
            })
          );
          setWeatherRotationIndex(0);
          setHomeDataStatus((prev) => ({ ...prev, weather: 'live' }));
        } else if (isActive) {
          setHomeDataStatus((prev) => ({ ...prev, weather: 'fallback' }));
        }
      } catch (error) {
        if (isActive) {
          setHomeDataStatus((prev) => ({ ...prev, weather: 'fallback' }));
        }
      }
      };

      await loadWeatherData();

      try {
        const advisoryResponse = await getFarmingAdvisory(
          'Give 3 short actionable crop planning insights based on mandi trends and weather risk.',
          'India small and medium farmers',
          language || 'en'
        );
        const advisoryText =
          advisoryResponse?.advisory ||
          advisoryResponse?.data?.reply ||
          advisoryResponse?.data?.advisory ||
          '';

        if (isActive && advisoryText) {
          const lines = advisoryText
            .split('\n')
            .map((line) => line.replace(/^[-*•\d.)\s]+/, '').trim())
            .filter(Boolean)
            .slice(0, 3);

          if (lines.length > 0) {
            setAiInsights(
              lines.map((line, index) => ({
                title: index === 0 ? 'Market Timing Insight' : index === 1 ? 'Weather Strategy Insight' : 'Crop Planning Insight',
                detail: line,
                action: index === 0 ? '/price-alert' : index === 1 ? '/weather-center' : '/farming-advisor',
              }))
            );
            setHomeDataStatus((prev) => ({ ...prev, ai: 'live' }));
          } else {
            setHomeDataStatus((prev) => ({ ...prev, ai: 'fallback' }));
          }
        } else if (isActive) {
          setHomeDataStatus((prev) => ({ ...prev, ai: 'fallback' }));
        }
      } catch (error) {
        if (isActive) {
          setHomeDataStatus((prev) => ({ ...prev, ai: 'fallback' }));
        }
      }

      try {
        const newsResponse = await getPersonalizedFarmerNews(weatherLocationQuery || 'India', {
          language: language || 'en',
          limit: 8,
          interests: 'crop,image,equipment,mandi,weather,technology',
          role: userRole,
          feedTab: 'all',
        });
        const newsRows = Array.isArray(newsResponse?.items) ? newsResponse.items : [];

        if (isActive && newsRows.length > 0) {
          const topicCards = newsRows.slice(0, 4).map((item, index) => {
            const topicKey = inferTopicKey(item);
            return {
              id: String(item?.id || item?.link || `topic-${index}`),
              title: String(item?.title || 'Agri update').trim(),
              summary: String(item?.summary || item?.snippet || item?.description || 'Latest agriculture update from your feed.').trim(),
              topicKey,
              actionPath: getTopicActionPath(topicKey),
              link: String(item?.link || '').trim(),
              imageUrl: String(item?.image_url || item?.thumbnail_url || '').trim(),
            };
          });

          setLiveTopicCards(topicCards);
          setHomeDataStatus((prev) => ({ ...prev, topics: 'live' }));
        } else if (isActive) {
          setLiveTopicCards(DASHBOARD_TOPIC_FALLBACKS);
          setHomeDataStatus((prev) => ({ ...prev, topics: 'fallback' }));
        }
      } catch (_error) {
        if (isActive) {
          setLiveTopicCards(DASHBOARD_TOPIC_FALLBACKS);
          setHomeDataStatus((prev) => ({ ...prev, topics: 'fallback' }));
        }
      }
    };

    loadHomeData();

    const weatherRefreshTimer = window.setInterval(() => {
      loadHomeData();
    }, WEATHER_REFRESH_INTERVAL_MS);

    return () => {
      isActive = false;
      window.clearInterval(weatherRefreshTimer);
    };
  }, [language, weatherLocationQuery]);

  useEffect(() => {
    if (weatherData.length <= 1) {
      setWeatherRotationIndex(0);
      return undefined;
    }

    const rotationTimer = window.setInterval(() => {
      setWeatherRotationIndex((prev) => (prev + 1) % weatherData.length);
    }, WEATHER_ROTATION_INTERVAL_MS);

    return () => {
      window.clearInterval(rotationTimer);
    };
  }, [weatherData]);

  const topMandi = liveMandiData[0] || {
    crop: 'Live data loading',
    mandi: 'Waiting for mandi API',
    price: '--',
    change: 'Refreshing',
    trend: 'up',
  };
  const topWeather = weatherData[weatherRotationIndex] || weatherData[0] || defaultWeatherData[0];
  const quickFeatureCards = useMemo(() => {
    const role = normalizeRole(user?.role || user?.userType || 'farmer');
    const priorityByRole = {
      farmer: ['price-alert', 'farming-advisor', 'live-prices', 'weather-center', 'storage', 'transport', 'buyers', 'agentic-yield'],
      buyer: ['orders', 'search-crops', 'live-prices', 'analysis', 'storage', 'transport', 'price-predictor', 'weather-center'],
      transporter: ['transport-requests', 'my-bookings', 'transport', 'weather-center', 'live-prices', 'analysis', 'feature-hub', 'price-alert'],
      store: ['storage-requests', 'my-warehouse', 'storage', 'quality', 'live-prices', 'analysis', 'transport', 'price-alert'],
    };

    const priorities = priorityByRole[role] || priorityByRole.farmer;
    const priorityMap = new Map(priorities.map((id, index) => [id, index]));

    return getQuickFeaturesForRole(role)
      .sort((a, b) => {
        const ai = priorityMap.has(a.id) ? priorityMap.get(a.id) : 999;
        const bi = priorityMap.has(b.id) ? priorityMap.get(b.id) : 999;
        if (ai !== bi) return ai - bi;
        return a.name.localeCompare(b.name);
      })
      .slice(0, 8)
      .map((feature) => ({
      icon: feature.icon,
      title: feature.name,
      subtitle: feature.description,
      path: feature.path,
    }));
  }, [user]);

  const onboardingSteps = useMemo(() => ONBOARDING_STEPS[userRole] || ONBOARDING_STEPS.farmer, [userRole]);

  useEffect(() => {
    if (!user) return;

    const key = getOnboardingStorageKey(userRole);
    const defaultState = onboardingSteps.reduce((acc, step) => {
      acc[step.id] = false;
      return acc;
    }, {});

    try {
      const raw = localStorage.getItem(key);
      if (!raw) {
        setOnboardingProgress(defaultState);
        localStorage.setItem(key, JSON.stringify(defaultState));
        return;
      }
      const parsed = JSON.parse(raw);
      setOnboardingProgress({ ...defaultState, ...(parsed || {}) });
    } catch (_err) {
      setOnboardingProgress(defaultState);
      localStorage.setItem(key, JSON.stringify(defaultState));
    }
  }, [user, userRole, onboardingSteps]);

  const completedOnboardingCount = useMemo(
    () => onboardingSteps.filter((step) => onboardingProgress[step.id]).length,
    [onboardingProgress, onboardingSteps]
  );

  const markOnboardingStep = (stepId) => {
    const key = getOnboardingStorageKey(userRole);
    setOnboardingProgress((prev) => {
      const next = {
        ...prev,
        [stepId]: !prev[stepId],
      };
      localStorage.setItem(key, JSON.stringify(next));
      return next;
    });
  };

  const completeAllOnboarding = () => {
    const key = getOnboardingStorageKey(userRole);
    const doneState = onboardingSteps.reduce((acc, step) => {
      acc[step.id] = true;
      return acc;
    }, {});
    setOnboardingProgress(doneState);
    localStorage.setItem(key, JSON.stringify(doneState));
  };

  const getDashboardPath = () => {
    return getDashboardRouteForRole(userRole);
  };

  const openTopicCard = (card) => {
    if (card?.link) {
      window.open(card.link, '_blank', 'noopener,noreferrer');
      return;
    }
    navigate(card?.actionPath || '/kisan-news');
  };

  return (
    <div className="relative w-full">
      <div className="w-full px-3 pb-14 pt-4 sm:px-4 sm:pt-5 lg:px-6 xl:px-8">
      <section className="relative w-full overflow-hidden rounded-3xl border border-[var(--brand-accent)]/45 bg-gradient-to-br from-[var(--brand-primary)] via-[#1b2254] to-[#263271] shadow-[0_16px_42px_rgba(15,15,45,0.34)]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(255,255,255,0.08),transparent_30%),radial-gradient(circle_at_80%_80%,rgba(255,255,255,0.09),transparent_35%)]" />
        <div className="relative grid min-h-[300px] w-full content-center gap-4 px-4 py-4 sm:px-6 sm:py-5 md:px-8 lg:min-h-[350px] lg:grid-cols-2 lg:gap-6 lg:px-10 lg:py-6 xl:min-h-[380px] xl:px-12 xl:py-7 2xl:min-h-[400px] 2xl:px-14 2xl:py-8">
          <div className="relative z-10">
            <p className="inline-flex items-center rounded-full border border-[var(--brand-accent)]/40 bg-[var(--brand-accent)]/12 px-4 py-1.5 text-xs font-semibold tracking-wide text-[#e8fcf7]">
              🌾 {uiText.greeting}
            </p>
            <h1 className="mt-3 text-2xl font-extrabold leading-tight text-[#ecfff9] sm:text-3xl lg:text-4xl xl:text-5xl 2xl:text-6xl">
              {uiText.heroTitle}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#caeee5] sm:text-base xl:max-w-[58ch] xl:text-lg 2xl:text-xl">
              {uiText.heroSubtitle}
            </p>

            <div className="mt-4 flex flex-wrap gap-2.5">
              {uiText.simpleNav.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className="rounded-full border border-white/20 bg-white/8 px-3 py-1.5 text-xs font-semibold text-[#e9fff9] backdrop-blur-sm transition hover:border-white/35 hover:bg-white/16"
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/live-price')}
                className="min-h-10 rounded-xl border border-[var(--button-green)] bg-[var(--button-green)]/30 px-5 py-2.5 text-sm font-semibold text-[#e7fff7] hover:bg-[var(--button-green)]/45"
              >
                {uiText.ctaSecondary}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3 xl:gap-3">
              <div className="rounded-xl border border-white/20 bg-white/12 p-3 backdrop-blur-sm xl:p-4">
                <p className="text-lg font-bold text-[#f4fff8]">500+</p>
                <p className="text-sm text-[#d8f4ea] xl:text-base">{uiText.trustOne}</p>
              </div>
              <div className="rounded-xl border border-white/20 bg-white/12 p-3 backdrop-blur-sm xl:p-4">
                <p className="text-lg font-bold text-[#f4fff8]">10,000+</p>
                <p className="text-sm text-[#d8f4ea] xl:text-base">{uiText.trustTwo}</p>
              </div>
              <div className="rounded-xl border border-white/20 bg-white/12 p-3 backdrop-blur-sm xl:p-4">
                <p className="text-lg font-bold text-[#f4fff8]">{uiText.governmentTag}</p>
                <p className="text-sm text-[#d8f4ea] xl:text-base">{uiText.trustThree}</p>
              </div>
            </div>
          </div>

          <div className="relative grid gap-3 sm:grid-cols-2 xl:gap-4">
            <div className="rounded-2xl border border-white/20 bg-white/12 p-3.5 backdrop-blur-sm">
              <p className="text-sm font-bold text-[#d5f8ec]">🧺 {uiText.mandiCard}</p>
              <p className="mt-1 text-xl font-extrabold text-[#f4fff8]">{topMandi.crop} {topMandi.price}</p>
              <p className="mt-1 text-sm text-[#d5f8ec]">📍 {topMandi.mandi}</p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/12 p-3.5 backdrop-blur-sm">
              <p className="text-sm font-bold text-[#d5f8ec]">🌦 {uiText.weatherCard}</p>
              <p className="mt-1 text-base font-bold text-[#f4fff8]">{uiText.todayWeather}: {getLocalizedRiskLabel(topWeather.risk, uiVoice)}</p>
              <p className="mt-1 text-sm text-[#d5f8ec]">{uiText.caution} · {topWeather.rain}</p>
              <p className="mt-1 text-xs font-semibold text-[#e7fff8]">
                {uiText.locationLabel}: {getLocationTitle(weatherLocationQuery)}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--brand-accent)]/35 bg-[#1d2558]/60 p-3.5 backdrop-blur-sm sm:col-span-2">
              <p className="text-sm font-bold text-[#c8fceb]">🇮🇳 Made in Bharat</p>
              <p className="mt-1 text-base font-bold text-[#f4fff8]">{uiText.madeInIndia}</p>
              <p className="mt-1 text-xs font-semibold text-[#d5f8ec]">Built for local mandi realities, regional weather, and Indian farmer-first workflows.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-6 grid w-full gap-4 md:grid-cols-3 xl:gap-5">
        <div className="rounded-2xl border border-[var(--brand-accent)]/45 bg-gradient-to-br from-[#161d47] to-[#273063] p-5 text-[#e8fff7] shadow-[0_10px_26px_rgba(15,15,45,0.3)] xl:p-6">
          <p className="text-sm font-bold text-[#c7f8e9]">🧺 {uiText.mandiCard}</p>
          <p className="mt-2 text-xl font-extrabold text-[#f5fffb]">{topMandi.price}</p>
          <p className="mt-1 text-base text-[#def8ef]">{topMandi.crop}</p>
          <p className="text-sm text-[#c7f8e9]">📍 {topMandi.mandi}</p>
        </div>
        <div className="rounded-2xl border border-[var(--brand-accent)]/45 bg-gradient-to-br from-[#161d47] to-[#273063] p-5 text-[#e8fff7] shadow-[0_10px_26px_rgba(15,15,45,0.3)] xl:p-6">
          <p className="text-sm font-bold text-[#c7f8e9]">🌦 {uiText.weatherCard}</p>
          <p className="mt-2 text-base font-semibold text-[#f5fffb]">{uiText.todayWeather}: {getLocalizedRiskLabel(topWeather.risk, uiVoice)}</p>
          <p className="mt-1 text-sm text-[#d7f7eb]">{uiText.caution}</p>
          <p className="text-xs font-semibold text-[#c7f8e9]">{getLocationTitle(weatherLocationQuery)}</p>
        </div>
        <div className="rounded-2xl border border-[var(--brand-accent)]/45 bg-gradient-to-br from-[#1b2457] to-[#2b3a77] p-5 text-[#e8fff7] shadow-[0_10px_26px_rgba(15,15,45,0.3)] xl:p-6">
          <p className="text-sm font-bold text-[#c7f8e9]">🤖 {uiText.aiCard}</p>
          <p className="mt-2 text-base font-semibold text-[#f5fffb]">{uiText.aiQuickTip}</p>
          <p className="mt-1 text-sm text-[#d7f7eb]">{aiInsights[0]?.detail || 'AI advice loading...'}</p>
        </div>
      </section>

      <section className="mt-6 w-full rounded-2xl border border-[var(--brand-accent)]/45 bg-gradient-to-r from-[#141a41] via-[#1c2458] to-[#2a366e] p-5 text-[#e8fff7] shadow-[0_12px_30px_rgba(15,15,45,0.3)] lg:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#cbfaec]">Bharat-focused Smart Farming Dashboard</p>
            <h3 className="text-xl font-bold text-[#f4fff9]">Live Agri Topics: Crop Image, Equipment & More</h3>
          </div>
          <button
            type="button"
            onClick={() => navigate('/kisan-news')}
            className="rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs font-bold text-[#f4fff9] hover:bg-white/18"
          >
            Open full feed
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {liveTopicCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => openTopicCard(card)}
              className="group flex min-h-[132px] flex-col justify-between overflow-hidden rounded-xl border border-white/20 bg-white/10 text-left transition hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/16"
            >
              <div className="p-3 sm:p-4">
                <p className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2 py-1 text-[10px] font-bold tracking-wide text-[#bff6e5]">
                  <span>{TOPIC_ICON_BY_KEY[card.topicKey] || TOPIC_ICON_BY_KEY.general}</span>
                  <span>{card.topicKey.toUpperCase()}</span>
                </p>
                <p className="mt-2 line-clamp-2 text-sm font-bold text-[#f4fff9] sm:text-[15px]">{card.title}</p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#d7f7eb] sm:text-[13px]">{card.summary}</p>
              </div>
              <div className="border-t border-white/15 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-[#c9f8ea] sm:px-4">
                Tap to open
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-6 w-full rounded-2xl border border-[var(--brand-accent)]/45 bg-gradient-to-r from-[var(--brand-primary)] via-[#1c2458] to-[#2e3f83] p-6 text-[#e8fff7] shadow-[0_14px_34px_rgba(15,15,45,0.32)] lg:p-7 xl:p-8">
        <h3 className="text-2xl font-extrabold text-[#f5fffb] xl:text-3xl">🤖 {uiText.assistantTitle}</h3>
        <div className="mt-3 grid gap-2 text-base text-[#d8f7ec] sm:grid-cols-3">
          {uiText.assistantPoints.map((point) => (
            <p key={point} className="rounded-xl border border-white/20 bg-white/10 px-3 py-3">👉 {point}</p>
          ))}
        </div>
        <button
          type="button"
          onClick={() => navigate('/farming-advisor')}
          className="mt-4 min-h-12 rounded-xl bg-[#f4fff9] px-6 py-3 text-base font-bold text-[#0F0F2D] hover:bg-white"
        >
          {uiText.askAi}
        </button>
      </section>

      <section className="mt-6 grid w-full gap-4 md:grid-cols-2 xl:gap-5">
        <div className="rounded-2xl border border-[var(--brand-accent)]/45 bg-gradient-to-br from-[#161d47] to-[#2a366e] p-5 text-[#e8fff7] shadow-[0_10px_30px_rgba(15,15,45,0.3)] xl:p-6">
          <h3 className="text-xl font-bold text-[#f4fff9] xl:text-2xl">🔔 {uiText.alertsTitle}</h3>
          <p className="mt-3 rounded-lg border border-white/20 bg-white/10 px-3 py-3 text-base text-[#dff9ef]">{uiText.alertOne}</p>
          <p className="mt-2 rounded-lg border border-white/20 bg-white/10 px-3 py-3 text-base text-[#dff9ef]">{uiText.alertTwo}</p>
        </div>
        <div className="rounded-2xl border border-[var(--brand-accent)]/45 bg-gradient-to-br from-[#161d47] to-[#2a366e] p-5 text-[#e8fff7] shadow-[0_10px_30px_rgba(15,15,45,0.3)] xl:p-6">
          <h3 className="text-xl font-bold text-[#f4fff9] xl:text-2xl">✔ {uiText.trustTitle}</h3>
          <div className="mt-3 space-y-2 text-base text-[#dff9ef]">
            <p>✔ {uiText.trustOne}</p>
            <p>✔ {uiText.trustTwo}</p>
            <p>✔ {uiText.trustThree}</p>
          </div>
        </div>
      </section>

      <section className="mt-6 w-full rounded-2xl border border-[var(--brand-accent)]/45 bg-[#161d47] px-4 py-4 text-sm text-[#dff9ef] sm:flex sm:items-center sm:justify-between">
        <p className="font-semibold text-[#f4fff9]">{uiText.helpline}</p>
        <p className="mt-2 sm:mt-0">{uiText.languageLabel}: {uiVoice === 'hi' ? 'Hindi' : uiVoice === 'hinglish' ? 'हिंग्लिश' : 'English'}</p>
      </section>

      {(homeDataStatus.mandi !== 'live' || homeDataStatus.weather !== 'live' || homeDataStatus.ai !== 'live' || homeDataStatus.topics !== 'live') && (
        <section className="mt-4 w-full rounded-xl border border-[var(--brand-accent)]/40 bg-[#161d47]/90 px-4 py-3 text-sm text-[#dff9ef]">
          Live mandi weather and agri topic data syncing hai. API response आते ही cards auto update ho jayenge.
        </section>
      )}

      <section className="mt-10 grid w-full gap-6 xl:grid-cols-2">
        <div className="h-full rounded-2xl border border-[var(--brand-accent)]/45 bg-gradient-to-br from-[#181f4b] to-[#283369] p-6 text-[#e8fff7] shadow-[0_14px_32px_rgba(15,15,45,0.3)] lg:p-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#f4fff9]">{tl('Live Mandi Price Pulse')}</h2>
            <button type="button" onClick={() => navigate('/live-price')} className="text-sm font-semibold text-[#cbfaec]">
              View all
            </button>
          </div>
          <div className="space-y-3">
            {liveMandiData.length > 0 ? liveMandiData.map((row, idx) => (
              <div key={`${row.crop}-${row.mandi}-${idx}`} className="flex items-center justify-between rounded-xl border border-white/20 bg-white/10 p-3">
                <div>
                  <p className="font-semibold text-[#f4fff9]">{row.crop}</p>
                  <p className="text-xs text-[#c9f6e9]">{row.mandi}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-[#f4fff9]">{row.price}</p>
                  <p className={`text-xs font-semibold ${row.trend === 'up' ? 'text-[#9fffd8]' : 'text-[#ffd2d2]'}`}>
                    {row.change}
                  </p>
                </div>
              </div>
            )) : (
              <div className="rounded-xl border border-white/20 bg-white/10 p-4 text-sm text-[#d9f8ed]">
                Live mandi feed is syncing. Open the Live Prices page to retry a fresh fetch.
              </div>
            )}
          </div>
        </div>

        <div className="h-full rounded-2xl border border-[var(--brand-accent)]/45 bg-gradient-to-br from-[#181f4b] to-[#283369] p-6 text-[#e8fff7] shadow-[0_14px_32px_rgba(15,15,45,0.3)] lg:p-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#f4fff9]">{tl('Weather And Risk Radar')}</h2>
            <button type="button" onClick={() => navigate('/weather-center')} className="text-sm font-semibold text-[#cbfaec]">
              Full forecast
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {weatherData.map((item) => (
              <div key={item.region} className="rounded-xl border border-white/20 bg-white/10 p-4">
                <p className="text-sm font-semibold text-[#f4fff9]">{item.region}</p>
                <p className="mt-2 text-2xl font-bold text-[#f4fff9]">{item.temp}</p>
                <p className="text-xs text-[#c9f6e9]">Rain chance {item.rain}</p>
                <p className={`mt-2 text-xs font-semibold ${item.color}`}>{item.risk}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-10 w-full rounded-2xl border border-[var(--brand-accent)]/45 bg-gradient-to-r from-[#1a2254] to-[#2d3d7c] p-6 text-[#e8fff7] shadow-[0_14px_32px_rgba(15,15,45,0.3)] lg:p-7">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#f4fff9]">{tl('AI Crop Intelligence')}</h2>
          <button type="button" onClick={() => navigate('/prediction')} className="text-sm font-semibold text-[#cbfaec]">
            Open predictions
          </button>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {aiInsights.map((item) => (
            <div key={item.title} className="flex h-full flex-col rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-sm font-bold text-[#f4fff9]">{item.title}</p>
              <p className="mt-2 text-sm text-[#dff9ef]">{item.detail}</p>
              <button
                type="button"
                onClick={() => navigate(item.action)}
                className="mt-auto rounded-lg bg-[#f4fff9] px-3 py-2 pt-4 text-xs font-semibold text-[#0F0F2D] hover:bg-white"
              >
                Use this insight
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10 w-full rounded-2xl border border-[var(--brand-accent)]/45 bg-gradient-to-r from-[#1c255a] to-[#314288] p-6 text-[#e8fff7] shadow-[0_14px_32px_rgba(15,15,45,0.3)] lg:p-7">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#f4fff9]">{tl('Smart Tools For Your Next Move')}</h2>
          <button type="button" onClick={() => navigate('/feature-hub')} className="text-sm font-semibold text-[#cbfaec]">
            Open feature hub
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {quickFeatureCards.map((card) => (
            <button
              key={card.path}
              type="button"
              onClick={() => navigate(card.path)}
              className="rounded-xl border border-white/20 bg-white/10 p-4 text-left transition hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/18"
            >
              <p className="text-2xl">{card.icon}</p>
              <p className="mt-2 text-sm font-semibold text-[#f4fff9]">{card.title}</p>
              <p className="mt-1 line-clamp-2 text-xs text-[#dff9ef]">{card.subtitle}</p>
            </button>
          ))}
        </div>
      </section>

      {user && (
        <section className="mt-10 w-full rounded-2xl border border-[var(--brand-accent)]/45 bg-gradient-to-r from-[var(--brand-primary)] to-[#304086] p-6 text-[#e8fff7] shadow-[0_14px_32px_rgba(15,15,45,0.3)] lg:p-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#cbfaec]">Onboarding Checklist</p>
              <h3 className="text-lg font-bold text-[#f4fff9]">
                {completedOnboardingCount}/{onboardingSteps.length} steps completed
              </h3>
            </div>
            <button
              type="button"
              onClick={completeAllOnboarding}
              className="rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs font-bold text-[#f4fff9] hover:bg-white/18"
            >
              Mark All Done
            </button>
          </div>

          <div className="space-y-2">
            {onboardingSteps.map((step) => {
              const isDone = Boolean(onboardingProgress[step.id]);
              return (
                <button
                  type="button"
                  key={step.id}
                  onClick={() => markOnboardingStep(step.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                    isDone
                      ? 'border-[var(--brand-accent)] bg-[var(--button-green)]/22 text-[#e8fff7]'
                      : 'border-white/20 bg-white/10 text-[#dff9ef] hover:border-white/35'
                  }`}
                >
                  <span className="text-lg">{isDone ? '✅' : '⬜'}</span>
                  <span className="text-sm font-medium">{tl(step.label)}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {user && (
        <section className="mt-10 w-full rounded-2xl border border-[var(--brand-accent)]/45 bg-gradient-to-r from-[var(--brand-primary)] via-[#1e275d] to-[#334591] p-6 text-[#e8fff7] shadow-[0_14px_32px_rgba(15,15,45,0.3)] lg:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[#cbfaec]">{tl('Welcome back')}</p>
              <h3 className="text-2xl font-bold text-[#f4fff9]">{user.name || 'Farmer'}</h3>
              <p className="mt-1 text-sm text-[#dff9ef] 2xl:max-w-[70ch]">
                {userRole === 'buyer' && 'Your buyer workspace is ready with live price pulse, order actions, and storage opportunities.'}
                {userRole === 'transporter' && 'Your transport workspace is ready with route risk, load demand, and booking actions.'}
                {userRole === 'store' && 'Your store workspace is ready with incoming requests, capacity visibility, and quality signals.'}
                {userRole === 'farmer' && 'Your farmer workspace is ready with latest mandi, weather, and crop signals.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(getDashboardPath())}
              className="rounded-xl bg-[#f4fff9] px-5 py-3 text-sm font-bold text-[#0F0F2D] hover:bg-white"
            >
              Go to Dashboard
            </button>
          </div>
        </section>
      )}
      </div>
    </div>
  );
};

export default Home;
