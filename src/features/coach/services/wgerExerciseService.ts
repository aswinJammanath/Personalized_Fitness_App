export interface WgerExerciseGuide {
  name: string;
  description: string;
  imageUrl?: string;
  sourceUrl: string;
}

const guideCache = new Map<string, WgerExerciseGuide | null>();

const stripHtml = (html: string): string =>
  html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Fetches optional exercise instructions and demonstration image from the
 * public wger REST API (CC-BY-SA 3.0). Returns null gracefully if offline.
 */
export async function fetchWgerExerciseGuide(
  exerciseName: string
): Promise<WgerExerciseGuide | null> {
  const key = exerciseName.trim().toLowerCase();
  if (!key) return null;
  if (guideCache.has(key)) {
    return guideCache.get(key) ?? null;
  }

  try {
    const query = encodeURIComponent(exerciseName.replace(/-/g, ' '));
    const res = await fetch(
      `https://wger.de/api/v2/exercise/search/?language=english&term=${query}`
    );
    if (!res.ok) {
      guideCache.set(key, null);
      return null;
    }

    const searchData = (await res.json()) as {
      suggestions?: Array<{
        value?: string;
        data?: { base_id?: number; image?: string };
      }>;
    };
    const match = searchData.suggestions?.[0];
    const baseId = match?.data?.base_id;
    if (!baseId) {
      guideCache.set(key, null);
      return null;
    }

    const infoRes = await fetch(`https://wger.de/api/v2/exerciseinfo/${baseId}/`);
    if (!infoRes.ok) {
      guideCache.set(key, null);
      return null;
    }

    const info = (await infoRes.json()) as {
      translations?: Array<{ language?: number; name?: string; description?: string }>;
      images?: Array<{ image?: string; is_main?: boolean }>;
    };

    const enTranslation =
      info.translations?.find((t) => t.language === 2) ?? info.translations?.[0];
    const mainImage =
      info.images?.find((img) => img.is_main)?.image ?? info.images?.[0]?.image;
    const fallbackImage = match?.data?.image
      ? match.data.image.startsWith('http')
        ? match.data.image
        : `https://wger.de${match.data.image}`
      : undefined;

    const guide: WgerExerciseGuide = {
      name: enTranslation?.name || match?.value || exerciseName,
      description: stripHtml(enTranslation?.description || ''),
      imageUrl: mainImage || fallbackImage,
      sourceUrl: `https://wger.de/en/exercise/${baseId}/view/`,
    };

    guideCache.set(key, guide);
    return guide;
  } catch {
    guideCache.set(key, null);
    return null;
  }
}
