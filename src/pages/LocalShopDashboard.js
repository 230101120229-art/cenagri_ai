import { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
  createLocalShopProduct,
  deleteLocalShopProduct,
  getLocalCropProducts,
  updateLocalShopOrderStatus,
  updateLocalShopProduct,
} from '../services/api';

const currency = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

const statusTone = (status = '') => {
  const normalized = String(status || '').toLowerCase();
  if (normalized === 'delivered') return 'bg-emerald-100 text-emerald-800';
  if (normalized === 'shipped') return 'bg-sky-100 text-sky-800';
  if (normalized === 'packed') return 'bg-violet-100 text-violet-800';
  return 'bg-amber-100 text-amber-800';
};

const categories = ['Seeds', 'Fertilizers', 'Pesticides', 'Farming Tools', 'Crop Produce'];

const LocalShopDashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [location, setLocation] = useState(user?.location || 'Supaul');
  const [query, setQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [market, setMarket] = useState({
    summary: {},
    products: [],
    orders: [],
    sellers: [],
    offers: [],
    notifications: [],
  });
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [productForm, setProductForm] = useState({
    name: '',
    category: 'Crop Produce',
    price: '',
    quantity: '',
    unit: 'kg',
    image: '',
    description: '',
  });
  const [editingProductId, setEditingProductId] = useState(null);

  const [filterCategory, setFilterCategory] = useState('all');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [priceRange, setPriceRange] = useState('all');

  const [settings, setSettings] = useState({
    shopName: user?.name || '',
    address: user?.location || '',
    upi: '',
    language: 'Hindi',
  });

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await getLocalCropProducts({ location, category: 'all' });
      setMarket(response?.data || {});
    } catch (err) {
      setError(err?.response?.data?.detail || 'Local shop dashboard load nahi ho paya.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [location]);

  const manager = market.manager || {};
  const managerProducts = manager.products || [];
  const managerOrders = manager.orders || [];
  const managerLowStock = manager.low_stock_items || [];
  const paymentSummary = manager.payments || { total_earnings: 0, pending_payments: 0, history: [] };
  const customers = manager.customers || [];

  const filteredProducts = useMemo(() => {
    return managerProducts.filter((item) => {
      const q = query.trim().toLowerCase();
      const matchesQuery = !q || [item.name, item.category, item.description].some((v) => String(v || '').toLowerCase().includes(q));
      const matchesCategory = filterCategory === 'all' || String(item.category || '').toLowerCase() === filterCategory.toLowerCase();
      const matchesStock = !onlyLowStock || Number(item.stock || 0) <= 10;
      const price = Number(item.price || 0);
      const matchesPrice = priceRange === 'all'
        || (priceRange === 'low' && price <= 200)
        || (priceRange === 'mid' && price > 200 && price <= 800)
        || (priceRange === 'high' && price > 800);
      return matchesQuery && matchesCategory && matchesStock && matchesPrice;
    });
  }, [managerProducts, query, filterCategory, onlyLowStock, priceRange]);

  const bestSelling = useMemo(() => {
    const productMap = {};
    managerOrders.forEach((order) => {
      const name = String(order.product_name || 'Unknown');
      productMap[name] = (productMap[name] || 0) + Number(order.quantity || 0);
    });
    const entries = Object.entries(productMap).sort((a, b) => b[1] - a[1]);
    return entries.length ? { name: entries[0][0], qty: entries[0][1] } : { name: 'No data', qty: 0 };
  }, [managerOrders]);

  const analytics = useMemo(() => {
    const statusRevenue = {
      Pending: 0,
      Packed: 0,
      Shipped: 0,
      Delivered: 0,
    };
    managerOrders.forEach((order) => {
      const status = String(order.status || 'Pending');
      if (!(status in statusRevenue)) statusRevenue.Pending += Number(order.total || 0);
      else statusRevenue[status] += Number(order.total || 0);
    });
    return statusRevenue;
  }, [managerOrders]);

  const totalRevenue = Object.values(analytics).reduce((sum, val) => sum + Number(val || 0), 0);
  const topNotifications = useMemo(() => {
    const base = [...(market.notifications || [])];
    if (managerLowStock.length) {
      base.unshift({ id: 'low-stock', message: `${managerLowStock.length} product low stock me hai.` });
    }
    if (managerOrders.some((o) => String(o.status || '').toLowerCase() === 'pending')) {
      base.unshift({ id: 'new-order', message: 'Naya pending order आया है.' });
    }
    return base.slice(0, 8);
  }, [market.notifications, managerLowStock, managerOrders]);

  const todaySales = useMemo(
    () => managerOrders.filter((o) => String(o.status || '').toLowerCase() === 'delivered').reduce((sum, o) => sum + Number(o.total || 0), 0),
    [managerOrders]
  );

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setProductForm((prev) => ({ ...prev, image: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const resetForm = () => {
    setProductForm({
      name: '',
      category: 'Crop Produce',
      price: '',
      quantity: '',
      unit: 'kg',
      image: '',
      description: '',
    });
    setEditingProductId(null);
  };

  const submitProduct = async (event) => {
    event.preventDefault();
    if (!productForm.name.trim()) {
      setError('Product name required hai.');
      return;
    }
    try {
      setActionLoading(true);
      setError('');
      const payload = {
        name: productForm.name,
        category: productForm.category,
        price: Number(productForm.price || 0),
        quantity: Number(productForm.quantity || 0),
        unit: productForm.unit,
        image: productForm.image,
        description: productForm.description,
        location,
      };
      if (editingProductId) {
        await updateLocalShopProduct(editingProductId, payload);
        setNotice('Product updated successfully.');
      } else {
        await createLocalShopProduct(payload);
        setNotice('Product added successfully.');
      }
      resetForm();
      await loadDashboard();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Product save nahi ho paya.');
    } finally {
      setActionLoading(false);
    }
  };

  const startEditProduct = (item) => {
    setEditingProductId(item.id);
    setProductForm({
      name: item.name || '',
      category: item.category || 'Crop Produce',
      price: String(item.price || ''),
      quantity: String(item.stock || ''),
      unit: item.unit || 'kg',
      image: item.image || '',
      description: item.description || '',
    });
  };

  const removeProduct = async (productId) => {
    try {
      setActionLoading(true);
      setError('');
      await deleteLocalShopProduct(productId);
      setNotice('Product deleted.');
      await loadDashboard();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Product delete nahi hua.');
    } finally {
      setActionLoading(false);
    }
  };

  const quickRestock = async (item) => {
    try {
      setActionLoading(true);
      setError('');
      await updateLocalShopProduct(item.id, { quantity: Number(item.stock || 0) + 20 });
      setNotice(`${item.name} restocked (+20).`);
      await loadDashboard();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Restock failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const changeOrderStatus = async (orderId, nextStatus) => {
    try {
      setActionLoading(true);
      setError('');
      await updateLocalShopOrderStatus(orderId, nextStatus);
      setNotice(`Order #${orderId} status updated: ${nextStatus}`);
      await loadDashboard();
    } catch (err) {
      setError(err?.response?.data?.detail || 'Order status update failed.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f7fafc_0%,#eefbf4_45%,#f8fafc_100%)]">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center gap-3 sm:gap-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.22em] text-emerald-700">Shop Dashboard</p>
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">🏪 {settings.shopName || user?.name || 'Local Shop'}</h1>
          </div>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 min-w-[220px]">
              <span className="mr-2">🔍</span>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products/orders"
                className="bg-transparent w-full text-sm outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setNotificationsOpen((prev) => !prev)}
              className="relative rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold"
            >
              🔔
              {topNotifications.length > 0 && (
                <span className="absolute -top-2 -right-2 rounded-full bg-rose-500 px-1.5 text-[10px] text-white">{topNotifications.length}</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold"
            >
              👤 Profile
            </button>
          </div>
        </div>
      </header>

      {notificationsOpen && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
            <div className="mt-3 space-y-2">
              {topNotifications.length === 0 && <p className="text-sm text-slate-500">No new alerts.</p>}
              {topNotifications.map((item) => (
                <div key={item.id} className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">• {item.message}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <section className="rounded-3xl bg-[linear-gradient(135deg,#052e16_0%,#166534_55%,#15803d_100%)] p-6 sm:p-8 text-white shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-emerald-100">Local Shop Workspace</p>
              <h1 className="text-3xl sm:text-4xl font-black mt-2">Namaste {user?.name || 'Shop Owner'} 👋</h1>
              <p className="text-sm sm:text-base text-emerald-100 mt-3">
                Aaj ke local crop demand, fast-moving products, aur nearby sellers ka complete snapshot.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full lg:w-auto">
              <button
                type="button"
                onClick={() => navigate('/local-crop-products')}
                className="rounded-xl bg-white/15 hover:bg-white/20 px-4 py-3 text-left"
              >
                <p className="text-xs text-emerald-100">Quick Action</p>
                <p className="font-bold">🧺 Open Market</p>
              </button>
              <button
                type="button"
                onClick={() => navigate('/orders')}
                className="rounded-xl bg-white/15 hover:bg-white/20 px-4 py-3 text-left"
              >
                <p className="text-xs text-emerald-100">Quick Action</p>
                <p className="font-bold">🧾 Manage Orders</p>
              </button>
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="rounded-xl bg-white/15 hover:bg-white/20 px-4 py-3 text-left"
              >
                <p className="text-xs text-emerald-100">Quick Action</p>
                <p className="font-bold">👤 Shop Profile</p>
              </button>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            { label: '💰 Today Sales', value: currency(todaySales), tone: 'bg-amber-50 text-amber-900 border-amber-200' },
            { label: '📦 Total Orders', value: managerOrders.length, tone: 'bg-sky-50 text-sky-900 border-sky-200' },
            { label: '🛒 Total Products', value: managerProducts.length, tone: 'bg-emerald-50 text-emerald-900 border-emerald-200' },
            { label: '⚠️ Low Stock Items', value: managerLowStock.length, tone: 'bg-rose-50 text-rose-900 border-rose-200' },
          ].map((card) => (
            <article key={card.label} className={`rounded-2xl border p-5 shadow-sm ${card.tone}`}>
              <p className="text-sm font-medium">{card.label}</p>
              <p className="mt-3 text-3xl font-black">{card.value}</p>
            </article>
          ))}
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-[1fr_1.2fr] gap-6">
          <article className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">➕ Add / Update Product</h2>
            <form className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3" onSubmit={submitProduct}>
              <input value={productForm.name} onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))} placeholder="Product Name" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <select value={productForm.category} onChange={(e) => setProductForm((p) => ({ ...p, category: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
                {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
              <input value={productForm.price} onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))} placeholder="Price" type="number" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <input value={productForm.quantity} onChange={(e) => setProductForm((p) => ({ ...p, quantity: e.target.value }))} placeholder="Quantity" type="number" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <input value={productForm.unit} onChange={(e) => setProductForm((p) => ({ ...p, unit: e.target.value }))} placeholder="Unit (kg/litre/piece)" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <input type="file" accept="image/*" onChange={handleImageUpload} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <textarea value={productForm.description} onChange={(e) => setProductForm((p) => ({ ...p, description: e.target.value }))} placeholder="Description" rows={3} className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <div className="sm:col-span-2 flex gap-2">
                <button disabled={actionLoading} type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white">
                  {editingProductId ? 'Update Product' : 'Add Product'}
                </button>
                {editingProductId && (
                  <button type="button" onClick={resetForm} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700">
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </article>

          <article className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <h2 className="text-xl font-bold text-slate-900 mr-auto">📋 Product Management</h2>
              <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1 text-xs">
                <option value="all">All Categories</option>
                {categories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
              <select value={priceRange} onChange={(e) => setPriceRange(e.target.value)} className="rounded-lg border border-slate-200 px-2 py-1 text-xs">
                <option value="all">All Prices</option>
                <option value="low">₹0-200</option>
                <option value="mid">₹201-800</option>
                <option value="high">₹800+</option>
              </select>
              <label className="text-xs flex items-center gap-1">
                <input checked={onlyLowStock} onChange={(e) => setOnlyLowStock(e.target.checked)} type="checkbox" /> Low stock
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b">
                    <th className="py-2 pr-4">Product</th>
                    <th className="py-2 pr-4">Price</th>
                    <th className="py-2 pr-4">Stock</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((item) => (
                    <tr key={item.id} className="border-b last:border-b-0">
                      <td className="py-2 pr-4">{item.name}</td>
                      <td className="py-2 pr-4">{currency(item.price)}</td>
                      <td className="py-2 pr-4">{item.stock}</td>
                      <td className="py-2 pr-4">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${Number(item.stock || 0) <= 10 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                          {Number(item.stock || 0) <= 10 ? 'Low Stock' : 'In Stock'}
                        </span>
                      </td>
                      <td className="py-2 pr-4">
                        <div className="flex gap-2">
                          <button type="button" onClick={() => startEditProduct(item)} className="text-xs font-semibold text-sky-700">Edit</button>
                          <button type="button" onClick={() => removeProduct(item.id)} className="text-xs font-semibold text-rose-700">Delete</button>
                          <button type="button" onClick={() => quickRestock(item)} className="text-xs font-semibold text-emerald-700">Update Stock</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredProducts.length === 0 && (
                    <tr>
                      <td className="py-3 text-slate-500" colSpan={5}>No products found for selected filters.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-[1.4fr_1fr] gap-6">
          <article className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-slate-900">🛍️ Order Management</h2>
              <button
                type="button"
                className="text-sm font-semibold text-emerald-700"
                onClick={() => navigate('/local-crop-products')}
              >
                Open market
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b">
                    <th className="py-2 pr-4">Order ID</th>
                    <th className="py-2 pr-4">Customer</th>
                    <th className="py-2 pr-4">Product</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {managerOrders.slice(0, 10).map((order) => (
                    <tr key={order.id} className="border-b last:border-b-0">
                      <td className="py-2 pr-4">#{order.id}</td>
                      <td className="py-2 pr-4">{order.buyer_name || 'Customer'}</td>
                      <td className="py-2 pr-4">{order.product_name}</td>
                      <td className="py-2 pr-4">{currency(order.total)}</td>
                      <td className="py-2 pr-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusTone(order.status)}`}>{order.status}</span>
                      </td>
                      <td className="py-2 pr-4">
                        <div className="flex flex-wrap gap-1">
                          {['Pending', 'Packed', 'Shipped', 'Delivered'].map((nextStatus) => (
                            <button
                              key={nextStatus}
                              type="button"
                              onClick={() => changeOrderStatus(order.id, nextStatus)}
                              className="rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                            >
                              {nextStatus}
                            </button>
                          ))}
                          {order.buyer_email && (
                            <a className="text-[11px] font-semibold text-emerald-700" href={`mailto:${order.buyer_email}`}>Contact Customer</a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {managerOrders.length === 0 && (
                    <tr>
                      <td className="py-3 text-slate-500" colSpan={6}>No orders available for this shop.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>

          <article className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900 mb-4">📦 Inventory (Stock Management)</h2>
            <div className="space-y-3">
              {managerLowStock.length === 0 && <p className="text-sm text-slate-500">Inventory healthy hai, koi low-stock alert nahi.</p>}
              {managerLowStock.map((item) => (
                <div key={item.id} className="rounded-xl bg-rose-50 px-4 py-3 border border-rose-100">
                  <p className="font-semibold text-slate-900">{item.name} → {item.stock} {item.unit || 'units'} left ⚠️</p>
                  <p className="text-xs text-slate-500">Category: {item.category}</p>
                  <button type="button" onClick={() => quickRestock(item)} className="mt-2 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white">Restock</button>
                </div>
              ))}
            </div>
          </article>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <article className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm xl:col-span-1">
            <h2 className="text-xl font-bold text-slate-900">💳 Payment Section</h2>
            <div className="mt-4 space-y-2 text-sm">
              <p><strong>Total Earnings:</strong> {currency(paymentSummary.total_earnings || 0)}</p>
              <p><strong>Pending Payments:</strong> {currency(paymentSummary.pending_payments || 0)}</p>
              <p><strong>Modes:</strong> UPI • Cash • Online</p>
            </div>
            <div className="mt-4 max-h-48 overflow-auto space-y-2">
              {(paymentSummary.history || []).slice(0, 6).map((entry, idx) => (
                <div key={`${entry.order_id}-${idx}`} className="rounded-lg bg-slate-50 px-3 py-2 text-xs flex items-center justify-between">
                  <span>Order #{entry.order_id} • {entry.mode}</span>
                  <span className="font-bold">{currency(entry.amount)}</span>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm xl:col-span-2">
            <h2 className="text-xl font-bold text-slate-900">📈 Analytics</h2>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="font-semibold text-slate-700">Daily Sales (Status-wise)</p>
                {Object.entries(analytics).map(([key, val]) => {
                  const pct = totalRevenue > 0 ? Math.round((Number(val || 0) / totalRevenue) * 100) : 0;
                  return (
                    <div key={key} className="mt-2">
                      <div className="flex justify-between text-xs text-slate-600"><span>{key}</span><span>{currency(val)} ({pct}%)</span></div>
                      <div className="h-2 rounded-full bg-slate-100 mt-1 overflow-hidden">
                        <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <p className="font-semibold text-slate-700">Best Selling Product</p>
                <p className="mt-3 text-2xl font-black text-emerald-700">{bestSelling.name}</p>
                <p className="text-sm text-slate-600">Units sold: {bestSelling.qty}</p>
                <p className="mt-4 font-semibold text-slate-700">Monthly Revenue (est.)</p>
                <p className="text-xl font-black text-slate-900">{currency((paymentSummary.total_earnings || 0) * 1.18)}</p>
              </div>
            </div>
          </article>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <article className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">👥 Customers</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b">
                    <th className="py-2 pr-4">Customer</th>
                    <th className="py-2 pr-4">Orders</th>
                    <th className="py-2 pr-4">Spent</th>
                    <th className="py-2 pr-4">Contact</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.slice(0, 8).map((c, idx) => (
                    <tr key={`${c.email || idx}`} className="border-b last:border-b-0">
                      <td className="py-2 pr-4">{c.name || 'Customer'}</td>
                      <td className="py-2 pr-4">{c.orders || 0}</td>
                      <td className="py-2 pr-4">{currency(c.total_spent || 0)}</td>
                      <td className="py-2 pr-4">{c.email ? <a className="text-emerald-700" href={`mailto:${c.email}`}>Email</a> : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <article className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">⚙️ Settings</h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <input value={settings.shopName} onChange={(e) => setSettings((p) => ({ ...p, shopName: e.target.value }))} placeholder="Shop Name" className="rounded-xl border border-slate-200 px-3 py-2" />
              <input value={settings.address} onChange={(e) => setSettings((p) => ({ ...p, address: e.target.value }))} placeholder="Address" className="rounded-xl border border-slate-200 px-3 py-2" />
              <input value={settings.upi} onChange={(e) => setSettings((p) => ({ ...p, upi: e.target.value }))} placeholder="Bank / UPI ID" className="rounded-xl border border-slate-200 px-3 py-2" />
              <select value={settings.language} onChange={(e) => setSettings((p) => ({ ...p, language: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-2">
                <option value="Hindi">Hindi</option>
                <option value="English">English</option>
              </select>
            </div>
            <button type="button" className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">Save Settings</button>
          </article>
        </section>

        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
          <h2 className="text-xl font-bold text-emerald-900">🧠 AI Recommendation</h2>
          <p className="mt-2 text-sm text-emerald-800">
            {bestSelling.qty > 0
              ? `${bestSelling.name} fastest बिक रहा है. Iska stock 20% buffer में रखो और similar category items pe combo offer चलाओ.`
              : 'Abhi order history कम है. Top local demand detect करने के लिए 10+ orders आने दो, फिर auto-suggestion और accurate होगा.'}
          </p>
          <div className="mt-3 text-sm text-emerald-800">
            ✅ Suggested next restock: {managerLowStock[0]?.name || 'Top moving seed/fertilizer product'}
          </div>
        </section>

        <div className="text-sm text-slate-500 px-1">
          {loading ? 'Dashboard refresh ho raha hai...' : ''}
          {!loading && actionLoading ? ' Action चल रहा है...' : ''}
          {!loading && error ? error : ''}
          {!loading && !error && notice ? notice : ''}
          {!loading && !error ? `Location: ${location}` : ''}
        </div>
      </div>
      </div>
    </div>
  );
};

export default LocalShopDashboard;
