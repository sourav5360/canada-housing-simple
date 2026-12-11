import { useEffect, useMemo, useState } from 'react';
import {
  Home,
  ExternalLink,
  BedDouble,
  Bath,
  Maximize2,
  Calculator,
  Info,
  SlidersHorizontal,
  MapPin,
} from 'lucide-react';
import {
  PROPERTY_TYPES,
  buildLiveListingUrls,
  buildTypicalSampleListings,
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

  const allListings = useMemo(
    () => buildTypicalSampleListings(city, resolved, propertyTypeId, fixedRate),
    [city, resolved, propertyTypeId, fixedRate]
  );

  const highestPrice = useMemo(
    () => Math.max(...allListings.map((l) => l.price), resolved.averagePrice),
    [allListings, resolved.averagePrice]
  );
  const lowestPrice = useMemo(
    () => Math.min(...allListings.map((l) => l.price), resolved.averagePrice),
    [allListings, resolved.averagePrice]
  );

  const [maxBudget, setMaxBudget] = useState(highestPrice);
  const [minBeds, setMinBeds] = useState(0);

  // Reset budget ceiling smoothly whenever user switches city, neighbourhood, or property type
  useEffect(() => {
    setMaxBudget(highestPrice);
    setMinBeds(0);
  }, [highestPrice, city.id, resolved.areaId, propertyTypeId]);

  const filteredListings = useMemo(
    () =>
      allListings.filter(
        (item) => item.price <= maxBudget && item.beds >= minBeds
      ),
    [allListings, maxBudget, minBeds]
  );

  const liveUrls = useMemo(
    () =>
      buildLiveListingUrls(city, resolved, propertyTypeId, {
        maxBudget: maxBudget < highestPrice ? maxBudget : undefined,
        minBeds: minBeds > 0 ? minBeds : undefined,
      }),
    [city, resolved, propertyTypeId, maxBudget, highestPrice, minBeds]
  );

  const portals = [
    {
      name: 'Realtor.ca (Official MLS)',
      href: liveUrls.realtorUrl,
      primary: true,
    },
    {
      name: 'HouseSigma (Sold & Active)',
      href: liveUrls.houseSigmaUrl,
      primary: false,
    },
    {
      name: 'Zolo Listings',
      href: liveUrls.zoloUrl,
      primary: false,
    },
    {
      name: 'RE/MAX Canada',
      href: liveUrls.remaxUrl,
      primary: false,
    },
    {
      name: 'Rentals.ca (Apartments)',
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
            <h2
              id="listings-explorer-heading"
              className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
            >
              Homes for Sale &amp; Live Listings — {resolved.locationLabel}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              See what typical homes cost at different budgets in {resolved.shortLocationLabel} ({propertyLabel}), or jump straight into live active MLS listings in one tap.
            </p>
          </div>
        </div>
      </div>

      {/* 1-Tap Live MLS Portal Launcher Bar */}
      <div className="mt-5 rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/25">
        <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
          Browse Real Live Listings for {liveUrls.searchLocation}:
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {portals.map((portal) => (
            <a
              key={portal.name}
              href={portal.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                portal.primary
                  ? 'bg-emerald-600 text-white shadow-xs hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400'
                  : 'border border-zinc-200 bg-white text-zinc-800 hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:text-emerald-300'
              }`}
            >
              <span>{portal.name}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          ))}
        </div>
        <p className="mt-2.5 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-300">
          Each button opens real, up-to-the-minute active MLS listings or rentals already pointed at {resolved.shortLocationLabel}.
        </p>
      </div>

      {/* Transparent Label for Typical Example Listings */}
      <div className="mt-5 flex items-start gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <span>
          <strong className="text-zinc-900 dark:text-white">Typical Example Homes below:</strong>{' '}
          These cards show realistic examples of what your money buys in {resolved.shortLocationLabel} based on today&apos;s benchmark price and {fixedRate.toFixed(2)}% live mortgage rate — tap <strong>View Live MLS</strong> on any card to see real homes for sale right now.
        </span>
      </div>

      {/* Filters: Max Budget Slider + Bedrooms */}
      <div className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 md:grid-cols-12 dark:border-zinc-800 dark:bg-zinc-950/50">
        <div className="md:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="listings-max-budget"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              Max Budget
            </label>
            <span className="font-display text-sm font-bold text-zinc-950 tabular-nums dark:text-white">
              Up to {formatCAD(maxBudget)}
            </span>
          </div>
          <input
            id="listings-max-budget"
            type="range"
            min={Math.max(75000, Math.floor((lowestPrice * 0.95) / 5000) * 5000)}
            max={highestPrice}
            step={5000}
            value={maxBudget}
            onChange={(e) => setMaxBudget(Number(e.target.value))}
            className="fintech-slider mt-2.5 bg-zinc-200 dark:bg-zinc-800"
          />
          <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            Slide left to hide example homes that cost more than your budget.
          </p>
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
            Filter example homes by how many bedrooms your household needs.
          </p>
        </div>
      </div>

      {/* Typical Listing Cards Grid */}
      {filteredListings.length === 0 ? (
        <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50 p-6 text-center dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            No typical {propertyLabel.toLowerCase()} in {resolved.shortLocationLabel} fit that exact filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setMaxBudget(highestPrice);
              setMinBeds(0);
            }}
            className="mt-3 min-h-[40px] rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white dark:bg-emerald-500 dark:text-zinc-950"
          >
            Reset listing filters
          </button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredListings.map((item) => {
            const diffBadge =
              item.diffPct <= -3
                ? `${Math.abs(item.diffPct)}% below area avg`
                : item.diffPct >= 3
                ? `${item.diffPct}% above area avg`
                : 'Right at area avg';
            const diffTone =
              item.diffPct <= -3
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                : item.diffPct >= 3
                ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';

            return (
              <article
                key={item.id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200/90 bg-zinc-50/50 transition hover:border-zinc-300 hover:bg-white hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950/50 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
              >
                <div>
                  {/* Crisp 16:9 Listing Photo with floating badges */}
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-200 dark:bg-zinc-800">
                    <img
                      src={item.photo}
                      alt={`${item.title} example home in ${item.location}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/55 to-transparent" />
                    <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-zinc-950/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-xs">
                        Example • {item.typeLabel}
                      </span>
                    </div>
                    <span
                      className={`absolute top-2.5 right-2.5 rounded-full px-2.5 py-1 text-[10px] font-bold tabular-nums shadow-xs ${diffTone}`}
                    >
                      {diffBadge}
                    </span>
                    <span className="absolute right-2.5 bottom-2 text-[11px] font-semibold text-white drop-shadow-xs">
                      ~{item.estDaysOnMarket} days typical
                    </span>
                  </div>

                  <div className="p-4 pb-0">
                    <p className="font-display text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
                      {formatCAD(item.price)}
                    </p>
                    <p className="text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                      Est. {formatCAD(item.monthlyMortgage)}/mo (20% down @ {fixedRate.toFixed(2)}%)
                    </p>

                    <h3 className="font-display mt-2 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      {item.title}
                    </h3>

                    {/* Sample Street Address */}
                    <p className="mt-1 flex items-start gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        {item.address}{' '}
                        <span className="text-[10px] font-normal text-zinc-400">(sample address)</span>
                      </span>
                    </p>

                    {/* Beds / Baths / Sq Ft specs */}
                    <div className="mt-3 flex flex-wrap items-center gap-3 border-y border-zinc-200/70 py-2 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">
                      <span className="inline-flex items-center gap-1">
                        <BedDouble className="h-3.5 w-3.5 text-zinc-400" />
                        {item.beds} bed
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Bath className="h-3.5 w-3.5 text-zinc-400" />
                        {item.baths} bath
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Maximize2 className="h-3.5 w-3.5 text-zinc-400" />
                        ~{item.sqft.toLocaleString()} sqft
                      </span>
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                      {item.summary}
                    </p>
                  </div>
                </div>

                {/* Actions: Load into Calculator + View Live MLS */}
                <div className="mt-4 grid grid-cols-2 gap-2 p-4 pt-0">
                  <button
                    type="button"
                    onClick={() => onLoadIntoCalculator(item.price)}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs font-semibold text-zinc-800 transition hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
                  >
                    <Calculator className="h-3.5 w-3.5 shrink-0" />
                    <span>Calculate</span>
                  </button>
                  <a
                    href={liveUrls.realtorUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl bg-zinc-900 px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
                  >
                    <span>Live MLS</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
