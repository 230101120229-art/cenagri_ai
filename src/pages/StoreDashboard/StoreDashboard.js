import { useCallback, useEffect, useState } from 'react';
import {
  createStoreInventoryItem,
  deleteStoreInventoryItem,
  getStoreDashboardData,
  updateStoreInventoryItem,
} from '../../services/api';

const StoreDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedSale, setSelectedSale] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [dashboardStats, setDashboardStats] = useState({
    total_products: 0,
    monthly_sales: 0,
    low_stock_items: 0,
    active_suppliers: 0,
  });

  const tabs = [
    { id: 'overview', label: '📊 Overview', icon: '📊' },
    { id: 'inventory', label: '📦 Inventory', icon: '📦' },
    { id: 'sales', label: '💰 Sales', icon: '💰' },
    { id: 'suppliers', label: '🚜 Suppliers', icon: '🚜' },
    { id: 'analytics', label: '📈 Analytics', icon: '📈' }
  ];

  const [inventory, setInventory] = useState([
    { id: 1, name: 'Fertilizer A', category: 'Fertilizers', stock: 150, price: 1200, supplier: 'AgriCorp', status: 'In Stock' },
    { id: 2, name: 'Pesticide X', category: 'Pesticides', stock: 45, price: 850, supplier: 'FarmChem', status: 'Low Stock' },
    { id: 3, name: 'Seeds Pack', category: 'Seeds', stock: 200, price: 450, supplier: 'SeedMaster', status: 'In Stock' },
    { id: 4, name: 'Tractor Oil', category: 'Equipment', stock: 25, price: 2200, supplier: 'AutoParts', status: 'Low Stock' }
  ]);

  const [sales, setSales] = useState([
    { id: 1, product: 'Fertilizer A', quantity: 5, amount: 6000, customer: 'Rajesh Kumar', date: '2024-01-15', status: 'Completed' },
    { id: 2, product: 'Pesticide X', quantity: 3, amount: 2550, customer: 'Priya Sharma', date: '2024-01-14', status: 'Completed' },
    { id: 3, product: 'Seeds Pack', quantity: 10, amount: 4500, customer: 'Amit Singh', date: '2024-01-13', status: 'Pending' }
  ]);

  const [suppliers, setSuppliers] = useState([
    { id: 1, name: 'AgriCorp', products: 'Fertilizers', rating: 4.8, orders: 25, lastOrder: '2024-01-10' },
    { id: 2, name: 'FarmChem', products: 'Pesticides', rating: 4.6, orders: 18, lastOrder: '2024-01-08' },
    { id: 3, name: 'SeedMaster', products: 'Seeds', rating: 4.9, orders: 32, lastOrder: '2024-01-12' }
  ]);

  const applyDashboardData = (data) => {
    if (!data) return;
    setInventory(data.inventory || []);
    setSales(data.sales || []);
    setSuppliers(data.suppliers || []);
    setDashboardStats(data.stats || {
      total_products: 0,
      monthly_sales: 0,
      low_stock_items: 0,
      active_suppliers: 0,
    });
  };

  const loadDashboardData = useCallback(async () => {
    try {
      setIsLoading(true);
      setActionError('');
      const response = await getStoreDashboardData();
      applyDashboardData(response?.data);
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to load store dashboard');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleAddProduct = async () => {
    try {
      setActionError('');
      const nextId = Math.max(...inventory.map((item) => item.id), 0) + 1;
      const response = await createStoreInventoryItem({
        name: `New Product ${nextId}`,
        category: 'General',
        stock: 60,
        price: 999,
        supplier: 'New Supplier',
      });
      applyDashboardData(response?.data);
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to add product');
    }
  };

  const handleEditInventory = async (itemId) => {
    const item = inventory.find((entry) => entry.id === itemId);
    if (!item) return;

    try {
      setActionError('');
      const response = await updateStoreInventoryItem(itemId, {
        stock: Number(item.stock || 0) + 10,
      });
      applyDashboardData(response?.data);
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to update product');
    }
  };

  const handleDeleteInventory = async (itemId) => {
    try {
      setActionError('');
      const response = await deleteStoreInventoryItem(itemId);
      applyDashboardData(response?.data);
    } catch (error) {
      setActionError(error?.response?.data?.detail || 'Unable to delete product');
    }
  };

  const handleContactSupplier = (supplierName) => {
    const msg = encodeURIComponent(`Hello ${supplierName}, I want to place a new stock order.`);
    window.open(`mailto:sales@${supplierName.toLowerCase().replace(/\s+/g, '')}.com?subject=Stock%20Order&body=${msg}`, '_blank');
  };

  const renderOverview = () => (
    <div className="space-y-8">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-slate-900 to-teal-800 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-cyan-100">Total Products</p>
              <p className="text-3xl font-bold">{dashboardStats.total_products || inventory.length}</p>
            </div>
            <div className="text-4xl">📦</div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100">Monthly Sales</p>
              <p className="text-3xl font-bold">₹{((dashboardStats.monthly_sales || 0) / 100000).toFixed(1)}L</p>
            </div>
            <div className="text-4xl">💰</div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-cyan-600 to-teal-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-cyan-100">Low Stock Items</p>
              <p className="text-3xl font-bold">{dashboardStats.low_stock_items || inventory.filter((item) => item.status === 'Low Stock').length}</p>
            </div>
            <div className="text-4xl">⚠️</div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-teal-700 to-slate-800 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-cyan-100">Active Suppliers</p>
              <p className="text-3xl font-bold">{dashboardStats.active_suppliers || suppliers.length}</p>
            </div>
            <div className="text-4xl">🚜</div>
          </div>
        </div>
      </div>

      {/* Recent Sales */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Recent Sales</h3>
        <div className="space-y-4">
          {sales.slice(0, 3).map(sale => (
            <div key={sale.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
              <div className="flex items-center space-x-4">
                <div className="text-2xl">🛒</div>
                <div>
                  <p className="font-semibold text-gray-800">{sale.product}</p>
                  <p className="text-sm text-gray-600">To: {sale.customer} • {sale.quantity} units</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-green-600">₹{sale.amount.toLocaleString()}</p>
                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                  sale.status === 'Completed' ? 'bg-green-100 text-green-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {sale.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => setActiveTab('inventory')}
            className="p-4 border-2 border-cyan-200 rounded-lg hover:border-cyan-400 hover:bg-cyan-50 transition-all"
          >
            <div className="text-2xl mb-2">📦</div>
            <div className="font-semibold text-gray-800">Manage Inventory</div>
            <div className="text-sm text-gray-600">Update stock levels</div>
          </button>
          <button
            onClick={() => setActiveTab('suppliers')}
            className="p-4 border-2 border-emerald-200 rounded-lg hover:border-emerald-400 hover:bg-emerald-50 transition-all"
          >
            <div className="text-2xl mb-2">🚜</div>
            <div className="font-semibold text-gray-800">Contact Suppliers</div>
            <div className="text-sm text-gray-600">Order new stock</div>
          </button>
          <button
            onClick={() => setActiveTab('sales')}
            className="p-4 border-2 border-teal-200 rounded-lg hover:border-teal-400 hover:bg-teal-50 transition-all"
          >
            <div className="text-2xl mb-2">💰</div>
            <div className="font-semibold text-gray-800">View Sales</div>
            <div className="text-sm text-gray-600">Track revenue and orders</div>
          </button>
        </div>
      </div>
    </div>
  );

  const renderInventory = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-gray-800">Inventory Management</h3>
          <button
            onClick={handleAddProduct}
            className="px-4 py-2 bg-teal-700 text-white rounded-lg hover:bg-teal-800 transition-colors"
          >
            Add Product
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-800">Product</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-800">Category</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-800">Stock</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-800">Price</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-800">Status</th>
                <th className="text-left py-3 px-4 font-semibold text-gray-800">Actions</th>
              </tr>
            </thead>
            <tbody>
              {inventory.map(item => (
                <tr key={item.id} className="border-b border-gray-100">
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-semibold text-gray-800">{item.name}</p>
                      <p className="text-sm text-gray-600">{item.supplier}</p>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-600">{item.category}</td>
                  <td className="py-3 px-4 font-semibold">{item.stock}</td>
                  <td className="py-3 px-4 font-semibold text-green-600">₹{item.price}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      item.status === 'In Stock' ? 'bg-green-100 text-green-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => handleEditInventory(item.id)}
                      className="text-teal-600 hover:text-teal-800 font-semibold mr-3"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteInventory(item.id)}
                      className="text-red-600 hover:text-red-800 font-semibold"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderSales = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-6">Sales History</h3>
        <div className="space-y-4">
          {sales.map(sale => (
            <div key={sale.id} className="border border-gray-200 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <div className="text-3xl">🛒</div>
                  <div>
                    <h4 className="text-lg font-semibold text-gray-800">{sale.product}</h4>
                    <p className="text-gray-600">Customer: {sale.customer}</p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                  sale.status === 'Completed' ? 'bg-green-100 text-green-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {sale.status}
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-gray-600">Quantity</p>
                  <p className="font-semibold">{sale.quantity}</p>
                </div>
                <div>
                  <p className="text-gray-600">Amount</p>
                  <p className="font-semibold text-green-600">₹{sale.amount.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-gray-600">Date</p>
                  <p className="font-semibold">{sale.date}</p>
                </div>
                <div>
                  <p className="text-gray-600">Actions</p>
                  <button
                    onClick={() => setSelectedSale(sale)}
                    className="text-teal-600 hover:text-teal-800 font-semibold"
                  >
                    View Details
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderSuppliers = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-6">Supplier Management</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {suppliers.map(supplier => (
            <div key={supplier.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-4">
                <div className="text-3xl">🚜</div>
                <div className="flex items-center space-x-1">
                  <span className="text-yellow-400">⭐</span>
                  <span className="font-semibold text-gray-800">{supplier.rating}</span>
                </div>
              </div>
              <h4 className="text-lg font-semibold text-gray-800 mb-2">{supplier.name}</h4>
              <p className="text-gray-600 mb-2">{supplier.products}</p>
              <div className="space-y-1 text-sm">
                <p className="text-gray-600">Orders: <span className="font-semibold">{supplier.orders}</span></p>
                <p className="text-gray-600">Last Order: <span className="font-semibold">{supplier.lastOrder}</span></p>
              </div>
              <button
                onClick={() => handleContactSupplier(supplier.name)}
                className="w-full mt-4 px-4 py-2 bg-teal-700 text-white rounded-lg hover:bg-teal-800 transition-colors"
              >
                Contact Supplier
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderAnalytics = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">Monthly Revenue</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span>January</span>
              <span className="font-semibold">₹3,85,000</span>
            </div>
            <div className="flex justify-between">
              <span>February</span>
              <span className="font-semibold">₹4,12,000</span>
            </div>
            <div className="flex justify-between">
              <span>March</span>
              <span className="font-semibold">₹4,25,000</span>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4">Top Products</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span>Fertilizer A</span>
              <span className="font-semibold">₹1,25,000</span>
            </div>
            <div className="flex justify-between">
              <span>Seeds Pack</span>
              <span className="font-semibold">₹98,000</span>
            </div>
            <div className="flex justify-between">
              <span>Pesticide X</span>
              <span className="font-semibold">₹75,000</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverview();
      case 'inventory':
        return renderInventory();
      case 'sales':
        return renderSales();
      case 'suppliers':
        return renderSuppliers();
      case 'analytics':
        return renderAnalytics();
      default:
        return renderOverview();
    }
  };

  return (
    <div className="min-h-screen bg-transparent">
      {/* Header */}
      <div className="rounded-b-3xl bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white shadow-xl">
        <div className="container mx-auto px-6 py-8">
          <div className="flex items-center space-x-4">
            <div className="text-4xl">🏬</div>
            <div>
              <h1 className="text-3xl font-bold">Store Dashboard</h1>
              <p className="text-cyan-100">Manage your agricultural store and track business performance</p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white shadow-sm">
        <div className="container mx-auto px-6">
          <div className="flex space-x-1 overflow-x-auto">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-6 py-4 font-semibold transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'text-teal-700 border-b-2 border-teal-700'
                    : 'text-gray-600 hover:text-teal-700'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-6 py-8">
        {actionError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {actionError}
          </div>
        )}
        {isLoading ? (
          <div className="rounded-lg border border-gray-200 bg-white px-6 py-10 text-center text-gray-600">Loading dashboard...</div>
        ) : (
          renderContent()
        )}
      </div>

      {selectedSale && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center px-4">
          <div className="bg-white w-full max-w-xl rounded-xl shadow-2xl p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Sale Details</h3>
            <div className="space-y-2 text-sm text-gray-700">
              <p><span className="font-medium">Product:</span> {selectedSale.product}</p>
              <p><span className="font-medium">Customer:</span> {selectedSale.customer}</p>
              <p><span className="font-medium">Quantity:</span> {selectedSale.quantity}</p>
              <p><span className="font-medium">Amount:</span> ₹{selectedSale.amount.toLocaleString()}</p>
              <p><span className="font-medium">Date:</span> {selectedSale.date}</p>
              <p><span className="font-medium">Status:</span> {selectedSale.status}</p>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setSelectedSale(null)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StoreDashboard;