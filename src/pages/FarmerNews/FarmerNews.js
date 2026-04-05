import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { getPersonalizedFarmerNews } from '../../services/api';
import './FarmerNews.css';

const DEFAULT_LOCATION = 'India';
const YOUTUBE_FALLBACK_SEARCH_TERMS = [
  'kisan news',
  'mandi bhav today',
  'weather farming india',
  'crop advisory india',
  'agriculture technology india',
  'pm kisan yojana update',
];

const defaultInterestsByRole = {
  farmer: 'crop,irrigation,subsidy,mandi',
  buyer: 'mandi,quality,price,supply',
  local_buyer: 'local market,fresh produce,district mandi',
  worker: 'farm labour,harvest,mechanization',
  equipment_owner: 'tractor,machinery,implements,rental',
  transporter: 'logistics,cold chain,transport',
  store: 'warehouse,storage,inventory,post-harvest',
  admin: 'policy,agriculture scheme,food security',
};

const formatDateText = (value) => {
  const parsed = Date.parse(value || '');
  if (!Number.isFinite(parsed)) {
    return value || 'Latest update';
  }
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(parsed));
};

const extractYoutubeEmbedUrl = (item) => {
  const direct = String(item?.video_embed_url || '').trim();
  if (direct) {
    return direct
      .replace('https://www.youtube.com/embed/', 'https://www.youtube-nocookie.com/embed/')
      .replace('http://www.youtube.com/embed/', 'https://www.youtube-nocookie.com/embed/');
  }

  const sourceProvider = String(item?.source_provider || '').toLowerCase();
  if (sourceProvider !== 'youtube') return '';

  const link = String(item?.link || '').trim();
  if (!link) return '';

  const match = link.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
  if (match?.[1]) return `https://www.youtube-nocookie.com/embed/${match[1]}?rel=0&modestbranding=1&playsinline=1`;

  const shortMatch = link.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);
  if (shortMatch?.[1]) return `https://www.youtube-nocookie.com/embed/${shortMatch[1]}?rel=0&modestbranding=1&playsinline=1`;

  return '';
};

const buildYoutubeSearchFallbacks = ({ searchQuery, interests, role }) => {
  const directTerms = String(interests || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 4)
    .map((term) => `${term} farming`);

  const roleHint = role === 'buyer'
    ? ['mandi trend india', 'agri market update']
    : role === 'store'
      ? ['warehouse farming india', 'post harvest india']
      : role === 'transporter'
        ? ['farm logistics india', 'cold chain india']
        : ['farmer update india', 'crop planning india'];

  const seeds = [
    String(searchQuery || '').trim(),
    ...directTerms,
    ...roleHint,
    ...YOUTUBE_FALLBACK_SEARCH_TERMS,
  ];

  const unique = [];
  const seen = new Set();
  seeds.forEach((term) => {
    const normalized = term.trim().toLowerCase();
    if (!normalized || seen.has(normalized)) return;
    seen.add(normalized);
    unique.push(term.trim());
  });

  return unique;
};

const FarmerNews = () => {
  const { user } = useContext(AuthContext);
  const role = String(user?.role || 'farmer').trim().toLowerCase();
  const userKey = String(user?.email || user?.id || role || 'guest').toLowerCase();

  const [location] = useState(user?.location || DEFAULT_LOCATION);
  const [language] = useState('en');
  const [interests] = useState(defaultInterestsByRole[role] || defaultInterestsByRole.farmer);
  const [searchQuery, setSearchQuery] = useState('');
  const limit = 12;
  const [feedView, setFeedView] = useState('all');
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [hasLoadedFeed, setHasLoadedFeed] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [newsItems, setNewsItems] = useState([]);
  const [profileTerms, setProfileTerms] = useState([]);
  const [aiMeta, setAiMeta] = useState({
    enabled: false,
    source: 'disabled',
    summary: '',
    farmer_action: '',
    hot_topics: [],
  });
  const [aggregationMeta, setAggregationMeta] = useState({
    youtube_count: 0,
    youtube_configured: false,
    youtube_used: false,
    google_news_count: 0,
    agri_rss_count: 0,
    merged_count: 0,
    mode: 'fallback',
    search_query: '',
    nearby_only: false,
  });
  const [learningProfile, setLearningProfile] = useState({
    clicked_topics: {},
    clicked_terms: {},
    clicks: 0,
  });
  const [failedImageMap, setFailedImageMap] = useState({});
  const loadMoreRef = useRef(null);
  const paginationInFlightRef = useRef(false);
  const lastRequestedOffsetRef = useRef(-1);

  const topScore = useMemo(() => {
    if (!newsItems.length) return 0;
    return Math.max(...newsItems.map((item) => Number(item?.recommendation_score || 0)));
  }, [newsItems]);

  const videoItems = useMemo(
    () => newsItems.filter((item) => String(item?.source_provider || '').toLowerCase() === 'youtube'),
    [newsItems]
  );

  const articleItems = useMemo(
    () => newsItems.filter((item) => String(item?.source_provider || '').toLowerCase() !== 'youtube'),
    [newsItems]
  );

  const visibleItems = useMemo(() => {
    if (feedView === 'videos') return videoItems;
    if (feedView === 'articles') return articleItems;
    return newsItems;
  }, [feedView, videoItems, articleItems, newsItems]);

  const shouldShowYoutubeMissingWarning = useMemo(() => {
    if (!hasLoadedFeed || loading) return false;
    if (!aggregationMeta?.youtube_configured) return true;
    return feedView === 'videos' && videoItems.length === 0 && newsItems.length === 0;
  }, [aggregationMeta?.youtube_configured, feedView, hasLoadedFeed, loading, newsItems.length, videoItems.length]);

  const shouldShowYoutubeNoMatchWarning = useMemo(() => {
    if (!hasLoadedFeed || loading) return false;
    if (!aggregationMeta?.youtube_configured) return false;
    if (feedView !== 'videos') return false;
    const backendYoutubeCount = Number(aggregationMeta?.youtube_count || 0);
    if (backendYoutubeCount > 0) return false;
    if (hasMore || loadingMore) return false;
    return videoItems.length === 0 && articleItems.length > 0;
  }, [
    aggregationMeta?.youtube_configured,
    aggregationMeta?.youtube_count,
    articleItems.length,
    feedView,
    hasLoadedFeed,
    hasMore,
    loading,
    loadingMore,
    videoItems.length,
  ]);

  const learningStorageKey = useMemo(() => `farmer_news_learning_${userKey}`, [userKey]);

  const learnedInterestTerms = useMemo(() => {
    const topicTerms = Object.entries(learningProfile?.clicked_topics || {})
      .sort((a, b) => Number(b[1] || 0) - Number(a[1] || 0))
      .slice(0, 4)
      .map(([topic]) => String(topic || '').toLowerCase());
    const tokenTerms = Object.entries(learningProfile?.clicked_terms || {})
      .sort((a, b) => Number(b[1] || 0) - Number(a[1] || 0))
      .slice(0, 6)
      .map(([term]) => String(term || '').toLowerCase());

    return Array.from(new Set([...topicTerms, ...tokenTerms])).filter(Boolean);
  }, [learningProfile]);

  const effectiveInterests = useMemo(() => {
    const raw = `${interests || ''},${learnedInterestTerms.join(',')}`;
    const tokens = raw
      .split(',')
      .map((item) => String(item || '').trim().toLowerCase())
      .filter(Boolean);
    return Array.from(new Set(tokens)).slice(0, 18).join(',');
  }, [interests, learnedInterestTerms]);

  const digestLines = useMemo(() => {
    const topItems = newsItems.slice(0, 5);
    return topItems.map((item, index) => {
      const source = String(item?.source || 'News').trim();
      const title = String(item?.title || 'Update').trim();
      const priority = String(item?.ai_priority || 'low').toUpperCase();
      return `${index + 1}. [${priority}] ${title} (${source})`;
    });
  }, [newsItems]);

  const digestText = useMemo(() => {
    const lines = [
      'Kisan Daily Digest',
      `Location: ${location || 'India'}`,
      `Search: ${searchQuery || 'none'}`,
      `AI Summary: ${aiMeta?.summary || 'N/A'}`,
      '',
      ...digestLines,
    ];
    return lines.join('\n');
  }, [aiMeta?.summary, digestLines, location, searchQuery]);

  const updateLearningFromArticle = (item) => {
    const topic = String(item?.ai_category || 'general').toLowerCase();
    const tokens = String(item?.title || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((token) => token.length > 3)
      .slice(0, 8);

    setLearningProfile((prev) => {
      const next = {
        clicked_topics: { ...(prev?.clicked_topics || {}) },
        clicked_terms: { ...(prev?.clicked_terms || {}) },
        clicks: Number(prev?.clicks || 0) + 1,
      };
      next.clicked_topics[topic] = Number(next.clicked_topics[topic] || 0) + 1;
      tokens.forEach((token) => {
        next.clicked_terms[token] = Number(next.clicked_terms[token] || 0) + 1;
      });

      try {
        localStorage.setItem(learningStorageKey, JSON.stringify(next));
      } catch (_err) {
        // ignore local storage failures
      }
      return next;
    });
  };

  const copyDigest = async () => {
    try {
      await navigator.clipboard.writeText(digestText);
    } catch (_err) {
      // ignore copy errors
    }
  };

  const shareDigestWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(digestText)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const downloadDigest = () => {
    const blob = new Blob([digestText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kisan-digest-${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 500);
  };

  const fetchNews = useCallback(async ({ reset = false, nextOffset = 0, overrideSearch, overrideFeedTab } = {}) => {
    const requestedSearch = typeof overrideSearch === 'string' ? overrideSearch : searchQuery;
    const requestedFeedTab = typeof overrideFeedTab === 'string' ? overrideFeedTab : feedView;

    if (reset) {
      setLoading(true);
      setErrorText('');
    } else {
      setLoadingMore(true);
    }

    try {
      const makeNewsRequest = async ({ targetLocation, targetSearch, targetOffset, targetFeedTab }) => getPersonalizedFarmerNews(targetLocation, {
        language,
        limit,
        offset: targetOffset,
        interests: effectiveInterests,
        search: targetSearch,
        role,
        feedTab: targetFeedTab,
      });

      const response = await makeNewsRequest({
        targetLocation: location,
        targetSearch: requestedSearch,
        targetOffset: nextOffset,
        targetFeedTab: requestedFeedTab,
      });

      const payload = response?.data || {};
      let incoming = payload.updates || [];
      let finalPayload = payload;
      let resolvedSearchQuery = String(requestedSearch || '').trim();
      const shouldPrioritizeYoutube = reset && requestedFeedTab === 'videos';

      if (shouldPrioritizeYoutube) {
        const youtubeConfigured = Boolean(finalPayload?.aggregation_meta?.youtube_configured);
        const youtubeCount = Number(finalPayload?.aggregation_meta?.youtube_count || 0);

        if (youtubeConfigured && youtubeCount === 0) {
          const fallbackSearches = buildYoutubeSearchFallbacks({
            searchQuery,
            interests: effectiveInterests,
            role,
          }).slice(0, 3);

          for (let index = 0; index < fallbackSearches.length; index += 1) {
            const candidate = fallbackSearches[index];
            if (!candidate || candidate.toLowerCase() === resolvedSearchQuery.toLowerCase()) {
              continue;
            }

            const fallbackResponse = await makeNewsRequest({
              targetLocation: location,
              targetSearch: candidate,
              targetOffset: 0,
                targetFeedTab: requestedFeedTab,
            });
            const fallbackPayload = fallbackResponse?.data || {};
            const fallbackItems = fallbackPayload?.updates || [];
            const fallbackYoutubeCount = Number(fallbackPayload?.aggregation_meta?.youtube_count || 0);
            const hasYoutubeItems = fallbackItems.some(
              (item) => String(item?.source_provider || '').toLowerCase() === 'youtube'
            );

            if (fallbackYoutubeCount > 0 || hasYoutubeItems) {
              finalPayload = fallbackPayload;
              incoming = fallbackItems;
              resolvedSearchQuery = candidate;
              break;
            }
          }
        }
      }

      if (reset && incoming.length === 0) {
        if (requestedFeedTab === 'videos') {
          const allFeedResponse = await makeNewsRequest({
            targetLocation: location,
            targetSearch: requestedSearch,
            targetOffset: 0,
            targetFeedTab: 'all',
          });
          const allFeedPayload = allFeedResponse?.data || {};
          const allFeedItems = allFeedPayload?.updates || [];
          if (allFeedItems.length > 0) {
            finalPayload = allFeedPayload;
            incoming = allFeedItems;
            setFeedView('all');
          }
        }

        const fallbackResponse = await makeNewsRequest({
          targetLocation: DEFAULT_LOCATION,
          targetSearch: '',
          targetOffset: 0,
          targetFeedTab: requestedFeedTab,
        });
        const fallbackPayload = fallbackResponse?.data || payload;

        if (shouldPrioritizeYoutube && Boolean(finalPayload?.aggregation_meta?.youtube_configured) && Number(fallbackPayload?.aggregation_meta?.youtube_count || 0) === 0) {
          const locationFallbackSearches = buildYoutubeSearchFallbacks({
            searchQuery,
            interests: effectiveInterests,
            role,
          }).slice(0, 3);

          for (let index = 0; index < locationFallbackSearches.length; index += 1) {
            const candidate = locationFallbackSearches[index];
            const queryOnDefaultLocation = await makeNewsRequest({
              targetLocation: DEFAULT_LOCATION,
              targetSearch: candidate,
              targetOffset: 0,
              targetFeedTab: requestedFeedTab,
            });
            const queryPayload = queryOnDefaultLocation?.data || fallbackPayload;
            const queryItems = queryPayload?.updates || [];
            const queryYoutubeCount = Number(queryPayload?.aggregation_meta?.youtube_count || 0);
            const hasYoutubeItems = queryItems.some(
              (item) => String(item?.source_provider || '').toLowerCase() === 'youtube'
            );
            if (queryYoutubeCount > 0 || hasYoutubeItems) {
              finalPayload = queryPayload;
              incoming = queryItems;
              resolvedSearchQuery = candidate;
              break;
            }
          }
        }

        if (incoming.length === 0) {
          finalPayload = fallbackPayload;
          incoming = fallbackPayload.updates || [];
          resolvedSearchQuery = '';
        }
      }

      if (reset && resolvedSearchQuery !== String(searchQuery || '').trim()) {
        setSearchQuery(resolvedSearchQuery);
      }

      if (reset) {
        setFailedImageMap({});
        setNewsItems(incoming);

        if (requestedFeedTab === 'videos') {
          const hasYoutubeItems = incoming.some(
            (item) => String(item?.source_provider || '').toLowerCase() === 'youtube'
          );
          if (!hasYoutubeItems && incoming.length > 0) {
            setFeedView('all');
          }
        }
      } else {
        setNewsItems((prev) => {
          const seen = new Set(prev.map((item) => `${item?.source_provider || ''}::${item?.link || item?.title || ''}`));
          const dedupedIncoming = incoming.filter(
            (item) => !seen.has(`${item?.source_provider || ''}::${item?.link || item?.title || ''}`)
          );
          return [...prev, ...dedupedIncoming];
        });
      }

      setProfileTerms(finalPayload.profile_terms || []);
      setAggregationMeta(finalPayload.aggregation_meta || {
        youtube_count: 0,
        youtube_configured: false,
        youtube_used: false,
        google_news_count: 0,
        agri_rss_count: 0,
        merged_count: 0,
        mode: 'fallback',
        search_query: '',
        nearby_only: false,
      });
      setHasMore(Boolean(finalPayload?.aggregation_meta?.has_more));
      setOffset(nextOffset);
      setAiMeta(finalPayload.ai_meta || {
        enabled: false,
        source: 'disabled',
        summary: '',
        farmer_action: '',
        hot_topics: [],
      });
    } catch (error) {
      setErrorText(error?.response?.data?.detail || 'Live farmer news fetch failed. Please retry.');
      if (reset) {
        setFailedImageMap({});
        setNewsItems([]);
        setProfileTerms([]);
      }
      setAiMeta({
        enabled: false,
        source: 'disabled',
        summary: '',
        farmer_action: '',
        hot_topics: [],
      });
      setAggregationMeta({
        youtube_count: 0,
        youtube_configured: false,
        youtube_used: false,
        google_news_count: 0,
        agri_rss_count: 0,
        merged_count: 0,
        mode: 'fallback',
        search_query: '',
        nearby_only: false,
      });
      setHasMore(false);
    } finally {
      if (reset) {
        setLoading(false);
      } else {
        setLoadingMore(false);
      }
      setHasLoadedFeed(true);
    }
  }, [effectiveInterests, feedView, language, limit, location, role, searchQuery]);

  const loadNews = useCallback(() => {
    paginationInFlightRef.current = false;
    lastRequestedOffsetRef.current = -1;
    setOffset(0);
    setHasMore(false);
    return fetchNews({ reset: true, nextOffset: 0 });
  }, [fetchNews]);

  const loadNextPage = useCallback(() => {
    if (loading || loadingMore || !hasMore || paginationInFlightRef.current) return;

    const nextOffset = offset + limit;
    if (lastRequestedOffsetRef.current === nextOffset) return;

    paginationInFlightRef.current = true;
    lastRequestedOffsetRef.current = nextOffset;

    return fetchNews({ reset: false, nextOffset })
      .catch(() => {
        lastRequestedOffsetRef.current = -1;
      })
      .finally(() => {
        paginationInFlightRef.current = false;
      });
  }, [fetchNews, hasMore, limit, loading, loadingMore, offset]);

  const loadRecommendedVideos = useCallback(() => {
    setFeedView('videos');
    setOffset(0);
    setHasMore(false);
    setSearchQuery('kisan mandi update');
    return fetchNews({ reset: true, nextOffset: 0, overrideSearch: 'kisan mandi update' });
  }, [fetchNews]);

  const loadAllNews = useCallback(() => {
    setFeedView('all');
    setOffset(0);
    setHasMore(false);
    return fetchNews({ reset: true, nextOffset: 0, overrideFeedTab: 'all' });
  }, [fetchNews]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(learningStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setLearningProfile({
            clicked_topics: parsed.clicked_topics || {},
            clicked_terms: parsed.clicked_terms || {},
            clicks: Number(parsed.clicks || 0),
          });
        }
      }
    } catch (_err) {
      // ignore storage read errors
    }

    loadNews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target) return undefined;
    if (loading || loadingMore || !hasMore) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadNextPage();
        }
      },
      { root: null, rootMargin: '220px 0px', threshold: 0.1 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, loadNextPage, loading, loadingMore]);

  useEffect(() => {
    if (loading || loadingMore || !hasMore) return undefined;

    const onScroll = () => {
      const scrolled = window.innerHeight + window.scrollY;
      const threshold = document.documentElement.scrollHeight - 220;
      if (scrolled >= threshold) {
        loadNextPage();
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [hasMore, loadNextPage, loading, loadingMore]);

  useEffect(() => {
    if (loading || loadingMore || !hasMore) return;

    const pageHeight = document.documentElement.scrollHeight;
    const viewportHeight = window.innerHeight;

    // If content height is too short for scrolling, auto-fetch next page.
    if (pageHeight <= viewportHeight + 120) {
      loadNextPage();
    }
  }, [hasMore, loadNextPage, loading, loadingMore, visibleItems.length]);

  return (
    <div className="farmer-news-page">
      <section className="farmer-news-hero">
        <div>
          <p className="farmer-news-kicker">Live Agriculture Feed</p>
          <h1>Kisan News Intelligence</h1>
          <p>
            Live kisan updates with simple personalized ranking based on aapki location aur interests.
          </p>
        </div>
        <div className="farmer-news-scorebox">
          <span>Top Recommendation Score</span>
          <strong>{topScore ? `${Math.round(topScore * 100)}%` : '--'}</strong>
          <small>{newsItems.length} live articles</small>
        </div>
      </section>

      <section className="farmer-news-quickstats">
        <span>{newsItems.length} updates</span>
        <span>Videos: {videoItems.length}</span>
        <span>Articles: {articleItems.length}</span>
        <span>Mode: {aggregationMeta?.mode || 'fallback'}</span>
      </section>

      <section className="farmer-news-view-toggle" aria-label="News feed type toggle">
        <button
          type="button"
          className={feedView === 'all' ? 'active' : ''}
          onClick={() => setFeedView('all')}
        >
          All ({newsItems.length})
        </button>
        <button
          type="button"
          className={feedView === 'videos' ? 'active' : ''}
          onClick={() => setFeedView('videos')}
        >
          Videos ({videoItems.length})
        </button>
        <button
          type="button"
          className={feedView === 'articles' ? 'active' : ''}
          onClick={() => setFeedView('articles')}
        >
          Articles ({articleItems.length})
        </button>
      </section>

      {shouldShowYoutubeMissingWarning && !aggregationMeta?.youtube_configured ? (
        <div className="farmer-news-warning">
          YouTube video feed off hai: backend me <b>YOUTUBE_API_KEY</b> set karo, phir refresh karo.
        </div>
      ) : shouldShowYoutubeNoMatchWarning ? (
          <div className="farmer-news-warning farmer-news-warning--action">
          <span>Is query me abhi videos nahi mile, lekin latest articles available hain.</span>
            <button type="button" onClick={loadAllNews}>All News dikhao</button>
        </div>
      ) : null}

      <section className="farmer-news-controls">
        <div className="farmer-news-controls-main">
          <label>
            Search
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="wheat subsidy pune mandi"
            />
          </label>

          <button className="farmer-news-refresh" disabled={loading} onClick={loadNews}>
            {loading ? 'Refreshing...' : 'Refresh Live Feed'}
          </button>
        </div>

      </section>

      <details className="farmer-news-insights">
        <summary>AI Insights and Daily Digest</summary>

        {profileTerms.length > 0 && (
          <section className="farmer-news-profile">
            <h3>Personalized Profile Terms</h3>
            <div className="farmer-news-chips">
              {profileTerms.map((term) => (
                <span key={term}>{term}</span>
              ))}
            </div>
          </section>
        )}

        {(aiMeta?.summary || aiMeta?.farmer_action) && (
          <section className="farmer-news-ai-summary">
            <div>
              <h3>AI News Intelligence</h3>
              <p>{aiMeta?.summary || 'AI summary unavailable.'}</p>
              <small>
                Source: {aiMeta?.source || 'fallback'}
                {aiMeta?.enabled ? ' | live ai on' : ' | heuristic mode'}
              </small>
            </div>
            <div>
              <h4>Recommended Action</h4>
              <p>{aiMeta?.farmer_action || 'Track high-priority updates and act based on location risk.'}</p>
              <div className="farmer-news-hot-topics">
                {(aiMeta?.hot_topics || []).map((topic) => (
                  <span key={topic}>{topic}</span>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="farmer-news-aggregation-meta">
          <span>YouTube: {aggregationMeta?.youtube_count || 0}</span>
          <span>Google RSS: {aggregationMeta?.google_news_count || 0}</span>
          <span>Agri RSS: {aggregationMeta?.agri_rss_count || 0}</span>
          <span>Merged: {aggregationMeta?.merged_count || 0}</span>
          <span>Learning Clicks: {learningProfile?.clicks || 0}</span>
        </section>

        {digestLines.length > 0 && (
          <section className="farmer-news-digest">
            <h3>Kisan Daily Digest</h3>
            <div className="farmer-news-digest-list">
              {digestLines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
            <div className="farmer-news-digest-actions">
              <button type="button" onClick={copyDigest}>Copy Digest</button>
              <button type="button" onClick={shareDigestWhatsApp}>Share WhatsApp</button>
              <button type="button" onClick={downloadDigest}>Download TXT</button>
            </div>
          </section>
        )}
      </details>

      {errorText ? <div className="farmer-news-error">{errorText}</div> : null}

      <section className="farmer-news-grid">
        {visibleItems.map((item, index) => {
          const cardKey = `${item?.link || 'news'}-${index}`;
          const score = Number(item?.recommendation_score || 0);
          const scorePercent = Math.round(score * 100);
          const reasons = Array.isArray(item?.recommendation_reasons)
            ? item.recommendation_reasons.join(' | ')
            : 'general agriculture relevance';
          const compactReasons = reasons.split(' | ').slice(0, 2).join(' | ');
          const aiCategory = String(item?.ai_category || 'General');
          const aiPriority = String(item?.ai_priority || 'low').toLowerCase();
          const aiWhy = String(item?.ai_why || 'General agriculture relevance');
          const imageUrl = String(item?.image_url || '').trim();
          const youtubeEmbedUrl = extractYoutubeEmbedUrl(item);
          const canShowImage = Boolean(imageUrl) && !failedImageMap[cardKey];
          const fallbackLabel = String(item?.source || aiCategory || 'Kisan News').slice(0, 24);

          return (
            <article className="farmer-news-card" key={cardKey}>
              <div className="farmer-news-image">
                {youtubeEmbedUrl ? (
                  <iframe
                    src={youtubeEmbedUrl}
                    title={item?.title || 'YouTube video'}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : canShowImage ? (
                  <img
                    src={imageUrl}
                    alt={item?.title || 'News image'}
                    loading="lazy"
                    onError={() => {
                      setFailedImageMap((prev) => ({ ...prev, [cardKey]: true }));
                    }}
                  />
                ) : (
                  <div className="farmer-news-image-fallback" aria-label="News image placeholder">
                    <span className="farmer-news-image-fallback-icon">🌾</span>
                    <span className="farmer-news-image-fallback-text">{fallbackLabel}</span>
                  </div>
                )}
              </div>
              <div className="farmer-news-meta">
                <span>{item?.source || 'Google News'}</span>
                <span>{formatDateText(item?.published_at)}</span>
              </div>
              <div className="farmer-news-signals">
                <span className="farmer-news-category">{aiCategory}</span>
                <span className={`farmer-news-priority ${aiPriority}`}>{aiPriority} priority</span>
              </div>
              <h4>{item?.title || 'Untitled update'}</h4>
              <p>{compactReasons}</p>
              <p className="farmer-news-why">{aiWhy}</p>
              <div className="farmer-news-bottom">
                <b>{scorePercent}% match</b>
                <a
                  href={item?.link || '#'}
                  target="_blank"
                  rel="noreferrer noopener"
                  onClick={() => updateLearningFromArticle(item)}
                  className="farmer-news-track-link"
                >
                  Read & Learn
                </a>
              </div>
            </article>
          );
        })}
      </section>

      <div ref={loadMoreRef} className="farmer-news-infinite-status">
        {loadingMore ? 'Loading more news...' : hasMore ? 'Scroll for more updates' : 'All updates loaded'}
      </div>

      {!loading && hasMore && !loadingMore && (
        <div className="farmer-news-load-more-wrap">
          <button type="button" className="farmer-news-load-more" onClick={loadNextPage}>
            Load More Updates
          </button>
        </div>
      )}

      {!loading && !errorText && visibleItems.length === 0 && (
        <div className="farmer-news-empty">
          {feedView === 'videos'
            ? 'Abhi video updates nahi mile. Search ya location change karke refresh karo.'
            : feedView === 'articles'
              ? 'Abhi article updates nahi mile. Search ya location change karke refresh karo.'
              : 'Abhi live updates nahi mile. Location ya interests change karke refresh karo.'}
        </div>
      )}

      {!loading && !errorText && visibleItems.length === 0 && feedView !== 'all' && (
        <div className="farmer-news-empty-action">
          {feedView === 'videos' && (
            <button type="button" onClick={loadRecommendedVideos}>Try Recommended Videos</button>
          )}
          <button type="button" onClick={loadAllNews}>Show All News</button>
        </div>
      )}
    </div>
  );
};

export default FarmerNews;
