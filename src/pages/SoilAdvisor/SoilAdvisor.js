import { useEffect, useState } from 'react';
import {
  analyzeSoilProfile,
  getSoilDistricts,
  getSoilMicronutrientProfile,
} from '../../services/api';
import useLocalizedStrings from '../../hooks/useLocalizedStrings';

const MICRO_FIELDS = [
  { key: 'zinc_percent', label: 'Zinc (Zn %)', placeholder: 'e.g. 62' },
  { key: 'iron_percent', label: 'Iron (Fe %)', placeholder: 'e.g. 70' },
  { key: 'copper_percent', label: 'Copper (Cu %)', placeholder: 'e.g. 80' },
  { key: 'manganese_percent', label: 'Manganese (Mn %)', placeholder: 'e.g. 66' },
  { key: 'boron_percent', label: 'Boron (B %)', placeholder: 'e.g. 58' },
  { key: 'sulfur_percent', label: 'Sulfur (S %)', placeholder: 'e.g. 64' },
];

const SELECT_OPTIONS = {
  soil_type: ['loam', 'sandy loam', 'clay loam', 'alluvial', 'black', 'red', 'clay'],
  season: ['kharif', 'rabi', 'zaid'],
  irrigation: ['rainfed', 'drip', 'sprinkler', 'canal', 'flood', 'furrow'],
};

const SOIL_TYPE_LABELS = {
  loam: 'Loam (Domat)',
  'sandy loam': 'Sandy Loam (Balui Domat)',
  'clay loam': 'Clay Loam (Chikni Domat)',
  alluvial: 'Alluvial (Jalodh Mitti)',
  black: 'Black (Kaali Mitti)',
  red: 'Red (Lal Mitti)',
  clay: 'Clay (Chikni Mitti)',
};

const statusColor = (value) => {
  const normalized = (value || '').toLowerCase();
  if (normalized === 'low') return 'bg-rose-100 text-rose-700 border-rose-200';
  if (normalized === 'high') return 'bg-amber-100 text-amber-800 border-amber-200';
  return 'bg-emerald-100 text-emerald-700 border-emerald-200';
};

const SoilAdvisor = () => {
  const tl = useLocalizedStrings([
    'Summary unavailable. Recommendations below are generated using agronomy rules.',
  ]);

  const toNullableNumber = (value) => {
    if (value === '' || value === null || value === undefined) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  };

  const [districts, setDistricts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [micronutrientLoading, setMicronutrientLoading] = useState(false);
  const [autoFillMicronutrients, setAutoFillMicronutrients] = useState(false);
  const [allowManualMicronutrientOverride, setAllowManualMicronutrientOverride] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const [form, setForm] = useState({
    nitrogen: 90,
    phosphorus: 45,
    potassium: 55,
    ph: 6.8,
    district: '',
    soil_moisture: '',
    organic_carbon: '',
    ec: '',
    temperature_c: '',
    rainfall_mm: '',
    soil_type: '',
    season: '',
    irrigation: '',
    zinc_percent: '',
    iron_percent: '',
    copper_percent: '',
    manganese_percent: '',
    boron_percent: '',
    sulfur_percent: '',
  });

  useEffect(() => {
    const load = async () => {
      try {
        const d = await getSoilDistricts();
        setDistricts(d?.districts || []);
      } catch (err) {
        setError(err?.response?.data?.detail || 'Unable to load soil module data.');
      }
    };
    load();
  }, []);

  useEffect(() => {
    const loadDistrictMicronutrients = async () => {
      if (!autoFillMicronutrients || !form.district) return;
      try {
        setMicronutrientLoading(true);
        const profile = await getSoilMicronutrientProfile(form.district);
        const micro = profile?.data?.micronutrients || {};
        setForm((prev) => ({
          ...prev,
          zinc_percent: micro['Zn %']?.value_percent ?? prev.zinc_percent,
          iron_percent: micro['Fe%']?.value_percent ?? prev.iron_percent,
          copper_percent: micro['Cu %']?.value_percent ?? prev.copper_percent,
          manganese_percent: micro['Mn %']?.value_percent ?? prev.manganese_percent,
          boron_percent: micro['B %']?.value_percent ?? prev.boron_percent,
          sulfur_percent: micro['S %']?.value_percent ?? prev.sulfur_percent,
        }));
      } catch (err) {
        setError(err?.response?.data?.detail || 'District micronutrient profile fetch nahi hua.');
      } finally {
        setMicronutrientLoading(false);
      }
    };

    loadDistrictMicronutrients();
  }, [autoFillMicronutrients, form.district]);

  useEffect(() => {
    if (!autoFillMicronutrients) {
      setAllowManualMicronutrientOverride(false);
    }
  }, [autoFillMicronutrients]);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = {
        nitrogen: Number(form.nitrogen),
        phosphorus: Number(form.phosphorus),
        potassium: Number(form.potassium),
        ph: Number(form.ph),
        district: form.district || null,
        soil_moisture: toNullableNumber(form.soil_moisture),
        organic_carbon: toNullableNumber(form.organic_carbon),
        ec: toNullableNumber(form.ec),
        temperature_c: toNullableNumber(form.temperature_c),
        rainfall_mm: toNullableNumber(form.rainfall_mm),
        soil_type: form.soil_type || null,
        season: form.season || null,
        irrigation: form.irrigation || null,
        zinc_percent: toNullableNumber(form.zinc_percent),
        iron_percent: toNullableNumber(form.iron_percent),
        copper_percent: toNullableNumber(form.copper_percent),
        manganese_percent: toNullableNumber(form.manganese_percent),
        boron_percent: toNullableNumber(form.boron_percent),
        sulfur_percent: toNullableNumber(form.sulfur_percent),
        language: 'en',
      };
      const res = await analyzeSoilProfile(payload);
      setResult(res);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Soil analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const nutrientStatus = result?.nutrient_status || {};
  const bestCrop = result?.best_crop;
  const alternatives = result?.alternative_crops || [];
  const recs = result?.recommendations || [];
  const aiSummary = result?.ai_summary;
  const recommendationSource = result?.recommendation_source || 'rules_fallback';
  const sourceLabel = recommendationSource === 'rules_fallback' ? 'Rule-based Fallback' : 'Sarvam AI';
  const micronutrients = result?.micronutrient_context?.micronutrients || {};
  const isMicronutrientLocked = autoFillMicronutrients && !allowManualMicronutrientOverride;
  const nutrientChips = [
    { key: 'nitrogen', label: 'N', value: nutrientStatus.nitrogen || 'unknown' },
    { key: 'phosphorus', label: 'P', value: nutrientStatus.phosphorus || 'unknown' },
    { key: 'potassium', label: 'K', value: nutrientStatus.potassium || 'unknown' },
    { key: 'ph', label: 'pH', value: nutrientStatus.ph || 'unknown' },
  ];

  return (
    <div className="relative overflow-hidden px-4 py-6 sm:px-6 lg:px-8">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_15%_20%,rgba(56,189,248,0.15),transparent_30%),radial-gradient(circle_at_85%_15%,rgba(20,184,166,0.15),transparent_30%),linear-gradient(180deg,#f8fafc_0%,#ecfeff_100%)]" />

      <section className="mx-auto max-w-7xl rounded-3xl border border-cyan-100 bg-white/80 p-6 shadow-xl backdrop-blur sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-700">AI Soil Intelligence</p>
            <h1 className="mt-2 text-3xl font-black text-slate-900 sm:text-4xl">Mitti Problem Solver</h1>
            <p className="mt-3 max-w-3xl text-sm text-slate-600 sm:text-base">
              NPK, pH, moisture aur micronutrients combine karke crop recommendation pao. District choose karoge to
              profile auto-fill bhi mil jayega.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs sm:text-sm">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700">Inputs: NPK + context</div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800">Output: AI summary</div>
          </div>
        </div>
      </section>

      {error && (
        <section className="mx-auto mt-6 max-w-7xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 font-semibold text-red-700">
          {error}
        </section>
      )}

      <section className="mx-auto mt-6 grid max-w-7xl grid-cols-1 gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleAnalyze}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-lg lg:col-span-2 lg:p-6"
        >
          <div>
            <h2 className="text-2xl font-black text-slate-900">Soil Test Input</h2>
            <p className="mt-1 text-sm text-slate-600">Jitna sahi data bharoge, utni behtar crop recommendation milegi.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">
              Nitrogen (N)
              <input
                type="number"
                min="0"
                max="300"
                step="0.1"
                value={form.nitrogen}
                onChange={(e) => updateField('nitrogen', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="text-sm font-semibold text-slate-700">
              Phosphorus (P)
              <input
                type="number"
                min="0"
                max="300"
                step="0.1"
                value={form.phosphorus}
                onChange={(e) => updateField('phosphorus', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="text-sm font-semibold text-slate-700">
              Potassium (K)
              <input
                type="number"
                min="0"
                max="300"
                step="0.1"
                value={form.potassium}
                onChange={(e) => updateField('potassium', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="text-sm font-semibold text-slate-700">
              pH
              <input
                type="number"
                min="3"
                max="10"
                step="0.1"
                value={form.ph}
                onChange={(e) => updateField('ph', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>
          </div>

          <label className="block text-sm font-semibold text-slate-700">
            District (optional)
            <select
              value={form.district}
              onChange={(e) => updateField('district', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="">Select district</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3">
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-900">
              <input
                type="checkbox"
                checked={autoFillMicronutrients}
                onChange={(e) => setAutoFillMicronutrients(e.target.checked)}
              />
              Auto-fill micronutrients from selected district
            </label>
            {autoFillMicronutrients && (
              <label className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-emerald-900">
                <input
                  type="checkbox"
                  checked={allowManualMicronutrientOverride}
                  onChange={(e) => setAllowManualMicronutrientOverride(e.target.checked)}
                />
                Allow manual override for micronutrients
              </label>
            )}
            <p className="mt-2 text-xs text-emerald-800">
              {micronutrientLoading
                ? 'District micronutrient profile load ho raha hai...'
                : isMicronutrientLocked
                  ? 'Auto-fill active hai. Micronutrient fields locked hain.'
                  : 'Toggle on karne par Zn/Fe/Cu/Mn/B/S auto populate ho jayenge.'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">
              Soil Moisture (%)
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={form.soil_moisture}
                onChange={(e) => updateField('soil_moisture', e.target.value)}
                placeholder="e.g. 52"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="text-sm font-semibold text-slate-700">
              Organic Carbon (%)
              <input
                type="number"
                min="0"
                max="4"
                step="0.01"
                value={form.organic_carbon}
                onChange={(e) => updateField('organic_carbon', e.target.value)}
                placeholder="e.g. 0.78"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="text-sm font-semibold text-slate-700">
              EC (dS/m)
              <input
                type="number"
                min="0"
                max="6"
                step="0.01"
                value={form.ec}
                onChange={(e) => updateField('ec', e.target.value)}
                placeholder="e.g. 1.2"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="text-sm font-semibold text-slate-700">
              Avg Temperature (C)
              <input
                type="number"
                min="0"
                max="55"
                step="0.1"
                value={form.temperature_c}
                onChange={(e) => updateField('temperature_c', e.target.value)}
                placeholder="e.g. 29"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="text-sm font-semibold text-slate-700">
              Recent Rainfall (mm)
              <input
                type="number"
                min="0"
                max="1000"
                step="1"
                value={form.rainfall_mm}
                onChange={(e) => updateField('rainfall_mm', e.target.value)}
                placeholder="e.g. 110"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="text-sm font-semibold text-slate-700">
              Soil Type
              <select
                value={form.soil_type}
                onChange={(e) => updateField('soil_type', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="">Select soil type</option>
                {SELECT_OPTIONS.soil_type.map((item) => (
                  <option key={item} value={item}>
                    {SOIL_TYPE_LABELS[item] || item}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-semibold text-slate-700">
              Season
              <select
                value={form.season}
                onChange={(e) => updateField('season', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="">Select season</option>
                {SELECT_OPTIONS.season.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-semibold text-slate-700">
              Irrigation
              <select
                value={form.irrigation}
                onChange={(e) => updateField('irrigation', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="">Select irrigation</option>
                {SELECT_OPTIONS.irrigation.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            {MICRO_FIELDS.map((item) => (
              <label key={item.key} className="text-sm font-semibold text-slate-700">
                {item.label}
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={form[item.key]}
                  onChange={(e) => updateField(item.key, e.target.value)}
                  placeholder={item.placeholder}
                  disabled={isMicronutrientLocked}
                  className={`mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 ${
                    isMicronutrientLocked ? 'cursor-not-allowed bg-slate-100 text-slate-500' : ''
                  }`}
                />
              </label>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-slate-900 via-cyan-700 to-emerald-600 py-3 font-extrabold text-white transition hover:brightness-105 disabled:opacity-70"
          >
            {loading ? 'Analyze ho raha...' : 'Mitti Analyze Karo aur Fasal Suggestion Pao'}
          </button>
        </form>

        <aside className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-lg lg:p-6">
          <h3 className="text-xl font-black text-slate-900">Prediction Inputs Snapshot</h3>
          <div className="space-y-3 text-sm">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700">
              <p className="font-semibold">Primary</p>
              <p>N: {form.nitrogen}, P: {form.phosphorus}, K: {form.potassium}, pH: {form.ph}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700">
              <p className="font-semibold">Field Context</p>
              <p>Soil: {form.soil_type || 'N/A'} | Season: {form.season || 'N/A'}</p>
              <p>Irrigation: {form.irrigation || 'N/A'} | District: {form.district || 'N/A'}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-900">
              <p className="font-semibold">Micronutrient Mode</p>
              <p>
                {autoFillMicronutrients
                  ? isMicronutrientLocked
                    ? 'Auto-fill locked'
                    : 'Auto-fill + manual override'
                  : 'Manual entry'}
              </p>
            </div>
          </div>
        </aside>
      </section>

      {result && (
        <section className="mx-auto mt-6 max-w-7xl space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow">
              <p className="text-sm text-slate-500">Best Crop</p>
              <p className="mt-1 text-2xl font-black capitalize text-emerald-700">{bestCrop?.crop || 'N/A'}</p>
              <p className="mt-1 text-sm text-slate-700">Score: {bestCrop?.suitability_score || 0}%</p>
            </div>

            <div className="rounded-2xl border border-cyan-200 bg-white p-5 shadow md:col-span-2">
              <p className="text-sm text-slate-500">Nutrient Status</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {nutrientChips.map((chip) => (
                  <span
                    key={chip.key}
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase ${statusColor(chip.value)}`}
                  >
                    {chip.label}: {chip.value}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-indigo-200 bg-white p-5 shadow">
              <p className="text-sm text-slate-500">Alternative Crops</p>
              <ul className="mt-2 space-y-1 text-sm text-slate-800">
                {alternatives.length === 0 ? <li>No alternatives available</li> : null}
                {alternatives.map((item) => (
                  <li key={item.crop} className="capitalize">
                    {item.crop} ({item.suitability_score}%)
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow lg:col-span-2">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="text-xl font-black text-slate-900">AI Soil Advisory Summary</h3>
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                    recommendationSource === 'rules_fallback'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {sourceLabel}
                </span>
              </div>
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 leading-relaxed text-slate-800 whitespace-pre-line">
                {aiSummary || tl('Summary unavailable. Recommendations below are generated using agronomy rules.')}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow">
              <h3 className="mb-3 text-xl font-black text-slate-900">Actionable Recommendations</h3>
              <ul className="list-disc space-y-2 pl-5 text-slate-700">
                {recs.length === 0 ? <li>No recommendation available.</li> : null}
                {recs.map((r, idx) => (
                  <li key={`${r}-${idx}`}>{r}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow lg:col-span-3">
              <h3 className="mb-3 text-xl font-black text-slate-900">Micronutrient Context</h3>
              {Object.keys(micronutrients).length === 0 ? (
                <p className="text-slate-600">Micronutrient data unavailable.</p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {Object.entries(micronutrients).map(([key, val]) => (
                    <div key={key} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">{key}</p>
                      <p className="text-lg font-black text-slate-900">{val.value_percent}%</p>
                      <p className="text-xs uppercase text-slate-600">{val.status}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default SoilAdvisor;
