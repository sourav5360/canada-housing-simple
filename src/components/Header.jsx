import { useMemo, useRef, useState } from 'react';
import {
  Moon,
  Sun,
  MapPin,
  Home,
  CalendarClock,
  Building2,
  Download,
  Compass,
  Search,
  X,
  Share2,
  Check,
  Star,
  Printer,
  Languages,
} from 'lucide-react';
import {
  getCityGroups,
  PROPERTY_TYPES,
  formatCAD,
  formatShortDate,
  getMarketStatus,
  resolveSelectionMetrics,
} from '../utils/mortgage';
import { t } from '../utils/i18n';

function editDistance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let j = 1; j <= b.length; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= a.length; i++) {
      const temp = dp[i];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i] = Math.min(dp[i] + 1, dp[i - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[a.length];
}

function normalizeSearch(s = '') {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function fuzzyScore(query, text) {
  const q = normalizeSearch(query);
  const tText = normalizeSearch(text);
  if (tText.startsWith(q)) return 0;
  if (tText.includes(q)) return 1;
  if (q.length < 4) return 99;

  const words = tText.split(/[^a-z0-9]+/).filter(Boolean);
  let best = 99;
  for (const w of words) {
    const prefix = w.slice(0, Math.min(w.length, q.length + 1));
    const d1 = editDistance(q, w);
    const d2 = editDistance(q, prefix);
    const d = Math.min(d1, d2);
    const maxAllowed = q.length >= 6 ? 2 : 1;
    if (d <= maxAllowed && d < best) best = d + 2;
  }
  return best;
}

const DOT_TONE = {
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
};

export default function Header({
  cities,
  selectedCityId,
  onSelectCity,
  selectedAreaId,
  onSelectArea,
  selectedPropertyType,
  onSelectPropertyType,
  ratesLastUpdated,
  reportMonth,
  cityLastUpdated,
  neighbourhoodLastUpdated,
  darkMode,
  onToggleDarkMode,
  canInstall,
  onInstallApp,
  lang,
  onToggleLang,
  watchlist,
  isExampleWatchlist = false,
  isCurrentSaved,
  onToggleSaveCurrent,
  onRemoveWatchlistItem,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const searchWrapRef = useRef(null);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const cityGroups = useMemo(() => getCityGroups(cities), [cities]);
  const totalCities = Object.keys(cities || {}).length;
  const totalAreas = useMemo(
    () =>
      Object.values(cities || {}).reduce(
        (sum, c) => sum + Object.keys(c.neighbourhoods || {}).length,
        0
      ),
    [cities]
  );
  const currentCity = cities[selectedCityId];
  const areaEntries = Object.entries(currentCity?.neighbourhoods || {});
  const hasNeighbourhoods = areaEntries.length > 0;

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    const results = [];

    for (const city of Object.values(cities)) {
      const cityHaystack = `${city.name} ${city.shortName} ${city.province} ${city.provinceCode || ''}`;
      const cScore = fuzzyScore(q, cityHaystack);
      if (cScore < 99) {
        results.push({
          type: 'city',
          score: cScore,
          cityId: city.id,
          areaId: 'all',
          label: city.name,
          sublabel: `${city.province} • City / Town`,
          price: city.stats.all.averagePrice,
        });
      }
      for (const [areaId, areaObj] of Object.entries(city.neighbourhoods || {})) {
        const aScore = fuzzyScore(q, areaObj.name);
        if (aScore < 99) {
          results.push({
            type: 'area',
            score: aScore + 0.5,
            cityId: city.id,
            areaId,
            label: `${areaObj.name}`,
            sublabel: `${city.shortName}, ${city.provinceCode || ''} • Neighbourhood`,
            price: areaObj.averagePrice,
          });
        }
      }
    }

    results.sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      return a.label.localeCompare(b.label);
    });

    return results.slice(0, 12);
  }, [cities, searchQuery]);

  const handleSelectSearchMatch = (match) => {
    onSelectCity(match.cityId, match.areaId);
    setSearchQuery('');
    setSearchOpen(false);
  };

  return (
    <header className="relative z-30 border-b border-zinc-200/80 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/95">
      <div className="mx-auto max-w-6xl px-3.5 sm:px-6 lg:px-8 2xl:max-w-7xl">
        {/* Top bar: Brand + Timestamps + Watchlist Save + Share + Print + EN/FR + Theme */}
        <div className="flex flex-wrap items-center justify-between gap-2 py-3 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950">
              <Home className="h-4.5 w-4.5" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <span className="font-display block truncate text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-lg">
                Canada Housing Simple
              </span>
              <span className="block truncate text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {t(lang, 'brandSubtitle', totalCities - 1, totalAreas)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Separate timestamps on xl+ */}
            <div
              className="hidden items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-[11px] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 xl:flex"
              title={`Bank of Canada rates are dated; housing figures are hand-maintained estimates for ${reportMonth}.`}
            >
              <CalendarClock className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                <strong className="font-semibold text-zinc-900 dark:text-zinc-100">BoC rates:</strong>{' '}
                {formatShortDate(ratesLastUpdated)}
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">|</span>
              <span>
                <strong className="font-semibold text-zinc-900 dark:text-zinc-100">City estimates ({reportMonth}):</strong>{' '}
                {formatShortDate(cityLastUpdated)}
              </span>
              <span className="text-zinc-300 dark:text-zinc-700">|</span>
              <span>
                <strong className="font-semibold text-zinc-900 dark:text-zinc-100">Area estimates:</strong>{' '}
                {formatShortDate(neighbourhoodLastUpdated)}
              </span>
            </div>

            {/* Save to Personal Watchlist */}
            <button
              type="button"
              onClick={onToggleSaveCurrent}
              aria-label={isCurrentSaved ? 'Remove from watchlist' : 'Save this town to watchlist'}
              title={isCurrentSaved ? 'Remove from watchlist' : 'Save this town to watchlist'}
              className={`inline-flex min-h-[42px] min-w-[42px] items-center justify-center gap-1 rounded-full border px-2.5 text-xs font-semibold transition ${
                isCurrentSaved
                  ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
              }`}
            >
              <Star className={`h-4 w-4 ${isCurrentSaved ? 'fill-amber-400 text-amber-500' : ''}`} />
              <span className="hidden sm:inline">
                {isCurrentSaved ? t(lang, 'savedArea') : t(lang, 'saveArea')}
              </span>
            </button>

            {/* Share Link */}
            <button
              type="button"
              onClick={handleCopyShareLink}
              aria-label="Copy shareable link to this exact view"
              title="Copy shareable link to this exact view"
              className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {copiedLink ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="hidden sm:inline text-emerald-700 dark:text-emerald-400">
                    {t(lang, 'copied')}
                  </span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4 text-zinc-600 dark:text-zinc-300" />
                  <span className="hidden md:inline">{t(lang, 'share')}</span>
                </>
              )}
            </button>

            {/* Print / Save PDF Summary */}
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print or save PDF affordability summary"
              title="Print or save PDF affordability summary"
              className="hidden min-h-[42px] items-center justify-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 sm:inline-flex dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Printer className="h-4 w-4 text-zinc-600 dark:text-zinc-300" />
              <span className="hidden lg:inline">{t(lang, 'printReport')}</span>
            </button>

            {/* EN / FR Bilingual Toggle */}
            <button
              type="button"
              onClick={onToggleLang}
              aria-label={lang === 'en' ? 'Passer en français' : 'Switch to English'}
              title={lang === 'en' ? 'Passer en français' : 'Switch to English'}
              className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 text-xs font-bold text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Languages className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{lang === 'en' ? 'FR' : 'EN'}</span>
            </button>

            {canInstall ? (
              <button
                type="button"
                onClick={onInstallApp}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-emerald-600 px-3 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t(lang, 'installApp')}</span>
              </button>
            ) : null}

            {/* Dark / Light Toggle */}
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              {darkMode ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" />
                  <span className="hidden sm:inline">{t(lang, 'light')}</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-zinc-600" />
                  <span className="hidden sm:inline">{t(lang, 'dark')}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Compact timestamps strip below xl */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pb-2 text-[11px] text-zinc-500 dark:text-zinc-400 xl:hidden">
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            BoC rates: <strong className="text-zinc-800 dark:text-zinc-200">{formatShortDate(ratesLastUpdated)}</strong>
          </span>
          <span>•</span>
          <span>
            City estimates ({reportMonth}): <strong className="text-zinc-800 dark:text-zinc-200">{formatShortDate(cityLastUpdated)}</strong>
          </span>
          <span>•</span>
          <span>
            Area estimates: <strong className="text-zinc-800 dark:text-zinc-200">{formatShortDate(neighbourhoodLastUpdated)}</strong>
          </span>
        </div>

        {/* Personal Watchlist / Favourites Shortcut Bar (when saved items exist) */}
        {watchlist.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-100 py-2 dark:border-zinc-800/80">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
              {t(lang, isExampleWatchlist ? 'watchlistExampleTitle' : 'watchlistTitle')}:
            </span>
            {watchlist.map((item) => {
              const c = cities[item.cityId];
              if (!c) return null;
              const m = resolveSelectionMetrics(c, item.areaId, selectedPropertyType);
              const st = getMarketStatus(m.salesToNewListingsRatio);
              const active = selectedCityId === item.cityId && selectedAreaId === item.areaId;
              return (
                <div
                  key={`${item.cityId}:${item.areaId}`}
                  className={`inline-flex items-center gap-1 rounded-full border text-xs transition ${
                    active
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-200'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectCity(item.cityId, item.areaId)}
                    className="inline-flex items-center gap-1.5 py-1 pl-2.5 pr-1 font-semibold"
                  >
                    <span className={`h-2 w-2 rounded-full ${DOT_TONE[st.tone]}`} />
                    <span>{m.shortLocationLabel}</span>
                    <span className="text-[11px] font-bold opacity-75 tabular-nums">
                      {formatCAD(m.averagePrice, true)}
                      {m.isTypeBreakdown ? ' modelled est.' : m.isOfficialBoard ? '' : ' est.'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveWatchlistItem(item.cityId, item.areaId)}
                    aria-label={`Remove ${m.shortLocationLabel} from watchlist`}
                    title={`Remove ${m.shortLocationLabel} from watchlist`}
                    className="rounded-full p-1 pr-2 text-zinc-400 hover:text-rose-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Instant Typo-Forgiving Search Any Canadian City or Neighbourhood */}
        <div ref={searchWrapRef} className="relative border-t border-zinc-100 pt-3 dark:border-zinc-800/80">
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
              placeholder={t(lang, 'searchPlaceholder')}
              aria-label="Search any Canadian city or neighbourhood"
              className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-10 text-sm text-zinc-900 placeholder:text-zinc-400 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          {searchOpen && searchQuery.trim().length > 0 ? (
            <div
              role="listbox"
              aria-label="Matching cities and neighbourhoods"
              className="absolute right-0 left-0 z-40 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900"
            >
              {searchMatches.length === 0 ? (
                <p className="px-3 py-3 text-xs text-zinc-500 dark:text-zinc-400">
                  No Canadian city or neighbourhood matched &quot;{searchQuery}&quot; — try a nearby town or province name.
                </p>
              ) : (
                searchMatches.map((m) => (
                  <button
                    key={`${m.cityId}-${m.areaId}`}
                    type="button"
                    role="option"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectSearchMatch(m);
                    }}
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-zinc-900 dark:text-zinc-100">
                        {m.label}
                      </p>
                      <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                        {m.sublabel}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                      ${Math.round(m.price / 1000)}k
                    </span>
                  </button>
                ))
              )}
            </div>
          ) : null}
        </div>

        {/* Controls Bar: City Dropdown + Neighbourhood Drill-Down + Property Type Tabs */}
        <div className="py-3.5">
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:items-start">
            <div className={hasNeighbourhoods ? 'lg:col-span-3' : 'lg:col-span-4'}>
              <div className="relative">
                <label htmlFor="city-selector" className="sr-only">
                  Choose any Canadian city
                </label>
                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600 dark:text-emerald-400" />
                <select
                  id="city-selector"
                  value={selectedCityId}
                  onChange={(e) => onSelectCity(e.target.value, 'all')}
                  className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-4 text-sm font-semibold text-zinc-900 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-emerald-400"
                >
                  {cityGroups.map((group) => (
                    <optgroup key={group.key} label={group.label}>
                      {group.ids.map((id) => {
                        const city = cities[id];
                        if (!city) return null;
                        return (
                          <option key={id} value={id}>
                            {city.name}
                          </option>
                        );
                      })}
                    </optgroup>
                  ))}
                </select>
              </div>
              <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                Pick any big or small Canadian city from coast to coast.
              </p>
            </div>

            {hasNeighbourhoods ? (
              <div className="lg:col-span-3">
                <div className="relative">
                  <label htmlFor="area-selector" className="sr-only">
                    Choose an area or neighbourhood in {currentCity.shortName}
                  </label>
                  <Compass className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-600 dark:text-amber-400" />
                  <select
                    id="area-selector"
                    value={selectedAreaId}
                    onChange={(e) => onSelectArea(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-4 text-sm font-semibold text-zinc-900 transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-emerald-400"
                  >
                    <option value="all">All Areas in {currentCity.shortName}</option>
                    {areaEntries.map(([areaId, areaObj]) => (
                      <option key={areaId} value={areaId}>
                        {areaObj.name}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Zoom into one specific {currentCity.shortName} neighbourhood ({areaEntries.length} areas).
                </p>
              </div>
            ) : null}

            <div className={hasNeighbourhoods ? 'lg:col-span-6' : 'lg:col-span-8'}>
              <div
                role="tablist"
                aria-label="Filter by home type"
                className="grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900 sm:grid-cols-4"
              >
                {PROPERTY_TYPES.map((type) => {
                  const active = selectedPropertyType === type.id;
                  return (
                    <button
                      key={type.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onSelectPropertyType(type.id)}
                      className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition sm:px-2.5 ${
                        active
                          ? 'bg-white text-zinc-950 shadow-xs ring-1 ring-zinc-200/80 dark:bg-zinc-800 dark:text-white dark:ring-zinc-700'
                          : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                      }`}
                    >
                      {type.id === 'condo' ? (
                        <Building2 className="hidden h-3.5 w-3.5 xl:inline" />
                      ) : null}
                      <span>{type.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                Choose the kind of home you care about — every number, listing, chart, and calculator updates right away.
                Detached / townhouse / condo figures are modelled estimates (constant offsets from all homes; neighbourhood-by-type figures are synthesized), not measured per-type stats.
              </p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
