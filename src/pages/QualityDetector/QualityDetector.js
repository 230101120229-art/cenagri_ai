import React, { useEffect, useRef, useState } from 'react';
import {
  analyzeQualityFromImage,
  analyzeQualityFromText,
  getQualitySupportedCrops,
} from '../../services/api';
import './QualityDetector.css';
import useAppLanguage from '../../hooks/useAppLanguage';

const DEFAULT_CROPS = [
  'general',
  'wheat',
  'rice',
  'corn',
  'cotton',
  'sugarcane',
  'soybean',
  'pulses',
  'vegetables',
  'fruits',
];

const LANGUAGES = {
  en: 'English',
  hi: 'हिंदी',
  mr: 'मराठी',
  gu: 'ગુજરાતી',
  ta: 'தமிழ்',
  te: 'తెలుగు',
  kn: 'ಕನ್ನಡ',
  ml: 'മലയാളം',
  pa: 'ਪੰਜਾਬੀ',
  bn: 'বাংলা',
};

const formatCropName = (crop) => crop.charAt(0).toUpperCase() + crop.slice(1);

const QualityDetector = () => {
  const appLanguage = useAppLanguage();
  const languageMode = appLanguage === 'hi' ? 'hi' : 'en';
  const t =
    {
      hinglish: {
        title: 'Fasal Quality Check',
        subtitle: 'Sarvam AI + smart rules se tatkal quality analysis',
        image: 'Photo Analysis',
        text: 'Likha Hua Analysis',
        upload: 'Fasal ki photo upload karo',
        describe: 'Fasal ki haalat likho',
        crop: 'Fasal Type',
        language: 'Jawab ki Bhasha',
        analyze: 'Quality Check Karo',
        reset: 'Reset',
        score: 'Quality Score',
        grade: 'Grade',
        issues: 'Detected Issues',
        recommendations: 'Recommendations',
        solvingAdvisor: 'Solving Advisor',
        nirdeshak: 'Nirdeshak (Step-by-step)',
        metrics: 'Image Metrics',
        source: 'Analysis Source',
        confidence: 'AI Confidence',
        detectedObject: 'Detected In Image',
        detectedObjectConfidence: 'Detection Confidence',
        disease: 'Detected Disease',
        diseaseConfidence: 'Disease Confidence',
        diseaseSource: 'Disease Detection Source',
        treatmentSuggestions: 'Treatment Suggestions',
        noAnalysisTitle: 'Abhi Analysis Nahi Hua',
        noAnalysis: 'Photo ya text do aur Quality Check Karo dabao.',
        export: 'Report Download Karo',
      },
      en: {
        title: 'Fasal Quality Check',
        subtitle: 'AI se fasal ki quality ka seedha analysis',
        image: 'Photo Analysis',
        text: 'Likha Hua Analysis',
        upload: 'Fasal Ki Photo Upload Karo',
        describe: 'Fasal Ki Haalat Likho',
        crop: 'Fasal Type',
        language: 'Jawab Ki Bhasha',
        analyze: 'Quality Check Karo',
        reset: 'Reset',
        score: 'Quality Score',
        grade: 'Grade',
        issues: 'Detected Issues',
        recommendations: 'Recommendations',
        solvingAdvisor: 'Solving Advisor',
        nirdeshak: 'Nirdeshak (Step-by-step)',
        metrics: 'Image Metrics',
        source: 'Analysis Source',
        confidence: 'AI Confidence',
        detectedObject: 'Detected In Image',
        detectedObjectConfidence: 'Detection Confidence',
        disease: 'Detected Disease',
        diseaseConfidence: 'Disease Confidence',
        diseaseSource: 'Disease Detection Source',
        treatmentSuggestions: 'Treatment Suggestions',
        noAnalysisTitle: 'Abhi Analysis Nahi Hua',
        noAnalysis: 'Photo ya text do aur Quality Check Karo dabao.',
        export: 'Report Download Karo',
      },
      hi: {
        title: 'गुणवत्ता जांच',
        subtitle: 'सर्वर आधारित AI फसल गुणवत्ता विश्लेषण',
        image: 'इमेज विश्लेषण',
        text: 'टेक्स्ट विश्लेषण',
        upload: 'फसल की फोटो अपलोड करें',
        describe: 'फसल की स्थिति लिखें',
        crop: 'फसल प्रकार',
        language: 'उत्तर भाषा',
        analyze: 'गुणवत्ता जांचें',
        reset: 'रीसेट',
        score: 'गुणवत्ता स्कोर',
        grade: 'ग्रेड',
        issues: 'पाई गई समस्याएं',
        recommendations: 'सिफारिशें',
        solvingAdvisor: 'समाधान सलाह',
        nirdeshak: 'निर्देशक (स्टेप बाय स्टेप)',
        metrics: 'इमेज मेट्रिक्स',
        source: 'विश्लेषण स्रोत',
        confidence: 'AI विश्वास स्तर',
        detectedObject: 'इमेज में पहचाना गया',
        detectedObjectConfidence: 'पहचान विश्वास प्रतिशत',
        disease: 'पहचानी गई बीमारी',
        diseaseConfidence: 'बीमारी विश्वास स्तर',
        diseaseSource: 'बीमारी पहचान स्रोत',
        treatmentSuggestions: 'उपचार सुझाव',
        noAnalysisTitle: 'अभी विश्लेषण नहीं',
        noAnalysis: 'अभी कोई विश्लेषण नहीं। इमेज या टेक्स्ट देकर गुणवत्ता जांचें।',
        export: 'रिपोर्ट डाउनलोड करें',
      },
    }[languageMode] || {
      title: 'Quality Detector',
      subtitle: 'Dataset and AI-assisted crop quality analysis',
      image: 'Image Analysis',
      text: 'Text Analysis',
      upload: 'Upload Crop Image',
      describe: 'Describe Crop Condition',
      crop: 'Crop Type',
      language: 'Response Language',
      analyze: 'Analyze Quality',
      reset: 'Reset',
      score: 'Quality Score',
      grade: 'Grade',
      issues: 'Detected Issues',
      recommendations: 'Recommendations',
      solvingAdvisor: 'Solving Advisor',
      nirdeshak: 'Nirdeshak (Step-by-step)',
      metrics: 'Image Metrics',
      source: 'Analysis Source',
      confidence: 'AI Confidence',
      detectedObject: 'Detected In Image',
      detectedObjectConfidence: 'Detection Confidence',
      disease: 'Detected Disease',
      diseaseConfidence: 'Disease Confidence',
      diseaseSource: 'Disease Detection Source',
      treatmentSuggestions: 'Treatment Suggestions',
      noAnalysisTitle: 'No Analysis Yet',
      noAnalysis: 'No analysis yet. Upload image or add text and click Analyze Quality.',
      export: 'Export Report',
    };

  const sourceLabelMap = {
    sarvam_ai: 'Sarvam AI',
    gemini_ai: 'Gemini AI',
    heuristic_fallback: 'Smart Rule Engine',
  };

  const diseaseSourceLabelMap = {
    cnn_model: 'CNN Disease Model',
    ai_or_heuristic: 'AI / Heuristic',
  };

  const [analysisMode, setAnalysisMode] = useState('image');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [cropType, setCropType] = useState('general');
  const [language, setLanguage] = useState(localStorage.getItem('selectedLanguage') || 'en');
  const [textDescription, setTextDescription] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [supportedCrops, setSupportedCrops] = useState(DEFAULT_CROPS);

  const fileInputRef = useRef(null);

  useEffect(() => {
    const handleLanguageChange = (e) => {
      const lang = e?.detail?.language || 'en';
      setLanguage(lang);
    };

    window.addEventListener('languageChange', handleLanguageChange);
    return () => window.removeEventListener('languageChange', handleLanguageChange);
  }, []);

  useEffect(() => {
    const loadSupportedCrops = async () => {
      try {
        const response = await getQualitySupportedCrops();
        if (response?.success && Array.isArray(response.supported_crops) && response.supported_crops.length) {
          setSupportedCrops(response.supported_crops);
          setCropType((prev) =>
            response.supported_crops.includes(prev) ? prev : response.supported_crops[0]
          );
        }
      } catch {
        setSupportedCrops(DEFAULT_CROPS);
      }
    };

    loadSupportedCrops();
  }, []);

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    const maxSize = 20 * 1024 * 1024;

    if (!validTypes.includes(selectedFile.type)) {
      setError('JPEG ya PNG image upload karo');
      return;
    }

    if (selectedFile.size > maxSize) {
      setError('File size 20MB se kam honi chahiye');
      return;
    }

    setFile(selectedFile);
    setError(null);

    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result);
    reader.readAsDataURL(selectedFile);
  };

  const handleImageAnalysis = async () => {
    if (!file) {
      setError('Pehle image select karo');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await analyzeQualityFromImage(file, cropType, language);
      if (!result?.success) {
        setError(result?.error || 'Analysis failed');
        return;
      }
      setAnalysis({ ...result, timestamp: new Date().toISOString() });
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || 'Image analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const handleTextAnalysis = async () => {
    if (!textDescription.trim()) {
      setError('Fasal ki haalat thoda detail mein likho');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await analyzeQualityFromText(cropType, textDescription, language);
      if (!result?.success) {
        setError(result?.error || 'Analysis failed');
        return;
      }
      setAnalysis({ ...result, timestamp: new Date().toISOString() });
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || 'Text analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setPreview(null);
    setTextDescription('');
    setAnalysis(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const exportReport = async () => {
    if (!analysis) return;

    const normalizeList = (value) => {
      if (Array.isArray(value)) return value.filter(Boolean).map((item) => String(item).trim()).filter(Boolean);
      if (value === null || value === undefined) return [];
      const text = String(value).trim();
      return text ? [text] : [];
    };

    const issues = normalizeList(analysis.detected_issues);
    const recommendations = normalizeList(analysis.recommendations);
    const treatmentSuggestions = normalizeList(analysis.treatment_suggestions);
    const generatedAt = analysis.timestamp ? new Date(analysis.timestamp) : new Date();
    const safeCrop = String(analysis.crop_type || cropType || 'general').replace(/[^a-zA-Z0-9-_]/g, '_');
    const safeMode = String(analysis.mode || analysisMode || 'analysis').replace(/[^a-zA-Z0-9-_]/g, '_');

    const lines = [
      'AI Farmer - Crop Quality Report',
      `Mode: ${analysis.mode || analysisMode || 'N/A'}`,
      `Crop: ${analysis.crop_type || cropType || 'N/A'}`,
      `Detected In Image: ${analysis.detected_crop_label || 'N/A'}`,
      `Detection Confidence: ${analysis.detected_crop_confidence ?? 'N/A'}%`,
      `Language: ${analysis.language || language}`,
      `Quality Score: ${analysis.quality_score ?? 'N/A'}`,
      `Quality Grade: ${analysis.quality_grade ?? 'N/A'}`,
      `Analysis Source: ${analysis.analysis_source || 'N/A'}`,
      '',
      'Summary:',
      analysis.quality_analysis || 'N/A',
      '',
      'Detected Issues:',
      ...(issues.length ? issues.map((item, index) => `${index + 1}. ${item}`) : ['1. No major issues detected']),
      '',
      'Recommendations:',
      ...(recommendations.length
        ? recommendations.map((item, index) => `${index + 1}. ${item}`)
        : ['1. No recommendations available']),
      '',
      'Treatment Suggestions:',
      ...(treatmentSuggestions.length
        ? treatmentSuggestions.map((item, index) => `${index + 1}. ${item}`)
        : ['1. No treatment suggestions']),
      '',
      `Generated At: ${generatedAt.toLocaleString()}`,
    ];

    const isHindi = (analysis.language || language) === 'hi';
    const question1 = isHindi
      ? `मेरी ${analysis.crop_type || cropType || 'फसल'} की वर्तमान गुणवत्ता कैसी है?`
      : `What is the current quality status of my ${analysis.crop_type || cropType || 'crop'}?`;
    const question2 = isHindi ? 'मुख्य समस्याएं क्या हैं?' : 'What are the key issues detected?';
    const question3 = isHindi ? 'मुझे आगे क्या करना चाहिए?' : 'What actions should I take next?';

    const answer1 = isHindi
      ? `गुणवत्ता स्कोर ${analysis.quality_score ?? 'N/A'}/100 है, ग्रेड ${analysis.quality_grade ?? 'N/A'} है। ${analysis.quality_analysis || ''}`
      : `Quality score is ${analysis.quality_score ?? 'N/A'}/100 with grade ${analysis.quality_grade ?? 'N/A'}. ${analysis.quality_analysis || ''}`;

    const escapeHtml = (text) =>
      String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const issueHtml = (issues.length
      ? issues
      : [isHindi ? 'कोई बड़ी समस्या नहीं मिली।' : 'No major issue detected.']
    )
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join('');

    const recommendationHtml = (recommendations.length
      ? recommendations
      : [isHindi ? 'कोई अतिरिक्त सुझाव उपलब्ध नहीं।' : 'No additional recommendation available.']
    )
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join('');

    const treatmentHtml = (treatmentSuggestions.length
      ? treatmentSuggestions
      : [isHindi ? 'कोई उपचार सुझाव उपलब्ध नहीं।' : 'No treatment suggestion available.']
    )
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join('');

    const reportNode = document.createElement('div');
    reportNode.style.padding = '18px';
    reportNode.style.fontFamily = 'Arial, sans-serif';
    reportNode.style.color = '#0f172a';
    reportNode.style.background = '#ffffff';
    reportNode.style.width = '780px';

    reportNode.innerHTML = `
      <h2 style="margin:0 0 8px 0;color:#0f766e;">AI Farmer - Crop Quality Report</h2>
      <p style="margin:0 0 14px 0;font-size:12px;color:#475569;">${escapeHtml(generatedAt.toLocaleString())}</p>
      <div style="margin-bottom:14px;padding:10px;border:1px solid #dbeafe;border-radius:8px;background:#f8fafc;">
        <strong>${isHindi ? 'फसल' : 'Crop'}:</strong> ${escapeHtml(analysis.crop_type || cropType || 'N/A')}<br/>
        <strong>${isHindi ? 'मोड' : 'Mode'}:</strong> ${escapeHtml(analysis.mode || analysisMode || 'N/A')}<br/>
        <strong>${isHindi ? 'भाषा' : 'Language'}:</strong> ${escapeHtml(analysis.language || language || 'en')}<br/>
        <strong>${isHindi ? 'स्रोत' : 'Source'}:</strong> ${escapeHtml(analysis.analysis_source || 'N/A')}
      </div>

      <h3 style="margin:10px 0 6px 0;">${isHindi ? 'प्रश्न 1' : 'Question 1'}</h3>
      <p style="margin:0 0 4px 0;"><strong>${escapeHtml(question1)}</strong></p>
      <p style="margin:0 0 12px 0;line-height:1.5;">${escapeHtml(answer1)}</p>

      <h3 style="margin:10px 0 6px 0;">${isHindi ? 'प्रश्न 2' : 'Question 2'}</h3>
      <p style="margin:0 0 4px 0;"><strong>${escapeHtml(question2)}</strong></p>
      <ul style="margin:0 0 12px 18px;line-height:1.5;">${issueHtml}</ul>

      <h3 style="margin:10px 0 6px 0;">${isHindi ? 'प्रश्न 3' : 'Question 3'}</h3>
      <p style="margin:0 0 4px 0;"><strong>${escapeHtml(question3)}</strong></p>
      <ul style="margin:0 0 12px 18px;line-height:1.5;">${recommendationHtml}</ul>

      <h4 style="margin:8px 0 6px 0;">${isHindi ? 'उपचार सुझाव' : 'Treatment Suggestions'}</h4>
      <ul style="margin:0 0 12px 18px;line-height:1.5;">${treatmentHtml}</ul>
    `;

    document.body.appendChild(reportNode);

    try {
      const { default: html2pdf } = await import('html2pdf.js/dist/html2pdf.bundle.min.js');
      await html2pdf()
        .set({
          margin: [10, 10, 10, 10],
          filename: `quality-report-${safeCrop}-${safeMode}-${Date.now()}.pdf`,
          image: { type: 'jpeg', quality: 0.96 },
          html2canvas: { scale: 2, useCORS: true, allowTaint: false },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['css', 'legacy'] },
        })
        .from(reportNode)
        .save();
    } catch (pdfError) {
      const reportText = `\uFEFF${lines.join('\n')}`;
      const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `quality-report-${safeCrop}-${safeMode}-${Date.now()}.txt`;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1000);
      setError(isHindi ? 'PDF डाउनलोड में समस्या आई, TXT रिपोर्ट डाउनलोड की गई।' : 'PDF generation failed, downloaded TXT report instead.');
    } finally {
      document.body.removeChild(reportNode);
    }
  };

  return (
    <div className="quality-detector-container">
      <div className="qd-header">
        <h1 className="qd-title">🥬 {t.title}</h1>
        <p className="qd-subtitle">{t.subtitle}</p>
      </div>

      <div className="qd-content">
        <div className="qd-input-panel">
          <div className="mode-selector">
            <button
              className={`mode-button ${analysisMode === 'image' ? 'active' : ''}`}
              onClick={() => {
                setAnalysisMode('image');
                handleReset();
              }}
            >
              📸 {t.image}
            </button>
            <button
              className={`mode-button ${analysisMode === 'text' ? 'active' : ''}`}
              onClick={() => {
                setAnalysisMode('text');
                handleReset();
              }}
            >
              ✍️ {t.text}
            </button>
          </div>

          {analysisMode === 'image' && (
            <div className="input-section">
              <label className="section-label">📷 {t.upload}</label>
              <div
                className={`drop-zone ${preview ? 'has-file' : ''}`}
                onClick={() => fileInputRef.current?.click()}
              >
                {preview ? (
                  <img src={preview} alt="preview" className="preview-image" />
                ) : (
                  <div className="drop-zone-content">
                    <div className="drop-icon">📁</div>
                    <p className="drop-text">Photo upload karne ke liye click karo</p>
                    <p className="drop-hint">JPEG/PNG, max 20MB</p>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/jpg"
                  onChange={handleFileSelect}
                  className="file-input"
                />
              </div>
            </div>
          )}

          {analysisMode === 'text' && (
            <div className="input-section">
              <label className="section-label">✍️ {t.describe}</label>
              <textarea
                value={textDescription}
                onChange={(e) => setTextDescription(e.target.value)}
                placeholder="Rang, daag, keet nuksaan, nami, fungus, ya jo bhi dikkat dikhe wo likho..."
                className="description-textarea"
                rows="6"
                maxLength={1200}
              />
              <p className="char-count">{textDescription.length} / 1200</p>
            </div>
          )}

          <div className="input-section">
            <label className="section-label">🌾 {t.crop}</label>
            <select
              value={cropType}
              onChange={(e) => setCropType(e.target.value)}
              className="crop-select"
            >
              {supportedCrops.map((crop) => (
                <option key={crop} value={crop}>
                  {formatCropName(crop)}
                </option>
              ))}
            </select>
          </div>

          <div className="input-section">
            <label className="section-label">🌐 {t.language}</label>
            <select
              value={language}
              onChange={(e) => {
                const newLang = e.target.value;
                setLanguage(newLang);
                localStorage.setItem('selectedLanguage', newLang);
                window.dispatchEvent(
                  new CustomEvent('languageChange', { detail: { language: newLang } })
                );
              }}
              className="language-select"
            >
              {Object.entries(LANGUAGES).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="action-buttons">
            <button
              className="analyze-button"
              onClick={analysisMode === 'image' ? handleImageAnalysis : handleTextAnalysis}
              disabled={loading || (analysisMode === 'image' ? !file : !textDescription.trim())}
            >
              {loading ? '⏳ Analyzing...' : `🔍 ${t.analyze}`}
            </button>
            <button className="reset-button" onClick={handleReset} disabled={loading}>
              🔄 {t.reset}
            </button>
          </div>
        </div>

        <div className="qd-results-panel">
          {!analysis && !loading && (
            <div className="results-placeholder">
              <div className="placeholder-icon">📊</div>
              <h3>{t.noAnalysisTitle}</h3>
              <p>{t.noAnalysis}</p>
            </div>
          )}

          {loading && (
            <div className="loading-state">
              <div className="loading-spinner"></div>
              <p className="loading-text">Analyzing crop quality...</p>
              <p className="loading-hint">Please wait a few seconds</p>
            </div>
          )}

          {analysis && (
            <div className="analysis-result">
              <div className="result-header">
                <h3 className="result-title">📋 Quality Analysis</h3>
                <span className="result-crop">{formatCropName(analysis.crop_type || cropType)}</span>
              </div>

              {analysisMode === 'image' && preview && (
                <img src={preview} alt="analyzed" className="result-image" />
              )}

              <div className="score-grid">
                <div className="score-card">
                  <span className="score-label">{t.score}</span>
                  <span className="score-value">{analysis.quality_score ?? 'N/A'}</span>
                </div>
                <div className="score-card">
                  <span className="score-label">{t.grade}</span>
                  <span className="score-value">{analysis.quality_grade ?? 'N/A'}</span>
                </div>
              </div>

              <div className="result-content">
                <div className="analysis-text">
                  <p className="analysis-line">{analysis.quality_analysis}</p>
                </div>
              </div>

              <div className="result-meta">
                {analysis.mode === 'image' && (
                  <div className="meta-chip">
                    <span className="meta-label">{t.detectedObject}</span>
                    <span className="meta-value">
                      {(analysis.detected_crop_label || 'Unknown') +
                        (analysis.detected_crop_confidence != null
                          ? ` (${analysis.detected_crop_confidence}%)`
                          : '')}
                    </span>
                  </div>
                )}
                <div className="meta-chip">
                  <span className="meta-label">{t.source}</span>
                  <span className="meta-value">{sourceLabelMap[analysis.analysis_source] || 'AI Hybrid'}</span>
                </div>
                <div className="meta-chip">
                  <span className="meta-label">{t.confidence}</span>
                  <span className="meta-value">{String(analysis.confidence || 'medium').toUpperCase()}</span>
                </div>
                {analysis.mode === 'image' && analysis.detected_disease && (
                  <>
                    <div className="meta-chip">
                      <span className="meta-label">{t.disease}</span>
                      <span className="meta-value">{analysis.detected_disease}</span>
                    </div>
                    <div className="meta-chip">
                      <span className="meta-label">{t.diseaseConfidence}</span>
                      <span className="meta-value">
                        {analysis.disease_confidence != null ? `${analysis.disease_confidence}%` : 'N/A'}
                      </span>
                    </div>
                    <div className="meta-chip">
                      <span className="meta-label">{t.diseaseSource}</span>
                      <span className="meta-value">
                        {diseaseSourceLabelMap[analysis.disease_detection_source] || 'AI / Heuristic'}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {analysis.metrics && (
                <div className="metrics-panel">
                  <h4>{t.metrics}</h4>
                  <div className="metrics-grid">
                    {Object.entries(analysis.metrics).map(([key, value]) => (
                      <div className="metric-item" key={key}>
                        <span className="metric-name">{key.replace('_', ' ')}</span>
                        <span className="metric-value">{value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(analysis.detected_issues) && analysis.detected_issues.length > 0 && (
                <div className="list-panel">
                  <h4>{t.issues}</h4>
                  <ul>
                    {analysis.detected_issues.map((issue, index) => (
                      <li key={`${issue}-${index}`}>{issue}</li>
                    ))}
                  </ul>
                </div>
              )}

              {Array.isArray(analysis.recommendations) && analysis.recommendations.length > 0 && (
                <div className="list-panel">
                  <h4>{t.recommendations}</h4>
                  <ul>
                    {analysis.recommendations.map((rec, index) => (
                      <li key={`${rec}-${index}`}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}

              {analysis.solving_advisor && (
                <div className="list-panel">
                  <h4>{t.solvingAdvisor}</h4>
                  <ul>
                    <li>{analysis.solving_advisor}</li>
                  </ul>
                </div>
              )}

              {Array.isArray(analysis.nirdeshak) && analysis.nirdeshak.length > 0 && (
                <div className="list-panel">
                  <h4>{t.nirdeshak}</h4>
                  <ul>
                    {analysis.nirdeshak.map((step, index) => (
                      <li key={`${step}-${index}`}>{step}</li>
                    ))}
                  </ul>
                </div>
              )}

              {Array.isArray(analysis.treatment_suggestions) && analysis.treatment_suggestions.length > 0 && (
                <div className="list-panel">
                  <h4>{t.treatmentSuggestions}</h4>
                  <ul>
                    {analysis.treatment_suggestions.map((rec, index) => (
                      <li key={`${rec}-${index}`}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="result-footer">
                <p className="result-time">
                  ⏰ {new Date(analysis.timestamp).toLocaleString()}
                </p>
                <p className="result-language">🌐 Response in {LANGUAGES[analysis.language] || 'English'}</p>
              </div>

              <button className="export-button" onClick={exportReport}>
                ⬇️ {t.export}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="qd-footer">
        <p>
          AI + data hybrid quality pipeline for crop images and descriptions •
          <span className="feature-highlight"> Modern production-ready workflow</span>
        </p>
      </div>
    </div>
  );
};

export default QualityDetector;
