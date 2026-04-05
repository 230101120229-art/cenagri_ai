# QualityDetector Component

A powerful React component for analyzing crop quality using Google Gemini AI Vision capabilities. Supports both image-based and text-based quality analysis with multi-language support.

## Features

- **Dual Analysis Modes**
  - Image Upload: Upload and analyze crop images with drag-and-drop support
  - Text Description: Analyze crops based on detailed text descriptions
  
- **Image Validation**
  - Supported formats: JPEG, PNG
  - Maximum file size: 20MB
  - Automatic preview generation
  - File info display (name, size)

- **Crop Type Selection**
  - 10 predefined crop types:
    - General/Other
    - Wheat
    - Rice
    - Corn
    - Cotton
    - Sugarcane
    - Soybean
    - Pulses
    - Vegetables
    - Fruits

- **Multilingual Support**
  - 10 languages: English, हिंदी, मराठी, ગુજરાતી, தமிழ், తెలుగు, ಕನ್ನಡ, മലയാളം, ਪੰਜਾਬੀ, বাংলা
  - Real-time language switching
  - Language-specific analysis responses

- **Responsive Design**
  - Mobile-first approach
  - Breakpoints: 480px, 768px, 1024px
  - Optimized for all screen sizes

- **Real-time Feedback**
  - Loading states with visual indicators
  - Error handling with user-friendly messages
  - Analysis results with comprehensive details
  - Timestamp tracking for each analysis

## Component Structure

```
QualityDetector/
├── QualityDetector.js      # Main component logic
├── QualityDetector.css     # Styling and responsive design
├── index.js                # Export file
└── README.md               # Documentation
```

## Usage

### Basic Setup

```jsx
import QualityDetector from './pages/QualityDetector';

function App() {
  return (
    <div>
      <QualityDetector />
    </div>
  );
}

export default App;
```

### With Custom Props (Optional)

```jsx
<QualityDetector 
  onAnalysisComplete={(results) => console.log(results)}
  defaultLanguage="hi"
  defaultCropType="wheat"
/>
```

## API Integration

### Endpoints Used

1. **analyzeQualityFromImage**
   ```javascript
   analyzeQualityFromImage(file, cropType, language)
   ```
   - Analyzes crop quality from uploaded image
   - Parameters:
     - `file`: File object from input
     - `cropType`: Selected crop type
     - `language`: ISO 639-1 language code

2. **analyzeQualityFromText**
   ```javascript
   analyzeQualityFromText(cropType, description, language)
   ```
   - Analyzes crop quality from text description
   - Parameters:
     - `cropType`: Selected crop type
     - `description`: Text description of crop
     - `language`: ISO 639-1 language code

## State Management

The component uses React hooks for state management:

```javascript
const [analysisMode, setAnalysisMode] = useState('image');  // 'image' or 'text'
const [file, setFile] = useState(null);                      // Selected file
const [preview, setPreview] = useState(null);                // Image preview URL
const [cropType, setCropType] = useState('general');         // Selected crop type
const [language, setLanguage] = useState('en');              // Selected language
const [textDescription, setTextDescription] = useState('');  // Text input
const [analysis, setAnalysis] = useState(null);              // Analysis results
const [loading, setLoading] = useState(false);               // Loading state
const [error, setError] = useState(null);                    // Error message
```

## Key Methods

### handleFileSelect(e)
Handles file selection from input or drag-drop:
- Validates file type (JPEG/PNG only)
- Validates file size (<20MB)
- Creates preview URL
- Sets file for analysis

### handleImageAnalysis()
Initiates image-based quality analysis:
- Validates file is selected
- Calls `analyzeQualityFromImage` API
- Stores results with timestamp
- Handles errors

### handleTextAnalysis()
Initiates text-based quality analysis:
- Validates text input (min 10 characters)
- Calls `analyzeQualityFromText` API
- Stores results with timestamp
- Handles errors

### handleReset()
Clears all inputs and results:
- Removes selected file and preview
- Clears text input
- Resets to image mode
- Clears error messages

## Styling

### CSS Classes

**Main Container**
- `.quality-detector`: Main wrapper
- `.detector-content`: Content container with grid layout

**Mode Selector**
- `.mode-selector`: Mode toggle buttons
- `.mode-button`: Individual mode button
- `.mode-button.active`: Active mode indicator

**Input Panel**
- `.input-panel`: Left panel for inputs
- `.input-section`: Individual input section

**Image Upload Area**
- `.image-upload`: Image upload container
- `.upload-zone`: Drag-drop zone
- `.upload-zone.drag-over`: Drag-over state
- `.file-info`: File information display
- `.preview-image`: Image preview

**Text Input Area**
- `.text-input-wrapper`: Text input container
- `.text-area`: Textarea element
- `.char-count`: Character counter

**Results Panel**
- `.results-panel`: Right panel for results
- `.result-item`: Individual result item
- `.analysis-metadata`: Analysis timestamp info

**Controls**
- `.button-group`: Button container
- `.btn-primary`: Primary button (analyze)
- `.btn-secondary`: Secondary button (reset)
- `.loading-spinner`: Loading animation

**Responsive Classes**
- Mobile: Stacks panels vertically (max-width: 768px)
- Tablet: Single column layout (max-width: 1024px)
- Desktop: Side-by-side grid layout

## Error Handling

The component handles various error scenarios:

```javascript
// File validation errors
- "Please select an image file (JPEG or PNG)"
- "File size must be less than 20MB"

// Input validation errors
- "Please select an image or enter a description"
- "Description must be at least 10 characters"

// API errors
- Network errors with retry option
- Timeout errors
- Invalid request errors

// User-friendly messages displayed in error state
```

## Accessibility

- Proper label associations for inputs
- ARIA labels for buttons
- Keyboard navigation support
- Screen reader compatible
- Error messages clearly visible
- Loading states announced

## Browser Support

- Chrome/Edge: Latest versions
- Firefox: Latest versions
- Safari: Latest versions
- Mobile browsers: iOS Safari, Chrome Mobile

## Performance Optimization

- Image lazy loading
- Efficient file preview generation
- Debounced text input handling
- Optimized re-renders with React.memo (optional)
- CSS animations use GPU acceleration

## Customization

### Change Default Crop Types

Edit the `cropTypes` array in `QualityDetector.js`:
```javascript
const cropTypes = [
  'general', 'wheat', 'rice', 'corn', 'cotton',
  'sugarcane', 'soybean', 'pulses', 'vegetables', 'fruits'
];
```

### Change Default Language

Edit the initial state:
```javascript
const [language, setLanguage] = useState('hi'); // Default to Hindi
```

### Modify Maximum File Size

Update the validation in `handleFileSelect`:
```javascript
const maxSize = 50 * 1024 * 1024; // 50MB instead of 20MB
```

### Change Color Scheme

Update CSS variables in `QualityDetector.css`:
```css
:root {
  --primary-color: #667eea;
  --secondary-color: #764ba2;
  --success-color: #48bb78;
  --error-color: #f56565;
}
```

## Troubleshooting

### Image Not Loading
- Check file format (must be JPEG or PNG)
- Verify file size is under 20MB
- Check browser console for error details

### API Errors
- Verify Gemini API key is set in backend `.env`
- Check network connectivity
- Review API quota usage
- Check CORS settings if cross-origin request

### Text Analysis Not Working
- Ensure description is at least 10 characters
- Check that crop type is selected
- Verify language selection
- Check backend API logs

### Languages Not Loading
- Verify `getSupportedLanguages()` API is working
- Check network request in browser DevTools
- Ensure backend `/api/supported-languages` endpoint exists

## API Response Format

### Image Analysis Response
```javascript
{
  "quality_score": 8.5,
  "grade": "Premium",
  "characteristics": {
    "color": "Golden",
    "texture": "Smooth",
    "freshness": "Very Fresh"
  },
  "defects": ["Minor dust marks"],
  "recommendations": ["Store in cool dry place"],
  "estimated_yield": "High",
  "market_grade": "A1"
}
```

### Text Analysis Response
```javascript
{
  "assessment": "Good quality wheat with healthy appearance",
  "estimated_grade": "A",
  "key_factors": ["Good moisture content", "No visible disease"],
  "recommendations": ["Harvest in 5-7 days"],
  "yield_estimation": "25-30 tons per hectare"
}
```

## Testing

Run the test suite:
```bash
npm test -- QualityDetector.test.js
```

Test coverage includes:
- Component rendering
- File upload and validation
- Text input validation
- Language switching
- API integration
- Error handling
- Responsive design

## Performance Metrics

- Component load time: < 500ms
- First interaction: < 200ms
- Analysis response time: 2-5 seconds (API dependent)
- Bundle size contribution: ~150KB (minified)

## Contributing

To contribute improvements:
1. Test thoroughly on multiple devices
2. Maintain CSS responsiveness
3. Update documentation
4. Test accessibility
5. Submit pull request with description

## Related Components

- **FarmingAdvisor**: Chat-based farming advice
- **PricePredictor**: Crop price prediction
- **AnalysisPage**: Multi-feature analysis dashboard

## License

As part of AI Farmer project. See main LICENSE file.

## Support

For issues or questions:
- Check troubleshooting section
- Review API logs
- Check browser console for errors
- Contact project maintainers
