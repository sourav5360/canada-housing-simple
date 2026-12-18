import { getMarketStatus } from '../utils/mortgage';
import { t } from '../utils/i18n';

/**
 * Converts a 0–100 percentage into an SVG point on a semi-circle centered at (cx, cy).
 * 0%   => 180 deg (left)
 * 50%  => 90 deg (top)
 * 100% => 0 deg (right)
 */
function polarToCartesian(cx, cy, radius, pct) {
  const angleRad = Math.PI * (1 - pct / 100);
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy - radius * Math.sin(angleRad),
  };
}

function describeArc(cx, cy, radius, startPct, endPct) {
  const start = polarToCartesian(cx, cy, radius, startPct);
  const end = polarToCartesian(cx, cy, radius, endPct);
  const largeArcFlag = endPct - startPct > 50 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export default function CompetitionMeter({ locationName, snlr, isTypeBreakdown = false, isNeighbourhoodTypeEstimate = false, lang = 'en' }) {
  const clamped = Math.max(5, Math.min(95, snlr));
  const status = getMarketStatus(snlr);
  const cx = 160;
  const cy = 152;
  const radius = 114;

  // Needle tip & base
  const needleTip = polarToCartesian(cx, cy, radius - 16, clamped);

  const badgeColors = {
    emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
    amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
    rose: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
  };

  return (
    <section
      aria-labelledby="competition-meter-heading"
      className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="competition-meter-heading"
              className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50"
            >
              {t(lang, 'competitionTitle')}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {t(lang, 'competitionSub', locationName)}
            </p>
          </div>
          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${badgeColors[status.tone]}`}>
            {status.shortWinner}
          </span>
        </div>

        {/* Semi-circular speedometer gauge */}
        <div className="mt-4 flex flex-col items-center">
          <svg
            viewBox="0 0 320 185"
            className="w-full max-w-[320px] overflow-visible"
            role="img"
            aria-label={`Competition Meter at ${snlr} percent: ${status.needleSummary}`}
          >
            {/* Track background */}
            <path
              d={describeArc(cx, cy, radius, 0, 100)}
              fill="none"
              stroke="currentColor"
              className="text-zinc-100 dark:text-zinc-800"
              strokeWidth="22"
              strokeLinecap="butt"
            />

            {/* Green Zone: 0% to 45% (Buyers win) */}
            <path
              d={describeArc(cx, cy, radius, 0, 44.5)}
              fill="none"
              stroke="#10b981"
              strokeWidth="22"
              strokeLinecap="butt"
            />

            {/* Amber Zone: 45% to 65% (Balanced) */}
            <path
              d={describeArc(cx, cy, radius, 45.5, 64.5)}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="22"
              strokeLinecap="butt"
            />

            {/* Red Zone: 65% to 100% (Sellers win) */}
            <path
              d={describeArc(cx, cy, radius, 65.5, 100)}
              fill="none"
              stroke="#f43f5e"
              strokeWidth="22"
              strokeLinecap="butt"
            />

            {/* Threshold tick labels */}
            <text
              x="24"
              y="174"
              className="fill-emerald-700 text-[11px] font-semibold dark:fill-emerald-400"
            >
              {t(lang, 'buyersWin')}
            </text>
            <text
              x="160"
              y="22"
              textAnchor="middle"
              className="fill-amber-700 text-[11px] font-semibold dark:fill-amber-400"
            >
              {t(lang, 'balancedRange')}
            </text>
            <text
              x="296"
              y="174"
              textAnchor="end"
              className="fill-rose-700 text-[11px] font-semibold dark:fill-rose-400"
            >
              {t(lang, 'sellersWin')}
            </text>

            {/* Animated Needle */}
            <line
              x1={cx}
              y1={cy}
              x2={needleTip.x}
              y2={needleTip.y}
              stroke="currentColor"
              className="text-zinc-900 transition-all duration-500 ease-out dark:text-white"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle
              cx={cx}
              cy={cy}
              r="8"
              className="fill-zinc-900 dark:fill-white"
            />
            <circle
              cx={cx}
              cy={cy}
              r="3.5"
              className="fill-white dark:fill-zinc-900"
            />
          </svg>

          <div className="-mt-1 text-center">
            <p className="font-display text-3xl font-bold text-zinc-950 tabular-nums dark:text-white">
              {snlr}%
            </p>
            <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-200">
              {status.needleSummary}
            </p>
          </div>
        </div>
      </div>

      {/* Plain-English ELI5 explanation right below gauge */}
      <div className="mt-5 rounded-xl bg-zinc-50 p-3.5 text-xs leading-relaxed text-zinc-600 dark:bg-zinc-950/70 dark:text-zinc-300">
        {t(lang, 'competitionNote', snlr)}{' '}
        {isNeighbourhoodTypeEstimate
          ? t(lang, 'modelledNeighbourhoodTypeNote')
          : isTypeBreakdown
          ? t(lang, 'modelledTypeNote')
          : ''}
      </div>
    </section>
  );
}
