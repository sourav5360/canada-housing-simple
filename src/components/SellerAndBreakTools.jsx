import { useEffect, useState } from 'react';
import { Banknote, Scissors, Sparkles, Calculator, ShieldAlert, CheckCircle2 } from 'lucide-react';
import {
  calculateMortgageBreakPenalty,
  calculateSellerNetProceeds,
  formatCAD,
} from '../utils/mortgage';
import { t } from '../utils/i18n';

export default function SellerAndBreakTools({
  city,
  resolved,
  rates,
  onSendPriceToCalculator,
  lang = 'en',
}) {
  // Tool 1: Seller Net Proceeds & Move-Up Calculator
  const [salePrice, setSalePrice] = useState(resolved.averagePrice);
  const [remainingMortgage, setRemainingMortgage] = useState(
    Math.round((resolved.averagePrice * 0.52) / 5000) * 5000
  );
  const [commissionPct, setCommissionPct] = useState(4.5);
  const [sellerPenalty, setSellerPenalty] = useState(0);
  const [sellerLegalFees, setSellerLegalFees] = useState(2000);

  useEffect(() => {
    setSalePrice(resolved.averagePrice);
    setRemainingMortgage(Math.round((resolved.averagePrice * 0.52) / 5000) * 5000);
  }, [resolved.averagePrice]);

  const seller = calculateSellerNetProceeds({
    salePrice,
    remainingMortgage,
    commissionPct,
    provinceCode: city.provinceCode,
    legalFees: sellerLegalFees,
    mortgagePenalty: sellerPenalty,
  });

  // Tool 2: "Should I Break My Mortgage Early?" Penalty vs. Savings Checker
  const [breakBalance, setBreakBalance] = useState(500000);
  const [oldRate, setOldRate] = useState(5.79);
  const [monthsLeft, setMonthsLeft] = useState(24);
  const [mortgageType, setMortgageType] = useState('variable'); // 'variable' | 'fixed'
  const [dischargeFees, setDischargeFees] = useState(1000);

  const liveNewRate =
    mortgageType === 'fixed' ? rates.fixedFiveYear.value : rates.variableFiveYear.value;

  const brk = calculateMortgageBreakPenalty({
    remainingBalance: breakBalance,
    currentRate: oldRate,
    newRate: liveNewRate,
    monthsRemaining: monthsLeft,
    mortgageType,
    dischargeAndSwitchFees: dischargeFees,
  });

  const breakTone = {
    emerald: {
      panel: 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30',
      badge: 'bg-emerald-600 text-white',
      title: t(lang, 'breakWorthIt'),
    },
    amber: {
      panel: 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30',
      badge: 'bg-amber-500 text-zinc-950',
      title: t(lang, 'breakCloseCall'),
    },
    rose: {
      panel: 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30',
      badge: 'bg-rose-600 text-white',
      title: t(lang, 'breakWait'),
    },
  }[brk.tone];

  return (
    <div className="space-y-6">
      {/* PRO TOOL 1: "What Will I Walk Away With?" Home Seller & Upgrade Calculator */}
      <section
        id="seller-proceeds-section"
        aria-labelledby="seller-proceeds-heading"
        className="scroll-mt-24 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
            <Banknote className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="seller-proceeds-heading"
                className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
              >
                {t(lang, 'sellerTitle')} — {resolved.shortLocationLabel}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white dark:bg-emerald-500 dark:text-zinc-950">
                <Sparkles className="h-3 w-3" />
                Pro Tool
              </span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {t(lang, 'sellerSub')}
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Inputs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <label htmlFor="seller-sale-price" className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Expected Sale Price ($)
              </label>
              <input
                id="seller-sale-price"
                type="number"
                min={100000}
                max={5000000}
                step={5000}
                value={salePrice}
                onChange={(e) => setSalePrice(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 font-display text-base font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
              <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                What you think a buyer will pay for your current home.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <label htmlFor="seller-mortgage-left" className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Mortgage Balance Still Owed ($)
              </label>
              <input
                id="seller-mortgage-left"
                type="number"
                min={0}
                max={4000000}
                step={5000}
                value={remainingMortgage}
                onChange={(e) => setRemainingMortgage(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 font-display text-base font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
              <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                Check your banking app — this gets paid off first on closing day.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="seller-commission" className="font-semibold text-zinc-800 dark:text-zinc-200">
                  Total Realtor Fees (%)
                </label>
                <span className="font-bold text-zinc-950 tabular-nums dark:text-white">
                  {commissionPct.toFixed(1)}% + {seller.commissionTaxPct}% tax
                </span>
              </div>
              <input
                id="seller-commission"
                type="range"
                min={0}
                max={6}
                step={0.5}
                value={commissionPct}
                onChange={(e) => setCommissionPct(Number(e.target.value))}
                className="fintech-slider mt-3 bg-zinc-200 dark:bg-zinc-800"
              />
              <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                Typical Canadian total commission (both agents) is 3.5%–5% plus {city.province} sales tax.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <label htmlFor="seller-penalty" className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Optional Bank Break Penalty ($)
              </label>
              <input
                id="seller-penalty"
                type="number"
                min={0}
                max={100000}
                step={500}
                value={sellerPenalty}
                onChange={(e) => setSellerPenalty(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 font-display text-base font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
              <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                Leave $0 if you&apos;re porting your mortgage to your next home or selling at renewal.
              </p>
            </div>
          </div>

          {/* Net Cash Summary Box */}
          <div className="flex flex-col justify-between rounded-2xl border border-zinc-900 bg-zinc-900 p-6 text-white lg:col-span-5 dark:border-emerald-500/40 dark:bg-zinc-950">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Real Cash Left in Your Bank Account
              </span>
              <p className="font-display mt-2 text-4xl font-bold tracking-tight tabular-nums">
                {seller.netCashInPocket >= 0
                  ? formatCAD(seller.netCashInPocket)
                  : `-${formatCAD(Math.abs(seller.netCashInPocket))}`}
              </p>

              <div className="mt-4 space-y-1.5 border-t border-zinc-800 pt-3.5 text-xs text-zinc-300 tabular-nums">
                <div className="flex justify-between">
                  <span>Realtor fees + {city.province} tax ({seller.commissionTaxPct}%)</span>
                  <span className="font-semibold text-rose-300">-{formatCAD(seller.totalCommissionWithTax)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="seller-legal-fees" className="text-zinc-300">
                    Legal fees (edit):
                  </label>
                  <input
                    id="seller-legal-fees"
                    type="number"
                    min={0}
                    max={25000}
                    step={250}
                    value={sellerLegalFees}
                    onChange={(e) => setSellerLegalFees(Math.max(0, Number(e.target.value)))}
                    className="w-24 rounded-md border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-right font-semibold text-white tabular-nums focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div className="flex justify-between">
                  <span>Mortgage payoff + legal + penalty</span>
                  <span className="font-semibold text-rose-300">
                    -{formatCAD(seller.remainingMortgage + seller.legalFees + seller.mortgagePenalty)}
                  </span>
                </div>
              </div>
            </div>

            {seller.nextHomeAt20PctDown >= 200000 ? (
              <div className="mt-5 border-t border-zinc-800 pt-4">
                <p className="text-xs text-zinc-300">
                  Used as a <strong className="text-white">20% down payment</strong>, this cash unlocks a next home up to{' '}
                  <strong className="text-emerald-400">{formatCAD(seller.nextHomeAt20PctDown)}</strong> (subject to income).
                </p>
                <button
                  type="button"
                  onClick={() => onSendPriceToCalculator(Math.min(3500000, seller.nextHomeAt20PctDown))}
                  className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400"
                >
                  <Calculator className="h-3.5 w-3.5" />
                  Test {formatCAD(Math.min(3500000, seller.nextHomeAt20PctDown))} Next Home
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* PRO TOOL 2: "Should I Break My Mortgage Early?" Penalty vs. Savings Checker */}
      <section
        id="break-mortgage-section"
        aria-labelledby="break-mortgage-heading"
        className="scroll-mt-24 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-400">
              <Scissors className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="break-mortgage-heading"
                  className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
                >
                  {t(lang, 'breakTitle')}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white dark:bg-emerald-500 dark:text-zinc-950">
                  <Sparkles className="h-3 w-3" />
                  Pro Tool
                </span>
              </div>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                {t(lang, 'breakSub')}
              </p>
            </div>
          </div>

          <div className="grid w-full grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 text-xs font-semibold sm:inline-flex sm:w-auto dark:border-zinc-800 dark:bg-zinc-950">
            <button
              type="button"
              onClick={() => setMortgageType('variable')}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 transition ${
                mortgageType === 'variable'
                  ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
              }`}
            >
              My Loan is Variable
            </button>
            <button
              type="button"
              onClick={() => setMortgageType('fixed')}
              className={`min-h-[38px] rounded-lg px-3 py-1.5 transition ${
                mortgageType === 'fixed'
                  ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
              }`}
            >
              My Loan is Fixed
            </button>
          </div>
        </div>

        {/* 3 Inputs */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <label htmlFor="break-balance" className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              Remaining Mortgage Balance ($)
            </label>
            <input
              id="break-balance"
              type="number"
              min={50000}
              max={3000000}
              step={10000}
              value={breakBalance}
              onChange={(e) => setBreakBalance(Number(e.target.value))}
              className="mt-1.5 min-h-[42px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-1.5 font-display text-base font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
            <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              How much you still owe your lender today.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="break-old-rate" className="font-semibold text-zinc-800 dark:text-zinc-200">
                Your Current Rate (%)
              </label>
              <span className="font-bold text-zinc-950 tabular-nums dark:text-white">
                {oldRate.toFixed(2)}% → {liveNewRate.toFixed(2)}%
              </span>
            </div>
            <input
              id="break-old-rate"
              type="range"
              min={3.5}
              max={7.5}
              step={0.05}
              value={oldRate}
              onChange={(e) => setOldRate(Number(e.target.value))}
              className="fintech-slider mt-3 bg-zinc-200 dark:bg-zinc-800"
            />
            <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              Compared against today&apos;s live {mortgageType} rate ({liveNewRate.toFixed(2)}%).
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="break-months" className="font-semibold text-zinc-800 dark:text-zinc-200">
                Months Left on Term
              </label>
              <span className="font-bold text-zinc-950 tabular-nums dark:text-white">
                {monthsLeft} months
              </span>
            </div>
            <input
              id="break-months"
              type="range"
              min={3}
              max={54}
              step={1}
              value={monthsLeft}
              onChange={(e) => setMonthsLeft(Number(e.target.value))}
              className="fintech-slider mt-3 bg-zinc-200 dark:bg-zinc-800"
            />
            <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              How many months remain until your normal renewal date.
            </p>
          </div>
        </div>

        {/* Verdict Panel */}
        <div className={`mt-5 rounded-2xl border p-5 ${breakTone.panel}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${breakTone.badge}`}>
              {brk.verdict === 'switch' ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" />
              )}
              {breakTone.title}
            </span>
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
              Penalty Rule Used: <strong>{brk.penaltyMethod}</strong>
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-white/90 p-3.5 dark:bg-zinc-900/80">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Est. Bank Penalty + Fees
              </span>
              <p className="font-display mt-1 text-xl font-bold text-rose-600 tabular-nums dark:text-rose-400">
                {formatCAD(brk.totalCostToSwitch)}
              </p>
              <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                ~{formatCAD(brk.estimatedPenalty)} bank penalty +{' '}
                <input
                  type="number"
                  aria-label="Discharge and switch fees"
                  min={0}
                  max={10000}
                  step={100}
                  value={dischargeFees}
                  onChange={(e) => setDischargeFees(Math.max(0, Number(e.target.value)))}
                  className="inline-block w-16 rounded border border-zinc-300 bg-white px-1 py-0.5 text-right text-[11px] font-bold text-zinc-900 tabular-nums dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                />{' '}
                discharge/legal fees (edit).
              </p>
            </div>

            <div className="rounded-xl bg-white/90 p-3.5 dark:bg-zinc-900/80">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Interest Saved Over {monthsLeft} Mo
              </span>
              <p className="font-display mt-1 text-xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                {brk.grossTermSavings > 0 ? `+${formatCAD(brk.grossTermSavings)}` : '$0'}
              </p>
              <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                {brk.monthlySavings > 0
                  ? `Lowers your payment by ~${formatCAD(brk.monthlySavings)}/mo.`
                  : 'Today’s rate is not lower than your current rate.'}
              </p>
            </div>

            <div className="rounded-xl bg-white/90 p-3.5 dark:bg-zinc-900/80">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Net Profit / Loss After Penalty
              </span>
              <p
                className={`font-display mt-1 text-xl font-bold tabular-nums ${
                  brk.netGain >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {brk.netGain >= 0 ? `+${formatCAD(brk.netGain)}` : `-${formatCAD(Math.abs(brk.netGain))}`}
              </p>
              <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                {brk.breakEvenMonths
                  ? `Takes ~${brk.breakEvenMonths} months of lower payments to pay back the penalty.`
                  : 'Keep your existing mortgage until renewal.'}
              </p>
            </div>
          </div>

          <p className="mt-3 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
            <strong>Plain-English Tip:</strong> Variable mortgages almost always charge a simple 3-month interest penalty (often cheap to break). Fixed mortgages at Big 6 banks can charge a steeper &quot;IRD&quot; penalty — always ask your lender for an exact written payout quote before breaking!
          </p>
        </div>
      </section>
    </div>
  );
}
