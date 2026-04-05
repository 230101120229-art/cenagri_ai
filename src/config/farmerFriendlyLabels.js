// Backward-compatible bridge: project now follows user-language base labels.
import { getUserLanguageLabel, getUserLanguageLabels, USER_LANGUAGE_LABELS } from './userLanguageLabels';

export const FARMER_FRIENDLY_LABELS = getUserLanguageLabels('en');

export const getFarmerFriendlyLabels = (language = 'en') => getUserLanguageLabels(language);
export const getFarmerFriendlyLabel = (labelKey, language = 'en', fallback = '') =>
  getUserLanguageLabel(labelKey, language, fallback);
export const PROJECT_LANGUAGE_LABELS = USER_LANGUAGE_LABELS;

// Helper text for complex fields
export const HELPER_TEXT = {
  priceUnit: 'Mandi mein bhav Quintal mein milta hai. Yahan se aap kg ya ton mein bhi dekh sakte ho. (मंडी में भाव क्विंटल में मिलता है। यहाँ से आप किग्रा या टन में भी देख सकते हो।)',
  distance: 'Apke se kitne door ki mandi dekh sakta hoon? (आपके से कितने दूर की मंडी देख सकता हूँ?)',
  sortBy: 'Sabse zyada bhav vale pahle dikha sakta hoon ya najdik vale? (सबसे ज्यादा भाव वाले पहले दिखा सकता हूँ या नजदीक वाले?)',
  aiSearch: 'AI apke sava karega - sirf bataao kya chahiye aur baaki AI kar dega. (एआई आपके सवा करेगा - सिर्फ बताओ क्या चाहिए और बाकी एआई कर देगा।)',
  voiceSearch: 'Aawaz se bhi khoj sakta ho - sirf Mic par tap karo aur bolna shuru karo. (आवाज़ से भी खोज सकता हो - सिर्फ माइक पर टैप करो और बोलना शुरू करो।)',
};

export const ERROR_MESSAGES = {
  networkError: 'Internet connection mein samashya ho rahi hai. Phir se koshish karo. (इंटरनेट कनेक्शन में समस्या हो रही है। फिर से कोशिश करो।)',
  serverError: 'Server par samashya ho gai. Kripaya kuch der baad koshish karo. (सर्वर पर समस्या हो गई। कृपया कुछ देर बाद कोशिश करो।)',
  invalidInput: 'Yeh jeankari ghalat hai. Phir se likho. (यह जानकारी गलत है। फिर से लिखो।)',
  requiredField: 'Yeh zaroori hai. Kripaya bharan karo. (यह जरूरी है। कृपया भरें।)',
};

export const ONBOARDING_HINTS = {
  farmer: [
    '🌾 Pehle Live Prices dekho - aaj ke bhav jaano (पहले लाइव प्राइस देखो)',
    '💰 Phir Price Alert set karo - jab bhav girta/badhta hai toh notification aaye (फिर प्राइस अलर्ट सेट करो)',
    '☁️ Mausam check karo - barsat ya garmi ka pata chale (मौसम चेक करो)',
    '🤖 Farming Advisor se salah lo - kharpatvar ya bimari ke hal poocho (फार्मिंग एडवाइजर से सलाह लो)',
    '🚜 Equipment book karo - tractor ya harvester ki zarorat padne par (उपकरण बुक करो)',
    '💸 Payments dekho - kaunsa paise aaya or kaunsa bail baki hai (पेमेंट देखो)',
  ]
};
