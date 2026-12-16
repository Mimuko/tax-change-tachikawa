"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { resolveDataGapCopy } from "../lib/data-gap-copy";
import { formatUnit } from "../lib/format-unit";
import type { SupportConnectionDetailItem } from "../lib/support-connection-detail";
import type { SupportConnectionIndicator } from "../types/support-connection";

type Point = { year: number; value: number };
type Provenance = { title: string; definition: string; unit: string; sha256?: string; note?: string };

type MetricSeries = {
  label: string;
  unit: string;
  points: Point[];
  provenance: Provenance;
};

type PremiumStandard = {
  definition: string;
  sourceUrl: string;
  periods: { label: string; range: string; value: number }[];
};

export type DetailItem =
  | SupportConnectionDetailItem
  | {
      id: string;
      title: string;
      kind: "metrics";
      metrics: MetricSeries[];
    }
  | {
      id: string;
      title: string;
      kind: "premium";
      premiumStandard: PremiumStandard;
      metrics: MetricSeries[];
    }
  | {
      id: string;
      title: string;
      kind: "unavailable";
      note: string;
    }
  | {
      id: string;
      title: string;
      kind: "source";
      /** ページごとの原典・期間・加工方法。config/stories の sourceNote を渡す。 */
      note: string;
      sourcePage: string;
      dataHref: string;
    };

const formatValue = (value: number, unit: string) => {
  if (unit === "人" || unit === "学級" || unit === "件") return `${value.toLocaleString("ja-JP")}${unit}`;
  if (unit === "単位" || unit === "establishments") return `${value.toLocaleString("ja-JP")}単位`;
  if (unit === "fte" || unit === "常勤換算") return `${value.toLocaleString("ja-JP")}（常勤換算）`;
  if (unit === "円" || unit.includes("円")) {
    if (value >= 100_000_000) {
      return `${(value / 100_000_000).toLocaleString("ja-JP", { maximumFractionDigits: 1 })}億円`;
    }
    return `${value.toLocaleString("ja-JP")}円`;
  }
  return value.toLocaleString("ja-JP");
};

const changePct = (points: Point[]) => ((points.at(-1)!.value - points[0].value) / points[0].value) * 100;
const yoyPct = (points: Point[]) => {
  const latest = points.at(-1)!;
  const prev = points.at(-2);
  if (!prev) return null;
  return ((latest.value - prev.value) / prev.value) * 100;
};

function formatSupportValue(value: number, unit: SupportConnectionIndicator["observations"][number]["unit"]) {
  const formatted = value.toLocaleString("ja-JP", {
    maximumFractionDigits: unit === "percent" ? 1 : 0,
  });
  const suffix =
    unit === "percent" ? "%" : unit === "cases" ? "件" : unit === "households" ? "世帯" : "人";
  return `${formatted}${suffix}`;
}

function SupportConnectionBlock({ item }: { item: SupportConnectionDetailItem }) {
  return (
    <div className="detail-body">
      {item.data.indicators.map((indicator) => {
        const latest = indicator.observations.at(-1);
        return (
          <div className="detail-metric" key={indicator.metricId}>
            <p className="detail-metric-name">{indicator.label}</p>
            {latest ? (
              <dl className="detail-stats">
                <div>
                  <dt>最新値（{latest.periodLabel}）</dt>
                  <dd>{formatSupportValue(latest.value, latest.unit)}</dd>
                </div>
                <div>
                  <dt>回答母数</dt>
                  <dd>{latest.sampleSize ? `n=${latest.sampleSize.toLocaleString("ja-JP")}` : "公表値なし"}</dd>
                </div>
              </dl>
            ) : null}
            {indicator.observations.length ? (
              <table>
                <caption>{indicator.label}</caption>
                <thead>
                  <tr>
                    <th scope="col">時点</th>
                    <th scope="col">値</th>
                    <th scope="col">回答母数</th>
                  </tr>
                </thead>
                <tbody>
                  {indicator.observations.map((observation) => (
                    <tr key={`${indicator.metricId}-${observation.periodLabel}`}>
                      <th scope="row">{observation.periodLabel}</th>
                      <td>{formatSupportValue(observation.value, observation.unit)}</td>
                      <td>
                        {observation.sampleSize
                          ? `n=${observation.sampleSize.toLocaleString("ja-JP")}`
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
            <p><strong>対象:</strong> {indicator.population}</p>
            {indicator.sourceQuestion ? <p><strong>設問:</strong> {indicator.sourceQuestion}</p> : null}
            {indicator.multipleResponse ? <p>複数回答のため、ほかの項目とは合算できません。</p> : null}
            {indicator.caveat ? <p><strong>注意:</strong> {indicator.caveat}</p> : null}
            <p><strong>定義:</strong> {indicator.provenance.definition}</p>
            <p>
              <strong>出典:</strong>{" "}
              <a href={indicator.provenance.sourceUrl} target="_blank" rel="noopener noreferrer">
                {indicator.provenance.title} ↗
              </a>
            </p>
          </div>
        );
      })}

      {item.data.gaps.map((gap) => {
        const copy = resolveDataGapCopy(gap, { place: item.placeLabel, label: "支援への到達" });
        return (
          <div className="detail-metric" key={gap.id}>
            <p className="detail-metric-name">{copy.title}</p>
            <p>{copy.body}</p>
            {gap.sourceUrl ? (
              <p>
                <a href={gap.sourceUrl} target="_blank" rel="noopener noreferrer">
                  {gap.sourceLabel ?? "関連する原典"}を見る ↗
                </a>
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function MetricBlock({ metric }: { metric: MetricSeries }) {
  const points = metric.points;
  const first = points[0];
  const latest = points.at(-1)!;
  const fiveYear = changePct(points);
  const yoy = yoyPct(points);

  return (
    <div className="detail-metric">
      <p className="detail-metric-name">{metric.label}</p>
      <dl className="detail-stats">
        <div>
          <dt>最新値（{latest.year}年度）</dt>
          <dd>{formatValue(latest.value, metric.unit)}</dd>
        </div>
        <div>
          <dt>5年前比（{first.year}→{latest.year}）</dt>
          <dd>{fiveYear >= 0 ? "↑" : "↓"} {Math.abs(fiveYear).toFixed(1)}%</dd>
        </div>
        <div>
          <dt>前年比</dt>
          <dd>{yoy == null ? "比較不可（前年値なし）" : `${yoy >= 0 ? "↑" : "↓"} ${Math.abs(yoy).toFixed(1)}%`}</dd>
        </div>
      </dl>
      <table>
        <caption>{metric.label}（年度別）</caption>
        <thead>
          <tr>
            <th scope="col">年度</th>
            <th scope="col">値</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.year}>
              <th scope="row">{point.year}</th>
              <td>{formatValue(point.value, metric.unit)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p><strong>定義:</strong> {metric.provenance.definition}</p>
      <p><strong>単位:</strong> {formatUnit(metric.provenance.unit)}</p>
      <p><strong>出典名:</strong> {metric.provenance.title}</p>
    </div>
  );
}

function PremiumStandardBlock({ premiumStandard }: { premiumStandard: PremiumStandard }) {
  return (
    <div className="detail-metric">
      <p className="detail-metric-name">介護保険料基準月額（制度値）</p>
      <table>
        <caption>期ごとの基準月額</caption>
        <thead>
          <tr>
            <th scope="col">期</th>
            <th scope="col">対象年度</th>
            <th scope="col">基準月額</th>
          </tr>
        </thead>
        <tbody>
          {premiumStandard.periods.map((period) => (
            <tr key={period.label}>
              <th scope="row">{period.label}</th>
              <td>{period.range}</td>
              <td>{period.value.toLocaleString("ja-JP")}円/月</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p><strong>定義:</strong> {premiumStandard.definition}</p>
      <p>
        <a href={premiumStandard.sourceUrl} target="_blank" rel="noopener noreferrer" aria-label="基準月額の原典を開く（外部サイト）">
          基準月額の原典を開く ↗
        </a>
      </p>
    </div>
  );
}

function DetailBody({ item }: { item: DetailItem }) {
  if (item.kind === "support-connection") {
    return <SupportConnectionBlock item={item} />;
  }

  if (item.kind === "unavailable") {
    return (
      <div className="detail-body">
        {item.note ? (
          <p>{item.note}</p>
        ) : (
          <p>
            対象の自治体単位で継続比較できる公開データを、今回の調査範囲では確認できていません。
          </p>
        )}
      </div>
    );
  }

  if (item.kind === "source") {
    return (
      <div className="detail-body">
        <p>{item.note}</p>
        <p>
          <a href={item.sourcePage} target="_blank" rel="noopener noreferrer" aria-label="原典の掲載ページを開く（外部サイト）">
            原典の掲載ページを開く ↗
          </a>
        </p>
        <p><Link href={item.dataHref}>定義・加工方法・照合情報を見る →</Link></p>
      </div>
    );
  }

  if (item.kind === "premium") {
    return (
      <div className="detail-body">
        <PremiumStandardBlock premiumStandard={item.premiumStandard} />
        {item.metrics.map((metric) => (
          <MetricBlock key={metric.label} metric={metric} />
        ))}
      </div>
    );
  }

  return (
    <div className="detail-body">
      {item.metrics.map((metric) => (
        <MetricBlock key={metric.label} metric={metric} />
      ))}
    </div>
  );
}

export default function DetailAccordion({ items }: { items: DetailItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const baseId = useId();

  return (
    <section className="detail-section" aria-labelledby={`${baseId}-heading`}>
      <div className="detail-inner">
        <p className="eyebrow">詳細データ</p>
        <h2 id={`${baseId}-heading`}>
          気になったところから、<br className="mobile-only-break" />詳しく見る
        </h2>
        <p>気になった項目から、具体的な数値・定義・出典を確認できます。</p>
        <div className="detail-list">
          {items.map((item, index) => {
            const isOpen = openId === item.id;
            const panelId = `${baseId}-panel-${item.id}`;
            const buttonId = `${baseId}-btn-${item.id}`;
            return (
              <div key={item.id} className={`detail-item${isOpen ? " is-open" : ""}`}>
                <button
                  type="button"
                  id={buttonId}
                  className="detail-row"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                >
                  <span className="detail-num">0{index + 1}</span>
                  <span className="detail-title">{item.title}</span>
                  <span className="detail-plus" aria-hidden="true">{isOpen ? "−" : "+"}</span>
                </button>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className="detail-popover"
                  inert={!isOpen}
                >
                  <div className="detail-popover-inner">
                    <DetailBody item={item} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
