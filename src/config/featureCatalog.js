export const FEATURE_SECTIONS = [
  {
    key: 'impact',
    title: 'Impact & Sustainability',
    subtitle: 'Track how daily agri decisions contribute to SDGs.',
  },
  {
    key: 'market',
    title: 'Market Intelligence',
    subtitle: 'Track prices, forecasts, and demand signals.',
  },
  {
    key: 'advisory',
    title: 'Smart Advisory',
    subtitle: 'AI tools for farm decision making.',
  },
  {
    key: 'operations',
    title: 'Operations',
    subtitle: 'End-to-end workflow and role tools.',
  },
];

export const FEATURE_CATALOG = [
  {
    id: 'sdg-impact',
    section: 'impact',
    name: 'SDG Impact',
    path: '/sdg',
    icon: '🎯',
    description: 'Monitor SDG 2, 8, 12, 13 and 15 progress with agri actions.',
    roles: ['all'],
    quick: true,
  },
  {
    id: 'feature-hub',
    section: 'operations',
    name: 'Feature Hub',
    path: '/feature-hub',
    icon: '🧭',
    description: 'Open all platform tools from one place.',
    roles: ['all'],
    quick: true,
  },
  {
    id: 'admin-panel',
    section: 'operations',
    name: 'Admin Panel',
    path: '/admin-panel',
    icon: '⚙️',
    description: 'Project operations console with health, actions, and AI controls.',
    roles: ['admin'],
    quick: true,
  },
  {
    id: 'live-prices',
    section: 'market',
    name: 'Live Prices',
    path: '/live-price',
    icon: '💰',
    description: 'Real-time mandi price feed.',
    roles: ['all'],
    quick: true,
  },
  {
    id: 'analysis',
    section: 'market',
    name: 'Market Analysis',
    path: '/analysis',
    icon: '�',
    description: 'Charts and trend comparison.',
    roles: ['farmer'],
    quick: false,
  },
  {
    id: 'price-alert',
    section: 'market',
    name: 'Price Alerts',
    path: '/price-alert',
    icon: '🔔',
    description: 'Get notified when target prices hit.',
    roles: ['farmer'],
    quick: true,
  },
  {
    id: 'weather-center',
    section: 'advisory',
    name: 'Weather Center',
    path: '/weather-center',
    icon: '🌦️',
    description: 'Weather, risk, and crop guidance.',
    roles: ['all'],
    quick: true,
  },
  {
    id: 'agentic-yield',
    section: 'advisory',
    name: 'Agentic Yield',
    path: '/agentic-yield',
    icon: '🌱',
    description: 'Yield strategy and planning assistant.',
    roles: ['all'],
    quick: true,
  },
  {
    id: 'farming-advisor',
    section: 'advisory',
    name: 'Farming Advisor',
    path: '/farming-advisor',
    icon: '🤖',
    description: 'Ask practical farming questions.',
    roles: ['all'],
    quick: true,
  },
  {
    id: 'soil-ai',
    section: 'advisory',
    name: 'Soil AI',
    path: '/soil-advisor',
    icon: '🧪',
    description: 'NPK and pH based crop recommendations.',
    roles: ['farmer'],
    quick: true,
  },
  {
    id: 'quality',
    section: 'advisory',
    name: 'Quality Detector',
    path: '/quality-detector',
    icon: '🔬',
    description: 'Check quality and disease indicators.',
    roles: ['farmer'],
    quick: true,
  },
  {
    id: 'prediction',
    section: 'advisory',
    name: 'Prediction',
    path: '/prediction',
    icon: '🧠',
    description: 'ML-driven outcome prediction.',
    roles: ['all'],
    quick: false,
  },
  {
    id: 'storage',
    section: 'operations',
    name: 'Storage',
    path: '/storage',
    icon: '🏬',
    description: 'Book or manage warehouse space.',
    roles: ['farmer'],
    quick: true,
  },
  {
    id: 'worker-hub',
    section: 'operations',
    name: 'Worker Hub',
    path: '/worker-hub',
    icon: '👷',
    description: 'Find and book local farm workers based on location.',
    roles: ['farmer', 'worker', 'admin'],
    quick: true,
  },
  {
    id: 'equipment-hub',
    section: 'operations',
    name: 'Equipment Hub',
    path: '/equipment-hub',
    icon: '🚜',
    description: 'Book local farm equipment and manage rentals.',
    roles: ['farmer', 'equipment_owner', 'admin'],
    quick: true,
  },
  {
    id: 'local-crop-products',
    section: 'operations',
    name: 'Local Crop Products',
    path: '/local-crop-products',
    icon: '🧺',
    description: 'Buy local crop-related products from nearby sellers.',
    roles: ['buyer', 'local_buyer', 'farmer', 'admin'],
    quick: true,
  },
  {
    id: 'transport',
    section: 'operations',
    name: 'Transport',
    path: '/transport',
    icon: '🚚',
    description: 'Arrange farm-to-market transport.',
    roles: ['farmer'],
    quick: true,
  },
  {
    id: 'buyers',
    section: 'operations',
    name: 'Buyers',
    path: '/buyers',
    icon: '🛒',
    description: 'Connect with active buyers.',
    roles: ['farmer'],
    quick: true,
  },
  {
    id: 'search-crops',
    section: 'operations',
    name: 'Search Crops',
    path: '/search-crops',
    icon: '🔎',
    description: 'Find available crops quickly.',
    roles: ['buyer'],
    quick: true,
  },
  {
    id: 'orders',
    section: 'operations',
    name: 'Orders',
    path: '/orders',
    icon: '🧾',
    description: 'Manage your buyer orders.',
    roles: ['buyer'],
    quick: true,
  },
  {
    id: 'transport-requests',
    section: 'operations',
    name: 'Transport Jobs',
    path: '/transport-requests',
    icon: '📦',
    description: 'Pickup and delivery job requests.',
    roles: ['transporter'],
    quick: true,
  },
  {
    id: 'my-bookings',
    section: 'operations',
    name: 'My Bookings',
    path: '/my-bookings',
    icon: '🗂️',
    description: 'Track active transport bookings.',
    roles: ['transporter', 'farmer'],
    quick: false,
  },
  {
    id: 'storage-requests',
    section: 'operations',
    name: 'Storage Requests',
    path: '/storage-requests',
    icon: '📥',
    description: 'Review incoming storage requests.',
    roles: ['store'],
    quick: true,
  },
  {
    id: 'my-warehouse',
    section: 'operations',
    name: 'My Warehouse',
    path: '/my-warehouse',
    icon: '🏗️',
    description: 'Warehouse inventory and utilization.',
    roles: ['store'],
    quick: true,
  },
];

export const normalizeRole = (role = '') => {
  const raw = String(role || '').trim().toLowerCase();

  if (raw === 'admin' || raw === 'superadmin' || raw === 'super_admin') return 'admin';
  if (raw === 'store' || raw === 'store_owner' || raw === 'warehouse' || raw === 'storage') return 'store';
  if (raw === 'local_buyer' || raw === 'localbuyer' || raw === 'local-crop-buyer') return 'local_buyer';
  if (raw === 'worker' || raw === 'farm_worker' || raw === 'labor') return 'worker';
  if (raw === 'equipment_owner' || raw === 'equipment-provider' || raw === 'equipment') return 'equipment_owner';
  if (raw === 'buyer') return 'buyer';
  if (raw === 'transporter' || raw === 'transport') return 'transporter';
  if (raw === 'seller') return 'farmer';
  return 'farmer';
};

export const isFeatureVisibleForRole = (feature, role) => {
  const normalizedRole = normalizeRole(role);
  return feature.roles.includes('all') || feature.roles.includes(normalizedRole);
};

export const getVisibleFeaturesForRole = (role) =>
  FEATURE_CATALOG.filter((feature) => isFeatureVisibleForRole(feature, role));

export const getQuickFeaturesForRole = (role) =>
  getVisibleFeaturesForRole(role).filter((feature) => feature.quick);
