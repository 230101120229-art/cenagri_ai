# Price Predictor Component

A comprehensive React component for agricultural crop price prediction, historical analysis, and market rate monitoring powered by Google Gemini AI.

## Features

- **Price Prediction**
  - ML-based price forecasting for multiple crops
  - Season-specific predictions (Kharif/Rabi)
  - Quantity-based total value calculation
  - Confidence scoring and price ranges
  
- **Crop & Quantity Input**
  - 9 major crop types (Wheat, Rice, Corn, Cotton, Sugarcane, Soybean, Pulses, Vegetables, Fruits)
  - Flexible quantity input in quintals
  - Season selection (Kharif/Rabi 2024-2025)
  - Real-time calculations

- **Historical Price Analysis**
  - 12-24 month historical price data
  - Interactive chart visualization (Line/Bar graphs)
  - Price statistics (Average, High, Low)
  - Trend analysis and insights

- **Live Market Rates**
  - Real-time prices from major agricultural markets
  - Multi-location price comparison
  - Volume and trend indicators
  - Market insights and analysis

- **Multilingual Support**
  - 10 languages: English, हिंदी, मराठी, ગુજરાતી, தமிழ், తెలుగు, ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ, বাংলা
  - Language-specific predictions and market data
  - Real-time language switching

- **Responsive Design**
  - Mobile-optimized interface
  - Responsive charts and grids
  - Adaptive layouts for all screen sizes
  - Touch-friendly controls

- **Rich Visualization**
  - Interactive Recharts components
  - Multiple chart types (Line, Bar)
  - Color-coded trends (up, down, stable)
  - Summary statistics and indicators

## Component Structure

```
PricePredictor/
├── PricePredictor.js       # Main component with logic
├── PricePredictor.css      # Styling and responsive design
├── index.js                # Export file
└── README.md               # Documentation
```

## Installation

### Prerequisites
```bash
npm install recharts axios react-router-dom
```

### Import Component

```jsx
import PricePredictor from './pages/PricePredictor';

function App() {
  return <PricePredictor />;
}
```

## Usage

### Basic Implementation

```jsx
import PricePredictor from './pages/PricePredictor';

function App() {
  return (
    <div className="App">
      <PricePredictor />
    </div>
  );
}

export default App;
```

### With Navigation Integration

```jsx
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import PricePredictor from './pages/PricePredictor';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/price" element={<PricePredictor />} />
      </Routes>
    </Router>
  );
}
```

## API Integration

### Endpoints Used

1. **getPricePrediction**
   ```javascript
   getPricePrediction(cropType, quantity, season, language)
   ```
   - Returns predicted price with confidence and factors
   - Parameters:
     - `cropType`: 'wheat', 'rice', 'corn', 'cotton', etc.
     - `quantity`: Number in quintals
     - `season`: '2024-kharif', '2024-rabi', etc.
     - `language`: ISO 639-1 language code

2. **getHistoricalPrices**
   ```javascript
   getHistoricalPrices(cropType, language)
   ```
   - Returns 12-24 months of historical prices
   - Includes monthly price data

3. **getMarketRates**
   ```javascript
   getMarketRates(cropType, language)
   ```
   - Returns current market prices
   - Includes multiple market locations
   - Trend and volume information

## State Management

```javascript
const [cropType, setCropType] = useState('wheat');           // Selected crop
const [quantity, setQuantity] = useState('');                // Input quantity
const [season, setSeason] = useState('2024-kharif');         // Selected season
const [language, setLanguage] = useState('en');              // Selected language
const [prediction, setPrediction] = useState(null);          // Price prediction results
const [historicalData, setHistoricalData] = useState([]);    // Historical prices
const [marketRates, setMarketRates] = useState(null);        // Current market rates
const [loading, setLoading] = useState(false);               // Loading state
const [error, setError] = useState(null);                    // Error message
const [chartType, setChartType] = useState('line');          // 'line' or 'bar'
const [activeTab, setActiveTab] = useState('prediction');    // Active tab view
```

## Key Methods

### handlePricePrediction()
Fetches ML-based price prediction:
- Validates all input fields
- Calls `getPricePrediction` API
- Updates prediction state
- Switches to prediction tab
- Handles errors gracefully

### handleHistoricalPrices()
Fetches and displays historical price trends:
- Validates crop selection
- Calls `getHistoricalPrices` API
- Processes data for chart display
- Switches to history tab
- Handles API errors

### handleMarketRates()
Fetches current market prices:
- Validates crop selection
- Calls `getMarketRates` API
- Updates market rates state
- Switches to market tab
- Provides market insights

### handleLanguageChange(e)
Manages language switching:
- Updates local state
- Persists to localStorage
- Triggers global language change event
- Used by other components

### handleReset()
Clears all inputs and results:
- Resets crop to 'wheat'
- Clears quantity input
- Resets season to '2024-kharif'
- Clears all results
- Removes error messages

## Styling Features

### Color Scheme
- Primary: Gradient #667eea → #764ba2 (Purple)
- Background: #f5f7fa → #c3cfe2 (Light gradient)
- Success: #48bb78 (Green)
- Error: #f56565 (Red)
- Warning: #ed8936 (Orange)

### Layout Components
- **Header**: Centered title with description
- **Input Panel**: Sticky left sidebar with form controls
- **Results Panel**: Tabbed right panel for results
- **Prediction Cards**: Gradient boxes for key metrics
- **Charts**: Responsive Recharts components
- **Market Cards**: Grid of market locations

### Responsive Breakpoints
- Desktop: 1200px+ (2-column grid)
- Tablet: 768px - 1024px (1-column, stacked)
- Mobile: < 768px (Full-width, vertical layout)
- Small Mobile: < 480px (Optimized spacing)

## Features Detail

### Prediction Tab
Displays:
- Predicted price per unit and total value
- Price range (minimum and maximum)
- Confidence percentage
- Key factors affecting price
- Recommendations for farmers

### History Tab
Displays:
- Interactive line/bar charts
- Monthly price trends
- Average, highest, lowest prices
- Chart type toggle (Line/Bar)
- Trend analysis

### Market Tab
Displays:
- Market location cards
- Current prices by location
- Trading volume
- Price trends (up/down/stable)
- Market insights text

## API Response Format

### Prediction Response
```javascript
{
  "predicted_price": 2500.50,
  "price_range": {
    "min": 2200,
    "max": 2800
  },
  "confidence": 85,
  "factors": [
    "Monsoon rainfall adequacy",
    "Market demand increase",
    "Historical trend analysis"
  ],
  "recommendations": [
    "Best selling time: 2-3 weeks",
    "Current market conditions favorable",
    "Expected yield increase of 10%"
  ]
}
```

### Historical Data Response
```javascript
{
  "historical_data": [
    {"month": "Jan 2024", "price": 2100},
    {"month": "Feb 2024", "price": 2200},
    // ... more months
  ]
}
```

### Market Rates Response
```javascript
{
  "market_name": "Agricultural Markets",
  "rates": [
    {
      "location": "Delhi Market",
      "price": 2500,
      "volume": "500 quintals",
      "trend": "up"
    },
    // ... more markets
  ],
  "insights": "Prices trending upward due to..."
}
```

## Error Handling

The component handles multiple error scenarios:

```javascript
// Validation errors
- "Please fill in all fields"
- "Please select a crop type"

// Input errors
- "Invalid quantity entered"
- "Select valid season"

// API errors
- Network errors with user message
- Timeout errors
- Server errors
- Invalid response handling

// User-friendly messages displayed in error box
```

## Browser Support

- Chrome/Edge: Latest 2 versions
- Firefox: Latest 2 versions
- Safari: Latest 2 versions
- Mobile browsers: iOS Safari, Chrome Mobile

## Dependencies

```json
{
  "react": "^18.x",
  "react-router-dom": "^6.x",
  "recharts": "^2.x",
  "axios": "^1.x"
}
```

## Performance Considerations

- Chart rendering optimized with ResponsiveContainer
- Data processing optimized for large datasets
- Lazy data loading for historical data
- Efficient state updates with React hooks
- CSS animations use GPU acceleration

## Customization

### Change Default Crop Types

```javascript
const cropTypes = [
  { value: 'wheat', label: '🌾 Wheat' },
  { value: 'rice', label: '🍚 Rice' },
  // Add or remove crop types
];
```

### Modify Season Options

```javascript
const seasons = [
  { value: '2024-kharif', label: 'Kharif 2024 (Monsoon)' },
  { value: '2024-rabi', label: 'Rabi 2024 (Winter)' },
  // Add new seasons as needed
];
```

### Adjust Chart Colors

Update in CSS:
```css
<Line type="monotone" dataKey="price" stroke="#your-color" />
<Bar dataKey="price" fill="#your-color" />
```

### Change Layout

Modify grid columns in CSS:
```css
.predictor-content {
  grid-template-columns: 1fr 2fr; /* Adjust ratio */
}
```

## Testing

Example test for price prediction:
```javascript
test('fetches price prediction on button click', async () => {
  render(<PricePredictor />);
  
  // Fill inputs
  userEvent.type(screen.getByRole('spinbutton'), '10');
  
  // Click predict
  fireEvent.click(screen.getByText(/Predict Price/i));
  
  // Verify API called
  await waitFor(() => {
    expect(api.getPricePrediction).toHaveBeenCalled();
  });
});
```

## Known Limitations

- Chart requires `recharts` package installation
- API calls depend on backend availability
- Price predictions have confidence limits
- Historical data varies by crop and region
- Market data updates daily

## Future Enhancements

- Advanced filtering and sorting
- PDF report generation
- Price alerts and notifications
- Export to CSV/Excel
- Advanced analytics dashboard
- Price comparison across regions
- Crop recommendation based on price
- Weather integration for predictions

## Related Components

- **FarmingAdvisor**: Chat-based farming advice
- **QualityDetector**: Crop quality analysis
- **Navbar**: Navigation integration
- **Dashboard**: Overall farm analytics

## Support & Troubleshooting

### Charts Not Displaying
- Ensure recharts is installed: `npm install recharts`
- Check browser console for errors
- Verify data is returned from API

### API Not Responding
- Check backend server is running
- Verify API endpoints exist
- Check network connectivity
- Review backend logs

### Language Not Changing
- Clear localStorage and refresh
- Check language dropdown shows all options
- Verify language codes match API

## License

Part of AI Farmer project. See main LICENSE.
