import { useState } from 'react';

const TransportRequests = () => {
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [requests] = useState([
    {
      id: 'TR001',
      farmer: 'Rajesh Kumar',
      crop: 'Tomato',
      quantity: 450,
      unit: 'quintal',
      pickup: 'Pune, Maharashtra',
      delivery: 'Mumbai, Maharashtra',
      distance: 140,
      pickupDate: '2024-03-11',
      deliveryDate: '2024-03-12',
      status: 'assigned',
      transporter: 'Sharma Transport Co.',
      rate: '₹5/quintal/km',
      totalCost: '₹3,150',
      condition: 'Fresh, Urgent',
      vehicle: 'Refrigerated Truck'
    },
    {
      id: 'TR002',
      farmer: 'Priya Singh',
      crop: 'Potato',
      quantity: 320,
      unit: 'quintal',
      pickup: 'Nashik, Maharashtra',
      delivery: 'Bangalore, Karnataka',
      distance: 450,
      pickupDate: '2024-03-10',
      deliveryDate: '2024-03-13',
      status: 'in_transit',
      transporter: 'Express Logistics',
      rate: '₹4/quintal/km',
      totalCost: '₹5,760',
      condition: 'Standard',
      vehicle: 'Open Truck'
    },
    {
      id: 'TR003',
      farmer: 'Vikram Desai',
      crop: 'Onion',
      quantity: 280,
      unit: 'quintal',
      pickup: 'Aurangabad, Maharashtra',
      delivery: 'Delhi, Delhi',
      distance: 900,
      pickupDate: '2024-03-08',
      deliveryDate: '2024-03-11',
      status: 'completed',
      transporter: 'National Transport',
      rate: '₹3/quintal/km',
      totalCost: '₹8,100',
      condition: 'Standard',
      vehicle: 'Container Truck'
    },
    {
      id: 'TR004',
      farmer: 'Neha Patel',
      crop: 'Grape',
      quantity: 120,
      unit: 'quintal',
      pickup: 'Nashik, Maharashtra',
      delivery: 'Ahmedabad, Gujarat',
      distance: 380,
      pickupDate: '2024-03-12',
      deliveryDate: 'TBD',
      status: 'pending',
      transporter: 'Not Assigned',
      rate: '₹6/quintal/km',
      totalCost: '₹2,736',
      condition: 'Premium, Cold Chain',
      vehicle: 'To be Assigned'
    },
    {
      id: 'TR005',
      farmer: 'Amit Sharma',
      crop: 'Chili',
      quantity: 200,
      unit: 'quintal',
      pickup: 'Pune, Maharashtra',
      delivery: 'Chennai, Tamil Nadu',
      distance: 1200,
      pickupDate: '2024-03-09',
      deliveryDate: '2024-03-14',
      status: 'in_transit',
      transporter: 'DeliverAll Express',
      rate: '₹3.5/quintal/km',
      totalCost: '₹8,400',
      condition: 'Standard',
      vehicle: 'Refrigerated Container'
    },
    {
      id: 'TR006',
      farmer: 'Fatima Khan',
      crop: 'Orange',
      quantity: 200,
      unit: 'quintal',
      pickup: 'Nashik, Maharashtra',
      delivery: 'Pune, Maharashtra',
      distance: 120,
      pickupDate: '2024-03-04',
      deliveryDate: '2024-03-05',
      status: 'completed',
      transporter: 'Local Transport',
      rate: '₹4/quintal/km',
      totalCost: '₹960',
      condition: 'Standard',
      vehicle: 'Open Truck'
    }
  ]);

  const filteredRequests = requests.filter(req => {
    const statusMatch = filterStatus === 'all' || req.status === filterStatus;
    const searchMatch = 
      searchTerm === '' ||
      req.farmer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.crop.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.transporter.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.id.toLowerCase().includes(searchTerm.toLowerCase());
    return statusMatch && searchMatch;
  });

  const getStatusBadge = (status) => {
    const badges = {
      'pending': 'bg-yellow-100 text-yellow-800 border border-yellow-300',
      'assigned': 'bg-cyan-100 text-cyan-800 border border-cyan-300',
      'in_transit': 'bg-teal-100 text-teal-800 border border-teal-300',
      'completed': 'bg-green-100 text-green-800 border border-green-300'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status) => {
    const labels = {
      'pending': '⏳ Pending',
      'assigned': '✅ Assigned',
      'in_transit': '🚚 In Transit',
      'completed': '✓ Completed'
    };
    return labels[status] || status;
  };

  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === 'pending').length,
    assigned: requests.filter(r => r.status === 'assigned').length,
    in_transit: requests.filter(r => r.status === 'in_transit').length,
    completed: requests.filter(r => r.status === 'completed').length,
    totalRevenue: requests.reduce((acc, r) => acc + parseInt(r.totalCost.replace('₹', '')), 0)
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-800">Transport Requests Management</h1>
        <p className="text-gray-600 mt-2">Track and manage all transport requests for crop shipments</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-8">
        <div className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-xs font-semibold truncate overflow-hidden text-ellipsis whitespace-nowrap">Total Requests</p>
              <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
            </div>
            <div className="text-2xl">🚛</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-xs font-semibold">Pending</p>
              <p className="text-2xl font-bold text-yellow-700">{stats.pending}</p>
            </div>
            <div className="text-2xl">⏳</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-xs font-semibold">Assigned</p>
              <p className="text-2xl font-bold text-teal-700">{stats.assigned}</p>
            </div>
            <div className="text-2xl">✅</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-xs font-semibold">In Transit</p>
              <p className="text-2xl font-bold text-slate-700">{stats.in_transit}</p>
            </div>
            <div className="text-2xl">🚚</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-xs font-semibold">Completed</p>
              <p className="text-2xl font-bold text-green-700">{stats.completed}</p>
            </div>
            <div className="text-2xl">✓</div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white p-4 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-xs font-semibold opacity-90">Total Revenue</p>
              <p className="text-xl font-bold">₹{stats.totalRevenue.toLocaleString()}</p>
            </div>
            <div className="text-2xl">💰</div>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Search Requests</label>
            <input 
              type="text" 
              placeholder="Search by farmer, crop, transporter, or request ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Filter by Status</label>
            <select 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            >
              <option value="all">All Requests</option>
              <option value="pending">Pending</option>
              <option value="assigned">Assigned</option>
              <option value="in_transit">In Transit</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Requests Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRequests.length === 0 ? (
          <div className="bg-white p-12 rounded-lg shadow text-center">
            <p className="text-gray-600 text-lg">No requests found matching your filters.</p>
          </div>
        ) : (
          filteredRequests.map((req) => (
            <div key={req.id} className="bg-white p-6 rounded-lg shadow hover:shadow-xl transition border-l-4 border-teal-500">
              {/* Header */}
              <div className="flex justify-between items-start mb-4 pb-4 border-b border-gray-200">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-lg font-bold text-gray-800">Request #{req.id}</h3>
                    <span className={`px-4 py-2 rounded-full text-sm font-semibold ${getStatusBadge(req.status)}`}>
                      {getStatusLabel(req.status)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">Farmer: <strong>{req.farmer}</strong></p>
                  <p className="text-sm text-gray-600">Transporter: <strong>{req.transporter}</strong></p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-green-700">{req.totalCost}</p>
                  <p className="text-sm text-gray-600">{req.distance} km distance</p>
                </div>
              </div>

              {/* Route & Crop Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-xs text-gray-600 font-semibold mb-2">📍 Pickup Location</p>
                  <p className="text-sm font-bold text-gray-800">{req.pickup}</p>
                  <p className="text-xs text-gray-600 mt-2">{req.pickupDate}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg flex flex-col items-center justify-center">
                  <p className="text-2xl mb-2">🚚</p>
                  <p className="text-xs text-gray-600 font-semibold text-center">Route</p>
                  <p className="text-lg font-bold text-slate-700 mt-2">{req.distance}km</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-xs text-gray-600 font-semibold mb-2">📍 Delivery Location</p>
                  <p className="text-sm font-bold text-gray-800">{req.delivery}</p>
                  <p className="text-xs text-gray-600 mt-2">{req.deliveryDate}</p>
                </div>
              </div>

              {/* Cargo Details */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                <div className="bg-cyan-50 p-3 rounded border border-cyan-200">
                  <p className="text-xs text-gray-600 font-semibold">Crop</p>
                  <p className="text-sm font-bold text-gray-800">{req.crop}</p>
                </div>
                <div className="bg-cyan-50 p-3 rounded border border-cyan-200">
                  <p className="text-xs text-gray-600 font-semibold">Quantity</p>
                  <p className="text-sm font-bold text-gray-800">{req.quantity} {req.unit}</p>
                </div>
                <div className="bg-cyan-50 p-3 rounded border border-cyan-200">
                  <p className="text-xs text-gray-600 font-semibold">Condition</p>
                  <p className="text-sm font-bold text-gray-800">{req.condition}</p>
                </div>
                <div className="bg-cyan-50 p-3 rounded border border-cyan-200">
                  <p className="text-xs text-gray-600 font-semibold">Vehicle</p>
                  <p className="text-sm font-bold text-gray-800">{req.vehicle}</p>
                </div>
              </div>

              {/* Pricing */}
              <div className="bg-gradient-to-r from-cyan-50 to-emerald-50 p-4 rounded-lg mb-6 border border-cyan-200">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-gray-600 font-semibold mb-1">Rate</p>
                    <p className="text-sm font-bold text-gray-800">{req.rate}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 font-semibold mb-1">Total Cost</p>
                    <p className="text-lg font-bold text-green-700">{req.totalCost}</p>
                  </div>
                  <div className="hidden md:flex items-end">
                    <p className="text-xs text-gray-600">Calculated at {req.distance}km</p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 flex-wrap">
                {req.status === 'pending' && (
                  <>
                    <button className="flex-1 min-w-max bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 font-semibold transition">
                      ✅ Assign Transporter
                    </button>
                    <button className="flex-1 min-w-max bg-teal-700 text-white py-2 rounded-lg hover:bg-teal-800 font-semibold transition">
                      📋 View Offers
                    </button>
                  </>
                )}
                {req.status === 'assigned' && (
                  <>
                    <button className="flex-1 min-w-max bg-slate-800 text-white py-2 rounded-lg hover:bg-slate-700 font-semibold transition">
                      🚚 Mark In Transit
                    </button>
                    <button className="flex-1 min-w-max bg-teal-700 text-white py-2 rounded-lg hover:bg-teal-800 font-semibold transition">
                      💬 Message Transporter
                    </button>
                  </>
                )}
                {req.status === 'in_transit' && (
                  <>
                    <button className="flex-1 min-w-max bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 font-semibold transition">
                      ✓ Mark Delivered
                    </button>
                    <button className="flex-1 min-w-max bg-teal-700 text-white py-2 rounded-lg hover:bg-teal-800 font-semibold transition">
                      📍 Track Live
                    </button>
                  </>
                )}
                {req.status === 'completed' && (
                  <>
                    <button className="flex-1 min-w-max bg-teal-700 text-white py-2 rounded-lg hover:bg-teal-800 font-semibold transition">
                      📄 Details
                    </button>
                    <button className="flex-1 min-w-max bg-gray-600 text-white py-2 rounded-lg hover:bg-gray-700 font-semibold transition">
                      🔄 Request Again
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

export default TransportRequests;