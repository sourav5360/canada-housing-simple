import { Gauge } from 'lucide-react';
import { getMarketStatus } from '../utils/mortgage';
import { DATA_UNAVAILABLE_TEXT } from '../data/verifiedCatalog';
import ProvenanceBadge from './ProvenanceBadge';

export default function CompetitionMeter({ locationName, snlrMetric }) {
  if (!snlrMetric) {
    return (
      <section
        aria-labelledby="competition-meter-heading"
        className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div>
          <div className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-zinc-400" />
            <h2 id="competition-meter-heading" className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
              Competition Meter — {locationName}
            </h2>
          </div>
          <p className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm font-semibold text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
            {DATA_UNAVAILABLE_TEXT}
          </p>
          <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            Sales-to-New-Listings Ratio is shown only when published directly by an approved primary board (TRREB Market Watch or CREA National Statistics).
          </p>
        </div>
      </section>
    );
  }

  const snlr = snlrMetric.value;
  const clamped = Math.max(0, Math.min(100, snlr));
  const status = getMarketStatus(clamped);
  const angleDeg = -90 + (clamped / 100) * 180;

  const toneBadge = {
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
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2
              id="competition-meter-heading"
              className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50"
            >
              Competition Meter
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Sales-to-New-Listings Ratio in {locationName} — no math required.
            </p>
          </div>
          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${toneBadge[status.tone]}`}>
            {status.shortWinner}
          </span>
        </div>

        {/* Visual Semi-Circular Speedometer Gauge */}
        <div className="mx-auto mt-5 max-w-[310px]">
          <svg viewBox="0 0 260 155" className="w-full overflow-visible" role="img" aria-label={`Competition gauge at ${clamped}%`}>
            <path d="M 30 135 A 100 100 0 0 1 114.36 36.23" fill="none" stroke="#10b981" strokeWidth="18" strokeLinecap="butt" />
            <path d="M 114.36 36.23 A 100 100 0 0 1 175.40 45.90" fill="none" stroke="#f59e0b" strokeWidth="18" strokeLinecap="butt" />
            <path d="M 175.40 45.90 A 100 100 0 0 1 230 135" fill="none" stroke="#f43f5e" strokeWidth="18" strokeLinecap="butt" />

            <text x="16" y="150" fontSize="10" className="fill-zinc-400 font-medium">0%</text>
            <text x="100" y="22" fontSize="10" className="fill-zinc-400 font-medium">45%</text>
            <text x="174" y="34" fontSize="10" className="fill-zinc-400 font-medium">65%</text>
            <text x="220" y="150" fontSize="10" className="fill-zinc-400 font-medium">100%</text>

            <g transform={`rotate(${angleDeg} 130 135)`}>
              <line x1="130" y1="135" x2="130" y2="54" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" className="text-zinc-900 dark:text-zinc-100" />
              <circle cx="130" cy="135" r="7" fill="currentColor" className="text-zinc-900 dark:text-zinc-100" />
              <circle cx="130" cy="135" r="3" fill="#ffffff" className="dark:fill-zinc-900" />
            </g>
          </svg>

          <div className="-mt-2 text-center">
            <p className="font-display text-3xl font-bold text-zinc-950 tabular-nums dark:text-white">
              {clamped.toFixed(1)}%
            </p>
            <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">{status.needleSummary}</p>
          </div>
        </div>
      </div>

      <div className="mt-5 space-y-2 border-t border-zinc-100 pt-3.5 dark:border-zinc-800">
        <ProvenanceBadge metric={snlrMetric} />
        <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          Out of every 100 new homes put up for sale, about <strong>{Math.round(clamped)}</strong> are selling. Under 45% = buyers win; 45%–65% = balanced; over 65% = sellers win.
        </p>
      </div>
    </section>
  );
}
