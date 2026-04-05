export const extractAddressDetails = (payload = {}) => {
  const address = payload?.address || {};
  return {
    city:
      address.city ||
      address.town ||
      address.village ||
      address.suburb ||
      address.county ||
      '',
    state: address.state || address.state_district || '',
    pincode: address.postcode || '',
  };
};

export const reverseGeocodeLocation = async (latitude, longitude) => {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=16&addressdetails=1`
  );

  if (!response.ok) {
    throw new Error('Unable to fetch address details');
  }

  const data = await response.json();
  const structured = extractAddressDetails(data);
  return {
    address: data?.display_name || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
    city: structured.city,
    state: structured.state,
    pincode: structured.pincode,
    raw: data,
  };
};

const formatCoordinateAddress = (latitude, longitude) =>
  `${Number(latitude).toFixed(5)}, ${Number(longitude).toFixed(5)}`;

const mapGeolocationError = (error) => {
  const code = error?.code;

  if (code === 1) {
    return 'Location permission denied. Allow location access in your browser and try again.';
  }
  if (code === 2) {
    return 'Location is currently unavailable. Please check device GPS/network and try again.';
  }
  if (code === 3) {
    return 'Location request timed out. Please try again.';
  }

  return error?.message || 'Unable to detect current location right now.';
};

export const detectCurrentAddress = async () => {
  if (!navigator.geolocation) {
    throw new Error('Geolocation is not supported in this browser');
  }

  let position;
  try {
    position = await new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 120000,
      });
    });
  } catch (error) {
    throw new Error(mapGeolocationError(error));
  }

  const latitude = position?.coords?.latitude;
  const longitude = position?.coords?.longitude;

  if (typeof latitude !== 'number' || typeof longitude !== 'number') {
    throw new Error('Unable to detect current coordinates');
  }

  let addressData;
  try {
    addressData = await reverseGeocodeLocation(latitude, longitude);
  } catch (_error) {
    addressData = {
      address: formatCoordinateAddress(latitude, longitude),
      city: '',
      state: '',
      pincode: '',
      raw: null,
    };
  }

  return {
    latitude,
    longitude,
    address: addressData.address,
    city: addressData.city,
    state: addressData.state,
    pincode: addressData.pincode,
    raw: addressData.raw,
  };
};
