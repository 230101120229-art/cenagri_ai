# Navbar Component

A responsive, modern navigation bar component for AI Farmer with language selection, user menu, and full mobile support.

## Features

- **Responsive Design**
  - Desktop: Horizontal navigation layout
  - Tablet: Compact layout with optimized spacing
  - Mobile: Hamburger menu with sliding navigation
  - Smooth transitions and animations

- **Navigation Links**
  - Home page
  - Farm Advisor (AI chat)
  - Quality Detector (crop image analysis)
  - Price Predictor (price forecasting)
  - Analysis dashboard
  - Storage management
  - Transport requests

- **Language Selection**
  - 10 languages supported
  - Dropdown selector with flags
  - Persistent language preference
  - Global language change events
  - Real-time switching

- **User Account Management**
  - User profile display
  - Logout functionality
  - Login link for non-authenticated users
  - Responsive user menu

- **Visual Features**
  - Gradient purple background (#667eea → #764ba2)
  - Active link highlighting
  - Smooth hover effects
  - Sticky positioning
  - Icon-based navigation items

- **Accessibility**
  - Semantic HTML
  - ARIA labels
  - Keyboard navigation
  - Focus management
  - Screen reader support

## Component Structure

```
Navbar/
├── Navbar.js        # Main component logic (250+ lines)
├── Navbar.css       # Styling and responsive design (600+ lines)
└── index.js         # Export file
```

## Installation & Setup

### Basic Implementation

```jsx
import Navbar from './components/Navbar';

function App() {
  return (
    <div>
      <Navbar />
      {/* Rest of app */}
    </div>
  );
}
```

### With User Data

```jsx
import Navbar from './components/Navbar';

function App() {
  const [user, setUser] = useState(null);

  const handleLogout = () => {
    setUser(null);
    // Clear auth tokens, etc.
  };

  return (
    <Navbar 
      user={user}
      onLogout={handleLogout}
    />
  );
}
```

### Integration in App.js

```jsx
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import FarmingAdvisor from './pages/FarmingAdvisor';
import QualityDetector from './pages/QualityDetector';
import PricePredictor from './pages/PricePredictor';

function App() {
  const [user, setUser] = useState(null);

  return (
    <Router>
      <Navbar user={user} onLogout={() => setUser(null)} />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/advisor" element={<FarmingAdvisor />} />
        <Route path="/quality" element={<QualityDetector />} />
        <Route path="/price" element={<PricePredictor />} />
      </Routes>
    </Router>
  );
}
```

## Props

### user (Optional)
- Type: `Object` or `null`
- Default: `null`
- Description: User object with name and other profile data
- Example:
  ```javascript
  {
    name: "John Farmer",
    email: "john@farm.com",
    id: "123"
  }
  ```

### onLogout (Optional)
- Type: `Function`
- Default: `null`
- Description: Callback function when logout is clicked
- Example:
  ```javascript
  <Navbar 
    user={user}
    onLogout={() => {
      // Clear auth, redirect to login
      logout();
    }}
  />
  ```

## State Management

```javascript
const [isMenuOpen, setIsMenuOpen] = useState(false);           // Mobile menu toggle
const [isLanguageMenuOpen, setIsLanguageMenuOpen] = useState(false); // Language dropdown
const location = useLocation();                                // Current route
```

## Navigation Items

The component includes these navigation routes:

| Path | Icon | Label | Purpose |
|------|------|-------|---------|
| / | 🏠 | Home | Landing page |
| /advisor | 🌾 | Farm Advisor | AI chat advisor |
| /quality | 🥬 | Quality Detector | Crop quality analysis |
| /price | 💰 | Price Predictor | Price forecasting |
| /analysis | 📊 | Analysis | Dashboard analytics |
| /storage | 🏭 | Storage | Storage requests |
| /transport | 🚚 | Transport | Transport requests |

## Supported Languages

- English (en) 🇬🇧
- हिंदी (hi) 🇮🇳
- मराठी (mr) 🇮🇳
- ગુજરાતી (gu) 🇮🇳
- தமிழ் (ta) 🇮🇳
- తెలుగు (te) 🇮🇳
- ಕನ್ನಡ (kn) 🇮🇳
- മലയാളം (ml) 🇮🇳
- ਪੰਜਾਬੀ (pa) 🇮🇳
- বাংলা (bn) 🇮🇳

## CSS Classes

### Container Classes
- `.navbar`: Main navbar container
- `.navbar-container`: Max-width wrapper with flexbox
- `.navbar-logo`: Logo section with icon and text

### Navigation Classes
- `.nav-links`: Navigation links container
- `.links-container`: Links flex container
- `.nav-link`: Individual link
- `.nav-link.active`: Active link styling

### Control Classes
- `.nav-controls`: Language and user controls
- `.dropdown-button`: Language/user dropdown button
- `.dropdown-menu`: Dropdown menu container
- `.dropdown-item`: Individual menu item

### Mobile Classes
- `.hamburger`: Hamburger menu button
- `.hamburger.active`: Active hamburger state
- `.nav-divider`: Mobile menu divider
- `.control-label`: Labels visible on mobile

## Key Methods

### toggleMenu()
Opens/closes mobile menu:
```javascript
const toggleMenu = () => {
  setIsMenuOpen(!isMenuOpen);
};
```

### closeMenu()
Closes mobile menu (used for links):
```javascript
const closeMenu = () => {
  setIsMenuOpen(false);
};
```

### isActive(path, exact)
Determines if a link is currently active:
```javascript
const isActive = (path, exact = false) => {
  if (exact) {
    return location.pathname === path;
  }
  return location.pathname.startsWith(path);
};
```

### handleLanguageChange(lang)
Changes language globally:
```javascript
const handleLanguageChange = (lang) => {
  localStorage.setItem('selectedLanguage', lang);
  setIsLanguageMenuOpen(false);
  window.dispatchEvent(
    new CustomEvent('languageChange', { 
      detail: { language: lang } 
    })
  );
};
```

## Responsive Breakpoints

### Desktop (> 1024px)
- Horizontal layout with all links visible
- Language and user controls in navbar
- Hover effects on links
- Full-width navigation

### Tablet (768px - 1024px)
- Compact spacing
- Navigation still visible
- Adjusted font sizes
- Optimized padding

### Mobile (< 768px)
- Hamburger menu
- Collapsible navigation dropdown
- Mobile-optimized controls
- Vertical menu layout
- Adjusted touch targets

### Small Mobile (< 480px)
- Maximum compression
- Minimal padding
- Reduced font sizes
- Single-column controls
- Touch-friendly button sizes

## Styling

### Color Scheme
- **Primary Gradient**: #667eea → #764ba2 (Purple)
- **Text**: White on navbar
- **Hover Background**: rgba(255, 255, 255, 0.15)
- **Active Background**: rgba(255, 255, 255, 0.25)
- **Dropdown Background**: White
- **Dropdown Text**: #333 (Dark gray)

### Typography
- **Logo**: 1.3rem, font-weight: 700
- **Links**: 0.95rem, font-weight: 500
- **Controls**: 0.9rem, font-weight: 500

### Spacing
- **Navbar Height**: 70px (desktop), 60px (tablet), 55px (mobile)
- **Padding**: 2rem (desktop), 1.5rem (tablet), 0.75rem (mobile)
- **Gap**: 0.5rem - 1rem (various elements)

## Integration with Components

### FarmingAdvisor
- Route: `/advisor`
- Icon: 🌾
- Accessible from navbar navigation

### QualityDetector
- Route: `/quality`
- Icon: 🥬
- Accessible from navbar navigation

### PricePredictor
- Route: `/price`
- Icon: 💰
- Accessible from navbar navigation

## Language Change Communication

The navbar dispatches language change events that other components can listen to:

```javascript
// In other components
useEffect(() => {
  const handleLanguageChange = (e) => {
    const newLanguage = e.detail.language;
    setLanguage(newLanguage);
    // Fetch data in new language, etc.
  };

  window.addEventListener('languageChange', handleLanguageChange);
  return () => window.removeEventListener('languageChange', handleLanguageChange);
}, []);
```

## Browser Support

- Chrome/Edge: Latest versions
- Firefox: Latest versions
- Safari: Latest versions
- Mobile browsers: iOS Safari, Chrome Mobile

## Accessibility Features

- Semantic HTML (`<nav>`, `<button>`, `<a>`)
- ARIA labels on hamburger menu
- Keyboard navigation support
- Focus states visible
- Screen reader friendly
- High contrast ratios
- Touch targets 44px minimum

## Performance Optimization

- No external dependencies beyond React Router
- CSS uses GPU acceleration for animations
- Smooth transitions (300ms)
- Minimal re-renders with proper state management
- Mobile menu only renders when needed

## Customization

### Add New Navigation Link

Edit the `navItems` array:
```javascript
const navItems = [
  { path: '/', label: '🏠 Home', exact: true },
  { path: '/your-new-route', label: '🎯 Your Feature' },
  // ... existing items
];
```

### Change Colors

Update CSS variables:
```css
.navbar {
  background: linear-gradient(135deg, #your-color-1 0%, #your-color-2 100%);
}
```

### Modify Navbar Height

Update CSS:
```css
.navbar-container {
  height: 80px; /* Change from 70px */
}
```

### Add More Languages

Edit the `languages` object:
```javascript
const languages = {
  en: '🇬🇧 English',
  fr: '🇫🇷 Français',
  // Add more languages
};
```

## Troubleshooting

### Language Not Changing
- Check `localStorage` is accessible
- Verify event listeners in other components
- Clear browser cache and localStorage

### Active Link Not Highlighting
- Verify route path matches exactly
- Check `useLocation()` works in Router context
- Ensure exact prop is used correctly for home route

### Mobile Menu Not Closing
- Verify `onClick={closeMenu}` on links
- Check hamburger toggle state
- Review CSS for menu animation

### User Menu Not Showing
- Verify `user` prop is passed correctly
- Check object has `name` property
- Review CSS for dropdown visibility

## Testing Strategy

Example tests:
```javascript
describe('Navbar Component', () => {
  test('renders navigation links', () => {
    render(<Navbar />);
    expect(screen.getByText(/Home/i)).toBeInTheDocument();
  });

  test('opens mobile menu when hamburger clicked', () => {
    render(<Navbar />);
    const hamburger = screen.getByRole('button', { name: /Toggle menu/i });
    fireEvent.click(hamburger);
    expect(screen.getByText(/Farm Advisor/i)).toBeVisible();
  });

  test('changes language on selection', () => {
    render(<Navbar />);
    const select = screen.getByDisplayValue(/English/i);
    fireEvent.change(select, { target: { value: 'hi' } });
    expect(localStorage.getItem('selectedLanguage')).toBe('hi');
  });
});
```

## Related Components

- **FarmingAdvisor**: Accessible via navbar
- **QualityDetector**: Accessible via navbar
- **PricePredictor**: Accessible via navbar
- **Footer**: Should complement navbar
- **Dashboard**: May use navbar for navigation

## License

Part of AI Farmer project.

## Support

For issues or improvements:
1. Check troubleshooting section
2. Review console for errors
3. Verify React Router setup
4. Check component props
5. Contact project maintainers
