import { useEffect, useMemo, useState } from 'react';
import { getStaticTranslation } from '../config/translationDictionary';
import { translateUIBatch } from '../services/api';
import useAppLanguage from './useAppLanguage';

const GOOGLE_TRANSLATE_API_BASE = 'https://translate.googleapis.com/translate_a/single';
const CACHE_STORAGE_PREFIX = 'ai_farmer_ui_strings_v1_';
const USAGE_STORAGE_PREFIX = 'ai_farmer_ui_usage_v1_';
const PREWARM_BATCH_SIZE = 40;
const DAY_MS = 24 * 60 * 60 * 1000;
const USAGE_DECAY_INTERVAL_DAYS = 1;
const USAGE_DECAY_FACTOR = 0.95;
const USAGE_MIN_SCORE = 0.25;
const prewarmInFlight = new Set();
const usageCacheByLanguage = new Map();

const normalizeUsageEntries = (entries) => {
  if (!entries || typeof entries !== 'object') {
    return {};
  }

  const normalized = {};
  Object.entries(entries).forEach(([text, count]) => {
    if (!text) {
      return;
    }
    const numericCount = Number(count);
    if (Number.isFinite(numericCount) && numericCount > 0) {
      normalized[text] = numericCount;
    }
  });
  return normalized;
};

const normalizeUsageRecord = (rawValue) => {
  if (!rawValue || typeof rawValue !== 'object') {
    return {
      entries: {},
      lastDecayAt: Date.now(),
    };
  }

  // Backward compatibility for older plain object format: { text: count }.
  if (!rawValue.entries) {
    return {
      entries: normalizeUsageEntries(rawValue),
      lastDecayAt: Date.now(),
    };
  }

  return {
    entries: normalizeUsageEntries(rawValue.entries),
    lastDecayAt: Number(rawValue.lastDecayAt) || Date.now(),
  };
};

const applyUsageDecay = (record) => {
  const now = Date.now();
  const elapsedMs = Math.max(0, now - (Number(record.lastDecayAt) || 0));
  const elapsedDays = Math.floor(elapsedMs / DAY_MS);
  const periods = Math.floor(elapsedDays / USAGE_DECAY_INTERVAL_DAYS);

  if (periods <= 0) {
    return { record, didDecay: false };
  }

  const decayMultiplier = Math.pow(USAGE_DECAY_FACTOR, periods);
  const decayedEntries = {};

  Object.entries(record.entries || {}).forEach(([text, score]) => {
    const decayedScore = Number(score) * decayMultiplier;
    if (Number.isFinite(decayedScore) && decayedScore >= USAGE_MIN_SCORE) {
      decayedEntries[text] = decayedScore;
    }
  });

  return {
    record: {
      entries: decayedEntries,
      lastDecayAt: now,
    },
    didDecay: true,
  };
};

const readLanguageUsageRecord = (language) => {
  try {
    if (usageCacheByLanguage.has(language)) {
      const cachedRecord = usageCacheByLanguage.get(language);
      const { record: decayedRecord, didDecay } = applyUsageDecay(cachedRecord);
      if (didDecay) {
        usageCacheByLanguage.set(language, decayedRecord);
        localStorage.setItem(`${USAGE_STORAGE_PREFIX}${language}`, JSON.stringify(decayedRecord));
      }
      return decayedRecord;
    }

    const raw = localStorage.getItem(`${USAGE_STORAGE_PREFIX}${language}`);
    const parsed = raw ? JSON.parse(raw) : {};
    const normalizedRecord = normalizeUsageRecord(parsed);
    const { record: decayedRecord, didDecay } = applyUsageDecay(normalizedRecord);

    usageCacheByLanguage.set(language, decayedRecord);

    if (!raw || didDecay) {
      localStorage.setItem(`${USAGE_STORAGE_PREFIX}${language}`, JSON.stringify(decayedRecord));
    }

    return decayedRecord;
  } catch (_error) {
    return {
      entries: {},
      lastDecayAt: Date.now(),
    };
  }
};

const readLanguageUsage = (language) => {
  return readLanguageUsageRecord(language).entries;
};

const writeLanguageUsage = (language, usage) => {
  try {
    const nextRecord = {
      entries: normalizeUsageEntries(usage),
      lastDecayAt: Date.now(),
    };
    usageCacheByLanguage.set(language, nextRecord);
    localStorage.setItem(`${USAGE_STORAGE_PREFIX}${language}`, JSON.stringify(nextRecord));
  } catch (_error) {
    // Ignore storage failures in private mode/quota exceeded.
  }
};

export const getFrequentLocalizedStrings = (language = 'en', limit = 80) => {
  const normalizedLanguage = String(language || 'en').trim().toLowerCase();
  if (normalizedLanguage === 'en') {
    return [];
  }

  const usage = readLanguageUsage(normalizedLanguage);
  return Object.entries(usage)
    .filter(([text, count]) => text && Number.isFinite(count) && count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, Math.max(1, limit))
    .map(([text]) => text);
};

const trackLocalizedStringUsage = (language, value) => {
  const normalizedLanguage = String(language || 'en').trim().toLowerCase();
  const normalizedValue = normalizeText(value);
  if (!normalizedValue || normalizedLanguage === 'en') {
    return;
  }

  const usage = { ...readLanguageUsage(normalizedLanguage) };
  usage[normalizedValue] = (usage[normalizedValue] || 0) + 1;

  // Prevent unbounded growth by keeping top 800 frequently used keys.
  const entries = Object.entries(usage);
  if (entries.length > 800) {
    const compacted = Object.fromEntries(
      entries.sort((a, b) => b[1] - a[1]).slice(0, 800)
    );
    writeLanguageUsage(normalizedLanguage, compacted);
    return;
  }

  writeLanguageUsage(normalizedLanguage, usage);
};

const normalizeText = (text) => (text || '').replace(/\s+/g, ' ').trim();

const readLanguageCache = (language) => {
  try {
    const raw = localStorage.getItem(`${CACHE_STORAGE_PREFIX}${language}`);
    if (!raw) {
      return {};
    }

    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_error) {
    return {};
  }
};

const writeLanguageCache = (language, cache) => {
  try {
    localStorage.setItem(`${CACHE_STORAGE_PREFIX}${language}`, JSON.stringify(cache));
  } catch (_error) {
    // Ignore storage quota and privacy mode failures.
  }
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

const getStableStringList = (values = []) =>
  Array.from(
    new Set(
      values
        .map((value) => (typeof value === 'string' ? normalizeText(value) : ''))
        .filter(Boolean)
    )
  );

const chunkList = (values = [], size = PREWARM_BATCH_SIZE) => {
  const chunks = [];
  for (let index = 0; index < values.length; index += size) {
    chunks.push(values.slice(index, index + size));
  }
  return chunks;
};

export const prewarmLocalizedStrings = async (values = [], language = 'en') => {
  const normalizedLanguage = String(language || 'en').trim().toLowerCase();
  if (normalizedLanguage === 'en') {
    return;
  }

  const lockKey = `${normalizedLanguage}:${getStableStringList(values).join('\u0001')}`;
  if (!lockKey || prewarmInFlight.has(lockKey)) {
    return;
  }

  prewarmInFlight.add(lockKey);

  try {
    const uniqueValues = getStableStringList(values);
    if (!uniqueValues.length) {
      return;
    }

    const cache = readLanguageCache(normalizedLanguage);
    const missingValues = uniqueValues.filter((value) => {
      if (getStaticTranslation(normalizedLanguage, value)) {
        return false;
      }
      return !cache[value];
    });

    if (!missingValues.length) {
      return;
    }

    const updatedCache = { ...cache };
    const batches = chunkList(missingValues, PREWARM_BATCH_SIZE);

    await Promise.all(
      batches.map(async (batch) => {
        const response = await translateUIBatch(batch, {
          targetLanguage: normalizedLanguage,
          sourceLanguage: 'auto',
        });

        const translations = response?.data?.translations;
        if (!Array.isArray(translations) || translations.length !== batch.length) {
          return;
        }

        batch.forEach((value, index) => {
          const translatedValue = typeof translations[index] === 'string' ? translations[index].trim() : '';
          if (translatedValue) {
            updatedCache[value] = translatedValue;
          }
        });
      })
    );

    writeLanguageCache(normalizedLanguage, updatedCache);
  } catch (_error) {
    // Prewarm is best-effort only and should not block UI rendering.
  } finally {
    prewarmInFlight.delete(lockKey);
  }
};

const useLocalizedStrings = (values = []) => {
  const language = useAppLanguage();
  const valuesSignature = useMemo(() => getStableStringList(values).join('\u0001'), [values]);
  const [localizedMap, setLocalizedMap] = useState({});

  useEffect(() => {
    let isCancelled = false;

    const localizeValues = async () => {
      const uniqueValues = valuesSignature ? valuesSignature.split('\u0001') : [];

      if (!uniqueValues.length) {
        if (!isCancelled) {
          setLocalizedMap({});
        }
        return;
      }

      if (language === 'en') {
        if (!isCancelled) {
          setLocalizedMap(Object.fromEntries(uniqueValues.map((value) => [value, value])));
        }
        return;
      }

      const cache = readLanguageCache(language);
      const nextMap = {};
      const missingValues = [];

      uniqueValues.forEach((value) => {
        const staticTranslation = getStaticTranslation(language, value);
        if (staticTranslation) {
          nextMap[value] = staticTranslation;
          return;
        }

        const cachedTranslation = cache[value];
        if (cachedTranslation) {
          nextMap[value] = cachedTranslation;
          return;
        }

        missingValues.push(value);
      });

      if (!missingValues.length) {
        if (!isCancelled) {
          setLocalizedMap(nextMap);
        }
        return;
      }

      try {
        const response = await translateUIBatch(missingValues, {
          targetLanguage: language,
          sourceLanguage: 'auto',
        });

        const translations = response?.data?.translations;
        const updatedCache = { ...cache };

        if (Array.isArray(translations) && translations.length === missingValues.length) {
          await Promise.all(
            missingValues.map(async (value, index) => {
              let translatedValue = typeof translations[index] === 'string' ? translations[index].trim() : '';

              if (
                !translatedValue ||
                normalizeText(translatedValue).toLowerCase() === normalizeText(value).toLowerCase()
              ) {
                try {
                  translatedValue = await fallbackTranslateWithGoogle(value, language);
                } catch (_error) {
                  translatedValue = translatedValue || value;
                }
              }

              nextMap[value] = translatedValue || value;
              updatedCache[value] = translatedValue || value;
            })
          );

          writeLanguageCache(language, updatedCache);
        } else {
          missingValues.forEach((value) => {
            nextMap[value] = value;
          });
        }
      } catch (_error) {
        missingValues.forEach((value) => {
          nextMap[value] = value;
        });
      }

      if (!isCancelled) {
        setLocalizedMap(nextMap);
      }
    };

    localizeValues();

    return () => {
      isCancelled = true;
    };
  }, [language, valuesSignature]);

  return useMemo(
    () => (value) => {
      const normalizedValue = normalizeText(value);
      trackLocalizedStringUsage(language, normalizedValue);
      return localizedMap[normalizedValue] || getStaticTranslation(language, normalizedValue) || value;
    },
    [language, localizedMap]
  );
};

export default useLocalizedStrings;
