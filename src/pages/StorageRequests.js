import { useState } from 'react';

const StorageRequests = () => {
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [requests] = useState([
    {
      id: 'SR001',
      farmer: 'Rajesh Kumar',
      crop: 'Tomato',
      quantity: 450,
      unit: 'quintal',
      warehouse: 'Pune Central Warehouse',
      requestDate: '2024-03-08',
      startDate: '2024-03-10',
      duration: '6 months',
      status: 'approved',
      rate: '₹50/quintal/month',
      totalCost: '₹13,500',
      condition: 'Fresh, Grade A'
    },
    {
      id: 'SR002',
      farmer: 'Priya Singh',
      crop: 'Potato',
      quantity: 320,
      unit: 'quintal',
      warehouse: 'Nashik Storage Hub',
      requestDate: '2024-03-09',
      startDate: 'Pending',
      duration: '4 months',
      status: 'pending',
      rate: '₹40/quintal/month',
      totalCost: '₹5,120',
      condition: 'Grade B'
    },
    {
      id: 'SR003',
      farmer: 'Vikram Desai',
      crop: 'Onion',
      quantity: 280,
      unit: 'quintal',
      warehouse: 'Aurangabad Facility',
      requestDate: '2024-03-01',
      startDate: '2024-03-03',
      duration: '12 months',
      status: 'in_storage',
      rate: '₹35/quintal/month',
      totalCost: '₹11,760',
      condition: 'Grade A'
    },
    {
      id: 'SR004',
      farmer: 'Neha Patel',
      crop: 'Grape',
      quantity: 120,
      unit: 'quintal',
      warehouse: 'Nashik Storage Hub',
      requestDate: '2024-02-15',
      startDate: '2024-02-17',
      duration: '8 months',
      status: 'completed',
      rate: '₹60/quintal/month',
      totalCost: '₹5,760',
      condition: 'Premium'
    },
    {
      id: 'SR005',
      farmer: 'Amit Sharma',
      crop: 'Chili',
      quantity: 200,
      unit: 'quintal',
      warehouse: 'Pune Central Warehouse',
      requestDate: '2024-03-07',
      startDate: 'Pending',
      duration: '3 months',
      status: 'pending',
      rate: '₹55/quintal/month',
      totalCost: '₹3,300',
      condition: 'Grade A'
    },
    {
      id: 'SR006',
      farmer: 'Fatima Khan',
      crop: 'Orange',
      quantity: 200,
      unit: 'quintal',
      warehouse: 'Nashik Storage Hub',
      requestDate: '2024-03-02',
      startDate: '2024-03-04',
      duration: '6 months',
      status: 'in_storage',
      rate: '₹45/quintal/month',
      totalCost: '₹5,400',
      condition: 'Grade B'
    }
  ]);

  const filteredRequests = requests.filter(req => {
    const statusMatch = filterStatus === 'all' || req.status === filterStatus;
    const searchMatch = 
      searchTerm === '' ||
      req.farmer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.crop.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.warehouse.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.id.toLowerCase().includes(searchTerm.toLowerCase());
    return statusMatch && searchMatch;
  });

  const getStatusBadge = (status) => {
    const badges = {
      'pending': 'bg-yellow-100 text-yellow-800 border border-yellow-300',
      'approved': 'bg-cyan-100 text-cyan-800 border border-cyan-300',
      'in_storage': 'bg-green-100 text-green-800 border border-green-300',
      'completed': 'bg-gray-100 text-gray-800 border border-gray-300'
    };
    return badges[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status) => {
    const labels = {
      'pending': '⏳ Pending',
      'approved': '✅ Approved',
      'in_storage': '📦 In Storage',
      'completed': '✓ Completed'
    };
    return labels[status] || status;
  };

  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === 'pending').length,
    approved: requests.filter(r => r.status === 'approved').length,
    inStorage: requests.filter(r => r.status === 'in_storage').length,
    completed: requests.filter(r => r.status === 'completed').length,
    totalRevenue: requests.reduce((acc, r) => acc + parseInt(r.totalCost.replace('₹', '')), 0)
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-800">Storage Requests Management</h1>
        <p className="text-gray-600 mt-2">Track and manage all storage requests from farmers</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-8">
        <div className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-xs font-semibold truncate overflow-hidden text-ellipsis whitespace-nowrap">Total Requests</p>
              <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
            </div>
            <div className="text-2xl">📋</div>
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
              <p className="text-gray-600 text-xs font-semibold">Approved</p>
              <p className="text-2xl font-bold text-teal-700">{stats.approved}</p>
            </div>
            <div className="text-2xl">✅</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-xs font-semibold">In Storage</p>
              <p className="text-2xl font-bold text-green-700">{stats.inStorage}</p>
            </div>
            <div className="text-2xl">📦</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-xs font-semibold">Completed</p>
              <p className="text-2xl font-bold text-gray-700">{stats.completed}</p>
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
              placeholder="Search by farmer, crop, warehouse, or request ID..."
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
              <option value="approved">Approved</option>
              <option value="in_storage">In Storage</option>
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
            <div key={req.id} className="bg-white p-6 rounded-lg shadow hover:shadow-xl transition">
              {/* Header */}
              <div className="flex justify-between items-start mb-4 pb-4 border-b border-gray-200">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">Request #{req.id}</h3>
                  <p className="text-sm text-gray-600">{req.farmer}</p>
                </div>
                <span className={`px-4 py-2 rounded-full text-sm font-semibold ${getStatusBadge(req.status)}`}>
                  {getStatusLabel(req.status)}
                </span>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-gray-50 p-3 rounded">
                  <p className="text-xs text-gray-600 font-semibold">Crop</p>
                  <p className="text-sm font-bold text-gray-800">{req.crop}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded">
                  <p className="text-xs text-gray-600 font-semibold">Quantity</p>
                  <p className="text-sm font-bold text-gray-800">{req.quantity} {req.unit}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded">
                  <p className="text-xs text-gray-600 font-semibold">Duration</p>
                  <p className="text-sm font-bold text-gray-800">{req.duration}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded">
                  <p className="text-xs text-gray-600 font-semibold">Condition</p>
                  <p className="text-sm font-bold text-gray-800">{req.condition}</p>
                </div>
              </div>

              {/* Warehouse & Dates */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div>
                  <p className="text-xs text-gray-600 font-semibold mb-1">🏭 Warehouse</p>
                  <p className="text-sm font-semibold text-gray-800">{req.warehouse}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 font-semibold mb-1">📅 Request Date</p>
                  <p className="text-sm font-semibold text-gray-800">{req.requestDate}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 font-semibold mb-1">📦 Storage Start</p>
                  <p className="text-sm font-semibold text-gray-800">{req.startDate}</p>
                </div>
              </div>

              {/* Pricing */}
              <div className="bg-gradient-to-r from-cyan-50 to-emerald-50 p-4 rounded-lg mb-6 border border-cyan-100">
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
                    <p className="text-xs text-gray-600">Estimated amount for duration</p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                {req.status === 'pending' && (
                  <>
                    <button className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 font-semibold transition">
                      ✅ Approve
                    </button>
                    <button className="flex-1 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 font-semibold transition">
                      ❌ Reject
                    </button>
                  </>
                )}
                {req.status === 'approved' && (
                  <>
                    <button className="flex-1 bg-teal-700 text-white py-2 rounded-lg hover:bg-teal-800 font-semibold transition">
                      📦 Mark In Storage
                    </button>
                    <button className="flex-1 bg-gray-600 text-white py-2 rounded-lg hover:bg-gray-700 font-semibold transition">
                      📝 Edit
                    </button>
                  </>
                )}
                {req.status === 'in_storage' && (
                  <>
                    <button className="flex-1 bg-slate-800 text-white py-2 rounded-lg hover:bg-slate-700 font-semibold transition">
                      ✓ Mark Completed
                    </button>
                    <button className="flex-1 bg-teal-700 text-white py-2 rounded-lg hover:bg-teal-800 font-semibold transition">
                      👁️ View
                    </button>
                  </>
                )}
                {req.status === 'completed' && (
                  <>
                    <button className="flex-1 bg-teal-700 text-white py-2 rounded-lg hover:bg-teal-800 font-semibold transition">
                      📊 Details
                    </button>
                    <button className="flex-1 bg-gray-600 text-white py-2 rounded-lg hover:bg-gray-700 font-semibold transition">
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

export default StorageRequests;