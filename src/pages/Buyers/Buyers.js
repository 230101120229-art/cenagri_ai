import { useState } from 'react';
import { matchBuyersAI } from '../../services/api';
import useAppLanguage from '../../hooks/useAppLanguage';

const Buyers = () => {
  const language = useAppLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCommodity, setFilterCommodity] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [selectedBuyer, setSelectedBuyer] = useState(null);
  const [showContactForm, setShowContactForm] = useState(false);
  const [requiredQty, setRequiredQty] = useState('100');
  const [connections, setConnections] = useState([]);
  const [aiMatches, setAiMatches] = useState([]);
  const [aiRecommendation, setAiRecommendation] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [formData, setFormData] = useState({
    quantity: '',
    price: '',
    message: '',
  });

  const buyers = [
    {
      id: 1,
      name: 'Fresh Foods India',
      type: 'Distributor',
      icon: '🏢',
      location: 'Delhi',
      commodities: ['Tomato', 'Potato', 'Onion'],
      minQty: 50,
      maxQty: 500,
      avgPricePerQt: 2200,
      rating: 4.8,
      reviews: 342,
      responseTime: '< 2 hours',
      yearsInBusiness: 8,
      contact: 'Raj Kumar',
      phone: '9876543210',
    },
    {
      id: 2,
      name: 'Metro Restaurants Ltd',
      type: 'Restaurant Chain',
      icon: '🍽️',
      location: 'Mumbai',
      commodities: ['Tomato', 'Carrot', 'Lettuce'],
      minQty: 20,
      maxQty: 200,
      avgPricePerQt: 2400,
      rating: 4.6,
      reviews: 218,
      responseTime: '< 1 hour',
      yearsInBusiness: 12,
      contact: 'Priya Singh',
      phone: '8765432109',
    },
    {
      id: 3,
      name: 'Export Trade Co',
      type: 'Exporter',
      icon: '✈️',
      location: 'Bangalore',
      commodities: ['Rice', 'Wheat', 'Spices'],
      minQty: 100,
      maxQty: 1000,
      avgPricePerQt: 2600,
      rating: 4.9,
      reviews: 501,
      responseTime: '< 4 hours',
      yearsInBusiness: 15,
      contact: 'Vikram Patel',
      phone: '7654321098',
    },
    {
      id: 4,
      name: 'Local Market Vendors',
      type: 'Retail',
      icon: '🛒',
      location: 'Pune',
      commodities: ['Potato', 'Onion', 'Garlic'],
      minQty: 10,
      maxQty: 100,
      avgPricePerQt: 1950,
      rating: 4.4,
      reviews: 167,
      responseTime: '< 30 mins',
      yearsInBusiness: 5,
      contact: 'Anil Desai',
      phone: '6543210987',
    },
    {
      id: 5,
      name: 'Organic Foods Network',
      type: 'Organic Seller',
      icon: '🌱',
      location: 'Bangalore',
      commodities: ['Tomato', 'Carrot', 'Cabbage'],
      minQty: 15,
      maxQty: 150,
      avgPricePerQt: 3100,
      rating: 4.7,
      reviews: 289,
      responseTime: '< 3 hours',
      yearsInBusiness: 7,
      contact: 'Neha Sharma',
      phone: '5432109876',
    },
    {
      id: 6,
      name: 'Agricultural Processing',
      type: 'Processor',
      icon: '🏭',
      location: 'Nashik',
      commodities: ['Tomato', 'Onion', 'Potato'],
      minQty: 200,
      maxQty: 2000,
      avgPricePerQt: 2100,
      rating: 4.5,
      reviews: 412,
      responseTime: '< 6 hours',
      yearsInBusiness: 18,
      contact: 'Suresh Nair',
      phone: '4321098765',
    },
    {
      id: 7,
      name: 'Premium Hotels Group',
      type: 'Hotel Chain',
      icon: '🏨',
      location: 'Mumbai',
      commodities: ['Fresh Vegetables', 'Organic Produce'],
      minQty: 30,
      maxQty: 300,
      avgPricePerQt: 2800,
      rating: 4.8,
      reviews: 356,
      responseTime: '< 2 hours',
      yearsInBusiness: 10,
      contact: 'Rajesh Nambiar',
      phone: '3210987654',
    },
    {
      id: 8,
      name: 'Cold Chain Wholesale',
      type: 'Wholesale',
      icon: '❄️',
      location: 'Chennai',
      commodities: ['All Vegetables', 'Fruits'],
      minQty: 80,
      maxQty: 800,
      avgPricePerQt: 2300,
      rating: 4.6,
      reviews: 473,
      responseTime: '< 5 hours',
      yearsInBusiness: 9,
      contact: 'Anand Kumar',
      phone: '2109876543',
    },
  ];

  const commodities = ['Tomato', 'Potato', 'Onion', 'Carrot', 'Wheat', 'Rice', 'Cabbage', 'Garlic'];
  const locations = ['Delhi', 'Mumbai', 'Bangalore', 'Pune', 'Nashik', 'Chennai'];

  const filteredBuyers = buyers.filter(buyer => {
    const matchSearch = buyer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       buyer.contact.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCommodity = !filterCommodity || buyer.commodities.some(c => c.toLowerCase().includes(filterCommodity.toLowerCase()));
    const matchLocation = !filterLocation || buyer.location === filterLocation;
    return matchSearch && matchCommodity && matchLocation;
  });

  const handleContact = (buyer) => {
    setSelectedBuyer(buyer);
    setShowContactForm(true);
  };

  const handleSendMessage = () => {
    if (formData.quantity && selectedBuyer) {
      const newConnection = {
        id: connections.length + 1,
        buyerName: selectedBuyer.name,
        location: selectedBuyer.location,
        quantity: formData.quantity,
        pricePerQt: formData.price || selectedBuyer.avgPricePerQt,
        totalPrice: formData.quantity * (formData.price || selectedBuyer.avgPricePerQt),
        message: formData.message,
        contactDate: new Date().toLocaleDateString(),
        status: 'Pending Response',
        buyerContact: selectedBuyer.contact,
      };
      setConnections([newConnection, ...connections]);
      setShowContactForm(false);
      setFormData({ quantity: '', price: '', message: '' });
    }
  };

  const handleAIMatch = async () => {
    try {
      setAiLoading(true);
      const crop = filterCommodity || 'Tomato';
      const state = filterLocation || '';
      const res = await matchBuyersAI(crop, {
        quality: 'grade a',
        state,
        quantity: Number(requiredQty || 0),
        language: 'en',
      });
      const payload = res?.data || {};
      setAiMatches(payload.matches || []);
      setAiRecommendation(payload.recommendation || '');
    } catch (err) {
      setAiRecommendation(err?.response?.data?.detail || err?.message || 'AI matching failed');
      setAiMatches([]);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white py-16 rounded-3xl shadow-2xl">
        <div className="container mx-auto px-6">
          <div className="flex items-center justify-between">
            <div className="w-full lg:w-2/3">
              <h1 className="text-5xl font-extrabold mb-4">🤝 Connect With Buyers</h1>
              <p className="text-lg text-cyan-100">
                Find thousands of verified buyers ready to purchase your harvest directly. Get fair prices and secured orders.
              </p>
            </div>
            <div className="hidden lg:block text-8xl">💼</div>
          </div>
        </div>
      </section>

      {/* Search & Filter Section */}
      <section className="container mx-auto px-6">
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-200 space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Search Buyer Name or Contact</label>
            <input
              type="text"
              placeholder="Search 'Fresh Foods', 'Raj Kumar', 'Metro'..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Filter by Commodity</label>
              <select
                value={filterCommodity}
                onChange={(e) => setFilterCommodity(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="">All Commodities</option>
                {commodities.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Filter by Location</label>
              <select
                value={filterLocation}
                onChange={(e) => setFilterLocation(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="">All Locations</option>
                {locations.map(loc => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="number"
              value={requiredQty}
              onChange={(e) => setRequiredQty(e.target.value)}
              placeholder="Required quantity (qt)"
              className="px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            <button
              onClick={handleAIMatch}
              disabled={aiLoading}
              className="bg-teal-700 text-white px-4 py-3 rounded-lg font-semibold hover:bg-teal-800 transition disabled:opacity-70"
            >
              {aiLoading
                ? (language === 'hi' ? '🤖 मिलान जारी...' : '🤖 Matching...')
                : (language === 'hi' ? '🤖 AI मैच ढूंढें' : '🤖 Find AI Matches')}
            </button>
            {aiRecommendation && (
              <div className="rounded-lg border border-teal-200 bg-cyan-50 px-3 py-2 text-sm text-gray-700">
                {aiRecommendation}
              </div>
            )}
          </div>

          {aiMatches.length > 0 && (
            <div className="rounded-lg border border-teal-200 bg-cyan-50 p-4 mt-2">
              <p className="font-semibold text-teal-800 mb-2">
                {language === 'hi' ? 'AI सुझाए गए खरीदार' : 'AI Suggested Buyers'}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                {aiMatches.map((m, idx) => (
                  <div key={`${m.name}-${idx}`} className="bg-white rounded border border-cyan-100 p-2">
                    <p className="font-semibold">{m.name}</p>
                    <p className="text-gray-600">{language === 'hi' ? 'स्कोर' : 'Score'}: {m.match_score}</p>
                    <p className="text-gray-600">{language === 'hi' ? 'राज्य' : 'State'}: {m.state}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Buyer Cards Grid */}
      <section className="container mx-auto px-6">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">Available Buyers ({filteredBuyers.length})</h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredBuyers.map(buyer => (
            <div
              key={buyer.id}
              className="bg-white rounded-lg shadow-lg hover:shadow-xl transition transform hover:scale-105 overflow-hidden border border-gray-200"
            >
              <div className="bg-gradient-to-r from-slate-900 via-teal-800 to-emerald-800 text-white p-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <div className="text-5xl mb-2">{buyer.icon}</div>
                    <h3 className="text-xl font-bold">{buyer.name}</h3>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center space-x-1">
                      <span className="text-yellow-300">★</span>
                      <span className="font-bold">{buyer.rating}</span>
                    </div>
                    <p className="text-xs text-cyan-100">({buyer.reviews} deals)</p>
                  </div>
                </div>
                <p className="text-cyan-100">
                  <span className="inline-block px-2 py-1 bg-white bg-opacity-20 rounded-full text-xs font-semibold">
                    {buyer.type}
                  </span>
                </p>
              </div>

              <div className="p-4 space-y-4">
                {/* Buyer Info */}
                <div>
                  <p className="text-sm text-gray-600 mb-1">📍 Location & Experience</p>
                  <p className="text-gray-800 font-semibold">{buyer.location}</p>
                  <p className="text-xs text-gray-500">{buyer.yearsInBusiness} years in business</p>
                </div>

                {/* Contact Person */}
                <div className="bg-cyan-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-600 mb-2">Contact Person</p>
                  <p className="font-bold text-teal-700">{buyer.contact}</p>
                  <p className="text-xs text-gray-600">📞 {buyer.phone}</p>
                </div>

                {/* Commodities */}
                <div>
                  <p className="text-sm font-semibold text-gray-600 mb-2">Needs</p>
                  <div className="flex flex-wrap gap-2">
                    {buyer.commodities.slice(0, 3).map((commodity, idx) => (
                      <span key={idx} className="px-2 py-1 bg-teal-100 text-teal-800 rounded-full text-xs font-semibold">
                        {commodity}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Purchase Details */}
                <div className="border-t border-gray-200 pt-3">
                  <p className="text-xs text-gray-600 mb-2">Purchase Range & Pricing</p>
                  <div className="space-y-1 text-sm">
                    <p className="text-gray-800">
                      <span className="font-semibold">Qty:</span> {buyer.minQty} - {buyer.maxQty} qt
                    </p>
                    <p className="text-gray-800">
                      <span className="font-semibold">Avg Price:</span> <span className="text-teal-600">₹{buyer.avgPricePerQt}/qt</span>
                    </p>
                  </div>
                </div>

                {/* Response Time */}
                <div className="bg-emerald-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-600">Response Time</p>
                  <p className="font-bold text-emerald-600">{buyer.responseTime}</p>
                </div>

                {/* Contact Button */}
                <button
                  onClick={() => handleContact(buyer)}
                  className="w-full bg-gradient-to-r from-slate-900 to-teal-700 hover:from-slate-800 hover:to-teal-600 text-white py-3 rounded-lg font-bold transition shadow-md"
                >
                  Send Offer
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits Section */}
      <section className="container mx-auto px-6">
        <div className="bg-gradient-to-r from-cyan-50 to-teal-50 p-8 rounded-lg border-2 border-cyan-200">
          <h3 className="text-2xl font-bold text-gray-800 mb-4">✨ Why Connect With Our Buyers?</h3>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-lg shadow">
              <p className="text-2xl mb-2">💯</p>
              <p className="font-semibold text-teal-700">Verified Buyers</p>
              <p className="text-sm text-gray-600 mt-1">All buyers are KYC verified for security</p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow">
              <p className="text-2xl mb-2">📊</p>
              <p className="font-semibold text-cyan-700">Fair Pricing</p>
              <p className="text-sm text-gray-600 mt-1">Get market rates without middlemen</p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow">
              <p className="text-2xl mb-2">🤝</p>
              <p className="font-semibold text-teal-700">Direct Connection</p>
              <p className="text-sm text-gray-600 mt-1">Direct deals with no commission</p>
            </div>
          </div>
        </div>
      </section>

      {/* Buyer Comparison Table */}
      <section className="container mx-auto px-6">
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white p-6">
            <h3 className="text-2xl font-bold">📊 Detailed Buyer Comparison</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-100 border-b-2 border-gray-300">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold text-gray-700">Buyer</th>
                  <th className="px-6 py-4 text-left font-semibold text-gray-700">Type</th>
                  <th className="px-6 py-4 text-center font-semibold text-gray-700">Quantity Range</th>
                  <th className="px-6 py-4 text-right font-semibold text-gray-700">Avg Price/Qt</th>
                  <th className="px-6 py-4 text-center font-semibold text-gray-700">Rating</th>
                </tr>
              </thead>
              <tbody>
                {filteredBuyers.map((buyer, idx) => (
                  <tr key={idx} className={`border-b ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-cyan-50 transition`}>
                    <td className="px-6 py-4 font-semibold text-gray-800">{buyer.icon} {buyer.name}</td>
                    <td className="px-6 py-4 text-gray-600">{buyer.type}</td>
                    <td className="px-6 py-4 text-center text-gray-800">{buyer.minQty} - {buyer.maxQty} qt</td>
                    <td className="px-6 py-4 text-right font-bold text-teal-600 text-lg">₹{buyer.avgPricePerQt}</td>
                    <td className="px-6 py-4 text-center font-semibold text-yellow-600">
                      ★ {buyer.rating}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Tips Section */}
      <section className="container mx-auto px-6">
        <div className="bg-cyan-50 p-8 rounded-lg border-l-4 border-cyan-600">
          <h3 className="text-2xl font-bold text-gray-800 mb-4">💡 Tips for Successful Buyer Connection</h3>
          <div className="grid md:grid-cols-2 gap-4 text-gray-700">
            <p>✓ Send detailed information about your crop quality and quantity available</p>
            <p>✓ Include certifications or quality tests to boost buyer confidence</p>
            <p>✓ Be responsive to buyer inquiries - faster responses get better deals</p>
            <p>✓ Offer sample products for wholesale buyers before committing to large orders</p>
            <p>✓ Build long-term relationships with consistent buyers for recurring orders</p>
            <p>✓ Always negotiate payment terms upfront to avoid disputes</p>
          </div>
        </div>
      </section>

      {/* Your Connections */}
      {connections.length > 0 && (
        <section className="container mx-auto px-6">
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white p-6">
              <h3 className="text-2xl font-bold">✅ Your Active Connections ({connections.length})</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-100 border-b-2 border-gray-300">
                  <tr>
                    <th className="px-6 py-4 text-left font-semibold text-gray-700">Buyer</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-700">Quantity</th>
                    <th className="px-6 py-4 text-right font-semibold text-gray-700">Total Price</th>
                    <th className="px-6 py-4 text-center font-semibold text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {connections.map((conn, idx) => (
                    <tr key={idx} className={`border-b ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                      <td className="px-6 py-4 font-semibold text-gray-800">{conn.buyerName}</td>
                      <td className="px-6 py-4 text-center text-gray-600">{conn.quantity} qt</td>
                      <td className="px-6 py-4 text-right font-bold text-teal-600 text-lg">₹{conn.totalPrice}</td>
                      <td className="px-6 py-4 text-center">
                        <span className="inline-block px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-semibold">
                          {conn.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Contact Modal */}
      {showContactForm && selectedBuyer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Send Offer to {selectedBuyer.name}</h2>
            <p className="text-gray-600 mb-6">Contact: {selectedBuyer.contact} | {selectedBuyer.location}</p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Quantity (Quintals)</label>
                <input
                  type="number"
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder={`Min: ${selectedBuyer.minQty}, Max: ${selectedBuyer.maxQty}`}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Price per Quintal (₹)</label>
                <input
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder={`Suggested: ₹${selectedBuyer.avgPricePerQt}`}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Message to Buyer</label>
                <textarea
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                  placeholder="Describe your produce quality, certifications, delivery terms..."
                  rows="4"
                />
              </div>

              {formData.quantity && (
                <div className="bg-cyan-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 mb-2">Estimated Total</p>
                  <p className="text-3xl font-bold text-teal-600">
                    ₹{formData.quantity * (formData.price || selectedBuyer.avgPricePerQt)}
                  </p>
                  <p className="text-xs text-gray-600 mt-2">
                    {formData.quantity} Qt × ₹{formData.price || selectedBuyer.avgPricePerQt}
                  </p>
                </div>
              )}

              <div className="flex space-x-3 pt-4">
                <button
                  onClick={() => setShowContactForm(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSendMessage}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-slate-900 to-teal-700 text-white rounded-lg font-semibold hover:from-slate-800 hover:to-teal-600 transition"
                >
                  Send Offer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Buyers;
