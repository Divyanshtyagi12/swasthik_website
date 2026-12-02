import { RISK_LEVEL_LABELS, RiskLevel } from "@/types/records";

const LEVELS: Record<RiskLevel, { bars: number; color: string; text: string }> = {
  normal: { bars: 1, color: "bg-green-500", text: "text-green-700" },
  borderline: { bars: 2, color: "bg-yellow-400", text: "text-yellow-700" },
  attention: { bars: 3, color: "bg-red-500", text: "text-red-700" },
};

/*
 * The lab's summary of a report, as stacked bars plus a word, so it
 * doesn't rely on colour alone.
 */

export default function RiskMeter({ level }: { level?: RiskLevel }) {
  if (!level) {
    return null;
  }

  const { bars, color, text } = LEVELS[level];

  return (
    <div className="flex items-center gap-2" title="Summary marked by the lab">
      <span className={`text-xs font-medium ${text}`}>
        {RISK_LEVEL_LABELS[level]}
      </span>

      <span className="flex flex-col-reverse gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((bar) => (
          <span
            key={bar}
            className={`block h-1.5 w-6 rounded-sm ${bar <= bars ? color : "bg-gray-200"}`}
          />
        ))}
      </span>
    </div>
  );
}
