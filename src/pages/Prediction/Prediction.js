import { useEffect, useMemo, useState } from 'react';
import ChartComponent from '../../components/ChartComponent/ChartComponent';
import * as api from '../../services/api';

const CROP_ICONS = {
  Chickpea: '🫘',
  Corn: '🌽',
  Cotton: '🌿',
  Onion: '🧅',
  Potato: '🥔',
  Rice: '🍚',
  Soybean: '🌱',
  Sugarcane: '🎋',
  Tomato: '🍅',
  Wheat: '🌾',
};

const DEFAULT_MARKET_BY_STATE = {
  'Andhra Pradesh': 'Vijayawada',
  Bihar: 'Patna',
  Gujarat: 'Ahmedabad',
  Haryana: 'Hisar',
  Jharkhand: 'Ranchi',
  Karnataka: 'Bangalore',
  'Madhya Pradesh': 'Indore',
  Maharashtra: 'Pune',
  Odisha: 'Bhubaneswar',
  Punjab: 'Amritsar',
  Rajasthan: 'Jaipur',
  'Tamil Nadu': 'Chennai',
  Telangana: 'Hyderabad',
  'Uttar Pradesh': 'Lucknow',
  'West Bengal': 'Kolkata',
};

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'top',
    },
  },
  scales: {
    y: {
      ticks: {
        callback(value) {
          return `₹${Number(value).toLocaleString('en-IN')}`;
        },
      },
    },
  },
};

const formatCurrency = (value) =>
  `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const Prediction = () => {
  const [supportedCrops, setSupportedCrops] = useState([]);
  const [supportedStates, setSupportedStates] = useState([]);
  const [selectedCrop, setSelectedCrop] = useState('Wheat');
  const [selectedState, setSelectedState] = useState('Maharashtra');
  const [quantity, setQuantity] = useState(10);
  const [predictionData, setPredictionData] = useState(null);
  const [chartData, setChartData] = useState(null);
  const [loadingMetadata, setLoadingMetadata] = useState(true);
  const [predicting, setPredicting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadMetadata = async () => {
      try {
        const response = await api.getSupportedCommodities();
        const commodities = response?.data?.commodities || [];
        const states = response?.data?.states || [];

        if (!isMounted) {
          return;
        }

        setSupportedCrops(commodities);
        setSupportedStates(states);

        if (commodities.length > 0) {
          setSelectedCrop((currentCrop) =>
            commodities.includes(currentCrop) ? currentCrop : commodities[0]
          );
        }

        if (states.length > 0) {
          setSelectedState((currentState) =>
            states.includes(currentState) ? currentState : states[0]
          );
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError?.response?.data?.detail || 'Failed to load prediction metadata.');
        }
      } finally {
        if (isMounted) {
          setLoadingMetadata(false);
        }
      }
    };

    loadMetadata();

    return () => {
      isMounted = false;
    };
  }, []);

  const handlePredict = async () => {
    setPredicting(true);
    setError(null);

    try {
      const market = DEFAULT_MARKET_BY_STATE[selectedState] || 'Pune';
      const month = new Date().getMonth() + 1;

      const [predictionResponse, marketRatesResponse] = await Promise.all([
        api.getPricePrediction(selectedCrop, quantity, selectedState, 'en'),
        api.getMarketRates(selectedCrop, { state: selectedState, market, month }),
      ]);

      const payload = predictionResponse?.data;
      if (!payload || payload.error) {
        throw new Error(payload?.error || 'Prediction service returned no data.');
      }

      const firstPrediction = payload?.predictions?.[0];
      if (!firstPrediction) {
        throw new Error('Prediction model did not return a forecast.');
      }

      const nextState = {
        ...payload,
        selectedMarket: market,
        confidencePercent: Math.round(Number(firstPrediction.confidence || 0) * 100),
      };
      setPredictionData(nextState);

      const rateRows = marketRatesResponse?.raw?.data || [];
      const recentRows = [...rateRows]
        .sort((a, b) => new Date(a.Date).getTime() - new Date(b.Date).getTime())
        .slice(-6);

      const lastHistoricalPrice = Number(
        recentRows[recentRows.length - 1]?.Price || firstPrediction.predicted_price || 0
      );
      const forecastPrice = Number(firstPrediction.predicted_price || 0);
      const forecastMin = Number(payload?.price_range?.min || forecastPrice || 0);
      const forecastMax = Number(payload?.price_range?.max || forecastPrice || 0);

      setChartData({
        labels: [...recentRows.map((row) => row.Date), `Forecast ${firstPrediction.year}`],
        datasets: [
          {
            label: `${selectedCrop} historical`,
            data: [...recentRows.map((row) => Number(row.Price || 0)), null],
            borderColor: 'rgba(20, 83, 45, 1)',
            backgroundColor: 'rgba(20, 83, 45, 0.12)',
            tension: 0.35,
            fill: false,
          },
          {
            label: `${selectedCrop} forecast`,
            data: [
              ...new Array(Math.max(recentRows.length - 1, 0)).fill(null),
              lastHistoricalPrice,
              forecastPrice,
            ],
            borderColor: 'rgba(8, 145, 178, 1)',
            backgroundColor: 'rgba(8, 145, 178, 0.12)',
            tension: 0.35,
            fill: false,
          },
          {
            label: 'Low range',
            data: [...new Array(recentRows.length).fill(null), forecastMin],
            borderColor: 'rgba(245, 158, 11, 0.9)',
            backgroundColor: 'rgba(245, 158, 11, 0.08)',
            borderDash: [6, 6],
            tension: 0.35,
            fill: false,
          },
          {
            label: 'High range',
            data: [...new Array(recentRows.length).fill(null), forecastMax],
            borderColor: 'rgba(16, 185, 129, 0.9)',
            backgroundColor: 'rgba(16, 185, 129, 0.08)',
            borderDash: [6, 6],
            tension: 0.35,
            fill: false,
          },
        ],
      });
    } catch (predictError) {
      setPredictionData(null);
      setChartData(null);
      setError(predictError?.message || 'Failed to generate prediction.');
    } finally {
      setPredicting(false);
    }
  };

  const selectedCropIcon = CROP_ICONS[selectedCrop] || '🌾';
  const forecastRow = predictionData?.predictions?.[0] || null;

  const summaryCards = useMemo(() => {
    if (!predictionData || !forecastRow) {
      return [];
    }

    return [
      {
        title: 'Model Forecast',
        value: formatCurrency(forecastRow.predicted_price),
        note: `Projected for ${forecastRow.year}`,
        tone: 'text-cyan-600',
      },
      {
        title: 'Expected Range',
        value: `${formatCurrency(predictionData?.price_range?.min)} - ${formatCurrency(predictionData?.price_range?.max)}`,
        note: `Confidence ${predictionData.confidencePercent}%`,
        tone: 'text-emerald-600',
      },
      {
        title: 'Lot Value',
        value: formatCurrency(predictionData.total_value),
        note: `${quantity} quintal estimate`,
        tone: 'text-amber-600',
      },
    ];
  }, [forecastRow, predictionData, quantity]);

  return (
    <div className="space-y-8">
      <section className="bg-gradient-to-r from-slate-900 to-teal-700 text-white py-16 rounded-lg shadow-lg">
        <div className="container mx-auto px-6">
          <div className="flex items-center justify-between gap-6">
            <div className="w-full lg:w-2/3">
              <h1 className="text-5xl font-extrabold mb-4">AI Price Prediction</h1>
              <p className="text-lg text-cyan-100">
                Real backend-driven crop forecasting using the trained price model and mandi dataset context.
              </p>
            </div>
            <div className="hidden lg:block text-8xl">{selectedCropIcon}</div>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-6">
        <div className="bg-white p-8 rounded-lg shadow-lg border border-gray-200 space-y-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-800 mb-2">Select Crop, State, and Quantity</h2>
            <p className="text-gray-600">
              This page now uses the live backend prediction service instead of mock forecast data.
            </p>
          </div>

          {loadingMetadata ? (
            <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-4 py-3 text-cyan-800">
              Loading supported crops and states...
            </div>
          ) : null}

          {error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">
              {error}
            </div>
          ) : null}

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-4">Choose Crop</label>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {supportedCrops.map((crop) => (
                <button
                  key={crop}
                  onClick={() => setSelectedCrop(crop)}
                  className={`p-4 rounded-lg border-2 transition transform hover:scale-105 ${
                    selectedCrop === crop
                      ? 'border-green-600 bg-green-50 shadow-md'
                      : 'border-gray-300 bg-white hover:border-green-400'
                  }`}
                >
                  <div className="text-4xl mb-2">{CROP_ICONS[crop] || '🌾'}</div>
                  <p className="font-semibold text-gray-800">{crop}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-4">Choose State</label>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {supportedStates.map((state) => (
                <button
                  key={state}
                  onClick={() => setSelectedState(state)}
                  className={`p-3 rounded-lg border-2 text-sm transition ${
                    selectedState === state
                      ? 'border-teal-600 bg-cyan-50 text-teal-700 font-semibold'
                      : 'border-gray-300 bg-white hover:border-teal-400'
                  }`}
                >
                  {state}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label htmlFor="quantity" className="block text-sm font-bold text-gray-700 mb-2">
                Quantity (quintal)
              </label>
              <input
                id="quantity"
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(event) => setQuantity(Math.max(1, Number(event.target.value) || 1))}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:border-teal-500 focus:outline-none"
              />
            </div>
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-700 flex items-center">
              Preferred mandi for trend context:
              <strong className="ml-2">{DEFAULT_MARKET_BY_STATE[selectedState] || 'Pune'}</strong>
            </div>
          </div>

          <button
            onClick={handlePredict}
            disabled={predicting || loadingMetadata || supportedCrops.length === 0 || supportedStates.length === 0}
            className="w-full bg-gradient-to-r from-slate-900 to-teal-700 hover:from-slate-800 hover:to-teal-600 disabled:opacity-60 disabled:cursor-not-allowed text-white py-4 rounded-lg font-bold text-lg transition shadow-lg"
          >
            {predicting ? 'Generating real prediction...' : 'Generate Real Forecast'}
          </button>
        </div>
      </section>

      {predictionData && forecastRow ? (
        <>
          <section className="container mx-auto px-6">
            <h2 className="text-3xl font-bold text-gray-800 mb-6">
              Price Forecast for {selectedCrop} in {selectedState}
            </h2>
            <div className="grid gap-6 md:grid-cols-3">
              {summaryCards.map((card) => (
                <div key={card.title} className="bg-white p-6 rounded-lg shadow-lg border-t-4 border-cyan-500 hover:shadow-xl transition">
                  <h3 className="text-lg font-semibold text-gray-700 mb-4">{card.title}</h3>
                  <p className={`text-4xl font-extrabold ${card.tone}`}>{card.value}</p>
                  <p className="text-sm text-gray-500 mt-3">{card.note}</p>
                </div>
              ))}
            </div>
          </section>

          {chartData ? (
            <section className="container mx-auto px-6">
              <div className="bg-white p-8 rounded-lg shadow-lg border border-gray-200">
                <h2 className="text-3xl font-bold text-gray-800 mb-3">Historical Context and Forecast</h2>
                <p className="text-gray-600 mb-6">
                  Showing recent mandi rates from {predictionData.selectedMarket} with the model forecast appended.
                </p>
                <div className="h-[360px]">
                  <ChartComponent data={chartData} options={chartOptions} />
                </div>
              </div>
            </section>
          ) : null}

          <section className="container mx-auto px-6">
            <div className="bg-gradient-to-r from-cyan-50 to-teal-50 p-8 rounded-lg border-l-4 border-teal-600">
              <h3 className="text-2xl font-bold text-gray-800 mb-4">AI Market Insights</h3>
              <div className="space-y-3 text-gray-700">
                <p>
                  <strong>Forecast year:</strong> {forecastRow.year} with model confidence of {predictionData.confidencePercent}%.
                </p>
                <p>
                  <strong>Market context:</strong> {selectedCrop} pricing is being benchmarked against {predictionData.selectedMarket}, {selectedState} mandi trend data.
                </p>
                <p>
                  <strong>Decision window:</strong> Estimated selling band is {formatCurrency(predictionData?.price_range?.min)} to {formatCurrency(predictionData?.price_range?.max)} per quintal.
                </p>
                <p>
                  <strong>Lot planning:</strong> For {quantity} quintal, the projected lot value is {formatCurrency(predictionData.total_value)}.
                </p>
              </div>
            </div>
          </section>

          <section className="container mx-auto px-6">
            <div className="bg-white rounded-lg shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-slate-900 to-teal-700 text-white p-6">
                <h3 className="text-2xl font-bold">Prediction Summary</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-100 border-b-2 border-gray-300">
                    <tr>
                      <th className="px-6 py-4 text-left font-semibold text-gray-700">Metric</th>
                      <th className="px-6 py-4 text-left font-semibold text-gray-700">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ['Crop', selectedCrop],
                      ['State', selectedState],
                      ['Forecast market context', predictionData.selectedMarket],
                      ['Forecast year', String(forecastRow.year)],
                      ['Predicted price', formatCurrency(forecastRow.predicted_price)],
                      ['Confidence', `${predictionData.confidencePercent}%`],
                      ['Model R2 score', String(predictionData.model_r2_score || 'N/A')],
                    ].map(([label, value], index) => (
                      <tr key={label} className={`border-b ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                        <td className="px-6 py-4 font-semibold text-gray-800">{label}</td>
                        <td className="px-6 py-4 text-gray-600">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </>
      ) : (
        <section className="container mx-auto px-6">
          <div className="bg-cyan-50 border-2 border-cyan-300 p-8 rounded-lg text-center">
            <p className="text-lg text-gray-700">
              Select a supported crop and state, then click <strong>Generate Real Forecast</strong> to pull backend prediction data.
            </p>
          </div>
        </section>
      )}
    </div>
  );
};

export default Prediction;
