import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { buildCareStepCopy } from "../src/stories/care-copy.ts";

const json = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const storyFiles = readdirSync("config/stories").map((file) => `config/stories/${file}`);

test("出典説明は、そのページの自治体の原典を示す", () => {
  for (const path of storyFiles) {
    const story = json(path);
    const { municipalityLabel } = json(`config/municipalities/${story.municipality}.json`);
    assert.ok(story.sourceNote?.startsWith(municipalityLabel), path);
  }
});

test("画面のコードと設定に文字化けがない", () => {
  const sources = readdirSync("src", { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file))
    .map((file) => `src/${file}`);
  for (const path of [...sources, ...storyFiles]) {
    assert.ok(!readFileSync(path, "utf8").includes("\uFFFD"), path);
  }
});

test("給付費の上書き文は、増加率が認定者数を上回るときだけ使う", () => {
  const overrides = { benefitsOutpacedTitle: "上書き見出し", benefitsOutpacedBody: "上書き本文" };
  const series = (benefitsLast: number) => [
    { id: "ltc_first_insured_persons", points: [{ year: 2021, value: 100 }, { year: 2025, value: 101 }] },
    { id: "care_certified_persons", points: [{ year: 2021, value: 100 }, { year: 2025, value: 108 }] },
    { id: "ltc_benefit_total_yen", points: [{ year: 2021, value: 100 }, { year: 2025, value: benefitsLast }] },
  ];
  const outpaced = buildCareStepCopy(series(112), "府中市", [], overrides)[2];
  assert.deepEqual([outpaced.title, outpaced.body], ["上書き見出し", "上書き本文"]);
  const slower = buildCareStepCopy(series(104), "府中市", [], overrides)[2];
  assert.equal(slower.title, "給付費は、増えた");
  assert.doesNotMatch(slower.body, /上書き/);
});
