// User-language labels and helper text. Default voice is English for pan-India usability.

const HINGLISH_LABELS = {
  crop: '🌾 Fasal (फसल)',
  cropName: 'Fasal ka naam (फसल का नाम)',
  market: '🏪 Mandi (मंडी)',
  location: '📍 Sthaan (स्थान)',
  price: '💰 Bhav (भाव)',
  weather: '☁️ Mausam (मौसम)',
  alert: '🔔 Alert (अलर्ट)',
  searchCrop: 'Kis fasal ke bhav dekhne hain? (किस फसल के भाव देखने हैं?)',
  searchMarket: 'Kaunsi mandi mein khoj karte ho? (कौनसी मंडी में खोज करते हो?)',
  targetPrice: 'Kitne bhav par alert chahiye? (कितने भाव पर अलर्ट चाहिए?)',
  cropExample: 'e.g. Tamatar, Aloo, Gahun',
  marketExample: 'e.g. Pune, Delhi, Mumbai',
  priceExample: 'e.g. 5000, 10000',
  setAlert: '✅ Alert lagao',
  checkRates: '📊 Aaj ke bhav dekho',
  bookEquipment: '🚜 Yantra book karo',
  checkWeather: '☁️ Mausam ka haal jaano',
  noDataFound: 'Kuch data nahi mila. Dusri query try karo.',
  loading: 'Data load ho raha hai...',
};

const HINDI_LABELS = {
  crop: '🌾 फसल',
  cropName: 'फसल का नाम',
  market: '🏪 मंडी',
  location: '📍 स्थान',
  price: '💰 भाव',
  weather: '☁️ मौसम',
  alert: '🔔 अलर्ट',
  searchCrop: 'किस फसल का भाव देखना है?',
  searchMarket: 'किस मंडी में खोजना है?',
  targetPrice: 'कितने भाव पर अलर्ट चाहिए?',
  cropExample: 'जैसे: टमाटर, आलू, गेहूँ',
  marketExample: 'जैसे: पुणे, दिल्ली, मुंबई',
  priceExample: 'जैसे: 5000, 10000',
  setAlert: '✅ अलर्ट लगाएँ',
  checkRates: '📊 आज के भाव देखें',
  bookEquipment: '🚜 यंत्र बुक करें',
  checkWeather: '☁️ मौसम देखें',
  noDataFound: 'कोई डेटा नहीं मिला। दूसरी खोज करें।',
  loading: 'डेटा लोड हो रहा है...',
};

const ENGLISH_LABELS = {
  crop: '🌾 Crop',
  cropName: 'Crop Name',
  market: '🏪 Market',
  location: '📍 Location',
  price: '💰 Price',
  weather: '☁️ Weather',
  alert: '🔔 Alert',
  searchCrop: 'Which crop prices do you want to check?',
  searchMarket: 'Which market do you want to search?',
  targetPrice: 'What target price should trigger alert?',
  cropExample: 'e.g. Tomato, Potato, Wheat',
  marketExample: 'e.g. Pune, Delhi, Mumbai',
  priceExample: 'e.g. 5000, 10000',
  setAlert: '✅ Set Alert',
  checkRates: '📊 Check Live Rates',
  bookEquipment: '🚜 Book Equipment',
  checkWeather: '☁️ Check Weather',
  noDataFound: 'No data found. Try another query.',
  loading: 'Loading data...',
};

export const USER_LANGUAGE_LABELS = {
  hinglish: HINGLISH_LABELS,
  hi: HINDI_LABELS,
  en: ENGLISH_LABELS,
};

const normalizeLanguage = (language = 'en') => {
  const low = String(language || 'en').toLowerCase();
  if (low === 'hi') return 'hi';
  if (low === 'en') return 'en';
  return 'en';
};

export const getUserLanguageLabels = (language = 'en') => {
  const key = normalizeLanguage(language);
  return USER_LANGUAGE_LABELS[key] || USER_LANGUAGE_LABELS.en;
};

export const getUserLabel = (labelKey, language = 'en', fallback = '') => {
  const labels = getUserLanguageLabels(language);
  return labels[labelKey] || fallback || labelKey;
};
