import { useMemo, useState } from 'react';
import {
  Moon,
  Sun,
  MapPin,
  Home,
  CalendarClock,
  Building2,
  Compass,
  Search,
  X,
  Share2,
  Check,
  ShieldCheck,
} from 'lucide-react';
import {
  VERIFIED_GEOGRAPHIES,
  VERIFIED_PROPERTY_TYPES,
  getVerifiedGroups,
} from '../data/verifiedCatalog';
import { formatCAD, formatShortDate } from '../utils/mortgage';

export default function Header({
  selectedGeoId,
  onSelectGeo,
  selectedSubAreaId,
  onSelectSubArea,
  selectedPropertyType,
  onSelectPropertyType,
  ratesLastUpdated,
  trrebAsOfDate,
  creaAsOfDate,
  statcanNhpiAsOfDate,
  darkMode,
  onToggleDarkMode,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const groups = useMemo(() => getVerifiedGroups(), []);
  const currentGeo = VERIFIED_GEOGRAPHIES[selectedGeoId] || VERIFIED_GEOGRAPHIES.brampton;
  const subAreaEntries = Object.entries(currentGeo?.subAreas || {});
  const hasSubAreas = subAreaEntries.length > 0;

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];

    for (const geo of Object.values(VERIFIED_GEOGRAPHIES)) {
      const hay = `${geo.name} ${geo.shortName} ${geo.province} ${geo.provinceCode}`.toLowerCase();
      if (hay.includes(q)) {
        const price =
          geo.trrebArea?.hpiBenchmarks?.composite?.value ??
          geo.trrebArea?.metrics?.averagePrice?.value ??
          geo.creaMetrics?.nationalAveragePrice?.value ??
          null;
        results.push({
          geoId: geo.id,
          subAreaId: 'all',
          label: geo.name,
          sublabel: geo.trrebArea
            ? 'Official TRREB Market Watch (mw2611.pdf)'
            : geo.creaMetrics
            ? 'Official CREA National + StatCan + CMHC'
            : 'Official StatCan NHPI + CMHC Rents',
          price,
        });
      }
      for (const [subId, sub] of Object.entries(geo.subAreas || {})) {
        if (`${sub.name} ${geo.shortName}`.toLowerCase().includes(q)) {
          results.push({
            geoId: geo.id,
            subAreaId: subId,
            label: sub.name,
            sublabel: `${geo.shortName} • Official TRREB District / Municipality`,
            price: sub.hpiBenchmarks?.composite?.value ?? sub.metrics?.averagePrice?.value ?? null,
          });
        }
      }
    }
    return results.slice(0, 12);
  }, [searchQuery]);

  return (
    <header className="relative z-30 border-b border-zinc-200/80 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/95">
      <div className="mx-auto max-w-6xl px-3.5 sm:px-6 lg:px-8 2xl:max-w-7xl">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 py-3 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950">
              <Home className="h-4.5 w-4.5" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display truncate text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-lg">
                  Canada Housing Simple
                </span>
                <span className="hidden items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 sm:inline-flex dark:bg-emerald-950/70 dark:text-emerald-300">
                  <ShieldCheck className="h-3 w-3" />
                  100% Primary Data
                </span>
              </div>
              <span className="block truncate text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Bank of Canada • TRREB • CREA • CMHC • Statistics Canada — zero estimates
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Separate primary-source timestamps on xl+ */}
            <div className="hidden items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-[11px] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 xl:flex">
              <CalendarClock className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                <strong className="font-semibold text-zinc-900 dark:text-zinc-100">BoC API:</strong>{' '}
                {formatShortDate(ratesLastUpdated)}
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">|</span>
              <span>
                <strong className="font-semibold text-zinc-900 dark:text-zinc-100">TRREB/CREA:</strong>{' '}
                {trrebAsOfDate || creaAsOfDate}
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">|</span>
              <span>
                <strong className="font-semibold text-zinc-900 dark:text-zinc-100">StatCan NHPI:</strong>{' '}
                {statcanNhpiAsOfDate}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopyShareLink}
              aria-label="Copy shareable link to this exact view"
              className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {copiedLink ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="hidden sm:inline text-emerald-700 dark:text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4 text-zinc-600 dark:text-zinc-300" />
                  <span className="hidden md:inline">Share</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {darkMode ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-zinc-600" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Compact timestamps below xl */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pb-2 text-[11px] text-zinc-500 dark:text-zinc-400 xl:hidden">
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            BoC API: <strong className="text-zinc-800 dark:text-zinc-200">{formatShortDate(ratesLastUpdated)}</strong>
          </span>
          <span>•</span>
          <span>
            TRREB / CREA: <strong className="text-zinc-800 dark:text-zinc-200">{trrebAsOfDate}</strong>
          </span>
          <span>•</span>
          <span>
            StatCan NHPI: <strong className="text-zinc-800 dark:text-zinc-200">{statcanNhpiAsOfDate}</strong>
          </span>
        </div>

        {/* Search Verified Geographies */}
        <div className="relative border-t border-zinc-100 pt-3 dark:border-zinc-800/80">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              id="global-city-search"
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 160)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search verified TRREB municipalities, Toronto districts (C01, W06...), or Canadian CMAs..."
              aria-label="Search verified Canadian geographies"
              className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-10 text-sm text-zinc-900 placeholder:text-zinc-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          {searchOpen && searchQuery.trim().length > 0 ? (
            <div
              role="listbox"
              aria-label="Matching verified geographies"
              className="absolute right-0 left-0 z-40 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900"
            >
              {searchMatches.length === 0 ? (
                <p className="px-3 py-3 text-xs text-zinc-500 dark:text-zinc-400">
                  No verified primary-source geography matched &quot;{searchQuery}&quot;. Only geographies published in official TRREB, CREA, CMHC, or Statistics Canada datasets are listed.
                </p>
              ) : (
                searchMatches.map((m) => (
                  <button
                    key={`${m.geoId}-${m.subAreaId}`}
                    type="button"
                    role="option"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onSelectGeo(m.geoId, m.subAreaId);
                      setSearchQuery('');
                      setSearchOpen(false);
                    }}
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-zinc-900 dark:text-zinc-100">{m.label}</p>
                      <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">{m.sublabel}</p>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                      {m.price ? formatCAD(m.price, true) : 'StatCan / CMHC'}
                    </span>
                  </button>
                ))
              )}
            </div>
          ) : null}
        </div>

        {/* Selectors: Geography + Official TRREB Sub-Area (when available) + Property Type */}
        <div className="py-3.5">
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:items-start">
            <div className={hasSubAreas ? 'lg:col-span-3' : 'lg:col-span-4'}>
              <div className="relative">
                <label htmlFor="city-selector" className="sr-only">
                  Choose a verified Canadian geography
                </label>
                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600 dark:text-emerald-400" />
                <select
                  id="city-selector"
                  value={selectedGeoId}
                  onChange={(e) => onSelectGeo(e.target.value, 'all')}
                  className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-4 text-sm font-semibold text-zinc-900 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
                >
                  {groups.map((group) => (
                    <optgroup key={group.key} label={group.label}>
                      {group.ids.map((id) => (
                        <option key={id} value={id}>
                          {VERIFIED_GEOGRAPHIES[id].name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                Pick any geography backed by official TRREB, CREA, CMHC, or Statistics Canada data.
              </p>
            </div>

            {hasSubAreas ? (
              <div className="lg:col-span-3">
                <div className="relative">
                  <label htmlFor="area-selector" className="sr-only">
                    Choose an official TRREB municipality or Toronto district
                  </label>
                  <Compass className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-600 dark:text-amber-400" />
                  <select
                    id="area-selector"
                    value={selectedSubAreaId}
                    onChange={(e) => onSelectSubArea(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-4 text-sm font-semibold text-zinc-900 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
                  >
                    <option value="all">All of {currentGeo.shortName}</option>
                    {subAreaEntries.map(([subId, subObj]) => (
                      <option key={subId} value={subId}>
                        {subObj.name}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Official TRREB Market Watch sub-areas ({subAreaEntries.length} verified tables).
                </p>
              </div>
            ) : null}

            <div className={hasSubAreas ? 'lg:col-span-6' : 'lg:col-span-8'}>
              <div
                role="tablist"
                aria-label="Filter by home type"
                className="grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900 sm:grid-cols-5"
              >
                {VERIFIED_PROPERTY_TYPES.map((type) => {
                  const active = selectedPropertyType === type.id;
                  return (
                    <button
                      key={type.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onSelectPropertyType(type.id)}
                      className={`flex min-h-[44px] items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold transition ${
                        active
                          ? 'bg-white text-zinc-950 shadow-xs ring-1 ring-zinc-200/80 dark:bg-zinc-800 dark:text-white dark:ring-zinc-700'
                          : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                      }`}
                    >
                      {type.id === 'condo' ? <Building2 className="hidden h-3.5 w-3.5 xl:inline" /> : null}
                      <span>{type.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                Displays ONLY official TRREB MLS® HPI benchmarks for each home type — if a board did not publish a type figure, we show &quot;Data unavailable&quot; instead of estimating.
              </p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
