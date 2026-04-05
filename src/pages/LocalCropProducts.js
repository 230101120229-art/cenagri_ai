import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  addLocalCropProductToCart,
  buyLocalCropProduct,
  checkoutLocalCropProductCart,
  getLocalCropProducts,
  removeLocalCropProductCartItem,
  updateLocalCropProductCartItem,
} from '../services/api';

const CATEGORY_STYLES = {
  Seeds: { icon: '🌾', accent: 'from-amber-100 to-yellow-50', chip: 'bg-amber-100 text-amber-900' },
  Fertilizers: { icon: '🪴', accent: 'from-emerald-100 to-lime-50', chip: 'bg-emerald-100 text-emerald-900' },
  Pesticides: { icon: '🛡️', accent: 'from-rose-100 to-orange-50', chip: 'bg-rose-100 text-rose-900' },
  'Farming Tools': { icon: '🧰', accent: 'from-sky-100 to-cyan-50', chip: 'bg-sky-100 text-sky-900' },
  'Crop Produce': { icon: '🥔', accent: 'from-violet-100 to-fuchsia-50', chip: 'bg-violet-100 text-violet-900' },
  default: { icon: '🌱', accent: 'from-slate-100 to-slate-50', chip: 'bg-slate-100 text-slate-900' },
};

const MARKET_TABS = [
  { id: 'products', label: 'Products' },
  { id: 'shops', label: 'Nearby Shops' },
  { id: 'orders', label: 'My Orders' },
  { id: 'cart', label: 'Cart' },
  { id: 'offers', label: 'Offers' },
];

const currency = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

const normalizePhone = (value) => String(value || '').replace(/[^\d+]/g, '');

const waLink = (phone, message) => {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
};

const LocalCropProducts = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('products');
  const [location, setLocation] = useState(user?.location || 'Village A');
  const [distanceFilter, setDistanceFilter] = useState(10);
  const [category, setCategory] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [market, setMarket] = useState({
    summary: {
      available_products: 0,
      nearby_sellers: 0,
      active_orders: 0,
      offers: 0,
    },
    categories: [],
    products: [],
    orders: [],
    sellers: [],
    offers: [],
    recommendations: [],
    notifications: [],
  });
  const [quantityById, setQuantityById] = useState({});
  const [cart, setCart] = useState([]);
  const [selectedSeller, setSelectedSeller] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusText, setStatusText] = useState('');
  const marketplaceTopRef = useRef(null);

  const refreshMarket = useMemo(() => async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getLocalCropProducts({ location, category });
      const next = response?.data || {
        summary: {},
        categories: [],
        products: [],
        orders: [],
        sellers: [],
        offers: [],
        recommendations: [],
        notifications: [],
      };
      setMarket(next);
      setCart(next.cart || []);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Unable to load local crop product market.');
    } finally {
      setLoading(false);
    }
  }, [location, category]);

  useEffect(() => {
    refreshMarket();
  }, [refreshMarket]);

  const filteredProducts = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    return (market.products || []).filter((item) => {
      const matchesSearch = !query || [
        item.name,
        item.category,
        item.seller,
        item.location,
      ].some((value) => String(value || '').toLowerCase().includes(query));
      const matchesDistance = Number(item.distance_km || 0) <= distanceFilter;
      return matchesSearch && matchesDistance;
    });
  }, [market.products, searchText, distanceFilter]);

  const nearbySellers = useMemo(() => {
    return (market.sellers || []).filter((seller) => Number(seller.distance_km || 0) <= distanceFilter);
  }, [market.sellers, distanceFilter]);

  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0);
  }, [cart]);

  const profileName = user?.name || user?.email || 'Farmer';

  const selectedSellerProducts = useMemo(() => {
    if (!selectedSeller) return [];
    return (market.products || []).filter((item) => item.seller === selectedSeller.name);
  }, [market.products, selectedSeller]);

  const availableCategories = useMemo(() => {
    const list = market.categories || [];
    if (list.length) return list;
    return [{ id: 'all', label: 'All', count: filteredProducts.length }];
  }, [market.categories, filteredProducts.length]);

  const topOffers = useMemo(() => (market.offers || []).slice(0, 3), [market.offers]);

  const notifications = useMemo(() => (market.notifications || []).slice(0, 4), [market.notifications]);

  const updateQuantity = (productId, value) => {
    const nextValue = Math.max(1, Number(value || 1));
    setQuantityById((prev) => ({ ...prev, [productId]: nextValue }));
  };

  const addToCart = async (product) => {
    const quantity = Math.max(1, Number(quantityById[product.id] || 1));
    try {
      setError('');
      const response = await addLocalCropProductToCart({ productId: product.id, quantity });
      setMarket(response?.data || market);
      setCart(response?.data?.cart || []);
      setStatusText(`${product.name} cart me add ho gaya.`);
      setActiveTab('cart');
    } catch (err) {
      setError(err?.response?.data?.detail || 'Cart me add nahi ho paya.');
    }
  };

  const removeCartItem = async (productId) => {
    try {
      setError('');
      const response = await removeLocalCropProductCartItem(productId);
      setMarket(response?.data || market);
      setCart(response?.data?.cart || []);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Cart item remove nahi hua.');
    }
  };

  const changeCartQuantity = async (productId, quantity) => {
    try {
      setError('');
      const response = await updateLocalCropProductCartItem({ productId, quantity: Math.max(1, quantity) });
      setMarket(response?.data || market);
      setCart(response?.data?.cart || []);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Cart quantity update nahi hui.');
    }
  };

  const checkoutCart = async () => {
    if (cart.length === 0) return;
    try {
      setCheckoutLoading(true);
      setError('');
      const response = await checkoutLocalCropProductCart();
      setMarket(response?.data || market);
      setCart(response?.data?.cart || []);
      setStatusText('Checkout successful. Orders My Orders section me dikh rahe hain.');
      setActiveTab('orders');
    } catch (err) {
      setError(err?.response?.data?.detail || 'Checkout complete nahi ho paya.');
    } finally {
      setCheckoutLoading(false);
    }
  };

  const placeDirectOrder = async (item, quantity) => {
    try {
      setError('');
      await buyLocalCropProduct({ productId: item.id, buyerName: profileName, quantity });
      await refreshMarket();
      setStatusText(`${item.name} ka order place ho gaya.`);
      setActiveTab('orders');
    } catch (err) {
      setError(err?.response?.data?.detail || 'Order place nahi ho paya.');
    }
  };

  return (
    <div ref={marketplaceTopRef} className="min-h-screen bg-[radial-gradient(circle_at_top_right,_rgba(52,211,153,0.20),_transparent_34%),radial-gradient(circle_at_top_left,_rgba(250,204,21,0.18),_transparent_28%),linear-gradient(180deg,#f8fafc_0%,#eefaf2_45%,#f8fafc_100%)] pb-20">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-8">
        <section className="relative overflow-hidden rounded-[30px] border border-emerald-300/40 bg-[linear-gradient(135deg,#052e16_0%,#166534_38%,#15803d_100%)] p-6 text-white shadow-[0_25px_60px_rgba(5,46,22,0.34)] sm:p-8">
          <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-emerald-300/25 blur-2xl" />
          <div className="absolute -left-8 bottom-0 h-32 w-32 rounded-full bg-amber-200/25 blur-2xl" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl space-y-3">
              <p className="text-xs uppercase tracking-[0.34em] text-emerald-100">Local Crop Product Market</p>
              <h1 className="text-3xl font-black leading-tight sm:text-4xl">Local location ke basis par crop-related products buy karo.</h1>
              <p className="max-w-2xl text-sm text-emerald-100 sm:text-base">Seeds, fert, pesticides aur tools ko nearby sellers se compare karke direct order ya cart checkout karo.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Products', value: market.summary?.available_products || 0 },
                { label: 'Sellers', value: market.summary?.nearby_sellers || 0 },
                { label: 'Orders', value: market.summary?.active_orders || 0 },
                { label: 'Offers', value: market.summary?.offers || 0 },
              ].map((card) => (
                <div key={card.label} className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur">
                  <p className="text-xs text-emerald-100">{card.label}</p>
                  <p className="mt-1 text-2xl font-black text-white">{card.value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="sticky top-4 z-20 rounded-3xl border border-slate-200 bg-white/90 p-4 shadow-[0_16px_36px_rgba(15,23,42,0.08)] backdrop-blur">
          <div className="grid gap-3 md:grid-cols-[1.1fr,0.95fr,220px,auto]">
            <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
              <span className="font-semibold text-slate-500">Search</span>
              <input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Seed, fertilizer, seller"
                className="w-full min-w-0 bg-transparent text-slate-800 outline-none"
              />
            </label>
            <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
              <span className="font-semibold text-slate-500">Location</span>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Village / mandi"
                className="w-full min-w-0 bg-transparent text-slate-800 outline-none"
              />
            </label>
            <select
              value={distanceFilter}
              onChange={(e) => setDistanceFilter(Number(e.target.value))}
              className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none"
            >
              <option value={3}>Within 3 km</option>
              <option value={5}>Within 5 km</option>
              <option value={10}>Within 10 km</option>
              <option value={25}>Within 25 km</option>
            </select>
            <button
              type="button"
              onClick={() => refreshMarket()}
              className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Refresh
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {availableCategories.map((item) => {
              const selected = category === item.id || (item.id === 'all' && category === 'all');
              const style = CATEGORY_STYLES[item.id] || CATEGORY_STYLES.default;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCategory(item.id === 'all' ? 'all' : item.id);
                    setActiveTab('products');
                  }}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition ${selected ? 'border-emerald-400 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-white text-slate-700'}`}
                >
                  <span>{style.icon}</span>
                  <span>{item.label}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">{item.count || 0}</span>
                </button>
              );
            })}
          </div>
        </section>

        {(loading || error || statusText) && (
          <section className="space-y-2">
            {loading && <p className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">Marketplace load ho raha hai...</p>}
            {error && <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
            {statusText && <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{statusText}</p>}
          </section>
        )}

        <section className="flex flex-wrap gap-2">
          {MARKET_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${activeTab === tab.id ? 'bg-emerald-700 text-white shadow' : 'bg-white text-slate-700 border border-slate-200'}`}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
          >
            Profile
          </button>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.3fr,0.7fr]">
          <div className="space-y-6">
            {activeTab === 'products' && (
              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Popular Products</p>
                    <h2 className="mt-1 text-2xl font-black text-slate-900">Buy ya add to cart</h2>
                  </div>
                  <p className="text-sm text-slate-500">{filteredProducts.length} matched products</p>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {filteredProducts.map((item) => {
                    const style = CATEGORY_STYLES[item.category] || CATEGORY_STYLES.default;
                    const quantity = Number(quantityById[item.id] || 1);
                    return (
                      <article key={item.id} className="overflow-hidden rounded-3xl border border-slate-200">
                        <div className={`bg-gradient-to-br ${style.accent} p-5`}>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${style.chip}`}>{item.category}</span>
                              <h3 className="mt-3 text-xl font-black text-slate-900">{item.name}</h3>
                              <p className="mt-1 text-sm text-slate-700">{item.seller} • {item.location}</p>
                            </div>
                            <span className="text-4xl">{style.icon}</span>
                          </div>
                        </div>

                        <div className="space-y-4 p-5">
                          <div className="grid grid-cols-2 gap-3 text-sm">
                            <div className="rounded-2xl bg-slate-50 px-3 py-2"><p className="text-slate-500">Price</p><p className="font-bold text-slate-900">{currency(item.price)}/{item.unit}</p></div>
                            <div className="rounded-2xl bg-slate-50 px-3 py-2"><p className="text-slate-500">Stock</p><p className="font-bold text-slate-900">{item.stock}</p></div>
                            <div className="rounded-2xl bg-slate-50 px-3 py-2"><p className="text-slate-500">Distance</p><p className="font-bold text-slate-900">{item.distance_km} km</p></div>
                            <div className="rounded-2xl bg-slate-50 px-3 py-2"><p className="text-slate-500">Rating</p><p className="font-bold text-slate-900">⭐ {item.rating}</p></div>
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            <div className="inline-flex items-center overflow-hidden rounded-2xl border border-slate-300">
                              <button type="button" onClick={() => updateQuantity(item.id, Math.max(1, quantity - 1))} className="px-3 py-2">-</button>
                              <input
                                type="number"
                                min="1"
                                value={quantity}
                                onChange={(e) => updateQuantity(item.id, e.target.value)}
                                className="w-16 border-x border-slate-300 px-2 py-2 text-center outline-none"
                              />
                              <button type="button" onClick={() => updateQuantity(item.id, quantity + 1)} className="px-3 py-2">+</button>
                            </div>
                            <button type="button" onClick={() => addToCart(item)} className="rounded-2xl border border-slate-200 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white">Add to Cart</button>
                            <button type="button" onClick={() => placeDirectOrder(item, quantity)} className="rounded-2xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white">Buy Now</button>
                            <button
                              type="button"
                              onClick={() => setSelectedSeller({
                                name: item.seller,
                                location: item.seller_location || item.location,
                                distance_km: item.distance_km,
                                phone: item.seller_phone,
                                rating: item.rating,
                                products_count: (market.products || []).filter((product) => product.seller === item.seller).length,
                              })}
                              className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"
                            >
                              Seller Profile
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                  {filteredProducts.length === 0 && (
                    <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-500">
                      Is filter me koi product nahi mila. Search ya distance change karo.
                    </div>
                  )}
                </div>
              </section>
            )}

            {activeTab === 'shops' && (
              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Nearby Sellers</p>
                    <h2 className="mt-1 text-2xl font-black text-slate-900">Location-based dukaan list</h2>
                  </div>
                  <p className="text-sm text-slate-500">{nearbySellers.length} sellers in {distanceFilter} km</p>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {nearbySellers.map((seller) => (
                    <article key={seller.name} className="rounded-2xl border border-slate-200 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-base font-bold text-slate-900">{seller.name}</h3>
                          <p className="text-sm text-slate-600">{seller.location}</p>
                        </div>
                        <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-900">{seller.distance_km} km</span>
                      </div>
                      <p className="mt-3 text-xs text-slate-500">{seller.products_count} products • ⭐ {seller.rating} • {seller.phone}</p>
                      <button type="button" onClick={() => setSelectedSeller(seller)} className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white">View Seller</button>
                    </article>
                  ))}
                  {nearbySellers.length === 0 && <p className="text-sm text-slate-500">Is distance range me koi seller nahi mila.</p>}
                </div>
              </section>
            )}

            {activeTab === 'orders' && (
              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">My Orders</p>
                    <h2 className="mt-1 text-2xl font-black text-slate-900">Track order status</h2>
                  </div>
                  <span className="text-sm text-slate-500">{(market.orders || []).length} orders</span>
                </div>
                <div className="mt-4 space-y-3">
                  {(market.orders || []).map((order) => (
                    <article key={order.id} className="rounded-2xl border border-slate-200 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-slate-900">#{order.id} • {order.product_name}</p>
                          <p className="mt-1 text-xs text-slate-500">{order.seller || 'Seller'} • Qty {order.quantity} • {currency(order.total)}</p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          order.status === 'Delivered' ? 'bg-emerald-100 text-emerald-900' :
                          order.status === 'Shipped' ? 'bg-sky-100 text-sky-900' :
                          order.status === 'Confirmed' ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-800'
                        }`}>{order.status}</span>
                      </div>
                    </article>
                  ))}
                  {!(market.orders || []).length && <p className="text-sm text-slate-500">Abhi tak koi order place nahi hua.</p>}
                </div>
              </section>
            )}

            {activeTab === 'cart' && (
              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Cart</p>
                    <h2 className="mt-1 text-2xl font-black text-slate-900">Ek saath multiple products buy karo</h2>
                  </div>
                  <span className="text-sm text-slate-500">{cart.length} items</span>
                </div>
                <div className="mt-4 space-y-3">
                  {cart.map((item) => (
                    <article key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-900">{item.name}</p>
                          <p className="mt-1 text-xs text-slate-500">{item.quantity} {item.unit} • {item.seller}</p>
                        </div>
                        <button type="button" onClick={() => removeCartItem(item.id)} className="text-sm font-semibold text-rose-700">Remove</button>
                      </div>
                      <div className="mt-3 inline-flex items-center overflow-hidden rounded-2xl border border-slate-300">
                        <button type="button" onClick={() => changeCartQuantity(item.product_id || item.id, Math.max(1, Number(item.quantity || 1) - 1))} className="px-3 py-2">-</button>
                        <span className="border-x border-slate-300 px-3 py-2 text-sm text-slate-900">{item.quantity}</span>
                        <button type="button" onClick={() => changeCartQuantity(item.product_id || item.id, Number(item.quantity || 1) + 1)} className="px-3 py-2">+</button>
                      </div>
                      <p className="mt-3 text-sm font-semibold text-slate-900">{currency(Number(item.price || 0) * Number(item.quantity || 0))}</p>
                    </article>
                  ))}
                  {!cart.length && <p className="text-sm text-slate-500">Cart abhi empty hai.</p>}
                </div>

                <div className="mt-4 rounded-2xl bg-slate-950 p-4 text-white">
                  <div className="flex items-center justify-between text-sm"><span>Total</span><span className="text-lg font-bold">{currency(cartTotal)}</span></div>
                  <button
                    type="button"
                    onClick={checkoutCart}
                    disabled={checkoutLoading || cart.length === 0}
                    className="mt-4 w-full rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 disabled:opacity-60"
                  >
                    {checkoutLoading ? 'Processing...' : 'Checkout'}
                  </button>
                </div>
              </section>
            )}

            {activeTab === 'offers' && (
              <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Offers</p>
                    <h2 className="mt-1 text-2xl font-black text-slate-900">Active deals aur seasonal recommendations</h2>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  {(market.offers || []).map((offer) => (
                    <article key={`${offer.product_id}-${offer.title}`} className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
                      <p className="font-semibold text-rose-900">{offer.title}</p>
                      <p className="mt-1 text-xs text-rose-700">{offer.seller} • {offer.location}</p>
                    </article>
                  ))}
                  {!(market.offers || []).length && <p className="text-sm text-slate-500">Filhaal koi offer active nahi hai.</p>}
                </div>

                <div className="mt-6 space-y-3">
                  <p className="text-sm font-semibold text-slate-900">Farming Recommendations</p>
                  {(market.recommendations || []).map((item) => (
                    <div key={item} className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                      {item}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="space-y-6">
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Quick Snapshot</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">Buyer: <b>{profileName}</b></div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">Location: <b>{location || 'Not set'}</b></div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">Current Category: <b>{category === 'all' ? 'All' : category}</b></div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">Cart Total: <b>{currency(cartTotal)}</b></div>
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Top Offers</p>
              <div className="mt-3 space-y-3">
                {topOffers.map((offer) => (
                  <article key={`${offer.product_id}-${offer.title}-quick`} className="rounded-2xl border border-amber-200 bg-amber-50 p-3">
                    <p className="text-sm font-semibold text-amber-900">{offer.title}</p>
                    <p className="mt-1 text-xs text-amber-700">{offer.seller}</p>
                  </article>
                ))}
                {topOffers.length === 0 && <p className="text-sm text-slate-500">No offers right now.</p>}
              </div>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Notifications</p>
              <div className="mt-3 space-y-3">
                {notifications.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-sky-100 bg-sky-50 px-3 py-2 text-sm text-sky-900">{item.message}</div>
                ))}
                {notifications.length === 0 && <p className="text-sm text-slate-500">Abhi koi naya alert nahi hai.</p>}
              </div>
            </section>
          </aside>
        </section>

        {selectedSeller && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 px-4 py-6">
            <div className="w-full max-w-xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
              <div className="bg-[linear-gradient(135deg,#0f172a_0%,#166534_100%)] px-6 py-5 text-white">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.25em] text-emerald-200">Seller Profile</p>
                    <h3 className="mt-2 text-2xl font-bold">{selectedSeller.name}</h3>
                    <p className="text-sm text-emerald-100 mt-1">{selectedSeller.location} • {selectedSeller.distance_km} km away</p>
                  </div>
                  <button type="button" onClick={() => setSelectedSeller(null)} className="text-2xl leading-none text-white/80 hover:text-white">&times;</button>
                </div>
              </div>
              <div className="p-6 space-y-5">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-2xl bg-slate-50 px-4 py-3">
                    <p className="text-slate-500">Rating</p>
                    <p className="mt-1 font-bold text-slate-900">⭐ {selectedSeller.rating}</p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 px-4 py-3">
                    <p className="text-slate-500">Products</p>
                    <p className="mt-1 font-bold text-slate-900">{selectedSellerProducts.length || selectedSeller.products_count || 0}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  {normalizePhone(selectedSeller.phone) && (
                    <a href={`tel:${normalizePhone(selectedSeller.phone)}`} className="rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700">
                      Call Seller
                    </a>
                  )}
                  {waLink(selectedSeller.phone, `Namaste! ${selectedSeller.name} ke products ke baare me jankari chahiye.`) && (
                    <a href={waLink(selectedSeller.phone, `Namaste! ${selectedSeller.name} ke products ke baare me jankari chahiye.`)} target="_blank" rel="noreferrer" className="rounded-2xl border border-green-300 bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-800">
                      WhatsApp Seller
                    </a>
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Available products</p>
                  <div className="mt-3 space-y-3 max-h-64 overflow-y-auto pr-1">
                    {selectedSellerProducts.map((item) => (
                      <div key={item.id} className="rounded-2xl border border-slate-200 px-4 py-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold text-slate-900">{item.name}</p>
                            <p className="text-xs text-slate-500 mt-1">{item.category} • {currency(item.price)}/{item.unit}</p>
                          </div>
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">Stock {item.stock}</span>
                        </div>
                      </div>
                    ))}
                    {!selectedSellerProducts.length && <p className="text-sm text-slate-500">Seller products load nahi hue.</p>}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LocalCropProducts;