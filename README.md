# AI Farmer Market Frontend

This repository contains the React-based frontend application for the AI Farmer Market platform. The application is powered by Google's Gemini AI for intelligent agricultural insights, featuring quality detection, price prediction, crop analysis, and personalized farming advisory.

## Tech Stack

- React (v19)
- React Router DOM for client‑side routing
- Tailwind CSS for utility-first styling
- Chart.js (via react-chartjs-2) for graphs & analytics
- Leaflet (via react-leaflet) for map components
- Axios for API calls
- PWA support from Create React App template
- **Google Gemini AI** backend integration

## Features

### 🎯 Quality Detection (AI Vision)
- Upload crop images for automatic analysis
- AI-powered quality rating (1-10)
- Defect and disease detection
- Market value category estimation
- Available in 10+ languages

### 💰 Price Prediction & Analysis
- AI-driven price forecasting
- Historical price trends
- Current market rates by region
- Quality-based price variations
- Multilingual market insights

### 🌾 Crop Analysis
- Comprehensive growth guidance
- Soil & water requirements
- Pest & disease management
- Fertilizer schedules
- Yield predictions

### 💬 Smart Farming Advisory (Chat)
- Real-time Q&A with Gemini AI
- Market insights and trends
- Practical farming tips
- Seasonal guides
- Cost optimization advice
- Available in 10+ Indian languages

## Folder Structure

```
ai-farmer-market/
├── public/
├── src/
│   ├── components/        # reusable UI components
│   ├── pages/             # top‑level pages matching routes
│   ├── services/
│   │   └── api.js         # Gemini API integration
│   ├── utils/             # shared utility functions
│   ├── styles/            # additional style files
│   ├── App.js
│   └── index.js
├── .env                   # Environment variables
├── .env.production        # Production configuration
├── tailwind.config.js
├── postcss.config.js
└── package.json
```

## Getting Started

### Prerequisites
- Node.js 14+ and npm
- Backend server running (see `ai-farmer-backend/README.md`)

### 1. Install dependencies:
```bash
cd ai-farmer-market
npm install
```

### 2. Configure environment:
Create a `.env` file in the project root (or copy from `.env.example`):
```
REACT_APP_API_BASE_URL=http://locast:8000
REACT_APP_ENVIRONMENT=development
REACT_APP_DEFAULT_LANGUAGE=en

# Real Map Integration
# openstreetmap = free default tiles
# mapbox = production-ready map tiles
REACT_APP_MAP_SERVICE=openstreetmap

# Required only when using Mapbox
REACT_APP_MAPBOX_ACCESS_TOKEN=
```

For Mapbox integration:
1. Create a free token in your Mapbox account.
2. Set `REACT_APP_M_SERVICE=mapbox`.
3. Set `REACT_APP_MAPBOX_ACCESS_TOKEN=your_public_token`.
4. Restart frontend with `npm start`.

### 3. Start development server:
```bash
npm start
```
Visit `http://localho:3000` in your browser.

## Available Scripts

```bash
npm start          # Run development server
npm build          # Build for production
npm test           # Run tests
npm eject          # Eject from Create React App (one-way operation)
```

## Supported Languages

The app supports 10+ Indian languages with full Gemini AI support:
- **English** (en)
- **हिंदी** (hi)
- **मराठी** (mr)
- **ગુજરાતી** (gu)
- **தமிழ்** (ta)
- **తెలుగు** (te)
- **ಕನ್ನಡ** (kn)
- **മലയാളം** (ml)
- **ਪੰਜਾਬੀ** (pa)
- **বাংলা** (bn)

## API Integration Examples

### Analyze Crop Quality (Image)
```javascript
import { analyzeQualityFromImage } from './services/api';

const file = document.querySelector('input[type="file"]').files[0];
const result = await analyzeQualityFromImage(file, 'wheat', 'hi');
// Get AI analysis in Hindi
```

### Get Price Prediction
```javascript
import { getPricePrediction } from './services/api';

const prediction = await getPricePrediction('wheat', 100, 'current', 'hi');
// Price forecast for 100 quintals of wheat in Hindi
```

### Ask Farming Advice
```javascript
import { getFarmingAdvisory } from './services/api';

const advice = await getFarmingAdvisory(
  'मेरे पौधों पर पीली धब्बे हैं',
  'गेहूं की फसल, 5 हेक्टेयर',
  'hi'
);
// Get personalized advice from Gemini AI in Hindi
```

### Get Market Insights
```javascript
import { getMarketInsights } from './services/api';

const insights = await getMarketInsights('wheat', 'hi');
// Get current market trends and insights
```

### Seasonal Farming Guide
```javascript
import { getSeasonalGuide } from './services/api';

const guide = await getSeasonalGuide('wheat', 'rabi', 'hi');
// Get month-by-month farming guide for rabi season
```

## Development Workflow

1. **Design UI mockups** (e.g., Figma)
2. **Set up React project** and layout components (navbar, footer, sidebar)
3. **Create page components** under `src/pages` for different features
4. **Build reusable components** under `src/components`
5. **Integrate Gemini AI features** using services from `src/services/api.js`
6. **Add charts** (ChartComponent) and maps (MapComponent)
7. **Style with Tailwind CSS** for responsive design
8. **Test and optimize** performance

## Component Structure

### Key Components
- **PrivateRoute** - Protected routes for authenticated users
- **Navbar** - Navigation and language selector
- **Footer** - Footer with links and info
- **MapComponent** - Display locations of buyers/warehouses
- **ChartComponent** - Visualize price trends and analytics
- **SearchBar** - Search crops and prices

### Pages
- **Home** - Landing page
- **Dashboard** - User dashboard (role-based)
- **QualityDetector** - Upload and analyze crop images
- **LivePrice** - Current market prices
- **Prediction** - AI price predictions
- **PriceAlert** - Set and manage price alerts
- **Analysis** - Analytics and insights
- **Storage** - Storage facility booking
- **Transport** - Transport service booking
- **Buyers** - Discover and connect with buyers

## Styling with Tailwind CSS

The project uses Tailwind CSS for responsive, utility-first styling:

```javascript
// Example component styling
<div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
  <h2 className="text-xl font-bold text-gray-800">Crop Price</h2>
  <span className="text-2xl font-semibold text-green-600">₹2500</span>
</div>
```

## Performance Optimization

- Lazy load pages with React Router
- Optimize images with proper sizing
- Implement API response caching
- Use debouncing for search inputs
- Pagination for large lists

## Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| REACT_APP_API_BASE_URL | Backend API URL | `http://localst:8000` |
| REACT_APP_ENVIRONMENT | Environment type | `development` or `production` |
| REACT_APP_DEFAULT_LANGUAGE | Default app language | `en` |
| REACT_APP_MAP_SERVICE | Map tile provider | `openstreetmap` or `mapbox` |
| REACT_APP_MAPBOX_ACCESS_TOKEN | Public Mapbox token (optional unless Mapbox mode) | `pk...` |

## Troubleshooting

### API Errors
- Check if backend server is running on the configured URL
- Verify `REACT_APP_API_BASE_URL` in `.env`
- Check browser console for detailed error messages

### Language Not Working
- Ensure backend API key has context for the language
- Check supported languages with `/advisory/language-support` endpoint
- Try reloading the page

### Images Not Uploading
- Verify file is JPEG or PNG
- Check file size (< 20MB)
- Ensure browser has file access permissions

## Security Notes

- **API key is server-side only** - Frontend doesn't need API key
- Validate all user inputs
- Use HTTPS in production
- Implement proper authentication/authorization
- Never expose sensitive data in client-side code

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Contributing

1. Create a feature branch
2. Make changes and test thoroughly
3. Submit a pull request with detailed description

## Future Features

- [ ] Mobile app (React Native)
- [ ] SMS-based advisory for feature phones
- [ ] Offline mode with sync
- [ ] Export reports (PDF/Excel)
- [ ] Voice input for questions
- [ ] Video tutorials
- [ ] Community forums

## Resources

- [Gemini API Documentation](https://ai.googldev/docs)
- [React Documentation](https://rea.dev/)
- [Tailwind CSS Documentation](https://tawindcss.com/docs)
- [FastAPI Documentation](https://fastaptiangolo.com/)

---

**Status**: ✅ Production Ready  
**Last Updated**: March 2026  
**Version**: 1.0.0
7. Implement dark mode, skeleton loaders, and toast notifications.
8. Connect to backend APIs via `src/services`.
9. Test responsiveness across breakpoints (`sm`, `md`, `lg`, `xl`).

## Useful Scripts

- `npm start` – development server
- `npm run build` – production build
- `npm test` – run tests

## Notes

- The project path contains spaces (`PROJECT /climate change`); avoid CLI issues by quoting paths or moving the directory.
- Tailwind directives are included in `src/index.css`.
- Fonts (Poppins, Inter) are loaded via `<link>` in `public/index.html`.

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://febook.github.io/create-react-app/docs/deployment](https://facebooithub.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https:/acebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshoing#npm-run-build-fails-to-minify)

import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import FarmingAdvisor from './pages/FarmingAdvisor';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/advisor" element={<FarmingAdvisor />} />
        {/* Other routes */}
      </Routes>
    </Router>
  );
}

export default App;
