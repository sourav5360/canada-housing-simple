import { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import {
  DATA_UNAVAILABLE_TEXT,
  VERIFIED_GEOGRAPHIES,
  getVerifiedGroups,
  resolveVerifiedSelection,
} from '../data/verifiedCatalog';
import { calculateAffordability, formatCAD, getMarketStatus } from '../utils/mortgage';
import ProvenanceBadge from './ProvenanceBadge';

export default function CityComparison({ selectedPropertyType, rates }) {
  const [sideA, setSideA] = useState({ geoId: 'brampton', subAreaId: 'all' });
  const [sideB, setSideB] = useState({ geoId: 'mississauga', subAreaId: 'all' });
  const groups = useMemo(() => getVerifiedGroups(), []);

  const resA = resolveVerifiedSelection(sideA.geoId, sideA.subAreaId, selectedPropertyType);
  const resB = resolveVerifiedSelection(sideB.geoId, sideB.subAreaId, selectedPropertyType);

  const fixedRate = rates.fixedFiveYear.value;
  const calcA = resA.primaryPriceMetric
    ? calculateAffordability({
        homePrice: resA.primaryPriceMetric.value,
        downPaymentPercent: 20,
        annualRatePercent: fixedRate,
      })
    : null;
  const calcB = resB.primaryPriceMetric
    ? calculateAffordability({
        homePrice: resB.primaryPriceMetric.value,
        downPaymentPercent: 20,
        annualRatePercent: fixedRate,
      })
    : null;

  const renderPicker = (side, setSide, prefix, title) => {
    const geo = VERIFIED_GEOGRAPHIES[side.geoId];
    const subs = Object.entries(geo?.subAreas || {});
    return (
      <div className="space-y-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500">{title}</span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <select
            aria-label={`${title} geography`}
            value={side.geoId}
            onChange={(e) => setSide({ geoId: e.target.value, subAreaId: 'all' })}
            className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          >
            {groups.map((g) => (
              <optgroup key={g.key} label={g.label}>
                {g.ids.map((id) => (
                  <option key={id} value={id}>
                    {VERIFIED_GEOGRAPHIES[id].name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <select
            aria-label={`${title} sub-area`}
            value={side.subAreaId}
            disabled={subs.length === 0}
            onChange={(e) => setSide({ ...side, subAreaId: e.target.value })}
            className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-semibold text-zinc-900 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
          >
            <option value="all">{subs.length > 0 ? `All of ${geo.shortName}` : 'No official sub-areas'}</option>
            {subs.map(([sId, sObj]) => (
              <option key={sId} value={sId}>
                {sObj.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-labelledby="city-compare-heading"
      className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      <h2 id="city-compare-heading" className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl">
        Side-by-Side Verified Comparison ({resA.propertyLabel})
      </h2>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
        Compare any two verified geographies or official TRREB districts side-by-side — zero estimated numbers.
      </p>

      <div className="mt-4 grid grid-cols-1 items-center gap-3 lg:grid-cols-[1fr_auto_1fr]">
        {renderPicker(sideA, setSideA, 'cmp-a', 'First place')}
        <button
          type="button"
          onClick={() => {
            setSideA(sideB);
            setSideB(sideA);
          }}
          aria-label="Swap comparison sides"
          className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
        >
          <ArrowLeftRight className="h-4 w-4" />
        </button>
        {renderPicker(sideB, setSideB, 'cmp-b', 'Second place')}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {[
          { res: resA, calc: calcA },
          { res: resB, calc: calcB },
        ].map(({ res, calc }, idx) => {
          const st = res.snlrMetric ? getMarketStatus(res.snlrMetric.value) : null;
          return (
            <div
              key={`${res.geo.id}-${res.subAreaId}-${idx}`}
              className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-5 dark:border-zinc-800 dark:bg-zinc-950/60"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-zinc-950 dark:text-white">{res.locationLabel}</h3>
                  <p className="text-xs text-zinc-500">{res.geo.province}</p>
                </div>
                {st ? (
                  <span className="rounded-full bg-zinc-200 px-3 py-1 text-xs font-bold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100">
                    {st.shortWinner}
                  </span>
                ) : null}
              </div>

              <dl className="mt-4 divide-y divide-zinc-200/70 text-xs dark:divide-zinc-800">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-zinc-500">Verified Home Price</dt>
                  <dd className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
                    {res.primaryPriceMetric ? formatCAD(res.primaryPriceMetric.value) : DATA_UNAVAILABLE_TEXT}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-zinc-500">20%-Down Monthly Mortgage ({fixedRate.toFixed(2)}%)</dt>
                  <dd className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
                    {calc ? `${formatCAD(calc.monthlyMortgage)}/mo` : DATA_UNAVAILABLE_TEXT}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-zinc-500">CMHC 2-Bed Apartment Rent</dt>
                  <dd className="font-semibold text-zinc-800 tabular-nums dark:text-zinc-200">
                    {res.cmhcRent2Bed ? `${formatCAD(res.cmhcRent2Bed.value)}/mo` : DATA_UNAVAILABLE_TEXT}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-zinc-500">StatCan NHPI (Dec 2016 = 100)</dt>
                  <dd className="font-semibold text-zinc-800 tabular-nums dark:text-zinc-200">
                    {res.nhpiLatest ? res.nhpiLatest.value.toFixed(1) : DATA_UNAVAILABLE_TEXT}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-zinc-500">Verified SNLR / MOI</dt>
                  <dd className="font-semibold text-zinc-800 tabular-nums dark:text-zinc-200">
                    {res.snlrMetric ? `${res.snlrMetric.value}% / ${res.moiMetric?.value ?? '—'} mo` : DATA_UNAVAILABLE_TEXT}
                  </dd>
                </div>
              </dl>

              <div className="mt-3">
                <ProvenanceBadge metric={res.primaryPriceMetric || res.nhpiLatest || res.cmhcRent2Bed} compact />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
