/** データ側の単位コードを画面用の表記にする。対応のない単位はそのまま出す。 */
const UNIT_LABELS: Record<string, string> = {
  persons: "人",
  classes: "学級",
  cases: "件",
  establishments: "単位",
};

export const formatUnit = (unit: string) => UNIT_LABELS[unit] ?? unit;
