import { Sun, CloudSun, Flame, AlertTriangle, ArrowLeft } from 'lucide-react';
import { getMarketStatus, getMarketWeatherSummary, PROPERTY_TYPES } from '../utils/mortgage';
import { t } from '../utils/i18n';

const TONE_STYLES = {
  emerald: {
    container:
      'border-emerald-200/90 bg-gradient-to-br from-emerald-50/90 via-white to-white dark:border-emerald-900/70 dark:from-emerald-950/40 dark:via-zinc-900 dark:to-zinc-900',
    badge:
      'bg-emerald-600 text-white shadow-xs shadow-emerald-600/20 dark:bg-emerald-500 dark:text-zinc-950',
    subpill:
      'border-emerald-200 bg-emerald-100/70 text-emerald-900 dark:border-emerald-800/80 dark:bg-emerald-950/70 dark:text-emerald-200',
    dot: 'bg-emerald-500',
    icon: Sun,
  },
  amber: {
    container:
      'border-amber-200/90 bg-gradient-to-br from-amber-50/90 via-white to-white dark:border-amber-900/70 dark:from-amber-950/35 dark:via-zinc-900 dark:to-zinc-900',
    badge:
      'bg-amber-500 text-zinc-950 shadow-xs shadow-amber-500/20 dark:bg-amber-400 dark:text-zinc-950',
    subpill:
      'border-amber-200 bg-amber-100/70 text-amber-900 dark:border-amber-800/80 dark:bg-amber-950/70 dark:text-amber-200',
    dot: 'bg-amber-500',
    icon: CloudSun,
  },
  rose: {
    container:
      'border-rose-200/90 bg-gradient-to-br from-rose-50/90 via-white to-white dark:border-rose-900/70 dark:from-rose-950/35 dark:via-zinc-900 dark:to-zinc-900',
    badge:
      'bg-rose-600 text-white shadow-xs shadow-rose-600/20 dark:bg-rose-500 dark:text-white',
    subpill:
      'border-rose-200 bg-rose-100/70 text-rose-900 dark:border-rose-800/80 dark:bg-rose-950/70 dark:text-rose-200',
    dot: 'bg-rose-500',
    icon: Flame,
  },
};

export default function MarketWeatherHero({
  city,
  resolved,
  propertyTypeId,
  reportMonth,
  onResetArea,
  lang = 'en',
}) {
  const status = getMarketStatus(resolved.salesToNewListingsRatio);
  const style = TONE_STYLES[status.tone];
  const WeatherIcon = style.icon;
  const propertyLabel = PROPERTY_TYPES.find((p) => p.id === propertyTypeId)?.label ?? 'All Homes';
  const summary = getMarketWeatherSummary(city, resolved, propertyTypeId);
  const badgeText =
    status.key === 'buyer'
      ? t(lang, 'buyerBadge')
      : status.key === 'balanced'
      ? t(lang, 'balancedBadge')
      : t(lang, 'sellerBadge');
  const subText =
    status.key === 'buyer'
      ? t(lang, 'buyerSub')
      : status.key === 'balanced'
      ? t(lang, 'balancedSub')
      : t(lang, 'sellerSub');

  return (
    <section
      aria-labelledby="market-weather-heading"
      className={`rounded-2xl border p-5 shadow-xs transition-colors sm:p-8 ${style.container}`}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            <span>{t(lang, 'weatherTitle')}</span>
            <span aria-hidden="true">•</span>
            <span className="text-zinc-900 dark:text-zinc-100">{resolved.locationLabel}</span>
            <span aria-hidden="true">•</span>
            <span>{propertyLabel}</span>
            <span aria-hidden="true">•</span>
            <span>
              {resolved.isOfficialBoard
                ? `Official Board Data (${resolved.boardSource})`
                : resolved.isNeighbourhoodTypeEstimate
                ? 'Modelled neighbourhood-by-type estimate'
                : resolved.isTypeBreakdown
                ? 'Modelled type-breakdown estimate'
                : 'Regional estimate'}{' '}
              • {reportMonth}
            </span>
          </div>

          {resolved.isNeighbourhood ? (
            <button
              type="button"
              onClick={onResetArea}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to all of {city.shortName}
            </button>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center gap-2.5 sm:gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold sm:text-base ${style.badge}`}
            >
              <WeatherIcon className="h-4.5 w-4.5 shrink-0" strokeWidth={2.3} />
              {badgeText}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${style.subpill}`}
            >
              <span className={`h-2 w-2 rounded-full ${style.dot}`} />
              {subText}
            </span>
          </div>

          <h1 id="market-weather-heading" className="sr-only">
            {resolved.locationLabel} {propertyLabel} Market Weather: {status.badge}
          </h1>

          <p className="mt-4 text-base leading-relaxed text-zinc-700 dark:text-zinc-200 sm:text-lg">
            {summary}
          </p>

          {resolved.vibe ? (
            <p className="mt-2.5 rounded-xl border border-zinc-200/80 bg-white/80 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-300">
              <strong className="text-zinc-900 dark:text-white">Area snapshot:</strong> {resolved.vibe}
            </p>
          ) : null}

          {resolved.salesVolume === 'Low' ? (
            <p className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                Few homes sold here recently, so one big mansion or small condo can make the average jump around.
              </span>
            </p>
          ) : null}

          <p className="mt-2.5 text-xs text-zinc-500 dark:text-zinc-400">
            {resolved.isOfficialBoard
              ? `Backed by published ${reportMonth} figures from ${resolved.boardSource} (${resolved.priceMetricLabel}). Monthly resale reports update once per month (not minute-by-minute).`
              : `This colour badge uses our ${reportMonth} regional estimate (smaller towns and sub-areas do not publish a free monthly board feed).`}
            {resolved.isNeighbourhoodTypeEstimate
              ? ' The neighbourhood-by-type price, months of inventory, days on market, and ratio behind it are modelled estimates synthesized from the area and city figures, not measured stats.'
              : resolved.isTypeBreakdown
              ? ' The detached / townhouse / condo figures behind it are modelled offsets from all homes, not measured per-type board stats.'
              : ''}
          </p>
        </div>

        {/* 5-second quick legend */}
        <div className="flex shrink-0 flex-wrap gap-3 lg:flex-col lg:border-l lg:border-zinc-200/80 lg:pl-6 dark:lg:border-zinc-800">
          <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
            <span>
              <strong className="text-zinc-900 dark:text-zinc-100">Green:</strong> Good for buyers
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500" />
            <span>
              <strong className="text-zinc-900 dark:text-zinc-100">Amber:</strong> Fair for both
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500" />
            <span>
              <strong className="text-zinc-900 dark:text-zinc-100">Red:</strong> Sellers winning
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
