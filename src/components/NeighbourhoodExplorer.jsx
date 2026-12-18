import { useMemo, useState } from 'react';
import { Map, Search, AlertTriangle, ArrowUpRight, Sparkles } from 'lucide-react';
import {
  PROPERTY_TYPES,
  formatCAD,
  getMarketStatus,
  resolveSelectionMetrics,
} from '../utils/mortgage';

const VOLUME_BADGE = {
  High: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900',
  Medium: 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
  Low: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900',
};

const QUICK_CITY_CHIPS = ['brampton', 'toronto', 'mississauga', 'caledon', 'calgary', 'vancouver'];

export default function NeighbourhoodExplorer({
  cities,
  city,
  selectedAreaId,
  selectedPropertyType,
  onSelectCity,
  onSelectArea,
}) {
  const [sortBy, setSortBy] = useState('price-asc');
  const [volumeFilter, setVolumeFilter] = useState('all');
  const [query, setQuery] = useState('');

  const areaEntries = Object.entries(city.neighbourhoods || {});
  const propertyLabel = PROPERTY_TYPES.find((p) => p.id === selectedPropertyType)?.label ?? 'All Homes';
  const cityBaseline = resolveSelectionMetrics(city, 'all', selectedPropertyType);

  const rows = useMemo(() => {
    const mapped = areaEntries.map(([areaId, areaObj]) => {
      const m = resolveSelectionMetrics(city, areaId, selectedPropertyType);
      const diffPct =
        cityBaseline.averagePrice > 0
          ? ((m.averagePrice - cityBaseline.averagePrice) / cityBaseline.averagePrice) * 100
          : 0;
      return {
        areaId,
        name: areaObj.name,
        price: m.averagePrice,
        diffPct,
        daysOnMarket: m.daysOnMarket,
        snlr: m.salesToNewListingsRatio,
        status: getMarketStatus(m.salesToNewListingsRatio),
        salesVolume: areaObj.salesVolume,
        vibe: areaObj.vibe,
      };
    });

    const filtered = mapped.filter((row) => {
      if (volumeFilter !== 'all' && row.salesVolume !== volumeFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return row.name.toLowerCase().includes(q) || row.vibe.toLowerCase().includes(q);
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'fastest') return a.daysOnMarket - b.daysOnMarket;
      if (sortBy === 'buyers') return a.snlr - b.snlr;
      return a.price - b.price; // default: most affordable -> most expensive
    });

    return filtered;
  }, [areaEntries, city, selectedPropertyType, cityBaseline.averagePrice, sortBy, volumeFilter, query]);

  const hasLowVolumeInView = rows.some((r) => r.salesVolume === 'Low');

  const handlePickArea = (areaId) => {
    onSelectArea(areaId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // National view: invite user to jump straight into a city's neighbourhoods
  if (areaEntries.length === 0) {
    return (
      <section
        aria-labelledby="neighbourhood-explorer-heading"
        className="rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
            <Map className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="neighbourhood-explorer-heading"
              className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
            >
              Explore Local Neighbourhoods
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Prices can be twice as high in one part of a city compared to another — tap any city below to rank its neighbourhoods from cheapest to priciest.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_CITY_CHIPS.map((cityId) => {
            const c = cities[cityId];
            if (!c) return null;
            const count = Object.keys(c.neighbourhoods || {}).length;
            return (
              <button
                key={cityId}
                type="button"
                onClick={() => onSelectCity(cityId)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2 text-xs font-semibold text-zinc-800 transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{c.shortName}</span>
                <span className="text-zinc-400">({count} areas)</span>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="neighbourhood-explorer-heading"
      className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
            <Map className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="neighbourhood-explorer-heading"
              className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
            >
              {city.shortName} Neighbourhood Breakdown ({propertyLabel})
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Ranked from most affordable to most expensive — tap any area to load its numbers into the top dashboard and calculator.
              {selectedPropertyType !== 'all'
                ? ' Neighbourhood-by-type prices, days on market, and competition ratios are modelled estimates synthesized from the area and city type estimates, and the ranking sorts those estimates — not measured stats.'
                : ' Area prices and the ranking are estimates, not measured stats.'}
            </p>
          </div>
        </div>

        {selectedAreaId !== 'all' ? (
          <button
            type="button"
            onClick={() => onSelectArea('all')}
            className="inline-flex min-h-[40px] self-start items-center rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Show all of {city.shortName}
          </button>
        ) : null}
      </div>

      {/* Filter & Sort Controls */}
      <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-12">
        {/* Search box */}
        <div className="md:col-span-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${city.shortName} areas (e.g., condos, GO train)...`}
              aria-label={`Search ${city.shortName} neighbourhoods`}
              className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>
          <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            Filter areas by name or housing type (like &quot;condo&quot; or &quot;detached&quot;).
          </p>
        </div>

        {/* Sort selector */}
        <div className="md:col-span-3">
          <label htmlFor="neighbourhood-sort" className="sr-only">
            Sort neighbourhoods
          </label>
          <select
            id="neighbourhood-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs font-semibold text-zinc-900 focus:border-emerald-500 focus:outline-none sm:text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          >
            <option value="price-asc">Most affordable first</option>
            <option value="price-desc">Most expensive first</option>
            <option value="fastest">Fastest selling first</option>
            <option value="buyers">Best for buyers first</option>
          </select>
          <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            Reorder areas by estimated price, speed, or buyer edge (modelled estimates).
          </p>
        </div>

        {/* Sales volume filter */}
        <div className="md:col-span-4">
          <div className="grid grid-cols-4 gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-950">
            {['all', 'High', 'Medium', 'Low'].map((vol) => {
              const active = volumeFilter === vol;
              return (
                <button
                  key={vol}
                  type="button"
                  onClick={() => setVolumeFilter(vol)}
                  className={`min-h-[36px] rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {vol === 'all' ? 'All' : vol}
                </button>
              );
            })}
          </div>
          <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
            Sales volume = how many homes sold here recently (High = steadier average).
          </p>
        </div>
      </div>

      {/* Low-sales caution banner */}
      {hasLowVolumeInView ? (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200/90 bg-amber-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            <strong className="font-semibold">Heads up on &quot;Low&quot; sales areas:</strong> Few homes sold here recently, so one big mansion or small condo can make the average jump around.
          </span>
        </div>
      ) : null}

      {/* Neighbourhood Rows / Cards */}
      {rows.length === 0 ? (
        <p className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-6 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
          No neighbourhoods matched that filter — clear the search box or pick &quot;All&quot; sales volume above.
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {rows.map((row) => {
            const isSelected = selectedAreaId === row.areaId;
            const roundedDiff = Math.round(row.diffPct);
            const diffBadgeClass =
              roundedDiff <= -3
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                : roundedDiff >= 3
                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';
            const diffText =
              roundedDiff <= -3
                ? `${Math.abs(roundedDiff)}% cheaper than ${city.shortName} avg`
                : roundedDiff >= 3
                ? `${roundedDiff}% pricier than ${city.shortName} avg`
                : `Right near ${city.shortName} avg`;

            return (
              <button
                key={row.areaId}
                type="button"
                onClick={() => handlePickArea(row.areaId)}
                className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition focus:ring-2 focus:ring-emerald-500 focus:outline-none ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-500/40 dark:border-emerald-500 dark:bg-emerald-950/25'
                    : 'border-zinc-200/90 bg-zinc-50/50 hover:border-zinc-300 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950/50 dark:hover:border-zinc-700 dark:hover:bg-zinc-900'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="font-display text-sm font-bold text-zinc-950 group-hover:text-emerald-700 sm:text-base dark:text-white dark:group-hover:text-emerald-400">
                          {row.name}
                        </h3>
                        {isSelected ? (
                          <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white dark:bg-emerald-500 dark:text-zinc-950">
                            Viewing
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${diffBadgeClass}`}>
                          {diffText}
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${VOLUME_BADGE[row.salesVolume]}`}>
                          {row.salesVolume} sales
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="font-display text-lg font-bold text-zinc-950 tabular-nums dark:text-white">
                        {formatCAD(row.price)}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {selectedPropertyType !== 'all' ? 'modelled estimate' : 'estimate'}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        <span>Inspect</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </p>
                    </div>
                  </div>

                  {/* 1-sentence plain-English vibe & housing mix note */}
                  <p className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                    {row.vibe}
                  </p>
                </div>

                {row.salesVolume === 'Low' ? (
                  <p className="mt-2.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                    Note: Few homes sold here recently, so one big mansion or small condo can make the average jump around.
                  </p>
                ) : null}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
