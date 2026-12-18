import { useEffect, useState } from 'react';
import { Briefcase, Sparkles } from 'lucide-react';
import { calculateRentalInvestment, formatCAD } from '../utils/mortgage';
import { t } from '../utils/i18n';

export default function InvestorAnalyzer({
  city,
  resolved,
  propertyTypeId,
  rates,
  lang = 'en',
}) {
  const smartDefaultRent =
    propertyTypeId === 'detached'
      ? Math.round((city.rent * 1.35) / 50) * 50
      : propertyTypeId === 'townhouse'
      ? Math.round((city.rent * 1.15) / 50) * 50
      : city.rent;

  const [monthlyRent, setMonthlyRent] = useState(smartDefaultRent);
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [vacancyPct, setVacancyPct] = useState(8);
  const [expectedGrowthPct, setExpectedGrowthPct] = useState(3);

  useEffect(() => {
    setMonthlyRent(smartDefaultRent);
  }, [smartDefaultRent]);

  const inv = calculateRentalInvestment({
    homePrice: resolved.averagePrice,
    downPaymentPercent: downPaymentPct,
    annualRatePercent: rates.fixedFiveYear.value,
    amortizationYears: 25,
    monthlyRent,
    city,
    propertyTypeId,
    vacancyAndRepairsPct: vacancyPct,
    expectedAppreciationPct: expectedGrowthPct,
  });

  const badgeTone = {
    emerald: 'bg-emerald-600 text-white',
    amber: 'bg-amber-500 text-zinc-950',
    rose: 'bg-rose-600 text-white',
  }[inv.tone];

  return (
    <section
      id="investor-pro-section"
      aria-labelledby="investor-pro-heading"
      className="scroll-mt-24 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-400">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="investor-pro-heading"
                className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
              >
                {t(lang, 'investorTitle')} — {resolved.shortLocationLabel}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white dark:bg-emerald-500 dark:text-zinc-950">
                <Sparkles className="h-3 w-3" />
                Pro Tool
              </span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {t(lang, 'investorSub')}
            </p>
          </div>
        </div>

        <span className={`inline-flex shrink-0 self-start rounded-full px-3.5 py-1.5 text-xs font-bold ${badgeTone}`}>
          {inv.grade}
        </span>
      </div>

      {/* 4 Simple Editable Sliders */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="slider-inv-rent" className="font-semibold text-zinc-800 dark:text-zinc-200">
              Expected Monthly Rent
            </label>
            <span className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
              {formatCAD(monthlyRent)}/mo
            </span>
          </div>
          <input
            id="slider-inv-rent"
            type="range"
            min={1000}
            max={7500}
            step={50}
            value={monthlyRent}
            onChange={(e) => setMonthlyRent(Number(e.target.value))}
            className="fintech-slider mt-3 bg-zinc-200 dark:bg-zinc-800"
          />
          <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
            Total rent tenants pay you each month (add basement rent too if it&apos;s a duplex!).
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="slider-inv-down" className="font-semibold text-zinc-800 dark:text-zinc-200">
              Investor Down Payment
            </label>
            <span className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
              {downPaymentPct}% ({formatCAD(Math.round(resolved.averagePrice * (downPaymentPct / 100)))})
            </span>
          </div>
          <input
            id="slider-inv-down"
            type="range"
            min={20}
            max={50}
            step={5}
            value={downPaymentPct}
            onChange={(e) => setDownPaymentPct(Number(e.target.value))}
            className="fintech-slider mt-3 bg-zinc-200 dark:bg-zinc-800"
          />
          <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
            Canadian banks require at least 20% down for rental homes you don&apos;t live in yourself.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="slider-inv-reserve" className="font-semibold text-zinc-800 dark:text-zinc-200">
              Repairs &amp; Empty-Month Safety Cushion
            </label>
            <span className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
              {vacancyPct}% ({formatCAD(inv.monthlyReserve)}/mo)
            </span>
          </div>
          <input
            id="slider-inv-reserve"
            type="range"
            min={0}
            max={15}
            step={1}
            value={vacancyPct}
            onChange={(e) => setVacancyPct(Number(e.target.value))}
            className="fintech-slider mt-3 bg-zinc-200 dark:bg-zinc-800"
          />
          <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
            Smart landlords set aside ~8% of rent for broken appliances and weeks between tenants.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="slider-inv-growth" className="font-semibold text-zinc-800 dark:text-zinc-200">
              Assumed Home Growth
            </label>
            <span className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
              {expectedGrowthPct}% / yr
            </span>
          </div>
          <input
            id="slider-inv-growth"
            type="range"
            min={0}
            max={6}
            step={0.5}
            value={expectedGrowthPct}
            onChange={(e) => setExpectedGrowthPct(Number(e.target.value))}
            className="fintech-slider mt-3 bg-zinc-200 dark:bg-zinc-800"
          />
          <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
            Your own guess for yearly home appreciation (set to 0% for pure cash-flow + paydown only).
          </p>
        </div>
      </div>

      {/* 4 ELI5 Pro Investor KPI Cards */}
      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Monthly Cash Flow
          </span>
          <p
            className={`font-display mt-1 text-2xl font-bold tabular-nums ${
              inv.monthlyCashFlow >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {inv.monthlyCashFlow >= 0 ? `+${formatCAD(inv.monthlyCashFlow)}` : `-${formatCAD(Math.abs(inv.monthlyCashFlow))}`}/mo
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            Leftover cash every month after paying the mortgage ({formatCAD(inv.monthlyMortgage)}), taxes ({formatCAD(inv.monthlyPropertyTax)}), condo/insurance, and repairs.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Cap Rate (Yearly Rent Profit)
          </span>
          <p className="font-display mt-1 text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
            {inv.capRatePct.toFixed(2)}%
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            How much profit the property makes each year compared to its price if you bought it with all cash (higher = stronger rental yield).
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Cash-on-Cash Return
          </span>
          <p
            className={`font-display mt-1 text-2xl font-bold tabular-nums ${
              inv.cashOnCashPct >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {inv.cashOnCashPct > 0 ? `+${inv.cashOnCashPct}%` : `${inv.cashOnCashPct}%`}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            Yearly pocket cash divided by your {formatCAD(inv.totalCashInvested)} upfront cash — like an interest rate on your down payment.
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/25">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
            Total Return (w/ Paydown + {expectedGrowthPct}% Growth)
          </span>
          <p className="font-display mt-1 text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
            {inv.totalReturnPct > 0 ? `+${inv.totalReturnPct}%` : `${inv.totalReturnPct}%`}/yr
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            Includes ~{formatCAD(inv.year1PrincipalPaid)}/yr of your mortgage paid off by the tenant plus your {expectedGrowthPct}% growth assumption.
          </p>
        </div>
      </div>
    </section>
  );
}
