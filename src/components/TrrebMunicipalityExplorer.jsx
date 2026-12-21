import { useMemo, useState } from 'react';
import { ArrowUpDown, MapPinned, AlertTriangle } from 'lucide-react';
import {
  DATA_UNAVAILABLE_TEXT,
  TRREB_VERIFIED,
  VERIFIED_PROPERTY_TYPES,
} from '../data/verifiedCatalog';
import { formatCAD, getMarketStatus } from '../utils/mortgage';
import ProvenanceBadge from './ProvenanceBadge';

export default function TrrebMunicipalityExplorer({
  resolved,
  selectedPropertyType,
  onSelectGeo,
  onSelectSubArea,
}) {
  const [sortBy, setSortBy] = useState('price-asc');
  const [filterText, setFilterText] = useState('');

  const typeMeta =
    VERIFIED_PROPERTY_TYPES.find((p) => p.id === selectedPropertyType) || VERIFIED_PROPERTY_TYPES[0];

  const isToronto = resolved.geo.id === 'city-of-toronto';
  const isTrrebGeo = Boolean(resolved.geo.trrebArea);

  const rows = useMemo(() => {
    if (!isTrrebGeo) return [];

    // If viewing City of Toronto -> list all 35 official TRREB Toronto MLS Districts (Page 4 & 26)
    // If viewing a TRREB region or GTA municipality -> list official municipalities in that region (or all GTA municipalities)
    let rawList = [];
    if (isToronto) {
      rawList = Object.values(TRREB_VERIFIED.torontoDistricts).map((d) => ({
        id: d.id,
        name: d.name,
        isDistrict: true,
        areaObj: d,
      }));
    } else {
      const targetRegion =
        resolved.geo.trrebArea.level === 'municipality'
          ? resolved.geo.trrebArea.parentRegion
          : resolved.geo.trrebArea.name;
      rawList = Object.values(TRREB_VERIFIED.areas)
        .filter((a) => {
          if (targetRegion === 'All TRREB Areas') return a.level === 'municipality';
          return a.level === 'municipality' && a.parentRegion === targetRegion;
        })
        .map((a) => ({
          id: a.id,
          name: a.name,
          isDistrict: false,
          areaObj: a,
        }));
    }

    const q = filterText.trim().toLowerCase();
    const mapped = rawList
      .filter((item) => !q || item.name.toLowerCase().includes(q))
      .map((item) => {
        const m = item.areaObj.metrics;
        const hpiMetric = item.areaObj.hpiBenchmarks?.[typeMeta.hpiKey] || null;
        const displayPrice =
          selectedPropertyType === 'all'
            ? hpiMetric?.value ?? m.averagePrice.value
            : hpiMetric?.value ?? null;
        return {
          ...item,
          displayPrice,
          priceMetric:
            selectedPropertyType === 'all' ? hpiMetric || m.averagePrice : hpiMetric,
          avgPrice: m.averagePrice.value,
          sales: m.sales.value,
          snlr: m.snlrTrend.value,
          moi: m.monthsOfInventory.value,
          ldom: m.avgLdom.value,
          status: getMarketStatus(m.snlrTrend.value),
        };
      });

    mapped.sort((a, b) => {
      if (sortBy === 'price-desc') return (b.displayPrice ?? -1) - (a.displayPrice ?? -1);
      if (sortBy === 'sales-desc') return b.sales - a.sales;
      if (sortBy === 'ldom-asc') return a.ldom - b.ldom;
      return (a.displayPrice ?? Number.MAX_SAFE_INTEGER) - (b.displayPrice ?? Number.MAX_SAFE_INTEGER);
    });

    return mapped;
  }, [isTrrebGeo, isToronto, resolved.geo, selectedPropertyType, typeMeta.hpiKey, sortBy, filterText]);

  if (!isTrrebGeo) {
    return (
      <section className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
            <MapPinned className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
              Municipality &amp; Sub-Area Breakdown — {resolved.shortLocationLabel}
            </h2>
            <p className="mt-1 text-sm font-semibold text-zinc-600 dark:text-zinc-300">
              {DATA_UNAVAILABLE_TEXT}
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              We removed all synthetic neighbourhood multipliers. Official municipality and district tables are shown only when sourced directly from TRREB Market Watch (`mw2611.pdf`) or Statistics Canada. Switch to any GTA / TRREB region (e.g., Peel Region, Brampton, or City of Toronto) to explore official verified breakdowns.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="trreb-explorer-heading"
      className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
            <MapPinned className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="trreb-explorer-heading"
              className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
            >
              {isToronto
                ? `Official TRREB Toronto Districts (35 Areas) — ${typeMeta.label}`
                : `Official TRREB Municipalities — ${typeMeta.label}`}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              100% verbatim from TRREB Market Watch November 2026 (`mw2611.pdf`). Tap any row to load its verified dashboard.
            </p>
            <div className="mt-2">
              <ProvenanceBadge metric={TRREB_VERIFIED.areas['gta-all'].metrics.averagePrice} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter area..."
            aria-label="Filter official TRREB areas"
            className="min-h-[40px] rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
          <div className="relative">
            <ArrowUpDown className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort official TRREB areas"
              className="min-h-[40px] rounded-xl border border-zinc-200 bg-zinc-50 py-1.5 pl-8 pr-3 text-xs font-semibold text-zinc-800 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            >
              <option value="price-asc">Most affordable first</option>
              <option value="price-desc">Most expensive first</option>
              <option value="sales-desc">Most sales first</option>
              <option value="ldom-asc">Fastest selling (LDOM)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Responsive Table */}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-200 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
              <th className="py-2.5 pr-3">Official TRREB Area</th>
              <th className="px-3 py-2.5 text-right">{typeMeta.label} HPI Benchmark</th>
              <th className="px-3 py-2.5 text-right">All-Homes Avg Sold</th>
              <th className="px-3 py-2.5 text-right">Nov Sales</th>
              <th className="px-3 py-2.5 text-right">SNLR / MOI</th>
              <th className="py-2.5 pl-3 text-right">Avg LDOM</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {rows.map((row) => {
              const isSelected = row.isDistrict
                ? resolved.subAreaId === row.id
                : resolved.geo.id === row.id;
              return (
                <tr
                  key={row.id}
                  onClick={() => (row.isDistrict ? onSelectSubArea(row.id) : onSelectGeo(row.id, 'all'))}
                  className={`cursor-pointer transition ${
                    isSelected
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/35'
                      : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                  }`}
                >
                  <td className="py-3 pr-3 font-semibold text-zinc-900 dark:text-zinc-100">
                    <div className="flex items-center gap-2">
                      <span>{row.name}</span>
                      {row.sales < 20 ? (
                        <span
                          title="Low monthly sales count (<20) — averages can fluctuate sharply."
                          className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        >
                          <AlertTriangle className="h-2.5 w-2.5" />
                          Low Vol
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right font-display font-bold text-zinc-950 tabular-nums dark:text-white">
                    {row.displayPrice ? formatCAD(row.displayPrice) : (
                      <span className="font-sans text-[11px] font-normal text-zinc-400">Unavailable</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-right font-medium text-zinc-700 tabular-nums dark:text-zinc-300">
                    {formatCAD(row.avgPrice)}
                  </td>
                  <td className="px-3 py-3 text-right font-medium text-zinc-700 tabular-nums dark:text-zinc-300">
                    {row.sales.toLocaleString('en-CA')}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200">{row.snlr}%</span>
                    <span className="text-zinc-400"> • </span>
                    <span className="text-zinc-600 dark:text-zinc-400">{row.moi} mo</span>
                  </td>
                  <td className="py-3 pl-3 text-right font-semibold text-zinc-800 tabular-nums dark:text-zinc-200">
                    {row.ldom}d
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
