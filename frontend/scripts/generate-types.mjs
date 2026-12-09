import { readdirSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { compile } from "json-schema-to-typescript";

const schemasDir = resolve(process.cwd(), "..", "schemas");
const outDir = resolve(process.cwd(), "src", "types", "generated");

mkdirSync(outDir, { recursive: true });

const files = readdirSync(schemasDir)
  .filter((f) => f.endsWith(".schema.json"))
  .sort();

const exportsList = [];

for (const file of files) {
  const schema = JSON.parse(readFileSync(join(schemasDir, file), "utf-8"));
  const baseName = file.replace(/\.schema\.json$/, "");
  const rootName = schema.title;
  const ts = await compile(schema, baseName, {
    bannerComment: "/* eslint-disable */\n/* AUTO-GENERATED from schemas/*.schema.json — DO NOT EDIT */",
    additionalProperties: false,
  });
  const outFile = join(outDir, `${baseName}.ts`);
  writeFileSync(outFile, ts, "utf-8");
  if (rootName) {
    exportsList.push(`export type { ${rootName} } from "./${baseName}";`);
  }
}

exportsList.push('export type { Localized } from "./track";');
exportsList.push('export type { ResourceItem } from "./resources";');
exportsList.push(
  'export type { RoadmapPhaseTemplate, RoadmapWeekTemplate, RoadmapTaskTemplate } from "./roadmap-template";',
);
exportsList.push(
  'export type { PlacementSection, PlacementQuestion, PlacementBandRule } from "./placement-test";',
);
exportsList.push('export type { MilestoneState } from "./roadmap";');
exportsList.push('export type { StudySession } from "./daily-log";');
exportsList.push('export type { FlashcardItem, FsrsCardState } from "./flashcard-deck";');
exportsList.push(
  'export type { PracticeExercise, PythonTestCase, PracticeQuestion } from "./practice-exercise-set";',
);

writeFileSync(
  join(outDir, "index.ts"),
  "/* eslint-disable */\n/* AUTO-GENERATED — DO NOT EDIT */\n" + exportsList.join("\n") + "\n",
  "utf-8",
);

console.log(`Generated TypeScript types for ${files.length} schemas.`);
