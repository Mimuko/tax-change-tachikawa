import Link from "next/link";
import type { StoryContext } from "../lib/story-registry";

type FooterData = {
  sourcePage: string;
  latestFiscalYear: number;
};

export default function SiteFooter({ data, context }: { data: FooterData; context: StoryContext }) {
  return (
    <footer>
      <div>
        <p className="footer-mark">税金で、何が変わった？</p>
        <span>{context.municipality.municipalityLabel}の{context.topic.label}をめぐるデータストーリー</span>
      </div>
      <div>
        <p className="ui-label">データと注意事項</p>
        <p>
          本サイトは{context.municipality.municipalityLabel}その他の行政機関が提供・運営する公式サービスではありません。
        </p>
        <p>本サイトは公開されている行政データを独自に収集・整理・可視化するものです。原典の数値・定義等に関するお問い合わせは、各データの掲載元へお願いいたします。</p>
        <p>
          出典:{" "}
          <a
            href={data.sourcePage}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${context.municipality.municipalityLabel}の公開データを開く（外部サイト）`}
          >
            {context.municipality.municipalityLabel}の公開データ
          </a>
          。最終収録{context.topic.id === "childcare" ? "年" : "年度"}: {data.latestFiscalYear}{context.topic.id === "childcare" ? "年（相談件数は年度）" : "年度"}。
        </p>
        <p><Link href={context.dataHref}>定義・加工方法を見る →</Link></p>
      </div>
    </footer>
  );
}
