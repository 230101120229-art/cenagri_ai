import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LocationAutofillInput from '../../components/LocationAutofillInput/LocationAutofillInput';
import { dashboardTheme } from '../../styles/dashboardTheme';
import {
  addBuyerDashboardCartItem,
  buyBuyerDashboardProduct,
  checkoutBuyerDashboardCart,
  createBuyerDashboardAddress,
  deleteBuyerDashboardAddress,
  getBuyerDashboardData,
  markBuyerDashboardProductViewed,
  removeBuyerDashboardCartItem,
  setBuyerDashboardDefaultAddress,
  toggleBuyerDashboardFavorite,
  updateBuyerDashboardAddress,
  updateBuyerDashboardCartItem,
  updateBuyerDashboardSettings,
} from '../../services/api';

const BuyerDashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [isBuyingProductId, setIsBuyingProductId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cartItems, setCartItems] = useState([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState([]);
  const [checkoutNotice, setCheckoutNotice] = useState('');
  const [addresses, setAddresses] = useState([]);
  const [addressForm, setAddressForm] = useState({
    id: null,
    label: 'Home',
    fullName: '',
    phone: '',
    address: '',
    isDefault: false,
  });
  const [settings, setSettings] = useState({
    emailUpdates: true,
    smsUpdates: false,
    language: 'English',
  });
  const [notificationItems, setNotificationItems] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dashboardStats, setDashboardStats] = useState({
    total_orders: 0,
    total_spent: 0,
    active_orders: 0,
    saved_products: 0,
  });
  const navigate = useNavigate();
  const seenNotificationIdsRef = useRef(new Set());
  const isFetchingRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'browse', label: 'Browse Products' },
    { id: 'orders', label: 'My Orders' },
    { id: 'tracking', label: 'Order Tracking' },
    { id: 'cart', label: 'Cart' },
    { id: 'wishlist', label: 'Wishlist' },
    { id: 'addresses', label: 'Addresses' },
    { id: 'payments', label: 'Payments' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'settings', label: 'Settings' },
  ];

  const [products, setProducts] = useState([]);

  const [orders, setOrders] = useState([]);

  const [favoriteProductIds, setFavoriteProductIds] = useState([]);


  const applyDashboardData = useCallback((data) => {
    if (!data) return;
    setProducts(data.products || []);
    setOrders(data.orders || []);
    setFavoriteProductIds(data.favorites || []);
    setRecentlyViewedIds(data.recently_viewed || []);
    setCartItems(data.cart || []);
    setAddresses(data.addresses || []);
    setSettings(data.settings || {
      emailUpdates: true,
      smsUpdates: false,
      language: 'English',
    });
    setNotificationItems(data.notifications || []);
    setDashboardStats(data.stats || {
      total_orders: 0,
      total_spent: 0,
      active_orders: 0,
      saved_products: 0,
    });
    if ((data.orders || []).length > 0) {
      setSelectedOrderId((prev) => prev || (data.orders || [])[0]?.id || null);
    }
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 3000);
  }, []);

  const loadDashboardData = useCallback(async ({ silent = false } = {}) => {
    if (isFetchingRef.current) return;
    try {
      isFetchingRef.current = true;
      if (silent && hasLoadedOnceRef.current) {
        setIsRefreshing(true);
      }
      if (!silent || !hasLoadedOnceRef.current) {
        setIsLoading(true);
      }
      if (!silent) {
        setActionError('');
      }
      const response = await getBuyerDashboardData();
      applyDashboardData(response?.data);
      setLastUpdatedAt(new Date());
      hasLoadedOnceRef.current = true;
    } catch (error) {
      if (!silent) {
        setActionError(error?.response?.data?.detail || 'Unable to load buyer dashboard');
      }
    } finally {
      if (!silent || !hasLoadedOnceRef.current) {
        setIsLoading(false);
      }
      setIsRefreshing(false);
      isFetchingRef.current = false;
    }
  }, [applyDashboardData]);

  const lastUpdatedLabel = useMemo(() => {
    if (!lastUpdatedAt) return 'Not synced yet';
    const diffSeconds = Math.max(0, Math.floor((Date.now() - lastUpdatedAt.getTime()) / 1000));
    if (diffSeconds < 5) return 'Updated just now';
    if (diffSeconds < 60) return `Updated ${diffSeconds}s ago`;
    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) return `Updated ${diffMinutes}m ago`;
    return `Updated at ${lastUpdatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }, [lastUpdatedAt]);

  useEffect(() => {
    loadDashboardData({ silent: false });
  }, [loadDashboardData]);

  useEffect(() => {
    const timer = setInterval(() => {
      loadDashboardData({ silent: true });
    }, 30000);
    return () => clearInterval(timer);
  }, [loadDashboardData]);

  useEffect(() => {
    if (!notificationItems || notificationItems.length === 0) return;
    const unseen = notificationItems.filter((item) => !seenNotificationIdsRef.current.has(item.id));
    unseen.forEach((item) => {
      if (seenNotificationIdsRef.current.size > 0) {
        showToast(item.message, 'info');
      }
      seenNotificationIdsRef.current.add(item.id);
    });
  }, [notificationItems, showToast]);

  const quantityToNumber = (qtyText = '') => {
    const parsed = parseFloat(String(qtyText).replace(/[^\d.]/g, ''));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  };

  const getOrderStatusClass = (status) => {
    const normalized = String(status || '').toLowerCase();
    if (normalized === 'delivered') return 'bg-green-100 text-green-800';
    if (normalized === 'cancelled') return 'bg-red-100 text-red-700';
    if (normalized === 'shipped' || normalized === 'in transit' || normalized === 'out for delivery') {
      return 'bg-cyan-100 text-cyan-800';
    }
    return 'bg-yellow-100 text-yellow-800';
  };

  const handleBuyNow = async (product, qty = 1) => {
    try {
      setActionError('');
      setIsBuyingProductId(product.id);
      const unit = product.unit || (String(product.quantity || '').replace(/[\d.\s]/g, '') || 'kg');
      const response = await buyBuyerDashboardProduct(product.id, { quantity: `${qty}${unit}` });
      applyDashboardData(response?.data);
      setActiveTab('orders');
      showToast('Order placed successfully', 'success');
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to place order');
      showToast('Unable to place order', 'error');
    } finally {
      setIsBuyingProductId(null);
    }
  };

  const toggleFavorite = async (productId) => {
    try {
      setActionError('');
      const response = await toggleBuyerDashboardFavorite(productId);
      applyDashboardData(response?.data);
      showToast('Wishlist updated', 'success');
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to update favorite');
      showToast('Wishlist update failed', 'error');
    }
  };

  const addRecentlyViewed = async (productId) => {
    try {
      const response = await markBuyerDashboardProductViewed(productId);
      applyDashboardData(response?.data);
    } catch {
      // Keep UX non-blocking if tracking view event fails.
    }
  };

  const addToCart = async (product, quantity = 1) => {
    try {
      setActionError('');
      const response = await addBuyerDashboardCartItem(product.id, quantity);
      applyDashboardData(response?.data);
      await addRecentlyViewed(product.id);
      showToast('Added to cart', 'success');
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to add product to cart');
      showToast('Unable to add to cart', 'error');
    }
  };

  const removeFromCart = async (productId) => {
    try {
      setActionError('');
      const response = await removeBuyerDashboardCartItem(productId);
      applyDashboardData(response?.data);
      showToast('Removed from cart', 'success');
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to remove product from cart');
      showToast('Unable to remove from cart', 'error');
    }
  };

  const updateCartQuantity = async (productId, quantity) => {
    try {
      setActionError('');
      const response = await updateBuyerDashboardCartItem(productId, quantity);
      applyDashboardData(response?.data);
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to update quantity');
      showToast('Unable to update quantity', 'error');
    }
  };

  const handleCheckout = async () => {
    if (cartItems.length === 0) return;
    try {
      setActionError('');
      setCheckoutNotice('Placing your order...');
      const response = await checkoutBuyerDashboardCart();
      applyDashboardData(response?.data);
      setCheckoutNotice('Checkout complete. Your orders are now in My Orders.');
      setActiveTab('orders');
      showToast('Checkout successful', 'success');
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Checkout failed');
      setCheckoutNotice('');
      showToast('Checkout failed', 'error');
    }
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!addressForm.fullName || !addressForm.phone || !addressForm.address) return;
    try {
      setActionError('');
      const payload = {
        label: addressForm.label,
        fullName: addressForm.fullName,
        phone: addressForm.phone,
        address: addressForm.address,
        isDefault: addressForm.isDefault,
      };
      const response = addressForm.id
        ? await updateBuyerDashboardAddress(addressForm.id, payload)
        : await createBuyerDashboardAddress(payload);
      applyDashboardData(response?.data);
      setAddressForm({
        id: null,
        label: 'Home',
        fullName: '',
        phone: '',
        address: '',
        isDefault: false,
      });
      showToast('Address saved', 'success');
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to save address');
      showToast('Address save failed', 'error');
    }
  };

  const setDefaultAddress = async (addressId) => {
    try {
      setActionError('');
      const response = await setBuyerDashboardDefaultAddress(addressId);
      applyDashboardData(response?.data);
      showToast('Default address updated', 'success');
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to set default address');
      showToast('Unable to set default address', 'error');
    }
  };

  const deleteAddress = async (addressId) => {
    try {
      setActionError('');
      const response = await deleteBuyerDashboardAddress(addressId);
      applyDashboardData(response?.data);
      showToast('Address deleted', 'success');
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to delete address');
      showToast('Unable to delete address', 'error');
    }
  };

  const saveSettings = async (nextSettings) => {
    try {
      setActionError('');
      setSettings(nextSettings);
      const response = await updateBuyerDashboardSettings(nextSettings);
      applyDashboardData(response?.data);
      showToast('Settings saved', 'success');
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to save settings');
      showToast('Unable to save settings', 'error');
    }
  };

  const selectedOrder = useMemo(
    () => orders.find((order) => order.id === selectedOrderId) || orders[0] || null,
    [orders, selectedOrderId]
  );

  const wishlistProducts = useMemo(
    () => products.filter((product) => favoriteProductIds.includes(product.id)),
    [products, favoriteProductIds]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter((product) =>
      [product.name, product.farmer, product.location, product.category]
        .filter(Boolean)
        .some((text) => String(text).toLowerCase().includes(q))
    );
  }, [products, searchQuery]);

  const recommendedProducts = useMemo(() => filteredProducts.slice(0, 6), [filteredProducts]);

  const recentlyViewedProducts = useMemo(
    () => recentlyViewedIds.map((id) => products.find((product) => product.id === id)).filter(Boolean),
    [recentlyViewedIds, products]
  );

  const popularProducts = useMemo(
    () => [...products].sort((a, b) => Number(b.price || 0) - Number(a.price || 0)).slice(0, 4),
    [products]
  );

  const pendingOrders = useMemo(
    () => orders.filter((order) => !['delivered', 'cancelled'].includes(String(order.status || '').toLowerCase())).length,
    [orders]
  );

  const deliveredOrders = useMemo(
    () => orders.filter((order) => String(order.status || '').toLowerCase() === 'delivered').length,
    [orders]
  );

  const cartRows = useMemo(
    () => cartItems
      .map((item) => {
        const productId = Number(item.product_id ?? item.productId);
        const product = products.find((p) => p.id === productId);
        if (!product) return null;
        const baseQty = quantityToNumber(product.quantity);
        const unitPrice = baseQty > 0 ? Number(product.price || 0) / baseQty : Number(product.price || 0);
        return {
          productId,
          ...item,
          product,
          lineTotal: Math.round(unitPrice * Number(item.quantity || 0)),
        };
      })
      .filter(Boolean),
    [cartItems, products]
  );

  const cartTotal = useMemo(
    () => cartRows.reduce((sum, row) => sum + row.lineTotal, 0),
    [cartRows]
  );

  const payments = useMemo(
    () => orders
      .map((order) => ({
        id: `PAY-${order.id}`,
        date: order.date,
        order: `#${order.id}`,
        amount: order.price,
        status: String(order.status || '').toLowerCase() === 'cancelled' ? 'Refunded' : 'Paid',
      }))
      .sort((a, b) => String(b.date).localeCompare(String(a.date))),
    [orders]
  );

  const notifications = useMemo(
    () => (notificationItems.length > 0 ? notificationItems : []),
    [notificationItems]
  );

  const trackingSteps = ['Order Placed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];

  const trackingStepIndex = useMemo(() => {
    if (!selectedOrder) return 0;
    const normalized = String(selectedOrder.status || '').toLowerCase();
    if (normalized === 'pending') return 0;
    if (normalized === 'processing') return 1;
    if (normalized === 'shipped' || normalized === 'in transit') return 2;
    if (normalized === 'out for delivery') return 3;
    if (normalized === 'delivered') return 4;
    return 1;
  }, [selectedOrder]);

  const trackingOrigin = selectedOrder?.farmer || 'Seller Warehouse';
  const defaultAddress = addresses.find((item) => item.isDefault) || addresses[0];
  const trackingDestination = defaultAddress?.address || 'Delivery Address';
  const trackingProgress = Math.round(((trackingStepIndex + 1) / trackingSteps.length) * 100);

  const renderProductCard = (product) => (
    <div key={product.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-center justify-between mb-3">
        <div className="text-3xl">{product.image || '🌿'}</div>
        <button
          onClick={() => toggleFavorite(product.id)}
          className={`text-lg ${favoriteProductIds.includes(product.id) ? 'text-red-500' : 'text-slate-300 hover:text-red-400'}`}
          title="Wishlist"
        >
          ♥
        </button>
      </div>
      <h4 className="font-semibold text-slate-900">{product.name}</h4>
      <p className="text-xs text-slate-500">{product.farmer} • {product.location}</p>
      <div className="mt-3 flex items-end justify-between">
        <div>
          <p className="text-lg font-bold text-emerald-700">₹{Number(product.price || 0).toLocaleString()}</p>
          <p className="text-xs text-slate-500">{product.quantity}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              addRecentlyViewed(product.id);
              addToCart(product, 1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Add to cart
          </button>
          <button
            onClick={() => {
              addRecentlyViewed(product.id);
              handleBuyNow(product, 1);
            }}
            disabled={isBuyingProductId === product.id}
            className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {isBuyingProductId === product.id ? 'Buying...' : 'Buy'}
          </button>
        </div>
      </div>
    </div>
  );

  const renderDashboardSection = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Orders</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{dashboardStats.total_orders || orders.length}</p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
          <p className="text-sm text-slate-500">Pending Orders</p>
          <p className="mt-2 text-2xl font-bold text-amber-700">{pendingOrders}</p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
          <p className="text-sm text-slate-500">Delivered Orders</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">{deliveredOrders}</p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
          <p className="text-sm text-slate-500">Wishlist Items</p>
          <p className="mt-2 text-2xl font-bold text-rose-700">{favoriteProductIds.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Recommended Products</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recommendedProducts.slice(0, 4).map(renderProductCard)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Popular Products</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {popularProducts.map(renderProductCard)}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 mb-3">Recently Viewed</h3>
            <div className="space-y-3">
              {recentlyViewedProducts.length === 0 && (
                <p className="text-sm text-slate-500">No recently viewed products yet.</p>
              )}
              {recentlyViewedProducts.slice(0, 5).map((product) => (
                <button
                  key={product.id}
                  onClick={() => setActiveTab('browse')}
                  className="w-full text-left rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
                >
                  <p className="font-medium text-slate-900">{product.name}</p>
                  <p className="text-xs text-slate-500">₹{Number(product.price || 0).toLocaleString()}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 mb-3">Quick Order Tracking</h3>
            {selectedOrder ? (
              <>
                <p className="text-sm text-slate-500 mb-2">Order #{selectedOrder.id} • {selectedOrder.product}</p>
                <div className="space-y-2">
                  {trackingSteps.map((step, index) => (
                    <div key={step} className="flex items-center gap-2">
                      <div className={`h-2.5 w-2.5 rounded-full ${index <= trackingStepIndex ? 'bg-teal-600' : 'bg-slate-300'}`} />
                      <p className={`text-sm ${index <= trackingStepIndex ? 'text-slate-900 font-medium' : 'text-slate-500'}`}>{step}</p>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => setActiveTab('tracking')}
                  className="mt-4 text-sm font-semibold text-teal-700 hover:text-teal-900"
                >
                  Open full tracking
                </button>
              </>
            ) : (
              <p className="text-sm text-slate-500">No orders to track.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderBrowseSection = () => (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">Browse Products</h3>
        <p className="text-sm text-slate-500 mt-1">Search and add items to cart quickly.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {recommendedProducts.map(renderProductCard)}
      </div>
      {recommendedProducts.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          No products found for this search.
        </div>
      )}
    </div>
  );

  const renderOrdersSection = () => (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm overflow-x-auto">
      <h3 className="text-lg font-semibold text-slate-900 mb-4">My Orders</h3>
      <table className="w-full min-w-[680px] text-sm">
        <thead>
          <tr className="text-left text-slate-500 border-b border-slate-200">
            <th className="py-3">Order ID</th>
            <th className="py-3">Product</th>
            <th className="py-3">Status</th>
            <th className="py-3">Price</th>
            <th className="py-3">Action</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id} className="border-b border-slate-100">
              <td className="py-3">#{order.id}</td>
              <td className="py-3">{order.product}</td>
              <td className="py-3">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getOrderStatusClass(order.status)}`}>
                  {order.status}
                </span>
              </td>
              <td className="py-3">₹{Number(order.price || 0).toLocaleString()}</td>
              <td className="py-3">
                <button
                  onClick={() => {
                    setSelectedOrderId(order.id);
                    setActiveTab('tracking');
                  }}
                  className="text-teal-700 font-semibold hover:text-teal-900"
                >
                  Track
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderTrackingSection = () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className={`${dashboardTheme.panel} p-4 lg:col-span-1`}>
        <h3 className="text-lg font-semibold text-slate-900 mb-3">Select Order</h3>
        <div className="space-y-2 max-h-[380px] overflow-y-auto">
          {orders.map((order) => (
            <button
              key={order.id}
              onClick={() => setSelectedOrderId(order.id)}
              className={`w-full rounded-lg border p-3 text-left ${selectedOrder?.id === order.id ? 'border-teal-500 bg-teal-50' : 'border-slate-200 hover:bg-slate-50'}`}
            >
              <p className="font-medium text-slate-900">#{order.id} - {order.product}</p>
              <p className="text-xs text-slate-500">{order.status}</p>
            </button>
          ))}
        </div>
      </div>
      <div className={`${dashboardTheme.panel} p-5 lg:col-span-2`}>
        <h3 className="text-lg font-semibold text-slate-900 mb-1">Order Tracking</h3>
        {selectedOrder ? (
          <>
            <p className="text-sm text-slate-500 mb-4">Order #{selectedOrder.id} • {selectedOrder.product} • ₹{Number(selectedOrder.price || 0).toLocaleString()}</p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 mb-5">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                <span>Route Progress</span>
                <span>{trackingProgress}%</span>
              </div>
              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-teal-600" style={{ width: `${trackingProgress}%` }} />
              </div>
              <div className="mt-3 flex items-start justify-between gap-4 text-xs">
                <div>
                  <p className="font-semibold text-slate-800">Pickup</p>
                  <p className="text-slate-500">{trackingOrigin}</p>
                </div>
                <div className="text-slate-400 mt-2">────────▶</div>
                <div className="text-right">
                  <p className="font-semibold text-slate-800">Drop</p>
                  <p className="text-slate-500">{trackingDestination}</p>
                </div>
              </div>
            </div>
            <div className="space-y-4">
              {trackingSteps.map((step, index) => (
                <div key={step} className="flex items-center gap-4">
                  <div className={`h-4 w-4 rounded-full ${index <= trackingStepIndex ? 'bg-teal-600 ring-2 ring-teal-100' : 'bg-slate-300'}`} />
                  <p className={`text-sm ${index <= trackingStepIndex ? 'text-slate-900 font-semibold' : 'text-slate-500'}`}>{step}</p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-500">No order selected.</p>
        )}
      </div>
    </div>
  );

  const renderCartSection = () => (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900 mb-4">Cart</h3>
      <div className="space-y-3">
        {cartRows.length === 0 && <p className="text-sm text-slate-500">Your cart is empty.</p>}
        {cartRows.map((row) => (
          <div key={row.productId} className="rounded-lg border border-slate-200 p-3">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <p className="font-medium text-slate-900">{row.product.name}</p>
                <p className="text-xs text-slate-500">₹{Number(row.product.price || 0).toLocaleString()} / {row.product.quantity}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => updateCartQuantity(row.productId, row.quantity - 1)}
                  className="h-8 w-8 rounded-md border border-slate-300"
                >
                  -
                </button>
                <span className="w-8 text-center text-sm font-semibold">{row.quantity}</span>
                <button
                  onClick={() => updateCartQuantity(row.productId, row.quantity + 1)}
                  className="h-8 w-8 rounded-md border border-slate-300"
                >
                  +
                </button>
                <button
                  onClick={() => removeFromCart(row.productId)}
                  className="ml-2 rounded-md border border-red-200 px-2 py-1 text-xs text-red-700"
                >
                  Remove
                </button>
              </div>
            </div>
            <p className="mt-2 text-sm font-semibold text-emerald-700">₹{row.lineTotal.toLocaleString()}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-slate-200 pt-4">
        <p className="text-base font-semibold text-slate-900">Total: ₹{cartTotal.toLocaleString()}</p>
        <button
          onClick={handleCheckout}
          disabled={cartRows.length === 0}
          className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          Checkout
        </button>
      </div>
      {checkoutNotice && <p className="mt-3 text-sm text-emerald-700">{checkoutNotice}</p>}
    </div>
  );

  const renderWishlistSection = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-slate-900">Wishlist</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {wishlistProducts.map((product) => (
          <div key={product.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <h4 className="font-semibold text-slate-900">{product.name}</h4>
            <p className="text-sm text-emerald-700 font-semibold">₹{Number(product.price || 0).toLocaleString()}</p>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => addToCart(product, 1)}
                className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Move to Cart
              </button>
              <button
                onClick={() => toggleFavorite(product.id)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
      {wishlistProducts.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
          Wishlist is empty.
        </div>
      )}
    </div>
  );

  const renderAddressSection = () => (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      <form onSubmit={handleSaveAddress} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
        <h3 className="text-lg font-semibold text-slate-900">Add / Edit Address</h3>
        <input
          value={addressForm.label}
          onChange={(e) => setAddressForm((prev) => ({ ...prev, label: e.target.value }))}
          placeholder="Label (Home/Office)"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={addressForm.fullName}
          onChange={(e) => setAddressForm((prev) => ({ ...prev, fullName: e.target.value }))}
          placeholder="Full name"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          value={addressForm.phone}
          onChange={(e) => setAddressForm((prev) => ({ ...prev, phone: e.target.value }))}
          placeholder="Phone"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <LocationAutofillInput
          value={addressForm.address}
          onChange={(value) => setAddressForm((prev) => ({ ...prev, address: value }))}
          onDetected={(detected) => setAddressForm((prev) => ({ ...prev, address: detected.address || prev.address }))}
          placeholder="Delivery address"
          inputClass="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={addressForm.isDefault}
            onChange={(e) => setAddressForm((prev) => ({ ...prev, isDefault: e.target.checked }))}
          />
          Set as default address
        </label>
        <button className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800">
          Save Address
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900 mb-3">Saved Addresses</h3>
        <div className="space-y-3">
          {addresses.map((item) => (
            <div key={item.id} className="rounded-lg border border-slate-200 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-slate-900">{item.label} {item.isDefault && <span className="text-xs text-emerald-700">(Default)</span>}</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setAddressForm(item)}
                    className="text-xs font-semibold text-teal-700"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => setDefaultAddress(item.id)}
                    className="text-xs font-semibold text-slate-700"
                  >
                    Make Default
                  </button>
                  <button
                    onClick={() => deleteAddress(item.id)}
                    className="text-xs font-semibold text-red-600"
                  >
                    Delete
                  </button>
                </div>
              </div>
              <p className="text-sm text-slate-700">{item.fullName} • {item.phone}</p>
              <p className="text-xs text-slate-500">{item.address}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderPaymentsSection = () => (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm overflow-x-auto">
      <h3 className="text-lg font-semibold text-slate-900 mb-4">Payment History</h3>
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-slate-500">
            <th className="py-3">Date</th>
            <th className="py-3">Order</th>
            <th className="py-3">Amount</th>
            <th className="py-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((payment) => (
            <tr key={payment.id} className="border-b border-slate-100">
              <td className="py-3">{payment.date}</td>
              <td className="py-3">{payment.order}</td>
              <td className="py-3">₹{Number(payment.amount || 0).toLocaleString()}</td>
              <td className="py-3">{payment.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderNotificationsSection = () => (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900 mb-4">Notifications</h3>
      <div className="space-y-3">
        {notifications.map((note) => (
          <div key={note.id} className="rounded-lg border border-slate-200 p-3">
            <p className="text-sm font-medium text-slate-900">{note.message}</p>
            <p className="text-xs text-slate-500 mt-1">{note.time}</p>
          </div>
        ))}
      </div>
    </div>
  );

  const renderSettingsSection = () => (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 max-w-xl">
      <h3 className="text-lg font-semibold text-slate-900">Settings</h3>
      <label className="flex items-center justify-between text-sm text-slate-700">
        Email Updates
        <input
          type="checkbox"
          checked={settings.emailUpdates}
          onChange={(e) => saveSettings({ ...settings, emailUpdates: e.target.checked })}
        />
      </label>
      <label className="flex items-center justify-between text-sm text-slate-700">
        SMS Updates
        <input
          type="checkbox"
          checked={settings.smsUpdates}
          onChange={(e) => saveSettings({ ...settings, smsUpdates: e.target.checked })}
        />
      </label>
      <label className="block text-sm text-slate-700">
        Language
        <select
          value={settings.language}
          onChange={(e) => saveSettings({ ...settings, language: e.target.value })}
          className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2"
        >
          <option>English</option>
          <option>Hindi</option>
          <option>Marathi</option>
        </select>
      </label>
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return renderDashboardSection();
      case 'browse':
        return renderBrowseSection();
      case 'orders':
        return renderOrdersSection();
      case 'tracking':
        return renderTrackingSection();
      case 'cart':
        return renderCartSection();
      case 'wishlist':
        return renderWishlistSection();
      case 'addresses':
        return renderAddressSection();
      case 'payments':
        return renderPaymentsSection();
      case 'notifications':
        return renderNotificationsSection();
      case 'settings':
        return renderSettingsSection();
      default:
        return renderDashboardSection();
    }
  };

  return (
    <div className={dashboardTheme.page}>
      <header className={dashboardTheme.topHeader}>
        <div className="px-4 md:px-6 py-3 flex flex-col md:flex-row md:items-center gap-3 md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Buyer Dashboard</h1>
            <p className="text-xs md:text-sm text-slate-500">Simple, fast and user-friendly buying flow</p>
            <p className="mt-1 text-xs text-slate-500">
              {isRefreshing ? 'Refreshing data...' : lastUpdatedLabel}
            </p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, farmer, location..."
              className="w-full md:w-[360px] rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button className="h-9 w-9 rounded-full bg-slate-900 text-white text-sm font-bold">B</button>
          </div>
        </div>
      </header>

      <div className={dashboardTheme.shell}>
        <aside className="lg:w-64 shrink-0">
          <div className={`${dashboardTheme.sidebar} lg:sticky lg:top-24`}>
            <div className="flex lg:flex-col gap-2 overflow-x-auto pb-1 lg:pb-0">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors ${activeTab === item.id ? dashboardTheme.activeNav : dashboardTheme.idleNav}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => navigate('/login')}
              className="mt-4 w-full rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
            >
              Logout
            </button>
          </div>
        </aside>

        <main className="flex-1 min-w-0">
        {actionError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {actionError}
          </div>
        )}
        {isLoading ? (
          <div className={`${dashboardTheme.panel} px-6 py-10 text-center text-gray-600`}>Loading dashboard...</div>
        ) : (
          renderContent()
        )}
        </main>
      </div>
      <div className="fixed top-16 right-4 z-[60] space-y-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`rounded-lg px-4 py-2 text-sm shadow-lg border ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : toast.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  );
};

export default BuyerDashboard;