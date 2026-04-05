import { useEffect, useRef, useState } from 'react';
import './SearchCrops.css';

const SearchCrops = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [priceRange, setPriceRange] = useState([0, 5000]);
  const [sortBy, setSortBy] = useState('popular');
  const [selectedQuality, setSelectedQuality] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setSearchTerm(transcript);
      }
    };

    recognitionRef.current = recognition;
    setVoiceSupported(true);

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.stop();
      }
    };
  }, []);

  const toggleVoiceSearch = () => {
    if (!recognitionRef.current || !voiceSupported) return;

    if (isListening) {
      recognitionRef.current.stop();
      return;
    }

    try {
      recognitionRef.current.start();
    } catch (_) {
      setIsListening(false);
    }
  };

  const [crops] = useState([
    {
      id: 1,
      name: 'Tomato (Premium Grade)',
      farmer: 'Rajesh Kumar',
      location: 'Pune, Maharashtra',
      price: 2200,
      unit: 'per quintal',
      quantity: 450,
      rating: 4.8,
      reviews: 156,
      quality: 'Grade A',
      season: 'All Season',
      image: '🍅',
      description: 'Fresh, pesticide-free tomatoes with excellent taste',
      availability: 'Available Now',
      certifications: ['Organic', 'Fair Trade'],
      lastUpdated: '2 hours ago'
    },
    {
      id: 2,
      name: 'Potato (Standard)',
      farmer: 'Priya Singh',
      location: 'Nashik, Maharashtra',
      price: 1800,
      unit: 'per quintal',
      quantity: 320,
      rating: 4.5,
      reviews: 98,
      quality: 'Grade B',
      season: 'Winter',
      image: '🥔',
      description: 'High starch content, ideal for cooking',
      availability: 'Available Now',
      certifications: ['Verified Seller'],
      lastUpdated: '5 hours ago'
    },
    {
      id: 3,
      name: 'Onion (Red)',
      farmer: 'Vikram Desai',
      location: 'Aurangabad, Maharashtra',
      price: 2500,
      unit: 'per quintal',
      quantity: 280,
      rating: 4.6,
      reviews: 142,
      quality: 'Grade A',
      season: 'All Season',
      image: '🧅',
      description: 'Premium red onions with perfect shelf life',
      availability: 'Available Now',
      certifications: ['Organic', 'Fair Trade', 'Certified'],
      lastUpdated: '1 hour ago'
    },
    {
      id: 4,
      name: 'Grape (Green)',
      farmer: 'Neha Patel',
      location: 'Nashik, Maharashtra',
      price: 3000,
      unit: 'per kg',
      quantity: 120,
      rating: 4.9,
      reviews: 234,
      quality: 'Premium',
      season: 'Summer',
      image: '🍇',
      description: 'Sweet, seedless grapes - premium quality',
      availability: 'Limited Stock',
      certifications: ['Premium', 'Organic'],
      lastUpdated: '3 hours ago'
    },
    {
      id: 5,
      name: 'Chili (Green)',
      farmer: 'Amit Sharma',
      location: 'Pune, Maharashtra',
      price: 1200,
      unit: 'per kg',
      quantity: 200,
      rating: 4.3,
      reviews: 76,
      quality: 'Grade A',
      season: 'All Season',
      image: '🌶️',
      description: 'Fresh green chilies with good spice level',
      availability: 'Available Now',
      certifications: ['Verified Seller'],
      lastUpdated: '4 hours ago'
    },
    {
      id: 6,
      name: 'Orange (Sunburst)',
      farmer: 'Fatima Khan',
      location: 'Nashik, Maharashtra',
      price: 1500,
      unit: 'per kg',
      quantity: 200,
      rating: 4.7,
      reviews: 189,
      quality: 'Grade A',
      season: 'Winter',
      image: '🍊',
      description: 'Juicy, sweet oranges perfect for juice',
      availability: 'Available Now',
      certifications: ['Organic', 'Fair Trade'],
      lastUpdated: '6 hours ago'
    },
    {
      id: 7,
      name: 'Cucumber (Hybrid)',
      farmer: 'Sanjay Verma',
      location: 'Indore, Madhya Pradesh',
      price: 800,
      unit: 'per kg',
      quantity: 350,
      rating: 4.4,
      reviews: 112,
      quality: 'Grade B',
      season: 'Summer',
      image: '🥒',
      description: 'Long, straight cucumbers - great for markets',
      availability: 'Available Now',
      certifications: ['Verified Seller'],
      lastUpdated: '2 hours ago'
    },
    {
      id: 8,
      name: 'Cauliflower (Organic)',
      farmer: 'Mohit Deshmukh',
      location: 'Pune, Maharashtra',
      price: 1600,
      unit: 'per kg',
      quantity: 180,
      rating: 4.6,
      reviews: 134,
      quality: 'Premium',
      season: 'Winter',
      image: '🥦',
      description: 'Fresh, organic cauliflower with no chemicals',
      availability: 'Available Now',
      certifications: ['Organic', 'Certified'],
      lastUpdated: '5 hours ago'
    }
  ]);

  const filteredCrops = crops.filter(crop => {
    const searchMatch = searchTerm === '' || crop.name.toLowerCase().includes(searchTerm.toLowerCase()) || crop.farmer.toLowerCase().includes(searchTerm.toLowerCase());
    const priceMatch = crop.price >= priceRange[0] && crop.price <= priceRange[1];
    const qualityMatch = selectedQuality === 'all' || crop.quality === selectedQuality;
    const locationMatch = selectedLocation === 'all' || crop.location.includes(selectedLocation);
    return searchMatch && priceMatch && qualityMatch && locationMatch;
  }).sort((a, b) => {
    if (sortBy === 'popular') return b.rating - a.rating;
    if (sortBy === 'price_low') return a.price - b.price;
    if (sortBy === 'price_high') return b.price - a.price;
    if (sortBy === 'newest') return 0;
    return 0;
  });

  const trendingCrops = crops.slice(0, 4);

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-800">🌾 Search & Find Crops</h1>
        <p className="text-gray-600 mt-2">Browse quality crops directly from farmers near you</p>
      </div>

      {/* Main Search Bar */}
      <div className="bg-white p-6 rounded-lg shadow-lg mb-8">
        <div className="flex gap-3 mb-4">
          <input
            type="text"
            placeholder="Search by crop name or farmer..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-teal-500 focus:border-transparent text-lg"
          />
          <button
            type="button"
            onClick={toggleVoiceSearch}
            disabled={!voiceSupported}
            className={`px-4 py-3 rounded-lg font-semibold transition ${
              !voiceSupported
                ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                : isListening
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-teal-700 text-white hover:bg-teal-800'
            }`}
            title={
              !voiceSupported
                ? 'Voice assistant not supported in this browser'
                : isListening
                ? 'Stop voice search'
                : 'Start voice search'
            }
            aria-label={
              !voiceSupported
                ? 'Voice assistant not supported in this browser'
                : isListening
                ? 'Stop voice search'
                : 'Start voice search'
            }
          >
            {!voiceSupported ? '🎤 Voice (N/A)' : isListening ? '🛑 Listening...' : '🎤 Voice'}
          </button>
          <button className="bg-teal-700 text-white px-6 py-3 rounded-lg hover:bg-teal-800 font-semibold transition">
            🔍 Search
          </button>
        </div>
        <p className={`text-xs mb-3 ${voiceSupported ? 'text-gray-500' : 'text-cyan-700'}`}>
          {voiceSupported
            ? 'Voice Assistant: Tap mic and speak crop name or farmer name.'
            : 'Voice Assistant is not supported in this browser. Please use Chrome/Edge on HTTPS or localhost.'}
        </p>

        {/* Advanced Filters */}
        <details className="search-crops-filters-panel group">
          <summary className="cursor-pointer flex items-center justify-between py-2 px-3 bg-gradient-to-r from-teal-50 to-cyan-50 rounded-lg border border-teal-200 hover:border-teal-400 transition">
            <span className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              🔎 Advanced Filters
              {(selectedQuality !== 'all' || selectedLocation !== 'all' || sortBy !== 'popular' || priceRange[1] !== 5000) && (
                <span className="inline-flex items-center justify-center w-5 h-5 bg-teal-600 text-white text-xs font-bold rounded-full">
                  {[selectedQuality !== 'all', selectedLocation !== 'all', sortBy !== 'popular', priceRange[1] !== 5000].filter(Boolean).length}
                </span>
              )}
            </span>
            <span className="group-open:rotate-180 transition-transform duration-200">▼</span>
          </summary>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 pb-2">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">Quality</label>
              <select 
                value={selectedQuality}
                onChange={(e) => setSelectedQuality(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-green-500"
              >
                <option value="all">All Quality</option>
                <option value="Grade A">Grade A</option>
                <option value="Grade B">Grade B</option>
                <option value="Premium">Premium</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">Location</label>
              <select 
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-green-500"
              >
                <option value="all">All Locations</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Madhya Pradesh">Madhya Pradesh</option>
                <option value="Gujarat">Gujarat</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">Price Range</label>
              <input
                type="range"
                min="0"
                max="5000"
                value={priceRange[1]}
                onChange={(e) => setPriceRange([priceRange[0], parseInt(e.target.value)])}
                className="w-full"
              />
              <p className="text-xs text-gray-600 mt-1">Up to ₹{priceRange[1]}</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">Sort By</label>
              <select 
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-green-500"
              >
                <option value="popular">Most Popular</option>
                <option value="price_low">Price: Low to High</option>
                <option value="price_high">Price: High to Low</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </div>

          <div className="flex gap-2 pt-3">
            <button 
              onClick={() => {
                setSearchTerm('');
                setPriceRange([0, 5000]);
                setSortBy('popular');
                setSelectedQuality('all');
                setSelectedLocation('all');
              }}
              className="flex-1 bg-gray-300 text-gray-800 py-2 rounded-lg hover:bg-gray-400 font-semibold transition"
            >
              🔄 Reset Filters
            </button>
          </div>
        </details>
      </div>

      {/* Trending Crops */}
      <div className="mb-10">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">🔥 Trending Now</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {trendingCrops.map((crop) => (
            <div key={crop.id} className="bg-gradient-to-br from-cyan-50 to-teal-50 p-4 rounded-lg border-2 border-green-300 shadow-md hover:shadow-lg transition">
              <div className="text-center mb-3">
                <p className="text-4xl">{crop.image}</p>
                <h3 className="text-sm font-bold text-gray-800 mt-2">{crop.name}</h3>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-green-700">₹{crop.price.toLocaleString()}</p>
                <p className="text-xs text-gray-600">{crop.unit}</p>
                <div className="flex items-center justify-center mt-2 gap-1">
                  <span className="text-yellow-500">⭐</span>
                  <span className="text-sm font-semibold">{crop.rating}</span>
                  <span className="text-xs text-gray-600">({crop.reviews})</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Results Count */}
      <div className="mb-4">
        <p className="text-gray-700 font-semibold">Showing {filteredCrops.length} crops</p>
      </div>

      {/* Crop Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-6">
        {filteredCrops.length === 0 ? (
          <div className="bg-white p-12 rounded-lg shadow text-center col-span-full">
            <p className="text-2xl mb-2">😔</p>
            <p className="text-gray-600 text-lg">No crops found matching your criteria.</p>
          </div>
        ) : (
          filteredCrops.map((crop) => (
            <div key={crop.id} className="bg-white p-6 rounded-lg shadow hover:shadow-xl transition border-l-4 border-green-500">
              <div className="flex justify-between items-start mb-4">
                <div className="flex gap-4 items-start">
                  <div className="text-5xl">{crop.image}</div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-800">{crop.name}</h3>
                    <p className="text-sm text-gray-600 mb-2">👨‍🌾 {crop.farmer}</p>
                    <p className="text-sm text-gray-700">{crop.description}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center justify-end gap-1 mb-2">
                    <span className="text-yellow-500">⭐</span>
                    <span className="text-lg font-bold text-gray-800">{crop.rating}</span>
                    <span className="text-xs text-gray-600">({crop.reviews} reviews)</span>
                  </div>
                  <p className={`text-xs font-semibold px-3 py-1 rounded-full ${crop.availability === 'Available Now' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                    {crop.availability}
                  </p>
                </div>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 p-4 bg-slate-50 rounded-lg">
                <div>
                  <p className="text-xs text-gray-600 font-semibold">Price</p>
                  <p className="text-lg font-bold text-green-700">₹{crop.price}</p>
                  <p className="text-xs text-gray-600">{crop.unit}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 font-semibold">Quantity</p>
                  <p className="text-lg font-bold text-gray-800">{crop.quantity}</p>
                  <p className="text-xs text-gray-600">Available</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 font-semibold">Quality</p>
                  <p className="text-lg font-bold text-gray-800">{crop.quality}</p>
                  <p className="text-xs text-gray-600">Grade</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600 font-semibold">Location</p>
                  <p className="text-sm font-bold text-gray-800">{crop.location}</p>
                  <p className="text-xs text-gray-600">{crop.lastUpdated}</p>
                </div>
              </div>

              {/* Certifications & Season */}
              <div className="flex gap-2 mb-4 flex-wrap">
                <div className="flex-1">
                  <p className="text-xs text-gray-600 font-semibold mb-2">🏆 Certifications</p>
                  <div className="flex gap-2 flex-wrap">
                    {crop.certifications.map((cert, i) => (
                      <span key={i} className="bg-cyan-100 text-cyan-800 text-xs px-2 py-1 rounded-full">
                        {cert}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-gray-600 font-semibold mb-2">🌡️ Season</p>
                  <span className="bg-cyan-100 text-cyan-800 text-xs px-3 py-1 rounded-full font-semibold">
                    {crop.season}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 font-semibold transition">
                  ✅ Buy Now
                </button>
                <button className="flex-1 bg-teal-700 text-white py-2 rounded-lg hover:bg-teal-800 font-semibold transition">
                  💬 Chat Farmer
                </button>
                <button className="flex-1 bg-slate-800 text-white py-2 rounded-lg hover:bg-slate-700 font-semibold transition">
                  ⚙️ Options
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default SearchCrops;