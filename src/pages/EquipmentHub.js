import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import MapComponent from '../components/MapComponent/MapComponent';
import { AuthContext } from '../context/AuthContext';
import {
  addLocalEquipment,
  bookLocalEquipment,
  deleteLocalEquipment,
  getGeocodeCoordinates,
  getEquipmentDashboardData,
  updateEquipmentBookingStatus,
  updateEquipmentPayment,
  updateLocalEquipment,
} from '../services/api';
import { normalizeRole } from '../utils/roleRouting';

const HUB_SECTIONS = [
  { id: 'overview', label: 'Aaj' },
  { id: 'nearby', label: 'Khojo' },
  { id: 'bookings', label: 'Bookings' },
  { id: 'providers', label: 'Provider' },
  { id: 'payments', label: 'Payment' },
  { id: 'support', label: 'Madad' },
];

const FEATURE_PAGE_META = {
  overview: { title: 'Aaj ka Overview', description: 'Daily status aur quick numbers.' },
  nearby: { title: 'Yantra Khojo', description: 'List aur map me nearby machines dekho.' },
  bookings: { title: 'Meri Bookings', description: 'Booking status, actions aur contacts.' },
  providers: { title: 'Provider Tools', description: 'Machine listing add/edit/manage karo.' },
  payments: { title: 'Payments', description: 'Transaction, payout aur analytics.' },
  support: { title: 'Madad Center', description: 'Support contacts aur guidance.' },
};

const EQUIPMENT_OPTIONS = ['all', 'Tractor', 'Harvester', 'Rotavator', 'Seeder', 'Sprayer', 'Tiller', 'Cultivator'];
const TIME_SLOTS = ['06:00 AM - 10:00 AM', '10:00 AM - 02:00 PM', '02:00 PM - 06:00 PM', 'Full Day'];
const formatCurrency = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

const formatDate = (value) => {
  if (!value) return 'Not scheduled';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const statusTone = (status) => {
  const raw = String(status || '').toLowerCase();
  if (raw.includes('completed') || raw.includes('paid') || raw.includes('available')) return 'bg-emerald-100 text-emerald-800';
  if (raw.includes('cancel') || raw.includes('refund') || raw.includes('maintenance')) return 'bg-rose-100 text-rose-800';
  if (raw.includes('active') || raw.includes('booked')) return 'bg-amber-100 text-amber-800';
  return 'bg-slate-100 text-slate-700';
};

const EquipmentHub = () => {
  const { user } = useContext(AuthContext);
  const role = normalizeRole(user?.role || 'farmer');
  const isOwnerDashboard = role === 'equipment_owner' || role === 'admin';
  const userEmail = String(user?.email || '').trim().toLowerCase();
  const profileName = user?.name || user?.email || 'Farmer';
  const today = new Date().toISOString().slice(0, 10);

  const [activeSection, setActiveSection] = useState('overview');
  const [activeFeaturePage, setActiveFeaturePage] = useState('home');
  const [featureSearch, setFeatureSearch] = useState('');
  const [showMoreFeatures, setShowMoreFeatures] = useState(false);
  const [location, setLocation] = useState(user?.location || 'Pune');
  const [searchQuery, setSearchQuery] = useState('');
  const [appliedSearchQuery, setAppliedSearchQuery] = useState('');
  const [equipmentType, setEquipmentType] = useState('all');
  const [distanceFilter, setDistanceFilter] = useState(25);
  const [maxPrice, setMaxPrice] = useState(5000);
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [viewMode, setViewMode] = useState('list');
  const [items, setItems] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [serverNotifications, setServerNotifications] = useState([]);
  const [dashboardAnalytics, setDashboardAnalytics] = useState({
    most_booked_equipment: [],
    demand_heatmap: [],
    seasonal_demand: '',
    average_booking_days: 0,
    available_now: 0,
  });
  const [loading, setLoading] = useState(false);
  const [refreshingHeader, setRefreshingHeader] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [mapProvider, setMapProvider] = useState(() => localStorage.getItem('equipment-map-provider') || (process.env.REACT_APP_MAP_SERVICE || 'openstreetmap'));
  const [selectedMapItemId, setSelectedMapItemId] = useState(null);
  const [resolvedCoordinates, setResolvedCoordinates] = useState({});
  const [mapLoading, setMapLoading] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [bookingConfirm, setBookingConfirm] = useState(null);
  const [ownerContactItem, setOwnerContactItem] = useState(null);
  const [bookingPaymentMethod, setBookingPaymentMethod] = useState('UPI');
  const [userCoords, setUserCoords] = useState(null);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [quickBooking, setQuickBooking] = useState({
    equipmentType: 'Tractor',
    bookingDate: today,
    timeSlot: TIME_SLOTS[0],
    duration: 1,
    location: user?.location || 'Pune',
  });
  const [providerForm, setProviderForm] = useState({
    name: '',
    type: 'Tractor',
    rentPerDay: 3200,
    rentPerHour: 550,
    location: user?.location || 'Pune',
    availableFrom: today,
    availableTo: '2026-03-31',
    notes: '',
    image: '',
  });
  const geocodeCacheRef = useRef(new Map());
  const geocodeFailureRef = useRef(new Map());
  const geocodeInFlightRef = useRef(new Map());
  const blockedCoordinateIdsRef = useRef(new Set());
  const hasSetUserCoordsRef = useRef(false);

  const knownCoordinates = useMemo(() => ({
    pune: [18.5204, 73.8567],
    nashik: [19.9975, 73.7898],
    aurangabad: [19.8762, 75.3433],
    mumbai: [19.076, 72.8777],
    nagpur: [21.1458, 79.0882],
    delhi: [28.6139, 77.209],
    jaipur: [26.9124, 75.7873],
    ludhiana: [30.901, 75.8573],
  }), []);

  useEffect(() => {
    setLocation(user?.location || 'Pune');
    setQuickBooking((prev) => ({ ...prev, location: user?.location || prev.location || 'Pune' }));
    setProviderForm((prev) => ({ ...prev, location: user?.location || prev.location || 'Pune' }));
  }, [user?.location]);

  const geocodeLocation = useCallback(async (locationLabel) => {
    const query = String(locationLabel || '').trim();
    if (!query) return null;

    const cacheKey = query.toLowerCase();
    if (geocodeCacheRef.current.has(cacheKey)) {
      return geocodeCacheRef.current.get(cacheKey);
    }

    if (knownCoordinates[cacheKey]) {
      geocodeCacheRef.current.set(cacheKey, knownCoordinates[cacheKey]);
      return knownCoordinates[cacheKey];
    }

    const failureTs = geocodeFailureRef.current.get(cacheKey);
    if (failureTs && Date.now() - failureTs < 10 * 60 * 1000) {
      return null;
    }

    const pending = geocodeInFlightRef.current.get(cacheKey);
    if (pending) {
      return pending;
    }

    const lookupPromise = (async () => {
      try {
        const response = await getGeocodeCoordinates({ query });
        const coordinates = response?.data?.coordinates;
        if (!Array.isArray(coordinates) || coordinates.length !== 2) {
          geocodeFailureRef.current.set(cacheKey, Date.now());
          return null;
        }
        const normalized = [Number(coordinates[0]), Number(coordinates[1])];
        if (!Number.isFinite(normalized[0]) || !Number.isFinite(normalized[1])) {
          geocodeFailureRef.current.set(cacheKey, Date.now());
          return null;
        }
        geocodeFailureRef.current.delete(cacheKey);
        geocodeCacheRef.current.set(cacheKey, normalized);
        return normalized;
      } catch {
        geocodeFailureRef.current.set(cacheKey, Date.now());
        return null;
      } finally {
        geocodeInFlightRef.current.delete(cacheKey);
      }
    })();

    geocodeInFlightRef.current.set(cacheKey, lookupPromise);
    return lookupPromise;
  }, [knownCoordinates]);

  useEffect(() => {
    if (hasSetUserCoordsRef.current) return;
    hasSetUserCoordsRef.current = true;
    const tryGeocode = async () => {
      const coords = await geocodeLocation(user?.location || location);
      if (coords) setUserCoords(coords);
    };
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserCoords([pos.coords.latitude, pos.coords.longitude]),
        tryGeocode,
        { timeout: 5000 }
      );
    } else {
      tryGeocode();
    }
  }, [geocodeLocation, location, user?.location]);

  const fetchRoute = useCallback(async (fromCoords, toCoords) => {
    if (!Array.isArray(fromCoords) || !Array.isArray(toCoords)) return;
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${fromCoords[1]},${fromCoords[0]};${toCoords[1]},${toCoords[0]}?overview=full&geometries=geojson`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('OSRM unavailable');
      const data = await res.json();
      const coords = data?.routes?.[0]?.geometry?.coordinates;
      if (Array.isArray(coords)) {
        setRouteCoordinates(coords.map(([lng, lat]) => [lat, lng]));
      } else {
        setRouteCoordinates([]);
      }
    } catch {
      setRouteCoordinates([]);
    }
  }, []);

  const loadHubData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getEquipmentDashboardData({ location, equipmentType: 'all' });
      const data = response?.data || {};
      setItems(data.all_equipment || data.equipment || []);
      setBookings(data.my_bookings || []);
      setPayments(data.payments || []);
      setServerNotifications(data.notifications || []);
      setDashboardAnalytics(data.analytics || {
        most_booked_equipment: [],
        demand_heatmap: [],
        seasonal_demand: '',
        average_booking_days: 0,
        available_now: 0,
      });
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to load equipment hub data.');
    } finally {
      setLoading(false);
    }
  }, [location]);

  useEffect(() => {
    loadHubData();
    blockedCoordinateIdsRef.current = new Set();
  }, [loadHubData]);

  useEffect(() => {
    localStorage.setItem('equipment-map-provider', mapProvider);
  }, [mapProvider]);

  const applySearch = useCallback(async ({ refreshData = false } = {}) => {
    setAppliedSearchQuery(String(searchQuery || '').trim());
    if (refreshData) {
      setRefreshingHeader(true);
      try {
        await loadHubData();
      } finally {
        setRefreshingHeader(false);
      }
    }
  }, [loadHubData, searchQuery]);

  const clearSearch = useCallback(async () => {
    setSearchQuery('');
    setAppliedSearchQuery('');
    setEquipmentType('all');
    setDistanceFilter(25);
    setMaxPrice(5000);
    setAvailabilityFilter('all');
    setRefreshingHeader(true);
    try {
      await loadHubData();
    } finally {
      setRefreshingHeader(false);
    }
  }, [loadHubData]);

  const restoreProfileLocation = useCallback(async () => {
    const nextLocation = String(user?.location || '').trim() || 'Pune';
    setLocation(nextLocation);
    setQuickBooking((prev) => ({ ...prev, location: nextLocation }));
    setProviderForm((prev) => ({ ...prev, location: nextLocation }));
    setRefreshingHeader(true);
    try {
      await loadHubData();
      setNotice(`Location reset to ${nextLocation}.`);
    } finally {
      setRefreshingHeader(false);
    }
  }, [loadHubData, user?.location]);

  const filteredEquipment = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch = !appliedSearchQuery || `${item.name} ${item.owner} ${item.location} ${item.type}`.toLowerCase().includes(appliedSearchQuery.toLowerCase());
      const matchesType = equipmentType === 'all' || String(item.type || '').toLowerCase() === equipmentType.toLowerCase();
      const matchesDistance = Number(item.distance_km || 0) <= Number(distanceFilter);
      const matchesPrice = Number(item.rent_per_day || 0) <= Number(maxPrice);
      const status = String(item.availability_status || '').toLowerCase();
      const matchesAvailability = availabilityFilter === 'all'
        || (availabilityFilter === 'available' && status === 'available')
        || (availabilityFilter === 'busy' && status !== 'available');
      return matchesSearch && matchesType && matchesDistance && matchesPrice && matchesAvailability;
    });
  }, [appliedSearchQuery, availabilityFilter, distanceFilter, equipmentType, items, maxPrice]);

  const myListings = useMemo(() => {
    if (!isOwnerDashboard) return [];
    if (role === 'admin') return items;
    return items.filter((item) => String(item.owner_email || '').trim().toLowerCase() === userEmail);
  }, [isOwnerDashboard, items, role, userEmail]);

  const myBookings = useMemo(() => {
    if (isOwnerDashboard) {
      return bookings;
    }
    return bookings;
  }, [bookings, isOwnerDashboard]);

  const activeBookings = useMemo(
    () => myBookings.filter((booking) => ['booked', 'active'].includes(String(booking.status || '').toLowerCase())),
    [myBookings]
  );

  const upcomingBooking = useMemo(() => {
    return [...myBookings]
      .filter((booking) => !['cancelled', 'completed'].includes(String(booking.status || '').toLowerCase()))
      .sort((left, right) => String(left.booking_date || '').localeCompare(String(right.booking_date || '')))[0] || null;
  }, [myBookings]);

  const totalSpend = useMemo(
    () => myBookings.reduce((sum, booking) => sum + Number(booking.total_price || Number(booking.rent_per_day || 0) * Number(booking.days || 1)), 0),
    [myBookings]
  );

  const averageRating = useMemo(() => {
    if (myListings.length === 0) return 0;
    const total = myListings.reduce((sum, item) => sum + Number(item.rating || 0), 0);
    return (total / myListings.length).toFixed(1);
  }, [myListings]);

  const demandByType = useMemo(() => {
    if (Array.isArray(dashboardAnalytics.most_booked_equipment) && dashboardAnalytics.most_booked_equipment.length > 0) {
      return dashboardAnalytics.most_booked_equipment.slice(0, 4);
    }
    const counts = {};
    bookings.forEach((booking) => {
      const matched = items.find((item) => Number(item.id) === Number(booking.equipment_id));
      const type = matched?.type || 'Other';
      counts[type] = (counts[type] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 4);
  }, [bookings, dashboardAnalytics.most_booked_equipment, items]);

  const demandByLocation = useMemo(() => {
    if (Array.isArray(dashboardAnalytics.demand_heatmap) && dashboardAnalytics.demand_heatmap.length > 0) {
      return dashboardAnalytics.demand_heatmap.slice(0, 4);
    }
    const counts = {};
    bookings.forEach((booking) => {
      const key = booking.location || booking.farmer_location || 'Nearby';
      counts[key] = (counts[key] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 4);
  }, [bookings, dashboardAnalytics.demand_heatmap]);

  const paymentSummary = useMemo(() => {
    const paid = payments.filter((payment) => String(payment.status || '').toLowerCase() === 'paid');
    const pending = payments.filter((payment) => String(payment.status || '').toLowerCase() === 'pending');
    const refunded = payments.filter((payment) => String(payment.status || '').toLowerCase() === 'refunded');
    return {
      paid: paid.reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
      pending: pending.reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
      refunded: refunded.reduce((sum, payment) => sum + Number(payment.amount || 0), 0),
    };
  }, [payments]);

  const alerts = useMemo(() => {
    if (serverNotifications.length > 0) {
      return serverNotifications;
    }
    const nextAlerts = [];
    const closeMachine = filteredEquipment.find((item) => Number(item.distance_km || 0) <= 5 && String(item.availability_status || '').toLowerCase() === 'available');
    if (closeMachine) {
      nextAlerts.push({ title: 'Equipment available near you', detail: `${closeMachine.name} is only ${closeMachine.distance_km} km away in ${closeMachine.location}.` });
    }
    if (upcomingBooking) {
      nextAlerts.push({ title: 'Booking reminder', detail: `${upcomingBooking.equipment_name} is scheduled on ${formatDate(upcomingBooking.booking_date)}.` });
    }
    const lowPrice = filteredEquipment.find((item) => Number(item.rent_per_day || 0) <= 1500);
    if (lowPrice) {
      nextAlerts.push({ title: 'Price drop alert', detail: `${lowPrice.name} is available from ${formatCurrency(lowPrice.rent_per_day)} per day.` });
    }
    nextAlerts.push({ title: 'Weather alert', detail: 'Light rain expected this evening. Prefer morning bookings for field work.' });
    return nextAlerts.slice(0, 4);
  }, [filteredEquipment, upcomingBooking, serverNotifications]);

  useEffect(() => {
    setSelectedMapItemId((prev) => (
      prev && filteredEquipment.some((item) => Number(item.id) === Number(prev))
        ? prev
        : filteredEquipment[0]?.id || null
    ));
  }, [filteredEquipment]);

  const nearestMachine = useMemo(() => {
    const available = filteredEquipment.filter(
      (item) => String(item.availability_status || '').toLowerCase() === 'available'
    );
    if (available.length === 0) return null;
    const scored = available.map((item) => ({
      item,
      score: Number(item.distance_km || 5) * 40 + Number(item.rent_per_day || 3000) / 100,
    }));
    scored.sort((a, b) => a.score - b.score);
    return scored[0]?.item || null;
  }, [filteredEquipment]);

  useEffect(() => {
    let cancelled = false;

    const resolveCoordinates = async () => {
      const unresolved = filteredEquipment.filter(
        (item) => !resolvedCoordinates[item.id] && !blockedCoordinateIdsRef.current.has(item.id)
      );
      if (unresolved.length === 0) {
        return;
      }

      setMapLoading(true);
      const nextEntries = await Promise.all(
        unresolved.slice(0, 10).map(async (item) => {
          const lat = Number(item.latitude);
          const lng = Number(item.longitude);
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            return [item.id, [lat, lng]];
          }
          const coords = await geocodeLocation(item.location);
          return [item.id, coords];
        })
      );

      if (!cancelled) {
        setResolvedCoordinates((prev) => {
          const merged = { ...prev };
          nextEntries.forEach(([id, coords]) => {
            if (coords) {
              merged[id] = coords;
            } else {
              blockedCoordinateIdsRef.current.add(id);
            }
          });
          return merged;
        });
        setMapLoading(false);
      }
    };

    resolveCoordinates();
    return () => {
      cancelled = true;
    };
  }, [filteredEquipment, geocodeLocation, resolvedCoordinates]);

  const selectedMapItem = useMemo(
    () => filteredEquipment.find((item) => Number(item.id) === Number(selectedMapItemId)) || filteredEquipment[0] || null,
    [filteredEquipment, selectedMapItemId]
  );

  useEffect(() => {
    if (!userCoords || !selectedMapItem) {
      setRouteCoordinates([]);
      return;
    }
    const toCoords = resolvedCoordinates[selectedMapItem.id];
    if (!toCoords) {
      setRouteCoordinates([]);
      return;
    }
    fetchRoute(userCoords, toCoords);
  }, [fetchRoute, resolvedCoordinates, selectedMapItem, userCoords]);

  const equipmentMarkers = useMemo(() => {
    return filteredEquipment
      .map((item) => {
        const position = resolvedCoordinates[item.id];
        if (!position) {
          return null;
        }

        return {
          position,
          popup: `${item.name} | ${item.location} | ${formatCurrency(item.rent_per_day)}/day | ${item.availability_status}`,
        };
      })
      .filter(Boolean);
  }, [filteredEquipment, resolvedCoordinates]);

  const mapCenter = useMemo(() => {
    if (selectedMapItem && resolvedCoordinates[selectedMapItem.id]) {
      return resolvedCoordinates[selectedMapItem.id];
    }
    if (equipmentMarkers[0]?.position) {
      return equipmentMarkers[0].position;
    }
    return knownCoordinates[String(location || '').trim().toLowerCase()] || [20.5937, 78.9629];
  }, [equipmentMarkers, knownCoordinates, location, resolvedCoordinates, selectedMapItem]);

  const googleMapsLocationUrl = useMemo(() => {
    if (!selectedMapItem) {
      return '';
    }
    const coords = resolvedCoordinates[selectedMapItem.id];
    const query = coords ? `${coords[0]},${coords[1]}` : `${selectedMapItem.name} ${selectedMapItem.location}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }, [resolvedCoordinates, selectedMapItem]);

  const selectedMapCoordinates = useMemo(() => {
    if (!selectedMapItem) return null;
    return resolvedCoordinates[selectedMapItem.id] || null;
  }, [resolvedCoordinates, selectedMapItem]);

  const overviewCards = isOwnerDashboard
    ? [
        { label: 'Live Listings', value: myListings.length, note: 'Machines ready for rent in your zone' },
        { label: 'Incoming Bookings', value: activeBookings.length, note: 'Current farmer demand on your machines' },
        { label: 'Expected Earnings', value: formatCurrency(totalSpend), note: 'Active + completed booking value' },
        { label: 'Average Rating', value: averageRating, note: 'Trust score from local usage' },
      ]
    : [
        { label: 'Available Nearby', value: filteredEquipment.filter((item) => String(item.availability_status || '').toLowerCase() === 'available').length, note: 'Machines available around your location' },
        { label: 'Active Bookings', value: activeBookings.length, note: 'Current machines booked by you' },
        { label: 'Upcoming Booking', value: upcomingBooking ? upcomingBooking.equipment_name : 'None', note: upcomingBooking ? formatDate(upcomingBooking.booking_date) : 'No upcoming slot booked' },
        { label: 'Total Spending', value: formatCurrency(totalSpend), note: 'Rental spending across your bookings' },
      ];

  const featureCards = useMemo(() => {
    const query = String(featureSearch || '').trim().toLowerCase();
    const allFeatures = HUB_SECTIONS.map((section) => ({
      ...section,
      title: FEATURE_PAGE_META[section.id]?.title || section.label,
      description: FEATURE_PAGE_META[section.id]?.description || '',
    }));
    if (!query) return allFeatures;
    return allFeatures.filter((feature) => (
      `${feature.label} ${feature.title} ${feature.description}`.toLowerCase().includes(query)
    ));
  }, [featureSearch]);

  const primaryFeatureCards = useMemo(
    () => featureCards.filter((feature) => ['nearby', 'bookings', 'providers', 'payments'].includes(feature.id)),
    [featureCards]
  );

  const moreFeatureCards = useMemo(
    () => featureCards.filter((feature) => !['nearby', 'bookings', 'providers', 'payments'].includes(feature.id)),
    [featureCards]
  );

  const scrollToSection = (sectionId) => {
    setActiveFeaturePage(sectionId);
    setActiveSection(sectionId);
    const element = document.getElementById(`equipment-section-${sectionId}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBook = async (item, overrides = {}) => {
    try {
      setSaving(true);
      setError('');
      setNotice('');
      const accountLocation = String(user?.location || location || quickBooking.location || '').trim() || 'Nearby';
      await bookLocalEquipment({
        equipmentId: item.id,
        requesterName: profileName,
        days: Number(overrides.duration || 1),
        bookingDate: overrides.bookingDate || today,
        timeSlot: overrides.timeSlot || TIME_SLOTS[0],
        location: overrides.location || accountLocation,
        paymentMethod: overrides.paymentMethod || bookingPaymentMethod || 'UPI',
      });
      setNotice(`${item.name} booked using account details (${profileName}, ${accountLocation}).`);
      await loadHubData();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to book equipment.');
    } finally {
      setSaving(false);
    }
  };

  const openBookingConfirmation = (item, overrides = {}) => {
    const accountLocation = String(user?.location || location || '').trim() || 'Nearby';
    setBookingConfirm({
      item,
      duration: Number(overrides.duration || quickBooking.duration || 1),
      bookingDate: overrides.bookingDate || quickBooking.bookingDate || today,
      timeSlot: overrides.timeSlot || quickBooking.timeSlot || TIME_SLOTS[0],
      location: overrides.location || quickBooking.location || accountLocation,
      paymentMethod: overrides.paymentMethod || bookingPaymentMethod || 'UPI',
    });
  };

  const handleConfirmBooking = async (event) => {
    event.preventDefault();
    if (!bookingConfirm?.item) return;
    await handleBook(bookingConfirm.item, bookingConfirm);
    setBookingConfirm(null);
  };

  const handleQuickBooking = async () => {
    const selectedItem = filteredEquipment.find((item) => {
      const status = String(item.availability_status || '').toLowerCase();
      return String(item.type || '').toLowerCase() === String(quickBooking.equipmentType || '').toLowerCase() && status !== 'maintenance';
    });

    if (!selectedItem) {
      setError(`No ${quickBooking.equipmentType} available for the selected filters.`);
      return;
    }

    openBookingConfirmation(selectedItem, { ...quickBooking, paymentMethod: bookingPaymentMethod });
  };

  const handleShowOnMap = async (item) => {
    setError('');
    setSelectedMapItemId(item.id);
    setViewMode('map');
    scrollToSection('nearby');

    if (resolvedCoordinates[item.id]) {
      const [lat, lng] = resolvedCoordinates[item.id];
      setNotice(`${item.name} live location: ${lat.toFixed(5)}, ${lng.toFixed(5)}.`);
      return;
    }

    setMapLoading(true);
    const coords = await geocodeLocation(item.location);
    if (coords) {
      setResolvedCoordinates((prev) => ({ ...prev, [item.id]: coords }));
      blockedCoordinateIdsRef.current.delete(item.id);
      setNotice(`${item.name} live location: ${coords[0].toFixed(5)}, ${coords[1].toFixed(5)}.`);
    } else {
      blockedCoordinateIdsRef.current.add(item.id);
      setNotice(`${item.name} map pin selected. Exact live coordinates not available right now.`);
    }
    setMapLoading(false);
  };

  const handleProviderImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setProviderForm((prev) => ({ ...prev, image: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleAddEquipment = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError('');
      setNotice('');
      await addLocalEquipment({
        name: providerForm.name,
        type: providerForm.type,
        location: providerForm.location || location,
        rent_per_day: Number(providerForm.rentPerDay || 0),
        rent_per_hour: Number(providerForm.rentPerHour || 0),
        image: providerForm.image,
        availability_status: 'Available',
        notes: providerForm.notes,
        available_from: providerForm.availableFrom,
        available_to: providerForm.availableTo,
      });
      setNotice('Equipment added to your rental listings.');
      setProviderForm({
        name: '',
        type: 'Tractor',
        rentPerDay: 3200,
        rentPerHour: 550,
        location: user?.location || location,
        availableFrom: today,
        availableTo: '2026-03-31',
        notes: '',
        image: '',
      });
      await loadHubData();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to add equipment listing.');
    } finally {
      setSaving(false);
    }
  };

  const handleListingStatus = async (item, nextStatus) => {
    try {
      setSaving(true);
      setError('');
      await updateLocalEquipment(item.id, { availability_status: nextStatus });
      setNotice(`${item.name} marked as ${nextStatus}.`);
      await loadHubData();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to update equipment availability.');
    } finally {
      setSaving(false);
    }
  };

  const handleBookingUpdate = async (bookingId, payload, successMessage) => {
    try {
      setSaving(true);
      setError('');
      await updateEquipmentBookingStatus(bookingId, payload);
      setNotice(successMessage);
      await loadHubData();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to update booking.');
    } finally {
      setSaving(false);
    }
  };

  const handleEditListing = (item) => {
    setEditingItem(item);
    setEditForm({
      name: item.name || '',
      type: item.type || 'Tractor',
      location: item.location || location,
      rentPerDay: item.rent_per_day || 3200,
      rentPerHour: item.rent_per_hour || 550,
      availableFrom: item.available_from || today,
      availableTo: item.available_to || '2026-03-31',
      notes: item.notes || '',
      availability_status: item.availability_status || 'Available',
    });
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    if (!editingItem) return;
    try {
      setSaving(true);
      setError('');
      await updateLocalEquipment(editingItem.id, {
        name: editForm.name,
        type: editForm.type,
        location: editForm.location,
        rent_per_day: Number(editForm.rentPerDay),
        rent_per_hour: Number(editForm.rentPerHour),
        available_from: editForm.availableFrom,
        available_to: editForm.availableTo,
        notes: editForm.notes,
        availability_status: editForm.availability_status,
      });
      setNotice(`${editForm.name} listing updated.`);
      setEditingItem(null);
      await loadHubData();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to update listing.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteListing = async (item) => {
    if (!window.confirm(`"${item.name}" listing delete karna chahte ho? Yeh permanent hai.`)) return;
    try {
      setSaving(true);
      setError('');
      await deleteLocalEquipment(item.id);
      setNotice(`${item.name} listing deleted.`);
      setEditingItem(null);
      await loadHubData();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to delete listing.');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkPaid = async (payment) => {
    try {
      setSaving(true);
      setError('');
      await updateEquipmentPayment(payment.id, { status: 'Paid' });
      setNotice(`Payment ${payment.id} paid mark kiya gaya.`);
      await loadHubData();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to update payment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(16,185,129,0.18),_transparent_32%),linear-gradient(180deg,_#f8fafc_0%,_#eff6ff_42%,_#f8fafc_100%)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6">
        {activeFeaturePage === 'home' ? (
          <section className="rounded-[28px] border border-white/70 bg-white/90 p-4 shadow-[0_16px_36px_rgba(15,23,42,0.08)] sm:p-5">
            <div className="space-y-4">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-emerald-700">Yantra Booking Kendra</p>
                <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">Simple Feature Home</h1>
                <p className="mt-1 max-w-2xl text-sm text-slate-600 sm:text-base">Sab features alag page style me. Jo kaam karna ho, us feature par tap karo.</p>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr,240px,auto,auto]">
                <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <span className="text-slate-400">Search</span>
                  <input
                    value={featureSearch}
                    onChange={(event) => setFeatureSearch(event.target.value)}
                    placeholder="Feature search karo"
                    className="w-full min-w-0 bg-transparent text-sm text-slate-700 outline-none"
                  />
                </label>
                <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                  <span>Location</span>
                  <input
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        applySearch({ refreshData: true });
                      }
                    }}
                    placeholder="Gaon / Jila"
                    className="w-full min-w-0 bg-transparent outline-none"
                  />
                </label>
                <button type="button" onClick={() => applySearch({ refreshData: true })} className="rounded-2xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">
                  {refreshingHeader ? 'Load...' : 'Refresh'}
                </button>
                <button type="button" onClick={restoreProfileLocation} className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">
                  Profile Location
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {primaryFeatureCards.map((feature) => (
                  <button
                    key={feature.id}
                    type="button"
                    onClick={() => scrollToSection(feature.id)}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50"
                  >
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{feature.label}</p>
                    <p className="mt-2 text-lg font-black text-slate-900">{feature.title}</p>
                    <p className="mt-1 text-sm text-slate-600">{feature.description}</p>
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setShowMoreFeatures((prev) => !prev)}
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  {showMoreFeatures ? 'Less Features' : 'More Features'}
                </button>
                {showMoreFeatures && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {moreFeatureCards.map((feature) => (
                      <button
                        key={feature.id}
                        type="button"
                        onClick={() => scrollToSection(feature.id)}
                        className="rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-cyan-300 hover:bg-cyan-50"
                      >
                        <p className="text-sm font-black text-slate-900">{feature.title}</p>
                        <p className="mt-1 text-sm text-slate-600">{feature.description}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        ) : (
          <section className="sticky top-3 z-20 rounded-[24px] border border-white/70 bg-white/90 p-4 shadow-[0_12px_28px_rgba(15,23,42,0.08)]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Feature Page</p>
                <h2 className="text-xl font-black text-slate-900">{FEATURE_PAGE_META[activeFeaturePage]?.title || 'Yantra Feature'}</h2>
                <p className="text-sm text-slate-600">{FEATURE_PAGE_META[activeFeaturePage]?.description || ''}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveFeaturePage('home');
                    setActiveSection('overview');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  Back to Home
                </button>
                <button type="button" onClick={() => scrollToSection('support')} className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                  Help
                </button>
              </div>
            </div>
          </section>
        )}

        {(error || notice || loading) && (
          <section className="space-y-2">
            {loading && <p className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">Yantra data load ho raha hai...</p>}
            {notice && <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
            {error && <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
          </section>
        )}

        {activeFeaturePage === 'overview' && (
        <section id="equipment-section-overview" className="space-y-4">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {overviewCards.map((card) => (
              <article key={card.label} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">{card.label}</p>
                <p className="mt-3 text-2xl font-black text-slate-900">{card.value}</p>
                <p className="mt-2 text-sm text-slate-500">{card.note}</p>
              </article>
            ))}
          </div>
        </section>
        )}

        {activeFeaturePage === 'nearby' && (
        <section id="equipment-section-nearby" className="grid items-start gap-6 xl:grid-cols-[1.3fr,0.7fr]">
          <div className="space-y-4">
            <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Step 2: Yantra Chuno</p>
                  <h3 className="text-2xl font-black text-slate-900">Simple list ya map me machine dekho</h3>
                  <p className="mt-1 text-sm text-slate-500">Filter set karo, machine open karo, phir book now dabao.</p>
                </div>
                <div className="flex gap-2">
                  {['list', 'map'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setViewMode(mode)}
                      className={`rounded-full px-4 py-2 text-sm font-semibold ${viewMode === mode ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}
                    >
                      {mode === 'list' ? 'List View' : 'Map View'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-4">
                <select value={equipmentType} onChange={(event) => setEquipmentType(event.target.value)} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none">
                  {EQUIPMENT_OPTIONS.map((option) => (
                    <option key={option} value={option}>{option === 'all' ? 'Sab Yantra' : option}</option>
                  ))}
                </select>
                <label className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700">
                  Doori: {distanceFilter} km
                  <input type="range" min="1" max="50" value={distanceFilter} onChange={(event) => setDistanceFilter(event.target.value)} className="mt-2 w-full" />
                </label>
                <label className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700">
                  Max kiraya: {formatCurrency(maxPrice)}
                  <input type="range" min="500" max="6000" step="100" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} className="mt-2 w-full" />
                </label>
                <select value={availabilityFilter} onChange={(event) => setAvailabilityFilter(event.target.value)} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none">
                  <option value="all">Sab Availability</option>
                  <option value="available">Available</option>
                  <option value="busy">Booked / Maintenance</option>
                </select>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => applySearch()} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">Apply Search</button>
                <button type="button" onClick={clearSearch} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">Reset Filters</button>
              </div>

              {viewMode === 'map' ? (
                <div className="mt-5 grid gap-4 lg:grid-cols-[1fr,260px]">
                  <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white">
                    <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Live map</p>
                        <p className="text-sm font-semibold text-slate-800">Pins par tap karke nearest machine details dekho</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <details className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                          <summary className="cursor-pointer font-semibold">Map settings</summary>
                          <select value={mapProvider} onChange={(event) => setMapProvider(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-2 py-2 text-sm text-slate-700 outline-none">
                            <option value="openstreetmap">OpenStreetMap</option>
                            <option value="mapbox">Mapbox Style</option>
                            <option value="here">HERE Style</option>
                          </select>
                        </details>
                        {googleMapsLocationUrl && (
                          <a href={googleMapsLocationUrl} target="_blank" rel="noreferrer" className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white">
                            Open in Google Maps
                          </a>
                        )}
                      </div>
                    </div>
                    <div className="h-[360px]">
                      <MapComponent
                        center={mapCenter}
                        zoom={8}
                        markers={equipmentMarkers}
                        pathCoordinates={routeCoordinates}
                        mapService={mapProvider}
                        height="360px"
                      />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-4">
                      <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Selected pin</p>
                      {selectedMapItem ? (
                        <>
                          <p className="mt-2 text-lg font-black text-slate-900">{selectedMapItem.name}</p>
                          <p className="mt-1 text-sm text-slate-600">{selectedMapItem.location} • {selectedMapItem.distance_km} km</p>
                          <p className="mt-1 text-sm text-slate-600">{formatCurrency(selectedMapItem.rent_per_day)}/day • ⭐ {selectedMapItem.rating}</p>
                          {selectedMapCoordinates ? (
                            <p className="mt-1 text-xs font-semibold text-teal-700">Live: {selectedMapCoordinates[0].toFixed(5)}, {selectedMapCoordinates[1].toFixed(5)}</p>
                          ) : (
                            <p className="mt-1 text-xs text-slate-500">Live coordinates resolving...</p>
                          )}
                          <p className="mt-3 text-sm text-slate-500">{selectedMapItem.notes}</p>
                        </>
                      ) : (
                        <p className="mt-2 text-sm text-slate-500">Select a machine marker to inspect its location details.</p>
                      )}
                    </div>

                    <div className="rounded-[24px] border border-slate-200 bg-white p-4">
                      <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Location pins</p>
                      <div className="mt-3 space-y-2">
                        {filteredEquipment.slice(0, 6).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedMapItemId(item.id)}
                            className={`flex w-full items-start justify-between rounded-2xl border px-3 py-3 text-left ${Number(selectedMapItem?.id) === Number(item.id) ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200 bg-slate-50'}`}
                          >
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                              <p className="text-xs text-slate-500">{item.location}</p>
                            </div>
                            <span className="text-xs font-semibold text-slate-600">{item.distance_km} km</span>
                          </button>
                        ))}
                        {mapLoading && <p className="text-xs text-slate-500">Resolving map pins...</p>}
                        {routeCoordinates.length >= 2 && (
                          <p className="text-xs font-semibold text-teal-700">Route ready: {(routeCoordinates.length / 5).toFixed(0)} km path shown</p>
                        )}
                      </div>
                    </div>

                    {nearestMachine && (
                      <div className="rounded-[24px] border border-emerald-200 bg-emerald-50 p-4">
                        <p className="text-xs uppercase tracking-[0.22em] text-emerald-700">AI Nearest Pick</p>
                        <p className="mt-2 font-black text-emerald-900">{nearestMachine.name}</p>
                        <p className="mt-1 text-sm text-emerald-700">{nearestMachine.distance_km} km • {formatCurrency(nearestMachine.rent_per_day)}/day</p>
                        <p className="mt-1 text-xs text-emerald-600">⭐ {nearestMachine.rating} • {nearestMachine.type}</p>
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedMapItemId(nearestMachine.id)}
                            className="rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white"
                          >
                            Show Route
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => openBookingConfirmation(nearestMachine)}
                            className="rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 disabled:opacity-50"
                          >
                            Book Now
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {filteredEquipment.map((item) => (
                    <article key={item.id} className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
                      <div className="h-44 bg-slate-200">
                        <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                      </div>
                      <div className="space-y-3 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h4 className="text-xl font-black text-slate-900">{item.name}</h4>
                            <p className="text-sm text-slate-500">{item.type} • {item.location}</p>
                          </div>
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusTone(item.availability_status)}`}>{item.availability_status}</span>
                        </div>
                        <p className="text-sm text-slate-600">Owner: {item.owner}</p>
                        <div className="grid grid-cols-2 gap-3 text-sm text-slate-600">
                          <div>{item.distance_km} km away</div>
                          <div>Rating: {item.rating}</div>
                          <div>₹{item.rent_per_hour}/hour</div>
                          <div>{formatCurrency(item.rent_per_day)}/day</div>
                        </div>
                        <p className="text-sm text-slate-500">{item.notes}</p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleShowOnMap(item)}
                            className="rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-2 text-sm font-semibold text-cyan-700"
                          >
                            Show on Map
                          </button>
                          <button
                            type="button"
                            disabled={saving || String(item.availability_status || '').toLowerCase() === 'maintenance'}
                            onClick={() => openBookingConfirmation(item)}
                            className="rounded-2xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                          >
                            Book Now
                          </button>
                          <button
                            type="button"
                            onClick={() => setOwnerContactItem(item)}
                            className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
                          >
                            Contact Owner
                          </button>
                          {isOwnerDashboard && myListings.some((listing) => listing.id === item.id) && (
                            <button
                              type="button"
                              onClick={() => handleListingStatus(item, item.availability_status === 'Available' ? 'Booked Soon' : 'Available')}
                              className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700"
                            >
                              Toggle Availability
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                  {filteredEquipment.length === 0 && (
                    <div className="rounded-[28px] border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-500">
                      Koi machine filter se match nahi hui. Distance ya max kiraya badha kar dekho.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <aside className="space-y-4">
            <article className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm" id="equipment-section-quick-booking">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Quick Booking Panel</p>
              <h3 className="mt-2 text-2xl font-black text-slate-900">2-3 tap mein jaldi booking</h3>
              <div className="mt-4 grid gap-3">
                <select value={quickBooking.equipmentType} onChange={(event) => setQuickBooking((prev) => ({ ...prev, equipmentType: event.target.value }))} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none">
                  {EQUIPMENT_OPTIONS.filter((option) => option !== 'all').map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
                <input type="date" value={quickBooking.bookingDate} onChange={(event) => setQuickBooking((prev) => ({ ...prev, bookingDate: event.target.value }))} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none" />
                <select value={quickBooking.timeSlot} onChange={(event) => setQuickBooking((prev) => ({ ...prev, timeSlot: event.target.value }))} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none">
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>{slot}</option>
                  ))}
                </select>
                <input type="number" min="1" value={quickBooking.duration} onChange={(event) => setQuickBooking((prev) => ({ ...prev, duration: event.target.value }))} placeholder="Kitne din" className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none" />
                <input value={quickBooking.location} onChange={(event) => setQuickBooking((prev) => ({ ...prev, location: event.target.value }))} placeholder="Gaon / Jila" className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none" />
                <select value={bookingPaymentMethod} onChange={(event) => setBookingPaymentMethod(event.target.value)} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none">
                  {['UPI', 'Bank Transfer', 'Cash', 'Wallet'].map((method) => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
                <button type="button" onClick={handleQuickBooking} disabled={saving} className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">Availability Check Karo</button>
              </div>
            </article>

            <article className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Alerts & Notifications</p>
              <div className="mt-4 space-y-3">
                {alerts.map((alert) => (
                  <div key={alert.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm font-bold text-slate-900">{alert.title}</p>
                    <p className="mt-1 text-sm text-slate-600">{alert.detail}</p>
                  </div>
                ))}
              </div>
            </article>
          </aside>
        </section>
        )}

        {activeFeaturePage === 'bookings' && (
        <section id="equipment-section-bookings" className="space-y-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">My Bookings</p>
              <h3 className="text-2xl font-black text-slate-900">Track schedule, duration, price, and actions</h3>
            </div>
            <div className="text-sm text-slate-500">{myBookings.length} records</div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  {['Equipment', isOwnerDashboard ? 'Farmer' : 'Owner', 'Booking Date', 'Duration', 'Price', 'Status', 'Actions'].map((header) => (
                    <th key={header} className="px-3 py-3 text-xs font-semibold uppercase tracking-[0.18em]">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {myBookings.map((booking) => (
                  <tr key={booking.id} className="border-b border-slate-100 align-top">
                    <td className="px-3 py-4 font-semibold text-slate-900">{booking.equipment_name}</td>
                    <td className="px-3 py-4 text-slate-600">{isOwnerDashboard ? booking.requester_name || booking.requester_email || 'Farmer' : booking.owner}</td>
                    <td className="px-3 py-4 text-slate-600">{formatDate(booking.booking_date)}</td>
                    <td className="px-3 py-4 text-slate-600">{booking.days} day(s)</td>
                    <td className="px-3 py-4 font-semibold text-slate-900">{formatCurrency(booking.total_price || Number(booking.rent_per_day || 0) * Number(booking.days || 1))}</td>
                    <td className="px-3 py-4"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusTone(booking.status)}`}>{booking.status}</span></td>
                    <td className="px-3 py-4">
                      <div className="flex flex-wrap gap-2">
                        {!isOwnerDashboard && String(booking.status || '').toLowerCase() !== 'cancelled' && (
                          <button type="button" onClick={() => handleBookingUpdate(booking.id, { status: 'Cancelled' }, 'Booking cancelled.')} className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">Cancel</button>
                        )}
                        {!isOwnerDashboard && String(booking.status || '').toLowerCase() !== 'completed' && (
                          <button type="button" onClick={() => handleBookingUpdate(booking.id, { days: Number(booking.days || 1) + 1 }, 'Booking duration extended by 1 day.')} className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">Extend Time</button>
                        )}
                        {isOwnerDashboard && String(booking.status || '').toLowerCase() === 'booked' && (
                          <button type="button" onClick={() => handleBookingUpdate(booking.id, { status: 'Active' }, 'Booking marked active.')} className="rounded-xl bg-cyan-50 px-3 py-2 text-xs font-semibold text-cyan-700">Start Job</button>
                        )}
                        {isOwnerDashboard && !['completed', 'cancelled'].includes(String(booking.status || '').toLowerCase()) && (
                          <button type="button" onClick={() => handleBookingUpdate(booking.id, { status: 'Completed' }, 'Booking marked completed.')} className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">Complete</button>
                        )}
                        <a href={isOwnerDashboard ? `mailto:${booking.requester_email || ''}` : `tel:${booking.owner_phone || ''}`} className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">Contact {isOwnerDashboard ? 'Farmer' : 'Owner'}</a>
                      </div>
                    </td>
                  </tr>
                ))}
                {myBookings.length === 0 && (
                  <tr>
                    <td colSpan="7" className="px-3 py-8 text-center text-slate-500">No bookings yet. Use the quick booking panel or wait for incoming farmer requests.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
        )}

        {activeFeaturePage === 'providers' && (
        <section id="equipment-section-providers" className="grid items-start gap-6 xl:grid-cols-[0.95fr,1.05fr]">
          <article className="space-y-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Equipment Provider Section</p>
              <h3 className="text-2xl font-black text-slate-900">Add equipment, upload photos, set price and availability</h3>
            </div>

            {isOwnerDashboard ? (
              <form className="grid gap-3" onSubmit={handleAddEquipment}>
                <input value={providerForm.name} onChange={(event) => setProviderForm((prev) => ({ ...prev, name: event.target.value }))} placeholder="Equipment name" className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none" required />
                <div className="grid gap-3 sm:grid-cols-2">
                  <select value={providerForm.type} onChange={(event) => setProviderForm((prev) => ({ ...prev, type: event.target.value }))} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none">
                    {EQUIPMENT_OPTIONS.filter((option) => option !== 'all').map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                  <input value={providerForm.location} onChange={(event) => setProviderForm((prev) => ({ ...prev, location: event.target.value }))} placeholder="Listing location" className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none" required />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input type="number" min="1" value={providerForm.rentPerDay} onChange={(event) => setProviderForm((prev) => ({ ...prev, rentPerDay: event.target.value }))} placeholder="Price per day" className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none" required />
                  <input type="number" min="1" value={providerForm.rentPerHour} onChange={(event) => setProviderForm((prev) => ({ ...prev, rentPerHour: event.target.value }))} placeholder="Price per hour" className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none" required />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input type="date" value={providerForm.availableFrom} onChange={(event) => setProviderForm((prev) => ({ ...prev, availableFrom: event.target.value }))} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none" />
                  <input type="date" value={providerForm.availableTo} onChange={(event) => setProviderForm((prev) => ({ ...prev, availableTo: event.target.value }))} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none" />
                </div>
                <textarea value={providerForm.notes} onChange={(event) => setProviderForm((prev) => ({ ...prev, notes: event.target.value }))} placeholder="Usage notes, operator details, safety notes" rows="4" className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none" />
                <label className="cursor-pointer rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-sm text-slate-600">
                  Upload equipment photo
                  <input type="file" accept="image/*" onChange={handleProviderImage} className="hidden" />
                </label>
                {providerForm.image && <img src={providerForm.image} alt="Equipment preview" className="h-40 w-full rounded-2xl object-cover" />}
                <button type="submit" disabled={saving} className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">Add Equipment</button>
              </form>
            ) : (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                Publish-your-machine tools are available for <strong>Equipment Owner</strong> and <strong>Admin</strong> accounts. Farmers can still browse, book, and manage rentals from this hub.
              </div>
            )}
          </article>

          <article className="space-y-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Live Listings</p>
                <h3 className="text-2xl font-black text-slate-900">Your machine inventory</h3>
              </div>
              <div className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">{myListings.length} machines</div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {(isOwnerDashboard ? myListings : filteredEquipment.slice(0, 4)).map((item) => (
                <article key={item.id} className="overflow-hidden rounded-[24px] border border-slate-200 bg-slate-50">
                  <img src={item.image} alt={item.name} className="h-36 w-full object-cover" />
                  <div className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="font-black text-slate-900">{item.name}</h4>
                        <p className="text-sm text-slate-500">{item.location} • {item.type}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusTone(item.availability_status)}`}>{item.availability_status}</span>
                    </div>
                    <p className="text-sm text-slate-500">{formatCurrency(item.rent_per_day)}/day • ₹{item.rent_per_hour}/hour</p>
                    <p className="text-sm text-slate-500">Availability: {formatDate(item.available_from)} to {formatDate(item.available_to)}</p>
                    {isOwnerDashboard && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button type="button" onClick={() => handleListingStatus(item, 'Available')} className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">Set Available</button>
                        <button type="button" onClick={() => handleListingStatus(item, 'Booked Soon')} className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">Set Busy</button>
                        <button type="button" onClick={() => handleListingStatus(item, 'Maintenance')} className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">Maintenance</button>
                        <button type="button" onClick={() => handleEditListing(item)} className="rounded-xl bg-cyan-50 px-3 py-2 text-xs font-semibold text-cyan-700 border border-cyan-200">✏️ Edit</button>
                        <button type="button" onClick={() => handleDeleteListing(item)} disabled={saving} className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 border border-rose-200 disabled:opacity-50">🗑️ Delete</button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
              {isOwnerDashboard && myListings.length === 0 && (
                <div className="rounded-[24px] border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-500">
                  No machines listed yet. Add your first tractor, harvester, or seeder from the provider form.
                </div>
              )}
            </div>
          </article>
        </section>
        )}

        {activeFeaturePage === 'payments' && (
        <section id="equipment-section-payments" className="grid items-start gap-6 xl:grid-cols-[1.05fr,0.95fr]">
          <article className="space-y-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Payment & Transactions</p>
              <h3 className="text-2xl font-black text-slate-900">History, pending payments, refunds, and payment methods</h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-emerald-700">Paid</p>
                <p className="mt-2 text-2xl font-black text-emerald-900">{formatCurrency(paymentSummary.paid)}</p>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-amber-700">Pending</p>
                <p className="mt-2 text-2xl font-black text-amber-900">{formatCurrency(paymentSummary.pending)}</p>
              </div>
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-rose-700">Refunds</p>
                <p className="mt-2 text-2xl font-black text-rose-900">{formatCurrency(paymentSummary.refunded)}</p>
              </div>
            </div>

            <div className="space-y-3">
              {payments.slice(0, 5).map((payment) => (
                <div key={payment.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">{payment.equipment_name}</p>
                    <p className="text-sm text-slate-500">{formatDate(payment.booking_date)} • {payment.method || 'UPI'}</p>
                  </div>
                  <div className="text-sm text-slate-600">{formatCurrency(payment.amount || 0)}</div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusTone(payment.status)}`}>{payment.status || 'Pending'}</span>
                  {isOwnerDashboard && String(payment.status || '').toLowerCase() === 'pending' && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleMarkPaid(payment)}
                      className="rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      Mark Paid
                    </button>
                  )}
                </div>
              ))}
              {payments.length === 0 && <p className="text-sm text-slate-500">No transactions yet.</p>}
            </div>

            <div className="flex flex-wrap gap-2">
              {['UPI', 'Bank Transfer', 'Cash', 'Wallet'].map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setBookingPaymentMethod(method)}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${bookingPaymentMethod === method ? 'border-emerald-400 bg-emerald-700 text-white' : 'border-slate-200 bg-slate-50 text-slate-700'}`}
                >
                  {method}
                </button>
              ))}
            </div>
          </article>

          <article className="space-y-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Analytics</p>
              <h3 className="text-2xl font-black text-slate-900">Demand signals for AI-ready equipment operations</h3>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-slate-900 p-4 text-white">
                <p className="text-xs uppercase tracking-[0.22em] text-slate-300">Most Booked</p>
                <p className="mt-2 text-xl font-black">{demandByType[0]?.[0] || 'No demand yet'}</p>
              </div>
              <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-cyan-700">Seasonal Demand</p>
                <p className="mt-2 text-xl font-black text-cyan-900">{dashboardAnalytics.seasonal_demand || 'Kharif prep rising'}</p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-emerald-700">Avg Booking Time</p>
                <p className="mt-2 text-xl font-black text-emerald-900">{dashboardAnalytics.average_booking_days ? `${dashboardAnalytics.average_booking_days} days` : '0 days'}</p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="font-bold text-slate-900">Most booked equipment</p>
                <div className="mt-3 space-y-3">
                  {demandByType.map(([type, count]) => (
                    <div key={type}>
                      <div className="flex items-center justify-between text-sm text-slate-600">
                        <span>{type}</span>
                        <span>{count} bookings</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                        <div className="h-full rounded-full bg-emerald-600" style={{ width: `${Math.min(100, count * 22)}%` }} />
                      </div>
                    </div>
                  ))}
                  {demandByType.length === 0 && <p className="text-sm text-slate-500">Bookings aayenge to analytics populate ho jayega.</p>}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="font-bold text-slate-900">Nearby demand heatmap</p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {demandByLocation.map(([area, count], index) => (
                    <div key={area} className={`rounded-2xl p-4 ${index === 0 ? 'bg-emerald-600 text-white' : 'border border-slate-200 bg-white text-slate-700'}`}>
                      <p className="text-xs uppercase tracking-[0.18em]">{area}</p>
                      <p className="mt-2 text-2xl font-black">{count}</p>
                      <p className="mt-1 text-xs">booking requests</p>
                    </div>
                  ))}
                  {demandByLocation.length === 0 && <p className="col-span-2 text-sm text-slate-500">Heatmap will appear after more bookings.</p>}
                </div>
              </div>
            </div>
          </article>
        </section>
        )}

        {activeFeaturePage === 'support' && (
        <section id="equipment-section-support" className="grid items-start gap-6 lg:grid-cols-[0.95fr,1.05fr]">
          <article className="space-y-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Support</p>
              <h3 className="text-2xl font-black text-slate-900">Farmer support and usage guidance</h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <a href="tel:+919876543210" className="rounded-2xl bg-slate-900 px-4 py-4 text-white">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-300">Call support</p>
                <p className="mt-2 text-lg font-bold">+91 98765 43210</p>
              </a>
              <a href="mailto:support@cenagri.ai" className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-slate-800">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Chat / email</p>
                <p className="mt-2 text-lg font-bold">support@cenagri.ai</p>
              </a>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="font-bold text-slate-900">Equipment usage guide</p>
                <p className="mt-2 text-sm text-slate-600">Pre-start checks, fuel estimates, field capacity, and operator checklist.</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="font-bold text-slate-900">Safety instructions</p>
                <p className="mt-2 text-sm text-slate-600">Helmet, gloves, PTO guard checks, and weather-safe operation notes.</p>
              </div>
            </div>
          </article>

          <article className="space-y-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Recommended layout coverage</p>
              <h3 className="text-2xl font-black text-slate-900">All requested dashboard blocks in one flow</h3>
            </div>
            <div className="grid gap-3 text-sm text-slate-600 md:grid-cols-2">
              {[
                'Top navbar with logo, search, location, notifications, profile, menu sections',
                'Overview cards for availability, bookings, upcoming work, and spending / earnings',
                'Nearby equipment with map view, list view, filters, rating, distance, and booking CTA',
                'Quick booking panel with equipment type, date, time, duration, and location',
                'My bookings table with cancel, extend, contact, and owner action flow',
                'Provider section for adding equipment, photo upload, price, and availability window',
                'Payments, refunds, UPI/Bank/Wallet methods, and transaction list',
                'Analytics, alerts, weather reminder, and support actions',
              ].map((point) => (
                <div key={point} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">{point}</div>
              ))}
            </div>
          </article>
        </section>
        )}
      </div>
    </div>

    {bookingConfirm?.item && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
        <div className="w-full max-w-xl rounded-[28px] border border-white/70 bg-white p-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Booking Confirmation</p>
              <h3 className="text-xl font-black text-slate-900">Confirm {bookingConfirm.item.name}</h3>
            </div>
            <button
              type="button"
              onClick={() => setBookingConfirm(null)}
              className="rounded-full bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
            >
              ✕ Close
            </button>
          </div>

          <form className="mt-5 grid gap-3" onSubmit={handleConfirmBooking}>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              <p><span className="font-semibold text-slate-900">User:</span> {profileName}</p>
              <p><span className="font-semibold text-slate-900">Email:</span> {user?.email || 'Not available'}</p>
              <p><span className="font-semibold text-slate-900">Equipment:</span> {bookingConfirm.item.name} ({bookingConfirm.item.type})</p>
              <p><span className="font-semibold text-slate-900">Owner:</span> {bookingConfirm.item.owner}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="date"
                value={bookingConfirm.bookingDate}
                onChange={(event) => setBookingConfirm((prev) => ({ ...prev, bookingDate: event.target.value }))}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none"
                required
              />
              <select
                value={bookingConfirm.timeSlot}
                onChange={(event) => setBookingConfirm((prev) => ({ ...prev, timeSlot: event.target.value }))}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>{slot}</option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="number"
                min="1"
                value={bookingConfirm.duration}
                onChange={(event) => setBookingConfirm((prev) => ({ ...prev, duration: Number(event.target.value || 1) }))}
                placeholder="Duration in days"
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none"
                required
              />
              <select
                value={bookingConfirm.paymentMethod}
                onChange={(event) => setBookingConfirm((prev) => ({ ...prev, paymentMethod: event.target.value }))}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none"
              >
                {['UPI', 'Bank Transfer', 'Cash', 'Wallet'].map((method) => (
                  <option key={method} value={method}>{method}</option>
                ))}
              </select>
            </div>

            <input
              value={bookingConfirm.location}
              onChange={(event) => setBookingConfirm((prev) => ({ ...prev, location: event.target.value }))}
              placeholder="Booking location"
              className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none"
              required
            />

            <button
              type="submit"
              disabled={saving}
              className="rounded-2xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? 'Booking...' : 'Confirm Booking'}
            </button>
          </form>
        </div>
      </div>
    )}

    {ownerContactItem && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
        <div className="w-full max-w-md rounded-[28px] border border-white/70 bg-white p-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Owner Contact</p>
              <h3 className="text-xl font-black text-slate-900">{ownerContactItem.owner || 'Equipment Owner'}</h3>
            </div>
            <button
              type="button"
              onClick={() => setOwnerContactItem(null)}
              className="rounded-full bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
            >
              ✕ Close
            </button>
          </div>

          <div className="mt-5 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            <p><span className="font-semibold text-slate-900">Equipment:</span> {ownerContactItem.name}</p>
            <p><span className="font-semibold text-slate-900">Type:</span> {ownerContactItem.type}</p>
            <p><span className="font-semibold text-slate-900">Location:</span> {ownerContactItem.location}</p>
            <p><span className="font-semibold text-slate-900">Phone:</span> {ownerContactItem.owner_phone || 'Not shared'}</p>
            <p><span className="font-semibold text-slate-900">Email:</span> {ownerContactItem.owner_email || 'Not shared'}</p>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {ownerContactItem.owner_phone && (
              <a
                href={`tel:${ownerContactItem.owner_phone}`}
                className="rounded-2xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white"
              >
                Call Owner
              </a>
            )}
            {ownerContactItem.owner_email && (
              <a
                href={`mailto:${ownerContactItem.owner_email}`}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Email Owner
              </a>
            )}
          </div>
        </div>
      </div>
    )}

    {editingItem && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
        <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[32px] border border-white/70 bg-white p-6 shadow-2xl">
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Listing Editor</p>
              <h3 className="text-xl font-black text-slate-900">Edit Equipment Listing</h3>
            </div>
            <button type="button" onClick={() => setEditingItem(null)} className="rounded-full bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200">✕ Close</button>
          </div>
          <form className="grid gap-3" onSubmit={handleSaveEdit}>
            <input
              value={editForm.name}
              onChange={(event) => setEditForm((prev) => ({ ...prev, name: event.target.value }))}
              placeholder="Equipment name"
              className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none"
              required
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={editForm.type}
                onChange={(event) => setEditForm((prev) => ({ ...prev, type: event.target.value }))}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none"
              >
                {EQUIPMENT_OPTIONS.filter((option) => option !== 'all').map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              <input
                value={editForm.location}
                onChange={(event) => setEditForm((prev) => ({ ...prev, location: event.target.value }))}
                placeholder="Listing location"
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none"
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="number"
                min="1"
                value={editForm.rentPerDay}
                onChange={(event) => setEditForm((prev) => ({ ...prev, rentPerDay: event.target.value }))}
                placeholder="Price per day"
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none"
                required
              />
              <input
                type="number"
                min="1"
                value={editForm.rentPerHour}
                onChange={(event) => setEditForm((prev) => ({ ...prev, rentPerHour: event.target.value }))}
                placeholder="Price per hour"
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="date"
                value={editForm.availableFrom}
                onChange={(event) => setEditForm((prev) => ({ ...prev, availableFrom: event.target.value }))}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none"
              />
              <input
                type="date"
                value={editForm.availableTo}
                onChange={(event) => setEditForm((prev) => ({ ...prev, availableTo: event.target.value }))}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none"
              />
            </div>
            <select
              value={editForm.availability_status}
              onChange={(event) => setEditForm((prev) => ({ ...prev, availability_status: event.target.value }))}
              className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none"
            >
              <option value="Available">Available</option>
              <option value="Booked Soon">Booked Soon</option>
              <option value="Maintenance">Maintenance</option>
            </select>
            <textarea
              value={editForm.notes}
              onChange={(event) => setEditForm((prev) => ({ ...prev, notes: event.target.value }))}
              placeholder="Usage notes, operator details, safety instructions"
              rows="3"
              className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none"
            />
            <div className="flex gap-3 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                type="button"
                onClick={() => handleDeleteListing(editingItem)}
                disabled={saving}
                className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 disabled:opacity-50"
              >
                🗑️ Delete
              </button>
            </div>
          </form>
        </div>
      </div>
    )}
    </>
  );
};

export default EquipmentHub;
