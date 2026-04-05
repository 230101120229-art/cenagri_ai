import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MapComponent from '../../components/MapComponent/MapComponent';
import useAppLanguage from '../../hooks/useAppLanguage';
import { getTransportRouteIntelligence, optimizeTransportRoute } from '../../services/api';

const Transport = () => {
  const language = useAppLanguage();
  const t = {
    en: {
      title: 'Reliable Transport Solutions',
      subtitle: 'Book trusted logistics providers for your harvest.',
      plan: 'Plan Your Route',
      pickup: 'Pickup Location',
      drop: 'Drop Location',
      selectPickup: 'Select pickup location',
      selectDrop: 'Select drop location',
      manualMode: 'Manual',
      presetMode: 'Preset',
      manualHint: 'Type city, mandi, or village name manually',
      distance: 'Distance',
      route: 'Route from',
      to: 'to'
    },
    hi: {
      title: 'परिवहन समाधान',
      subtitle: 'अपनी फसल के लिए भरोसेमंद लॉजिस्टिक्स प्रदाता बुक करें।',
      plan: 'अपना रूट प्लान करें',
      pickup: 'पिकअप स्थान',
      drop: 'ड्रॉप स्थान',
      selectPickup: 'पिकअप स्थान चुनें',
      selectDrop: 'ड्रॉप स्थान चुनें',
      manualMode: 'मैनुअल',
      presetMode: 'प्रीसेट',
      manualHint: 'शहर, मंडी या गांव का नाम खुद टाइप करें',
      distance: 'दूरी',
      route: 'रूट',
      to: 'से'
    }
  }[language] || {
    title: 'Reliable Transport Solutions',
    subtitle: 'Book trusted logistics providers for your harvest.',
    plan: 'Plan Your Route',
    pickup: 'Pickup Location',
    drop: 'Drop Location',
    selectPickup: 'Select pickup location',
    selectDrop: 'Select drop location',
    manualMode: 'Manual',
    presetMode: 'Preset',
    manualHint: 'Type city, mandi, or village name manually',
    distance: 'Distance',
    route: 'Route from',
    to: 'to'
  };

  const [pickupLocation, setPickupLocation] = useState('Chennai');
  const [dropLocation, setDropLocation] = useState('Nashik');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [aiRoutePlan, setAiRoutePlan] = useState('');
  const [aiRouteLoading, setAiRouteLoading] = useState(false);
  const [routePath, setRoutePath] = useState([]);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState('');
  const [routeDistanceKm, setRouteDistanceKm] = useState(0);
  const [routeDurationMin, setRouteDurationMin] = useState(0);
  const [routeIntel, setRouteIntel] = useState(null);
  const [routeIntelLoading, setRouteIntelLoading] = useState(false);
  const [mapProvider, setMapProvider] = useState(() => localStorage.getItem('transport-map-provider') || (process.env.REACT_APP_MAP_SERVICE || 'openstreetmap'));
  const [routePriority, setRoutePriority] = useState('balanced');
  const [locationInputMode, setLocationInputMode] = useState('manual');
  const [pickupCoords, setPickupCoords] = useState(null);
  const [dropCoords, setDropCoords] = useState(null);
  const geocodeCacheRef = useRef(new Map());
  const [formData, setFormData] = useState({
    vehicleType: 'truck',
    quantity: '',
    commodity: 'tomato',
  });

  const quickRoutes = [
    { from: 'Chennai', to: 'Nashik' },
    { from: 'Mumbai', to: 'Delhi' },
    { from: 'Pune', to: 'Bangalore' },
  ];

  const locations = [
    'Mumbai',
    'Delhi',
    'Bangalore',
    'Chennai',
    'Pune',
    'Nashik',
    'Punjab',
    'Odisha',
    'Karnataka',
    'Gujarat',
  ];

  const knownCoordinates = useMemo(() => ({
      'Mumbai': [19.0760, 72.8777],
      'Delhi': [28.7041, 77.1025],
      'Bangalore': [12.9716, 77.5946],
      'Chennai': [13.0827, 80.2707],
      'Pune': [18.5204, 73.8567],
      'Nashik': [19.9975, 73.7898],
      'Punjab': [31.1471, 75.3412],
      'Odisha': [20.9517, 85.0985],
      'Karnataka': [15.3173, 75.7139],
      'Gujarat': [22.2587, 71.1924],
    }), []);

  const normalizeLocationQuery = (location = '') => String(location || '').trim();

  const geocodeLocation = useCallback(async (location) => {
    const query = normalizeLocationQuery(location);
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

  const transportProviders = useMemo(() => [
    {
      id: 1,
      name: 'FastFreight Express',
      icon: '🚚',
      rating: 4.9,
      reviews: 1240,
      vehicles: 150,
      truck: { capacity: 10, pricePerKm: 2.5 },
      trailer: { capacity: 25, pricePerKm: 3.8 },
      features: ['GPS Tracking', '24/7 Support', 'Insurance Included'],
      avgDeliveryTime: '2-3 days',
    },
    {
      id: 2,
      name: 'Green Logistics',
      icon: '♻️',
      rating: 4.7,
      reviews: 856,
      vehicles: 95,
      truck: { capacity: 8, pricePerKm: 2.0 },
      trailer: { capacity: 20, pricePerKm: 3.2 },
      features: ['Eco-Friendly', 'Cold Chain Ready', 'Quality Certified'],
      avgDeliveryTime: '3-4 days',
    },
    {
      id: 3,
      name: 'Premium Transport Hub',
      icon: '👑',
      rating: 4.8,
      reviews: 2103,
      vehicles: 320,
      truck: { capacity: 12, pricePerKm: 2.8 },
      trailer: { capacity: 30, pricePerKm: 4.2 },
      features: ['Premium Service', 'Real-time Tracking', 'Dedicated Driver'],
      avgDeliveryTime: '1-2 days',
    },
    {
      id: 4,
      name: 'Budget Movers',
      icon: '💰',
      rating: 4.3,
      reviews: 543,
      vehicles: 60,
      truck: { capacity: 7, pricePerKm: 1.5 },
      trailer: { capacity: 15, pricePerKm: 2.5 },
      features: ['Low Cost', 'Flexible', 'Reliable'],
      avgDeliveryTime: '4-5 days',
    },
    {
      id: 5,
      name: 'AgroBots Transport',
      icon: '🤖',
      rating: 4.6,
      reviews: 789,
      vehicles: 110,
      truck: { capacity: 10, pricePerKm: 2.3 },
      trailer: { capacity: 22, pricePerKm: 3.5 },
      features: ['IoT Enabled', 'Automated Booking', 'Tech Support'],
      avgDeliveryTime: '2-3 days',
    },
    {
      id: 6,
      name: 'Rural Express',
      icon: '🏞️',
      rating: 4.4,
      reviews: 612,
      vehicles: 85,
      truck: { capacity: 9, pricePerKm: 1.8 },
      trailer: { capacity: 18, pricePerKm: 2.8 },
      features: ['Nationwide Coverage', 'Village Access', 'Affordable'],
      avgDeliveryTime: '3-5 days',
    },
  ], []);

  const filteredProviders = transportProviders.filter(provider =>
    provider.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const calculateDistance = () => {
    if (!pickupCoords || !dropCoords) return 0;

    const [lat1, lon1] = pickupCoords;
    const [lat2, lon2] = dropCoords;

    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const earthRadiusKm = 6371;

    return Math.round(earthRadiusKm * c);
  };

  useEffect(() => {
    let cancelled = false;

    const resolveCoords = async () => {
      const [pickup, drop] = await Promise.all([
        geocodeLocation(pickupLocation),
        geocodeLocation(dropLocation),
      ]);

      if (!cancelled) {
        setPickupCoords(pickup);
        setDropCoords(drop);
      }
    };

    resolveCoords();

    return () => {
      cancelled = true;
    };
  }, [pickupLocation, dropLocation, geocodeLocation]);

  const distance = calculateDistance();
  const fallbackPath = pickupCoords && dropCoords ? [pickupCoords, dropCoords] : [];
  const mapRoutePath = routePath.length >= 2 ? routePath : fallbackPath;
  const displayedDistance = routeDistanceKm > 0 ? routeDistanceKm : distance;
  const mapCenter = pickupCoords && dropCoords
    ? [
      (pickupCoords[0] + dropCoords[0]) / 2,
      (pickupCoords[1] + dropCoords[1]) / 2,
    ]
    : [20, 77];
  const mapZoom = pickupCoords && dropCoords ? 6 : 5;

  const parseDeliveryDays = (text = '') => {
    const nums = String(text).match(/\d+/g);
    if (!nums || nums.length === 0) return 3;
    if (nums.length === 1) return Number(nums[0]);
    return (Number(nums[0]) + Number(nums[1])) / 2;
  };

  const routeAnalysis = useMemo(() => {
    if (!pickupLocation || !dropLocation || displayedDistance <= 0) return null;

    const options = transportProviders.map((provider) => ({
      name: provider.name,
      rating: provider.rating,
      cost: Math.round(displayedDistance * provider.truck.pricePerKm),
      etaHours: routeDurationMin > 0 ? routeDurationMin / 60 : parseDeliveryDays(provider.avgDeliveryTime) * 24,
    }));

    const cheapest = [...options].sort((a, b) => a.cost - b.cost)[0];
    const fastest = [...options].sort((a, b) => a.etaHours - b.etaHours)[0];
    const reliable = [...options].sort((a, b) => b.rating - a.rating)[0];
    const recommended =
      routePriority === 'economy'
        ? cheapest
        : routePriority === 'speed'
          ? fastest
          : reliable;

    const fuelLiters = Math.max(Math.round((displayedDistance / 4.8) * 10) / 10, 1);
    const tollEstimate = Number(routeIntel?.toll_estimate ?? Math.round(displayedDistance * 1.55));
    const riskScore = Number(routeIntel?.risk_score ?? Math.min(100, Math.round((displayedDistance > 1000 ? 66 : displayedDistance > 600 ? 50 : 34) + (routeError ? 10 : 0))));

    return {
      recommended,
      cheapest,
      fastest,
      fuelLiters,
      tollEstimate,
      riskScore,
    };
  }, [pickupLocation, dropLocation, displayedDistance, routeDurationMin, routePriority, routeError, routeIntel, transportProviders]);

  useEffect(() => {
    localStorage.setItem('transport-map-provider', mapProvider);
  }, [mapProvider]);

  useEffect(() => {
    const fetchRealRoute = async () => {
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

        const latLngPath = coordinates.map(([lng, lat]) => [lat, lng]);
        setRoutePath(latLngPath);
        setRouteDistanceKm(Math.round((Number(firstRoute.distance || 0) / 1000) * 10) / 10);
        setRouteDurationMin(Math.round(Number(firstRoute.duration || 0) / 60));
      } catch {
        setRoutePath([]);
        setRouteDistanceKm(0);
        setRouteDurationMin(0);
        setRouteError('Live road route unavailable, showing direct path.');
      } finally {
        setRouteLoading(false);
      }
    };

    fetchRealRoute();
  }, [pickupCoords, dropCoords]);

  useEffect(() => {
    const fetchRouteIntel = async () => {
      if (!pickupCoords || !dropCoords || displayedDistance <= 0) {
        setRouteIntel(null);
        return;
      }

      try {
        setRouteIntelLoading(true);
        const response = await getTransportRouteIntelligence({
          originLat: pickupCoords[0],
          originLng: pickupCoords[1],
          destinationLat: dropCoords[0],
          destinationLng: dropCoords[1],
          distanceKm: displayedDistance,
          vehicleType: formData.vehicleType,
        });
        setRouteIntel(response?.data || null);
      } catch {
        setRouteIntel(null);
      } finally {
        setRouteIntelLoading(false);
      }
    };

    fetchRouteIntel();
  }, [pickupCoords, dropCoords, displayedDistance, formData.vehicleType]);

  const handleSwapRoute = () => {
    if (!pickupLocation && !dropLocation) return;
    setPickupLocation(dropLocation);
    setDropLocation(pickupLocation);
  };

  const handleBooking = (provider) => {
    setSelectedProvider(provider);
    setShowBookingForm(true);
  };

  const handleSubmitBooking = () => {
    if (formData.quantity && selectedProvider && displayedDistance > 0) {
      const vehicle = formData.vehicleType === 'truck' ? selectedProvider.truck : selectedProvider.trailer;
      const totalCost = Math.round(displayedDistance * vehicle.pricePerKm);
      const newBooking = {
        id: bookings.length + 1,
        provider: selectedProvider.name,
        vehicleType: formData.vehicleType,
        from: pickupLocation,
        to: dropLocation,
        quantity: formData.quantity,
        distance: displayedDistance,
        totalCost,
        bookingDate: new Date().toLocaleDateString(),
        status: 'Confirmed',
        rate: totalCost / displayedDistance,
      };
      setBookings([newBooking, ...bookings]);
      setShowBookingForm(false);
      setFormData({ vehicleType: 'truck', quantity: '', commodity: 'tomato' });
    }
  };

  const handleOptimizeRoute = async () => {
    if (!pickupLocation || !dropLocation) return;
    try {
      setAiRouteLoading(true);
      const res = await optimizeTransportRoute(pickupLocation, dropLocation, {
        commodity: formData.commodity,
        weight: Number(formData.quantity || 0),
        language,
      });
      setAiRoutePlan(res?.data?.recommendation || '');
    } catch (err) {
      setAiRoutePlan(err?.response?.data?.detail || err?.message || 'AI optimization failed');
    } finally {
      setAiRouteLoading(false);
    }
  };

  const downloadRouteQuote = (provider) => {
    if (!provider || !pickupLocation || !dropLocation || displayedDistance <= 0) return;

    const quoteLines = [
      'AI Farmer Transport Route Quote',
      '--------------------------------',
      `Date: ${new Date().toLocaleString()}`,
      `Route: ${pickupLocation} -> ${dropLocation}`,
      `Distance: ${displayedDistance} km`,
      `Estimated Duration: ${routeDurationMin > 0 ? `${routeDurationMin} min` : 'Not available'}`,
      `Priority Mode: ${routePriority}`,
      `Selected Provider: ${provider.name}`,
      `Estimated Cost: INR ${Number(provider.cost || 0).toLocaleString('en-IN')}`,
      `Traffic Level: ${routeIntel?.traffic_level || 'NA'}`,
      `Traffic Factor: ${routeIntel?.traffic_factor || 'NA'}`,
      `Fuel Estimate: ${routeAnalysis?.fuelLiters ?? 'NA'} L`,
      `Toll Estimate: INR ${Number(routeAnalysis?.tollEstimate || 0).toLocaleString('en-IN')}`,
      `Risk Score: ${routeAnalysis?.riskScore ?? 'NA'}/100`,
      '',
      'System Notes:',
      routeError || 'Live route analysis available.',
    ];

    const fileContent = quoteLines.join('\n');
    const blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `route-quote-${pickupLocation.toLowerCase()}-${dropLocation.toLowerCase()}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const downloadRouteQuotePdf = (provider) => {
    if (!provider || !pickupLocation || !dropLocation || displayedDistance <= 0) return;

    const html = `
      <html>
        <head>
          <title>Route Quote PDF</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; }
            h1 { margin: 0 0 10px; }
            .muted { color: #475569; font-size: 12px; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; }
            td, th { border: 1px solid #cbd5e1; padding: 8px; font-size: 13px; text-align: left; }
            th { background: #f1f5f9; width: 35%; }
          </style>
        </head>
        <body>
          <h1>AI Farmer Transport Route Quote</h1>
          <p class="muted">Generated: ${new Date().toLocaleString()}</p>
          <table>
            <tr><th>Route</th><td>${pickupLocation} -> ${dropLocation}</td></tr>
            <tr><th>Distance</th><td>${displayedDistance} km</td></tr>
            <tr><th>ETA</th><td>${routeDurationMin > 0 ? `${routeDurationMin} min` : 'Not available'}</td></tr>
            <tr><th>Priority</th><td>${routePriority}</td></tr>
            <tr><th>Provider</th><td>${provider.name}</td></tr>
            <tr><th>Estimated Cost</th><td>INR ${Number(provider.cost || 0).toLocaleString('en-IN')}</td></tr>
            <tr><th>Traffic</th><td>${routeIntel?.traffic_level || 'NA'} (${routeIntel?.traffic_factor || 'NA'})</td></tr>
            <tr><th>Fuel Estimate</th><td>${routeAnalysis?.fuelLiters ?? 'NA'} L</td></tr>
            <tr><th>Toll Estimate</th><td>INR ${Number(routeAnalysis?.tollEstimate || 0).toLocaleString('en-IN')}</td></tr>
            <tr><th>Risk Score</th><td>${routeAnalysis?.riskScore ?? 'NA'}/100</td></tr>
          </table>
        </body>
      </html>
    `;

    const popup = window.open('', '_blank', 'width=900,height=700');
    if (!popup) return;
    popup.document.open();
    popup.document.write(html);
    popup.document.close();
    popup.focus();
    popup.print();
  };

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white py-16 rounded-3xl shadow-2xl">
        <div className="container mx-auto px-6">
          <div className="flex items-center justify-between">
            <div className="w-full lg:w-2/3">
              <h1 className="text-5xl font-extrabold mb-4">🚚 {t.title}</h1>
              <p className="text-lg text-cyan-100">
                {t.subtitle} Door-to-door delivery with real-time tracking and insurance.
              </p>
            </div>
            <div className="hidden lg:block text-8xl">📍</div>
          </div>
        </div>
      </section>

      {/* Location & Route Selector */}
      <section className="container mx-auto px-6">
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">{t.plan}</h2>
          <div className="mb-4 flex flex-wrap gap-2">
            <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden mr-1">
              <button
                type="button"
                onClick={() => setLocationInputMode('manual')}
                className={`px-3 py-1.5 text-xs font-semibold ${locationInputMode === 'manual' ? 'bg-teal-700 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}`}
              >
                {t.manualMode}
              </button>
              <button
                type="button"
                onClick={() => setLocationInputMode('preset')}
                className={`px-3 py-1.5 text-xs font-semibold ${locationInputMode === 'preset' ? 'bg-teal-700 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}`}
              >
                {t.presetMode}
              </button>
            </div>
            {quickRoutes.map((item) => (
              <button
                key={`${item.from}-${item.to}`}
                type="button"
                onClick={() => {
                  setLocationInputMode('preset');
                  setPickupLocation(item.from);
                  setDropLocation(item.to);
                }}
                className="rounded-full border border-teal-300 bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-cyan-100"
              >
                {item.from} -> {item.to}
              </button>
            ))}
          </div>
          {locationInputMode === 'manual' && (
            <p className="mb-3 text-xs text-slate-600">{t.manualHint}</p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">{t.pickup}</label>
              {locationInputMode === 'manual' ? (
                <>
                  <input
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    placeholder={t.selectPickup}
                    list="transport-location-options"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </>
              ) : (
                <select
                  value={pickupLocation}
                  onChange={(e) => setPickupLocation(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">{t.selectPickup}</option>
                  {locations.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">{t.drop}</label>
              {locationInputMode === 'manual' ? (
                <>
                  <input
                    value={dropLocation}
                    onChange={(e) => setDropLocation(e.target.value)}
                    placeholder={t.selectDrop}
                    list="transport-location-options"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <datalist id="transport-location-options">
                    {locations.map((loc) => (
                      <option key={loc} value={loc} />
                    ))}
                  </datalist>
                </>
              ) : (
                <select
                  value={dropLocation}
                  onChange={(e) => setDropLocation(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">{t.selectDrop}</option>
                  {locations.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              )}
            </div>
          </div>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSwapRoute}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Swap Route
            </button>
            <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden">
              {[
                { id: 'balanced', label: 'Balanced' },
                { id: 'economy', label: 'Economy' },
                { id: 'speed', label: 'Fastest' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setRoutePriority(mode.id)}
                  className={`px-3 py-2 text-xs font-semibold ${routePriority === mode.id ? 'bg-teal-700 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {displayedDistance > 0 && (
            <div className="bg-cyan-50 p-4 rounded-lg border-l-4 border-cyan-600">
              <p className="text-lg font-bold text-gray-800">
                🗺️ {t.distance}: <span className="text-teal-600">{displayedDistance} km</span>
              </p>
              <p className="text-sm text-gray-600 mt-1">
                {t.route} {pickupLocation} {t.to} {dropLocation}
              </p>
              <p className="text-xs text-gray-600 mt-1">
                {routeLoading
                  ? 'Fetching live drivable route...'
                  : routeDurationMin > 0
                    ? `Estimated travel time: ${routeDurationMin} min`
                    : 'Estimated travel time unavailable'}
              </p>
              {routeIntelLoading ? <p className="text-xs text-slate-600 mt-1">Loading live traffic/toll intelligence...</p> : null}
              {routeIntel ? (
                <p className="text-xs text-slate-700 mt-1">
                  Traffic: <span className="font-semibold">{routeIntel.traffic_level}</span> | Toll: <span className="font-semibold">₹{Number(routeIntel.toll_estimate || 0).toLocaleString('en-IN')}</span>
                </p>
              ) : null}
              {routeError ? <p className="text-xs text-amber-700 mt-1">{routeError}</p> : null}
              {routeAnalysis && (
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                  <div className="rounded-lg bg-white p-3 border border-cyan-100">
                    <p className="text-xs text-gray-500">Recommended</p>
                    <p className="text-sm font-bold text-slate-900 mt-1">{routeAnalysis.recommended?.name}</p>
                    <p className="text-xs text-teal-700 mt-1">₹{routeAnalysis.recommended?.cost?.toLocaleString('en-IN')}</p>
                  </div>
                  <div className="rounded-lg bg-white p-3 border border-cyan-100">
                    <p className="text-xs text-gray-500">Fuel Estimate</p>
                    <p className="text-sm font-bold text-slate-900 mt-1">{routeAnalysis.fuelLiters} L</p>
                    <p className="text-xs text-slate-500 mt-1">Truck only</p>
                  </div>
                  <div className="rounded-lg bg-white p-3 border border-cyan-100">
                    <p className="text-xs text-gray-500">Toll Estimate</p>
                    <p className="text-sm font-bold text-slate-900 mt-1">₹{routeAnalysis.tollEstimate.toLocaleString('en-IN')}</p>
                    <p className="text-xs text-slate-500 mt-1">Approx highway toll</p>
                  </div>
                  <div className="rounded-lg bg-white p-3 border border-cyan-100">
                    <p className="text-xs text-gray-500">Risk Score</p>
                    <p className={`text-sm font-bold mt-1 ${routeAnalysis.riskScore > 65 ? 'text-red-600' : routeAnalysis.riskScore > 45 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {routeAnalysis.riskScore}/100
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Distance + route stability</p>
                  </div>
                </div>
              )}
              {routeAnalysis?.recommended && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => downloadRouteQuote(routeAnalysis.recommended)}
                    className="rounded-lg border border-teal-300 bg-white px-4 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                  >
                    Download Route Quote (TXT)
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadRouteQuotePdf(routeAnalysis.recommended)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Download Route Quote (PDF)
                  </button>
                </div>
              )}
              <button
                onClick={handleOptimizeRoute}
                disabled={aiRouteLoading}
                className="mt-3 bg-teal-700 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-teal-800 transition disabled:opacity-70"
              >
                {aiRouteLoading
                  ? (language === 'hi' ? '🤖 अनुकूलन जारी...' : '🤖 Optimizing...')
                  : (language === 'hi' ? '🤖 AI रूट ऑप्टिमाइज़' : '🤖 AI Optimize Route')}
              </button>
              {aiRoutePlan && (
                <div className="mt-3 rounded-lg border border-teal-200 bg-cyan-50 p-3 text-sm text-gray-700 whitespace-pre-line">
                  {aiRoutePlan}
                </div>
              )}
              {routeAnalysis && (
                <p className="mt-2 text-xs text-slate-500">
                  Cheapest: {routeAnalysis.cheapest?.name} | Fastest: {routeAnalysis.fastest?.name}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Route Map */}
      {(pickupLocation || dropLocation) && (
        <section className="container mx-auto px-6">
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-cyan-800 text-white p-6">
              <h3 className="text-2xl font-bold">🗺️ Route Visualization</h3>
              <p className="text-cyan-100 mt-2">
                {pickupLocation && dropLocation
                  ? `Route from ${pickupLocation} to ${dropLocation}`
                  : 'Select locations to see route'
                }
              </p>
            </div>
            <div className="p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-gray-700">
                  <span className="font-semibold">Map Provider:</span> {mapProvider === 'mapbox' ? 'Mapbox' : 'OpenStreetMap'}
                </div>
                <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden">
                  <button
                    onClick={() => setMapProvider('openstreetmap')}
                    className={`px-3 py-1.5 text-xs font-semibold ${mapProvider === 'openstreetmap' ? 'bg-teal-700 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}`}
                  >
                    OpenStreetMap
                  </button>
                  <button
                    onClick={() => setMapProvider('mapbox')}
                    className={`px-3 py-1.5 text-xs font-semibold border-l border-slate-300 ${mapProvider === 'mapbox' ? 'bg-teal-700 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}`}
                  >
                    Mapbox
                  </button>
                </div>
              </div>
              <MapComponent
                center={mapCenter}
                zoom={mapZoom}
                height="400px"
                mapService={mapProvider}
                markers={[
                  pickupLocation && {
                    position: pickupCoords,
                    popup: `<div class="p-2"><h4 class="font-bold">📍 Pickup: ${pickupLocation}</h4></div>`
                  },
                  dropLocation && {
                    position: dropCoords,
                    popup: `<div class="p-2"><h4 class="font-bold">🎯 Drop: ${dropLocation}</h4></div>`
                  }
                ].filter(Boolean)}
                pathCoordinates={mapRoutePath}
              />
            </div>
          </div>
        </section>
      )}

      {/* Search Providers */}
      <section className="container mx-auto px-6">
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
          <label className="block text-sm font-bold text-gray-700 mb-3">Search Transport Providers</label>
          <input
            type="text"
            placeholder="Search 'FastFreight', 'Budget', 'Premium'..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
          />
        </div>
      </section>

      {/* Transport Provider Cards */}
      <section className="container mx-auto px-6">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">Available Providers ({filteredProviders.length})</h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredProviders.map(provider => (
            <div
              key={provider.id}
              className="bg-white rounded-lg shadow-lg hover:shadow-xl transition transform hover:scale-105 overflow-hidden border border-gray-200"
            >
              <div className="bg-gradient-to-r from-slate-900 via-teal-800 to-cyan-700 text-white p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <div className="text-5xl mb-2">{provider.icon}</div>
                    <h3 className="text-xl font-bold">{provider.name}</h3>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center space-x-1">
                      <span className="text-yellow-300">★</span>
                      <span className="font-bold">{provider.rating}</span>
                    </div>
                    <p className="text-xs text-cyan-100">({provider.reviews} reviews)</p>
                  </div>
                </div>
                <p className="text-cyan-100">Available: {provider.vehicles} vehicles</p>
              </div>

              <div className="p-4 space-y-4">
                {/* Vehicle Types */}
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-gray-600">Vehicle Options</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-cyan-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600">🚚 Truck</p>
                      <p className="font-bold text-teal-600">{provider.truck.capacity} qt</p>
                      <p className="text-xs text-gray-600">₹{provider.truck.pricePerKm}/km</p>
                    </div>
                    <div className="bg-emerald-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600">🚛 Trailer</p>
                      <p className="font-bold text-emerald-600">{provider.trailer.capacity} qt</p>
                      <p className="text-xs text-gray-600">₹{provider.trailer.pricePerKm}/km</p>
                    </div>
                  </div>
                </div>

                {/* Features */}
                <div>
                  <p className="text-xs font-semibold text-gray-600 mb-2">Features</p>
                  <div className="space-y-1">
                    {provider.features.map((feature, idx) => (
                      <p key={idx} className="text-xs text-gray-600">✓ {feature}</p>
                    ))}
                  </div>
                </div>

                {/* Delivery Time */}
                <div className="bg-emerald-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-600">Avg. Delivery Time</p>
                  <p className="font-bold text-emerald-600">{provider.avgDeliveryTime}</p>
                </div>

                {/* Cost Calculator */}
                {displayedDistance > 0 && (
                  <div className="border-t border-gray-200 pt-3">
                    <p className="text-xs text-gray-600 mb-2">Estimated Cost (Truck)</p>
                    <p className="text-2xl font-bold text-teal-600">
                      ₹{Math.round(displayedDistance * provider.truck.pricePerKm)}
                    </p>
                    <p className="text-xs text-gray-500">For {displayedDistance} km</p>
                  </div>
                )}

                {/* Book Button */}
                <button
                  onClick={() => handleBooking(provider)}
                  disabled={displayedDistance === 0}
                  className={`w-full py-2 rounded-lg font-bold transition ${
                    displayedDistance === 0
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-slate-900 to-teal-700 hover:from-slate-800 hover:to-teal-600 text-white shadow-md'
                  }`}
                >
                  {displayedDistance === 0 ? 'Select Route First' : 'Book Transport'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Special Offers */}
      <section className="container mx-auto px-6">
        <div className="bg-gradient-to-r from-cyan-50 to-teal-50 p-8 rounded-lg border-2 border-cyan-200">
          <h3 className="text-2xl font-bold text-gray-800 mb-4">🎁 Special Transport Offers</h3>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-lg shadow">
              <p className="font-semibold text-teal-700">📦 Bulk Shipment</p>
              <p className="text-sm text-gray-600 mt-1">15% discount on 20+ quintals</p>
              <p className="text-2xl font-bold text-teal-600 mt-2">Save 15%</p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow">
              <p className="font-semibold text-emerald-700">🔄 Regular Route</p>
              <p className="text-sm text-gray-600 mt-1">20% off for recurring bookings</p>
              <p className="text-2xl font-bold text-emerald-600 mt-2">Save 20%</p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow">
              <p className="font-semibold text-teal-700">🎯 Seasonal Deal</p>
              <p className="text-sm text-gray-600 mt-1">30% off during harvest season</p>
              <p className="text-2xl font-bold text-teal-600 mt-2">Save 30%</p>
            </div>
          </div>
        </div>
      </section>

      {/* Detailed Comparison Table */}
      <section className="container mx-auto px-6">
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white p-6">
            <h3 className="text-2xl font-bold">📊 Provider Comparison</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-100 border-b-2 border-gray-300">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold text-gray-700">Provider</th>
                  <th className="px-6 py-4 text-center font-semibold text-gray-700">Truck (Qty)</th>
                  <th className="px-6 py-4 text-center font-semibold text-gray-700">Truck ₹/km</th>
                  <th className="px-6 py-4 text-center font-semibold text-gray-700">Rating</th>
                  <th className="px-6 py-4 text-center font-semibold text-gray-700">Delivery</th>
                </tr>
              </thead>
              <tbody>
                {filteredProviders.map((provider, idx) => (
                  <tr key={idx} className={`border-b ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-cyan-50 transition`}>
                    <td className="px-6 py-4 font-semibold text-gray-800">{provider.icon} {provider.name}</td>
                    <td className="px-6 py-4 text-center text-gray-800">{provider.truck.capacity} qt</td>
                    <td className="px-6 py-4 text-center font-bold text-teal-600">₹{provider.truck.pricePerKm}</td>
                    <td className="px-6 py-4 text-center font-semibold text-yellow-600">
                      ★ {provider.rating}
                    </td>
                    <td className="px-6 py-4 text-center text-gray-600">{provider.avgDeliveryTime}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Transport Tips */}
      <section className="container mx-auto px-6">
        <div className="bg-cyan-50 p-8 rounded-lg border-l-4 border-cyan-600">
          <h3 className="text-2xl font-bold text-gray-800 mb-4">💡 Transport Tips & Best Practices</h3>
          <div className="grid md:grid-cols-2 gap-4 text-gray-700">
            <p>✓ Book transport 2-3 days in advance during peak season</p>
            <p>✓ Ensure proper packaging to prevent damage during transit</p>
            <p>✓ Get insurance coverage for your shipment for protection</p>
            <p>✓ Check vehicle cleanliness and condition before loading</p>
            <p>✓ Keep tracking number handy for real-time monitoring</p>
            <p>✓ Verify pickup point and drop location before confirmation</p>
          </div>
        </div>
      </section>

      {/* Your Bookings */}
      {bookings.length > 0 && (
        <section className="container mx-auto px-6">
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white p-6">
              <h3 className="text-2xl font-bold">✅ Your Active Bookings ({bookings.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-100 border-b-2 border-gray-300">
                  <tr>
                    <th className="px-6 py-4 text-left font-semibold text-gray-700">Provider</th>
                    <th className="px-6 py-4 text-left font-semibold text-gray-700">Route</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-700">Distance</th>
                    <th className="px-6 py-4 text-right font-semibold text-gray-700">Cost</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((booking, idx) => (
                    <tr key={idx} className={`border-b ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                      <td className="px-6 py-4 font-semibold text-gray-800">{booking.provider}</td>
                      <td className="px-6 py-4 text-gray-600">{booking.from} → {booking.to}</td>
                      <td className="px-6 py-4 text-center text-gray-600">{booking.distance} km</td>
                      <td className="px-6 py-4 text-right font-bold text-teal-600 text-lg">₹{booking.totalCost}</td>
                      <td className="px-6 py-4 text-center">
                        <span className="inline-block px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-semibold">
                          {booking.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Booking Modal */}
      {showBookingForm && selectedProvider && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Book {selectedProvider.name}</h2>
            <p className="text-gray-600 mb-6">
              🚚 {pickupLocation} → {dropLocation} ({distance} km)
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Vehicle Type</label>
                <div className="grid grid-cols-2 gap-3">
                  {['truck', 'trailer'].map(type => (
                    <button
                      key={type}
                      onClick={() => setFormData({ ...formData, vehicleType: type })}
                      className={`p-3 rounded-lg border-2 transition ${
                        formData.vehicleType === type
                          ? 'border-teal-600 bg-cyan-50 text-teal-700 font-semibold'
                          : 'border-gray-300 bg-white hover:border-teal-400'
                      }`}
                    >
                      {type === 'truck' ? '🚚 Truck' : '🚛 Trailer'}
                      <p className="text-xs">
                        {type === 'truck' ? selectedProvider.truck.capacity : selectedProvider.trailer.capacity} qt
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Quantity (Quintals)</label>
                <input
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Enter quantity"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Commodity Type</label>
                <select
                  value={formData.commodity}
                  onChange={(e) => setFormData({ ...formData, commodity: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="tomato">Tomato</option>
                  <option value="potato">Potato</option>
                  <option value="onion">Onion</option>
                  <option value="wheat">Wheat</option>
                  <option value="rice">Rice</option>
                </select>
              </div>

              {formData.quantity && (
                <div className="bg-cyan-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">Estimated Cost</p>
                  <p className="text-3xl font-bold text-teal-600">
                    ₹{Math.round(distance * (formData.vehicleType === 'truck' ? selectedProvider.truck.pricePerKm : selectedProvider.trailer.pricePerKm))}
                  </p>
                  <p className="text-xs text-gray-600 mt-2">
                    {distance} km × ₹{formData.vehicleType === 'truck' ? selectedProvider.truck.pricePerKm : selectedProvider.trailer.pricePerKm}
                  </p>
                </div>
              )}

              <div className="flex space-x-3 pt-4">
                <button
                  onClick={() => setShowBookingForm(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmitBooking}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-slate-900 to-teal-700 text-white rounded-lg font-semibold hover:from-slate-800 hover:to-teal-600 transition"
                >
                  Confirm Booking
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Transport;
