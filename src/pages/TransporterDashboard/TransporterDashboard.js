import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MapComponent from '../../components/MapComponent/MapComponent';
import {
  acceptTransportDashboardBooking,
  getTransportRouteIntelligence,
  getTransporterDashboardData,
  optimizeTransportRoute,
  updateTransportDashboardBookingStatus,
  updateTransportDashboardVehicle,
} from '../../services/api';

const TransporterDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [isVehicleEditorOpen, setIsVehicleEditorOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingVehicle, setIsSavingVehicle] = useState(false);
  const [actionError, setActionError] = useState('');
  const [selectedRouteBookingId, setSelectedRouteBookingId] = useState(null);
  const [pickupCoords, setPickupCoords] = useState(null);
  const [dropCoords, setDropCoords] = useState(null);
  const [routePath, setRoutePath] = useState([]);
  const [routeDistanceKm, setRouteDistanceKm] = useState(0);
  const [routeDurationMin, setRouteDurationMin] = useState(0);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState('');
  const [routeIntel, setRouteIntel] = useState(null);
  const [routeIntelLoading, setRouteIntelLoading] = useState(false);
  const [routeRecommendation, setRouteRecommendation] = useState('');
  const [mapProvider, setMapProvider] = useState(() => localStorage.getItem('transporter-map-provider') || (process.env.REACT_APP_MAP_SERVICE || 'openstreetmap'));
  const geocodeCacheRef = useRef(new Map());

  const [availableBookings, setAvailableBookings] = useState([
    { id: 1, from: 'Delhi', to: 'Mumbai', distance: '1400km', weight: '2 tons', commodity: 'Wheat', price: 25000, farmer: 'Rajesh Kumar', phone: '+919876543210', date: '2024-01-16' },
    { id: 2, from: 'Punjab', to: 'Gujarat', distance: '800km', weight: '1.5 tons', commodity: 'Rice', price: 18000, farmer: 'Priya Sharma', phone: '+919123456780', date: '2024-01-17' },
    { id: 3, from: 'UP', to: 'Maharashtra', distance: '1000km', weight: '3 tons', commodity: 'Sugarcane', price: 35000, farmer: 'Amit Singh', phone: '+918765432109', date: '2024-01-18' }
  ]);

  const [myBookings, setMyBookings] = useState([
    { id: 101, from: 'Haryana', to: 'Rajasthan', distance: '500km', weight: '2.5 tons', commodity: 'Cotton', price: 22000, status: 'In Transit', farmer: 'Vijay Patel', phone: '+919998887776', date: '2024-01-14' },
    { id: 102, from: 'Bihar', to: 'West Bengal', distance: '600km', weight: '1 ton', commodity: 'Maize', price: 15000, status: 'Delivered', farmer: 'Sunita Devi', phone: '+919887766554', date: '2024-01-12' }
  ]);

  const [vehicleData, setVehicleData] = useState({
    type: '10 Wheeler Truck',
    capacity: '10 tons',
    registration: 'UP 14 AB 1234',
    status: 'Active'
  });

  const [dashboardStats, setDashboardStats] = useState({
    active_bookings: 0,
    total_trips: 0,
    monthly_income: 0,
    rating: 4.8,
  });

  const tabs = [
    { id: 'overview', label: '📊 Overview', icon: '📊' },
    { id: 'available', label: '📦 Available Bookings', icon: '📦' },
    { id: 'my-bookings', label: '🚛 My Bookings', icon: '🚛' },
    { id: 'route-map', label: '🗺️ Route Map', icon: '🗺️' },
    { id: 'earnings', label: '💰 Earnings', icon: '💰' },
    { id: 'vehicle', label: '🚚 Vehicle', icon: '🚚' }
  ];

  const knownCoordinates = useMemo(() => ({
    Delhi: [28.7041, 77.1025],
    Mumbai: [19.076, 72.8777],
    Punjab: [31.1471, 75.3412],
    Gujarat: [22.2587, 71.1924],
    UP: [26.8467, 80.9462],
    Maharashtra: [19.7515, 75.7139],
    Haryana: [29.0588, 76.0856],
    Rajasthan: [27.0238, 74.2179],
    Bihar: [25.0961, 85.3131],
    'West Bengal': [22.9868, 87.855],
  }), []);

  const geocodeLocation = useCallback(async (location) => {
    const query = String(location || '').trim();
    if (!query) return null;

    if (geocodeCacheRef.current.has(query)) {
      return geocodeCacheRef.current.get(query);
    }

    if (knownCoordinates[query]) {
      geocodeCacheRef.current.set(query, knownCoordinates[query]);
      return knownCoordinates[query];
    }

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`
      );
      if (!response.ok) throw new Error('Geocode lookup failed');
      const data = await response.json();
      const first = Array.isArray(data) ? data[0] : null;
      if (!first?.lat || !first?.lon) return null;
      const coords = [Number(first.lat), Number(first.lon)];
      geocodeCacheRef.current.set(query, coords);
      return coords;
    } catch {
      return null;
    }
  }, [knownCoordinates]);

  const mockEarnings = [
    { month: 'January', trips: 12, earnings: 285000, rating: 4.8 },
    { month: 'February', trips: 15, earnings: 320000, rating: 4.9 },
    { month: 'March', trips: 18, earnings: 395000, rating: 4.7 }
  ];

  const applyDashboardData = (data) => {
    if (!data) return;
    setAvailableBookings(data.available_bookings || []);
    setMyBookings(data.my_bookings || []);
    setVehicleData(data.vehicle || {
      type: '10 Wheeler Truck',
      capacity: '10 tons',
      registration: 'UP 14 AB 1234',
      status: 'Active',
    });
    setDashboardStats(data.stats || {
      active_bookings: 0,
      total_trips: 0,
      monthly_income: 0,
      rating: 4.8,
    });
  };

  const loadDashboardData = useCallback(async () => {
    try {
      setIsLoading(true);
      setActionError('');
      const response = await getTransporterDashboardData();
      applyDashboardData(response?.data);
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Dashboard data load failed');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const selectedRouteBooking = useMemo(
    () => myBookings.find((booking) => booking.id === selectedRouteBookingId) || myBookings[0] || null,
    [myBookings, selectedRouteBookingId]
  );

  const googleMapsRouteUrl = useMemo(() => {
    const fromLabel = String(selectedRouteBooking?.from || '').trim();
    const toLabel = String(selectedRouteBooking?.to || '').trim();

    if (!fromLabel || !toLabel) {
      return '';
    }

    const origin = pickupCoords
      ? `${pickupCoords[0]},${pickupCoords[1]}`
      : fromLabel;
    const destination = dropCoords
      ? `${dropCoords[0]},${dropCoords[1]}`
      : toLabel;

    return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&travelmode=driving`;
  }, [selectedRouteBooking, pickupCoords, dropCoords]);

  useEffect(() => {
    setSelectedRouteBookingId((prev) => prev || myBookings[0]?.id || null);
  }, [myBookings]);

  useEffect(() => {
    let cancelled = false;
    const resolveRoutePoints = async () => {
      const [pickup, drop] = await Promise.all([
        geocodeLocation(selectedRouteBooking?.from),
        geocodeLocation(selectedRouteBooking?.to),
      ]);
      if (!cancelled) {
        setPickupCoords(pickup);
        setDropCoords(drop);
      }
    };

    resolveRoutePoints();
    return () => {
      cancelled = true;
    };
  }, [selectedRouteBooking, geocodeLocation]);

  useEffect(() => {
    localStorage.setItem('transporter-map-provider', mapProvider);
  }, [mapProvider]);

  useEffect(() => {
    const fetchRoute = async () => {
      if (!pickupCoords || !dropCoords) {
        setRoutePath([]);
        setRouteDistanceKm(0);
        setRouteDurationMin(0);
        setRouteError('');
        return;
      }

      try {
        setRouteLoading(true);
        setRouteError('');
        const [pickupLat, pickupLng] = pickupCoords;
        const [dropLat, dropLng] = dropCoords;
        const url = `https://router.project-osrm.org/route/v1/driving/${pickupLng},${pickupLat};${dropLng},${dropLat}?overview=full&geometries=geojson`;
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error('Route service unavailable');
        }
        const data = await response.json();
        const firstRoute = data?.routes?.[0];
        const coordinates = firstRoute?.geometry?.coordinates || [];
        if (!firstRoute || coordinates.length < 2) {
          throw new Error('No valid route found');
        }

        setRoutePath(coordinates.map(([lng, lat]) => [lat, lng]));
        setRouteDistanceKm(Math.round((Number(firstRoute.distance || 0) / 1000) * 10) / 10);
        setRouteDurationMin(Math.round(Number(firstRoute.duration || 0) / 60));
      } catch {
        setRoutePath([pickupCoords, dropCoords]);
        setRouteDistanceKm(0);
        setRouteDurationMin(0);
        setRouteError('Live route unavailable, showing direct route.');
      } finally {
        setRouteLoading(false);
      }
    };

    fetchRoute();
  }, [pickupCoords, dropCoords]);

  useEffect(() => {
    const fetchRouteIntel = async () => {
      if (!pickupCoords || !dropCoords) {
        setRouteIntel(null);
        setRouteRecommendation('');
        return;
      }

      try {
        setRouteIntelLoading(true);
        const response = await getTransportRouteIntelligence({
          originLat: pickupCoords[0],
          originLng: pickupCoords[1],
          destinationLat: dropCoords[0],
          destinationLng: dropCoords[1],
          distanceKm: routeDistanceKm || 0,
          vehicleType: 'truck',
        });
        setRouteIntel(response?.data || null);
      } catch {
        setRouteIntel(null);
      } finally {
        setRouteIntelLoading(false);
      }

      try {
        const response = await optimizeTransportRoute(
          selectedRouteBooking?.from || '',
          selectedRouteBooking?.to || '',
          {
            commodity: selectedRouteBooking?.commodity || 'general',
            weight: parseFloat(String(selectedRouteBooking?.weight || '').replace(/[^\d.]/g, '')) || 0,
            language: 'en',
          }
        );
        setRouteRecommendation(response?.data?.recommendation || 'Use non-peak dispatch window for better turnaround.');
      } catch {
        setRouteRecommendation('Use non-peak dispatch window for better turnaround.');
      }
    };

    fetchRouteIntel();
  }, [pickupCoords, dropCoords, routeDistanceKm, selectedRouteBooking]);

  const handleAcceptBooking = async (bookingId) => {
    try {
      setActionError('');
      const response = await acceptTransportDashboardBooking(bookingId);
      applyDashboardData(response?.data);
      setActiveTab('my-bookings');
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to accept booking');
    }
  };

  const handleUpdateStatus = async (bookingId) => {
    try {
      setActionError('');
      const response = await updateTransportDashboardBookingStatus(bookingId);
      applyDashboardData(response?.data);
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to update booking status');
    }
  };

  const handleContactFarmer = (phone) => {
    if (!phone) return;
    window.location.href = `tel:${phone}`;
  };

  const handleVehicleDataChange = (field, value) => {
    setVehicleData((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSaveVehicle = async () => {
    try {
      setIsSavingVehicle(true);
      setActionError('');
      const response = await updateTransportDashboardVehicle(vehicleData);
      applyDashboardData(response?.data);
      setIsVehicleEditorOpen(false);
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to update vehicle details');
    } finally {
      setIsSavingVehicle(false);
    }
  };

  const renderOverview = () => (
    <div className="space-y-8">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-slate-900 to-teal-800 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-cyan-100">Active Bookings</p>
              <p className="text-3xl font-bold">{dashboardStats.active_bookings || myBookings.filter((booking) => booking.status !== 'Delivered').length}</p>
            </div>
            <div className="text-4xl">🚛</div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100">Monthly Earnings</p>
              <p className="text-3xl font-bold">₹{((dashboardStats.monthly_income || 0) / 100000).toFixed(1)}L</p>
            </div>
            <div className="text-4xl">💰</div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-slate-900 to-teal-800 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-cyan-100">Total Trips</p>
              <p className="text-3xl font-bold">{dashboardStats.total_trips || myBookings.length}</p>
            </div>
            <div className="text-4xl">📍</div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-teal-700 to-slate-800 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-cyan-100">Rating</p>
              <p className="text-3xl font-bold">{dashboardStats.rating || 4.8}</p>
            </div>
            <div className="text-4xl">⭐</div>
          </div>
        </div>
      </div>

      {/* Active Bookings */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Active Bookings</h3>
        <div className="space-y-4">
          {myBookings.filter(booking => booking.status === 'In Transit').map(booking => (
            <div key={booking.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
              <div className="flex items-center space-x-4">
                <div className="text-2xl">🚛</div>
                <div>
                  <p className="font-semibold text-gray-800">{booking.from} → {booking.to}</p>
                  <p className="text-sm text-gray-600">{booking.commodity} • {booking.weight} • {booking.distance}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-green-600">₹{booking.price.toLocaleString()}</p>
                <span className="px-2 py-1 bg-cyan-100 text-cyan-800 rounded-full text-xs font-semibold">
                  {booking.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => setActiveTab('available')}
            className="p-4 border-2 border-cyan-200 rounded-lg hover:border-cyan-400 hover:bg-cyan-50 transition-all"
          >
            <div className="text-2xl mb-2">📦</div>
            <div className="font-semibold text-gray-800">Find Bookings</div>
            <div className="text-sm text-gray-600">Browse available transport jobs</div>
          </button>
          <button
            onClick={() => setActiveTab('my-bookings')}
            className="p-4 border-2 border-green-200 rounded-lg hover:border-green-400 hover:bg-emerald-50 transition-all"
          >
            <div className="text-2xl mb-2">🚛</div>
            <div className="font-semibold text-gray-800">My Bookings</div>
            <div className="text-sm text-gray-600">Manage active deliveries</div>
          </button>
          <button
            onClick={() => setActiveTab('earnings')}
            className="p-4 border-2 border-teal-200 rounded-lg hover:border-teal-400 hover:bg-teal-50 transition-all"
          >
            <div className="text-2xl mb-2">💰</div>
            <div className="font-semibold text-gray-800">View Earnings</div>
            <div className="text-sm text-gray-600">Track income and payments</div>
          </button>
        </div>
      </div>
    </div>
  );

  const renderAvailableBookings = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-gray-800">Available Transport Bookings</h3>
          <div className="flex space-x-2">
            <select className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
              <option>All Routes</option>
              <option>Delhi-Mumbai</option>
              <option>Punjab-Gujarat</option>
              <option>UP-Maharashtra</option>
            </select>
            <select className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
              <option>All Commodities</option>
              <option>Grains</option>
              <option>Vegetables</option>
              <option>Fruits</option>
            </select>
          </div>
        </div>
        <div className="space-y-4">
          {availableBookings.map(booking => (
            <div key={booking.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <div className="text-3xl">📦</div>
                  <div>
                    <h4 className="text-lg font-semibold text-gray-800">{booking.from} → {booking.to}</h4>
                    <p className="text-gray-600">Farmer: {booking.farmer} • Commodity: {booking.commodity}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-green-600">₹{booking.price.toLocaleString()}</p>
                  <p className="text-sm text-gray-600">Pickup: {booking.date}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                <div>
                  <p className="text-gray-600">Distance</p>
                  <p className="font-semibold">{booking.distance}</p>
                </div>
                <div>
                  <p className="text-gray-600">Weight</p>
                  <p className="font-semibold">{booking.weight}</p>
                </div>
                <div>
                  <p className="text-gray-600">Commodity</p>
                  <p className="font-semibold">{booking.commodity}</p>
                </div>
                <div>
                  <p className="text-gray-600">Pickup Date</p>
                  <p className="font-semibold">{booking.date}</p>
                </div>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={() => handleAcceptBooking(booking.id)}
                  className="px-6 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors"
                >
                  Accept Booking
                </button>
                <button
                  onClick={() => setSelectedBooking(booking)}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderMyBookings = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-6">My Transport Bookings</h3>
        <div className="space-y-4">
          {myBookings.map(booking => (
            <div key={booking.id} className="border border-gray-200 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <div className="text-3xl">🚛</div>
                  <div>
                    <h4 className="text-lg font-semibold text-gray-800">{booking.from} → {booking.to}</h4>
                    <p className="text-gray-600">Farmer: {booking.farmer} • Commodity: {booking.commodity}</p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                  booking.status === 'Delivered' ? 'bg-green-100 text-green-800' :
                  booking.status === 'In Transit' ? 'bg-cyan-100 text-cyan-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {booking.status}
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                <div>
                  <p className="text-gray-600">Distance</p>
                  <p className="font-semibold">{booking.distance}</p>
                </div>
                <div>
                  <p className="text-gray-600">Weight</p>
                  <p className="font-semibold">{booking.weight}</p>
                </div>
                <div>
                  <p className="text-gray-600">Earnings</p>
                  <p className="font-semibold text-green-600">₹{booking.price.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-gray-600">Date</p>
                  <p className="font-semibold">{booking.date}</p>
                </div>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={() => handleUpdateStatus(booking.id)}
                  disabled={booking.status === 'Delivered'}
                  className="px-4 py-2 bg-teal-700 text-white rounded-lg hover:bg-teal-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Update Status
                </button>
                <button
                  onClick={() => handleContactFarmer(booking.phone)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Contact Farmer
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderEarnings = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">Monthly Earnings</h3>
          <div className="space-y-4">
            {mockEarnings.map(month => (
              <div key={month.month} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                <div>
                  <p className="font-semibold text-gray-800">{month.month}</p>
                  <p className="text-sm text-gray-600">{month.trips} trips</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-green-600">₹{month.earnings.toLocaleString()}</p>
                  <div className="flex items-center space-x-1">
                    <span className="text-yellow-400">⭐</span>
                    <span className="text-sm font-semibold">{month.rating}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">Payment Summary</h3>
          <div className="space-y-4">
            <div className="flex justify-between">
              <span>Total Earnings (Mar)</span>
              <span className="font-semibold">₹3,95,000</span>
            </div>
            <div className="flex justify-between">
              <span>Platform Fee (5%)</span>
              <span className="font-semibold text-red-600">-₹19,750</span>
            </div>
            <div className="flex justify-between">
              <span>Fuel Expenses</span>
              <span className="font-semibold text-red-600">-₹45,000</span>
            </div>
            <hr className="my-2" />
            <div className="flex justify-between font-bold text-lg">
              <span>Net Earnings</span>
              <span className="text-green-600">₹3,30,250</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderRouteMap = () => {
    const markers = [];
    if (pickupCoords) {
      markers.push({ position: pickupCoords, popup: `Pickup: ${selectedRouteBooking?.from || '-'}` });
    }
    if (dropCoords) {
      markers.push({ position: dropCoords, popup: `Drop: ${selectedRouteBooking?.to || '-'}` });
    }

    const mapCenter = pickupCoords && dropCoords
      ? [(pickupCoords[0] + dropCoords[0]) / 2, (pickupCoords[1] + dropCoords[1]) / 2]
      : [20, 77];

    return (
      <div className="space-y-4">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
            <h3 className="text-xl font-bold text-gray-800">Live Route Map</h3>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedRouteBooking?.id || ''}
                onChange={(event) => setSelectedRouteBookingId(Number(event.target.value))}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                {myBookings.map((booking) => (
                  <option key={booking.id} value={booking.id}>
                    #{booking.id} {booking.from} → {booking.to}
                  </option>
                ))}
              </select>
              <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden">
                <button
                  onClick={() => setMapProvider('openstreetmap')}
                  className={`px-3 py-1.5 text-xs font-semibold ${mapProvider === 'openstreetmap' ? 'bg-teal-700 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}`}
                >
                  OSM
                </button>
                <button
                  onClick={() => setMapProvider('mapbox')}
                  className={`px-3 py-1.5 text-xs font-semibold border-l border-slate-300 ${mapProvider === 'mapbox' ? 'bg-teal-700 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}`}
                >
                  Mapbox
                </button>
              </div>
              {googleMapsRouteUrl && (
                <a
                  href={googleMapsRouteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Open in Google Maps
                </a>
              )}
            </div>
          </div>

          <MapComponent
            center={mapCenter}
            zoom={pickupCoords && dropCoords ? 6 : 5}
            height="420px"
            mapService={mapProvider}
            markers={markers}
            pathCoordinates={routePath.length >= 2 ? routePath : (pickupCoords && dropCoords ? [pickupCoords, dropCoords] : [])}
          />

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
              <p className="text-xs text-slate-500">Distance</p>
              <p className="font-semibold text-slate-900">{routeDistanceKm > 0 ? `${routeDistanceKm} km` : (selectedRouteBooking?.distance || 'N/A')}</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
              <p className="text-xs text-slate-500">ETA</p>
              <p className="font-semibold text-slate-900">{routeDurationMin > 0 ? `${routeDurationMin} min` : 'N/A'}</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
              <p className="text-xs text-slate-500">Traffic</p>
              <p className="font-semibold text-slate-900">{routeIntelLoading ? 'Loading...' : (routeIntel?.traffic_level || 'N/A')}</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
              <p className="text-xs text-slate-500">Toll Estimate</p>
              <p className="font-semibold text-slate-900">{routeIntel ? `₹${Number(routeIntel.toll_estimate || 0).toLocaleString()}` : 'N/A'}</p>
            </div>
          </div>

          {routeError && <p className="text-sm text-amber-700 mt-3">{routeError}</p>}
          {routeLoading && <p className="text-sm text-slate-600 mt-3">Loading live route...</p>}
          {routeRecommendation && (
            <div className="mt-3 rounded-lg border border-teal-200 bg-cyan-50 p-3 text-sm text-gray-700 whitespace-pre-line">
              {routeRecommendation}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderVehicle = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-gray-800">Vehicle Management</h3>
          <button
            onClick={() => setIsVehicleEditorOpen((prev) => !prev)}
            className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700 transition-colors"
          >
            Update Vehicle
          </button>
        </div>
        {isVehicleEditorOpen && (
          <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-gray-200 rounded-lg p-4">
            <label className="text-sm text-gray-700">
              Vehicle Type
              <input
                value={vehicleData.type}
                onChange={(event) => handleVehicleDataChange('type', event.target.value)}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </label>
            <label className="text-sm text-gray-700">
              Capacity
              <input
                value={vehicleData.capacity}
                onChange={(event) => handleVehicleDataChange('capacity', event.target.value)}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </label>
            <label className="text-sm text-gray-700">
              Registration
              <input
                value={vehicleData.registration}
                onChange={(event) => handleVehicleDataChange('registration', event.target.value)}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </label>
            <label className="text-sm text-gray-700">
              Status
              <select
                value={vehicleData.status}
                onChange={(event) => handleVehicleDataChange('status', event.target.value)}
                className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value="Active">Active</option>
                <option value="In Service">In Service</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </label>
            <div className="md:col-span-2 flex justify-end">
              <button
                onClick={handleSaveVehicle}
                disabled={isSavingVehicle}
                className="px-4 py-2 bg-teal-700 text-white rounded-lg hover:bg-teal-800 transition-colors disabled:opacity-70"
              >
                {isSavingVehicle ? 'Saving...' : 'Save Vehicle'}
              </button>
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border border-gray-200 rounded-lg p-6">
            <div className="text-4xl mb-4">🚛</div>
            <h4 className="text-lg font-semibold text-gray-800 mb-2">Truck Details</h4>
            <div className="space-y-2 text-sm">
              <p><span className="font-medium">Type:</span> {vehicleData.type}</p>
              <p><span className="font-medium">Capacity:</span> {vehicleData.capacity}</p>
              <p><span className="font-medium">Registration:</span> {vehicleData.registration}</p>
              <p><span className="font-medium">Status:</span> <span className="text-green-600 font-semibold">{vehicleData.status}</span></p>
            </div>
          </div>
          <div className="border border-gray-200 rounded-lg p-6">
            <div className="text-4xl mb-4">📋</div>
            <h4 className="text-lg font-semibold text-gray-800 mb-2">Documents</h4>
            <div className="space-y-2 text-sm">
              <p><span className="font-medium">License:</span> <span className="text-green-600">Valid</span></p>
              <p><span className="font-medium">Insurance:</span> <span className="text-green-600">Valid till Dec 2024</span></p>
              <p><span className="font-medium">Permit:</span> <span className="text-green-600">All India</span></p>
              <p><span className="font-medium">Last Service:</span> Jan 15, 2024</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverview();
      case 'available':
        return renderAvailableBookings();
      case 'my-bookings':
        return renderMyBookings();
      case 'route-map':
        return renderRouteMap();
      case 'earnings':
        return renderEarnings();
      case 'vehicle':
        return renderVehicle();
      default:
        return renderOverview();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white">
        <div className="container mx-auto px-6 py-8">
          <div className="flex items-center space-x-4">
            <div className="text-4xl">🚛</div>
            <div>
              <h1 className="text-3xl font-bold">Transporter Dashboard</h1>
              <p className="text-cyan-100">Manage your transport business and track deliveries</p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white shadow-sm">
        <div className="container mx-auto px-6">
          <div className="flex space-x-1 overflow-x-auto">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-6 py-4 font-semibold transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'text-teal-600 border-b-2 border-teal-600'
                    : 'text-gray-600 hover:text-teal-600'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-6 py-8">
        {actionError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {actionError}
          </div>
        )}
        {isLoading ? (
          <div className="rounded-lg border border-gray-200 bg-white px-6 py-10 text-center text-gray-600">Loading dashboard...</div>
        ) : (
          renderContent()
        )}
      </div>

      {selectedBooking && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center px-4">
          <div className="bg-white w-full max-w-xl rounded-xl shadow-2xl p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Booking Details</h3>
            <div className="space-y-2 text-sm text-gray-700">
              <p><span className="font-medium">Route:</span> {selectedBooking.from} → {selectedBooking.to}</p>
              <p><span className="font-medium">Farmer:</span> {selectedBooking.farmer}</p>
              <p><span className="font-medium">Phone:</span> {selectedBooking.phone}</p>
              <p><span className="font-medium">Commodity:</span> {selectedBooking.commodity}</p>
              <p><span className="font-medium">Weight:</span> {selectedBooking.weight}</p>
              <p><span className="font-medium">Distance:</span> {selectedBooking.distance}</p>
              <p><span className="font-medium">Price:</span> ₹{selectedBooking.price.toLocaleString()}</p>
              <p><span className="font-medium">Pickup Date:</span> {selectedBooking.date}</p>
            </div>
            <div className="mt-6 flex justify-end space-x-3">
              <button
                onClick={() => setSelectedBooking(null)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-slate-50"
              >
                Close
              </button>
              <button
                onClick={() => {
                  handleAcceptBooking(selectedBooking.id);
                  setSelectedBooking(null);
                }}
                className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700"
              >
                Accept Booking
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransporterDashboard;