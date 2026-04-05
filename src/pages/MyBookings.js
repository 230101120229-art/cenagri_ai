import { useState } from 'react';

const MyBookings = () => {
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [bookings] = useState([
    {
      id: 'BK001',
      type: 'storage',
      crop: 'Tomato',
      farmer: 'Rajesh Kumar',
      facility: 'Pune Central Warehouse',
      quantity: 450,
      unit: 'quintal',
      startDate: '2024-03-10',
      endDate: '2024-09-10',
      duration: '6 months',
      rate: '₹50/quintal/month',
      totalCost: '₹13,500',
      status: 'active',
      temperature: '18-22°C',
      humidity: '40-50%',
      occupancy: '85%'
    },
    {
      id: 'BK002',
      type: 'transport',
      crop: 'Potato',
      farmer: 'Priya Singh',
      facility: 'Express Logistics',
      quantity: 320,
      unit: 'quintal',
      startDate: '2024-03-10',
      endDate: '2024-03-12',
      duration: '2 days',
      rate: '₹4/quintal/km',
      totalCost: '₹5,760',
      status: 'completed',
      distance: 450,
      location: 'Nashik → Bangalore',
      vehicle: 'Open Truck'
    },
    {
      id: 'BK003',
      type: 'storage',
      crop: 'Onion',
      farmer: 'Vikram Desai',
      facility: 'Aurangabad Facility',
      quantity: 280,
      unit: 'quintal',
      startDate: '2024-03-03',
      endDate: '2024-09-03',
      duration: '6 months',
      rate: '₹35/quintal/month',
      totalCost: '₹5,880',
      status: 'active',
      temperature: '16-21°C',
      humidity: '38-48%',
      occupancy: '45%'
    },
    {
      id: 'BK004',
      type: 'transport',
      crop: 'Grape',
      farmer: 'Neha Patel',
      facility: 'DeliverAll Express',
      quantity: 120,
      unit: 'quintal',
      startDate: '2024-02-17',
      endDate: '2024-02-20',
      duration: '3 days',
      rate: '₹6/quintal/km',
      totalCost: '₹2,160',
      status: 'completed',
      distance: 380,
      location: 'Nashik → Ahmedabad',
      vehicle: 'Refrigerated Container'
    },
    {
      id: 'BK005',
      type: 'storage',
      crop: 'Chili',
      farmer: 'Amit Sharma',
      facility: 'Pune Central Warehouse',
      quantity: 200,
      unit: 'quintal',
      startDate: '2024-03-15',
      endDate: '2024-06-15',
      duration: '3 months',
      rate: '₹55/quintal/month',
      totalCost: '₹3,300',
      status: 'upcoming',
      temperature: '18-22°C',
      humidity: '40-50%',
      occupancy: 'TBD'
    },
    {
      id: 'BK006',
      type: 'transport',
      crop: 'Orange',
      farmer: 'Fatima Khan',
      facility: 'National Transport',
      quantity: 200,
      unit: 'quintal',
      startDate: '2024-03-04',
      endDate: '2024-03-05',
      duration: '1 day',
      rate: '₹4/quintal/km',
      totalCost: '₹480',
      status: 'completed',
      distance: 120,
      location: 'Nashik → Pune',
      vehicle: 'Open Truck'
    },
    {
      id: 'BK007',
      type: 'storage',
      crop: 'Grape',
      farmer: 'Sanjay Kumar',
      facility: 'Nashik Storage Hub',
      quantity: 150,
      unit: 'quintal',
      startDate: '2024-03-12',
      endDate: '2024-10-12',
      duration: '7 months',
      rate: '₹60/quintal/month',
      totalCost: '₹6,300',
      status: 'upcoming',
      temperature: '15-18°C',
      humidity: '35-40%',
      occupancy: 'TBD'
    },
    {
      id: 'BK008',
      type: 'transport',
      crop: 'Potato',
      farmer: 'Mohit Singh',
      facility: 'Sharma Transport Co.',
      quantity: 500,
      unit: 'quintal',
      startDate: '2024-03-11',
      endDate: '2024-03-13',
      duration: '2 days',
      rate: '₹5/quintal/km',
      totalCost: '₹3,500',
      status: 'active',
      distance: 140,
      location: 'Pune → Mumbai',
      vehicle: 'Refrigerated Truck'
    }
  ]);

  const filteredBookings = bookings.filter(booking => {
    const typeMatch = filterType === 'all' || booking.type === filterType;
    const statusMatch = filterStatus === 'all' || booking.status === filterStatus;
    const searchMatch = 
      searchTerm === '' ||
      booking.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.crop.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.farmer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.facility.toLowerCase().includes(searchTerm.toLowerCase());
    return typeMatch && statusMatch && searchMatch;
  });

  const getStatusBadge = (status) => {
    const badges = {
      'active': 'bg-green-100 text-green-800 border border-green-300',
      'upcoming': 'bg-cyan-100 text-cyan-800 border border-cyan-300',
      'completed': 'bg-gray-100 text-gray-800 border border-gray-300'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status) => {
    const labels = {
      'active': '✅ Active',
      'upcoming': '📅 Upcoming',
      'completed': '✓ Completed'
    };
    return labels[status] || status;
  };

  const stats = {
    total: bookings.length,
    storage: bookings.filter(b => b.type === 'storage').length,
    transport: bookings.filter(b => b.type === 'transport').length,
    active: bookings.filter(b => b.status === 'active').length,
    totalSpent: bookings.reduce((acc, b) => acc + parseInt(b.totalCost.replace('₹', '')), 0)
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-800">My Bookings</h1>
        <p className="text-gray-600 mt-2">Manage your storage and transport bookings in one place</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-8">
        <div className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-xs font-semibold">Total Bookings</p>
              <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
            </div>
            <div className="text-2xl">📋</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-xs font-semibold">Storage</p>
              <p className="text-2xl font-bold text-teal-700">{stats.storage}</p>
            </div>
            <div className="text-2xl">🏭</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-xs font-semibold">Transport</p>
              <p className="text-2xl font-bold text-slate-700">{stats.transport}</p>
            </div>
            <div className="text-2xl">🚚</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-xs font-semibold">Active</p>
              <p className="text-2xl font-bold text-green-700">{stats.active}</p>
            </div>
            <div className="text-2xl">✅</div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white p-4 rounded-lg shadow hover:shadow-lg transition col-span-2">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-xs font-semibold opacity-90">Total Invested</p>
              <p className="text-2xl font-bold">₹{stats.totalSpent.toLocaleString()}</p>
            </div>
            <div className="text-2xl">💰</div>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Search Bookings</label>
            <input
              type="text"
              placeholder="Search by ID, crop, farmer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Booking Type</label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            >
              <option value="all">All Types</option>
              <option value="storage">Storage Only</option>
              <option value="transport">Transport Only</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="upcoming">Upcoming</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div className="flex items-end">
            <button 
              onClick={() => {
                setSearchTerm('');
                setFilterType('all');
                setFilterStatus('all');
              }}
              className="w-full bg-gray-300 text-gray-800 py-3 rounded-lg hover:bg-gray-400 font-semibold transition"
            >
              🔄 Reset
            </button>
          </div>
        </div>
      </div>

      {/* Bookings Grid */}
      <div className="space-y-6">
        {filteredBookings.length === 0 ? (
          <div className="bg-white p-12 rounded-lg shadow text-center">
            <p className="text-gray-600 text-lg">No bookings found matching your filters.</p>
          </div>
        ) : (
          filteredBookings.map((booking) => (
            <div key={booking.id} className={`bg-white p-6 rounded-lg shadow hover:shadow-xl transition border-l-4 ${booking.type === 'storage' ? 'border-cyan-500' : 'border-teal-500'}`}>
              {/* Header */}
              <div className="flex justify-between items-start mb-4 pb-4 border-b border-gray-200">
                <div className="flex gap-3 flex-1">
                  <div className={`text-3xl p-3 rounded-lg ${booking.type === 'storage' ? 'bg-cyan-100' : 'bg-teal-100'}`}>
                    {booking.crop === 'Tomato' && '🍅'}
                    {booking.crop === 'Potato' && '🥔'}
                    {booking.crop === 'Onion' && '🧅'}
                    {booking.crop === 'Grape' && '🍇'}
                    {booking.crop === 'Chili' && '🌶️'}
                    {booking.crop === 'Orange' && '🍊'}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-lg font-bold text-gray-800">{booking.crop}</h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadge(booking.status)}`}>
                        {getStatusLabel(booking.status)}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${booking.type === 'storage' ? 'bg-cyan-200 text-cyan-800' : 'bg-teal-200 text-teal-800'}`}>
                        {booking.type === 'storage' ? '📦 Storage' : '🚚 Transport'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">Booking #{booking.id} • {booking.farmer}</p>
                    <p className="text-sm text-gray-600">{booking.facility}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-green-700">{booking.totalCost}</p>
                  <p className="text-sm text-gray-600">{booking.duration}</p>
                </div>
              </div>

              {/* Content based on type */}
              {booking.type === 'storage' ? (
                <>
                  {/* Storage Details */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    <div className="bg-gray-50 p-3 rounded">
                      <p className="text-xs text-gray-600 font-semibold">Quantity</p>
                      <p className="text-sm font-bold text-gray-800">{booking.quantity} {booking.unit}</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded">
                      <p className="text-xs text-gray-600 font-semibold">Rate</p>
                      <p className="text-sm font-bold text-gray-800">{booking.rate}</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded">
                      <p className="text-xs text-gray-600 font-semibold">Occupancy</p>
                      <p className="text-sm font-bold text-gray-800">{booking.occupancy}</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded">
                      <p className="text-xs text-gray-600 font-semibold">Start Date</p>
                      <p className="text-sm font-bold text-gray-800">{booking.startDate}</p>
                    </div>
                  </div>

                  {/* Storage Conditions */}
                  <div className="bg-cyan-50 p-4 rounded-lg mb-4 border border-cyan-200">
                    <p className="text-sm font-semibold text-gray-800 mb-3">🌡️ Storage Conditions</p>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <p className="text-xs text-gray-600">Temperature</p>
                        <p className="text-sm font-bold text-gray-800">{booking.temperature}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">Humidity</p>
                        <p className="text-sm font-bold text-gray-800">{booking.humidity}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">End Date</p>
                        <p className="text-sm font-bold text-gray-800">{booking.endDate}</p>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Transport Details */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    <div className="bg-gray-50 p-3 rounded">
                      <p className="text-xs text-gray-600 font-semibold">Quantity</p>
                      <p className="text-sm font-bold text-gray-800">{booking.quantity} {booking.unit}</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded">
                      <p className="text-xs text-gray-600 font-semibold">Distance</p>
                      <p className="text-sm font-bold text-gray-800">{booking.distance} km</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded">
                      <p className="text-xs text-gray-600 font-semibold">Rate</p>
                      <p className="text-sm font-bold text-gray-800">{booking.rate}</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded">
                      <p className="text-xs text-gray-600 font-semibold">Vehicle</p>
                      <p className="text-sm font-bold text-gray-800">{booking.vehicle}</p>
                    </div>
                  </div>

                  {/* Location & Dates */}
                  <div className="bg-teal-50 p-4 rounded-lg mb-4 border border-teal-200">
                    <p className="text-sm font-semibold text-gray-800 mb-3">📍 Route & Timeline</p>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <p className="text-xs text-gray-600">Route</p>
                        <p className="text-sm font-bold text-gray-800">{booking.location}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">Start Date</p>
                        <p className="text-sm font-bold text-gray-800">{booking.startDate}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-600">End Date</p>
                        <p className="text-sm font-bold text-gray-800">{booking.endDate}</p>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 flex-wrap">
                {booking.status === 'active' && (
                  <>
                    <button className="flex-1 min-w-max bg-teal-700 text-white py-2 px-4 rounded-lg hover:bg-teal-800 font-semibold transition text-sm">
                      {booking.type === 'storage' ? '📊 View Details' : '📍 Track'}
                    </button>
                    <button className="flex-1 min-w-max bg-slate-800 text-white py-2 px-4 rounded-lg hover:bg-slate-700 font-semibold transition text-sm">
                      ⏰ Extend
                    </button>
                    <button className="flex-1 min-w-max bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 font-semibold transition text-sm">
                      ❌ Cancel
                    </button>
                  </>
                )}
                {booking.status === 'upcoming' && (
                  <>
                    <button className="flex-1 min-w-max bg-teal-700 text-white py-2 px-4 rounded-lg hover:bg-teal-800 font-semibold transition text-sm">
                      📋 View Details
                    </button>
                    <button className="flex-1 min-w-max bg-gray-600 text-white py-2 px-4 rounded-lg hover:bg-gray-700 font-semibold transition text-sm">
                      📝 Edit
                    </button>
                  </>
                )}
                {booking.status === 'completed' && (
                  <>
                    <button className="flex-1 min-w-max bg-teal-700 text-white py-2 px-4 rounded-lg hover:bg-teal-800 font-semibold transition text-sm">
                      📄 Invoice
                    </button>
                    <button className="flex-1 min-w-max bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 font-semibold transition text-sm">
                      🔄 Book Again
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default MyBookings;