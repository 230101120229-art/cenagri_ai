import { useEffect, useState } from 'react';
import { detectCurrentAddress, extractAddressDetails } from '../../utils/locationAutofill';

/**
 * Reusable location text-input with:
 *  - GPS "📍 Detect" button
 *  - Nominatim type-ahead dropdown (≥3 chars, 350 ms debounce)
 *
 * Props
 *  value        string                   controlled value
 *  onChange     (val: string) => void    called with new string value
 *  onDetected   (result: {address, city, state, pincode}) => void   optional extra callback after GPS detect
 *  placeholder  string
 *  inputClass   string   extra classes for the <input>
 *  disabled     bool
 */
const LocationAutofillInput = ({
  value = '',
  onChange,
  onDetected,
  placeholder = 'Village / City / District',
  inputClass = '',
  disabled = false,
}) => {
  const [detecting, setDetecting] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);

  // Nominatim debounced suggestions
  useEffect(() => {
    const q = (value || '').trim();
    if (q.length < 3) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    let alive = true;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&q=${encodeURIComponent(q)}`
        );
        if (!res.ok || !alive) return;
        const data = await res.json();
        if (!alive) return;
        const sugs = Array.isArray(data)
          ? data
              .filter((item) => item.display_name)
              .map((item, i) => ({
                id: item.place_id || `${i}`,
                label: item.display_name,
                details: extractAddressDetails(item),
              }))
          : [];
        setSuggestions(sugs);
        setOpen(sugs.length > 0);
      } catch {
        if (alive) setOpen(false);
      }
    }, 350);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [value]);

  const handleDetect = async () => {
    setDetecting(true);
    setMessage('');
    setIsError(false);
    try {
      const loc = await detectCurrentAddress();
      onChange(loc.address);
      onDetected?.(loc);
      setMessage(
        loc.city || loc.state
          ? `✓ Detected: ${[loc.city, loc.state].filter(Boolean).join(', ')}`
          : '✓ Location detected and filled.'
      );
      setOpen(false);
    } catch (err) {
      setIsError(true);
      setMessage(err?.message || 'Location detection failed. Enter manually.');
    } finally {
      setDetecting(false);
    }
  };

  const handleSelect = (sug) => {
    onChange(sug.label);
    setMessage('');
    setOpen(false);
  };

  return (
    <div className="relative w-full">
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          className={`flex-1 min-w-0 ${inputClass}`}
          onChange={(e) => {
            onChange(e.target.value);
            setMessage('');
          }}
          onFocus={() => { if (suggestions.length > 0) setOpen(true); }}
          onBlur={() => setTimeout(() => setOpen(false), 160)}
        />
        <button
          type="button"
          onClick={handleDetect}
          disabled={disabled || detecting}
          title="Auto-detect your current GPS location"
          className="shrink-0 rounded-lg border border-teal-600 bg-teal-50 text-teal-700 hover:bg-teal-100 disabled:opacity-50 px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors"
        >
          {detecting ? 'Detecting…' : '📍 Detect'}
        </button>
      </div>

      {/* Suggestions dropdown */}
      {open && suggestions.length > 0 && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {suggestions.map((sug) => (
            <button
              key={sug.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleSelect(sug)}
              className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-teal-50 border-b border-slate-100 last:border-0"
            >
              {sug.label}
            </button>
          ))}
        </div>
      )}

      {/* Status message */}
      {message && (
        <p className={`mt-1 text-xs ${isError ? 'text-red-600' : 'text-teal-700'}`}>{message}</p>
      )}
    </div>
  );
};

export default LocationAutofillInput;
