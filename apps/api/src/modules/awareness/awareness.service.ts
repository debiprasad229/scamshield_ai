import type {
  AwarenessGuide,
  AwarenessGuideListResponse,
  AwarenessGuideQuery,
} from "@scamshield/shared";
import { AppError } from "../../utils/app-error.js";
import { AWARENESS_GUIDES } from "./awareness.data.js";

function matchesSearchQuery(guide: AwarenessGuide, normalizedQuery: string): boolean {
  if (!normalizedQuery) {
    return true;
  }

  const searchableParts = [
    guide.title,
    guide.categoryLabel,
    guide.threatOverview,
    ...guide.warningSigns,
    ...guide.attackerTechniques,
    ...guide.preventionSteps,
    ...guide.recoverySteps,
  ];

  return searchableParts.some((part) => part.toLowerCase().includes(normalizedQuery));
}

export const awarenessService = {
  listGuides(query: AwarenessGuideQuery): AwarenessGuideListResponse {
    const normalizedQuery = (query.q ?? "").trim().toLowerCase();

    const guides = AWARENESS_GUIDES.filter((guide) => {
      if (query.category && guide.category !== query.category) {
        return false;
      }
      return matchesSearchQuery(guide, normalizedQuery);
    });

    return {
      guides,
      total: guides.length,
    };
  },

  getGuideBySlug(slug: string): AwarenessGuide {
    const normalizedSlug = slug.trim().toLowerCase();
    const match = AWARENESS_GUIDES.find((guide) => guide.slug.toLowerCase() === normalizedSlug);

    if (!match) {
      throw new AppError({
        message: "Awareness guide not found.",
        statusCode: 404,
        code: "AWARENESS_GUIDE_NOT_FOUND",
      });
    }

    return match;
  },
};
