import { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { normalizeRole } from '../../utils/roleRouting';
import { getSDGDashboardData } from '../../services/api';

const SDG_GOALS = [
  {
    id: 'sdg2',
    number: 2,
    title: 'Zero Hunger',
    theme: 'Food Security & Productivity',
    color: 'from-yellow-400 via-amber-400 to-orange-400',
    score: 78,
    actions: [
      { label: 'Run Crop Yield AI', path: '/agentic-yield' },
      { label: 'View Live Prices', path: '/live-price' },
    ],
    highlights: ['Yield planning active', 'Market-aware selling decisions'],
  },
  {
    id: 'sdg8',
    number: 8,
    title: 'Decent Work & Economic Growth',
    theme: 'Farmer Income & Rural Jobs',
    color: 'from-red-400 via-rose-500 to-pink-500',
    score: 71,
    actions: [
      { label: 'Open Price Predictor', path: '/prediction' },
      { label: 'Manage Buyers', path: '/buyers' },
    ],
    highlights: ['Improved margin planning', 'More predictable demand matching'],
  },
  {
    id: 'sdg12',
    number: 12,
    title: 'Responsible Consumption & Production',
    theme: 'Storage, Quality & Waste Reduction',
    color: 'from-amber-500 via-lime-500 to-emerald-500',
    score: 74,
    actions: [
      { label: 'Optimize Storage', path: '/storage' },
      { label: 'Check Quality', path: '/quality-detector' },
    ],
    highlights: ['Lower post-harvest losses', 'Better quality-based pricing'],
  },
  {
    id: 'sdg13',
    number: 13,
    title: 'Climate Action',
    theme: 'Risk Response & Adaptation',
    color: 'from-cyan-400 via-sky-500 to-blue-600',
    score: 69,
    actions: [
      { label: 'Open Weather Center', path: '/weather-center' },
      { label: 'Get AI Advisory', path: '/farming-advisor' },
    ],
    highlights: ['Weather risk monitoring', 'Adaptive crop guidance'],
  },
  {
    id: 'sdg15',
    number: 15,
    title: 'Life on Land',
    theme: 'Soil Health & Ecosystem Resilience',
    color: 'from-emerald-500 via-teal-500 to-green-600',
    score: 76,
    actions: [
      { label: 'Use Soil AI', path: '/soil-advisor' },
      { label: 'Open Prediction', path: '/prediction' },
    ],
    highlights: ['Soil-driven crop recommendations', 'Sustainable farm planning'],
  },
];

const ROLE_MESSAGE = {
  farmer: 'Farmer focus: crop timing, storage, and climate-safe decisions.',
  buyer: 'Buyer focus: demand planning, quality consistency, and reduced waste.',
  transporter: 'Transport focus: route reliability and lower climate disruption risk.',
  store: 'Store focus: warehouse efficiency, quality retention, and food-loss reduction.',
  admin: 'Admin focus: ecosystem-wide SDG performance and intervention planning.',
};

const ImpactBar = ({ value }) => (
  <div className="h-2.5 w-full rounded-full bg-white/30">
    <div
      className="h-full rounded-full bg-white"
      style={{ width: `${Math.max(0, Math.min(100, Number(value) || 0))}%` }}
    />
  </div>
);

const SDG = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const role = normalizeRole(user?.role || user?.userType || 'farmer');
  const [goals, setGoals] = useState(SDG_GOALS);
  const [overallScore, setOverallScore] = useState(null);
  const [roleMessage, setRoleMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    const loadSDGData = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await getSDGDashboardData(role);
        const payload = response?.data || {};

        if (!mounted) return;

        const goalMap = new Map((payload.goals || []).map((item) => [item.id, item]));
        const mergedGoals = SDG_GOALS.map((goal) => {
          const live = goalMap.get(goal.id);
          if (!live) return goal;
          return {
            ...goal,
            score: typeof live.score === 'number' ? live.score : goal.score,
            highlights: Array.isArray(live.highlights) && live.highlights.length ? live.highlights : goal.highlights,
            theme: live.theme || goal.theme,
            title: live.title || goal.title,
          };
        });

        setGoals(mergedGoals);
        setOverallScore(
          typeof payload.overall_score === 'number'
            ? payload.overall_score
            : null
        );
        setRoleMessage(payload.role_message || '');
      } catch (err) {
        if (!mounted) return;
        setGoals(SDG_GOALS);
        setError(err?.response?.data?.detail || 'Live SDG data unavailable, showing baseline impact view.');
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadSDGData();

    return () => {
      mounted = false;
    };
  }, [role]);

  const overallImpact = useMemo(() => {
    if (typeof overallScore === 'number') return overallScore;
    const total = goals.reduce((sum, goal) => sum + goal.score, 0);
    return Math.round(total / goals.length);
  }, [goals, overallScore]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <section className="rounded-3xl bg-gradient-to-r from-emerald-900 via-teal-800 to-cyan-800 text-white p-6 sm:p-8 shadow-2xl">
        <p className="text-xs sm:text-sm uppercase tracking-widest text-emerald-100">Sustainable Agriculture Mission</p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-bold">SDG Impact Center</h1>
        <p className="mt-3 text-emerald-50/90 max-w-3xl">
          Is panel me aap dekh sakte ho ki platform ke tools ka use karke SDG goals par kya measurable impact ban raha hai.
          Daily actions ko SDG-aligned decisions me convert karo.
        </p>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white/15 border border-white/20 p-4">
            <p className="text-xs uppercase tracking-wide text-emerald-100">Overall SDG Score</p>
            <p className="mt-2 text-3xl font-bold">{overallImpact}%</p>
            <p className="mt-2 text-sm text-emerald-100">Composite impact from core agriculture workflows</p>
          </div>
          <div className="rounded-2xl bg-white/15 border border-white/20 p-4 md:col-span-2">
            <p className="text-xs uppercase tracking-wide text-emerald-100">Role Lens</p>
            <p className="mt-2 text-lg font-semibold">{role.toUpperCase()}</p>
            <p className="mt-1 text-sm text-emerald-100">{roleMessage || ROLE_MESSAGE[role] || ROLE_MESSAGE.farmer}</p>
          </div>
        </div>
        {loading && (
          <p className="mt-4 text-sm text-emerald-100">Loading live SDG metrics...</p>
        )}
        {error && (
          <p className="mt-4 text-sm text-amber-100">{error}</p>
        )}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
        {goals.map((goal) => (
          <article
            key={goal.id}
            className={`rounded-3xl p-[1px] bg-gradient-to-br ${goal.color} shadow-lg`}
          >
            <div className="h-full rounded-3xl bg-white p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-500">SDG {goal.number}</p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">{goal.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">{goal.theme}</p>
                </div>
                <div className="rounded-full bg-slate-900 text-white px-3 py-1 text-sm font-semibold">{goal.score}%</div>
              </div>

              <div className="mt-4">
                <ImpactBar value={goal.score} />
              </div>

              <div className="mt-4 space-y-2">
                {goal.highlights.map((item) => (
                  <p key={item} className="text-sm text-slate-700">• {item}</p>
                ))}
              </div>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {goal.actions.map((action) => (
                  <button
                    key={action.path}
                    type="button"
                    onClick={() => navigate(action.path)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 transition-colors"
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
};

export default SDG;
