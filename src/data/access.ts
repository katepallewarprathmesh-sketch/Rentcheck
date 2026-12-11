import { LOCALITIES } from "@/data/localities";

export interface LocalitySummary {
  locality: (typeof LOCALITIES)[number];
  observations: number;
  verified: number;
  lastObservedOn: string | null;
}

export function getLocalities() {
  return LOCALITIES.filter((l) => l.active);
}

export function getLocalityBySlug(slug: string) {
  return LOCALITIES.find((l) => l.slug === slug && l.active) ?? null;
}

export function getLocalityById(id: string) {
  return LOCALITIES.find((l) => l.id === id) ?? null;
}
