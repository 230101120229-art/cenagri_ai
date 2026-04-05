import { useState } from 'react';

const Orders = () => {
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [orders] = useState([
    {
      id: 'ORD001',
      date: '2024-03-08',
      seller: 'Rajesh Kumar',
      crop: 'Tomato',
      quantity: 50,
      unit: 'kg',
      pricePerUnit: 60,
      totalPrice: 3000,
      status: 'delivered',
      paymentStatus: 'paid',
      deliveryDate: '2024-03-10',
      location: 'Pune, Maharashtra',
      rating: 5,
      reviewed: true,
      items: [{ name: 'Tomato (Premium Grade)', qty: 50, price: 60 }]
    },
    {
      id: 'ORD002',
      date: '2024-03-09',
      seller: 'Priya Singh',
      crop: 'Potato',
      quantity: 80,
      unit: 'kg',
      pricePerUnit: 45,
      totalPrice: 3600,
      status: 'in_transit',
      paymentStatus: 'paid',
      deliveryDate: '2024-03-12',
      location: 'Nashik, Maharashtra',
      rating: 0,
      reviewed: false,
      items: [{ name: 'Potato (Standard Grade)', qty: 80, price: 45 }]
    },
    {
      id: 'ORD003',
      date: '2024-03-07',
      seller: 'Vikram Desai',
      crop: 'Onion',
      quantity: 60,
      unit: 'kg',
      pricePerUnit: 50,
      totalPrice: 3000,
      status: 'delivered',
      paymentStatus: 'paid',
      deliveryDate: '2024-03-09',
      location: 'Aurangabad, Maharashtra',
      rating: 4,
      reviewed: true,
      items: [{ name: 'Onion (Red)', qty: 60, price: 50 }]
    },
    {
      id: 'ORD004',
      date: '2024-03-10',
      seller: 'Neha Patel',
      crop: 'Grape',
      quantity: 30,
      unit: 'kg',
      pricePerUnit: 300,
      totalPrice: 9000,
      status: 'pending',
      paymentStatus: 'pending',
      deliveryDate: 'TBD',
      location: 'Nashik, Maharashtra',
      rating: 0,
      reviewed: false,
      items: [{ name: 'Grape (Green)', qty: 30, price: 300 }]
    },
    {
      id: 'ORD005',
      date: '2024-03-05',
      seller: 'Amit Sharma',
      crop: 'Chili',
      quantity: 25,
      unit: 'kg',
      pricePerUnit: 120,
      totalPrice: 3000,
      status: 'delivered',
      paymentStatus: 'paid',
      deliveryDate: '2024-03-07',
      location: 'Pune, Maharashtra',
      rating: 5,
      reviewed: true,
      items: [{ name: 'Chili (Green)', qty: 25, price: 120 }]
    },
    {
      id: 'ORD006',
      date: '2024-03-06',
      seller: 'Fatima Khan',
      crop: 'Orange',
      quantity: 40,
      unit: 'kg',
      pricePerUnit: 75,
      totalPrice: 3000,
      status: 'cancelled',
      paymentStatus: 'refunded',
      deliveryDate: 'Cancelled',
      location: 'Nashik, Maharashtra',
      rating: 0,
      reviewed: false,
      items: [{ name: 'Orange (Sunburst)', qty: 40, price: 75 }]
    }
  ]);

  const filteredOrders = orders.filter(order => {
    const statusMatch = filterStatus === 'all' || order.status === filterStatus;
    const searchMatch = 
      searchTerm === '' ||
      order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.crop.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.seller.toLowerCase().includes(searchTerm.toLowerCase());
    return statusMatch && searchMatch;
  });

  const getStatusBadge = (status) => {
    const badges = {
      'pending': 'bg-yellow-100 text-yellow-800 border border-yellow-300',
      'in_transit': 'bg-cyan-100 text-cyan-800 border border-cyan-300',
      'delivered': 'bg-green-100 text-green-800 border border-green-300',
      'cancelled': 'bg-red-100 text-red-800 border border-red-300'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status) => {
    const labels = {
      'pending': '⏳ Pending',
      'in_transit': '🚚 In Transit',
      'delivered': '✅ Delivered',
      'cancelled': '❌ Cancelled'
    };
    return labels[status] || status;
  };

  const getPaymentBadge = (status) => {
    const badges = {
      'paid': 'bg-green-200 text-green-800',
      'pending': 'bg-yellow-200 text-yellow-800',
      'refunded': 'bg-cyan-200 text-cyan-800'
    };
    return badges[status] || 'bg-gray-200 text-gray-800';
  };

  const stats = {
    total: orders.length,
    pending: orders.filter(o => o.status === 'pending').length,
    in_transit: orders.filter(o => o.status === 'in_transit').length,
    delivered: orders.filter(o => o.status === 'delivered').length,
    cancelled: orders.filter(o => o.status === 'cancelled').length,
    totalSpent: orders.reduce((acc, o) => acc + o.totalPrice, 0)
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 truncate overflow-hidden text-ellipsis whitespace-nowrap">📦 मेरे ऑर्डर</h1>
              <p className="text-sm text-gray-600 mt-1 truncate overflow-hidden text-ellipsis whitespace-nowrap">अपनी फसल खरीद को ट्रैक करें</p>
            </div>
            <p className="text-sm text-gray-500">{filteredOrders.length} ऑर्डर दिख रहे हैं</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
          <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition">
            <p className="text-xs text-slate-600 font-semibold truncate overflow-hidden text-ellipsis whitespace-nowrap">कुल ऑर्डर</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</p>
            <p className="text-xs text-slate-500 mt-0.5">📦</p>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm border border-yellow-100 hover:shadow-md transition">
            <p className="text-xs text-yellow-600 font-semibold">Pending</p>
            <p className="text-2xl font-bold text-yellow-700 mt-1">{stats.pending}</p>
            <p className="text-xs text-yellow-500 mt-0.5">⏳</p>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm border border-cyan-100 hover:shadow-md transition">
            <p className="text-xs text-cyan-600 font-semibold">In Transit</p>
            <p className="text-2xl font-bold text-cyan-700 mt-1">{stats.in_transit}</p>
            <p className="text-xs text-cyan-500 mt-0.5">🚚</p>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm border border-green-100 hover:shadow-md transition">
            <p className="text-xs text-green-600 font-semibold">Delivered</p>
            <p className="text-2xl font-bold text-green-700 mt-1">{stats.delivered}</p>
            <p className="text-xs text-green-500 mt-0.5">✅</p>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-sm border border-red-100 hover:shadow-md transition">
            <p className="text-xs text-red-600 font-semibold">Cancelled</p>
            <p className="text-2xl font-bold text-red-700 mt-1">{stats.cancelled}</p>
            <p className="text-xs text-red-500 mt-0.5">❌</p>
          </div>

          <div className="bg-gradient-to-br from-slate-900 to-teal-900 text-white p-4 rounded-xl shadow-sm hover:shadow-md transition">
            <p className="text-xs font-semibold opacity-90">कुल खर्च</p>
            <p className="text-xl font-bold mt-1">₹{stats.totalSpent.toLocaleString()}</p>
            <p className="text-xs opacity-75 mt-0.5">💰</p>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">🔍 ऑर्डर खोजें</label>
              <input
                type="text"
                placeholder="Order ID, फसल या विक्रेता खोजें..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-3 focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">📊 Status से फ़िल्टर करें</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full border border-slate-200 rounded-lg p-3 focus:ring-2 focus:ring-teal-500 focus:border-transparent transition"
              >
                <option value="all">सभी ऑर्डर</option>
                <option value="pending">⏳ Pending</option>
                <option value="in_transit">🚚 In Transit</option>
                <option value="delivered">✅ Delivered</option>
                <option value="cancelled">❌ Cancelled</option>
              </select>
            </div>
          </div>
        </div>
        </div>

        {/* Orders List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredOrders.length === 0 ? (
          <div className="lg:col-span-2 bg-white p-12 rounded-2xl shadow text-center">
            <div className="text-5xl mb-3">📦</div>
            <p className="text-gray-600 text-lg font-medium">आपको कोई ऑर्डर नहीं मिला</p>
            <p className="text-gray-400 text-sm mt-2">अपने खोज को adjust करके try करें</p>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <article key={order.id} className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all flex flex-col overflow-hidden border border-slate-100">
              {/* Top Section - Crop & Status */}
              <div className="bg-gradient-to-r from-slate-50 to-teal-50 p-4 border-b border-slate-100">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="text-4xl">
                      {order.crop === 'Tomato' && '🍅'}
                      {order.crop === 'Potato' && '🥔'}
                      {order.crop === 'Onion' && '🧅'}
                      {order.crop === 'Grape' && '🍇'}
                      {order.crop === 'Chili' && '🌶️'}
                      {order.crop === 'Orange' && '🍊'}
                    </div>
                    <div>
                      <h3 className="text-xl font-extrabold text-slate-900">{order.crop}</h3>
                      <p className="text-xs text-slate-600">Order #{order.id}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-green-700">₹{order.totalPrice.toLocaleString()}</p>
                    <p className="text-xs text-slate-600">{order.quantity} {order.unit}</p>
                  </div>
                </div>
                <div className="flex gap-2 flex-wrap">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadge(order.status)}`}>
                    {getStatusLabel(order.status)}
                  </span>
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getPaymentBadge(order.paymentStatus)}`}>
                    {order.paymentStatus === 'paid' ? '💳 Paid' : order.paymentStatus === 'pending' ? '⏳ Pending' : '🔄 Refunded'}
                  </span>
                </div>
              </div>

              {/* Details Section */}
              <div className="flex-1 p-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-slate-600 font-semibold">👤 Seller</p>
                    <p className="text-sm font-bold text-slate-900">{order.seller}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-600 font-semibold">📍 Location</p>
                    <p className="text-sm font-bold text-slate-900">{order.location}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-600 font-semibold">💵 Price/Unit</p>
                    <p className="text-sm font-bold text-slate-900">₹{order.pricePerUnit}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-600 font-semibold">📅 Delivery</p>
                    <p className="text-sm font-bold text-slate-900">{order.deliveryDate}</p>
                  </div>
                </div>
              </div>

              {/* Rating Section (if delivered) */}
              {order.status === 'delivered' && (
                <div className="px-4 py-3 bg-cyan-50 border-y border-cyan-200">
                  {order.reviewed ? (
                    <p className="text-xs text-slate-600">⭐ Your rating: {order.rating}/5</p>
                  ) : (
                    <p className="text-xs text-slate-600">⭐ Rate this order to help others</p>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 p-4 border-t border-slate-100">
                {order.status === 'pending' && (
                  <>
                    <button className="bg-teal-600 text-white py-2 px-3 rounded-lg hover:bg-teal-700 font-semibold text-xs transition">
                      💬 Contact
                    </button>
                    <button className="bg-red-600 text-white py-2 px-3 rounded-lg hover:bg-red-700 font-semibold text-xs transition">
                      ❌ Cancel
                    </button>
                  </>
                )}
                {order.status === 'in_transit' && (
                  <>
                    <button className="bg-green-600 text-white py-2 px-3 rounded-lg hover:bg-green-700 font-semibold text-xs transition">
                      📍 Track
                    </button>
                    <button className="bg-teal-600 text-white py-2 px-3 rounded-lg hover:bg-teal-700 font-semibold text-xs transition">
                      💬 Contact
                    </button>
                  </>
                )}
                {order.status === 'delivered' && (
                  <>
                    <button className="bg-slate-700 text-white py-2 px-3 rounded-lg hover:bg-slate-800 font-semibold text-xs transition">
                      🔄 Reorder
                    </button>
                    <button className="bg-gray-600 text-white py-2 px-3 rounded-lg hover:bg-gray-700 font-semibold text-xs transition">
                      📄 Invoice
                    </button>
                  </>
                )}
                {order.status === 'cancelled' && (
                  <button className="col-span-2 bg-teal-600 text-white py-2 px-3 rounded-lg hover:bg-teal-700 font-semibold text-xs transition">
                    🛒 Order Again
                  </button>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
};

export default Orders;