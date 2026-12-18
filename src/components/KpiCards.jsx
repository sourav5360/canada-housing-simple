import { TrendingUp, TrendingDown, Minus, DollarSign, Percent, Layers, Clock } from 'lucide-react';
import { formatCAD, formatShortDate } from '../utils/mortgage';
import { t } from '../utils/i18n';

function TrendPill({ delta, label, goodWhenUp = false, neutral = false }) {
  const isFlat = Math.abs(delta) < 0.005;
  const isUp = delta > 0;

  let toneClasses =
    'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';
  if (!isFlat && !neutral) {
    const isGood = goodWhenUp ? isUp : !isUp;
    toneClasses = isGood
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
      : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${toneClasses}`}
    >
      {isFlat ? (
        <Minus className="h-3.5 w-3.5" />
      ) : isUp ? (
        <TrendingUp className="h-3.5 w-3.5" />
      ) : (
        <TrendingDown className="h-3.5 w-3.5" />
      )}
      <span>{label}</span>
    </span>
  );
}

export default function KpiCards({ resolved, rates, reportMonth, lang = 'en' }) {
  const priceChangePct =
    resolved.previousMonthPrice > 0
      ? ((resolved.averagePrice - resolved.previousMonthPrice) / resolved.previousMonthPrice) * 100
      : 0;
  const priceTrendLabel =
    Math.abs(priceChangePct) < 0.05
      ? `0.0% ${t(lang, 'vsLastMo')}`
      : `${priceChangePct > 0 ? '+' : ''}${priceChangePct.toFixed(1)}% ${t(lang, 'vsLastMo')}`;

  const policyVal = rates.policyRate.value;
  const policyPrev = rates.policyRate.previousValue ?? policyVal;
  const policyDiff = Number((policyVal - policyPrev).toFixed(2));
  const rateTrendLabel =
    Math.abs(policyDiff) < 0.005
      ? t(lang, 'steadyVsUpdate')
      : `${policyDiff > 0 ? '+' : ''}${policyDiff.toFixed(2)}% ${t(lang, 'vsLastUpdate')}`;

  // No measured prior-month MOI/DOM exists in the dataset, so there is no
  // trend to show — only an honest "no prior-month data" pill.
  const moiTrendLabel = t(lang, 'noPriorMonthData');
  const domTrendLabel = t(lang, 'noPriorMonthData');

  return (
    <section aria-labelledby="big-numbers-heading">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="big-numbers-heading"
            className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
          >
            {t(lang, 'bigNumbersTitle')} — {resolved.shortLocationLabel}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {t(lang, 'bigNumbersSub', reportMonth)}
          </p>
          {resolved.isNeighbourhoodTypeEstimate ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {t(lang, 'modelledNeighbourhoodTypeNote')}
            </p>
          ) : resolved.isTypeBreakdown ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {t(lang, 'modelledTypeNote')}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Average / Benchmark Home Price */}
        <article className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                {t(lang, 'typicalPrice')}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                <DollarSign className="h-4 w-4" />
              </div>
            </div>
            <p className="font-display mt-3 text-3xl font-bold tracking-tight text-zinc-950 tabular-nums dark:text-white">
              {formatCAD(resolved.averagePrice)}
            </p>
            <div className="mt-2.5">
              <TrendPill delta={priceChangePct} label={priceTrendLabel} goodWhenUp={false} />
            </div>
          </div>
          <p className="mt-4 border-t border-zinc-100 pt-3 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            {t(lang, 'typicalPriceNote', reportMonth)}
          </p>
        </article>

        {/* Card 2: Borrowing Cost */}
        <article className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                {t(lang, 'borrowingCost')}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                <Percent className="h-4 w-4" />
              </div>
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-2">
              <div>
                <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  {t(lang, 'bocPolicy')}
                </span>
                <span className="font-display text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
                  {rates.policyRate.value.toFixed(2)}%
                </span>
                <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">
                  {formatShortDate(rates.policyRate.date)}
                </span>
              </div>
              <div className="text-right">
                <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  {t(lang, 'primeRate')}
                </span>
                <span className="font-display text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
                  {rates.primeRate.value.toFixed(2)}%
                </span>
                <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">
                  {formatShortDate(rates.primeRate.date)}
                </span>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-zinc-50 p-2.5 dark:bg-zinc-950/70">
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {t(lang, 'fixed5Yr')}
                </span>
                <span className="text-sm font-bold text-zinc-900 tabular-nums dark:text-zinc-100">
                  {rates.fixedFiveYear.value.toFixed(2)}%
                </span>
                <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">
                  {formatShortDate(rates.fixedFiveYear.date)}
                </span>
              </div>
              <div className="border-l border-zinc-200 pl-2.5 dark:border-zinc-800">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {t(lang, 'variable5Yr')}
                </span>
                <span className="text-sm font-bold text-zinc-900 tabular-nums dark:text-zinc-100">
                  {rates.variableFiveYear.value.toFixed(2)}%
                </span>
                <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">
                  {formatShortDate(rates.variableFiveYear.date)}
                </span>
              </div>
            </div>

            <div className="mt-2.5">
              <TrendPill delta={policyDiff} label={rateTrendLabel} goodWhenUp={false} />
            </div>
          </div>
          <p className="mt-4 border-t border-zinc-100 pt-3 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            {t(lang, 'borrowingCostNote')}
          </p>
        </article>

        {/* Card 3: Houses for Sale (Months of Inventory) */}
        <article className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                {t(lang, 'housesForSale')}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                <Layers className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <p className="font-display text-3xl font-bold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                {resolved.monthsOfInventory.toFixed(1)}
              </p>
              <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                {t(lang, 'monthsLeft')}
              </span>
            </div>
            <div className="mt-2.5">
              <TrendPill delta={0} label={moiTrendLabel} neutral />
            </div>
          </div>
          <p className="mt-4 border-t border-zinc-100 pt-3 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            {t(lang, 'housesForSaleNote')}
          </p>
        </article>

        {/* Card 4: Price Speed (Days on Market) */}
        <article className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                {t(lang, 'priceSpeed')}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <p className="font-display text-3xl font-bold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                {resolved.daysOnMarket}
              </p>
              <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                {t(lang, 'daysToSell')}
              </span>
            </div>
            <div className="mt-2.5">
              <TrendPill delta={0} label={domTrendLabel} neutral />
            </div>
          </div>
          <p className="mt-4 border-t border-zinc-100 pt-3 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            {t(lang, 'priceSpeedNote')}
          </p>
        </article>
      </div>
    </section>
  );
}
