export interface WgerExerciseGuide {
  name: string;
  description: string;
  imageUrl?: string;
  sourceUrl: string;
}

interface WgerInfoItem {
  id: number;
  images?: Array<{ image?: string; is_main?: boolean }>;
  translations?: Array<{ language?: number; name?: string; description?: string }>;
}

let catalogPromise: Promise<WgerInfoItem[]> | null = null;
const guideCache = new Map<string, WgerExerciseGuide | null>();

const stripHtml = (html: string): string =>
  html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const normalizeName = (value: string): string =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

async function getWgerCatalog(): Promise<WgerInfoItem[]> {
  if (catalogPromise) return catalogPromise;

  catalogPromise = fetch('https://wger.de/api/v2/exerciseinfo/?language=2&limit=50')
    .then(async (res) => {
      if (!res.ok) return [];
      const data = (await res.json()) as { results?: WgerInfoItem[] };
      return Array.isArray(data.results) ? data.results : [];
    })
    .catch(() => []);

  return catalogPromise;
}

/**
 * Looks up optional exercise instructions and demonstration image from the
 * cached wger REST API catalog (CC-BY-SA). Returns null gracefully if offline.
 */
export async function fetchWgerExerciseGuide(
  exerciseName: string
): Promise<WgerExerciseGuide | null> {
  const key = normalizeName(exerciseName);
  if (!key) return null;
  if (guideCache.has(key)) {
    return guideCache.get(key) ?? null;
  }

  const catalog = await getWgerCatalog();
  const tokens = key.split(' ').filter((t) => t.length > 2);

  let bestItem: WgerInfoItem | null = null;
  let bestScore = 0;

  for (const item of catalog) {
    const en = item.translations?.find((t) => t.language === 2) ?? item.translations?.[0];
    const itemName = normalizeName(en?.name ?? '');
    if (!itemName) continue;

    let score = 0;
    if (itemName === key) score += 10;
    else if (itemName.includes(key) || key.includes(itemName)) score += 5;

    for (const token of tokens) {
      if (itemName.includes(token)) score += 2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  if (!bestItem || bestScore < 2) {
    guideCache.set(key, null);
    return null;
  }

  const enTranslation =
    bestItem.translations?.find((t) => t.language === 2) ?? bestItem.translations?.[0];
  const mainImage =
    bestItem.images?.find((img) => img.is_main)?.image ?? bestItem.images?.[0]?.image;

  const guide: WgerExerciseGuide = {
    name: enTranslation?.name || exerciseName,
    description: stripHtml(enTranslation?.description || ''),
    imageUrl: mainImage,
    sourceUrl: `https://wger.de/en/exercise/${bestItem.id}/view/`,
  };

  guideCache.set(key, guide);
  return guide;
}
