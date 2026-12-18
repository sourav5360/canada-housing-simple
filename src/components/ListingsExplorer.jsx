import { useEffect, useMemo, useState } from 'react';
import {
  Home,
  ExternalLink,
  Calculator,
  Info,
  SlidersHorizontal,
  ShieldCheck,
} from 'lucide-react';
import {
  PROPERTY_TYPES,
  buildLiveListingUrls,
  calculateAffordability,
  formatCAD,
} from '../utils/mortgage';

export default function ListingsExplorer({
  city,
  resolved,
  propertyTypeId,
  rates,
  onLoadIntoCalculator,
}) {
  const fixedRate = rates.fixedFiveYear.value;
  const propertyLabel =
    PROPERTY_TYPES.find((p) => p.id === propertyTypeId)?.label ?? 'All Homes';

  const defaultBudget = Math.max(200000, Math.round(resolved.averagePrice / 5000) * 5000);
  const minSlider = Math.max(100000, Math.floor((resolved.averagePrice * 0.45) / 5000) * 5000);
  const maxSlider = Math.max(1200000, Math.ceil((resolved.averagePrice * 1.75) / 5000) * 5000);

  const [maxBudget, setMaxBudget] = useState(defaultBudget);
  const [minBeds, setMinBeds] = useState(0);

  useEffect(() => {
    setMaxBudget(defaultBudget);
    setMinBeds(0);
  }, [defaultBudget, city.id, resolved.areaId, propertyTypeId]);

  const budgetCalc = useMemo(
    () =>
      calculateAffordability({
        homePrice: maxBudget,
        downPaymentPercent: 20,
        annualRatePercent: fixedRate,
        amortizationYears: 25,
        city,
      }),
    [maxBudget, fixedRate, city]
  );

  const liveUrls = useMemo(
    () =>
      buildLiveListingUrls(city, resolved, propertyTypeId, {
        maxBudget,
        minBeds: minBeds > 0 ? minBeds : undefined,
      }),
    [city, resolved, propertyTypeId, maxBudget, minBeds]
  );

  const portals = [
    {
      name: 'Realtor.ca (Official MLS®)',
      desc: 'Active homes for sale from CREA’s official national MLS® database.',
      href: liveUrls.realtorUrl,
      primary: true,
    },
    {
      name: 'HouseSigma (Sold & Active)',
      desc: 'Check real sold prices, price drops, and past listing history.',
      href: liveUrls.houseSigmaUrl,
      primary: false,
    },
    {
      name: 'Zolo (Filtered by Budget & Beds)',
      desc: `Opens directly with your ${formatCAD(maxBudget, true)} ceiling${minBeds > 0 ? ` and ${minBeds}+ beds` : ''}.`,
      href: liveUrls.zoloUrl,
      primary: false,
    },
    {
      name: 'RE/MAX Canada',
      desc: 'Browse local brokerage listings and open-house schedules.',
      href: liveUrls.remaxUrl,
      primary: false,
    },
    {
      name: 'Rentals.ca (Live Rentals)',
      desc: `Compare real asking rents in ${city.shortName} before deciding to buy.`,
      href: liveUrls.rentalsUrl,
      primary: false,
    },
  ];

  return (
    <section
      aria-labelledby="listings-explorer-heading"
      className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
            <Home className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="listings-explorer-heading"
                className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
              >
                Live MLS® &amp; Rental Search Hub — {resolved.locationLabel}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                Zero Fake Listings
              </span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Set your max budget and bedrooms below, then jump straight into real live Canadian MLS® portals for {resolved.shortLocationLabel} ({propertyLabel}).
            </p>
          </div>
        </div>
      </div>

      {/* Transparent Why-No-Fake-Cards Note */}
      <div className="mt-4 flex items-start gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <span>
          <strong className="text-zinc-900 dark:text-white">Real listings only:</strong>{' '}
          Canadian real estate boards do not allow free public websites to mirror MLS® photos or street addresses — so we never show made-up sample listings. Every link below opens real, live listings directly on official portals.
        </span>
      </div>

      {/* Filters: Max Budget Slider + Bedrooms + Instant Monthly Estimate */}
      <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 md:grid-cols-12 dark:border-zinc-800 dark:bg-zinc-950/50">
        <div className="md:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="listings-max-budget"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              Your Max Search Budget
            </label>
            <span className="font-display text-sm font-bold text-zinc-950 tabular-nums dark:text-white">
              Up to {formatCAD(maxBudget)}
            </span>
          </div>
          <input
            id="listings-max-budget"
            type="range"
            min={minSlider}
            max={maxSlider}
            step={5000}
            value={maxBudget}
            onChange={(e) => setMaxBudget(Number(e.target.value))}
            className="fintech-slider mt-2.5 bg-zinc-200 dark:bg-zinc-800"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
            <span>
              At 20% down &amp; today&apos;s {fixedRate.toFixed(2)}% live BoC fixed rate: <strong className="text-zinc-900 dark:text-zinc-100">{formatCAD(budgetCalc.monthlyMortgage)}/mo</strong> mortgage.
            </span>
            <button
              type="button"
              onClick={() => onLoadIntoCalculator(maxBudget)}
              className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              <Calculator className="h-3 w-3" />
              Test in Calculator
            </button>
          </div>
        </div>

        <div className="md:col-span-5">
          <span className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            Minimum Bedrooms
          </span>
          <div className="mt-2 grid grid-cols-5 gap-1 rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
            {[0, 1, 2, 3, 4].map((beds) => {
              const active = minBeds === beds;
              return (
                <button
                  key={beds}
                  type="button"
                  onClick={() => setMinBeds(beds)}
                  className={`min-h-[36px] rounded-lg px-1.5 py-1 text-xs font-semibold transition ${
                    active
                      ? 'bg-zinc-900 text-white dark:bg-emerald-500 dark:text-zinc-950'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {beds === 0 ? 'Any' : `${beds}+`}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            Applies directly to Zolo&apos;s live search link and helps you narrow your home hunt.
          </p>
        </div>
      </div>

      {/* 1-Tap Live Portal Cards */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {portals.map((portal) => (
          <a
            key={portal.name}
            href={portal.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`group flex flex-col justify-between rounded-2xl border p-4 transition ${
              portal.primary
                ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs hover:bg-emerald-500 dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400'
                : 'border-zinc-200/90 bg-zinc-50/70 text-zinc-900 hover:border-emerald-400 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-100 dark:hover:border-emerald-500 dark:hover:bg-zinc-900'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="font-display text-sm font-bold">{portal.name}</span>
                <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 opacity-80 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <p
                className={`mt-1.5 text-xs leading-relaxed ${
                  portal.primary ? 'text-emerald-50 dark:text-zinc-900/80' : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {portal.desc}
              </p>
            </div>
            <p
              className={`mt-3 text-[11px] font-bold ${
                portal.primary ? 'text-white dark:text-zinc-950' : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              Open live {liveUrls.searchLocation} listings →
            </p>
          </a>
        ))}
      </div>
    </section>
  );
}
