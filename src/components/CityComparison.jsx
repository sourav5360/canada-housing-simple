import { useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import {
  getCityGroups,
  PROPERTY_TYPES,
  calculateAffordability,
  formatCAD,
  getMarketStatus,
  resolveSelectionMetrics,
} from '../utils/mortgage';

const STATUS_PILL = {
  emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  rose: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
};

const PRESETS = [
  {
    label: "Fletcher's Meadow vs. Erin Mills",
    a: { cityId: 'brampton', areaId: 'fletchers-meadow' },
    b: { cityId: 'mississauga', areaId: 'erin-mills' },
  },
  {
    label: 'Brampton vs. Calgary',
    a: { cityId: 'brampton', areaId: 'all' },
    b: { cityId: 'calgary', areaId: 'all' },
  },
  {
    label: 'Credit Valley vs. Queen St Corridor',
    a: { cityId: 'brampton', areaId: 'credit-valley' },
    b: { cityId: 'brampton', areaId: 'queen-street-corridor' },
  },
];

export default function CityComparison({ cities, selectedPropertyType, rates }) {
  const [sideA, setSideA] = useState({ cityId: 'brampton', areaId: 'fletchers-meadow' });
  const [sideB, setSideB] = useState({ cityId: 'mississauga', areaId: 'erin-mills' });
  const cityGroups = useMemo(() => getCityGroups(cities), [cities]);

  const cityA = cities[sideA.cityId] || cities.brampton;
  const cityB = cities[sideB.cityId] || cities.mississauga;

  const resolvedA = resolveSelectionMetrics(cityA, sideA.areaId, selectedPropertyType);
  const resolvedB = resolveSelectionMetrics(cityB, sideB.areaId, selectedPropertyType);

  const fixedRate = rates.fixedFiveYear.value;
  const calcA = calculateAffordability({
    homePrice: resolvedA.averagePrice,
    downPaymentPercent: 20,
    annualRatePercent: fixedRate,
    city: cityA,
  });
  const calcB = calculateAffordability({
    homePrice: resolvedB.averagePrice,
    downPaymentPercent: 20,
    annualRatePercent: fixedRate,
    city: cityB,
  });

  const statusA = getMarketStatus(resolvedA.salesToNewListingsRatio);
  const statusB = getMarketStatus(resolvedB.salesToNewListingsRatio);
  const propertyLabel = PROPERTY_TYPES.find((p) => p.id === selectedPropertyType)?.label ?? 'All Homes';

  const sameSpot = sideA.cityId === sideB.cityId && sideA.areaId === sideB.areaId;
  const priceGap = Math.abs(resolvedA.averagePrice - resolvedB.averagePrice);
  const monthlyGap = Math.abs(calcA.monthlyMortgage - calcB.monthlyMortgage);
  const cheaper = resolvedA.averagePrice <= resolvedB.averagePrice ? resolvedA : resolvedB;
  const pricier = resolvedA.averagePrice <= resolvedB.averagePrice ? resolvedB : resolvedA;

  const swapSides = () => {
    setSideA(sideB);
    setSideB(sideA);
  };

  const renderPicker = (side, setSide, prefix, title) => {
    const cityObj = cities[side.cityId];
    const areas = Object.entries(cityObj?.neighbourhoods || {});
    return (
      <div className="space-y-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          {title}
        </span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <label htmlFor={`${prefix}-city`} className="sr-only">
              {title} city
            </label>
            <select
              id={`${prefix}-city`}
              value={side.cityId}
              onChange={(e) => setSide({ cityId: e.target.value, areaId: 'all' })}
              className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-semibold text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
            >
              {cityGroups.map((group) => (
                <optgroup key={group.key} label={group.label}>
                  {group.ids.map((id) => (
                    <option key={id} value={id}>
                      {cities[id].name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor={`${prefix}-area`} className="sr-only">
              {title} neighbourhood
            </label>
            <select
              id={`${prefix}-area`}
              value={side.areaId}
              disabled={areas.length === 0}
              onChange={(e) => setSide({ ...side, areaId: e.target.value })}
              className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-semibold text-zinc-900 focus:border-emerald-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
            >
              <option value="all">
                {areas.length > 0 ? `All Areas in ${cityObj.shortName}` : 'Whole Country'}
              </option>
              {areas.map(([areaId, areaObj]) => (
                <option key={areaId} value={areaId}>
                  {areaObj.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-labelledby="city-compare-heading"
      className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      <div>
        <h2
          id="city-compare-heading"
          className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
        >
          City-to-City or Area-to-Area Comparison ({propertyLabel})
        </h2>
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          Compare any two cities or two specific neighbourhoods side-by-side to see the estimated monthly payment difference.
          {selectedPropertyType !== 'all'
            ? ' Detached / townhouse / condo figures are modelled estimates (constant offsets from all homes; neighbourhood-by-type figures are synthesized), not measured per-type stats.'
            : ' Prices, days on market, and competition levels are estimates, not measured stats.'}
        </p>
      </div>

      {/* Quick 1-tap comparison presets */}
      <div className="mt-4 flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              setSideA(preset.a);
              setSideB(preset.b);
            }}
            className="min-h-[36px] rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Pickers */}
      <div className="mt-4 grid grid-cols-1 items-center gap-3 lg:grid-cols-[1fr_auto_1fr]">
        {renderPicker(sideA, setSideA, 'compare-a', 'First place')}

        <button
          type="button"
          onClick={swapSides}
          aria-label="Swap the two places"
          className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <ArrowLeftRight className="h-4 w-4" />
        </button>

        {renderPicker(sideB, setSideB, 'compare-b', 'Second place')}
      </div>

      <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
        Pick a city first, then optionally pick a neighbourhood right next to it — leave it on &quot;All Areas&quot; to compare whole cities.
      </p>

      {/* Side-by-Side Comparison Cards */}
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {[
          { city: cityA, resolved: resolvedA, calc: calcA, status: statusA },
          { city: cityB, resolved: resolvedB, calc: calcB, status: statusB },
        ].map(({ city, resolved, calc, status }, idx) => (
          <div
            key={`${city.id}-${resolved.areaId}-${idx}`}
            className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-5 dark:border-zinc-800 dark:bg-zinc-950/60"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold text-zinc-950 dark:text-white">
                  {resolved.locationLabel}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">{city.province}</p>
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${STATUS_PILL[status.tone]}`}>
                {status.shortWinner}
              </span>
            </div>

            <dl className="mt-4 divide-y divide-zinc-200/70 dark:divide-zinc-800">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Estimated Home Price{resolved.isTypeBreakdown ? ' (modelled)' : ''}
                </dt>
                <dd className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
                  {formatCAD(resolved.averagePrice)}
                </dd>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Est. Monthly Payment (20% down)
                </dt>
                <dd className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
                  {formatCAD(calc.monthlyMortgage)}/mo
                </dd>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Estimated Time to Sell{resolved.isTypeBreakdown ? ' (modelled)' : ''}
                </dt>
                <dd className="text-xs font-semibold text-zinc-800 tabular-nums dark:text-zinc-200">
                  {resolved.daysOnMarket} days
                </dd>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Estimated Competition Level{resolved.isTypeBreakdown ? ' (modelled)' : ''}
                </dt>
                <dd className="text-xs font-semibold text-zinc-800 tabular-nums dark:text-zinc-200">
                  {status.sublabel} ({resolved.salesToNewListingsRatio}%)
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </div>

      {/* Plain-English Bottom Line */}
      <div className="mt-4 rounded-xl border border-zinc-200/80 bg-zinc-50 p-4 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-300">
        {sameSpot ? (
          <span>
            You picked the exact same place twice — pick a different city or neighbourhood above to see how much you could save each month.
          </span>
        ) : (
          <span>
            <strong className="text-zinc-900 dark:text-white">Plain-English takeaway (based on modelled estimates):</strong> Buying a typical home in{' '}
            <strong className="text-zinc-900 dark:text-white">{cheaper.locationLabel}</strong> costs{' '}
            <strong className="text-emerald-700 dark:text-emerald-400">{formatCAD(priceGap)} less</strong> than in{' '}
            <strong className="text-zinc-900 dark:text-white">{pricier.locationLabel}</strong>, saving you roughly{' '}
            <strong className="text-emerald-700 dark:text-emerald-400">{formatCAD(monthlyGap)} every month</strong> on a 20%-down mortgage at today&apos;s {fixedRate.toFixed(2)}% fixed rate.
          </span>
        )}
      </div>
    </section>
  );
}
