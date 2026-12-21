import { Sun, CloudSun, Flame, HelpCircle, ArrowLeft } from 'lucide-react';
import { getMarketStatus } from '../utils/mortgage';
import { DATA_UNAVAILABLE_TEXT } from '../data/verifiedCatalog';
import ProvenanceBadge from './ProvenanceBadge';

const TONE_STYLES = {
  emerald: {
    container:
      'border-emerald-200/90 bg-gradient-to-br from-emerald-50/90 via-white to-white dark:border-emerald-900/70 dark:from-emerald-950/40 dark:via-zinc-900 dark:to-zinc-900',
    badge: 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950',
    subpill:
      'border-emerald-200 bg-emerald-100/70 text-emerald-900 dark:border-emerald-800/80 dark:bg-emerald-950/70 dark:text-emerald-200',
    dot: 'bg-emerald-500',
    icon: Sun,
  },
  amber: {
    container:
      'border-amber-200/90 bg-gradient-to-br from-amber-50/90 via-white to-white dark:border-amber-900/70 dark:from-amber-950/35 dark:via-zinc-900 dark:to-zinc-900',
    badge: 'bg-amber-500 text-zinc-950 shadow-xs dark:bg-amber-400 dark:text-zinc-950',
    subpill:
      'border-amber-200 bg-amber-100/70 text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/70 dark:text-amber-200',
    dot: 'bg-amber-500',
    icon: CloudSun,
  },
  rose: {
    container:
      'border-rose-200/90 bg-gradient-to-br from-rose-50/90 via-white to-white dark:border-rose-900/70 dark:from-rose-950/35 dark:via-zinc-900 dark:to-zinc-900',
    badge: 'bg-rose-600 text-white shadow-xs dark:bg-rose-500 dark:text-white',
    subpill:
      'border-rose-200 bg-rose-100/70 text-rose-900 dark:border-rose-800/80 dark:bg-rose-950/70 dark:text-rose-200',
    dot: 'bg-rose-500',
    icon: Flame,
  },
  neutral: {
    container:
      'border-zinc-200/90 bg-white dark:border-zinc-800 dark:bg-zinc-900',
    badge: 'bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200',
    subpill:
      'border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300',
    dot: 'bg-zinc-400',
    icon: HelpCircle,
  },
};

export default function MarketWeatherHero({ resolved, onResetSubArea }) {
  const snlr = resolved.snlrMetric;
  const moi = resolved.moiMetric;
  const ldom = resolved.ldomMetric;
  const status = snlr ? getMarketStatus(snlr.value) : null;
  const style = status ? TONE_STYLES[status.tone] : TONE_STYLES.neutral;
  const WeatherIcon = style.icon;

  let summary = '';
  if (!snlr || !status) {
    summary =
      `Local resale board balance metrics (Sales-to-New-Listings Ratio & Months of Inventory) for ${resolved.locationLabel} are unavailable — pending an approved primary source import. ` +
      `Verified Statistics Canada New Housing Price Index, CMHC rental data, CMHC housing starts, and live Bank of Canada interest rates are shown below.`;
  } else if (status.key === 'buyer') {
    summary =
      `In ${resolved.locationLabel}, only ${snlr.value}% of newly listed homes are selling (under 45% = Buyer's Market), with ${moi ? `${moi.value} months of inventory` : 'ample supply'}${ldom ? ` and an average of ${ldom.value} listing days on market` : ''}. ` +
      `Because buyers have plenty of choices right now, you can take your time, compare homes carefully, and negotiate without rushing.`;
  } else if (status.key === 'balanced') {
    summary =
      `In ${resolved.locationLabel}, the Sales-to-New-Listings Ratio sits at ${snlr.value}% (45%–65% = Balanced Market)${moi ? ` with ${moi.value} months of inventory` : ''}. ` +
      `Supply and buyer demand are evenly matched, so neither buyers nor sellers hold an extreme advantage.`;
  } else {
    summary =
      `In ${resolved.locationLabel}, the Sales-to-New-Listings Ratio is ${snlr.value}% (over 65% = Seller's Market)${moi ? ` with ${moi.value} months of inventory` : ''}. ` +
      `Homes are getting bought quickly compared to new listings, giving sellers the upper hand.`;
  }

  return (
    <section
      aria-labelledby="market-weather-heading"
      className={`rounded-2xl border p-5 shadow-xs transition-colors sm:p-8 ${style.container}`}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            <span>The Market Weather Report</span>
            <span aria-hidden="true">•</span>
            <span className="text-zinc-900 dark:text-zinc-100">{resolved.locationLabel}</span>
            <span aria-hidden="true">•</span>
            <span>{resolved.propertyLabel}</span>
          </div>

          {resolved.subArea ? (
            <button
              type="button"
              onClick={onResetSubArea}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to all of {resolved.geo.shortName}
            </button>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center gap-2.5 sm:gap-3">
            <span className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold sm:text-base ${style.badge}`}>
              <WeatherIcon className="h-4.5 w-4.5 shrink-0" strokeWidth={2.3} />
              {status ? status.badge : DATA_UNAVAILABLE_TEXT}
            </span>
            {status ? (
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${style.subpill}`}>
                <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                {status.sublabel} ({snlr.value}% SNLR)
              </span>
            ) : null}
          </div>

          <h1 id="market-weather-heading" className="sr-only">
            {resolved.locationLabel} Market Weather
          </h1>

          <p className="mt-4 text-base leading-relaxed text-zinc-700 dark:text-zinc-200 sm:text-lg">
            {summary}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <ProvenanceBadge metric={snlr || resolved.nhpiLatest || resolved.cmhcRent2Bed} />
          </div>
        </div>

        {/* 5-second CREA standard legend */}
        <div className="flex shrink-0 flex-wrap gap-3 lg:flex-col lg:border-l lg:border-zinc-200/80 lg:pl-6 dark:lg:border-zinc-800">
          <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
            <span>
              <strong className="text-zinc-900 dark:text-zinc-100">Green (&lt;45%):</strong> Good for buyers
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500" />
            <span>
              <strong className="text-zinc-900 dark:text-zinc-100">Amber (45–65%):</strong> Balanced market
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500" />
            <span>
              <strong className="text-zinc-900 dark:text-zinc-100">Red (&gt;65%):</strong> Sellers winning
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
