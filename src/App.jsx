import { useEffect, useState } from 'react';
import { WifiOff, LayoutDashboard, Calculator, Sparkles, FileSearch, Briefcase, Layers } from 'lucide-react';
import Header from './components/Header';
import MarketWeatherHero from './components/MarketWeatherHero';
import KpiCards from './components/KpiCards';
import MarketMap from './components/MarketMap';
import AffordabilityFinder from './components/AffordabilityFinder';
import NeighbourhoodExplorer from './components/NeighbourhoodExplorer';
import ListingsExplorer from './components/ListingsExplorer';
import CompetitionMeter from './components/CompetitionMeter';
import RoleAdviceTabs from './components/RoleAdviceTabs';
import PriceTrendChart from './components/PriceTrendChart';
import AffordabilityCalculator from './components/AffordabilityCalculator';
import DealCheckerOfferTool from './components/DealCheckerOfferTool';
import HouseTourCompare from './components/HouseTourCompare';
import BuyNowVsWaitTool from './components/BuyNowVsWaitTool';
import MortgagePayoffAccelerator from './components/MortgagePayoffAccelerator';
import ContractRedFlagScanner from './components/ContractRedFlagScanner';
import RonButlerTakes from './components/RonButlerTakes';
import InvestorAnalyzer from './components/InvestorAnalyzer';
import SellerAndBreakTools from './components/SellerAndBreakTools';
import LifestyleAndChecklist from './components/LifestyleAndChecklist';
import RentVsBuyWealth from './components/RentVsBuyWealth';
import CityComparison from './components/CityComparison';
import NextBigDatesBar from './components/NextBigDatesBar';
import JargonBusterDrawer from './components/JargonBusterDrawer';
import Footer from './components/Footer';
import { PROPERTY_TYPES, resolveSelectionMetrics } from './utils/mortgage';
import { t } from './utils/i18n';

const CACHE_KEY_RATES = 'chp-cached-rates-v5';
const CACHE_KEY_HOUSING = 'chp-cached-housing-v5';
const WATCHLIST_KEY = 'chp-watchlist-v1';
const LANG_KEY = 'chp-lang-v1';
const VALID_PROPERTY_IDS = new Set(PROPERTY_TYPES.map((p) => p.id));
const VALID_TABS = new Set(['overview', 'buy', 'pro', 'contract', 'own', 'all']);

const WORKSPACE_TABS = [
  { id: 'overview', key: 'wsOverview', icon: LayoutDashboard },
  { id: 'buy', key: 'wsBuy', icon: Calculator },
  { id: 'pro', key: 'wsPro', icon: Sparkles },
  { id: 'contract', key: 'wsContract', icon: FileSearch },
  { id: 'own', key: 'wsOwn', icon: Briefcase },
  { id: 'all', key: 'wsAll', icon: Layers },
];

const DEFAULT_WATCHLIST = [
  { cityId: 'brampton', areaId: 'all' },
  { cityId: 'tottenham', areaId: 'all' },
  { cityId: 'calgary', areaId: 'all' },
];

function readInitialUrlState() {
  if (typeof window === 'undefined') {
    return { city: 'brampton', area: 'all', type: 'all', tab: 'overview' };
  }
  const params = new URLSearchParams(window.location.search);
  const city = (params.get('city') || 'brampton').toLowerCase();
  const area = (params.get('area') || 'all').toLowerCase();
  const rawType = (params.get('type') || 'all').toLowerCase();
  const type = VALID_PROPERTY_IDS.has(rawType) ? rawType : 'all';
  const rawTab = (params.get('tab') || 'overview').toLowerCase();
  const tab = VALID_TABS.has(rawTab) ? rawTab : 'overview';
  return { city, area, type, tab };
}

function readCachedJson(key) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [ratesData, setRatesData] = useState(() =>
    typeof window !== 'undefined' ? readCachedJson(CACHE_KEY_RATES) : null
  );
  const [housingData, setHousingData] = useState(() =>
    typeof window !== 'undefined' ? readCachedJson(CACHE_KEY_HOUSING) : null
  );
  const [error, setError] = useState(null);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [installPrompt, setInstallPrompt] = useState(null);

  const initialUrl = readInitialUrlState();
  const [selectedCityId, setSelectedCityId] = useState(initialUrl.city);
  const [selectedAreaId, setSelectedAreaId] = useState(initialUrl.area);
  const [selectedPropertyType, setSelectedPropertyType] = useState(initialUrl.type);
  const [activeTab, setActiveTab] = useState(initialUrl.tab);
  const [calculatorExternalPrice, setCalculatorExternalPrice] = useState(null);

  const [lang, setLang] = useState(() => {
    if (typeof window === 'undefined') return 'en';
    const saved = window.localStorage.getItem(LANG_KEY);
    return saved === 'fr' ? 'fr' : 'en';
  });

  const [watchlist, setWatchlist] = useState(() => {
    if (typeof window === 'undefined') return DEFAULT_WATCHLIST;
    const saved = readCachedJson(WATCHLIST_KEY);
    return Array.isArray(saved) ? saved : DEFAULT_WATCHLIST;
  });
  // True only until the visitor saves/removes a town themselves, so the
  // pre-seeded towns are honestly labelled as an example, not "yours".
  const [isExampleWatchlist, setIsExampleWatchlist] = useState(() => {
    if (typeof window === 'undefined') return true;
    const saved = readCachedJson(WATCHLIST_KEY);
    if (!Array.isArray(saved)) return true;
    // Earlier visits persisted the untouched default trio to localStorage;
    // an exact match is still the example, not a visitor-chosen watchlist.
    return (
      saved.length === DEFAULT_WATCHLIST.length &&
      saved.every((w, i) => w?.cityId === DEFAULT_WATCHLIST[i].cityId && w?.areaId === DEFAULT_WATCHLIST[i].areaId)
    );
  });

  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    const saved = window.localStorage.getItem('chp-theme');
    if (saved) return saved === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    window.localStorage.setItem('chp-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    window.localStorage.setItem(LANG_KEY, lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
    } catch {
      // ignore
    }
  }, [watchlist]);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const handleAppInstalled = () => setInstallPrompt(null);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchBestRates() {
      try {
        const liveRes = await fetch('/api/rates');
        const contentType = liveRes.headers.get('content-type') || '';
        if (liveRes.ok && contentType.includes('application/json')) {
          const liveJson = await liveRes.json();
          if (liveJson?.rates?.policyRate?.value !== undefined) {
            return liveJson;
          }
        }
      } catch {
        // Fallback below
      }
      const staticRes = await fetch('/data/rates.json');
      if (!staticRes.ok) throw new Error('Could not load interest rate data.');
      return staticRes.json();
    }

    async function loadData() {
      try {
        const [ratesJson, housingRes] = await Promise.all([
          fetchBestRates(),
          fetch('/data/housing.json'),
        ]);
        if (!housingRes.ok) {
          throw new Error('Could not load housing market data.');
        }
        const housingJson = await housingRes.json();
        if (!cancelled) {
          setRatesData(ratesJson);
          setHousingData(housingJson);
          setError(null);
          try {
            window.localStorage.setItem(CACHE_KEY_RATES, JSON.stringify(ratesJson));
            window.localStorage.setItem(CACHE_KEY_HOUSING, JSON.stringify(housingJson));
          } catch {
            // Ignore storage quota errors
          }
        }
      } catch (err) {
        if (!cancelled) {
          const cachedRates = readCachedJson(CACHE_KEY_RATES);
          const cachedHousing = readCachedJson(CACHE_KEY_HOUSING);
          if (cachedRates && cachedHousing) {
            setRatesData(cachedRates);
            setHousingData(cachedHousing);
          } else {
            setError(err instanceof Error ? err.message : 'Failed to load market data.');
          }
        }
      }
    }
    loadData();
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep URL query params synced (?city=...&area=...&type=...)
  useEffect(() => {
    if (!housingData || typeof window === 'undefined') return;
    const validCity = housingData.cities[selectedCityId] ? selectedCityId : 'brampton';
    const validArea =
      selectedAreaId !== 'all' && housingData.cities[validCity]?.neighbourhoods?.[selectedAreaId]
        ? selectedAreaId
        : 'all';
    const validType = VALID_PROPERTY_IDS.has(selectedPropertyType) ? selectedPropertyType : 'all';

    if (validCity !== selectedCityId) setSelectedCityId(validCity);
    if (validArea !== selectedAreaId) setSelectedAreaId(validArea);

    const params = new URLSearchParams();
    params.set('city', validCity);
    if (validArea !== 'all') params.set('area', validArea);
    params.set('type', validType);
    if (activeTab !== 'overview') params.set('tab', activeTab);

    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    if (nextUrl !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [housingData, selectedCityId, selectedAreaId, selectedPropertyType, activeTab]);

  const handleSelectCity = (cityId, areaId = 'all') => {
    setSelectedCityId(cityId);
    setSelectedAreaId(areaId);
  };

  const handleLoadListingIntoCalculator = (price) => {
    setCalculatorExternalPrice({ value: price, nonce: Date.now() });
    if (activeTab !== 'buy' && activeTab !== 'all') {
      setActiveTab('buy');
    }
    setTimeout(() => {
      const el = document.getElementById('calculator-section');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleJumpToTool = (targetTab, anchorId) => {
    if (activeTab !== targetTab && activeTab !== 'all') {
      setActiveTab(targetTab);
    }
    setTimeout(() => {
      const el = document.getElementById(anchorId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleInstallClick = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    try {
      await installPrompt.userChoice;
    } finally {
      setInstallPrompt(null);
    }
  };

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-6 dark:bg-zinc-950">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-xs dark:border-rose-900/60 dark:bg-zinc-900">
          <h1 className="font-display text-lg font-bold text-zinc-900 dark:text-white">
            Oops — couldn&apos;t load the numbers
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 min-h-[44px] rounded-xl bg-zinc-900 px-5 py-2.5 text-xs font-semibold text-white dark:bg-emerald-500 dark:text-zinc-950"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!ratesData || !housingData) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8 2xl:max-w-7xl">
          <div className="h-24 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
          <div className="h-44 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const city = housingData.cities[selectedCityId] || housingData.cities.canada;
  const resolved = resolveSelectionMetrics(city, selectedAreaId, selectedPropertyType);

  const isCurrentSaved = watchlist.some(
    (w) => w.cityId === city.id && w.areaId === resolved.areaId
  );

  const handleToggleSaveCurrent = () => {
    setIsExampleWatchlist(false);
    setWatchlist((prev) => {
      const exists = prev.some((w) => w.cityId === city.id && w.areaId === resolved.areaId);
      if (exists) {
        return prev.filter((w) => !(w.cityId === city.id && w.areaId === resolved.areaId));
      }
      return [{ cityId: city.id, areaId: resolved.areaId }, ...prev].slice(0, 6);
    });
  };

  const handleRemoveWatchlistItem = (cId, aId) => {
    setIsExampleWatchlist(false);
    setWatchlist((prev) => prev.filter((w) => !(w.cityId === cId && w.areaId === aId)));
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-zinc-50 text-zinc-900 transition-colors dark:bg-zinc-950 dark:text-zinc-100">
      {/* Top Navigation, Watchlist, Search, City & Area Drill-Down */}
      <Header
        cities={housingData.cities}
        selectedCityId={city.id}
        onSelectCity={handleSelectCity}
        selectedAreaId={resolved.areaId}
        onSelectArea={setSelectedAreaId}
        selectedPropertyType={selectedPropertyType}
        onSelectPropertyType={setSelectedPropertyType}
        ratesLastUpdated={ratesData.lastUpdated}
        reportMonth={housingData.reportMonth}
        cityLastUpdated={housingData.lastUpdatedCity}
        neighbourhoodLastUpdated={housingData.lastUpdatedNeighbourhood}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        canInstall={Boolean(installPrompt)}
        onInstallApp={handleInstallClick}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'fr' : 'en'))}
        watchlist={watchlist}
        isExampleWatchlist={isExampleWatchlist}
        isCurrentSaved={isCurrentSaved}
        onToggleSaveCurrent={handleToggleSaveCurrent}
        onRemoveWatchlistItem={handleRemoveWatchlistItem}
      />

      {/* Offline Status Banner */}
      {isOffline ? (
        <div
          role="status"
          className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-200"
        >
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            {t(lang, 'offlineBanner')}
          </span>
        </div>
      ) : null}

      <main className="mx-auto max-w-6xl space-y-6 px-3.5 pt-6 pb-24 sm:space-y-8 sm:px-6 sm:pt-7 sm:pb-10 lg:px-8 2xl:max-w-7xl">
        {/* Market Weather Report */}
        <MarketWeatherHero
          city={city}
          resolved={resolved}
          propertyTypeId={selectedPropertyType}
          reportMonth={housingData.reportMonth}
          onResetArea={() => setSelectedAreaId('all')}
          lang={lang}
        />

        {/* Pro Workspace View Switcher (Wealthsimple-style clean tabs) */}
        <section aria-label="Choose workspace view" className="no-print sticky top-2 z-20">
          <div
            role="tablist"
            aria-label="Real estate workspace sections"
            className="grid grid-cols-2 gap-1.5 rounded-2xl border border-zinc-200/90 bg-white/95 p-1.5 shadow-xs backdrop-blur-md sm:flex sm:flex-wrap sm:items-center dark:border-zinc-800 dark:bg-zinc-900/95"
          >
            {WORKSPACE_TABS.map(({ id, key, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  id={`workspace-tab-${id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition sm:px-3.5 ${
                    isActive
                      ? 'bg-zinc-900 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{t(lang, key)}</span>
                </button>
              );
            })}
          </div>
        </section>
        <p className="no-print -mt-4 text-xs text-zinc-500 dark:text-zinc-400">
          {t(lang, 'wsHelper')}
        </p>

        {/* TAB 1: OVERVIEW (or View All) */}
        {activeTab === 'overview' || activeTab === 'all' ? (
          <>
            {/* 4 Big Numbers */}
            <KpiCards resolved={resolved} rates={ratesData.rates} reportMonth={housingData.reportMonth} lang={lang} />

            {/* Interactive Canada & GTA Market Map */}
            <MarketMap
              cities={housingData.cities}
              selectedCityId={city.id}
              selectedPropertyType={selectedPropertyType}
              onSelectCity={handleSelectCity}
              lang={lang}
            />

            {/* Competition Meter + Role Advice Tabs (w/ Mortgage Renewal Shock Mini-Tool) */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <CompetitionMeter
                  locationName={resolved.shortLocationLabel}
                  snlr={resolved.salesToNewListingsRatio}
                  isTypeBreakdown={resolved.isTypeBreakdown}
                  isNeighbourhoodTypeEstimate={resolved.isNeighbourhoodTypeEstimate}
                  lang={lang}
                />
              </div>
              <div className="lg:col-span-7">
                <RoleAdviceTabs
                  city={city}
                  resolved={resolved}
                  propertyTypeId={selectedPropertyType}
                  rates={ratesData.rates}
                />
              </div>
            </div>

            {/* 5-Year Price Trend Chart */}
            <PriceTrendChart
              locationLabel={resolved.locationLabel}
              propertyTypeId={selectedPropertyType}
              history={resolved.history5Year}
              historyIsRescaled={resolved.historyIsRescaled}
              isNeighbourhood={resolved.isNeighbourhood}
              reportMonth={housingData.reportMonth}
              darkMode={darkMode}
            />

            {/* Ron Butler's Reality Check (Predictions & Sayings) */}
            <RonButlerTakes
              city={city}
              onJumpToTool={handleJumpToTool}
              lang={lang}
            />
          </>
        ) : null}

        {/* TAB 2: BUY & BUDGET (or View All) */}
        {activeTab === 'buy' || activeTab === 'all' ? (
          <>
            {/* Reverse Budget Finder + 154-Town Smart Screener */}
            <AffordabilityFinder
              cities={housingData.cities}
              currentCity={city}
              selectedPropertyType={selectedPropertyType}
              rates={ratesData.rates}
              onSelectLocation={handleSelectCity}
              lang={lang}
            />

            {/* Neighbourhood Comparison Explorer */}
            <NeighbourhoodExplorer
              cities={housingData.cities}
              city={city}
              selectedAreaId={resolved.areaId}
              selectedPropertyType={selectedPropertyType}
              onSelectCity={handleSelectCity}
              onSelectArea={setSelectedAreaId}
            />

            {/* Homes for Sale & Live Listings Explorer */}
            <ListingsExplorer
              city={city}
              resolved={resolved}
              propertyTypeId={selectedPropertyType}
              rates={ratesData.rates}
              onLoadIntoCalculator={handleLoadListingIntoCalculator}
            />

            {/* Monthly Calculator (25/30yr, Rate Shock, Hidden Bills, Basement Suite) + Closing Cash + FHSA Timeline */}
            <AffordabilityCalculator
              city={city}
              resolved={resolved}
              propertyTypeId={selectedPropertyType}
              rates={ratesData.rates}
              externalPrice={calculatorExternalPrice}
              lang={lang}
            />

            {/* Rent vs. Buy: 5-Year Wealth Check */}
            <RentVsBuyWealth
              city={city}
              resolved={resolved}
              propertyTypeId={selectedPropertyType}
              rates={ratesData.rates}
              darkMode={darkMode}
              lang={lang}
            />
          </>
        ) : null}

        {/* TAB 3: PRO TOOLS (or View All) */}
        {activeTab === 'pro' || activeTab === 'all' ? (
          <>
            {/* PRO: "Is This Home a Good Deal?" Price Check & Smart Offer Negotiator */}
            <DealCheckerOfferTool
              resolved={resolved}
              onSendOfferToCalculator={handleLoadListingIntoCalculator}
              lang={lang}
            />

            {/* PRO: "House A vs. House B" Tour Compare (Freehold vs. Condo Fee Trap) */}
            <HouseTourCompare
              city={city}
              rates={ratesData.rates}
              lang={lang}
            />

            {/* PRO: "Should I Buy Now or Wait 1 Year?" Market Timing Simulator */}
            <BuyNowVsWaitTool
              city={city}
              resolved={resolved}
              propertyTypeId={selectedPropertyType}
              rates={ratesData.rates}
              lang={lang}
            />

            {/* PRO: Mortgage Payoff Accelerator & Lump-Sum Simulator */}
            <MortgagePayoffAccelerator
              resolved={resolved}
              rates={ratesData.rates}
              darkMode={darkMode}
              lang={lang}
            />

            {/* City-to-City or Area-to-Area Side-by-Side Comparison */}
            <CityComparison
              cities={housingData.cities}
              selectedPropertyType={selectedPropertyType}
              rates={ratesData.rates}
            />

            {/* PRO: Area Lifestyle Scorecard & Interactive Home-Buying Readiness Checklist */}
            <LifestyleAndChecklist
              city={city}
              resolved={resolved}
              lang={lang}
            />
          </>
        ) : null}

        {/* TAB 4: CONTRACT RED-FLAG & LOOPHOLE SCANNER (or View All) */}
        {activeTab === 'contract' || activeTab === 'all' ? (
          <ContractRedFlagScanner lang={lang} />
        ) : null}

        {/* TAB 5: OWN / SELL / INVEST (or View All) */}
        {activeTab === 'own' || activeTab === 'all' ? (
          <>
            {/* PRO: Home Seller & Move-Up Net Cash + "Should I Break My Mortgage Early?" Penalty Checker */}
            <SellerAndBreakTools
              city={city}
              resolved={resolved}
              rates={ratesData.rates}
              onSendPriceToCalculator={handleLoadListingIntoCalculator}
              lang={lang}
            />

            {/* PRO: Investment & Rental Cash-Flow Analyzer (Cap Rate, Cash-on-Cash, Total ROI) */}
            <InvestorAnalyzer
              city={city}
              resolved={resolved}
              propertyTypeId={selectedPropertyType}
              rates={ratesData.rates}
              lang={lang}
            />

            {/* Show Role Advice (with Renewal Shock Mini-Tool) directly here when on Own/Sell/Invest tab */}
            {activeTab === 'own' ? (
              <RoleAdviceTabs
                city={city}
                resolved={resolved}
                propertyTypeId={selectedPropertyType}
                rates={ratesData.rates}
              />
            ) : null}
          </>
        ) : null}

        {/* Next Big Dates Bar (always visible at bottom of every workspace) */}
        <NextBigDatesBar upcomingDates={housingData.upcomingDates} lang={lang} />
      </main>

      {/* Footer Disclaimer, Attribution & Free Cloudflare D1 Feedback Form */}
      <Footer
        lang={lang}
        reportMonth={housingData.reportMonth}
        cityLastUpdated={housingData.lastUpdatedCity}
        neighbourhoodLastUpdated={housingData.lastUpdatedNeighbourhood}
      />

      {/* Floating Jargon Buster */}
      <JargonBusterDrawer lang={lang} />
    </div>
  );
}
