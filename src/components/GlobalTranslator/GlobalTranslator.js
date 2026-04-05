import { useEffect, useRef } from 'react';
import { translateUIBatch } from '../../services/api';
import { getStaticTranslation } from '../../config/translationDictionary';

const GOOGLE_TRANSLATE_API_BASE = 'https://translate.googleapis.com/translate_a/single';
const ATTRIBUTE_KEYS = ['placeholder', 'title', 'aria-label'];
const ELEMENT_EXCLUDE_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'IFRAME']);
const TRANSLATION_SKIP_SELECTOR = '[data-no-translate], .notranslate, [translate="no"], [aria-hidden="true"], [hidden]';
const BATCH_SIZE = 24;
const OBSERVER_DEBOUNCE_MS = 350;
const CACHE_STORAGE_PREFIX = 'ai_farmer_translations_v3_';
const MAX_CACHE_ENTRIES = 4000;
const TRANSLATION_CONCURRENCY = 3;
const TRANSLATOR_BENCHMARK_FLAG = 'translator_benchmark_mode';

const languageCache = new Map();
const textNodeOriginalMap = new WeakMap();
const textNodeLastTranslatedMap = new WeakMap();

const normalizeText = (text) => (text || '').replace(/\s+/g, ' ').trim();

const looksLikeMetaReasoning = (text = '') => {
  const lower = String(text || '').toLowerCase();
  return lower.includes('the user wants')
    || lower.includes('let me check')
    || lower.includes('first,')
    || lower.includes('source language')
    || lower.includes('target language')
    || lower.includes('translate the text');
};

const isSuspiciousTranslationOutput = (sourceText = '', translatedText = '') => {
  const source = normalizeText(sourceText);
  const translated = normalizeText(translatedText);

  if (!translated) return true;
  if (!source) return false;

  // UI labels should not expand into prompt-like paragraphs.
  if (source.length <= 80 && translated.length > source.length * 6) {
    return true;
  }

  if (source.length <= 120 && translated.split(' ').length > 40) {
    return true;
  }

  if (!looksLikeMetaReasoning(source) && looksLikeMetaReasoning(translated)) {
    return true;
  }

  return false;
};

const isBenchmarkModeEnabled = () => {
  try {
    if (typeof window === 'undefined') {
      return false;
    }
    const storageValue = localStorage.getItem(TRANSLATOR_BENCHMARK_FLAG);
    const globalValue = window.__TRANSLATOR_BENCHMARK__;
    return storageValue === '1' || storageValue === 'true' || Boolean(globalValue);
  } catch (_error) {
    return false;
  }
};

const getLanguageCache = (language) => {
  if (!languageCache.has(language)) {
    languageCache.set(language, new Map());
  }
  return languageCache.get(language);
};

const persistLanguageCache = (language) => {
  try {
    const cache = getLanguageCache(language);
    const entries = Array.from(cache.entries()).slice(-MAX_CACHE_ENTRIES);
    localStorage.setItem(`${CACHE_STORAGE_PREFIX}${language}`, JSON.stringify(entries));
  } catch (_error) {
    // Ignore storage quota/privacy failures.
  }
};

const hydrateLanguageCache = (language) => {
  try {
    const raw = localStorage.getItem(`${CACHE_STORAGE_PREFIX}${language}`);
    if (!raw) {
      return;
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return;
    }

    const cache = getLanguageCache(language);
    parsed.forEach((entry) => {
      if (Array.isArray(entry) && entry.length === 2) {
        cache.set(entry[0], entry[1]);
      }
    });
  } catch (_error) {
    // Ignore malformed cache payload.
  }
};

const chunkArray = (items, chunkSize) => {
  const chunks = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize));
  }
  return chunks;
};

const fallbackTranslateWithGoogle = async (text, language) => {
  const url = `${GOOGLE_TRANSLATE_API_BASE}?client=gtx&sl=auto&tl=${encodeURIComponent(
    language
  )}&dt=t&q=${encodeURIComponent(text)}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Google fallback translation failed: ${response.status}`);
  }

  const data = await response.json();
  const translated = Array.isArray(data?.[0])
    ? data[0].map((item) => item?.[0] || '').join('')
    : text;

  return translated || text;
};

const fetchBatchTranslatedTexts = async (texts, language) => {
  if (!texts.length) {
    return [];
  }

  const response = await translateUIBatch(texts, {
    targetLanguage: language,
    sourceLanguage: 'auto',
  });

  const translations = response?.data?.translations;
  if (!Array.isArray(translations) || translations.length !== texts.length) {
    throw new Error('Invalid AI translation response');
  }

  const normalizedOutputs = await Promise.all(
    translations.map(async (translated, index) => {
      const source = texts[index];
      const nextValue = typeof translated === 'string' ? translated.trim() : '';

      if (!nextValue) {
        return fallbackTranslateWithGoogle(source, language);
      }

      if (isSuspiciousTranslationOutput(source, nextValue)) {
        try {
          return await fallbackTranslateWithGoogle(source, language);
        } catch (_error) {
          return source;
        }
      }

      if (language !== 'en' && normalizeText(nextValue).toLowerCase() === normalizeText(source).toLowerCase()) {
        try {
          return await fallbackTranslateWithGoogle(source, language);
        } catch (_error) {
          return nextValue;
        }
      }

      return nextValue;
    })
  );

  return normalizedOutputs;
};

const isNodeElement = (node) => node && node.nodeType === Node.ELEMENT_NODE;

const isTranslatableRoot = (root) => {
  if (!root) {
    return false;
  }

  if (root === document.body || root === document.documentElement) {
    return true;
  }

  const element = isNodeElement(root) ? root : root.parentElement;
  if (!element) {
    return false;
  }

  if (ELEMENT_EXCLUDE_TAGS.has(element.tagName)) {
    return false;
  }

  return document.body.contains(element);
};

const collectTextNodes = (root) => {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || ELEMENT_EXCLUDE_TAGS.has(parent.tagName)) {
        return NodeFilter.FILTER_REJECT;
      }

      if (parent.closest(TRANSLATION_SKIP_SELECTOR)) {
        return NodeFilter.FILTER_REJECT;
      }

      const text = normalizeText(node.nodeValue);
      if (!text) {
        return NodeFilter.FILTER_REJECT;
      }

      return NodeFilter.FILTER_ACCEPT;
    }
  });

  const nodes = [];
  let current = walker.nextNode();
  while (current) {
    nodes.push(current);
    current = walker.nextNode();
  }
  return nodes;
};

const collectAttributeTargets = (root) => {
  const elements = root.querySelectorAll('*');
  const targets = [];

  elements.forEach((element) => {
    if (ELEMENT_EXCLUDE_TAGS.has(element.tagName)) {
      return;
    }

    if (element.closest(TRANSLATION_SKIP_SELECTOR)) {
      return;
    }

    ATTRIBUTE_KEYS.forEach((attrKey) => {
      const value = normalizeText(element.getAttribute(attrKey));
      if (!value) {
        return;
      }

      const storeKey = `data-orig-${attrKey}`;
      const translatedKey = `data-translated-${attrKey}`;
      const previousOriginal = element.getAttribute(storeKey);
      const previousTranslated = element.getAttribute(translatedKey);

      if (!previousOriginal) {
        element.setAttribute(storeKey, value);
      } else if (value !== previousTranslated && value !== previousOriginal) {
        // UI changed this attribute dynamically; refresh source text.
        element.setAttribute(storeKey, value);
      }

      targets.push({ element, attrKey, original: element.getAttribute(storeKey) || value });
    });
  });

  return targets;
};

const collectTranslatableItems = (root, language) => {
  const textNodes = collectTextNodes(root).map((node) => {
    const currentValue = node.nodeValue || '';
    const previousOriginal = textNodeOriginalMap.get(node);
    const previousTranslated = textNodeLastTranslatedMap.get(node);

    if (!previousOriginal) {
      textNodeOriginalMap.set(node, currentValue);
    } else if (language === 'en') {
      textNodeOriginalMap.set(node, currentValue);
    } else if (currentValue !== previousTranslated && currentValue !== previousOriginal) {
      // Dynamic content changed while translated mode is active.
      textNodeOriginalMap.set(node, currentValue);
    }

    return {
      type: 'text',
      node,
      original: textNodeOriginalMap.get(node) || currentValue
    };
  });

  const attributes = collectAttributeTargets(root).map((target) => ({
    type: 'attribute',
    ...target
  }));

  return [...textNodes, ...attributes].filter((item) => normalizeText(item.original));
};

const applyOriginalContent = (items) => {
  items.forEach((item) => {
    if (item.type === 'text') {
      item.node.nodeValue = item.original;
      textNodeLastTranslatedMap.delete(item.node);
    } else {
      item.element.setAttribute(item.attrKey, item.original);
      item.element.removeAttribute(`data-translated-${item.attrKey}`);
    }
  });

  return {
    mode: 'reset',
    touchedNodes: items.length,
    translatedNodes: 0,
    cacheHits: 0,
    cacheMisses: 0,
    apiTextsRequested: 0,
    batchesProcessed: 0,
  };
};

const applyTranslatedContent = async (items, language) => {
  const uniqueTexts = [...new Set(items.map((item) => normalizeText(item.original)).filter(Boolean))];
  const cache = getLanguageCache(language);
  const toTranslate = [];
  let staticDictionaryHits = 0;
  let batchesProcessed = 0;

  uniqueTexts.forEach((text) => {
    if (cache.has(text)) {
      return;
    }

    const staticTranslation = getStaticTranslation(language, text);
    if (staticTranslation) {
      cache.set(text, staticTranslation);
      staticDictionaryHits += 1;
      return;
    }

    toTranslate.push(text);
  });

  if (toTranslate.length) {
    const chunks = chunkArray(toTranslate, BATCH_SIZE);
    const processChunk = async (chunk) => {
      batchesProcessed += 1;
      try {
        const translatedChunk = await fetchBatchTranslatedTexts(chunk, language);
        chunk.forEach((source, idx) => {
          cache.set(source, translatedChunk[idx] || source);
        });
      } catch (_error) {
        // Fallback for resilience when AI service is temporarily unavailable.
        await Promise.all(
          chunk.map(async (source) => {
            try {
              const translated = await fallbackTranslateWithGoogle(source, language);
              cache.set(source, translated || source);
            } catch (_fallbackError) {
              cache.set(source, source);
            }
          })
        );
      }
    };

    for (let i = 0; i < chunks.length; i += TRANSLATION_CONCURRENCY) {
      const pool = chunks.slice(i, i + TRANSLATION_CONCURRENCY);
      // Run small chunk pools in parallel for faster first paint.
      await Promise.all(pool.map((chunk) => processChunk(chunk)));
    }

    if (getLanguageCache(language).size > MAX_CACHE_ENTRIES) {
      const trimmed = Array.from(getLanguageCache(language).entries()).slice(-MAX_CACHE_ENTRIES);
      languageCache.set(language, new Map(trimmed));
    }

    persistLanguageCache(language);
  }

  items.forEach((item) => {
    const source = normalizeText(item.original);
    const translated = cache.get(source) || source;

    if (item.type === 'text') {
      item.node.nodeValue = translated;
      textNodeLastTranslatedMap.set(item.node, translated);
    } else {
      item.element.setAttribute(item.attrKey, translated);
      item.element.setAttribute(`data-translated-${item.attrKey}`, translated);
    }
  });

  const cacheHits = uniqueTexts.length - toTranslate.length;
  return {
    mode: 'translate',
    touchedNodes: items.length,
    translatedNodes: items.length,
    uniqueTexts: uniqueTexts.length,
    cacheHits,
    cacheMisses: toTranslate.length,
    staticDictionaryHits,
    apiTextsRequested: toTranslate.length,
    batchesProcessed,
  };
};

const emitTranslationStatus = (translating, language) => {
  window.dispatchEvent(
    new CustomEvent('translationStatusChange', {
      detail: {
        translating,
        language
      }
    })
  );
};

const emitTranslationPerformance = (metrics) => {
  if (!metrics || typeof window === 'undefined') {
    return;
  }

  window.dispatchEvent(
    new CustomEvent('translationPerformance', {
      detail: metrics,
    })
  );

  window.__LAST_TRANSLATION_PERFORMANCE__ = metrics;
};

const GlobalTranslator = () => {
  const activeLanguageRef = useRef(localStorage.getItem('selectedLanguage') || 'en');
  const translatingRef = useRef(false);
  const rerunRef = useRef(false);
  const observerRef = useRef(null);
  const observerDebounceRef = useRef(null);
  const routeDebounceRef = useRef(null);
  const followUpTimersRef = useRef([]);
  const pendingRootsRef = useRef(new Set());

  useEffect(() => {
    const clearFollowUpPasses = () => {
      followUpTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      followUpTimersRef.current = [];
    };

    const executeTranslation = async (root = document.body) => {
      if (translatingRef.current) {
        rerunRef.current = true;
        return;
      }

      translatingRef.current = true;
      emitTranslationStatus(true, activeLanguageRef.current || 'en');
      const benchmarkEnabled = isBenchmarkModeEnabled();
      const startedAt = benchmarkEnabled ? performance.now() : 0;
      let metrics = null;

      try {
        const language = activeLanguageRef.current || 'en';
        if (!isTranslatableRoot(root)) {
          return;
        }

        const normalizedRoot = root === document.documentElement ? document.body : (isNodeElement(root) ? root : root.parentElement || document.body);
        const items = collectTranslatableItems(normalizedRoot, language);

        if (language === 'en') {
          metrics = applyOriginalContent(items);
        } else {
          metrics = await applyTranslatedContent(items, language);
        }

        if (benchmarkEnabled) {
          const durationMs = Math.round((performance.now() - startedAt) * 100) / 100;
          const payload = {
            ...metrics,
            durationMs,
            language,
            scope: normalizedRoot === document.body ? 'document' : 'subtree',
            timestamp: Date.now(),
          };
          emitTranslationPerformance(payload);
          // Useful for dev profiling without extra UI overhead.
          console.info('[GlobalTranslator][perf]', payload);
        }
      } finally {
        translatingRef.current = false;
        emitTranslationStatus(false, activeLanguageRef.current || 'en');

        if (rerunRef.current) {
          rerunRef.current = false;
          executeTranslation(document.body);
        }
      }
    };

    const scheduleFollowUpPasses = () => {
      clearFollowUpPasses();

      [250, 900, 1800].forEach((delay) => {
        const timerId = window.setTimeout(() => {
          if (activeLanguageRef.current !== 'en') {
            executeTranslation(document.body);
          }
        }, delay);
        followUpTimersRef.current.push(timerId);
      });
    };

    const handleLanguageChange = (event) => {
      activeLanguageRef.current = event?.detail?.language || 'en';
      document.documentElement.lang = activeLanguageRef.current;
      hydrateLanguageCache(activeLanguageRef.current);
      executeTranslation(document.body);
      scheduleFollowUpPasses();
    };

    const scheduleTranslation = () => {
      if (routeDebounceRef.current) {
        window.clearTimeout(routeDebounceRef.current);
      }
      routeDebounceRef.current = window.setTimeout(() => {
        executeTranslation(document.body);
        scheduleFollowUpPasses();
      }, OBSERVER_DEBOUNCE_MS);
    };

    const flushPendingMutationTranslations = () => {
      const roots = Array.from(pendingRootsRef.current);
      pendingRootsRef.current.clear();

      if (!roots.length) {
        executeTranslation(document.body);
        return;
      }

      roots.forEach((root) => {
        if (isTranslatableRoot(root)) {
          executeTranslation(root);
        }
      });
    };

    const observer = new MutationObserver((records) => {
      if (activeLanguageRef.current !== 'en') {
        if (translatingRef.current) {
          return;
        }

        records.forEach((record) => {
          if (record.type === 'childList') {
            if (record.target) {
              pendingRootsRef.current.add(record.target);
            }

            record.addedNodes.forEach((node) => {
              if (isNodeElement(node)) {
                pendingRootsRef.current.add(node);
              } else if (node.parentElement) {
                pendingRootsRef.current.add(node.parentElement);
              }
            });
          } else if (record.type === 'characterData') {
            if (record.target?.parentElement) {
              pendingRootsRef.current.add(record.target.parentElement);
            }
          }
        });

        if (observerDebounceRef.current) {
          window.clearTimeout(observerDebounceRef.current);
        }
        observerDebounceRef.current = window.setTimeout(() => {
          flushPendingMutationTranslations();
        }, OBSERVER_DEBOUNCE_MS);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });

    observerRef.current = observer;
    window.addEventListener('languageChange', handleLanguageChange);
    window.addEventListener('popstate', scheduleTranslation);
    window.addEventListener('hashchange', scheduleTranslation);
    window.addEventListener('appRouteChange', scheduleTranslation);

    const originalPushState = window.history.pushState;
    const originalReplaceState = window.history.replaceState;

    window.history.pushState = function patchedPushState(...args) {
      const result = originalPushState.apply(this, args);
      window.dispatchEvent(new Event('appRouteChange'));
      return result;
    };

    window.history.replaceState = function patchedReplaceState(...args) {
      const result = originalReplaceState.apply(this, args);
      window.dispatchEvent(new Event('appRouteChange'));
      return result;
    };

    document.documentElement.lang = activeLanguageRef.current || 'en';
    hydrateLanguageCache(activeLanguageRef.current || 'en');

    executeTranslation(document.body);

    return () => {
      window.removeEventListener('languageChange', handleLanguageChange);
      window.removeEventListener('popstate', scheduleTranslation);
      window.removeEventListener('hashchange', scheduleTranslation);
      window.removeEventListener('appRouteChange', scheduleTranslation);
      observerRef.current?.disconnect();

      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;

      if (observerDebounceRef.current) {
        window.clearTimeout(observerDebounceRef.current);
      }
      if (routeDebounceRef.current) {
        window.clearTimeout(routeDebounceRef.current);
      }
      clearFollowUpPasses();
    };
  }, []);

  return null;
};

export default GlobalTranslator;
