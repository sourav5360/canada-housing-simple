import { useState } from 'react';
import { Clock, Sparkles, ArrowRight } from 'lucide-react';
import { calculateBuyNowVsWait, formatCAD } from '../utils/mortgage';
import { t } from '../utils/i18n';

export default function BuyNowVsWaitTool({
  city,
  resolved,
  propertyTypeId,
  rates,
  lang = 'en',
}) {
  const [priceMovePct, setPriceMovePct] = useState(2);
  const [rateMovePct, setRateMovePct] = useState(-0.25);

  const sim = calculateBuyNowVsWait({
    homePrice: resolved.averagePrice,
    downPaymentPercent: 20,
    currentRate: rates.fixedFiveYear.value,
    amortizationYears: 25,
    city,
    propertyTypeId,
    priceMovePct,
    rateMovePct,
    isFirstTimeBuyer: true,
  });

  const verdictStyles = {
    emerald: {
      box: 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30',
      badge: 'bg-emerald-600 text-white',
      title: t(lang, 'buyNowWins'),
      desc: `Buying now instead of waiting 12 months puts you roughly ${formatCAD(Math.abs(sim.buyNowAdvantage))} ahead over the next 5 years — even after paying ownership bills.`,
    },
    amber: {
      box: 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30',
      badge: 'bg-amber-500 text-zinc-950',
      title: t(lang, 'buyWaitTie'),
      desc: `Financially it's nearly a tie (~${formatCAD(Math.abs(sim.buyNowAdvantage))} difference over 5 years) — decide based on your job stability and finding a home you actually love.`,
    },
    indigo: {
      box: 'border-indigo-200 bg-indigo-50/70 dark:border-indigo-900/60 dark:bg-indigo-950/30',
      badge: 'bg-indigo-600 text-white',
      title: t(lang, 'waitWins'),
      desc: `Waiting 12 months could save you about ${formatCAD(Math.abs(sim.buyNowAdvantage))} over 5 years if prices soften or rates drop like you guessed above.`,
    },
  }[sim.tone];

  return (
    <section
      id="buy-vs-wait-section"
      aria-labelledby="buy-vs-wait-heading"
      className="scroll-mt-24 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-400">
          <Clock className="h-5 w-5" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="buy-vs-wait-heading"
              className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
            >
              {t(lang, 'buyWaitTitle')} — {resolved.shortLocationLabel}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white dark:bg-emerald-500 dark:text-zinc-950">
              <Sparkles className="h-3 w-3" />
              Pro Tool
            </span>
          </div>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {t(lang, 'buyWaitSub')}
          </p>
        </div>
      </div>

      {/* 2 Simple "What If" Sliders */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="slider-wait-price" className="font-semibold text-zinc-800 dark:text-zinc-200">
              What if home prices change next year?
            </label>
            <span className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
              {priceMovePct > 0 ? `+${priceMovePct}%` : `${priceMovePct}%`} ({formatCAD(sim.futurePrice)})
            </span>
          </div>
          <input
            id="slider-wait-price"
            type="range"
            min={-10}
            max={10}
            step={1}
            value={priceMovePct}
            onChange={(e) => setPriceMovePct(Number(e.target.value))}
            className="fintech-slider mt-3 bg-zinc-200 dark:bg-zinc-800"
          />
          <div className="mt-1 flex justify-between text-[10px] text-zinc-400 tabular-nums">
            <span>-10% drop</span>
            <span>Flat (0%)</span>
            <span>+10% jump</span>
          </div>
          <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
            Slide left if you think prices will dip; slide right if you think lower rates will push prices up.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="slider-wait-rate" className="font-semibold text-zinc-800 dark:text-zinc-200">
              What if 5-yr mortgage rates change?
            </label>
            <span className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
              {rateMovePct > 0 ? `+${rateMovePct.toFixed(2)}%` : `${rateMovePct.toFixed(2)}%`} ({sim.futureRate.toFixed(2)}%)
            </span>
          </div>
          <input
            id="slider-wait-rate"
            type="range"
            min={-1}
            max={1}
            step={0.25}
            value={rateMovePct}
            onChange={(e) => setRateMovePct(Number(e.target.value))}
            className="fintech-slider mt-3 bg-zinc-200 dark:bg-zinc-800"
          />
          <div className="mt-1 flex justify-between text-[10px] text-zinc-400 tabular-nums">
            <span>-1.00% cheaper</span>
            <span>No change</span>
            <span>+1.00% pricier</span>
          </div>
          <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
            Today&apos;s live 5-year fixed rate is {rates.fixedFiveYear.value.toFixed(2)}% — see if waiting for a rate cut actually helps.
          </p>
        </div>
      </div>

      {/* Verdict Banner + 3 Plain-English Numbers */}
      <div className={`mt-5 rounded-2xl border p-5 ${verdictStyles.box}`}>
        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${verdictStyles.badge}`}>
          {verdictStyles.title}
        </span>
        <p className="mt-2.5 text-sm font-medium leading-relaxed text-zinc-800 dark:text-zinc-200">
          {verdictStyles.desc}
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-white/90 p-3.5 dark:bg-zinc-900/80">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Monthly Mortgage Change
            </span>
            <p className="font-display mt-1 flex items-center gap-1.5 text-lg font-bold text-zinc-950 tabular-nums dark:text-white">
              <span>{formatCAD(sim.nowMonthlyMortgage)}</span>
              <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />
              <span>{formatCAD(sim.futureMonthlyMortgage)}</span>
            </p>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              {sim.monthlyPaymentChange > 0
                ? `Waiting adds +${formatCAD(sim.monthlyPaymentChange)}/mo to your loan.`
                : sim.monthlyPaymentChange < 0
                ? `Waiting saves ${formatCAD(Math.abs(sim.monthlyPaymentChange))}/mo on your loan.`
                : 'Your monthly payment stays right around the same.'}
            </p>
          </div>

          <div className="rounded-xl bg-white/90 p-3.5 dark:bg-zinc-900/80">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Rent Paid While Waiting
            </span>
            <p className="font-display mt-1 text-lg font-bold text-zinc-950 tabular-nums dark:text-white">
              {formatCAD(sim.rentPaidWhileWaiting)}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              12 months of typical {city.shortName} rent you pay to a landlord during the wait year.
            </p>
          </div>

          <div className="rounded-xl bg-white/90 p-3.5 dark:bg-zinc-900/80">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Interest Earned on Cash
            </span>
            <p className="font-display mt-1 text-lg font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
              +{formatCAD(sim.cashInterestEarnedWaiting)}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              Illustrative ~3.0% HISA/GIC yield your down payment could earn while sitting in your account for 1 year.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
