import { useState } from 'react';
import LocationAutofillInput from '../components/LocationAutofillInput/LocationAutofillInput';

const MyWarehouse = () => {
  const [newWarehouseLocation, setNewWarehouseLocation] = useState('');
  const [warehouses] = useState([
    {
      id: 1,
      name: 'Pune Central Warehouse',
      location: 'Pune, Maharashtra',
      capacity: 10000,
      available: 7200,
      temperature: '18-22°C',
      humidity: '40-50%',
      crops: ['Tomato', 'Potato', 'Onion'],
      condition: 'Excellent'
    },
    {
      id: 2,
      name: 'Nashik Storage Hub',
      location: 'Nashik, Maharashtra',
      capacity: 8000,
      available: 5100,
      temperature: '15-20°C',
      humidity: '35-45%',
      crops: ['Grape', 'Orange', 'Pomegranate'],
      condition: 'Good'
    },
    {
      id: 3,
      name: 'Aurangabad Facility',
      location: 'Aurangabad, Maharashtra',
      capacity: 6000,
      available: 2400,
      temperature: '16-21°C',
      humidity: '38-48%',
      crops: ['Cotton', 'Sugarcane', 'Wheat'],
      condition: 'Excellent'
    }
  ]);

  const [inventory] = useState([
    { crop: 'Tomato', quantity: 450, unit: 'quintal', warehouseId: 1, occupancy: '45%', value: '₹22,500' },
    { crop: 'Potato', quantity: 320, unit: 'quintal', warehouseId: 1, occupancy: '32%', value: '₹19,200' },
    { crop: 'Onion', quantity: 280, unit: 'quintal', warehouseId: 1, occupancy: '28%', value: '₹21,000' },
    { crop: 'Grape', quantity: 120, unit: 'quintal', warehouseId: 2, occupancy: '60%', value: '₹36,000' },
    { crop: 'Orange', quantity: 200, unit: 'quintal', warehouseId: 2, occupancy: '40%', value: '₹24,000' }
  ]);

  const [showAddWarehouse, setShowAddWarehouse] = useState(false);

  const totalCapacity = warehouses.reduce((acc, w) => acc + w.capacity, 0);
  const totalAvailable = warehouses.reduce((acc, w) => acc + w.available, 0);
  const totalUsed = totalCapacity - totalAvailable;
  const utilizationPercent = Math.round((totalUsed / totalCapacity) * 100);

  const getCapacityColor = (available, capacity) => {
    const percent = (available / capacity) * 100;
    if (percent > 50) return 'bg-green-100 text-green-700';
    if (percent > 25) return 'bg-yellow-100 text-yellow-700';
    return 'bg-red-100 text-red-700';
  };

  const getConditionBadge = (condition) => {
    const colors = {
      'Excellent': 'bg-green-200 text-green-800',
      'Good': 'bg-cyan-200 text-cyan-800',
      'Fair': 'bg-yellow-200 text-yellow-800'
    };
    return colors[condition] || 'bg-gray-200 text-gray-800';
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-800">My Warehouse Management</h1>
        <p className="text-gray-600 mt-2">Manage your storage facilities and inventory efficiently</p>
      </div>

      {/* Key Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-sm">Total Capacity</p>
              <p className="text-2xl font-bold text-teal-700">{totalCapacity.toLocaleString()}</p>
            </div>
            <div className="text-3xl">📦</div>
          </div>
          <p className="text-teal-600 text-xs mt-2">Quintals</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-sm">Currently Used</p>
              <p className="text-2xl font-bold text-slate-700">{totalUsed.toLocaleString()}</p>
            </div>
            <div className="text-3xl">📊</div>
          </div>
          <p className="text-teal-600 text-xs mt-2">{utilizationPercent}% Utilization</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-sm">Available Space</p>
              <p className="text-2xl font-bold text-green-700">{totalAvailable.toLocaleString()}</p>
            </div>
            <div className="text-3xl">✨</div>
          </div>
          <p className="text-green-600 text-xs mt-2">Ready to store</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-gray-600 text-sm">Active Warehouses</p>
              <p className="text-2xl font-bold text-teal-700">{warehouses.length}</p>
            </div>
            <div className="text-3xl">🏭</div>
          </div>
          <button 
            onClick={() => setShowAddWarehouse(!showAddWarehouse)}
            className="text-teal-600 text-xs mt-2 font-semibold hover:underline"
          >
            + Add Warehouse
          </button>
        </div>
      </div>

      {/* Add Warehouse Modal */}
      {showAddWarehouse && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full">
            <h3 className="text-xl font-bold mb-4">Add New Warehouse</h3>
            <form className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Warehouse Name</label>
                <input type="text" placeholder="E.g., Mumbai Central Hub" className="w-full border rounded-lg p-2" />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Location</label>
                <LocationAutofillInput
                  value={newWarehouseLocation}
                  onChange={setNewWarehouseLocation}
                  placeholder="City, State (e.g. Pune, Maharashtra)"
                  inputClass="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1">Capacity (Quintals)</label>
                <input type="number" placeholder="10000" className="w-full border rounded-lg p-2" />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowAddWarehouse(false)} className="flex-1 bg-gray-300 text-gray-800 py-2 rounded-lg hover:bg-gray-400">
                  Cancel
                </button>
                <button type="submit" className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700">
                  Add Warehouse
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Warehouses Grid */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Your Warehouses</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {warehouses.map((warehouse) => {
            const capacityPercent = Math.round(((warehouse.capacity - warehouse.available) / warehouse.capacity) * 100);
            return (
              <div key={warehouse.id} className="bg-white p-6 rounded-lg shadow hover:shadow-xl transition">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800">{warehouse.name}</h3>
                    <p className="text-sm text-gray-600">📍 {warehouse.location}</p>
                  </div>
                  <span className={`px-3 py-1 rounded text-xs font-semibold ${getConditionBadge(warehouse.condition)}`}>
                    {warehouse.condition}
                  </span>
                </div>

                {/* Capacity Bar */}
                <div className="mb-4">
                  <div className="flex justify-between mb-2">
                    <span className="text-xs font-semibold text-gray-700">Capacity</span>
                    <span className="text-xs font-bold text-gray-900">{capacityPercent}%</span>
                  </div>
                  <div className="w-full bg-gray-300 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-emerald-500 to-teal-600 h-2 rounded-full transition-all"
                      style={{ width: `${capacityPercent}%` }}
                    ></div>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className={`p-3 rounded ${getCapacityColor(warehouse.available, warehouse.capacity)}`}>
                    <p className="text-xs font-semibold">Available</p>
                    <p className="text-lg font-bold">{warehouse.available}</p>
                  </div>
                  <div className="p-3 rounded bg-teal-100 text-slate-700">
                    <p className="text-xs font-semibold">Used</p>
                    <p className="text-lg font-bold">{warehouse.capacity - warehouse.available}</p>
                  </div>
                </div>

                {/* Conditions */}
                <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
                  <div className="bg-cyan-50 p-2 rounded">
                    <p className="text-gray-600">Temp</p>
                    <p className="font-semibold">{warehouse.temperature}</p>
                  </div>
                  <div className="bg-cyan-50 p-2 rounded">
                    <p className="text-gray-600">Humidity</p>
                    <p className="font-semibold">{warehouse.humidity}</p>
                  </div>
                </div>

                {/* Crops */}
                <div className="mb-4">
                  <p className="text-xs font-semibold text-gray-700 mb-2">Stored Crops:</p>
                  <div className="flex flex-wrap gap-2">
                    {warehouse.crops.map((crop, i) => (
                      <span key={i} className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded">
                        {crop}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button className="flex-1 bg-teal-700 text-white py-2 rounded hover:bg-teal-800 text-sm font-semibold">
                    📝 Details
                  </button>
                  <button className="flex-1 bg-slate-800 text-white py-2 rounded hover:bg-slate-700 text-sm font-semibold">
                    ⚙️ Manage
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Utilization Overview */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white p-6 rounded-lg shadow mb-8">
        <h3 className="text-lg font-bold mb-3">📊 Storage Utilization Overview</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm opacity-80">Total Stored Crops</p>
            <p className="text-2xl font-bold">{inventory.reduce((a, i) => a + i.quantity, 0)} Q</p>
          </div>
          <div>
            <p className="text-sm opacity-80">Total Inventory Value</p>
            <p className="text-2xl font-bold">₹{(inventory.reduce((a, i) => a + parseInt(i.value.replace('₹', '')), 0)).toLocaleString()}</p>
          </div>
          <div>
            <p className="text-sm opacity-80">Average Occupancy</p>
            <p className="text-2xl font-bold">{utilizationPercent}%</p>
          </div>
        </div>
      </div>

      {/* Inventory Table */}
      <div>
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Current Inventory</h2>
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-100 border-b-2 border-gray-300">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold">Crop</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Quantity</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Warehouse</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Occupancy</th>
                <th className="px-6 py-3 text-left text-sm font-semibold">Estimated Value</th>
                <th className="px-6 py-3 text-center text-sm font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map((item, idx) => (
                <tr key={idx} className="border-b hover:bg-slate-50 transition">
                  <td className="px-6 py-4 font-semibold text-gray-800">{item.crop} 🌾</td>
                  <td className="px-6 py-4 text-gray-700">{item.quantity} {item.unit}</td>
                  <td className="px-6 py-4 text-gray-700">Warehouse #{item.warehouseId}</td>
                  <td className="px-6 py-4">
                    <div className="w-20 bg-gray-300 rounded-full h-2">
                      <div 
                        className="bg-emerald-500 h-2 rounded-full"
                        style={{ width: item.occupancy }}
                      ></div>
                    </div>
                    <p className="text-xs mt-1 font-semibold">{item.occupancy}</p>
                  </td>
                  <td className="px-6 py-4 font-bold text-green-700">{item.value}</td>
                  <td className="px-6 py-4 text-center">
                    <button className="text-teal-600 hover:underline text-sm font-semibold">Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MyWarehouse;