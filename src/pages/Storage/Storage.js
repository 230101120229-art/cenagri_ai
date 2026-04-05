import { useMemo, useState } from 'react';
import MapComponent from '../../components/MapComponent/MapComponent';
import useAppLanguage from '../../hooks/useAppLanguage';
import { getStorageCapacityForecast } from '../../services/api';

const Storage = () => {
  const language = useAppLanguage();
  const t = {
    en: {
      title: 'Safe Storage Solutions',
      subtitle: 'Secure your harvest with temperature-controlled warehouses across India.',
      searchLabel: 'Search Warehouse or Location',
      searchPlaceholder: "Search 'Pune', 'Cold Storage', 'Mumbai'...",
      available: 'Available Warehouses',
      bookStorage: 'Book Storage'
    },
    hi: {
      title: 'भंडारण समाधान',
      subtitle: 'भारत भर में तापमान नियंत्रित वेयरहाउस के साथ अपनी फसल सुरक्षित रखें।',
      searchLabel: 'वेयरहाउस या स्थान खोजें',
      searchPlaceholder: "'Pune', 'Cold Storage', 'Mumbai' खोजें...",
      available: 'उपलब्ध वेयरहाउस',
      bookStorage: 'भंडारण बुक करें'
    }
  }[language] || {
    title: 'Safe Storage Solutions',
    subtitle: 'Secure your harvest with temperature-controlled warehouses across India.',
    searchLabel: 'Search Warehouse or Location',
    searchPlaceholder: "Search 'Pune', 'Cold Storage', 'Mumbai'...",
    available: 'Available Warehouses',
    bookStorage: 'Book Storage'
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWarehouse, setSelectedWarehouse] = useState(null);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [forecastQty, setForecastQty] = useState('100');
  const [aiForecast, setAiForecast] = useState(null);
  const [aiForecastLoading, setAiForecastLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationInfo, setLocationInfo] = useState(null);
  const [locationMessage, setLocationMessage] = useState('');
  const [formData, setFormData] = useState({
    quantity: '',
    duration: '30',
    commodity: 'tomato',
  });

  const warehouses = useMemo(() => [
    {
      id: 1,
      name: 'Premium Cold Storage',
      location: 'Pune',
      coordinates: [18.5204, 73.8567], // Pune coordinates
      icon: '🏢',
      capacity: 500,
      available: 450,
      pricePerDay: 500,
      pricePerQuintal: 80,
      facilities: ['Temperature Control', 'Humidity Monitor', '24/7 Security'],
      rating: 4.8,
      reviews: 234,
    },
    {
      id: 2,
      name: 'Green Warehouse',
      location: 'Nashik',
      coordinates: [19.9975, 73.7898], // Nashik coordinates
      icon: '🌾',
      capacity: 300,
      available: 200,
      pricePerDay: 450,
      pricePerQuintal: 70,
      facilities: ['Climate Control', '24/7 Surveillance', 'Insurance Coverage'],
      rating: 4.6,
      reviews: 156,
    },
    {
      id: 3,
      name: 'Metro Storage Hub',
      location: 'Mumbai',
      coordinates: [19.0760, 72.8777], // Mumbai coordinates
      icon: '🏗️',
      capacity: 800,
      available: 650,
      pricePerDay: 600,
      pricePerQuintal: 95,
      facilities: ['Premium Climate', 'Pest Control', 'Logistics Support'],
      rating: 4.9,
      reviews: 428,
    },
    {
      id: 4,
      name: 'Rural Store',
      location: 'Karnataka',
      coordinates: [15.3173, 75.7139], // Karnataka (approximate center)
      icon: '🏭',
      capacity: 200,
      available: 180,
      pricePerDay: 350,
      pricePerQuintal: 55,
      facilities: ['Basic Storage', 'Good Ventilation', 'Affordable'],
      rating: 4.4,
      reviews: 89,
    },
    {
      id: 5,
      name: 'State Warehouse',
      location: 'Punjab',
      coordinates: [31.1471, 75.3412], // Punjab (approximate center)
      icon: '🏛️',
      capacity: 1000,
      available: 800,
      pricePerDay: 400,
      pricePerQuintal: 65,
      facilities: ['Government Approved', 'Bulk Storage', 'Quality Assured'],
      rating: 4.7,
      reviews: 512,
    },
    {
      id: 6,
      name: 'Tech Storage',
      location: 'Bangalore',
      coordinates: [12.9716, 77.5946], // Bangalore coordinates
      icon: '📦',
      capacity: 400,
      available: 350,
      pricePerDay: 550,
      pricePerQuintal: 85,
      facilities: ['Smart Sensors', 'App Tracking', 'IoT Enabled'],
      rating: 4.5,
      reviews: 198,
    },
  ], []);

  const filteredWarehouses = warehouses.filter(wh =>
    wh.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    wh.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
    const toRad = (value) => (value * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const nearestWarehouses = useMemo(() => {
    if (!locationInfo?.lat || !locationInfo?.lng) return [];

    return filteredWarehouses
      .map((warehouse) => {
        const [wLat, wLng] = warehouse.coordinates;
        const distanceKm = calculateDistanceKm(locationInfo.lat, locationInfo.lng, wLat, wLng);
        return {
          ...warehouse,
          distanceKm: Number(distanceKm.toFixed(1)),
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 3);
  }, [filteredWarehouses, locationInfo]);

  const nearestWarehousesFromAll = useMemo(() => {
    if (!locationInfo?.lat || !locationInfo?.lng) return [];

    return warehouses
      .map((warehouse) => {
        const [wLat, wLng] = warehouse.coordinates;
        const distanceKm = calculateDistanceKm(locationInfo.lat, locationInfo.lng, wLat, wLng);
        return {
          ...warehouse,
          distanceKm: Number(distanceKm.toFixed(1)),
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 5);
  }, [locationInfo, warehouses]);

  const mapMarkers = useMemo(() => {
    const warehouseSet = locationInfo?.lat && locationInfo?.lng
      ? nearestWarehousesFromAll
      : filteredWarehouses;

    const warehouseMarkers = warehouseSet.map((warehouse) => ({
      position: warehouse.coordinates,
      popup: `
        <div class="p-2">
          <h4 class="font-bold text-lg">${warehouse.icon} ${warehouse.name}</h4>
          <p class="text-sm text-gray-600">📍 ${warehouse.location}</p>
          <p class="text-sm">Capacity: ${warehouse.available}/${warehouse.capacity} qt</p>
          <p class="text-sm font-semibold text-teal-700">₹${warehouse.pricePerQuintal}/quintal</p>
          <p class="text-sm">⭐ ${warehouse.rating} (${warehouse.reviews} reviews)</p>
          ${warehouse.distanceKm ? `<p class="text-sm font-semibold text-emerald-700">~${warehouse.distanceKm} km</p>` : ''}
        </div>
      `,
    }));

    if (!locationInfo?.lat || !locationInfo?.lng) return warehouseMarkers;

    const userMarker = {
      position: [locationInfo.lat, locationInfo.lng],
      popup: `
        <div class="p-2">
          <h4 class="font-bold text-lg">📍 Your Live Location</h4>
          <p class="text-sm text-gray-600">${locationInfo.label || `${locationInfo.lat.toFixed(4)}, ${locationInfo.lng.toFixed(4)}`}</p>
          ${locationInfo?.accuracy ? `<p class="text-sm">Accuracy: ±${Math.round(locationInfo.accuracy)}m</p>` : ''}
        </div>
      `,
    };

    return [userMarker, ...warehouseMarkers];
  }, [filteredWarehouses, locationInfo, nearestWarehousesFromAll]);

  const displayWarehouses = useMemo(() => {
    if (locationInfo?.lat && locationInfo?.lng && nearestWarehousesFromAll.length > 0) {
      return nearestWarehousesFromAll;
    }
    return filteredWarehouses;
  }, [filteredWarehouses, locationInfo, nearestWarehousesFromAll]);

  const handleBooking = (warehouse) => {
    setSelectedWarehouse(warehouse);
    setShowBookingForm(true);
  };

  const handleSubmitBooking = () => {
    if (formData.quantity && selectedWarehouse) {
      const totalCost = selectedWarehouse.pricePerQuintal * parseInt(formData.quantity);
      const newBooking = {
        id: bookings.length + 1,
        warehouse: selectedWarehouse.name,
        location: selectedWarehouse.location,
        quantity: formData.quantity,
        duration: formData.duration,
        commodity: formData.commodity,
        totalCost,
        bookingDate: new Date().toLocaleDateString(),
        status: 'Confirmed',
      };
      setBookings([newBooking, ...bookings]);
      setShowBookingForm(false);
      setFormData({ quantity: '', duration: '30', commodity: 'tomato' });
    }
  };

  const handleAIForecast = async () => {
    try {
      setAiForecastLoading(true);
      const crop = formData.commodity || 'tomato';
      const res = await getStorageCapacityForecast(crop, {
        quantity: Number(forecastQty || 0),
        season: 'current',
        language,
      });
      setAiForecast(res?.data || null);
    } catch (err) {
      setAiForecast({ recommendation: err?.response?.data?.detail || err?.message || 'AI forecast failed' });
    } finally {
      setAiForecastLoading(false);
    }
  };

  const reverseGeocode = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=12&addressdetails=1`
      );
      if (!response.ok) return null;
      const data = await response.json();
      const addr = data?.address || {};
      const cityLike = addr.city || addr.town || addr.village || addr.county || addr.state_district || '';
      const stateLike = addr.state || '';
      return {
        label: data?.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        cityLike,
        stateLike,
      };
    } catch (_err) {
      return {
        label: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        cityLike: '',
        stateLike: '',
      };
    }
  };

  const mapGeolocationError = (error) => {
    const code = error?.code;
    if (code === 1) return 'Location permission denied. Allow it in your browser settings.';
    if (code === 2) return 'Location unavailable. Check GPS or network and try again.';
    if (code === 3) return 'Location request timed out. Please try again.';
    return error?.message || 'Unable to detect location right now.';
  };

  const handleUseLiveLocation = async () => {
    if (!window.isSecureContext && window.location.hostname !== 'localhost') {
      setLocationMessage('Live location works only on HTTPS (or localhost). Open the secure site and try again.');
      return;
    }

    if (!navigator.geolocation) {
      setLocationMessage('Geolocation is not supported in this browser.');
      return;
    }

    setLocating(true);
    setLocationMessage('');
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
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
        throw new Error('Invalid location coordinates received. Please try again.');
      }
      const geo = await reverseGeocode(lat, lng);
      const label = geo?.label || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      const smartFilter = [geo?.cityLike, geo?.stateLike].filter(Boolean).join(' ').trim();

      setLocationInfo({ lat, lng, accuracy, label });
      if (smartFilter) {
        setSearchTerm(smartFilter);
      }
      setLocationMessage(
        smartFilter
          ? `Current location detected. Nearby search set to: ${smartFilter}`
          : (label.includes(',') && !label.includes('India')
            ? 'Current coordinates detected. Exact address details are limited right now.'
            : 'Current location detected successfully.')
      );
    } catch (err) {
      setLocationMessage(mapGeolocationError(err));
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className="min-h-screen space-y-6 bg-[radial-gradient(circle_at_top_right,_rgba(45,212,191,0.18),_transparent_34%),radial-gradient(circle_at_top_left,_rgba(250,204,21,0.18),_transparent_28%),linear-gradient(180deg,#f8fafc_0%,#ecfeff_45%,#f8fafc_100%)] p-4 sm:p-6 lg:p-8">
      <section className="relative overflow-hidden rounded-[32px] bg-[linear-gradient(120deg,#052e16_0%,#115e59_38%,#0f766e_100%)] p-6 text-white shadow-[0_26px_60px_rgba(5,46,22,0.35)] sm:p-8">
        <div className="absolute -right-12 -top-10 h-44 w-44 rounded-full bg-emerald-300/25 blur-3xl" />
        <div className="absolute -left-10 bottom-0 h-36 w-36 rounded-full bg-cyan-300/20 blur-3xl" />
        <div className="relative grid items-end gap-6 lg:grid-cols-[1.25fr,0.75fr]">
          <div>
            <p className="text-xs uppercase tracking-[0.34em] text-emerald-100">Safe Storage Solutions</p>
            <h1 className="mt-3 text-3xl font-black leading-tight sm:text-5xl">Secure your harvest with temperature-controlled warehouses across India.</h1>
            <p className="mt-3 max-w-2xl text-sm text-cyan-50 sm:text-base">Protect your crops and maximize profits with verified storage partners and AI-backed planning.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/20 bg-white/10 p-3 backdrop-blur-sm">
              <p className="text-xs text-cyan-100">Available</p>
              <p className="text-2xl font-black">{displayWarehouses.length}</p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/10 p-3 backdrop-blur-sm">
              <p className="text-xs text-cyan-100">My Bookings</p>
              <p className="text-2xl font-black">{bookings.length}</p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/10 p-3 backdrop-blur-sm">
              <p className="text-xs text-cyan-100">AI Qty</p>
              <p className="text-2xl font-black">{forecastQty || 0}</p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/10 p-3 backdrop-blur-sm">
              <p className="text-xs text-cyan-100">Live Loc</p>
              <p className="text-sm font-semibold">{locationInfo?.label ? 'Enabled' : 'Not set'}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="sticky top-4 z-20 rounded-3xl border border-slate-200 bg-white/95 p-4 shadow-[0_16px_36px_rgba(15,23,42,0.09)] backdrop-blur sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1.2fr,220px,190px,auto]">
          <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
            <span className="font-semibold text-slate-500">{t.searchLabel}</span>
            <input
              type="text"
              placeholder={t.searchPlaceholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full min-w-0 bg-transparent outline-none"
            />
          </label>

          <input
            type="number"
            value={forecastQty}
            onChange={(e) => setForecastQty(e.target.value)}
            className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-700 outline-none"
            placeholder="Forecast qty (qt)"
          />

          <button
            onClick={handleAIForecast}
            disabled={aiForecastLoading}
            className="rounded-2xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-70"
          >
            {aiForecastLoading
              ? (language === 'hi' ? '🤖 पूर्वानुमान...' : '🤖 Forecasting...')
              : (language === 'hi' ? '🤖 AI क्षमता पूर्वानुमान' : '🤖 AI Capacity Forecast')}
          </button>

          <button
            type="button"
            onClick={handleUseLiveLocation}
            disabled={locating}
            className="rounded-2xl border border-slate-200 bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-70"
          >
            {locating ? 'Detecting...' : '📍 Use Live Location'}
          </button>
        </div>

        {(aiForecast?.estimated_required_capacity || aiForecast?.recommendation || locationMessage) && (
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {aiForecast?.estimated_required_capacity ? (
              <div className="rounded-xl border border-teal-200 bg-cyan-50 px-3 py-2 text-sm text-slate-700">
                {language === 'hi' ? 'आवश्यक क्षमता' : 'Required Capacity'}: {aiForecast.estimated_required_capacity} {aiForecast.unit || 'quintal'}
              </div>
            ) : <div />}
            {locationMessage ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{locationMessage}</div>
            ) : null}
            {aiForecast?.recommendation ? (
              <div className="md:col-span-2 rounded-xl border border-cyan-200 bg-cyan-50 p-3 text-sm text-slate-700 whitespace-pre-line">{aiForecast.recommendation}</div>
            ) : null}
          </div>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { title: 'Temperature Control', detail: 'Sensitive crops ke liye stable cold chain monitoring.' },
          { title: 'Humidity Monitor', detail: 'Moisture risk reduce karke quality safe rakho.' },
          { title: '24/7 Security', detail: 'Round-the-clock surveillance and guarded facilities.' },
          { title: 'AI Capacity Forecast', detail: 'Quantity ke hisab se smarter storage planning.' },
        ].map((feature) => (
          <article key={feature.title} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-bold text-slate-900">{feature.title}</p>
            <p className="mt-1 text-xs text-slate-600">{feature.detail}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.25fr,0.75fr]">
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-black text-slate-900">{t.available} ({displayWarehouses.length})</h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {displayWarehouses.map((warehouse) => {
              const capacityPercent = ((warehouse.capacity - warehouse.available) / warehouse.capacity) * 100;
              return (
                <article key={warehouse.id} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
                  <div className="bg-gradient-to-r from-slate-900 via-teal-800 to-emerald-800 p-4 text-white">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-4xl">{warehouse.icon}</div>
                        <h3 className="mt-2 text-xl font-black">{warehouse.name}</h3>
                        <p className="text-sm text-cyan-100">📍 {warehouse.location}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">★ {warehouse.rating}</p>
                        <p className="text-xs text-cyan-100">({warehouse.reviews} reviews)</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 p-4">
                    <div>
                      <div className="mb-2 flex items-center justify-between text-sm text-slate-600">
                        <span>Capacity Used</span>
                        <span className="font-semibold text-slate-800">{Math.round(capacityPercent)}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200">
                        <div className="h-2 rounded-full bg-gradient-to-r from-teal-500 to-emerald-500" style={{ width: `${capacityPercent}%` }} />
                      </div>
                      <p className="mt-2 text-xs text-slate-500">{warehouse.available}/{warehouse.capacity} quintals available</p>
                    </div>

                    <div className="rounded-2xl bg-cyan-50 p-3 text-sm">
                      <p className="text-slate-600">Pricing</p>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-xl font-black text-teal-700">₹{warehouse.pricePerQuintal}/qt</span>
                        <span className="text-slate-600">₹{warehouse.pricePerDay}/day</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-1 text-xs text-slate-600">
                      {warehouse.facilities.map((facility, idx) => (
                        <p key={idx}>✓ {facility}</p>
                      ))}
                    </div>

                    <button
                      onClick={() => handleBooking(warehouse)}
                      className="w-full rounded-2xl bg-gradient-to-r from-slate-900 to-teal-700 py-3 text-sm font-bold text-white transition hover:from-slate-800 hover:to-teal-600"
                    >
                      {t.bookStorage}
                    </button>
                  </div>
                </article>
              );
            })}

            {displayWarehouses.length === 0 && (
              <div className="md:col-span-2 rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">
                Is search/location ke hisab se warehouse nahi mila. Search reset karke phir try karo.
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      setLocationInfo(null);
                      setLocationMessage('Search reset ho gaya. Sab warehouses dikh rahe hain.');
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                  >
                    Clear Search
                  </button>
                </div>
              </div>
            )}
          </div>

          {bookings.length > 0 && (
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-xl font-black text-slate-900">✅ Your Active Bookings ({bookings.length})</h3>
              <div className="mt-4 space-y-3">
                {bookings.map((booking) => (
                  <article key={booking.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-slate-900">{booking.warehouse} • {booking.location}</p>
                      <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">{booking.status}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{booking.quantity} qt • {booking.duration} days • {booking.commodity}</p>
                    <p className="mt-1 text-sm font-bold text-teal-700">₹{booking.totalCost}</p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-cyan-800 p-5 text-white">
              <h3 className="text-xl font-black">🗺️ Warehouse Locations</h3>
              <p className="mt-1 text-sm text-cyan-100">Find storage facilities near you across India</p>
              {locationInfo?.label ? (
                <p className="mt-2 text-xs text-cyan-100">Detected: {locationInfo.label}{locationInfo?.accuracy ? ` (±${Math.round(locationInfo.accuracy)}m)` : ''}</p>
              ) : null}
            </div>
            <div className="p-4">
              <MapComponent
                center={locationInfo?.lat && locationInfo?.lng ? [locationInfo.lat, locationInfo.lng] : [20, 77]}
                zoom={locationInfo?.lat && locationInfo?.lng ? 9 : 5}
                height="360px"
                markers={mapMarkers}
              />

              {nearestWarehouses.length > 0 && (
                <div className="mt-4 space-y-2">
                  {nearestWarehouses.map((warehouse) => (
                    <div key={`near-${warehouse.id}`} className="rounded-xl border border-cyan-100 bg-cyan-50 p-3">
                      <p className="font-semibold text-slate-800">{warehouse.icon} {warehouse.name}</p>
                      <p className="text-sm text-slate-600">{warehouse.location} • ~{warehouse.distanceKm} km</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-cyan-200 bg-gradient-to-r from-cyan-50 to-teal-50 p-5">
            <h3 className="text-lg font-black text-slate-900">🎁 Special Offers</h3>
            <div className="mt-3 space-y-3 text-sm text-slate-700">
              <div className="rounded-xl bg-white p-3 shadow-sm">Monthly booking pe 10% discount</div>
              <div className="rounded-xl bg-white p-3 shadow-sm">100+ quintal storage par 15% off</div>
              <div className="rounded-xl bg-white p-3 shadow-sm">Group booking par 20% तक बचत</div>
            </div>
          </section>
        </aside>
      </section>

      {/* Booking Modal */}
      {showBookingForm && selectedWarehouse && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Book {selectedWarehouse.name}</h2>
            <p className="text-gray-600 mb-6">📍 {selectedWarehouse.location}</p>

            <div className="space-y-4">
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

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Quantity (Quintals)</label>
                <input
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Enter quantity"
                  max={selectedWarehouse.available}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Duration (Days)</label>
                <select
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="7">7 Days</option>
                  <option value="15">15 Days</option>
                  <option value="30">30 Days (1 Month)</option>
                  <option value="90">90 Days (3 Months)</option>
                  <option value="180">180 Days (6 Months)</option>
                </select>
              </div>

              {formData.quantity && (
                <div className="bg-cyan-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">Estimated Cost</p>
                  <p className="text-3xl font-bold text-teal-600">
                    ₹{selectedWarehouse.pricePerQuintal * parseInt(formData.quantity || 0)}
                  </p>
                  <p className="text-xs text-gray-600 mt-2">
                    {formData.quantity} Qt × ₹{selectedWarehouse.pricePerQuintal}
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

export default Storage;
