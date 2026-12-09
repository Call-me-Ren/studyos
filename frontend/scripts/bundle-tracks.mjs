import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const tracksRoot = resolve(process.cwd(), "..", "tracks");
const outDir = resolve(process.cwd(), "src", "data");
mkdirSync(outDir, { recursive: true });

const packs = [];
const slugs = readdirSync(tracksRoot, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith("."))
  .map((d) => d.name)
  .sort();

for (const slug of slugs) {
  const dir = join(tracksRoot, slug);
  const track = JSON.parse(readFileSync(join(dir, "track.json"), "utf-8"));
  const resourcesPath = join(dir, "resources.json");
  const roadmapPath = join(dir, "roadmap.template.json");
  const placementPath = join(dir, "placement", "test.json");
  const decksDir = join(dir, "decks");
  const exercisesDir = join(dir, "exercises");

  const decks = existsSync(decksDir)
    ? readdirSync(decksDir)
        .filter((f) => f.endsWith(".json"))
        .sort()
        .map((f) => JSON.parse(readFileSync(join(decksDir, f), "utf-8")))
    : [];

  const exercises = existsSync(exercisesDir)
    ? readdirSync(exercisesDir)
        .filter((f) => f.endsWith(".json"))
        .sort()
        .flatMap((f) => {
          const parsed = JSON.parse(readFileSync(join(exercisesDir, f), "utf-8"));
          return Array.isArray(parsed.exercises) ? parsed.exercises : [];
        })
    : [];

  packs.push({
    track,
    resources: existsSync(resourcesPath) ? JSON.parse(readFileSync(resourcesPath, "utf-8")) : null,
    roadmapTemplate: existsSync(roadmapPath) ? JSON.parse(readFileSync(roadmapPath, "utf-8")) : null,
    placementTest: existsSync(placementPath) ? JSON.parse(readFileSync(placementPath, "utf-8")) : null,
    decks,
    exercises,
  });
}

writeFileSync(
  join(outDir, "tracks.generated.json"),
  JSON.stringify(packs, null, 2) + "\n",
  "utf-8",
);

console.log(`Bundled ${packs.length} track pack(s) to src/data/tracks.generated.json.`);
