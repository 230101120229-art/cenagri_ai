import { useContext, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import {
  FEATURE_SECTIONS,
  getVisibleFeaturesForRole,
  normalizeRole,
} from '../../config/featureCatalog';

const FAVORITES_STORAGE_KEY = 'featureHubFavorites';

const FeatureHub = () => {
  const [query, setQuery] = useState('');
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const role = normalizeRole(user?.role || user?.userType);

  const [favorites, setFavorites] = useState(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const normalized = query.trim().toLowerCase();

  const visibleFeatures = useMemo(() => getVisibleFeaturesForRole(role), [role]);

  const persistFavorites = (next) => {
    setFavorites(next);
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
  };

  const toggleFavorite = (featureId) => {
    if (favorites.includes(featureId)) {
      persistFavorites(favorites.filter((id) => id !== featureId));
      return;
    }
    persistFavorites([...favorites, featureId]);
  };

  const favoriteItems = useMemo(
    () => visibleFeatures.filter((feature) => favorites.includes(feature.id)),
    [favorites, visibleFeatures]
  );

  const filteredGroups = useMemo(() => {
    const source = normalized
      ? visibleFeatures.filter((item) => {
          const haystack = `${item.name} ${item.description}`.toLowerCase();
          return haystack.includes(normalized);
        })
      : visibleFeatures;

    return FEATURE_SECTIONS.map((section) => ({
      ...section,
      items: source.filter((item) => item.section === section.key),
    })).filter((section) => section.items.length > 0);
  }, [normalized, visibleFeatures]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <section className="rounded-3xl bg-gradient-to-r from-slate-900 via-teal-900 to-emerald-900 text-white p-6 sm:p-8 shadow-2xl">
        <p className="text-xs sm:text-sm uppercase tracking-widest text-cyan-100">AI Farmer Workflow</p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-bold">Feature Hub</h1>
        <p className="mt-3 text-slate-100/90 max-w-2xl">
          Sabhi major tools ek hi jagah. Search karo, pin karo, open karo, aur daily workflow fast banao.
        </p>
        <p className="mt-2 text-cyan-100 text-sm">Current role view: {role}</p>

        <div className="mt-6">
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search features (e.g. soil, weather, quality)"
            className="w-full max-w-xl rounded-xl border border-white/30 bg-white/10 px-4 py-3 text-sm sm:text-base placeholder:text-cyan-100 focus:outline-none focus:ring-2 focus:ring-white"
          />
        </div>
      </section>

      {filteredGroups.length === 0 && (
        <section className="bg-white/90 backdrop-blur rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
          <p className="text-slate-700">No feature matched your search.</p>
        </section>
      )}

      {favoriteItems.length > 0 && !normalized && (
        <section className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Pinned Tools</h2>
            <p className="text-slate-600 text-sm sm:text-base">Your saved favorites for quick access.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {favoriteItems.map((item) => (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="text-left rounded-2xl border border-cyan-200 bg-cyan-50 p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-2xl" aria-hidden="true">{item.icon}</span>
                  <span className="text-xs font-medium px-2 py-1 rounded-full bg-cyan-200 text-cyan-900">Pinned</span>
                </div>
                <h3 className="mt-3 text-lg font-semibold text-slate-900">{item.name}</h3>
                <p className="mt-1 text-sm text-slate-700">{item.description}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {filteredGroups.map((group) => (
        <section key={group.key} className="space-y-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{group.title}</h2>
            <p className="text-slate-600 text-sm sm:text-base">{group.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {group.items.map((item) => (
              <div
                key={item.path}
                role="button"
                tabIndex={0}
                onClick={() => navigate(item.path)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && navigate(item.path)}
                className="cursor-pointer text-left rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-2xl" aria-hidden="true">{item.icon}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleFavorite(item.id);
                      }}
                      className="text-xs font-medium px-2 py-1 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                    >
                      {favorites.includes(item.id) ? 'Unpin' : 'Pin'}
                    </button>
                    <span className="text-xs font-medium px-2 py-1 rounded-full bg-emerald-50 text-emerald-700">Open</span>
                  </div>
                </div>
                <h3 className="mt-3 text-lg font-semibold text-slate-900">{item.name}</h3>
                <p className="mt-1 text-sm text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

export default FeatureHub;