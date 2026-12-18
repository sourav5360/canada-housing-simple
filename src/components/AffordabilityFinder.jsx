import { useMemo, useState } from 'react';
import { Compass, DollarSign, SlidersHorizontal, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import {
  PROPERTY_TYPES,
  calculateMaxAffordableHomePrice,
  formatCAD,
  getAllCityIds,
  getMarketStatus,
  resolveSelectionMetrics,
} from '../utils/mortgage';
import { t } from '../utils/i18n';

const SMART_FILTERS = [
  { id: 'all', label: 'All 154 Towns' },
  { id: 'under500', label: 'Under $500K' },
  { id: 'under750', label: 'Under $750K' },
  { id: 'under900', label: 'Under $900K' },
  { id: 'buyers', label: 'Good Time to Buy (Green)' },
  { id: 'gta', label: 'GTA & Commuter Towns' },
  { id: 'noltt', label: 'No Big LTT (AB / SK)' },
];

const STATUS_DOT = {
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
};

export default function AffordabilityFinder({
  cities,
  currentCity,
  selectedPropertyType,
  rates,
  onSelectLocation,
  lang,
}) {
  const [activeTab, setActiveTab] = useState('reverse'); // 'reverse' | 'screener'

  // Reverse budget inputs
  const [annualIncome, setAnnualIncome] = useState(145000);
  const [downPaymentCash, setDownPaymentCash] = useState(85000);
  const [monthlyDebts, setMonthlyDebts] = useState(400);

  // Screener filters
  const [smartFilter, setSmartFilter] = useState('under750');
  const [provinceFilter, setProvinceFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('price-asc');
  const [showAllMatches, setShowAllMatches] = useState(false);

  const fixedRate = rates.fixedFiveYear.value;
  const propertyLabel =
    PROPERTY_TYPES.find((p) => p.id === selectedPropertyType)?.label ?? 'All Homes';

  const maxResult = useMemo(
    () =>
      calculateMaxAffordableHomePrice({
        annualIncome,
        downPaymentCash,
        monthlyDebts,
        annualRatePercent: fixedRate,
        city: currentCity,
      }),
    [annualIncome, downPaymentCash, monthlyDebts, fixedRate, currentCity]
  );

  const allCityRows = useMemo(() => {
    return getAllCityIds(cities)
      .filter((id) => id !== 'canada')
      .map((id) => {
        const c = cities[id];
        const m = resolveSelectionMetrics(c, 'all', selectedPropertyType);
        const status = getMarketStatus(m.salesToNewListingsRatio);
        return {
          cityId: id,
          name: c.name,
          shortName: c.shortName,
          province: c.province,
          provinceCode: c.provinceCode,
          group: c.group,
          price: m.averagePrice,
          dom: m.daysOnMarket,
          snlr: m.salesToNewListingsRatio,
          status,
        };
      });
  }, [cities, selectedPropertyType]);

  // Cities & towns fitting user's reverse budget
  const affordableCities = useMemo(() => {
    if (maxResult.maxHomePrice <= 0) return [];
    return allCityRows
      .filter((r) => r.price <= maxResult.maxHomePrice)
      .sort((a, b) => b.price - a.price); // Closest to max budget first
  }, [allCityRows, maxResult.maxHomePrice]);

  // Matching neighbourhoods inside the currently selected city
  const affordableLocalAreas = useMemo(() => {
    if (!currentCity || maxResult.maxHomePrice <= 0) return [];
    return Object.entries(currentCity.neighbourhoods || {})
      .map(([areaId, areaObj]) => {
        const m = resolveSelectionMetrics(currentCity, areaId, selectedPropertyType);
        return { areaId, name: areaObj.name, price: m.averagePrice };
      })
      .filter((a) => a.price <= maxResult.maxHomePrice)
      .sort((a, b) => a.price - b.price);
  }, [currentCity, selectedPropertyType, maxResult.maxHomePrice]);

  // Screener results across all 154 cities/towns (data also has a Canada-wide aggregate)
  const screenerRows = useMemo(() => {
    let list = allCityRows.filter((r) => {
      if (provinceFilter !== 'ALL' && r.provinceCode !== provinceFilter) return false;
      if (smartFilter === 'under500') return r.price <= 500000;
      if (smartFilter === 'under750') return r.price <= 750000;
      if (smartFilter === 'under900') return r.price <= 900000;
      if (smartFilter === 'buyers') return r.status.key === 'buyer';
      if (smartFilter === 'gta') return r.group === 'gta';
      if (smartFilter === 'noltt') return r.provinceCode === 'AB' || r.provinceCode === 'SK';
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'buyers') return a.snlr - b.snlr;
      if (sortBy === 'fastest') return a.dom - b.dom;
      return a.price - b.price;
    });

    return list;
  }, [allCityRows, provinceFilter, smartFilter, sortBy]);

  const visibleScreenerRows = showAllMatches ? screenerRows : screenerRows.slice(0, 12);

  const jumpTo = (cityId, areaId = 'all') => {
    onSelectLocation(cityId, areaId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section
      id="finder-section"
      aria-labelledby="finder-heading"
      className="scroll-mt-24 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="finder-heading"
              className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
            >
              {t(lang, 'finderTitle')}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Start with your paycheque to see what you can afford, or filter all 154 Canadian cities and small towns in one tap.
              {selectedPropertyType !== 'all'
                ? ' Town and neighbourhood rankings use modelled type estimates (constant offsets from all homes; neighbourhood-by-type figures are synthesized), not measured per-type stats.'
                : ' Town and neighbourhood rankings use price estimates, not measured stats.'}
            </p>
          </div>
        </div>

        {/* 2 Mode Tabs */}
        <div
          role="tablist"
          aria-label="Choose discovery tool"
          className="grid w-full grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 text-xs font-semibold sm:inline-flex sm:w-auto dark:border-zinc-800 dark:bg-zinc-950"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'reverse'}
            onClick={() => setActiveTab('reverse')}
            className={`min-h-[40px] rounded-lg px-3 py-1.5 transition ${
              activeTab === 'reverse'
                ? 'bg-zinc-900 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            What Can I Afford?
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'screener'}
            onClick={() => setActiveTab('screener')}
            className={`min-h-[40px] rounded-lg px-3 py-1.5 transition ${
              activeTab === 'screener'
                ? 'bg-zinc-900 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            Find My Town ({allCityRows.length})
          </button>
        </div>
      </div>

      {/* TAB 1: REVERSE BUDGET CALCULATOR ("What Can I Afford?") */}
      {activeTab === 'reverse' ? (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <label
                htmlFor="reverse-income"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
              >
                Household Yearly Income (before tax)
              </label>
              <input
                id="reverse-income"
                type="number"
                min={20000}
                max={1000000}
                step={5000}
                value={annualIncome}
                onChange={(e) => setAnnualIncome(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
              <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                Combined yearly pay for everyone going on the mortgage.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <label
                htmlFor="reverse-down"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
              >
                Down Payment Cash Saved ($)
              </label>
              <input
                id="reverse-down"
                type="number"
                min={5000}
                max={1500000}
                step={5000}
                value={downPaymentCash}
                onChange={(e) => setDownPaymentCash(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
              <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                Cash ready in your bank, FHSA, or RRSP for the upfront deposit.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <label
                htmlFor="reverse-debts"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
              >
                Monthly Car / Student / Card Debts ($)
              </label>
              <input
                id="reverse-debts"
                type="number"
                min={0}
                max={10000}
                step={50}
                value={monthlyDebts}
                onChange={(e) => setMonthlyDebts(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-base font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
              <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                Car leases, student loans, and credit card minimums banks subtract first.
              </p>
            </div>
          </div>

          {/* Max Home Price Result Banner */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200/90 bg-emerald-50/60 p-5 sm:flex-row sm:items-center dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                <DollarSign className="h-3.5 w-3.5" />
                Estimated Max Home Price (Canadian Stress-Tested)
              </span>
              <p className="font-display mt-1 text-3xl font-bold text-zinc-950 tabular-nums sm:text-4xl dark:text-white">
                {maxResult.maxHomePrice > 0 ? formatCAD(maxResult.maxHomePrice) : '$0'}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                {maxResult.maxHomePrice <= 0
                  ? 'Try increasing your income or saved down payment (or trimming monthly debts) to see matching towns.'
                  : maxResult.limitingFactor === 'downPayment'
                  ? `Your down payment cash is the main ceiling right now — saving more upfront would unlock a higher budget (est. ${formatCAD(maxResult.estMonthlyMortgage)}/mo mortgage at ${fixedRate.toFixed(2)}%).`
                  : `Stress-tested at ${maxResult.stressTestRate.toFixed(2)}% (live rate + 2%) — estimated mortgage payment around ${formatCAD(maxResult.estMonthlyMortgage)}/mo.`}
              </p>
            </div>

            <div className="shrink-0 rounded-xl bg-white px-4 py-3 text-center shadow-2xs ring-1 ring-emerald-200/80 dark:bg-zinc-900 dark:ring-emerald-900/60">
              <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                {affordableCities.length} / {allCityRows.length}
              </p>
              <p className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                Canadian towns fit ({propertyLabel})
              </p>
            </div>
          </div>

          {/* Matching Neighbourhoods in Current City */}
          {affordableLocalAreas.length > 0 ? (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Neighbourhoods inside {currentCity.shortName} within budget on {selectedPropertyType !== 'all' ? 'modelled ' : ''}estimates:
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {affordableLocalAreas.map((a) => (
                  <button
                    key={a.areaId}
                    type="button"
                    onClick={() => jumpTo(currentCity.id, a.areaId)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{a.name}</span>
                    <span className="font-bold tabular-nums">({formatCAD(a.price, true)}{selectedPropertyType !== 'all' ? ' modelled est.' : ' est.'})</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* Top Matching Canadian Towns */}
          {affordableCities.length > 0 ? (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Top Canadian cities &amp; towns matching your budget ({propertyLabel}):
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {affordableCities.slice(0, 8).map((row) => (
                  <button
                    key={row.cityId}
                    type="button"
                    onClick={() => jumpTo(row.cityId, 'all')}
                    className="group flex flex-col justify-between rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-3.5 text-left transition hover:border-emerald-400 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:border-emerald-500 dark:hover:bg-zinc-900"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-zinc-950 group-hover:text-emerald-700 dark:text-white dark:group-hover:text-emerald-400">
                          {row.shortName}
                        </p>
                        <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                          {row.province}
                        </p>
                      </div>
                      <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_DOT[row.status.tone]}`} />
                    </div>
                    <div className="mt-3 flex items-baseline justify-between">
                      <span className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
                        {formatCAD(row.price)}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        View <ArrowUpRight className="h-3 w-3" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
              <p className="mt-2.5 text-xs text-zinc-500 dark:text-zinc-400">
                Tap any matching town or neighbourhood to load its full weather report, chart, and listings at the top.
              </p>
            </div>
          ) : null}
        </div>
      ) : (
        /* TAB 2: FIND MY TOWN SMART SCREENER (All 154 Cities & Small Towns) */
        <div className="mt-6 space-y-5">
          {/* 1-Tap Smart Filter Chips */}
          <div>
            <div className="flex flex-wrap gap-2">
              {SMART_FILTERS.map((f) => {
                const active = smartFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setSmartFilter(f.id);
                      setShowAllMatches(false);
                    }}
                    className={`min-h-[40px] rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              Tap one quick filter to narrow all {allCityRows.length} Canadian cities and small towns down to your ideal spots.
            </p>
          </div>

          {/* Province + Sort Controls */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="screener-province" className="sr-only">
                Filter by province
              </label>
              <select
                id="screener-province"
                value={provinceFilter}
                onChange={(e) => setProvinceFilter(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                <option value="ALL">All Provinces &amp; Territories</option>
                <option value="ON">Ontario</option>
                <option value="BC">British Columbia</option>
                <option value="AB">Alberta</option>
                <option value="QC">Quebec</option>
                <option value="MB">Manitoba</option>
                <option value="SK">Saskatchewan</option>
                <option value="NS">Nova Scotia</option>
                <option value="NB">New Brunswick</option>
                <option value="NL">Newfoundland &amp; Labrador</option>
                <option value="PE">Prince Edward Island</option>
                <option value="YT">Yukon</option>
                <option value="NT">Northwest Territories</option>
                <option value="NU">Nunavut</option>
              </select>
            </div>

            <div>
              <label htmlFor="screener-sort" className="sr-only">
                Sort towns
              </label>
              <select
                id="screener-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                <option value="price-asc">Cheapest first</option>
                <option value="price-desc">Most expensive first</option>
                <option value="buyers">Best for buyers first (Green)</option>
                <option value="fastest">Fastest selling first</option>
              </select>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50 px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
              <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>
                Showing <strong className="text-zinc-950 dark:text-white">{screenerRows.length}</strong> matching towns ({propertyLabel})
              </span>
            </div>
          </div>

          {/* Matching Towns Grid */}
          {visibleScreenerRows.length === 0 ? (
            <p className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
              No towns matched that combination — try &quot;All Provinces&quot; or a different filter above.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visibleScreenerRows.map((row) => (
                  <button
                    key={row.cityId}
                    type="button"
                    onClick={() => jumpTo(row.cityId, 'all')}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-3.5 text-left transition hover:border-emerald-400 hover:bg-white dark:border-zinc-800 dark:bg-zinc-950/60 dark:hover:border-emerald-500 dark:hover:bg-zinc-900"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-zinc-950 group-hover:text-emerald-700 dark:text-white dark:group-hover:text-emerald-400">
                        {row.name}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                        <span className={`h-2 w-2 rounded-full ${STATUS_DOT[row.status.tone]}`} />
                        <span>{row.status.shortWinner}</span>
                        <span>•</span>
                        <span>est. {row.dom}d to sell</span>
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
                        {formatCAD(row.price)}
                      </p>
                      <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                        Open →
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              {screenerRows.length > 12 ? (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setShowAllMatches((v) => !v)}
                    className="min-h-[42px] rounded-xl border border-zinc-200 bg-zinc-50 px-5 py-2 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    {showAllMatches
                      ? 'Show top 12'
                      : `Show all ${screenerRows.length} matching towns`}
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>
      )}
    </section>
  );
}
