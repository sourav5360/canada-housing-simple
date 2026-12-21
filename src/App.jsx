import { useEffect, useState } from 'react';
import { WifiOff, LayoutDashboard, Calculator, FileSearch, Layers } from 'lucide-react';
import Header from './components/Header';
import MarketWeatherHero from './components/MarketWeatherHero';
import KpiCards from './components/KpiCards';
import CompetitionMeter from './components/CompetitionMeter';
import RoleAdviceTabs from './components/RoleAdviceTabs';
import TrrebMunicipalityExplorer from './components/TrrebMunicipalityExplorer';
import VerifiedTrendChart from './components/VerifiedTrendChart';
import ListingsExplorer from './components/ListingsExplorer';
import AffordabilityCalculator from './components/AffordabilityCalculator';
import MortgagePayoffAccelerator from './components/MortgagePayoffAccelerator';
import CityComparison from './components/CityComparison';
import ContractRedFlagScanner from './components/ContractRedFlagScanner';
import NextBigDatesBar from './components/NextBigDatesBar';
import JargonBusterDrawer from './components/JargonBusterDrawer';
import Footer from './components/Footer';
import {
  CMHC_STATCAN_VERIFIED,
  CREA_VERIFIED,
  TRREB_VERIFIED,
  VERIFIED_GEOGRAPHIES,
  VERIFIED_PROPERTY_TYPES,
  resolveVerifiedSelection,
} from './data/verifiedCatalog';

const CACHE_KEY_RATES = 'chp-verified-rates-v7';
const VALID_PROPERTY_IDS = new Set(VERIFIED_PROPERTY_TYPES.map((p) => p.id));
const VALID_TABS = new Set(['overview', 'buy', 'contract', 'all']);

const WORKSPACE_TABS = [
  { id: 'overview', label: 'Overview & Data', icon: LayoutDashboard },
  { id: 'buy', label: 'Calculator & Compare', icon: Calculator },
  { id: 'contract', label: 'Contract Scanner', icon: FileSearch },
  { id: 'all', label: 'View All', icon: Layers },
];

function readInitialUrlState() {
  if (typeof window === 'undefined') {
    return { geo: 'brampton', area: 'all', type: 'all', tab: 'overview' };
  }
  const params = new URLSearchParams(window.location.search);
  const rawGeo = (params.get('city') || 'brampton').toLowerCase();
  const geo = VERIFIED_GEOGRAPHIES[rawGeo] ? rawGeo : 'brampton';
  const area = (params.get('area') || 'all').toLowerCase();
  const rawType = (params.get('type') || 'all').toLowerCase();
  const type = VALID_PROPERTY_IDS.has(rawType) ? rawType : 'all';
  const rawTab = (params.get('tab') || 'overview').toLowerCase();
  const tab = VALID_TABS.has(rawTab) ? rawTab : 'overview';
  return { geo, area, type, tab };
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
  const [error, setError] = useState(null);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const initialUrl = readInitialUrlState();
  const [selectedGeoId, setSelectedGeoId] = useState(initialUrl.geo);
  const [selectedSubAreaId, setSelectedSubAreaId] = useState(initialUrl.area);
  const [selectedPropertyType, setSelectedPropertyType] = useState(initialUrl.type);
  const [activeTab, setActiveTab] = useState(initialUrl.tab);
  const [calculatorExternalPrice, setCalculatorExternalPrice] = useState(null);
  const [syncedLoan, setSyncedLoan] = useState(null);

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
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadLiveRates() {
      try {
        // Try live Cloudflare Pages Function first, fall back to build-time Bank of Canada Valet API JSON
        let payload = null;
        try {
          const liveRes = await fetch('/api/rates');
          const ct = liveRes.headers.get('content-type') || '';
          if (liveRes.ok && ct.includes('application/json')) {
            const j = await liveRes.json();
            if (j?.rates?.policyRate?.sourceUrl) payload = j;
          }
        } catch {
          // fallback below
        }

        if (!payload) {
          const staticRes = await fetch('/data/rates.json');
          if (!staticRes.ok) throw new Error('Unable to load Bank of Canada Valet API rates.');
          payload = await staticRes.json();
        }

        if (!cancelled) {
          setRatesData(payload);
          setError(null);
          try {
            window.localStorage.setItem(CACHE_KEY_RATES, JSON.stringify(payload));
          } catch {
            // ignore storage errors
          }
        }
      } catch (err) {
        if (!cancelled) {
          const cached = readCachedJson(CACHE_KEY_RATES);
          if (cached) setRatesData(cached);
          else setError(err instanceof Error ? err.message : 'Failed to load Bank of Canada rates.');
        }
      }
    }
    loadLiveRates();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync URL query params
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const validGeo = VERIFIED_GEOGRAPHIES[selectedGeoId] ? selectedGeoId : 'brampton';
    const validArea =
      selectedSubAreaId !== 'all' && VERIFIED_GEOGRAPHIES[validGeo]?.subAreas?.[selectedSubAreaId]
        ? selectedSubAreaId
        : 'all';
    const validType = VALID_PROPERTY_IDS.has(selectedPropertyType) ? selectedPropertyType : 'all';

    if (validGeo !== selectedGeoId) setSelectedGeoId(validGeo);
    if (validArea !== selectedSubAreaId) setSelectedSubAreaId(validArea);

    const params = new URLSearchParams();
    params.set('city', validGeo);
    if (validArea !== 'all') params.set('area', validArea);
    params.set('type', validType);
    if (activeTab !== 'overview') params.set('tab', activeTab);

    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    if (nextUrl !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [selectedGeoId, selectedSubAreaId, selectedPropertyType, activeTab]);

  const handleSelectGeo = (geoId, areaId = 'all') => {
    setSelectedGeoId(geoId);
    setSelectedSubAreaId(areaId);
  };

  const handleLoadIntoCalculator = (price) => {
    setCalculatorExternalPrice({ value: price, nonce: Date.now() });
    if (activeTab !== 'buy' && activeTab !== 'all') setActiveTab('buy');
    setTimeout(() => {
      document.getElementById('calculator-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 p-6 dark:bg-zinc-950">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center dark:border-rose-900/60 dark:bg-zinc-900">
          <h1 className="font-display text-lg font-bold text-zinc-900 dark:text-white">
            Live Bank of Canada Rates Unavailable
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 min-h-[44px] rounded-xl bg-zinc-900 px-5 py-2.5 text-xs font-semibold text-white dark:bg-emerald-500 dark:text-zinc-950"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!ratesData) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
          <div className="h-24 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
          <div className="h-44 animate-pulse rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70" />
        </div>
      </div>
    );
  }

  const resolved = resolveVerifiedSelection(selectedGeoId, selectedSubAreaId, selectedPropertyType);

  return (
    <div className="min-h-screen overflow-x-clip bg-zinc-50 text-zinc-900 transition-colors dark:bg-zinc-950 dark:text-zinc-100">
      <Header
        selectedGeoId={resolved.geo.id}
        onSelectGeo={handleSelectGeo}
        selectedSubAreaId={resolved.subAreaId}
        onSelectSubArea={setSelectedSubAreaId}
        selectedPropertyType={selectedPropertyType}
        onSelectPropertyType={setSelectedPropertyType}
        ratesLastUpdated={ratesData.lastUpdated}
        trrebAsOfDate={TRREB_VERIFIED.asOfDate}
        creaAsOfDate={CREA_VERIFIED.asOfDate}
        statcanNhpiAsOfDate={CMHC_STATCAN_VERIFIED.sources.nhpi.asOfDate}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
      />

      {isOffline ? (
        <div role="status" className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900">
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5" />
            Offline mode — showing last verified cached Bank of Canada rates &amp; primary datasets.
          </span>
        </div>
      ) : null}

      <main className="mx-auto max-w-6xl space-y-6 px-3.5 pt-6 pb-24 sm:space-y-8 sm:px-6 sm:pt-7 sm:pb-10 lg:px-8 2xl:max-w-7xl">
        <MarketWeatherHero resolved={resolved} onResetSubArea={() => setSelectedSubAreaId('all')} />

        {/* Slim Sticky Workspace Switcher */}
        <section aria-label="Choose workspace view" className="no-print sticky top-2 z-20">
          <div
            role="tablist"
            className="grid grid-cols-2 gap-1.5 rounded-2xl border border-zinc-200/90 bg-white/95 p-1.5 shadow-xs backdrop-blur-md sm:flex sm:items-center dark:border-zinc-800 dark:bg-zinc-900/95"
          >
            {WORKSPACE_TABS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                    isActive
                      ? 'bg-zinc-900 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950'
                      : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {activeTab === 'overview' || activeTab === 'all' ? (
          <>
            <KpiCards resolved={resolved} rates={ratesData.rates} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <CompetitionMeter
                  locationName={resolved.shortLocationLabel}
                  snlrMetric={resolved.snlrMetric}
                />
              </div>
              <div className="lg:col-span-7">
                <RoleAdviceTabs resolved={resolved} rates={ratesData.rates} />
              </div>
            </div>

            <VerifiedTrendChart
              resolved={resolved}
              rateHistory={ratesData.history}
              darkMode={darkMode}
            />

            <TrrebMunicipalityExplorer
              resolved={resolved}
              selectedPropertyType={selectedPropertyType}
              onSelectGeo={handleSelectGeo}
              onSelectSubArea={setSelectedSubAreaId}
            />
          </>
        ) : null}

        {activeTab === 'buy' || activeTab === 'all' ? (
          <>
            <AffordabilityCalculator
              resolved={resolved}
              rates={ratesData.rates}
              externalPrice={calculatorExternalPrice}
              onLoanParamsChange={setSyncedLoan}
            />

            <ListingsExplorer
              resolved={resolved}
              propertyTypeId={selectedPropertyType}
              rates={ratesData.rates}
              onLoadIntoCalculator={handleLoadIntoCalculator}
            />

            <CityComparison
              selectedPropertyType={selectedPropertyType}
              rates={ratesData.rates}
            />

            <MortgagePayoffAccelerator
              resolved={resolved}
              rates={ratesData.rates}
              syncedLoan={syncedLoan}
              darkMode={darkMode}
            />
          </>
        ) : null}

        {activeTab === 'contract' || activeTab === 'all' ? (
          <ContractRedFlagScanner lang="en" />
        ) : null}

        <NextBigDatesBar />
      </main>

      <Footer />
      <JargonBusterDrawer lang="en" />
    </div>
  );
}
