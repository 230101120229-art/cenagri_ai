import React, { useEffect, useMemo, useState } from 'react';
import './PricePredictor.css';
import * as api from '../../services/api';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import useAppLanguage from '../../hooks/useAppLanguage';

const toNumber = (value, fallback = 0) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
};

const round2 = (num) => Math.round(num * 100) / 100;

const calculateLinearRegression = (values) => {
  const n = values.length;
  if (n < 2) {
    return { slope: 0, intercept: values[0] || 0, stdDev: 0 };
  }

  const xMean = (n - 1) / 2;
  const yMean = values.reduce((sum, v) => sum + v, 0) / n;

  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < n; i += 1) {
    numerator += (i - xMean) * (values[i] - yMean);
    denominator += (i - xMean) * (i - xMean);
  }

  const slope = denominator ? numerator / denominator : 0;
  const intercept = yMean - slope * xMean;

  const mse =
    values.reduce((sum, actual, i) => {
      const estimated = intercept + slope * i;
      return sum + (actual - estimated) ** 2;
    }, 0) / n;

  return {
    slope,
    intercept,
    stdDev: Math.sqrt(Math.max(mse, 0)),
  };
};

const PricePredictor = () => {
  const appLanguage = useAppLanguage();

  const t =
    {
      en: {
        title: 'Agle Din Ka Bhav Predictor',
        subtitle: 'Purane mandi data se agle dino ka trend andaza',
        settings: 'Prediction Controls',
        forecastDays: 'Forecast Din',
        runPrediction: 'Bhav Forecast Banao',
        reset: 'Reset',
        chartTitle: 'Purana vs Aane Wala Bhav Trend',
        latest: 'Latest Bhav',
        avg: 'Average Price',
        min: 'Minimum',
        max: 'Maximum',
        trend: 'Purana Trend',
        points: 'Dataset Points',
        empty: 'Filter chuno aur Bhav Forecast Banao par click karo.',
        noData: 'No dataset records found for selected filters.',
      },
      hi: {
        title: 'डेटासेट आधारित भाव पूर्वानुमान',
        subtitle: 'ऐतिहासिक मंडी डेटा के आधार पर दैनिक ट्रेंड पूर्वानुमान',
        settings: 'पूर्वानुमान नियंत्रण',
        forecastDays: 'पूर्वानुमान दिन',
        runPrediction: 'डेटासेट पूर्वानुमान बनाएं',
        reset: 'रीसेट',
        chartTitle: 'ऐतिहासिक बनाम पूर्वानुमान ट्रेंड',
        latest: 'नवीनतम भाव',
        avg: 'औसत भाव',
        min: 'न्यूनतम',
        max: 'अधिकतम',
        trend: 'ऐतिहासिक ट्रेंड',
        points: 'डेटासेट पॉइंट्स',
        empty: 'फिल्टर चुनें और ग्राफ के लिए डेटासेट पूर्वानुमान बनाएं पर क्लिक करें।',
        noData: 'चुने गए फिल्टर के लिए कोई डेटासेट रिकॉर्ड नहीं मिला।',
      },
    }[appLanguage] || {
      title: 'Dataset-Based Price Predictor',
      subtitle: 'Uses historical mandi dataset to generate trend-based daily forecast',
      settings: 'Prediction Controls',
      forecastDays: 'Forecast Days',
      runPrediction: 'Generate Dataset Forecast',
      reset: 'Reset',
      chartTitle: 'Historical vs Forecast Trend',
      latest: 'Latest Price',
      avg: 'Average Price',
      min: 'Minimum',
      max: 'Maximum',
      trend: 'Historical Trend',
      points: 'Dataset Points',
      empty: 'Choose filters and click Generate Dataset Forecast to view graph.',
      noData: 'No dataset records found for selected filters.',
    };

  const [cropType, setCropType] = useState('Wheat');
  const [state, setState] = useState('Maharashtra');
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [market, setMarket] = useState('Pune');
  const [forecastDays, setForecastDays] = useState(30);
  const [language, setLanguage] = useState(localStorage.getItem('selectedLanguage') || 'en');

  const [supportedCrops, setSupportedCrops] = useState(['Wheat']);
  const [supportedStates, setSupportedStates] = useState(['Maharashtra']);
  const [supportedMonths, setSupportedMonths] = useState([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const [supportedYears, setSupportedYears] = useState([new Date().getFullYear()]);
  const [supportedMarkets, setSupportedMarkets] = useState(['Pune']);

  const [chartRows, setChartRows] = useState([]);
  const [datasetCount, setDatasetCount] = useState(0);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleLanguageChange = (e) => {
      const lang = e?.detail?.language || 'en';
      setLanguage(lang);
    };

    window.addEventListener('languageChange', handleLanguageChange);
    return () => window.removeEventListener('languageChange', handleLanguageChange);
  }, []);

  useEffect(() => {
    const loadSupported = async () => {
      try {
        const response = await api.getSupportedCommodities();
        if (response?.status === 'success' && response?.data) {
          const { commodities, states, months, markets, years } = response.data;

          if (commodities?.length) {
            setSupportedCrops(commodities);
            setCropType((prev) => (commodities.includes(prev) ? prev : commodities[0]));
          }
          if (states?.length) {
            setSupportedStates(states);
            setState((prev) => (states.includes(prev) ? prev : states[0]));
          }
          if (months?.length) {
            setSupportedMonths(months);
            setMonth((prev) => (months.includes(prev) ? prev : months[0]));
          }
          if (years?.length) {
            setSupportedYears(years);
            setYear((prev) => (years.includes(prev) ? prev : years[years.length - 1]));
          }
          if (markets?.length) {
            setSupportedMarkets(markets);
            setMarket((prev) => (markets.includes(prev) ? prev : markets[0]));
          }
        }
      } catch {
        // Keep fallback defaults.
      }
    };

    loadSupported();
  }, []);

  const generateDatasetPrediction = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.getMarketRates(cropType, {
        state,
        market,
        month,
      });

      const rows = (response?.raw?.data || [])
        .filter((row) => toNumber(row.Year) <= year)
        .sort((a, b) => new Date(a.Date).getTime() - new Date(b.Date).getTime());

      if (!rows.length) {
        setChartRows([]);
        setDatasetCount(0);
        setStats(null);
        setError(t.noData);
        return;
      }

      const historyValues = rows.map((row) => toNumber(row.Price));
      const { slope, intercept, stdDev } = calculateLinearRegression(historyValues);

      const lastPrice = historyValues[historyValues.length - 1];
      const lastIndex = historyValues.length - 1;

      const historyChart = rows.map((row, index) => ({
        day: `H-${rows.length - index}`,
        historical: round2(toNumber(row.Price)),
        forecast: null,
        low: null,
        high: null,
        xIndex: index,
      }));

      const forecastChart = [];
      for (let day = 1; day <= forecastDays; day += 1) {
        const projectedIndex = lastIndex + day / 7;
        const projected = intercept + slope * projectedIndex;

        const fallbackProjected = lastPrice + (slope / 7) * day;
        const finalProjected = Number.isFinite(projected) ? projected : fallbackProjected;

        const uncertainty = (stdDev / 7) * Math.sqrt(day) * 1.96;
        const low = Math.max(1, finalProjected - uncertainty);
        const high = Math.max(low + 1, finalProjected + uncertainty);

        forecastChart.push({
          day: `D+${day}`,
          historical: null,
          forecast: round2(Math.max(1, finalProjected)),
          low: round2(low),
          high: round2(high),
          xIndex: historyValues.length - 1 + day,
        });
      }

      const combinedChart = [...historyChart, ...forecastChart];
      setChartRows(combinedChart);
      setDatasetCount(rows.length);

      const avg = historyValues.reduce((sum, value) => sum + value, 0) / historyValues.length;
      const min = Math.min(...historyValues);
      const max = Math.max(...historyValues);
      const trendPercent =
        historyValues.length > 1 && historyValues[0] > 0
          ? ((historyValues[historyValues.length - 1] - historyValues[0]) / historyValues[0]) * 100
          : 0;

      setStats({
        latest: round2(lastPrice),
        avg: round2(avg),
        min: round2(min),
        max: round2(max),
        trendPercent: round2(trendPercent),
      });
    } catch (err) {
      setError(err?.response?.data?.detail || err.message || 'Failed to generate dataset forecast');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setCropType(supportedCrops[0] || 'Wheat');
    setState(supportedStates[0] || 'Maharashtra');
    setMonth(supportedMonths[0] || 1);
    setYear(supportedYears[supportedYears.length - 1] || new Date().getFullYear());
    setMarket(supportedMarkets[0] || 'Pune');
    setForecastDays(30);
    setChartRows([]);
    setDatasetCount(0);
    setStats(null);
    setError(null);
  };

  const trendTone = useMemo(() => {
    if (!stats) return 'stable';
    if (stats.trendPercent > 1) return 'up';
    if (stats.trendPercent < -1) return 'down';
    return 'stable';
  }, [stats]);

  return (
    <div className="price-predictor">
      <div className="predictor-container">
        <div className="predictor-header">
          <h1>{t.title}</h1>
          <p>{t.subtitle}</p>
        </div>

        <div className="predictor-content">
          <div className="input-panel">
            <div className="control-section">
              <h2>{t.settings}</h2>

              <div className="input-group">
                <label htmlFor="crop-select">Fasal</label>
                <select
                  id="crop-select"
                  value={cropType}
                  onChange={(e) => setCropType(e.target.value)}
                  className="select-input"
                >
                  {supportedCrops.map((crop) => (
                    <option key={crop} value={crop}>
                      {crop}
                    </option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label htmlFor="state-select">Rajya</label>
                <select
                  id="state-select"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="select-input"
                >
                  {supportedStates.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label htmlFor="market-select">Mandi</label>
                <select
                  id="market-select"
                  value={market}
                  onChange={(e) => setMarket(e.target.value)}
                  className="select-input"
                >
                  {supportedMarkets.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label htmlFor="month-select">Mahina</label>
                <select
                  id="month-select"
                  value={month}
                  onChange={(e) => setMonth(parseInt(e.target.value, 10))}
                  className="select-input"
                >
                  {supportedMonths.map((m) => (
                    <option key={m} value={m}>
                      {new Date(0, m - 1).toLocaleString('default', { month: 'long' })} ({m})
                    </option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label htmlFor="year-select">Saal</label>
                <select
                  id="year-select"
                  value={year}
                  onChange={(e) => setYear(parseInt(e.target.value, 10))}
                  className="select-input"
                >
                  {supportedYears.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label htmlFor="forecast-days">
                  {t.forecastDays}: {forecastDays}
                </label>
                <input
                  id="forecast-days"
                  type="range"
                  min="1"
                  max="90"
                  step="1"
                  value={forecastDays}
                  onChange={(e) => setForecastDays(parseInt(e.target.value, 10))}
                  className="range-input"
                />
              </div>

              <div className="input-group">
                <label htmlFor="language-select">Bhasha</label>
                <select
                  id="language-select"
                  value={language}
                  onChange={(e) => {
                    const newLang = e.target.value;
                    setLanguage(newLang);
                    localStorage.setItem('selectedLanguage', newLang);
                    window.dispatchEvent(
                      new CustomEvent('languageChange', { detail: { language: newLang } })
                    );
                  }}
                  className="select-input"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="mr">Marathi</option>
                  <option value="gu">Gujarati</option>
                  <option value="ta">Tamil</option>
                  <option value="te">Telugu</option>
                </select>
              </div>

              <div className="button-group">
                <button className="btn-primary" onClick={generateDatasetPrediction} disabled={loading}>
                  {loading ? 'Processing...' : t.runPrediction}
                </button>
                <button className="btn-secondary" onClick={handleReset} disabled={loading}>
                  {t.reset}
                </button>
              </div>

              {error && (
                <div className="error-box">
                  <span className="error-icon">⚠️</span>
                  <div className="error-content">
                    <p>{error}</p>
                    <button className="error-dismiss" onClick={() => setError(null)}>
                      ✕
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="results-panel">
            {chartRows.length > 0 ? (
              <>
                <div className="result-section">
                  <h3>{t.chartTitle}</h3>

                  <div className="prediction-meta">
                    <span>
                      {t.points}: {datasetCount}
                    </span>
                    <span>
                      {' '}
                      • {t.trend}:{' '}
                      <strong className={`trend ${trendTone}`}>{stats?.trendPercent}%</strong>
                    </span>
                  </div>

                  <div className="chart-container">
                    <ResponsiveContainer width="100%" height={360}>
                      <LineChart data={chartRows}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ddd" />
                        <XAxis dataKey="day" minTickGap={20} />
                        <YAxis />
                        <Tooltip contentStyle={{ background: '#fff', border: '1px solid #ccc' }} />
                        <Legend />
                        <Area
                          type="monotone"
                          dataKey="high"
                          stroke="none"
                          fill="#86efac"
                          fillOpacity={0.22}
                          name="Upper Confidence"
                        />
                        <Area
                          type="monotone"
                          dataKey="low"
                          stroke="none"
                          fill="#ffffff"
                          fillOpacity={1}
                          name="Lower Confidence"
                        />
                        <Line
                          type="monotone"
                          dataKey="historical"
                          stroke="#1d4ed8"
                          strokeWidth={2}
                          dot={false}
                          connectNulls={false}
                          name="Historical Price"
                        />
                        <Line
                          type="monotone"
                          dataKey="forecast"
                          stroke="#16a34a"
                          strokeWidth={2}
                          dot={false}
                          connectNulls={false}
                          name="Forecast Price"
                        />
                        <Line
                          type="monotone"
                          dataKey="high"
                          stroke="#16a34a"
                          strokeDasharray="4 4"
                          strokeWidth={1.4}
                          dot={false}
                          name="Upper Bound"
                        />
                        <Line
                          type="monotone"
                          dataKey="low"
                          stroke="#16a34a"
                          strokeDasharray="4 4"
                          strokeWidth={1.4}
                          dot={false}
                          name="Lower Bound"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {stats && (
                    <div className="stats-grid">
                      <div className="stat-card">
                        <span className="stat-label">{t.latest}</span>
                        <span className="stat-value">₹{stats.latest}</span>
                      </div>
                      <div className="stat-card">
                        <span className="stat-label">{t.avg}</span>
                        <span className="stat-value">₹{stats.avg}</span>
                      </div>
                      <div className="stat-card">
                        <span className="stat-label">{t.min}</span>
                        <span className="stat-value">₹{stats.min}</span>
                      </div>
                      <div className="stat-card">
                        <span className="stat-label">{t.max}</span>
                        <span className="stat-value">₹{stats.max}</span>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="empty-state">
                <span className="empty-icon">📉</span>
                <p>{t.empty}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricePredictor;
