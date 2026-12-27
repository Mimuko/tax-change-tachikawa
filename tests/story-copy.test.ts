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

test("立川市×介護の確定V1は設定から渡し、共通の既定文は残す", () => {
  const tachikawa = json("config/stories/tachikawa-care.json");
  const nerima = json("config/stories/nerima-care.json");
  assert.equal(
    tachikawa.copy.certifiedBody,
    "要支援・要介護の認定者総数です。第2号被保険者も含むため、第1号被保険者数との比率はここでは示しません。",
  );
  assert.equal(tachikawa.copy.benefitsOutpacedTitle, "給付費は、認定者数より大きく伸びた");
  assert.equal(
    tachikawa.copy.benefitsOutpacedBody,
    "介護保険給付費の総額です。同じ期間で比べると、認定者数より増加率が大きくなっています。",
  );
  assert.equal(tachikawa.copy.gapFollowUp, "続いて、東京都全体の介護職員の給与の変化を参考に見ます。");
  assert.equal(
    tachikawa.copy.recapLead,
    "本編で見た指標を、立川市の値と東京都の参考値に分けて振り返ります。",
  );
  assert.equal(tachikawa.copy.recapReferenceSalaryCompact, true);
  assert.match(readFileSync("src/stories/care-copy.ts", "utf8"), /加入者数との比率はここでは示しません/);
  assert.match(readFileSync("src/stories/care-copy.ts", "utf8"), /給付費は、認定者より大きく伸びた/);
  assert.equal(nerima.copy.certifiedBody, undefined);
  assert.equal(nerima.copy.benefitsOutpacedTitle, undefined);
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
