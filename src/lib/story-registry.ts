import type { DashboardData } from "../types/dashboard";
import type { EducationDashboardData } from "../types/education-dashboard";
import type { ChildcareDashboardData } from "../types/childcare-dashboard";
import tachikawaCareRaw from "../../data/processed/tachikawa/care/dashboard.json";
import nerimaCareRaw from "../../data/processed/nerima/care/dashboard.json";
import fuchuCareRaw from "../../data/processed/fuchu/care/dashboard.json";
import educationRaw from "../../data/processed/tachikawa/education/dashboard.json";
import childcareRaw from "../../data/processed/tachikawa/childcare/dashboard.json";
import tachikawa from "../../config/municipalities/tachikawa.json";
import nerima from "../../config/municipalities/nerima.json";
import fuchu from "../../config/municipalities/fuchu.json";
import care from "../../config/topics/care.json";
import education from "../../config/topics/education.json";
import childcare from "../../config/topics/childcare.json";
import tachikawaCareStory from "../../config/stories/tachikawa-care.json";
import nerimaCareStory from "../../config/stories/nerima-care.json";
import fuchuCareStory from "../../config/stories/fuchu-care.json";
import educationStory from "../../config/stories/tachikawa-education.json";
import childcareStory from "../../config/stories/tachikawa-childcare.json";

type TopicMetrics = Record<
  string,
  { label: string; unit: string; definition: string; comparison: string; periodKind?: string }
>;

type StoryOpening = {
  metricId: string;
  seriesKey: string;
  shortLabel: string;
  color: string;
  periodKind?: string;
};

/** そのページだけに使う文。指定がなければ共通の文を使う。 */
export type StoryCopy = {
  certifiedBody?: string;
  /** 給付費の増加率が認定者数を上回るときだけ使う。 */
  benefitsOutpacedTitle?: string;
  benefitsOutpacedBody?: string;
  gapFollowUp?: string;
  referenceActTitle?: string;
  recapLead?: string;
  /** 都道府県参考の給与説明。未指定なら共通の文を使う。 */
  referenceWageNote?: string;
  /** 振り返りの都道府県参考給与を、地域名の繰り返しを抑えた形で出す。 */
  recapReferenceSalaryCompact?: boolean;
  supportMeanings?: Record<string, string>;
  supportSharedNote?: string;
};

type StoryDefinition = {
  id: string;
  municipality: string;
  topic: string;
  renderer: string;
  opening: StoryOpening[];
  status?: string;
  note?: string;
  /** 詳細の「データの出典」に出す、原典・期間・加工方法の説明。 */
  sourceNote: string;
  copy?: StoryCopy;
  acts?: unknown[];
};

export type StoryData = DashboardData | EducationDashboardData | ChildcareDashboardData;

export type StoryContext = {
  municipality: typeof tachikawa | typeof nerima | typeof fuchu;
  topic: { id: string; label: string; metrics: TopicMetrics };
  story: StoryDefinition;
  href: string;
  dataHref: string;
  data: StoryData;
};

// Register only audited combinations, never all municipality × topic pairs.
export const stories: StoryContext[] = [
  {
    municipality: tachikawa,
    topic: care,
    story: tachikawaCareStory,
    href: `/${tachikawa.id}/${care.id}/`,
    dataHref: `/${tachikawa.id}/${care.id}/data/`,
    data: tachikawaCareRaw as DashboardData,
  },
  {
    municipality: nerima,
    topic: care,
    story: nerimaCareStory as StoryDefinition,
    href: `/${nerima.id}/${care.id}/`,
    dataHref: `/${nerima.id}/${care.id}/data/`,
    data: nerimaCareRaw as DashboardData,
  },
  {
    municipality: fuchu,
    topic: care,
    story: fuchuCareStory as StoryDefinition,
    href: `/${fuchu.id}/${care.id}/`,
    dataHref: `/${fuchu.id}/${care.id}/data/`,
    data: fuchuCareRaw as DashboardData,
  },
  {
    municipality: tachikawa,
    topic: education as StoryContext["topic"],
    story: educationStory as StoryDefinition,
    href: `/${tachikawa.id}/${education.id}/`,
    dataHref: `/${tachikawa.id}/${education.id}/data/`,
    data: educationRaw as EducationDashboardData,
  },
  {
    municipality: tachikawa,
    topic: childcare,
    story: childcareStory as StoryDefinition,
    href: `/${tachikawa.id}/${childcare.id}/`,
    dataHref: `/${tachikawa.id}/${childcare.id}/data/`,
    data: childcareRaw as ChildcareDashboardData,
  },
];

export const defaultStory = stories[0];

for (const context of stories) {
  if (
    context.story.municipality !== context.municipality.id ||
    context.story.topic !== context.topic.id ||
    context.data.place.municipalityCode !== context.municipality.municipalityCode
  ) {
    throw new Error(`Story/dataset identity mismatch: ${context.story.id}`);
  }
  for (const step of context.story.opening) {
    if (!context.topic.metrics[step.metricId]) {
      throw new Error(`Unresolved metric: ${context.story.id}/${step.metricId}`);
    }
    const series = context.data.series as Record<string, unknown>;
    if (!(step.seriesKey in series) || !Array.isArray(series[step.seriesKey])) {
      throw new Error(`Unresolved series: ${context.story.id}/${step.seriesKey}`);
    }
  }
}

export function getStory(municipalityId: string, topicId: string) {
  return stories.find(
    (entry) => entry.municipality.id === municipalityId && entry.topic.id === topicId,
  );
}

export function storyParams() {
  return stories.map(({ municipality: m, topic }) => ({
    municipality: m.id,
    topic: topic.id,
  }));
}
