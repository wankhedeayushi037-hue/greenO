import { calcDiscountPercent, GROCERY_PRODUCTS } from '../data/products';
import { GroceryProduct, ProductCategory, SortOption } from '../types/grocery';

export type SearchSortOption = 'relevance' | Exclude<SortOption, 'recommended'>;

export interface SearchMatchDetail {
  product: GroceryProduct;
  score: number;
  matchedAlias?: string;
  matchedFuzzy?: boolean;
}

export interface SearchExecutionResult {
  matches: SearchMatchDetail[];
  normalizedQuery: string;
  spellingCorrection: string | null;
  usedFuzzyMatch: boolean;
}

/**
 * Local configurable English, Hindi, and Marathi synonym/transliteration dictionary.
 * Zero external or paid APIs.
 */
export const PRODUCT_SEARCH_ALIASES: Record<string, string[]> = {
  'deal-tomato': [
    'tomato',
    'tomatoes',
    'tamatar',
    'tamaatar',
    'tamatr',
    'desi tomato',
    'red tomato',
    'hybrid tomato',
    'salad tomato',
  ],
  'deal-potato': [
    'potato',
    'potatoes',
    'aloo',
    'alu',
    'aaloo',
    'aalu',
    'batata',
    'batate',
    'bataata',
  ],
  'deal-onion': [
    'onion',
    'onions',
    'kanda',
    'kaanda',
    'kande',
    'pyaz',
    'pyaj',
    'pyaaz',
    'red onion',
    'nashik onion',
  ],
  'deal-banana': [
    'banana',
    'bananas',
    'kela',
    'kele',
    'keli',
    'kelem',
    'robusta',
    'robusta banana',
  ],
  'rtc-chopped-onion': [
    'chopped onion',
    'cut onion',
    'diced onion',
    'cut vegetables',
    'cut veg',
    'ready to cook',
    'kanda',
    'pyaz',
    'pyaj',
    'precut onion',
  ],
  'rtc-diced-carrot': [
    'diced carrot',
    'cut carrot',
    'chopped carrot',
    'cut vegetables',
    'cut veg',
    'ready to cook',
    'gajar',
    'gajjar',
  ],
  'rtc-chopped-capsicum': [
    'chopped capsicum',
    'cut capsicum',
    'diced capsicum',
    'cut vegetables',
    'cut veg',
    'ready to cook',
    'shimla mirch',
    'simla mirch',
    'bell pepper',
  ],
  'rtc-chopped-cabbage': [
    'chopped cabbage',
    'cut cabbage',
    'cabbage',
    'kobi',
    'kobe',
    'patta gobi',
    'pattagobi',
    'band gobi',
    'bandh gobi',
    'cut vegetables',
    'cut veg',
    'ready to cook',
  ],
  'rtc-diced-tomato': [
    'diced tomato',
    'cut tomato',
    'chopped tomato',
    'tamatar',
    'cut vegetables',
    'cut veg',
    'ready to cook',
  ],
  'rtc-mix-vegetables': [
    'mix vegetables',
    'mixed vegetables',
    'mix veg',
    'cut vegetables',
    'cut vegetable',
    'cut veg',
    'ready to cook',
    'bhaji mix',
    'sabzi mix',
  ],
  'fruit-apple-indian': [
    'apple',
    'apples',
    'indian apple',
    'seb',
    'saib',
    'safarchand',
    'himachal apple',
    'red apple',
  ],
  'fruit-pomegranate': [
    'pomegranate',
    'pomegranates',
    'anar',
    'anaar',
    'dalimb',
    'dalimba',
    'bhagwa',
  ],
  'fruit-mango-alphonso': [
    'mango',
    'mangoes',
    'alphonso',
    'alfonso',
    'aam',
    'amba',
    'aamba',
    'hapus',
    'haapus',
    'ratnagiri mango',
  ],
  'fruit-grapes-green': [
    'grapes',
    'grape',
    'green grapes',
    'angoor',
    'angur',
    'draksha',
    'drakshi',
    'seedless grapes',
  ],
  'fruit-watermelon': [
    'watermelon',
    'watermelons',
    'tarbooj',
    'tarbuj',
    'kalingad',
    'kalind',
    'melon',
  ],
  'veg-capsicum': [
    'capsicum',
    'capsicums',
    'shimla mirch',
    'simla mirch',
    'dhobli mirch',
    'bhopli mirch',
    'green pepper',
    'bell pepper',
  ],
  'veg-cauliflower': [
    'cauliflower',
    'cauliflowers',
    'phool gobi',
    'phoolgobi',
    'phulgobi',
    'fulkobi',
    'flower',
    'gobi',
    'gobhi',
  ],
  'veg-carrot': [
    'carrot',
    'carrots',
    'gajar',
    'gajjar',
  ],
  'flower-red-rose': [
    'red rose',
    'rose',
    'roses',
    'gulab',
    'gulaab',
    'gulab phool',
    'flowers',
    'phool',
  ],
  'flower-marigold': [
    'marigold',
    'marigolds',
    'genda',
    'gendaphool',
    'zendu',
    'jhendu',
    'pooja flowers',
    'puja flowers',
    'flowers',
    'phool',
  ],
  'flower-jasmine': [
    'jasmine',
    'mogra',
    'mogra phool',
    'mallige',
    'chameli',
    'jui',
    'gajra',
    'flowers',
    'phool',
  ],
  'flower-lily': [
    'lily',
    'lilies',
    'oriental lily',
    'pink lily',
    'kumud',
    'flowers',
    'phool',
  ],
  'flower-chrysanthemum': [
    'chrysanthemum',
    'shevanti',
    'shevandi',
    'guldaudi',
    'daisy',
    'flowers',
    'phool',
  ],
  'flower-mixed-bouquet': [
    'mixed flower bouquet',
    'flower bouquet',
    'bouquet',
    'bouquets',
    'guldasta',
    'flowers',
    'phool',
  ],
};

const CATEGORY_SYNONYMS: Record<Exclude<ProductCategory, 'All'>, string[]> = {
  Fruits: ['fruit', 'fruits', 'phal', 'fale', 'fresh fruits'],
  Vegetables: ['vegetable', 'vegetables', 'veggie', 'veggies', 'sabzi', 'bhaji', 'tarkari'],
  'Cut Veg': [
    'cut veg',
    'cut vegetable',
    'cut vegetables',
    'ready to cook',
    'precut',
    'pre cut',
    'chopped',
    'diced',
  ],
  Flowers: ['flower', 'flowers', 'phool', 'phul', 'pooja', 'puja', 'blooms'],
};

const SPELLING_VOCABULARY: Array<{ canonical: string; term: string }> = (() => {
  const entries: Array<{ canonical: string; term: string }> = [];
  const seen = new Set<string>();
  for (const product of GROCERY_PRODUCTS) {
    const label = product.categoryDisplayName ?? product.name;
    const lowerName = product.name.toLowerCase();
    if (!seen.has(lowerName)) {
      seen.add(lowerName);
      entries.push({ canonical: product.name, term: lowerName });
    }
    const aliases = PRODUCT_SEARCH_ALIASES[product.id] ?? [];
    for (const alias of aliases) {
      const clean = alias.toLowerCase();
      if (!seen.has(clean)) {
        seen.add(clean);
        entries.push({ canonical: label, term: clean });
      }
    }
  }
  for (const [cat, syns] of Object.entries(CATEGORY_SYNONYMS)) {
    for (const syn of syns) {
      if (!seen.has(syn)) {
        seen.add(syn);
        entries.push({ canonical: cat === 'Cut Veg' ? 'Cut Vegetables' : cat, term: syn });
      }
    }
  }
  return entries;
})();

export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

function maxAllowedDistance(tokenLen: number): number {
  if (tokenLen <= 3) return 0;
  if (tokenLen <= 6) return 1;
  return 2;
}

function findBestSpellingCorrection(query: string): string | null {
  const q = normalizeSearchText(query);
  if (!q || q.length < 3) return null;

  let bestDistance = Infinity;
  let bestCanonical: string | null = null;

  for (const item of SPELLING_VOCABULARY) {
    if (Math.abs(item.term.length - q.length) > 3) continue;
    const dist = damerauLevenshtein(q, item.term);
    const maxSuggestionDist = q.length <= 5 ? 2 : 3;
    if (dist > 0 && dist <= maxSuggestionDist && dist < bestDistance) {
      bestDistance = dist;
      bestCanonical = item.canonical;
    }
  }

  return bestCanonical;
}

function scoreProductForQuery(
  product: GroceryProduct,
  normalizedQuery: string
): { score: number; matchedAlias?: string; matchedFuzzy: boolean } {
  const tokens = normalizedQuery.split(' ').filter(Boolean);
  if (tokens.length === 0) return { score: 1, matchedFuzzy: false };

  const nameLower = normalizeSearchText(product.name);
  const displayLower = normalizeSearchText(product.categoryDisplayName ?? product.name);
  const categoryLower = normalizeSearchText(product.category);
  const subLower = normalizeSearchText(product.subcategory);
  const taglineLower = normalizeSearchText(product.shortTagline ?? '');
  const harvestLower = normalizeSearchText(product.harvestNote);
  const originLower = normalizeSearchText(product.origin);
  const descLower = normalizeSearchText(product.description);
  const variantsLower = normalizeSearchText(
    product.variants.map((v) => v.label).join(' ')
  );
  const aliases = (PRODUCT_SEARCH_ALIASES[product.id] ?? []).map(normalizeSearchText);
  const catSyns = CATEGORY_SYNONYMS[product.category].map(normalizeSearchText);

  // 1. Exact matches
  if (nameLower === normalizedQuery || displayLower === normalizedQuery) {
    return { score: 1200, matchedFuzzy: false };
  }
  const exactAlias = aliases.find((a) => a === normalizedQuery);
  if (exactAlias) {
    return { score: 1050, matchedAlias: exactAlias, matchedFuzzy: false };
  }
  if (categoryLower === normalizedQuery || catSyns.includes(normalizedQuery)) {
    return { score: 920, matchedFuzzy: false };
  }

  // 2. Prefix / starts-with
  if (nameLower.startsWith(normalizedQuery) || displayLower.startsWith(normalizedQuery)) {
    return { score: 850, matchedFuzzy: false };
  }
  const prefixAlias = aliases.find((a) => a.startsWith(normalizedQuery));
  if (prefixAlias) {
    return { score: 780, matchedAlias: prefixAlias, matchedFuzzy: false };
  }

  // 3. Substring / multi-token exact contains
  if (nameLower.includes(normalizedQuery) || displayLower.includes(normalizedQuery)) {
    return { score: 720, matchedFuzzy: false };
  }
  const containsAlias = aliases.find((a) => a.includes(normalizedQuery));
  if (containsAlias) {
    return { score: 660, matchedAlias: containsAlias, matchedFuzzy: false };
  }

  // 4. All-token matching across product fields + aliases
  const combinedHaystack = `${displayLower} ${nameLower} ${categoryLower} ${subLower} ${aliases.join(' ')} ${catSyns.join(' ')} ${taglineLower} ${harvestLower} ${originLower} ${variantsLower}`;
  const allTokensExact = tokens.every((t) => combinedHaystack.includes(t));
  if (allTokensExact) {
    let fieldScore = 540;
    if (tokens.every((t) => `${displayLower} ${nameLower}`.includes(t))) {
      fieldScore = 690;
    } else if (tokens.every((t) => `${aliases.join(' ')}`.includes(t))) {
      fieldScore = 630;
    } else if (tokens.every((t) => `${categoryLower} ${subLower} ${catSyns.join(' ')}`.includes(t))) {
      fieldScore = 570;
    }
    return { score: fieldScore, matchedFuzzy: false };
  }

  if (descLower.includes(normalizedQuery)) {
    return { score: 340, matchedFuzzy: false };
  }

  // 5. Controlled fuzzy typo tolerance against product names & single-word aliases
  const candidateWords = Array.from(
    new Set([
      ...nameLower.split(' '),
      ...displayLower.split(' '),
      ...categoryLower.split(' '),
      ...subLower.split(' '),
      ...aliases.flatMap((a) => a.split(' ')),
      ...catSyns.flatMap((s) => s.split(' ')),
    ])
  ).filter((w) => w.length >= 3);

  let tokenHits = 0;
  let totalPenalty = 0;

  for (const tok of tokens) {
    if (combinedHaystack.includes(tok)) {
      tokenHits += 1;
      continue;
    }
    const maxDist = maxAllowedDistance(tok.length);
    if (maxDist === 0) continue;

    let bestTokDist = Infinity;
    for (const word of candidateWords) {
      if (Math.abs(word.length - tok.length) > maxDist) continue;
      // Require matching initial letter for shorter 4-char tokens to prevent false positives
      if (tok.length <= 4 && word[0] !== tok[0]) continue;
      const dist = damerauLevenshtein(tok, word);
      if (dist <= maxDist && dist < bestTokDist) {
        bestTokDist = dist;
      }
    }
    if (bestTokDist <= maxDist) {
      tokenHits += 1;
      totalPenalty += bestTokDist * 40;
    }
  }

  if (tokenHits === tokens.length) {
    return {
      score: Math.max(200, 420 - totalPenalty),
      matchedFuzzy: totalPenalty > 0,
    };
  }

  return { score: 0, matchedFuzzy: false };
}

export function executeProductSearch(
  rawQuery: string,
  products: GroceryProduct[] = GROCERY_PRODUCTS
): SearchExecutionResult {
  const normalizedQuery = normalizeSearchText(rawQuery);
  if (!normalizedQuery) {
    return {
      matches: [...products]
        .sort((a, b) => a.featuredRank - b.featuredRank)
        .map((product, index) => ({
          product,
          score: 1000 - index,
          matchedFuzzy: false,
        })),
      normalizedQuery: '',
      spellingCorrection: null,
      usedFuzzyMatch: false,
    };
  }

  const scored: SearchMatchDetail[] = [];
  for (const product of products) {
    const res = scoreProductForQuery(product, normalizedQuery);
    if (res.score > 0) {
      scored.push({
        product,
        score: res.score,
        matchedAlias: res.matchedAlias,
        matchedFuzzy: res.matchedFuzzy,
      });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.product.featuredRank - b.product.featuredRank;
  });

  const usedFuzzyMatch =
    scored.length > 0 && scored.every((m) => m.matchedFuzzy);

  let spellingCorrection: string | null = null;
  if (scored.length === 0) {
    spellingCorrection = findBestSpellingCorrection(normalizedQuery);
  } else if (usedFuzzyMatch) {
    const topName = scored[0].product.name;
    if (normalizeSearchText(topName) !== normalizedQuery) {
      spellingCorrection = topName;
    }
  }

  return {
    matches: scored,
    normalizedQuery,
    spellingCorrection,
    usedFuzzyMatch,
  };
}

export function sortSearchMatches(
  matches: SearchMatchDetail[],
  sortOption: SearchSortOption,
  getUnitPrice: (product: GroceryProduct) => number,
  getOrigPrice: (product: GroceryProduct) => number | undefined
): SearchMatchDetail[] {
  const list = [...matches];
  switch (sortOption) {
    case 'price-asc':
      return list.sort(
        (a, b) => getUnitPrice(a.product) - getUnitPrice(b.product)
      );
    case 'price-desc':
      return list.sort(
        (a, b) => getUnitPrice(b.product) - getUnitPrice(a.product)
      );
    case 'discount-desc':
      return list.sort((a, b) => {
        const da =
          calcDiscountPercent(
            getUnitPrice(a.product),
            getOrigPrice(a.product)
          ) ?? 0;
        const db =
          calcDiscountPercent(
            getUnitPrice(b.product),
            getOrigPrice(b.product)
          ) ?? 0;
        if (db !== da) return db - da;
        return b.score - a.score;
      });
    case 'name-asc':
      return list.sort((a, b) =>
        (a.product.categoryDisplayName ?? a.product.name).localeCompare(
          b.product.categoryDisplayName ?? b.product.name
        )
      );
    case 'relevance':
    default:
      return list.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.product.featuredRank - b.product.featuredRank;
      });
  }
}

export function getDisplayAliasHint(product: GroceryProduct, query: string): string | null {
  const q = normalizeSearchText(query);
  if (!q) return null;
  const aliases = PRODUCT_SEARCH_ALIASES[product.id] ?? [];
  const hit = aliases.find((a) => {
    const clean = normalizeSearchText(a);
    return (
      clean !== normalizeSearchText(product.name) &&
      (clean.includes(q) || q.includes(clean))
    );
  });
  return hit ? hit : null;
}

const RECENT_SEARCH_STORAGE_PREFIX = 'greeno_recent_searches_v1_';
const MAX_RECENT_SEARCHES = 6;

export function readRecentSearches(scope: 'guest' | 'auth'): string[] {
  try {
    const raw = window.localStorage.getItem(`${RECENT_SEARCH_STORAGE_PREFIX}${scope}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

export function recordRecentSearch(scope: 'guest' | 'auth', query: string): string[] {
  const clean = query.trim();
  if (!clean) return readRecentSearches(scope);
  const existing = readRecentSearches(scope).filter(
    (entry) => entry.toLowerCase() !== clean.toLowerCase()
  );
  const next = [clean, ...existing].slice(0, MAX_RECENT_SEARCHES);
  try {
    window.localStorage.setItem(
      `${RECENT_SEARCH_STORAGE_PREFIX}${scope}`,
      JSON.stringify(next)
    );
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function clearRecentSearches(scope: 'guest' | 'auth'): void {
  try {
    window.localStorage.removeItem(`${RECENT_SEARCH_STORAGE_PREFIX}${scope}`);
  } catch {
    // Ignore storage quota errors
  }
}

export const QUICK_CATALOG_TERMS = [
  'Tomato',
  'Potato',
  'Onion',
  'Apple',
  'Cut Vegetables',
  'Marigold',
] as const;
