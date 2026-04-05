import { useEffect, useMemo, useState } from 'react';
import {
  getCropYieldAgentPlan,
  getCropYieldSupported,
  getCropYieldHealth,
  predictCropYield,
} from '../../services/api';
import './AgenticYield.css';

const DEFAULT_FORM = {
  crop: '',
  crop_year: new Date().getFullYear(),
  season: '',
  state: '',
  area: 100,
  annual_rainfall: 1200,
  fertilizer: 100000,
  pesticide: 200,
  goal: 'maximize_yield',
  language: 'en',
};

const HECTARE_TO_ACRE = 2.47105;

const getAreaProfileForCrop = (crop = '') => {
  const c = String(crop).toLowerCase();

  if (c.includes('rice') || c.includes('wheat') || c.includes('maize')) {
    return { minHa: 1.5, targetHa: 6, maxHa: 16, note: 'Field cereal profile' };
  }

  if (
    c.includes('tomato') ||
    c.includes('onion') ||
    c.includes('potato') ||
    c.includes('chilli') ||
    c.includes('cabbage')
  ) {
    return { minHa: 0.8, targetHa: 3, maxHa: 8, note: 'Vegetable intensive profile' };
  }

  if (
    c.includes('cotton') ||
    c.includes('sugarcane') ||
    c.includes('soyabean') ||
    c.includes('groundnut')
  ) {
    return { minHa: 2, targetHa: 8, maxHa: 24, note: 'Commercial crop profile' };
  }

  return { minHa: 1, targetHa: 5, maxHa: 12, note: 'General crop profile' };
};

const toDisplayArea = (valueInHectare, unit) => {
  if (unit === 'acre') {
    return valueInHectare * HECTARE_TO_ACRE;
  }
  return valueInHectare;
};

const normalizePlanText = (text = '') => {
  return String(text || '')
    .replace(/[`*_>#-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const truncateText = (text = '', max = 560) => {
  if (text.length <= max) return text;
  return `${text.slice(0, max).trim()}...`;
};

const splitPlanLines = (text = '') => {
  return String(text || '')
    .replace(/\r/g, '\n')
    .split(/\n|\.|;/)
    .map((line) => line.replace(/^[-\s•]+/, '').trim())
    .filter(Boolean);
};

const buildUserLanguagePlan = ({ crop = '', state = '', ruleActions = [], aiPlan = '', language = 'en' } = {}) => {
  const lines = splitPlanLines(aiPlan);

  const sevenDay = lines.filter((line) => /7\s*day|7\s*दिन|weekly|साप्ताहिक/i.test(line));
  const thirtyDay = lines.filter((line) => /30\s*day|30\s*दिन|month|महीने/i.test(line));
  const riskControl = lines.filter((line) => /risk|जोखिम|monitor|निगरानी|pest|रोग|ipm/i.test(line));

  const fallbackRuleOne = ruleActions[0] || '';
  const fallbackRuleTwo = ruleActions[1] || '';
  const fallbackRuleThree = ruleActions[2] || '';

  if (language === 'hi') {
    return {
      title: 'किसान के लिए आसान योजना',
      intro: `${crop || 'फसल'} (${state || 'चयनित राज्य'}) के लिए यह सरल कार्ययोजना है: पहले पानी और पोषण को स्थिर रखें, फिर अगले 30 दिनों में इनपुट को धीरे-धीरे सही स्तर तक ले जाएं।`,
      todayTitle: 'आज से शुरू करें',
      todayItems: [
        fallbackRuleOne || 'मल्चिंग करें और सिंचाई का तय शेड्यूल बनाएं।',
        'खेत के 3-5 हिस्सों में जल्दी मृदा परीक्षण की योजना बनाएं।',
      ],
      weekTitle: 'अगले 7 दिन',
      weekItems: sevenDay.length
        ? sevenDay.slice(0, 2)
        : [fallbackRuleThree || 'फसल स्वास्थ्य की साप्ताहिक निगरानी करें।'],
      monthTitle: 'अगले 30 दिन',
      monthItems: thirtyDay.length
        ? thirtyDay.slice(0, 2)
        : [fallbackRuleTwo || 'मृदा परीक्षण के आधार पर पोषक तत्व योजना को धीरे-धीरे बढ़ाएं।'],
      riskTitle: 'जोखिम नियंत्रण',
      riskItems: riskControl.length
        ? riskControl.slice(0, 2)
        : ['हर 14 दिन में फील्ड इनपुट को पुन: कैलिब्रेट करें और कीट/रोग की निगरानी रखें।'],
      moreLabel: 'और दिखाएँ',
      lessLabel: 'कम दिखाएँ',
    };
  }

  return {
    title: 'Easy User Action Plan',
    intro: `For ${crop || 'your crop'} in ${state || 'the selected state'}, keep moisture and nutrients stable first, then tune inputs gradually over the next 30 days.`,
    todayTitle: 'Start Today',
    todayItems: [
      fallbackRuleOne || 'Apply mulching and set a fixed irrigation schedule.',
      'Plan quick soil tests for 3-5 representative field patches.',
    ],
    weekTitle: 'Next 7 Days',
    weekItems: sevenDay.length ? sevenDay.slice(0, 2) : [fallbackRuleThree || 'Monitor crop health weekly.'],
    monthTitle: 'Next 30 Days',
    monthItems: thirtyDay.length ? thirtyDay.slice(0, 2) : [fallbackRuleTwo || 'Increase nutrient plan gradually based on soil tests.'],
    riskTitle: 'Risk Control',
    riskItems: riskControl.length ? riskControl.slice(0, 2) : ['Recalibrate field inputs every 14 days and keep pest-disease checks active.'],
    moreLabel: 'Show More',
    lessLabel: 'Show Less',
  };
};

const AgenticYield = () => {
  const [supported, setSupported] = useState({ crops: [], seasons: [], states: [] });
  const [health, setHealth] = useState(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [prediction, setPrediction] = useState(null);
  const [agentPlan, setAgentPlan] = useState(null);
  const [busy, setBusy] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [errorText, setErrorText] = useState('');
  const [areaUnit, setAreaUnit] = useState('hectare');
  const [showFullPlan, setShowFullPlan] = useState(false);

  const canRun = useMemo(() => {
    return (
      form.crop &&
      form.season &&
      form.state &&
      Number(form.area) > 0 &&
      Number(form.annual_rainfall) > 0
    );
  }, [form]);

  const areaDisplayValue = useMemo(() => {
    const areaHa = Number(form.area) || 0;
    if (areaUnit === 'acre') {
      return (areaHa * HECTARE_TO_ACRE).toFixed(2);
    }
    return areaHa.toFixed(2);
  }, [form.area, areaUnit]);

  const areaBand = useMemo(() => {
    const areaHa = Number(form.area) || 0;
    if (areaHa < 2) return 'Small farm profile';
    if (areaHa < 8) return 'Medium farm profile';
    return 'Large farm profile';
  }, [form.area]);

  const areaProfile = useMemo(() => getAreaProfileForCrop(form.crop), [form.crop]);

  const dynamicAreaPresets = useMemo(() => {
    const valuesHa = [areaProfile.minHa, areaProfile.targetHa, areaProfile.maxHa];
    const labels = ['Small', 'Medium', 'Large'];
    return valuesHa.map((valueHa, idx) => {
      const displayValue = toDisplayArea(valueHa, areaUnit);
      const roundedDisplayValue = Number(displayValue.toFixed(1));
      const unitText = areaUnit === 'acre' ? 'ac' : 'ha';
      return {
        label: `${labels[idx]} (${roundedDisplayValue} ${unitText})`,
        value: roundedDisplayValue,
      };
    });
  }, [areaProfile, areaUnit]);

  const sliderMax = useMemo(() => {
    const profileMaxInUnit = toDisplayArea(areaProfile.maxHa, areaUnit);
    return Math.max(10, Math.ceil(profileMaxInUnit * 1.4));
  }, [areaProfile.maxHa, areaUnit]);

  const planSummary = useMemo(() => {
    if (!agentPlan) return '';

    const traceSentence = (agentPlan.orchestration_trace || [])
      .map((item) => `${item.agent} ${item.detail}`)
      .join('. ');

    const actionsSentence = (agentPlan.rule_based_actions || []).join('. ');
    const aiPlanSentence = normalizePlanText(agentPlan.ai_execution_plan || '');

    const merged = [traceSentence, actionsSentence, aiPlanSentence]
      .filter(Boolean)
      .join('. ');

    return truncateText(merged);
  }, [agentPlan]);

  const userPlan = useMemo(() => {
    return buildUserLanguagePlan({
      crop: form.crop,
      state: form.state,
      ruleActions: agentPlan?.rule_based_actions || [],
      aiPlan: agentPlan?.ai_execution_plan || '',
      language: form.language,
    });
  }, [agentPlan, form.crop, form.state, form.language]);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const [supportedRes, healthRes] = await Promise.all([
          getCropYieldSupported(),
          getCropYieldHealth(),
        ]);

        const supportedData = supportedRes?.data || { crops: [], seasons: [], states: [] };
        setSupported(supportedData);
        setHealth(healthRes?.data || null);

        setForm((prev) => ({
          ...prev,
          crop: prev.crop || supportedData.crops?.[0] || '',
          season: prev.season || supportedData.seasons?.[0] || '',
          state: prev.state || supportedData.states?.[0] || '',
        }));
      } catch (error) {
        setErrorText(error?.response?.data?.detail || 'Failed to load crop-yield module.');
      }
    };

    bootstrap();
  }, []);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleAreaValueChange = (value) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      handleChange('area', 0);
      return;
    }
    const areaInHectare = areaUnit === 'acre' ? parsed / HECTARE_TO_ACRE : parsed;
    handleChange('area', Math.max(0, Number(areaInHectare.toFixed(4))));
  };

  const applyAreaPreset = (presetValue) => {
    handleAreaValueChange(presetValue);
  };

  const handlePredict = async () => {
    if (!canRun) {
      setErrorText('Please fill all required fields before prediction.');
      return;
    }

    setBusy(true);
    setErrorText('');
    setStatusText('Running model + agentic planning...');

    const payload = {
      crop: form.crop,
      crop_year: Number(form.crop_year),
      season: form.season,
      state: form.state,
      area: Number(form.area),
      annual_rainfall: Number(form.annual_rainfall),
      fertilizer: Number(form.fertilizer),
      pesticide: Number(form.pesticide),
      goal: form.goal,
      language: form.language,
    };

    try {
      const [predictionRes, agentRes] = await Promise.all([
        predictCropYield(payload),
        getCropYieldAgentPlan(payload),
      ]);

      setPrediction(predictionRes?.data || null);
      setAgentPlan(agentRes?.data?.agentic_plan || null);
      setShowFullPlan(false);
      setStatusText('Prediction and agentic AI plan generated successfully.');
    } catch (error) {
      setErrorText(error?.response?.data?.detail || 'Prediction failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="yield-page">
      <section className="yield-hero">
        <div>
          <p className="yield-hero-tag">Agentic AI + ML</p>
          <h1>Crop Yield Intelligence Lab</h1>
          <p>
            Train on real crop data, predict expected yield, and get a multi-agent execution plan
            for field decisions.
          </p>
        </div>
        <div className="yield-hero-badge">
          <span className="dot" />
          <span>{health?.model_loaded ? 'Model Ready' : 'Model Not Trained'}</span>
        </div>
      </section>

      <section className="yield-grid">
        <div className="yield-card">
          <h2>Prediction Inputs</h2>
          <div className="yield-form-grid">
            <label>
              Crop
              <select value={form.crop} onChange={(e) => handleChange('crop', e.target.value)}>
                {supported.crops.map((crop) => (
                  <option key={crop} value={crop}>
                    {crop}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Season
              <select value={form.season} onChange={(e) => handleChange('season', e.target.value)}>
                {supported.seasons.map((season) => (
                  <option key={season} value={season}>
                    {season}
                  </option>
                ))}
              </select>
            </label>
            <label>
              State
              <select value={form.state} onChange={(e) => handleChange('state', e.target.value)}>
                {supported.states.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Crop Year
              <input type="number" value={form.crop_year} onChange={(e) => handleChange('crop_year', e.target.value)} />
            </label>
            <label>
              Area
              <div className="area-input-row">
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={areaDisplayValue}
                  onChange={(e) => handleAreaValueChange(e.target.value)}
                />
                <select value={areaUnit} onChange={(e) => setAreaUnit(e.target.value)}>
                  <option value="hectare">Hectare (ha)</option>
                  <option value="acre">Acre (ac)</option>
                </select>
              </div>
              <input
                type="range"
                min="0.5"
                max={sliderMax}
                step="0.5"
                value={Number(areaDisplayValue) || 0}
                onChange={(e) => handleAreaValueChange(e.target.value)}
              />
              <div className="area-quick-grid">
                {dynamicAreaPresets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className="area-chip"
                    onClick={() => applyAreaPreset(preset.value)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <p className="area-hint">
                {areaBand} • {areaProfile.note} • Recommended {areaProfile.minHa}-{areaProfile.maxHa} ha
              </p>
              <p className="area-hint">
                Model input area: {(Number(form.area) || 0).toFixed(2)} ha
              </p>
            </label>
            <label>
              Rainfall
              <input
                type="number"
                value={form.annual_rainfall}
                onChange={(e) => handleChange('annual_rainfall', e.target.value)}
              />
            </label>
            <label>
              Fertilizer
              <input
                type="number"
                value={form.fertilizer}
                onChange={(e) => handleChange('fertilizer', e.target.value)}
              />
            </label>
            <label>
              Pesticide
              <input
                type="number"
                value={form.pesticide}
                onChange={(e) => handleChange('pesticide', e.target.value)}
              />
            </label>
            <label>
              Goal
              <select value={form.goal} onChange={(e) => handleChange('goal', e.target.value)}>
                <option value="maximize_yield">Maximize Yield</option>
                <option value="cost_optimized_yield">Cost Optimized Yield</option>
                <option value="risk_control">Risk Control</option>
              </select>
            </label>
            <label>
              Language
              <select value={form.language} onChange={(e) => handleChange('language', e.target.value)}>
                <option value="en">English</option>
                <option value="hi">Hindi</option>
              </select>
            </label>
          </div>

          <button className="yield-btn" disabled={busy || !canRun} onClick={handlePredict}>
            {busy ? 'Generating...' : 'Run Prediction + Agentic Plan'}
          </button>
        </div>
      </section>

      {(statusText || errorText) && (
        <section className="yield-feedback-wrap">
          {statusText && <div className="yield-feedback yield-feedback-ok">{statusText}</div>}
          {errorText && <div className="yield-feedback yield-feedback-error">{errorText}</div>}
        </section>
      )}

      {prediction && (
        <section className="yield-results">
          <div className="yield-card">
            <h2>Yield Forecast</h2>
            <div className="yield-kpis">
              <article>
                <span>Predicted Yield</span>
                <strong>{prediction.predicted_yield}</strong>
              </article>
              <article>
                <span>Estimated Production</span>
                <strong>{prediction.estimated_production}</strong>
              </article>
              <article>
                <span>Performance Index</span>
                <strong>{prediction.performance_index}%</strong>
              </article>
              <article>
                <span>Rating</span>
                <strong className={`badge-${prediction.performance_rating}`}>{prediction.performance_rating}</strong>
              </article>
            </div>
          </div>

          {agentPlan && (
            <div className="yield-card">
              <h2>Agentic AI Plan</h2>
              <div className="agent-summary-box">
                <h3>{userPlan.title}</h3>
                <p>{userPlan.intro}</p>
                <div className="farmer-plan-grid">
                  <article>
                    <h4>{userPlan.todayTitle}</h4>
                    <ul>
                      {(userPlan.todayItems || []).map((item, idx) => (
                        <li key={`today-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  </article>
                  <article>
                    <h4>{userPlan.weekTitle}</h4>
                    <ul>
                      {(userPlan.weekItems || []).map((item, idx) => (
                        <li key={`week-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  </article>
                  <article>
                    <h4>{userPlan.monthTitle}</h4>
                    <ul>
                      {(userPlan.monthItems || []).map((item, idx) => (
                        <li key={`month-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  </article>
                  <article>
                    <h4>{userPlan.riskTitle}</h4>
                    <ul>
                      {(userPlan.riskItems || []).map((item, idx) => (
                        <li key={`risk-${idx}`}>{item}</li>
                      ))}
                    </ul>
                  </article>
                </div>
                {!showFullPlan && <p className="tech-summary-text">{planSummary || 'Execution summary unavailable.'}</p>}
                <button
                  type="button"
                  className="plan-toggle-btn"
                  onClick={() => setShowFullPlan((prev) => !prev)}
                >
                  {showFullPlan ? userPlan.lessLabel : userPlan.moreLabel}
                </button>
              </div>

              {showFullPlan && (
                <>
                  <div className="agent-trace">
                    {agentPlan.orchestration_trace?.map((trace) => (
                      <div key={trace.agent}>
                        <span>{trace.agent}</span>
                        <p>{trace.detail}</p>
                      </div>
                    ))}
                  </div>

                  <div className="plan-columns">
                    <article>
                      <h3>Rule Actions</h3>
                      <ul>
                        {(agentPlan.rule_based_actions || []).map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </article>
                    <article>
                      <h3>AI Execution Plan</h3>
                      <pre>{agentPlan.ai_execution_plan}</pre>
                    </article>
                  </div>
                </>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default AgenticYield;
