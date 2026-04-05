import { useEffect, useMemo, useState } from 'react';
import { detectCurrentAddress, extractAddressDetails } from '../../utils/locationAutofill';

const MIN_QUERY_LENGTH = 3;

const AuthLocationField = ({
  label = 'Location',
  name = 'location',
  placeholder = 'Enter location',
  value,
  onChange,
  disabled = false,
  required = false,
}) => {
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const [locationMessageTone, setLocationMessageTone] = useState('info');
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [resolvedDetails, setResolvedDetails] = useState({ city: '', state: '', pincode: '' });

  const trimmedValue = useMemo(() => String(value || '').trim(), [value]);

  useEffect(() => {
    if (trimmedValue.length < MIN_QUERY_LENGTH) {
      setSuggestions([]);
      setSuggestionsOpen(false);
      setSuggestionsLoading(false);
      return undefined;
    }

    let isActive = true;
    const timer = setTimeout(async () => {
      try {
        setSuggestionsLoading(true);
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(trimmedValue)}`
        );

        if (!response.ok) {
          throw new Error('Unable to fetch address suggestions');
        }

        const data = await response.json();
        if (!isActive) return;

        const nextSuggestions = Array.isArray(data)
          ? data
              .map((item, index) => ({
                id: item.place_id || `${item.display_name}-${index}`,
                label: item.display_name,
                details: extractAddressDetails(item),
              }))
              .filter((item) => item.label)
          : [];

        setSuggestions(nextSuggestions);
        setSuggestionsOpen(nextSuggestions.length > 0);
      } catch (_err) {
        if (!isActive) return;
        setSuggestions([]);
        setSuggestionsOpen(false);
      } finally {
        if (isActive) {
          setSuggestionsLoading(false);
        }
      }
    }, 300);

    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, [trimmedValue]);

  const handleLocationAutofill = async () => {
    setLocationLoading(true);
    setLocationMessage('');
    setLocationMessageTone('info');
    try {
      const currentLocation = await detectCurrentAddress();
      onChange({ target: { name, value: currentLocation.address } });
      setResolvedDetails({
        city: currentLocation.city || '',
        state: currentLocation.state || '',
        pincode: currentLocation.pincode || '',
      });
      setLocationMessage(
        currentLocation.city || currentLocation.state || currentLocation.pincode
          ? 'Current location detected and filled successfully.'
          : 'Current coordinates detected and filled. Exact address details are not available right now.'
      );
      setLocationMessageTone('success');
      setSuggestionsOpen(false);
    } catch (err) {
      setLocationMessage(
        `${err?.message || 'Unable to detect location right now.'} You can continue by entering your location manually.`
      );
      setLocationMessageTone('error');
    } finally {
      setLocationLoading(false);
    }
  };

  const handleSelectSuggestion = (suggestion) => {
    onChange({ target: { name, value: suggestion.label } });
    setResolvedDetails({
      city: suggestion?.details?.city || '',
      state: suggestion?.details?.state || '',
      pincode: suggestion?.details?.pincode || '',
    });
    setSuggestionsOpen(false);
    setLocationMessage('Address selected from suggestions.');
    setLocationMessageTone('success');
  };

  return (
    <div className="auth-field auth-location-field">
      <div className="auth-field-label-row">
        <label>{label}</label>
        <button
          type="button"
          className="auth-inline-action"
          onClick={handleLocationAutofill}
          disabled={disabled || locationLoading}
        >
          {locationLoading ? 'Detecting...' : 'Use Current Location'}
        </button>
      </div>

      <div className="auth-location-input-wrap">
        <input
          type="text"
          name={name}
          required={required}
          disabled={disabled}
          placeholder={placeholder}
          value={value}
          autoComplete="street-address"
          onChange={onChange}
          onFocus={() => {
            if (suggestions.length > 0) {
              setSuggestionsOpen(true);
            }
          }}
          onBlur={() => {
            setTimeout(() => setSuggestionsOpen(false), 150);
          }}
        />

        {suggestionsOpen && (
          <div className="auth-location-suggestions">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.id}
                type="button"
                className="auth-location-suggestion"
                onClick={() => handleSelectSuggestion(suggestion)}
              >
                {suggestion.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {suggestionsLoading && <p className="auth-field-hint">Loading address suggestions...</p>}
      {!suggestionsLoading && trimmedValue.length >= MIN_QUERY_LENGTH && suggestions.length > 0 && !locationMessage && (
        <p className="auth-field-hint">Select the closest matching address from suggestions.</p>
      )}
      {locationMessage && (
        <p
          className="auth-field-hint"
          style={{
            color:
              locationMessageTone === 'error'
                ? '#b91c1c'
                : locationMessageTone === 'success'
                  ? '#0f766e'
                  : undefined,
          }}
        >
          {locationMessage}
        </p>
      )}
      {!locationMessage && (
        <p className="auth-field-hint">Location access is optional. You can always type your address manually.</p>
      )}

      {(resolvedDetails.city || resolvedDetails.state || resolvedDetails.pincode) && (
        <div className="auth-location-meta-grid">
          <div className="auth-location-meta-card">
            <span>City</span>
            <strong>{resolvedDetails.city || 'N/A'}</strong>
          </div>
          <div className="auth-location-meta-card">
            <span>State</span>
            <strong>{resolvedDetails.state || 'N/A'}</strong>
          </div>
          <div className="auth-location-meta-card">
            <span>Pincode</span>
            <strong>{resolvedDetails.pincode || 'N/A'}</strong>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuthLocationField;
