import React, { useState, useRef, useEffect } from 'react';
import { getFarmingAdvisory, getSupportedLanguages } from '../../services/api';
import './FarmingAdvisor.css';

// Voice input/output helpers
const getSpeechRecognition = () => {
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

const LANGUAGE_TO_SPEECH_CODE = {
  hi: 'hi-IN',
  ta: 'ta-IN',
  en: 'en-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  te: 'te-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  pa: 'pa-IN',
  bn: 'bn-IN',
  ur: 'ur-IN',
  as: 'as-IN',
  or: 'or-IN',
  ne: 'ne-NP',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  pt: 'pt-PT',
  ar: 'ar-SA',
  ru: 'ru-RU',
  ja: 'ja-JP',
  ko: 'ko-KR',
  'zh-cn': 'zh-CN'
};

const speakText = (text, lang = 'en') => {
  if (!window.speechSynthesis) return;
  const utter = new window.SpeechSynthesisUtterance(text);
  utter.lang = LANGUAGE_TO_SPEECH_CODE[lang] || 'en-IN';
  window.speechSynthesis.speak(utter);
};

const LANGUAGE_LABELS = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
  gu: 'Gujarati',
  ta: 'Tamil',
  te: 'Telugu',
  kn: 'Kannada',
  ml: 'Malayalam',
  pa: 'Punjabi',
  bn: 'Bengali',
  ur: 'Urdu',
  as: 'Assamese',
  or: 'Odia',
  ne: 'Nepali',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  pt: 'Portuguese',
  ar: 'Arabic',
  ru: 'Russian',
  ja: 'Japanese',
  ko: 'Korean',
  'zh-cn': 'Chinese (Simplified)'
};

const BOT_GREETINGS = {
  en: 'Namaste! Main aapka farming advisor hoon. Fasal, mausam, keet, dawai, ya kisi bhi kheti sawal par pooch sakte ho.',
  hi: 'नमस्ते! मैं आपका कृषि सलाहकार हूँ। आप मुझसे फसल, जलवायु, कीट या किसी भी कृषि प्रश्न के बारे में पूछ सकते हैं।',
  mr: 'नमस्कार! मी तुमचा कृषी सल्लागार आहे. पिके, हवामान, कीड किंवा शेतीविषयक प्रश्न विचारा.',
  gu: 'નમસ્તે! હું તમારો કૃષિ સલાહકાર છું. પાક, હવામાન, જીવાત કે ખેતીના પ્રશ્નો પૂછો.',
  ta: 'வணக்கம்! நான் உங்கள் விவசாய ஆலோசகர். பயிர், காலநிலை, பூச்சி அல்லது வேளாண்மை கேள்விகளை கேளுங்கள்.',
  te: 'నమస్కారం! నేను మీ వ్యవసాయ సలహాదారు. పంటలు, వాతావరణం, పురుగులు లేదా వ్యవసాయ ప్రశ్నలు అడగండి.',
  kn: 'ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಕೃಷಿ ಸಲಹೆಗಾರ. ಬೆಳೆ, ಹವಾಮಾನ, ಕೀಟ ಅಥವಾ ಕೃಷಿ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ.',
  ml: 'നമസ്കാരം! ഞാൻ നിങ്ങളുടെ കാർഷിക ഉപദേഷ്ടാവാണ്. വിള, കാലാവസ്ഥ, കീടങ്ങൾ എന്നിവയെ കുറിച്ച് ചോദിക്കാം.',
  pa: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਤੁਹਾਡਾ ਖੇਤੀ ਸਲਾਹਕਾਰ ਹਾਂ। ਫਸਲ, ਮੌਸਮ, ਕੀੜਿਆਂ ਜਾਂ ਖੇਤੀ ਦੇ ਸਵਾਲ ਪੁੱਛੋ।',
  bn: 'নমস্কার! আমি আপনার কৃষি পরামর্শদাতা। ফসল, আবহাওয়া, পোকামাকড় বা কৃষি সম্পর্কিত প্রশ্ন করুন।'
};

const FarmingAdvisor = () => {
  const initialLanguage = (localStorage.getItem('selectedLanguage') || 'en').toLowerCase();

  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      text: `${BOT_GREETINGS[initialLanguage] || BOT_GREETINGS.en}`,
      timestamp: new Date(),
      language: initialLanguage
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState(initialLanguage);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  const [languages, setLanguages] = useState(LANGUAGE_LABELS);
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);

  const handleMicClick = () => {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) {
      alert('Aapke browser me voice input supported nahi hai.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recog = new SpeechRecognition();
    recog.lang = LANGUAGE_TO_SPEECH_CODE[language] || 'en-IN';
    recog.interimResults = false;
    recog.maxAlternatives = 1;
    recog.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setInputValue(transcript);
      setIsListening(false);
      inputRef.current?.focus();
    };
    recog.onerror = () => {
      setIsListening(false);
    };
    recog.onend = () => setIsListening(false);

    recognitionRef.current = recog;
    recog.start();
    setIsListening(true);
  };

  const pageText = {
    en: {
      title: 'Smart Kheti Salahkar',
      subtitle: 'Aapki fasal ke liye AI based seedhi salah'
    },
    hi: {
      title: 'फार्म सलाहकार',
      subtitle: 'आपकी फसलों के लिए AI आधारित मार्गदर्शन'
    }
  };
  const p = pageText[language] || pageText.en;

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load supported languages
  useEffect(() => {
    const loadLanguages = async () => {
      try {
        const response = await getSupportedLanguages();
        if (response.success) {
          // Keep labels user-friendly even if backend returns metadata.
          setLanguages(response.language_labels || LANGUAGE_LABELS);
        }
      } catch (error) {
        console.error('Error loading languages:', error);
      }
    };
    loadLanguages();
  }, []);

  // Sync with global navbar language changes.
  useEffect(() => {
    const handleLanguageChange = (e) => {
      const newLanguage = e?.detail?.language || 'en';
      setLanguage(newLanguage);
    };
    window.addEventListener('languageChange', handleLanguageChange);
    return () => window.removeEventListener('languageChange', handleLanguageChange);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    const userInput = inputValue.trim();
    if (!userInput) {
      return;
    }

    // Add user message to chat
    const userMessage = {
      id: messages.length + 1,
      type: 'user',
      text: userInput,
      timestamp: new Date(),
      language: language
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setLoading(true);

    try {
      const response = await getFarmingAdvisory(userInput, '', language, {});

      if (response.success) {
        const botMessage = {
          id: messages.length + 2,
          type: 'bot',
          text: response.advisory,
          timestamp: new Date(),
          language: language,
          intent: response.intent,
          intent_hindi: response.intent_hindi,
          confidence: response.confidence,
          source: response.source
        };
        setMessages((prev) => [...prev, botMessage]);
      } else {
        const errorMessage = {
          id: messages.length + 2,
          type: 'bot',
          text: `Sorry, I couldn't get an answer. Error: ${response.error}`,
          timestamp: new Date(),
          isError: true
        };
        setMessages((prev) => [...prev, errorMessage]);
      }
    } catch (error) {
      const errorMessage = {
        id: messages.length + 2,
        type: 'bot',
        text: `Connection error: ${error.message}. Please try again.`,
        timestamp: new Date(),
        isError: true
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const getLanguageLabel = (code) => {
    return languages[code] || LANGUAGE_LABELS[code] || code.toUpperCase();
  };

  const clearChat = () => {
    setMessages([
      {
        id: 1,
        type: 'bot',
        text: BOT_GREETINGS[language] || BOT_GREETINGS.en,
        timestamp: new Date(),
        language
      }
    ]);
    setInputValue('');
  };

  const suggestedQuestions = {
    en: [
      'Fasal mein rog se bachav ka best tareeka kya hai?',
      'Gehu ke liye pani dene ka sahi schedule kya ho?',
      'Meri mitti ke hisab se kaunsi khaad use karun?',
      'Katai ka sahi time kaise pehchanein?'
    ],
    hi: [
      'फसल रोगों से कैसे बचें?',
      'गेहूं के लिए सिंचाई कैसे करें?',
      'कौन सी खाद का उपयोग करूँ?',
      'फसल काटने का सही समय क्या है?'
    ],
    mr: [
      'पिक रोगांपासून कसे बचू?',
      'गहू साठी सिंचन सराव?',
      'कोणते खत वापरावे?',
      'कोसळीचा योग्य वेळ कधी?'
    ]
  };

  const getCurrentQuestions = () => {
    return suggestedQuestions[language] || suggestedQuestions['en'];
  };

  const handleSuggestedQuestion = (question) => {
    setInputValue(question);
    inputRef.current?.focus();
  };

  return (
    <div className="farming-advisor-container">
      {/* Header */}
      <div className="farming-advisor-header">
        <div className="header-content">
          <h1 className="header-title">🌾 {p.title}</h1>
          <p className="header-subtitle">{p.subtitle}</p>
        </div>

        <div className="header-controls">
          {/* Language Selector */}
          <div className="language-selector">
            <button
              className="language-button"
              onClick={() => setShowLanguageMenu(!showLanguageMenu)}
              title={`Current: ${getLanguageLabel(language)}`}
            >
              🌐 {getLanguageLabel(language)}
            </button>
            {showLanguageMenu && (
              <div className="language-menu">
                {Object.entries(languages).map(([code, name]) => (
                  <button
                    key={code}
                    className={`language-option ${language === code ? 'active' : ''}`}
                    onClick={() => {
                      setLanguage(code);
                      localStorage.setItem('selectedLanguage', code);
                      window.dispatchEvent(
                        new CustomEvent('languageChange', { detail: { language: code } })
                      );
                      setShowLanguageMenu(false);
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Clear Chat Button */}
          <button
            className="clear-button"
            onClick={clearChat}
            title="Purani chat hatao"
          >
            🗑️
          </button>
        </div>
      </div>

      {/* Messages Container */}
      <div className="messages-container">

        {messages.length === 1 && (
          <div className="empty-state">
            <div className="empty-state-content">
              <div className="empty-icon">🤖</div>
              <h2>Kheti se juda koi bhi sawal pucho!</h2>
              <p>Fasal, rog, keet, mandi bhav, irrigation aur season planning par turant salah pao</p>

              {/* Suggested Questions */}
              <div className="suggested-questions">
                <p className="suggestions-label">Aam sawaal jo kisan puchte hain:</p>
                <div className="suggestions-grid">
                  {getCurrentQuestions().map((question, index) => (
                    <button
                      key={index}
                      className="suggestion-button"
                      onClick={() => handleSuggestedQuestion(question)}
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Chat Messages */}
        {messages.map((message) => (
          <div key={message.id}>
            {/* Regular Message */}
            <div
              className={`message ${message.type} ${message.isError ? 'error' : ''}`}
            >
              <div className="message-content">
                <div className="message-avatar">
                  {message.type === 'bot' ? '🌾' : '👨‍🌾'}
                </div>
                <div className="message-text">
                  {/* Intent Metadata Header */}
                  {message.intent && !message.isSuggestions && (
                    <div className="intent-metadata">
                      <span className="intent-badge">{message.intent_hindi}</span>
                      {message.source === 'rule_based' && (
                        <span className="source-badge">⚡ तुरंत समाधान</span>
                      )}
                      {message.source === 'gemini_ai' && (
                        <span className="source-badge">🤖 AI सलाह</span>
                      )}
                      {message.confidence && message.source === 'rule_based' && (
                        <span className="confidence-text">{Math.round(message.confidence * 100)}% निश्चितता</span>
                      )}
                    </div>
                  )}
                  <p>
                    {message.text}
                    {message.type === 'bot' && !message.isError && (
                      <button
                        className="speak-btn"
                        title="Awaaz me suno"
                        type="button"
                        onClick={() => speakText(message.text, message.language || language)}
                      >
                        🔊
                      </button>
                    )}
                  </p>
                  <span className="message-time">
                    {message.timestamp.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Loading State */}
        {loading && (
          <div className="message bot">
            <div className="message-content">
              <div className="message-avatar">🌾</div>
              <div className="message-text loading">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
                <span className="loading-text">{language === 'hi' ? 'सलाहकार सोच रहा है...' : 'Advisor is thinking...'}</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="input-area">
        <form onSubmit={handleSendMessage} className="message-form">
          <div className="input-wrapper">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={`Ask in ${getLanguageLabel(language)}...`}
              title="Sawal type karo aur Enter dabao"
              className="message-input"
              disabled={loading}
              autoFocus
            />
            <button
              type="button"
              className={`mic-button${isListening ? ' listening' : ''}`}
              onClick={handleMicClick}
              title={isListening ? 'Bolna band karne ke liye dobara dabao' : 'Mic dabao aur bolna shuru karo'}
              disabled={loading}
            >
              <span className="mic-button-icon">{isListening ? '🎙️' : '🎤'}</span>
            </button>
            <button
              type="submit"
              className="send-button"
              disabled={loading || !inputValue.trim()}
              title="Message bhejo (Enter)"
            >
              {loading ? '⏳' : '✉️ Send'}
            </button>
          </div>
        </form>

        <div className="input-hints">
          <p className="hint-icon">💡</p>
          <p className="hint-text">
            Rog, irrigation, khaad, keet, mandi bhav, ya seasonal planning ke baare mein puch kar dekho.<br/>
            <b>Tip:</b> Mic dabao aur Hindi/Tamil me bol sakte ho. Bot ka jawab sunne ke liye 🔊 dabao.
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="advisor-footer">
        <p>
          Powered by Sarvam AI • Global language support ({Object.keys(languages).length}+ languages)
        </p>
      </div>
    </div>
  );
};

export default FarmingAdvisor;
