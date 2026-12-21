import { DollarSign, Percent, Layers, Clock, BarChart3, Building2 } from 'lucide-react';
import { formatCAD } from '../utils/mortgage';
import { DATA_UNAVAILABLE_TEXT } from '../data/verifiedCatalog';
import ProvenanceBadge from './ProvenanceBadge';

export default function KpiCards({ resolved, rates }) {
  const priceMetric = resolved.primaryPriceMetric;
  const avgMetric = resolved.averageSalePriceMetric;
  const medianMetric = resolved.medianSalePriceMetric;
  const moiMetric = resolved.moiMetric;
  const ldomMetric = resolved.ldomMetric;
  const nhpiMetric = resolved.nhpiLatest;
  const rentMetric = resolved.cmhcRent2Bed;
  const startsMetric = resolved.cmhcHousingStarts;

  return (
    <section aria-labelledby="big-numbers-heading" className="space-y-4">
      <div>
        <h2
          id="big-numbers-heading"
          className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
        >
          Verified Market Numbers — {resolved.shortLocationLabel} ({resolved.propertyLabel})
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Every number below links directly to its official Canadian primary source. Blank board metrics show &quot;{DATA_UNAVAILABLE_TEXT}&quot;.
        </p>
      </div>

      {/* Top Row: The 4 Big Resale & Borrowing Numbers */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Verified Home Price */}
        <article className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                {priceMetric?.label?.includes('HPI') || (resolved.trrebArea && resolved.propertyTypeId !== 'all')
                  ? 'MLS® HPI Benchmark'
                  : 'Average Home Price'}
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                <DollarSign className="h-4 w-4" />
              </div>
            </div>

            {priceMetric ? (
              <>
                <p className="font-display mt-3 text-3xl font-bold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                  {formatCAD(priceMetric.value)}
                </p>
                {avgMetric && avgMetric.id !== priceMetric.id ? (
                  <p className="mt-1.5 text-xs text-zinc-600 tabular-nums dark:text-zinc-300">
                    Avg sold: <strong>{formatCAD(avgMetric.value)}</strong>
                    {medianMetric ? ` • Median: ${formatCAD(medianMetric.value)}` : ''}
                  </p>
                ) : null}
              </>
            ) : (
              <p className="mt-3 text-sm font-semibold text-zinc-500 dark:text-zinc-400">
                {DATA_UNAVAILABLE_TEXT}
              </p>
            )}

            <div className="mt-3">
              <ProvenanceBadge metric={priceMetric} />
            </div>
          </div>

          <p className="mt-4 border-t border-zinc-100 pt-3 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            What a typical {resolved.propertyLabel.toLowerCase()} sells for here according to the official board report.
          </p>
        </article>

        {/* Card 2: Live Bank of Canada Borrowing Costs */}
        <article className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Borrowing Cost (Live BoC)
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                <Percent className="h-4 w-4" />
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <div>
                <span className="block text-[10px] font-medium text-zinc-500 dark:text-zinc-400">BoC Policy</span>
                <span className="font-display text-lg font-bold text-zinc-950 tabular-nums dark:text-white">
                  {rates.policyRate.value.toFixed(2)}%
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-medium text-zinc-500 dark:text-zinc-400">Prime Rate</span>
                <span className="font-display text-lg font-bold text-zinc-950 tabular-nums dark:text-white">
                  {rates.primeRate.value.toFixed(2)}%
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-medium text-zinc-500 dark:text-zinc-400">5Y GoC Bond</span>
                <span className="font-display text-lg font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                  {rates.gocFiveYearBondYield ? `${rates.gocFiveYearBondYield.value.toFixed(2)}%` : '—'}
                </span>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-xl bg-zinc-50 p-2.5 dark:bg-zinc-950/70">
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  5-Yr Fixed
                </span>
                <span className="text-sm font-bold text-zinc-900 tabular-nums dark:text-zinc-100">
                  {rates.fixedFiveYear.value.toFixed(2)}%
                </span>
                <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">
                  {rates.fixedFiveYear.seriesCodeOrTable} ({rates.fixedFiveYear.asOfDate})
                </span>
              </div>
              <div className="border-l border-zinc-200 pl-2.5 dark:border-zinc-800">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  5-Yr Variable
                </span>
                <span className="text-sm font-bold text-zinc-900 tabular-nums dark:text-zinc-100">
                  {rates.variableFiveYear.value.toFixed(2)}%
                </span>
                <span className="block text-[10px] text-zinc-500 dark:text-zinc-400">
                  {rates.variableFiveYear.seriesCodeOrTable} ({rates.variableFiveYear.asOfDate})
                </span>
              </div>
            </div>

            <div className="mt-3">
              <ProvenanceBadge metric={rates.policyRate} />
            </div>
          </div>

          <p className="mt-4 border-t border-zinc-100 pt-3 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            Fixed = payment stays the same (follows the 5Y GoC Bond). Variable = payment can change (follows Prime).
          </p>
        </article>

        {/* Card 3: Houses for Sale (Months of Inventory) */}
        <article className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Houses for Sale (MOI)
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                <Layers className="h-4 w-4" />
              </div>
            </div>

            {moiMetric ? (
              <div className="mt-3 flex items-baseline gap-1.5">
                <p className="font-display text-3xl font-bold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                  {moiMetric.value.toFixed(1)}
                </p>
                <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">months</span>
              </div>
            ) : (
              <p className="mt-3 text-sm font-semibold text-zinc-500 dark:text-zinc-400">
                {DATA_UNAVAILABLE_TEXT}
              </p>
            )}

            {resolved.activeListingsMetric ? (
              <p className="mt-1 text-xs text-zinc-600 tabular-nums dark:text-zinc-300">
                Active listings: <strong>{resolved.activeListingsMetric.value.toLocaleString('en-CA')}</strong>
              </p>
            ) : null}

            <div className="mt-3">
              <ProvenanceBadge metric={moiMetric} />
            </div>
          </div>

          <p className="mt-4 border-t border-zinc-100 pt-3 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            Lots of houses = buyers can be picky. Few houses = buyers have to compete.
          </p>
        </article>

        {/* Card 4: Price Speed (Days on Market) */}
        <article className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Price Speed (Avg LDOM)
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                <Clock className="h-4 w-4" />
              </div>
            </div>

            {ldomMetric ? (
              <div className="mt-3 flex items-baseline gap-1.5">
                <p className="font-display text-3xl font-bold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                  {ldomMetric.value}
                </p>
                <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">days</span>
              </div>
            ) : (
              <p className="mt-3 text-sm font-semibold text-zinc-500 dark:text-zinc-400">
                {DATA_UNAVAILABLE_TEXT}
              </p>
            )}

            {resolved.spLpMetric ? (
              <p className="mt-1 text-xs text-zinc-600 tabular-nums dark:text-zinc-300">
                Avg Sold / Asking Price: <strong>{resolved.spLpMetric.value}%</strong>
              </p>
            ) : null}

            <div className="mt-3">
              <ProvenanceBadge metric={ldomMetric} />
            </div>
          </div>

          <p className="mt-4 border-t border-zinc-100 pt-3 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            How fast a house gets bought after going up for sale (official TRREB Listing Days on Market).
          </p>
        </article>
      </div>

      {/* Second Row: Official Statistics Canada & CMHC Primary Benchmarks */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* StatCan New Housing Price Index */}
        <article className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                New Housing Price Index (StatCan)
              </span>
              <BarChart3 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            {nhpiMetric ? (
              <div className="mt-2.5 flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
                  {nhpiMetric.value.toFixed(1)}
                </span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">(Dec 2016 = 100)</span>
              </div>
            ) : (
              <p className="mt-2.5 text-sm font-semibold text-zinc-500 dark:text-zinc-400">
                {DATA_UNAVAILABLE_TEXT}
              </p>
            )}
            <div className="mt-2.5">
              <ProvenanceBadge metric={nhpiMetric} />
            </div>
          </div>
          <p className="mt-3 border-t border-zinc-100 pt-2.5 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            Tracks builder prices for brand-new homes compared to December 2016 (= 100) in {nhpiMetric?.geography || resolved.shortLocationLabel}.
          </p>
        </article>

        {/* CMHC Official 2-Bedroom Average Rent */}
        <article className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Official 2-Bed Apartment Rent (CMHC)
              </span>
              <Building2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            </div>
            {rentMetric ? (
              <div className="mt-2.5 flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
                  {formatCAD(rentMetric.value)}
                </span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">/month</span>
              </div>
            ) : (
              <p className="mt-2.5 text-sm font-semibold text-zinc-500 dark:text-zinc-400">
                {DATA_UNAVAILABLE_TEXT}
              </p>
            )}
            <div className="mt-2.5">
              <ProvenanceBadge metric={rentMetric} />
            </div>
          </div>
          <p className="mt-3 border-t border-zinc-100 pt-2.5 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            CMHC annual survey average across all occupied &amp; vacant 2-bedroom purpose-built apartments in {rentMetric?.geography || resolved.shortLocationLabel} (newly listed units often ask more).
          </p>
        </article>

        {/* CMHC Housing Starts SAAR */}
        <article className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                New Home Construction Pace (CMHC)
              </span>
              <Layers className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            {startsMetric ? (
              <div className="mt-2.5 flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
                  {startsMetric.value.toLocaleString('en-CA')}
                </span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">homes/yr pace</span>
              </div>
            ) : (
              <p className="mt-2.5 text-sm font-semibold text-zinc-500 dark:text-zinc-400">
                {DATA_UNAVAILABLE_TEXT}
              </p>
            )}
            <div className="mt-2.5">
              <ProvenanceBadge metric={startsMetric} />
            </div>
          </div>
          <p className="mt-3 border-t border-zinc-100 pt-2.5 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            Seasonally adjusted annual pace of new homes starting construction in {startsMetric?.geography || resolved.geo.province}.
          </p>
        </article>
      </div>
    </section>
  );
}
