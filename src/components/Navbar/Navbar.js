import React, { useState, useContext, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import './Navbar.css';
import { AuthContext } from '../../context/AuthContext';
import useLocalizedStrings from '../../hooks/useLocalizedStrings';
import { getDashboardRouteForRole, normalizeRole } from '../../utils/roleRouting';
import AgroMindLogo from '../Brand/AgroMindLogo';

const MAIN_ITEMS = [
  { path: '/', label: 'Home', icon: '🏠', exact: true },
  { path: '/kisan-news', label: 'Kisan News', icon: '📰' },
  { path: '/live-price', label: 'Live Prices', icon: '📈' },
  { path: '/weather-center', label: 'Weather', icon: '☁️' },
];

const AI_ITEMS = [
  { path: '/feature-hub', label: 'Feature Hub', icon: '🧭' },
  { path: '/agentic-yield', label: 'Crop AI', icon: '🌾' },
  { path: '/prediction', label: 'Predictions', icon: '🔮' },
  { path: '/farming-advisor', label: 'AI Advisor', icon: '🤖' },
  { path: '/soil-advisor', label: 'Soil AI', icon: '🧠' },
  { path: '/quality-detector', label: 'Quality', icon: '🔬' },
];

const OPERATIONS_ITEMS = [
  { path: '/analysis', label: 'Analysis', icon: '📉' },
  { path: '/sdg', label: 'SDG Impact', icon: '🎯' },
  { path: '/price-alert', label: 'Alerts', icon: '🚨' },
  { path: '/search-crops', label: 'Search Crops', icon: '🔎' },
  { path: '/orders', label: 'Orders', icon: '🧾' },
  { path: '/account-network', label: 'CenFriend', icon: '💬' },
  { path: '/worker-hub', label: 'Workers', icon: '👷' },
  { path: '/equipment-hub', label: 'Equipment', icon: '🚜' },
  { path: '/local-crop-products', label: 'Local Products', icon: '🧺' },
  { path: '/admin-panel', label: 'Admin Panel', icon: '⚙️' },
  { path: '/storage', label: 'Storage', icon: '📦' },
  { path: '/transport', label: 'Transport', icon: '🚚' },
  { path: '/buyers', label: 'Buyers', icon: '🛒' },
];

const GUEST_DESKTOP_ITEMS = [
  { path: '/feature-hub', label: 'Platform', hasMenu: true },
  { path: '/farming-advisor', label: 'AI Tools', hasMenu: true, isNew: true },
  { path: '/live-price', label: 'Mandi Prices', hasMenu: true },
  { path: '/weather-center', label: 'Weather', hasMenu: true },
  { path: '/kisan-news', label: 'Kisan News', hasMenu: false },
];

const GUEST_DROPDOWN_ITEMS = {
  '/feature-hub': [
    { path: '/feature-hub', label: 'Feature Hub' },
    { path: '/dashboard', label: 'Farmer Dashboard' },
    { path: '/analysis', label: 'Farm Analysis' },
  ],
  '/farming-advisor': [
    { path: '/farming-advisor', label: 'AI Farming Advisor' },
    { path: '/soil-advisor', label: 'Soil AI Advisor' },
    { path: '/quality-detector', label: 'Quality Detector' },
    { path: '/prediction', label: 'Yield & Price Prediction' },
  ],
  '/live-price': [
    { path: '/live-price', label: 'Live Mandi Prices' },
    { path: '/price-alert', label: 'Price Alerts' },
    { path: '/search-crops', label: 'Search Crops' },
  ],
  '/weather-center': [
    { path: '/weather-center', label: 'Weather Center' },
    { path: '/sdg', label: 'Climate Impact (SDG)' },
    { path: '/kisan-news', label: 'Weather News' },
  ],
};

const ROLE_NAV_PROFILE = {
  farmer: {
    main: ['/', '/kisan-news', '/live-price', '/weather-center'],
    ai: ['/farming-advisor', '/agentic-yield', '/soil-advisor', '/quality-detector', '/prediction'],
    operations: ['/account-network', '/equipment-hub', '/price-alert', '/worker-hub', '/storage', '/transport', '/local-crop-products', '/buyers'],
  },
  buyer: {
    main: ['/', '/kisan-news', '/live-price', '/weather-center'],
    ai: ['/feature-hub', '/prediction', '/farming-advisor', '/quality-detector'],
    operations: ['/analysis', '/sdg', '/search-crops', '/orders', '/account-network', '/local-crop-products', '/price-alert', '/storage', '/transport'],
  },
  local_buyer: {
    main: ['/', '/kisan-news', '/live-price', '/weather-center'],
    ai: ['/feature-hub', '/prediction', '/quality-detector'],
    operations: ['/analysis', '/sdg', '/account-network', '/local-crop-products', '/price-alert'],
  },
  worker: {
    main: ['/', '/kisan-news', '/weather-center'],
    ai: ['/feature-hub', '/prediction', '/quality-detector'],
    operations: ['/analysis', '/sdg', '/account-network', '/worker-hub'],
  },
  equipment_owner: {
    main: ['/', '/kisan-news', '/weather-center'],
    ai: ['/feature-hub', '/prediction', '/quality-detector'],
    operations: ['/analysis', '/sdg', '/account-network', '/equipment-hub'],
  },
  transporter: {
    main: ['/', '/kisan-news', '/live-price', '/weather-center'],
    ai: ['/feature-hub', '/prediction', '/quality-detector'],
    operations: ['/analysis', '/sdg', '/account-network', '/transport', '/price-alert'],
  },
  store: {
    main: ['/', '/kisan-news', '/live-price', '/weather-center'],
    ai: ['/feature-hub', '/prediction', '/quality-detector'],
    operations: ['/analysis', '/sdg', '/account-network', '/storage', '/transport', '/price-alert'],
  },
  admin: {
    main: ['/', '/kisan-news', '/live-price', '/weather-center'],
    ai: ['/feature-hub', '/agentic-yield', '/prediction', '/farming-advisor', '/soil-advisor', '/quality-detector'],
    operations: ['/analysis', '/sdg', '/account-network', '/admin-panel', '/price-alert', '/storage', '/transport', '/buyers'],
  },
};

const filterByPaths = (items, paths = []) => {
  const allowed = new Set(paths);
  return items.filter((item) => allowed.has(item.path));
};

const normalizeSearchText = (value = '') =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9/\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const scoreNavItem = (item, rawQuery, originalIndex) => {
  const query = normalizeSearchText(rawQuery);
  if (!query) {
    return { item, score: 0, originalIndex };
  }

  const label = normalizeSearchText(item.label);
  const path = normalizeSearchText(item.path);
  const combined = `${label} ${path}`;
  const queryTokens = query.split(' ').filter(Boolean);

  let score = 0;

  if (path === query) score += 1200;
  if (label === query) score += 1100;
  if (label.startsWith(query)) score += 700;
  if (path.startsWith(query)) score += 650;

  const labelIndex = label.indexOf(query);
  if (labelIndex >= 0) {
    score += 500;
    score += Math.max(0, 70 - labelIndex * 3);
  }

  const pathIndex = path.indexOf(query);
  if (pathIndex >= 0) {
    score += 420;
    score += Math.max(0, 50 - pathIndex * 2);
  }

  queryTokens.forEach((token) => {
    if (label.startsWith(token)) score += 120;
    if (path.startsWith(token)) score += 100;
    if (label.includes(token)) score += 80;
    if (path.includes(token)) score += 60;
  });

  if (!combined.includes(query) && score < 120) {
    return { item, score: -1, originalIndex };
  }

  return { item, score, originalIndex };
};

const rankNavItems = (items, query) =>
  items
    .map((item, index) => scoreNavItem(item, query, index))
    .filter((entry) => entry.score >= 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.originalIndex - b.originalIndex;
    })
    .map((entry) => entry.item);

const getWorkspaceItems = (role) => {
  switch (role) {
    case 'admin':
      return [
        { path: '/admin-panel', label: 'Admin Panel', icon: '⚙️' },
        { path: '/dashboard', label: 'Dashboard', icon: '📊' },
      ];
    case 'buyer':
      return [
        { path: '/buyer-dashboard', label: 'Dashboard', icon: '📊' },
        { path: '/orders', label: 'Orders', icon: '🧾' },
      ];
    case 'local_buyer':
      return [
        { path: '/local-shop-dashboard', label: 'Shop Dashboard', icon: '🏪' },
        { path: '/local-crop-products', label: 'Local Market', icon: '🧺' },
      ];
    case 'worker':
      return [
        { path: '/worker-hub', label: 'Worker Hub', icon: '👷' },
      ];
    case 'equipment_owner':
      return [
        { path: '/equipment-hub', label: 'Equipment Hub', icon: '🚜' },
      ];
    case 'transporter':
      return [
        { path: '/transporter-dashboard', label: 'Dashboard', icon: '📊' },
        { path: '/my-bookings', label: 'Bookings', icon: '📅' },
      ];
    case 'store':
      return [
        { path: '/store-dashboard', label: 'Dashboard', icon: '📊' },
        { path: '/storage-requests', label: 'Requests', icon: '📥' },
      ];
    default:
      return [
        { path: '/dashboard', label: 'Dashboard', icon: '📊' },
        { path: '/my-bookings', label: 'Bookings', icon: '📅' },
      ];
  }
};

const NAVBAR_RECENT_SEARCHES_KEY = 'navbar_recent_searches_v1';
const NAVBAR_RECENT_SEARCHES_MAX = 6;

const readRecentSearches = () => {
  try {
    const raw = localStorage.getItem(NAVBAR_RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && item.path && item.label).slice(0, NAVBAR_RECENT_SEARCHES_MAX);
  } catch (_err) {
    return [];
  }
};

const Navbar = () => {
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [isLanguageMenuOpen, setIsLanguageMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [openGuestDropdown, setOpenGuestDropdown] = useState('');
  const [languageQuery, setLanguageQuery] = useState('');
  const [commandQuery, setCommandQuery] = useState('');
  const [navSearch, setNavSearch] = useState('');
  const [isNavSearchOpen, setIsNavSearchOpen] = useState(false);
  const [activeQuickSearchIndex, setActiveQuickSearchIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState(() => readRecentSearches());
  const [isTranslating, setIsTranslating] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 992);
  const [selectedLanguage, setSelectedLanguage] = useState(
    localStorage.getItem('selectedLanguage') || 'en'
  );
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useContext(AuthContext);
  const isGuestDesktop = !user && !isMobile;
  const navSearchWrapRef = useRef(null);
  const navSearchInputRef = useRef(null);
  const moreMenuWrapRef = useRef(null);
  const guestNavRef = useRef(null);
  const role = normalizeRole(user?.role || 'farmer');

  const roleProfile = ROLE_NAV_PROFILE[role] || ROLE_NAV_PROFILE.farmer;

  const mainItems = useMemo(() => filterByPaths(MAIN_ITEMS, roleProfile.main), [roleProfile]);
  const aiItems = useMemo(() => filterByPaths(AI_ITEMS, roleProfile.ai), [roleProfile]);
  const operationsItems = useMemo(() => filterByPaths(OPERATIONS_ITEMS, roleProfile.operations), [roleProfile]);

  const dashboardPath = useMemo(() => getDashboardRouteForRole(role), [role]);

  const workspaceItems = useMemo(() => getWorkspaceItems(role), [role]);

  const allItems = useMemo(() => {
    const ordered = [...mainItems, ...aiItems, ...operationsItems, ...workspaceItems];
    const seen = new Set();
    return ordered.filter((item) => {
      if (seen.has(item.path)) return false;
      seen.add(item.path);
      return true;
    });
  }, [mainItems, aiItems, operationsItems, workspaceItems]);

  const desktopPrimaryItems = useMemo(
    () => [
      ...mainItems,
      { path: dashboardPath, label: 'Workspace', icon: '🧭' },
    ],
    [dashboardPath, mainItems]
  );

  const desktopNavItems = useMemo(
    () => (isGuestDesktop ? GUEST_DESKTOP_ITEMS : desktopPrimaryItems),
    [desktopPrimaryItems, isGuestDesktop]
  );

  const moreMenuSections = useMemo(() => {
    const uniqByPath = (items) => {
      const seen = new Set();
      return items.filter((item) => {
        if (seen.has(item.path)) return false;
        seen.add(item.path);
        return true;
      });
    };

    return [
      { key: 'market', title: 'Market', items: uniqByPath(mainItems) },
      { key: 'ai', title: 'AI Features', items: uniqByPath(aiItems) },
      { key: 'operations', title: 'Operations', items: uniqByPath(operationsItems) },
      { key: 'workspace', title: 'Workspace', items: uniqByPath(workspaceItems) },
    ].filter((section) => section.items.length > 0);
  }, [aiItems, mainItems, operationsItems, workspaceItems]);

  const languages = {
    en: 'English',
    hi: 'Hindi',
    mr: 'Marathi',
    gu: 'Gujarati',
    pa: 'Punjabi',
    bn: 'Bengali',
    ta: 'Tamil',
    te: 'Telugu',
    kn: 'Kannada',
    ml: 'Malayalam',
    ur: 'Urdu',
    as: 'Assamese',
    or: 'Odia',
    ne: 'Nepali',
    es: 'Spanish',
    fr: 'French',
    de: 'German',
    pt: 'Portuguese',
    ar: 'Arabic',
    ru: 'Russian',
    ja: 'Japanese',
    ko: 'Korean',
    'zh-CN': 'Chinese (Simplified)'
  };

  const filteredLanguages = Object.entries(languages).filter(([, name]) =>
    name.toLowerCase().includes(languageQuery.trim().toLowerCase())
  );

  const filteredNavItems = useMemo(() => {
    const q = navSearch.trim();
    if (!q) return allItems;
    return rankNavItems(allItems, q);
  }, [allItems, navSearch]);

  const quickSearchItems = useMemo(() => filteredNavItems.slice(0, 8), [filteredNavItems]);

  const quickSearchShortcutItems = useMemo(() => {
    const preferred = [
      '/live-price',
      '/weather-center',
      '/farming-advisor',
      dashboardPath,
      '/kisan-news',
    ];

    const byPath = new Map(allItems.map((item) => [item.path, item]));
    const picked = preferred
      .map((path) => byPath.get(path))
      .filter(Boolean);

    if (picked.length >= 5) {
      return picked.slice(0, 5);
    }

    const seen = new Set(picked.map((item) => item.path));
    const extra = allItems.filter((item) => !seen.has(item.path)).slice(0, Math.max(0, 5 - picked.length));
    return [...picked, ...extra];
  }, [allItems, dashboardPath]);

  const notifications = useMemo(
    () => {
      if (role === 'buyer') {
        return [
          { id: 'buyer-price', title: 'Tomato price softened in nearby mandis.', path: '/live-price', time: '8m' },
          { id: 'buyer-storage', title: 'Storage slot availability updated.', path: '/storage', time: '25m' },
          { id: 'buyer-orders', title: 'New order recommendation ready.', path: '/orders', time: '1h' },
        ];
      }

      if (role === 'transporter') {
        return [
          { id: 'transport-load', title: 'High-demand route flagged for tomorrow.', path: '/transport', time: '11m' },
          { id: 'transport-weather', title: 'Rain delay risk on major corridor.', path: '/weather-center', time: '34m' },
          { id: 'transport-bookings', title: 'Booking queue refreshed.', path: '/my-bookings', time: '1h' },
        ];
      }

      if (role === 'store') {
        return [
          { id: 'store-requests', title: 'New inbound storage request pending.', path: '/storage-requests', time: '6m' },
          { id: 'store-util', title: 'Capacity utilization changed this hour.', path: '/store-dashboard', time: '39m' },
          { id: 'store-quality', title: 'Run quick quality check for fresh arrivals.', path: '/quality-detector', time: '2h' },
        ];
      }

      return [
        { id: 'price-jump', title: 'Wheat price moved up in your market.', path: '/live-price', time: '5m' },
        { id: 'weather-risk', title: 'Rain alert in your district.', path: '/weather-center', time: '22m' },
        { id: 'soil-check', title: 'Run Soil AI before next sowing cycle.', path: '/soil-advisor', time: '1h' },
        { id: 'quality', title: 'New quality scan tips available.', path: '/quality-detector', time: '3h' },
      ];
    },
    [role]
  );

  const unreadCount = notifications.length;
  const tl = useLocalizedStrings([
    'Translating...',
    'Language',
    'Search language',
    'Quick search',
    'Search tools, mandi, storage...',
    'Notifications',
    'Open command palette',
    'Login',
    'Open menu',
    'More',
    'Home',
    'Price',
    'Weather',
    'AI',
  ]);

  const commandItems = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    const source = q
      ? allItems.filter((item) => `${item.label} ${item.path}`.toLowerCase().includes(q))
      : allItems;
    return source.slice(0, 12);
  }, [allItems, commandQuery]);

  useEffect(() => {
    const initialLanguage = localStorage.getItem('selectedLanguage') || 'en';
    window.dispatchEvent(
      new CustomEvent('languageChange', { detail: { language: initialLanguage } })
    );

    const handleLanguageChange = (e) => {
      const lang = e?.detail?.language || 'en';
      setSelectedLanguage(lang);
    };

    const handleTranslationStatusChange = (e) => {
      setIsTranslating(Boolean(e?.detail?.translating));
    };

    window.addEventListener('languageChange', handleLanguageChange);
    window.addEventListener('translationStatusChange', handleTranslationStatusChange);

    return () => {
      window.removeEventListener('languageChange', handleLanguageChange);
      window.removeEventListener('translationStatusChange', handleTranslationStatusChange);
    };
  }, []);

  useEffect(() => {
    const updateViewport = () => setIsMobile(window.innerWidth < 992);
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  useEffect(() => {
    const handleGlobalShortcuts = (event) => {
      const isModK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
      if (isModK) {
        event.preventDefault();
        setIsCommandOpen(true);
        return;
      }

      const typingTarget = event.target;
      const isTypingInField = ['INPUT', 'TEXTAREA'].includes(typingTarget?.tagName) || typingTarget?.isContentEditable;
      if (!isTypingInField && event.key === '/') {
        event.preventDefault();
        setIsNavSearchOpen(true);
        navSearchInputRef.current?.focus();
        return;
      }

      if (event.key === 'Escape') {
        setIsCommandOpen(false);
        setIsNotificationOpen(false);
        setIsMoreMenuOpen(false);
        setOpenGuestDropdown('');
      }
    };

    window.addEventListener('keydown', handleGlobalShortcuts);
    return () => window.removeEventListener('keydown', handleGlobalShortcuts);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (navSearchWrapRef.current && !navSearchWrapRef.current.contains(event.target)) {
        setIsNavSearchOpen(false);
      }

      if (moreMenuWrapRef.current && !moreMenuWrapRef.current.contains(event.target)) {
        setIsMoreMenuOpen(false);
      }

      if (guestNavRef.current && !guestNavRef.current.contains(event.target)) {
        setOpenGuestDropdown('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setIsNavSearchOpen(false);
    setNavSearch('');
  }, [location.pathname]);

  const isActive = (path, exact = false) => {
    if (exact) {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  const closeMenus = () => {
    setIsMobileDrawerOpen(false);
    setIsMoreMenuOpen(false);
    setIsLanguageMenuOpen(false);
    setIsNotificationOpen(false);
    setOpenGuestDropdown('');
  };

  const handleRouteJump = (path) => {
    navigate(path);
    closeMenus();
    setIsCommandOpen(false);
    setCommandQuery('');
    setIsNavSearchOpen(false);
    setNavSearch('');
    setActiveQuickSearchIndex(-1);
  };

  const toggleGuestDropdown = (path) => {
    setOpenGuestDropdown((prev) => (prev === path ? '' : path));
  };

  const saveRecentSearchItem = (item) => {
    if (!item?.path || !item?.label) return;
    setRecentSearches((prev) => {
      const next = [item, ...prev.filter((entry) => entry.path !== item.path)].slice(0, NAVBAR_RECENT_SEARCHES_MAX);
      try {
        localStorage.setItem(NAVBAR_RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch (_err) {
        // Ignore storage write errors.
      }
      return next;
    });
  };

  const handleNavSearchChange = (event) => {
    setNavSearch(event.target.value);
    setIsNavSearchOpen(true);
    setActiveQuickSearchIndex(-1);
  };

  const handleQuickSearchSelect = (item) => {
    saveRecentSearchItem(item);
    handleRouteJump(item.path);
  };

  const handleNavSearchSubmit = (event) => {
    if (event.key === 'Escape') {
      setIsNavSearchOpen(false);
      setActiveQuickSearchIndex(-1);
      return;
    }

    const hasQuery = navSearch.trim().length > 0;
    const keyboardItems = hasQuery ? quickSearchItems : recentSearches;

    if (event.key === 'ArrowDown') {
      if (!keyboardItems.length) return;
      event.preventDefault();
      setIsNavSearchOpen(true);
      setActiveQuickSearchIndex((prev) => {
        const next = prev + 1;
        return next >= keyboardItems.length ? 0 : next;
      });
      return;
    }

    if (event.key === 'ArrowUp') {
      if (!keyboardItems.length) return;
      event.preventDefault();
      setIsNavSearchOpen(true);
      setActiveQuickSearchIndex((prev) => {
        if (prev <= 0) return keyboardItems.length - 1;
        return prev - 1;
      });
      return;
    }

    if (event.key !== 'Enter') return;

    const query = navSearch.trim();
    if (!query) {
      if (activeQuickSearchIndex >= 0 && recentSearches[activeQuickSearchIndex]) {
        handleQuickSearchSelect(recentSearches[activeQuickSearchIndex]);
      }
      return;
    }

    if (activeQuickSearchIndex >= 0 && quickSearchItems[activeQuickSearchIndex]) {
      handleQuickSearchSelect(quickSearchItems[activeQuickSearchIndex]);
      return;
    }

    const directPathMatch = allItems.find((item) => item.path.toLowerCase() === query.toLowerCase());
    if (directPathMatch) {
      handleQuickSearchSelect(directPathMatch);
      return;
    }

    if (!filteredNavItems.length) return;
    handleQuickSearchSelect(filteredNavItems[0]);
  };

  useEffect(() => {
    setActiveQuickSearchIndex(-1);
  }, [navSearch, isNavSearchOpen]);

  const handleLanguageChange = (lang) => {
    // Store in localStorage or context
    localStorage.setItem('selectedLanguage', lang);
    setSelectedLanguage(lang);
    setLanguageQuery('');
    setIsLanguageMenuOpen(false);
    // You can trigger a language change event here
    window.dispatchEvent(
      new CustomEvent('languageChange', { detail: { language: lang } })
    );
  };

  const renderQuickSearchDropdown = () => {
    if (!isNavSearchOpen) return null;
    const hasQuery = navSearch.trim().length > 0;

    return (
      <div className="hybrid-search-results" role="listbox" aria-label="Quick search suggestions">
        {!hasQuery ? (
          <>
            <p className="hybrid-search-empty">Type to search pages and tools.</p>
            <div className="hybrid-search-shortcuts">
              {quickSearchShortcutItems.map((item) => (
                <button
                  key={`shortcut-${item.path}`}
                  type="button"
                  className="hybrid-search-shortcut-chip"
                  onClick={() => handleQuickSearchSelect(item)}
                >
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            {recentSearches.length > 0 && (
              <div className="hybrid-search-recent-wrap">
                <p className="hybrid-search-recent-title">Recent</p>
                {recentSearches.map((item, index) => (
                  <button
                    key={`recent-${item.path}`}
                    type="button"
                    className={`hybrid-search-result-item ${activeQuickSearchIndex === index ? 'is-active' : ''}`}
                    onMouseEnter={() => setActiveQuickSearchIndex(index)}
                    onClick={() => handleQuickSearchSelect(item)}
                  >
                    <span className="hybrid-search-result-item__label">{item.label}</span>
                    <small className="hybrid-search-result-item__path">{item.path}</small>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : quickSearchItems.length ? (
          quickSearchItems.map((item, index) => (
            <button
              key={`quick-${item.path}`}
              type="button"
              className={`hybrid-search-result-item ${activeQuickSearchIndex === index ? 'is-active' : ''}`}
              onMouseEnter={() => setActiveQuickSearchIndex(index)}
              onClick={() => handleQuickSearchSelect(item)}
            >
              <span className="hybrid-search-result-item__label">{item.label}</span>
              <small className="hybrid-search-result-item__path">{item.path}</small>
            </button>
          ))
        ) : (
          <p className="hybrid-search-empty">No matching tool found.</p>
        )}
      </div>
    );
  };

  return (
    <>
      <header className="hybrid-topbar">
        <div className="hybrid-topbar__left">
          <Link to="/" className="hybrid-logo" onClick={closeMenus}>
            <span className="hybrid-logo__mark" aria-hidden="true">
              <AgroMindLogo size={30} title="CenAgri AI" />
            </span>
            <span className="hybrid-logo__identity">
              <span className="hybrid-logo__title">CenAgri AI</span>
            </span>
          </Link>
        </div>

        <div className="hybrid-topbar__center">
          {!isMobile ? (
            <div className="hybrid-desktop-nav" role="navigation" aria-label="Primary navigation" ref={guestNavRef}>
              {desktopNavItems.map((item) => {
                const dropdownItems = GUEST_DROPDOWN_ITEMS[item.path] || [];

                if (isGuestDesktop && item.hasMenu) {
                  const isOpen = openGuestDropdown === item.path;
                  return (
                    <div key={item.path} className={`hybrid-nav-pill-group ${isOpen ? 'is-open' : ''}`}>
                      <button
                        type="button"
                        className={`hybrid-nav-pill hybrid-nav-pill--trigger ${isActive(item.path, item.exact) ? 'active' : ''}`}
                        onClick={() => toggleGuestDropdown(item.path)}
                        aria-expanded={isOpen}
                        aria-haspopup="true"
                      >
                        <span className="hybrid-nav-pill__label">{item.label}</span>
                        {item.isNew ? <span className="hybrid-nav-pill__badge">NEW</span> : null}
                        <span className="hybrid-nav-pill__caret">▾</span>
                      </button>

                      {dropdownItems.length > 0 && (
                        <div className="hybrid-guest-dropdown">
                          {dropdownItems.map((entry) => (
                            <Link
                              key={`${item.path}-${entry.path}`}
                              to={entry.path}
                              className={`hybrid-guest-dropdown__item ${isActive(entry.path) ? 'active' : ''}`}
                              onClick={() => setOpenGuestDropdown('')}
                            >
                              {entry.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`hybrid-nav-pill ${isActive(item.path, item.exact) ? 'active' : ''}`}
                  >
                    <span className="hybrid-nav-pill__label">{item.label}</span>
                    {item.isNew ? <span className="hybrid-nav-pill__badge">NEW</span> : null}
                    {item.hasMenu ? <span className="hybrid-nav-pill__caret">▾</span> : null}
                  </Link>
                );
              })}
            </div>
          ) : null}

          {!isGuestDesktop && (
            <div className={`hybrid-search-wrap hybrid-search-wrap--global ${!isMobile ? 'hybrid-search-wrap--desktop' : ''}`} ref={navSearchWrapRef}>
              <span className="hybrid-search-icon">🔍</span>
              <input
                ref={navSearchInputRef}
                type="text"
                value={navSearch}
                onChange={handleNavSearchChange}
                onKeyDown={handleNavSearchSubmit}
                onFocus={() => setIsNavSearchOpen(true)}
                placeholder={tl('Search tools, mandi, storage...')}
                className="hybrid-search"
              />
              {navSearch ? (
                <button
                  type="button"
                  className="hybrid-search-clear"
                  onClick={() => {
                    setNavSearch('');
                    setIsNavSearchOpen(true);
                    setActiveQuickSearchIndex(-1);
                    navSearchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                >
                  ✕
                </button>
              ) : (
                <span className="hybrid-search-hint">/</span>
              )}
              {renderQuickSearchDropdown()}
            </div>
          )}

          {!isGuestDesktop && !isMobile && (
            <div className="hybrid-more-wrap" ref={moreMenuWrapRef}>
              <button
                type="button"
                className="hybrid-command-btn"
                onClick={() => setIsMoreMenuOpen((prev) => !prev)}
              >
                {tl('More')} ▾
              </button>
              {isMoreMenuOpen && (
                <div className="hybrid-more-menu">
                  {moreMenuSections.map((section) => (
                    <div key={section.key} className="hybrid-more-section">
                      <p className="hybrid-more-section__title">{section.title}</p>
                      {section.items.map((item) => (
                        <button
                          key={item.path}
                          type="button"
                          className={`hybrid-drawer-link ${isActive(item.path, item.exact) ? 'active' : ''}`}
                          onClick={() => handleRouteJump(item.path)}
                        >
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="hybrid-topbar__right">
          {isGuestDesktop ? (
            <div className="hybrid-public-actions">
              <Link to="/login" className="hybrid-public-login" onClick={closeMenus}>
                Login
              </Link>
              <a href="mailto:sales@cenagri.ai" className="hybrid-public-contact" onClick={closeMenus}>
                Talk to Team
              </a>
              <Link to="/register" className="hybrid-public-signup" onClick={closeMenus}>
                Start Free
              </Link>
            </div>
          ) : (
            <>
              <div className="hybrid-notification-wrap">
                <button
                  type="button"
                  className="hybrid-notification-btn"
                  onClick={() => setIsNotificationOpen((prev) => !prev)}
                  title={tl('Notifications')}
                >
                  🔔
                  {unreadCount > 0 && <span className="hybrid-badge">{unreadCount}</span>}
                </button>

                {isNotificationOpen && (
                  <div className="hybrid-notification-menu">
                    <p className="hybrid-notification-title">{tl('Notifications')}</p>
                    {notifications.map((note) => (
                      <button
                        key={note.id}
                        type="button"
                        className="hybrid-notification-item"
                        onClick={() => handleRouteJump(note.path)}
                      >
                        <span>{note.title}</span>
                        <small>{note.time}</small>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="language-selector">
                <button
                  className="dropdown-button"
                  disabled={isTranslating}
                  onClick={() => setIsLanguageMenuOpen(!isLanguageMenuOpen)}
                >
                  <span className="language-icon">{isTranslating ? '⏳' : '🌐'}</span>
                  <span className="control-label">
                    {isTranslating ? tl('Translating...') : languages[selectedLanguage] || tl('Language')}
                  </span>
                </button>

                {isLanguageMenuOpen && (
                  <div className="dropdown-menu">
                    <div className="language-search-wrap">
                      <input
                        type="text"
                        className="language-search-input"
                        placeholder={tl('Search language')}
                        value={languageQuery}
                        onChange={(event) => setLanguageQuery(event.target.value)}
                      />
                    </div>

                    {filteredLanguages.map(([code, name]) => (
                      <button key={code} className="dropdown-item" onClick={() => handleLanguageChange(code)}>
                        {name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {user ? (
                <>
                  <Link to="/profile" className="hybrid-profile-link" onClick={closeMenus}>
                    <span className="hybrid-avatar">{(user.name || 'U').charAt(0).toUpperCase()}</span>
                  </Link>
                </>
              ) : (
                !isMobile && (
                  <Link to="/login" className="hybrid-login-link" onClick={closeMenus}>
                    {tl('Login')}
                  </Link>
                )
              )}

              {isMobile && (
                <button
                  type="button"
                  className="hybrid-icon-btn"
                  onClick={() => setIsMobileDrawerOpen((prev) => !prev)}
                  aria-label={tl('Open menu')}
                >
                  ☰
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {isMobile && (
        <nav className="hybrid-bottom-nav">
          <button type="button" className={`hybrid-bottom-item ${isActive('/', true) ? 'active' : ''}`} onClick={() => handleRouteJump('/')}>
            <small>{tl('Home')}</small>
          </button>
          <button type="button" className={`hybrid-bottom-item ${isActive('/live-price') ? 'active' : ''}`} onClick={() => handleRouteJump('/live-price')}>
            <small>{tl('Price')}</small>
          </button>
          <button type="button" className={`hybrid-bottom-item ${isActive('/weather-center') ? 'active' : ''}`} onClick={() => handleRouteJump('/weather-center')}>
            <small>{tl('Weather')}</small>
          </button>
          <button type="button" className={`hybrid-bottom-item ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => handleRouteJump('/dashboard')}>
            <small>{tl('Dashboard')}</small>
          </button>
          <button type="button" className="hybrid-bottom-item" onClick={() => setIsMobileDrawerOpen(true)}>
            <small>{tl('More')}</small>
          </button>
        </nav>
      )}

      {isMobileDrawerOpen && (
        <div className="hybrid-drawer-backdrop" onClick={() => setIsMobileDrawerOpen(false)}>
          <div className="hybrid-drawer" onClick={(event) => event.stopPropagation()}>
            <div className="hybrid-drawer__header">
              <h3>Menu</h3>
              <button type="button" className="hybrid-icon-btn" onClick={() => setIsMobileDrawerOpen(false)}>
                ✕
              </button>
            </div>

            <div className="hybrid-drawer__body">
              <div className="hybrid-drawer-section">
                <p className="hybrid-drawer-section__title">ALL NAVIGATION</p>
                {filteredNavItems.map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    className={`hybrid-drawer-link ${isActive(item.path, item.exact) ? 'active' : ''}`}
                    onClick={() => handleRouteJump(item.path)}
                  >
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>

              {user ? (
                <button
                  type="button"
                  className="hybrid-drawer-logout"
                  onClick={() => {
                    closeMenus();
                    logout();
                  }}
                >
                  Logout
                </button>
              ) : (
                <button type="button" className="hybrid-drawer-logout" onClick={() => handleRouteJump('/login')}>
                  Login
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {isCommandOpen && (
        <div className="hybrid-command-backdrop" onClick={() => setIsCommandOpen(false)}>
          <div className="hybrid-command" onClick={(event) => event.stopPropagation()}>
            <div className="hybrid-command__header">
              <input
                type="text"
                value={commandQuery}
                onChange={(event) => setCommandQuery(event.target.value)}
                placeholder="Search features and pages..."
                className="hybrid-command-input"
                autoFocus
              />
              <button type="button" className="hybrid-icon-btn" onClick={() => setIsCommandOpen(false)}>
                ✕
              </button>
            </div>

            <div className="hybrid-command-list">
              {commandItems.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  className="hybrid-command-item"
                  onClick={() => handleRouteJump(item.path)}
                >
                  <span className="hybrid-command-item__label">{item.label}</span>
                  <small className="hybrid-command-item__path">{item.path}</small>
                </button>
              ))}
              {commandItems.length === 0 && <p className="hybrid-command-empty">No results found.</p>}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
