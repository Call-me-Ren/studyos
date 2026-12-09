import bundledPacks from "@/data/tracks.generated.json";
import type {
  FlashcardDeck,
  PlacementTest,
  PracticeExercise,
  ResourceItem,
  ResourceList,
  RoadmapTemplate,
  Track,
} from "@/types/generated";

export interface TrackPack {
  track: Track;
  resources: ResourceList | null;
  roadmapTemplate: RoadmapTemplate | null;
  placementTest: PlacementTest | null;
  decks: FlashcardDeck[];
  exercises: PracticeExercise[];
}

const PACKS = bundledPacks as TrackPack[];

export function getAllTrackPacks(): TrackPack[] {
  return PACKS;
}

export function getTrackPack(trackId: string): TrackPack | undefined {
  return PACKS.find((p) => p.track.id === trackId);
}

export function getResourcesForIds(trackId: string, refs: string[]): ResourceItem[] {
  const pack = getTrackPack(trackId);
  const all = pack?.resources?.resources ?? [];
  const refSet = new Set(refs);
  return all.filter((r) => refSet.has(r.id));
}
