import { useEffect, useState } from 'react';
import { Scale, Sparkles, RotateCcw, Home, Building2, AlertCircle } from 'lucide-react';
import { compareTwoHomes, formatCAD } from '../utils/mortgage';
import { t } from '../utils/i18n';

const STORAGE_KEY = 'chp-house-tour-compare-v1';

function buildDefaultsForCity(city) {
  const condoAvg =
    city?.stats?.condo?.averagePrice ?? Math.round((city?.stats?.all?.averagePrice || 680_000) * 0.72);
  const freeholdAvg =
    city?.stats?.townhouse?.averagePrice ?? Math.round((city?.stats?.all?.averagePrice || 680_000) * 0.94);

  return {
    homeA: {
      name: `${city?.shortName || 'City'} Condo`,
      price: Math.round(condoAvg / 5000) * 5000,
      condoFee: 680,
      downPct: 20,
    },
    homeB: {
      name: `${city?.shortName || 'City'} Freehold Townhouse`,
      price: Math.round(freeholdAvg / 5000) * 5000,
      condoFee: 0,
      downPct: 20,
    },
  };
}

export default function HouseTourCompare({ city, rates, lang = 'en' }) {
  const defaults = buildDefaultsForCity(city);

  const [homeA, setHomeA] = useState(() => {
    if (typeof window === 'undefined') return defaults.homeA;
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
      return saved?.cityId === city.id && saved?.homeA ? saved.homeA : defaults.homeA;
    } catch {
      return defaults.homeA;
    }
  });

  const [homeB, setHomeB] = useState(() => {
    if (typeof window === 'undefined') return defaults.homeB;
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
      return saved?.cityId === city.id && saved?.homeB ? saved.homeB : defaults.homeB;
    } catch {
      return defaults.homeB;
    }
  });

  // Reset to realistic local comparison whenever user switches city
  useEffect(() => {
    const next = buildDefaultsForCity(city);
    setHomeA(next.homeA);
    setHomeB(next.homeB);
  }, [city.id]);

  // Persist user's tour comparison locally
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ cityId: city.id, homeA, homeB })
      );
    } catch {
      // ignore
    }
  }, [city.id, homeA, homeB]);

  const res = compareTwoHomes({
    homeA,
    homeB,
    annualRatePercent: rates.fixedFiveYear.value,
    amortizationYears: 25,
    city,
  });

  const handleReset = () => {
    const next = buildDefaultsForCity(city);
    setHomeA(next.homeA);
    setHomeB(next.homeB);
  };

  const renderCard = (slot, data, metrics, setter, accent) => {
    const isCheaper = res.cheaperMonthly === slot;
    const isHigherEq = res.higherEquity === slot;
    const Icon = data.condoFee >= 250 ? Building2 : Home;

    return (
      <div
        className={`rounded-2xl border p-5 transition ${
          isCheaper
            ? 'border-emerald-300 bg-emerald-50/30 dark:border-emerald-800 dark:bg-emerald-950/20'
            : 'border-zinc-200/90 bg-zinc-50/60 dark:border-zinc-800 dark:bg-zinc-950/50'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold text-white ${accent}`}
            >
              {slot}
            </span>
            <Icon className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
            <input
              type="text"
              aria-label={`House ${slot} nickname`}
              value={data.name}
              onChange={(e) => setter({ ...data, name: e.target.value })}
              className="w-44 rounded-lg border border-transparent bg-transparent px-1.5 py-0.5 font-display text-sm font-bold text-zinc-950 hover:border-zinc-300 focus:border-emerald-500 focus:bg-white focus:outline-none dark:text-white dark:hover:border-zinc-700 dark:focus:bg-zinc-900"
            />
          </div>
          {isCheaper ? (
            <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Lower Monthly Bill
            </span>
          ) : null}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor={`tour-price-${slot}`}
              className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400"
            >
              Price ($)
            </label>
            <input
              id={`tour-price-${slot}`}
              type="number"
              min={100000}
              max={5000000}
              step={5000}
              value={data.price}
              onChange={(e) => setter({ ...data, price: Number(e.target.value) })}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-sm font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor={`tour-fee-${slot}`}
              className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400"
            >
              Condo / HOA ($/mo)
            </label>
            <input
              id={`tour-fee-${slot}`}
              type="number"
              min={0}
              max={3000}
              step={25}
              value={data.condoFee}
              onChange={(e) => setter({ ...data, condoFee: Number(e.target.value) })}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-sm font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor={`tour-down-${slot}`}
              className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400"
            >
              Down Payment (%)
            </label>
            <input
              id={`tour-down-${slot}`}
              type="number"
              min={5}
              max={80}
              step={5}
              value={data.downPct}
              onChange={(e) => setter({ ...data, downPct: Number(e.target.value) })}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-zinc-200 bg-white px-2.5 py-1.5 text-sm font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
          </div>
        </div>

        {/* True Monthly Breakdown */}
        <div className="mt-4 rounded-xl border border-zinc-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              True Total Monthly Cost
            </span>
            <span className="font-display text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
              {formatCAD(metrics.totalMonthly)}
              <span className="text-xs font-medium text-zinc-400">/mo</span>
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-zinc-100 pt-2.5 text-[11px] tabular-nums dark:border-zinc-800">
            <div>
              <span className="block text-zinc-400">Mortgage</span>
              <strong className="text-zinc-800 dark:text-zinc-200">{formatCAD(metrics.monthlyMortgage)}</strong>
            </div>
            <div>
              <span className="block text-zinc-400">Condo Fee</span>
              <strong className={metrics.condoFee > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}>
                {formatCAD(metrics.condoFee)}
              </strong>
            </div>
            <div>
              <span className="block text-zinc-400">Tax + Bills</span>
              <strong className="text-zinc-800 dark:text-zinc-200">
                {formatCAD(metrics.monthlyTax + metrics.monthlyInsurance + metrics.monthlyUtilities)}
              </strong>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-zinc-100 pt-2.5 text-xs dark:border-zinc-800">
            <span className="text-zinc-500 dark:text-zinc-400">Est. Equity After 5 Yrs:</span>
            <span className={`font-bold tabular-nums ${isHigherEq ? 'text-emerald-700 dark:text-emerald-400' : 'text-zinc-800 dark:text-zinc-200'}`}>
              {formatCAD(metrics.equity5Yr)} {isHigherEq ? '★' : ''}
            </span>
          </div>
        </div>

        {metrics.condoFee > 0 ? (
          <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              <strong>Condo Fee Reality Check:</strong> Paying {formatCAD(metrics.condoFee)}/mo in condo fees eats up the same monthly budget as ~{formatCAD(metrics.condoFeeBuyingPowerLost)} in extra home price — and totals {formatCAD(metrics.condoFees5Yr)} over 5 years without building equity!
            </span>
          </p>
        ) : (
          <p className="mt-3 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
            $0 monthly condo fee means 100% of your mortgage budget goes toward owning the home and land (just set aside savings for your own roof &amp; lawn upkeep).
          </p>
        )}
      </div>
    );
  };

  return (
    <section
      id="house-tour-compare-section"
      aria-labelledby="house-tour-compare-heading"
      className="scroll-mt-24 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
            <Scale className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="house-tour-compare-heading"
                className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
              >
                {t(lang, 'tourCompareTitle')}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white dark:bg-emerald-500 dark:text-zinc-950">
                <Sparkles className="h-3 w-3" />
                Pro Tool
              </span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {t(lang, 'tourCompareSub')} {t(lang, 'modelledTypeNote')} Example prices are seeded from those modelled estimates — edit them to match real listings.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-[38px] items-center gap-1.5 self-start rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to {city.shortName} Example
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        {renderCard('A', homeA, res.a, setHomeA, 'bg-indigo-600')}
        {renderCard('B', homeB, res.b, setHomeB, 'bg-emerald-600')}
      </div>

      {/* Bottom 5-Second ELI5 Verdict Strip */}
      <div className="mt-5 rounded-2xl border border-zinc-200/90 bg-zinc-50/90 p-4 text-xs leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-300">
        <strong className="text-zinc-950 dark:text-white">5-Second Verdict: </strong>
        {res.cheaperMonthly === 'tie' ? (
          <span>Both homes cost almost the exact same per month!</span>
        ) : (
          <span>
            <strong className="text-emerald-700 dark:text-emerald-400">
              {res.cheaperMonthly === 'A' ? res.a.name : res.b.name}
            </strong>{' '}
            costs <strong>{formatCAD(res.monthlyDiff)}/mo less</strong> right now (at {rates.fixedFiveYear.value.toFixed(2)}% fixed + {city.shortName}&apos;s {res.taxRatePct.toFixed(2)}% tax rate).{' '}
          </span>
        )}
        {res.higherEquity !== 'tie' ? (
          <span>
            Over 5 years,{' '}
            <strong className="text-zinc-950 dark:text-white">
              {res.higherEquity === 'A' ? res.a.name : res.b.name}
            </strong>{' '}
            builds roughly <strong>{formatCAD(res.equityDiff)} more home equity</strong>.
          </span>
        ) : null}
      </div>
    </section>
  );
}
