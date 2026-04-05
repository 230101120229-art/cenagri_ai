import { useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ChartComponent from '../../components/ChartComponent/ChartComponent';
import { AuthContext } from '../../context/AuthContext';
import { dashboardTheme } from '../../styles/dashboardTheme';
import { detectCurrentAddress } from '../../utils/locationAutofill';
import {
  createSellerProduct,
  deleteSellerProduct,
  fetchLivePrices,
  getEquipmentDashboardData,
  getSellerDashboardData,
  getSellerProducts,
  getWeatherForecast,
  updateSellerOrderStatus,
  updateSellerProduct,
} from '../../services/api';

const FarmerDashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [sellerProducts, setSellerProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [equipmentBookings, setEquipmentBookings] = useState([]);
  const [todayTopPrice, setTodayTopPrice] = useState(null);
  const [todayWeatherRisk, setTodayWeatherRisk] = useState(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [locationSuggestionsOpen, setLocationSuggestionsOpen] = useState(false);

  const sellerName = user?.name || 'Farmer';
  const sellerId = Number(user?.id || user?.token || 0);

  const [form, setForm] = useState({
    name: '',
    category: 'Vegetables',
    price: '',
    stock: '',
    unit: 'kg',
    location: user?.location || '',
    quality: 'A',
    image: '🌾',
    image_url: '',
    description: '',
  });

  const tabs = [
    { id: 'dashboard', label: 'Aaj ka Dashboard', icon: '📋' },
    { id: 'orders', label: 'My Orders', icon: '📦' },
    { id: 'products', label: 'My Products', icon: '🌾' },
    { id: 'equipment-bookings', label: 'Equipment Bookings', icon: '🚜' },
    { id: 'payments', label: 'Payments', icon: '💸' },
  ];

  const loadProducts = useCallback(async () => {
    if (!sellerId) return;
    try {
      const response = await getSellerProducts(sellerId);
      setSellerProducts(response?.data?.products || []);
    } catch (e) {
      setError(e?.response?.data?.detail || 'Unable to load products');
    }
  }, [sellerId]);

  const loadDashboard = useCallback(async () => {
    if (!sellerId) return;
    try {
      const [sellerRes, equipRes, priceRes, weatherRes] = await Promise.allSettled([
        getSellerDashboardData(sellerId),
        getEquipmentDashboardData(user?.location || ''),
        fetchLivePrices('all'),
        getWeatherForecast(user?.location || ''),
      ]);

      const sellerData = sellerRes.status === 'fulfilled' ? sellerRes.value?.data || {} : {};
      setOrders(sellerData?.orders || []);
      setPayments(sellerData?.payments || []);
      setReviews(sellerData?.reviews || []);

      const equipmentData = equipRes.status === 'fulfilled' ? equipRes.value?.data || {} : {};
      setEquipmentBookings(equipmentData?.my_bookings || []);

      const pricesData = priceRes.status === 'fulfilled' ? priceRes.value?.data || {} : {};
      const prices = pricesData?.prices || [];
      if (prices.length > 0) {
        const topPrice = prices.reduce((max, p) => (p.price > max.price ? p : max), prices[0]);
        setTodayTopPrice(topPrice);
      } else {
        setTodayTopPrice(null);
      }

      if (weatherRes.status === 'fulfilled') {
        const weather = weatherRes.value?.data?.forecast_data?.current || null;
        if (weather) {
          const riskLevel = weather.temp > 35
            ? 'Heat Stress ⚠️'
            : weather.rain_probability > 70
              ? 'Heavy Rain 🌧️'
              : 'Normal ✅';
          setTodayWeatherRisk(riskLevel);
        } else {
          setTodayWeatherRisk(null);
        }
      } else {
        setTodayWeatherRisk(null);
        console.warn('Weather load failed in FarmerDashboard:', weatherRes.reason);
      }
    } catch (err) {
      console.error('Dashboard load error:', err);
      setOrders([]);
      setPayments([]);
      setReviews([]);
      setEquipmentBookings([]);
      setTodayTopPrice(null);
      setTodayWeatherRisk(null);
    }
  }, [sellerId, user?.location]);

  useEffect(() => {
    loadProducts();
    loadDashboard();
  }, [loadDashboard, loadProducts]);

  useEffect(() => {
    const query = (form.location || '').trim();
    if (query.length < 3) {
      setLocationSuggestions([]);
      setLocationSuggestionsOpen(false);
      return;
    }

    let isActive = true;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(query)}`
        );
        if (!response.ok || !isActive) return;
        const data = await response.json();
        if (!isActive) return;

        const suggestions = Array.isArray(data)
          ? data
              .filter((item) => item.display_name)
              .map((item, i) => ({
                id: item.place_id || `${item.display_name}-${i}`,
                label: item.display_name,
              }))
          : [];

        setLocationSuggestions(suggestions);
        setLocationSuggestionsOpen(suggestions.length > 0);
      } catch {
        if (isActive) setLocationSuggestionsOpen(false);
      }
    }, 350);

    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, [form.location]);

  const totalOrders = orders.length;
  const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
  const totalProducts = sellerProducts.length;
  const totalRevenue = orders.filter((o) => o.status !== 'Cancelled').reduce((sum, o) => sum + Number(o.price || 0), 0);
  const totalSales = orders.filter((o) => o.status === 'Delivered').reduce((sum, o) => sum + Number(o.price || 0), 0);
  const deliveredOrders = orders.filter((o) => o.status === 'Delivered').length;
  const cancelledOrders = orders.filter((o) => o.status === 'Cancelled').length;
  const lowStockItems = sellerProducts.filter((p) => Number(p.stock || 0) > 0 && Number(p.stock || 0) <= 10);
  const outOfStockItems = sellerProducts.filter((p) => Number(p.stock || 0) <= 0);
  const averageOrderValue = totalOrders ? Math.round(totalRevenue / totalOrders) : 0;
  const customerRatingAvg = reviews.length
    ? (reviews.reduce((sum, review) => sum + Number(review?.rating || 0), 0) / reviews.length).toFixed(1)
    : 'N/A';
  const creditedPayments = payments.filter((p) => p.status === 'Credited').reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const pendingPayouts = payments.filter((p) => p.status === 'Pending').reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const bestPriceSuggestion = todayTopPrice
    ? `${todayTopPrice.name} ka mandi bhav aaj sabse strong hai (Rs${Number(todayTopPrice.price || 0).toLocaleString('en-IN')}).`
    : 'Live mandi rates sync hote hi best crop suggestion dikh jayega.';
  const restockPriorityItems = sellerProducts
    .filter((item) => Number(item.stock || 0) <= 10)
    .sort((a, b) => Number(a.stock || 0) - Number(b.stock || 0))
    .slice(0, 3);
  const dispatchPriorityOrders = orders
    .filter((order) => ['Pending', 'Accepted', 'Confirmed'].includes(String(order.status || '')))
    .slice(0, 3);

  const salesTrendData = {
    labels: ['10 Mar', '11 Mar', '12 Mar', '13 Mar', '14 Mar', '15 Mar', '16 Mar'],
    datasets: [
      {
        label: 'Daily Sales (INR)',
        data: [4200, 7600, 5500, 9800, 6100, 7400, 8900],
        borderColor: 'rgba(13,148,136,1)',
        backgroundColor: 'rgba(13,148,136,0.2)',
      },
    ],
  };

  const handleOrderAction = async (orderId, action) => {
    if (!sellerId) return;
    const statusMap = { accept: 'Pending', ship: 'Shipped', deliver: 'Delivered', cancel: 'Cancelled' };
    try {
      const res = await updateSellerOrderStatus(orderId, sellerId, statusMap[action] || 'Pending');
      setOrders(res?.data?.orders || []);
      setPayments(res?.data?.payments || []);
      setReviews(res?.data?.reviews || []);
    } catch (e) {
      setError(e?.response?.data?.detail || 'Unable to update order status');
    }
  };

  const updateStockQuick = (productId, delta) => {
    setSellerProducts((prev) =>
      prev.map((item) => {
        if (item.id !== productId) return item;
        const nextStock = Math.max(Number(item.stock || 0) + delta, 0);
        return { ...item, stock: nextStock, is_available: nextStock > 0 };
      })
    );
  };

  const handleDetectLocation = async () => {
    setLocationLoading(true);
    setLocationMessage('');
    try {
      const loc = await detectCurrentAddress();
      setForm((prev) => ({ ...prev, location: loc.address }));
      setLocationMessage(
        loc.city || loc.state
          ? `Detected: ${[loc.city, loc.state].filter(Boolean).join(', ')}`
          : 'Current location detected and filled.'
      );
      setLocationSuggestionsOpen(false);
    } catch (err) {
      setLocationMessage(err?.message || 'Location detection failed. Please enter manually.');
    } finally {
      setLocationLoading(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setForm({
      name: '',
      category: 'Vegetables',
      price: '',
      stock: '',
      unit: 'kg',
      location: user?.location || '',
      quality: 'A',
      image: '🌾',
      image_url: '',
      description: '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!sellerId) {
      setError('Seller account id missing. Please login again.');
      return;
    }
    if (!form.name || !form.price || !form.stock) {
      setError('Product name, price, and stock are required.');
      return;
    }

    const payload = {
      seller_id: sellerId,
      seller_name: sellerName,
      name: form.name,
      category: form.category,
      price: Number(form.price),
      stock: Number(form.stock),
      unit: form.unit,
      location: form.location,
      quality: form.quality,
      image: form.image,
      image_url: form.image_url || undefined,
      description: form.description,
    };

    try {
      setSaving(true);
      setError('');
      if (editingId) {
        const res = await updateSellerProduct(editingId, payload);
        setSellerProducts(res?.data?.products || []);
        setStatus('Product updated successfully.');
      } else {
        const res = await createSellerProduct(payload);
        setSellerProducts(res?.data?.products || []);
        setStatus('Product added successfully.');
      }
      resetForm();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to save product');
    } finally {
      setSaving(false);
    }
  };

  const renderDashboard = () => (
    <div className="space-y-6">
      <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">Aaj ka kaam seedha yahan se shuru karo</h2>
            <p className="text-sm text-slate-600 mt-1">Sabse pehle pending order clear karo, phir stock update karo, phir payout check karo.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setActiveTab('orders')} className="rounded-lg bg-amber-600 text-white px-3 py-2 text-xs font-semibold hover:bg-amber-700">Pending Orders ({pendingOrders})</button>
            <button type="button" onClick={() => setActiveTab('products')} className="rounded-lg bg-teal-700 text-white px-3 py-2 text-xs font-semibold hover:bg-teal-800">Stock Update</button>
            <button type="button" onClick={() => setActiveTab('payments')} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Payout Dekho</button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-amber-50 to-orange-100 border border-amber-200 rounded-xl shadow-sm p-5 cursor-pointer hover:shadow-md hover:scale-105 transition" onClick={() => navigate('/live-price')}>
          <div className="text-2xl">📊</div>
          <p className="text-xs text-amber-700 font-semibold mt-2">Aaj ka Mandi</p>
          <p className="text-sm font-bold text-amber-900 mt-1">{todayTopPrice ? `₹${todayTopPrice.price}` : 'Sync...'}</p>
          <small className="text-xs text-amber-600">{todayTopPrice?.name || 'Live rates loading'}</small>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-cyan-100 border border-blue-200 rounded-xl shadow-sm p-5 cursor-pointer hover:shadow-md hover:scale-105 transition" onClick={() => navigate('/weather-center')}>
          <div className="text-2xl">☁️</div>
          <p className="text-xs text-blue-700 font-semibold mt-2">Mausam Risk</p>
          <p className="text-sm font-bold text-blue-900 mt-1">{todayWeatherRisk || 'Checking...'}</p>
          <small className="text-xs text-blue-600">Tap for forecast</small>
        </div>
        <div className="bg-gradient-to-br from-red-50 to-pink-100 border border-red-200 rounded-xl shadow-sm p-5 cursor-pointer hover:shadow-md hover:scale-105 transition" onClick={() => setActiveTab('orders')}>
          <div className="text-2xl">📦</div>
          <p className="text-xs text-red-700 font-semibold mt-2">Pending Orders</p>
          <p className="text-sm font-bold text-red-900 mt-1">{pendingOrders}</p>
          <small className="text-xs text-red-600">Awaiting action</small>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-emerald-100 border border-green-200 rounded-xl shadow-sm p-5 cursor-pointer hover:shadow-md hover:scale-105 transition" onClick={() => setActiveTab('equipment-bookings')}>
          <div className="text-2xl">🚜</div>
          <p className="text-xs text-green-700 font-semibold mt-2">Equipment Bookings</p>
          <p className="text-sm font-bold text-green-900 mt-1">{equipmentBookings.length}</p>
          <small className="text-xs text-green-600">Active bookings</small>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-gradient-to-br from-slate-900 to-teal-800 text-white rounded-xl shadow-lg p-5"><p className="text-sm text-cyan-100">Total Sales</p><p className="text-3xl font-bold mt-1">₹{totalSales.toLocaleString('en-IN')}</p></div>
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-xl shadow-lg p-5"><p className="text-sm text-green-100">Total Orders</p><p className="text-3xl font-bold mt-1">{totalOrders}</p></div>
        <div className="bg-gradient-to-br from-cyan-600 to-teal-600 text-white rounded-xl shadow-lg p-5"><p className="text-sm text-cyan-100">Total Products</p><p className="text-3xl font-bold mt-1">{totalProducts}</p></div>
        <div className="bg-gradient-to-br from-amber-600 to-orange-600 text-white rounded-xl shadow-lg p-5"><p className="text-sm text-amber-100">Pending Orders</p><p className="text-3xl font-bold mt-1">{pendingOrders}</p></div>
        <div className="bg-gradient-to-br from-indigo-700 to-slate-800 text-white rounded-xl shadow-lg p-5"><p className="text-sm text-indigo-100">Total Revenue</p><p className="text-3xl font-bold mt-1">₹{totalRevenue.toLocaleString('en-IN')}</p></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">Urgent Stock</p>
          <p className="text-2xl font-bold text-amber-900 mt-1">{lowStockItems.length + outOfStockItems.length}</p>
          <p className="text-xs text-amber-700 mt-1">{outOfStockItems.length} out of stock, {lowStockItems.length} low stock</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">Delivery Performance</p>
          <p className="text-2xl font-bold text-emerald-900 mt-1">{deliveredOrders}</p>
          <p className="text-xs text-emerald-700 mt-1">Delivered orders | Cancelled: {cancelledOrders}</p>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
          <p className="text-xs font-semibold text-sky-700 uppercase tracking-wide">Average Order Value</p>
          <p className="text-2xl font-bold text-sky-900 mt-1">₹{averageOrderValue.toLocaleString('en-IN')}</p>
          <p className="text-xs text-sky-700 mt-1">Per order earning estimate</p>
        </div>
        <div className="rounded-xl border border-violet-200 bg-violet-50 p-4">
          <p className="text-xs font-semibold text-violet-700 uppercase tracking-wide">Customer Rating</p>
          <p className="text-2xl font-bold text-violet-900 mt-1">{customerRatingAvg}</p>
          <p className="text-xs text-violet-700 mt-1">Based on {reviews.length} reviews</p>
        </div>
      </div>

      <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
        <h3 className="text-lg font-bold text-slate-900">Smart Seller Suggestions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <article className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Aaj ka Best Price Crop</p>
            <p className="text-sm text-amber-900 mt-2">{bestPriceSuggestion}</p>
            <button type="button" onClick={() => navigate('/live-price')} className="mt-3 text-xs font-semibold text-amber-800 underline">Mandi Detail Dekho</button>
          </article>

          <article className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Restock Priority</p>
            <div className="mt-2 space-y-1 text-sm text-emerald-900">
              {restockPriorityItems.length ? restockPriorityItems.map((item) => (
                <p key={item.id}>• {item.name}: {item.stock} {item.unit}</p>
              )) : <p>Stock abhi stable hai. Immediate restock ki need nahi.</p>}
            </div>
            <button type="button" onClick={() => setActiveTab('products')} className="mt-3 text-xs font-semibold text-emerald-800 underline">Stock Update Karo</button>
          </article>

          <article className="rounded-lg border border-sky-200 bg-sky-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-sky-700">Dispatch Priority</p>
            <div className="mt-2 space-y-1 text-sm text-sky-900">
              {dispatchPriorityOrders.length ? dispatchPriorityOrders.map((order) => (
                <p key={order.id}>• Order #{order.id}: {order.product} ({order.status})</p>
              )) : <p>Koi urgent dispatch pending nahi hai.</p>}
            </div>
            <button type="button" onClick={() => setActiveTab('orders')} className="mt-3 text-xs font-semibold text-sky-800 underline">Orders Handle Karo</button>
          </article>
        </div>
      </section>

      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Sales Analytics</h3>
        <p className="text-sm text-slate-500 mb-4">Agar graph upar jaa raha hai to sale improve ho rahi hai. Neeche aaye to stock/price check karein.</p>
        <ChartComponent data={salesTrendData} />
      </div>
    </div>
  );

  const renderOrders = () => (
    <div className="bg-white rounded-xl shadow-lg p-6 overflow-x-auto">
      <h3 className="text-xl font-bold text-gray-800 mb-4">Orders Management</h3>
      <table className="w-full text-sm min-w-[760px]">
        <thead><tr className="border-b border-gray-200 text-left"><th className="py-3 px-2">Order ID</th><th className="py-3 px-2">Product</th><th className="py-3 px-2">Customer</th><th className="py-3 px-2">Status</th><th className="py-3 px-2">Price</th><th className="py-3 px-2">Action</th></tr></thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-b border-gray-100">
              <td className="py-3 px-2 font-medium">{o.id}</td>
              <td className="py-3 px-2">{o.product}</td>
              <td className="py-3 px-2">{o.customer}</td>
              <td className="py-3 px-2">{o.status}</td>
              <td className="py-3 px-2 font-semibold text-teal-700">₹{Number(o.price || 0).toLocaleString('en-IN')}</td>
              <td className="py-3 px-2 flex gap-2">
                <button onClick={() => handleOrderAction(o.id, 'accept')} className="text-xs px-2 py-1 border border-slate-300 rounded-md">Accept</button>
                <button onClick={() => handleOrderAction(o.id, 'ship')} className="text-xs px-2 py-1 border border-blue-300 text-blue-700 rounded-md">Ship</button>
                <button onClick={() => handleOrderAction(o.id, 'deliver')} className="text-xs px-2 py-1 border border-green-300 text-green-700 rounded-md">Deliver</button>
                <button onClick={() => handleOrderAction(o.id, 'cancel')} className="text-xs px-2 py-1 border border-red-300 text-red-700 rounded-md">Cancel</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderProducts = () => (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <h3 className="text-xl font-bold text-gray-800 mb-4">Product Management</h3>

      <div className="mb-5 p-4 bg-teal-50 rounded-lg border border-teal-200">
        <p className="text-xs font-semibold text-teal-700 mb-2">Quick Select Common Crops:</p>
        <div className="flex flex-wrap gap-2">
          {['Wheat 🌾', 'Rice 🍚', 'Tomato 🍅', 'Potato 🥔', 'Maize 🌽'].map((crop) => (
            <button key={crop} type="button" onClick={() => setForm((p) => ({ ...p, category: crop.split(' ')[0], image: crop.split(' ')[1] }))} className="text-sm px-3 py-1 bg-white border border-teal-300 text-teal-700 rounded-full hover:bg-teal-100 font-semibold transition">
              {crop}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 mb-4">
        <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Product name" className="border border-slate-300 rounded-lg px-3 py-2" />
        <input value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} placeholder="Category" className="border border-slate-300 rounded-lg px-3 py-2" />
        <input type="number" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} placeholder="Price" className="border border-slate-300 rounded-lg px-3 py-2" />
        <input type="number" value={form.stock} onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))} placeholder="Stock" className="border border-slate-300 rounded-lg px-3 py-2" />
        <select value={form.unit} onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))} className="border border-slate-300 rounded-lg px-3 py-2">
          <option value="kg">kg</option>
          <option value="quintal">quintal</option>
          <option value="ton">ton</option>
        </select>
        <select value={form.quality} onChange={(e) => setForm((p) => ({ ...p, quality: e.target.value }))} className="border border-slate-300 rounded-lg px-3 py-2">
          <option value="A+">A+</option>
          <option value="A">A</option>
          <option value="B">B</option>
        </select>
        <div className="relative md:col-span-2">
          <div className="flex gap-2">
            <input
              value={form.location}
              onChange={(e) => {
                setForm((p) => ({ ...p, location: e.target.value }));
                setLocationMessage('');
              }}
              onFocus={() => {
                if (locationSuggestions.length > 0) setLocationSuggestionsOpen(true);
              }}
              onBlur={() => setTimeout(() => setLocationSuggestionsOpen(false), 150)}
              placeholder="Village / District / City"
              className="flex-1 border border-slate-300 rounded-lg px-3 py-2 min-w-0"
            />
            <button type="button" onClick={handleDetectLocation} disabled={locationLoading} className="shrink-0 rounded-lg border border-teal-600 text-teal-700 px-3 py-2 text-xs font-semibold hover:bg-teal-50 disabled:opacity-50">
              {locationLoading ? 'Detecting…' : 'Detect'}
            </button>
          </div>
          {locationSuggestionsOpen && locationSuggestions.length > 0 ? (
            <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-44 overflow-y-auto">
              {locationSuggestions.map((suggestion) => (
                <button
                  key={suggestion.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setForm((p) => ({ ...p, location: suggestion.label }));
                    setLocationMessage('');
                    setLocationSuggestionsOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-teal-50 border-b border-slate-100 last:border-0"
                >
                  {suggestion.label}
                </button>
              ))}
            </div>
          ) : null}
          {locationMessage ? <p className="mt-1 text-xs text-teal-700">{locationMessage}</p> : null}
        </div>
        <div className="md:col-span-2 flex items-center gap-3">
          <input
            value={form.image}
            onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
            placeholder="Emoji (🌾 🍅 🥦)"
            className="flex-1 border border-slate-300 rounded-lg px-3 py-2"
          />
          <input
            value={form.image_url}
            onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))}
            placeholder="Image URL"
            className="flex-1 border border-slate-300 rounded-lg px-3 py-2"
          />
        </div>
        <textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} placeholder="Description" className="md:col-span-2 xl:col-span-3 border border-slate-300 rounded-lg px-3 py-2" />
        <button type="submit" className="rounded-lg bg-teal-700 text-white px-3 py-2 text-sm font-semibold">{saving ? 'Saving...' : editingId ? 'Update Product' : 'Add Product'}</button>
      </form>
      {status ? <p className="text-sm text-teal-700 mb-2">{status}</p> : null}
      {error ? <p className="text-sm text-red-600 mb-2">{error}</p> : null}
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead>
            <tr className="border-b border-gray-200 text-left">
              <th className="py-3 px-2">Product</th>
              <th className="py-3 px-2">Price</th>
              <th className="py-3 px-2">Stock</th>
              <th className="py-3 px-2">Status</th>
              <th className="py-3 px-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {sellerProducts.map((item) => (
              <tr key={item.id} className="border-b border-gray-100">
                <td className="py-3 px-2">{item.name}</td>
                <td className="py-3 px-2">₹{Number(item.price || 0).toLocaleString('en-IN')}</td>
                <td className="py-3 px-2">{item.stock} {item.unit}</td>
                <td className="py-3 px-2">{Number(item.stock || 0) <= 0 ? 'Out of Stock' : Number(item.stock || 0) <= 10 ? 'Low Stock' : 'Active'}</td>
                <td className="py-3 px-2">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <button type="button" onClick={() => updateStockQuick(item.id, 5)} className="text-xs px-2 py-1 rounded border border-emerald-300 text-emerald-700">+5</button>
                    <button type="button" onClick={() => updateStockQuick(item.id, -5)} className="text-xs px-2 py-1 rounded border border-amber-300 text-amber-700">-5</button>
                  </div>
                  <button onClick={() => {
                    setEditingId(item.id);
                    setForm({
                      ...form,
                      name: item.name || '',
                      category: item.category || 'General',
                      price: String(item.price || ''),
                      stock: String(item.stock || ''),
                      unit: item.unit || 'kg',
                      location: item.location || '',
                      quality: item.quality || 'A',
                      image: item.image || '🌾',
                      image_url: item.image_url || '',
                      description: item.description || '',
                    });
                  }} className="text-xs text-teal-700 font-semibold mr-3">Edit</button>
                  <button onClick={async () => { const res = await deleteSellerProduct(item.id, sellerId); setSellerProducts(res?.data?.products || []); }} className="text-xs text-red-600 font-semibold">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderEquipmentBookings = () => (
    <div className="bg-white rounded-xl shadow-lg p-6 overflow-x-auto">
      <h3 className="text-xl font-bold text-gray-800 mb-4">🚜 Equipment Bookings</h3>
      {equipmentBookings.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-sm text-gray-500">No equipment bookings yet.</p>
          <button onClick={() => navigate('/equipment-hub')} className="mt-4 text-sm text-teal-600 hover:text-teal-700 font-semibold">Browse Equipment →</button>
        </div>
      ) : (
        <table className="w-full text-sm min-w-[760px]">
          <thead><tr className="border-b border-gray-200 text-left"><th className="py-3 px-2">Equipment</th><th className="py-3 px-2">Type</th><th className="py-3 px-2">Booking Date</th><th className="py-3 px-2">Duration</th><th className="py-3 px-2">Cost</th><th className="py-3 px-2">Status</th></tr></thead>
          <tbody>
            {equipmentBookings.map((booking) => (
              <tr key={booking.id} className="border-b border-gray-100">
                <td className="py-3 px-2 font-medium">{booking.equipment_name || 'Equipment'}</td>
                <td className="py-3 px-2">{booking.equipment_type || 'N/A'}</td>
                <td className="py-3 px-2">{booking.booking_date ? new Date(booking.booking_date).toLocaleDateString() : 'N/A'}</td>
                <td className="py-3 px-2">{booking.duration || '-'} days</td>
                <td className="py-3 px-2 font-semibold text-teal-700">₹{Number(booking.total_cost || 0).toLocaleString('en-IN')}</td>
                <td className="py-3 px-2"><span className={`px-2 py-1 rounded text-xs font-semibold ${booking.status === 'Completed' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>{booking.status || 'Pending'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return renderDashboard();
      case 'orders':
        return renderOrders();
      case 'products':
        return renderProducts();
      case 'equipment-bookings':
        return renderEquipmentBookings();
      case 'payments':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-xl shadow-lg p-5"><p className="text-sm text-slate-500">Total Earnings</p><p className="text-2xl font-bold text-teal-700">₹{creditedPayments.toLocaleString('en-IN')}</p></div>
              <div className="bg-white rounded-xl shadow-lg p-5"><p className="text-sm text-slate-500">Pending Payouts</p><p className="text-2xl font-bold text-amber-700">₹{pendingPayouts.toLocaleString('en-IN')}</p></div>
              <div className="bg-white rounded-xl shadow-lg p-5"><button className="w-full rounded-lg bg-teal-700 text-white py-2 text-sm font-semibold">Withdraw</button></div>
            </div>
            <div className="bg-white rounded-xl shadow-lg p-6 overflow-x-auto">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Payment History</h3>
              <table className="w-full text-sm min-w-[640px]">
                <thead><tr className="border-b border-gray-200 text-left"><th className="py-3 px-2">Payment ID</th><th className="py-3 px-2">Date</th><th className="py-3 px-2">Method</th><th className="py-3 px-2">Amount</th><th className="py-3 px-2">Status</th></tr></thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-b border-gray-100">
                      <td className="py-3 px-2">{p.id}</td>
                      <td className="py-3 px-2">{p.date}</td>
                      <td className="py-3 px-2">{p.method}</td>
                      <td className="py-3 px-2">₹{Number(p.amount || 0).toLocaleString('en-IN')}</td>
                      <td className="py-3 px-2">{p.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      default:
        return renderDashboard();
    }
  };

  return (
    <div className={dashboardTheme.page}>
      <div className="sticky top-0 z-30 bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white shadow-xl border-b border-slate-700">
        <div className="px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3"><div className="text-3xl">🌾</div><div><h1 className="text-xl sm:text-2xl font-bold">Farmer Seller Dashboard</h1><p className="text-cyan-100 text-xs sm:text-sm">Simple, mobile-friendly seller control panel</p></div></div>
          <div className="rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold">👤 {sellerName}</div>
        </div>
      </div>
      <div className="px-4 sm:px-6 py-6">
        <div className="space-y-6">
          <nav className="sticky top-20 z-20 rounded-xl border border-slate-200 bg-white/95 backdrop-blur p-2 shadow-sm">
            <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1 [scrollbar-width:thin]">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition ${activeTab === tab.id ? dashboardTheme.activeNav : dashboardTheme.idleNav}`}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              ))}
              <button
                onClick={() => navigate('/login')}
                className="ml-auto shrink-0 flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50"
              >
                <span>🚪</span>
                <span>Logout</span>
              </button>
            </div>
          </nav>

          <main className="space-y-6">
            {error ? <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div> : null}
            {renderContent()}
          </main>
        </div>
      </div>
    </div>
  );
};

export default FarmerDashboard;
