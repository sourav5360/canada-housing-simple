import { useEffect, useState } from 'react';
import { Calculator, RotateCcw, ShieldCheck, Home, Building2, Zap, Wallet, Sparkles } from 'lucide-react';
import {
  calculateAffordability,
  calculateClosingCosts,
  formatCAD,
  getMinimumDownPaymentPercent,
} from '../utils/mortgage';
import { DATA_UNAVAILABLE_TEXT } from '../data/verifiedCatalog';
import ProvenanceBadge from './ProvenanceBadge';

const RATE_SHOCK_OPTIONS = [
  { label: '-0.50%', delta: -0.5 },
  { label: 'Current Rate', delta: 0 },
  { label: '+0.25%', delta: 0.25 },
  { label: '+0.50%', delta: 0.5 },
];

export default function AffordabilityCalculator({
  resolved,
  rates,
  externalPrice,
  onLoanParamsChange,
}) {
  const verifiedPrice = resolved.primaryPriceMetric?.value ?? null;
  const [homePrice, setHomePrice] = useState(verifiedPrice ?? 500000);
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [rateType, setRateType] = useState('fixed');
  const [amortizationYears, setAmortizationYears] = useState(25);
  const [rateShockDelta, setRateShockDelta] = useState(0);
  const [isFirstTimeBuyer, setIsFirstTimeBuyer] = useState(true);

  // User-entered optional local bills — start at $0 so ZERO unverified numbers are ever injected
  const [annualTaxRatePct, setAnnualTaxRatePct] = useState(0);
  const [monthlyCondoFee, setMonthlyCondoFee] = useState(0);
  const [monthlyHeating, setMonthlyHeating] = useState(0);
  const [monthlyInsuranceAndUtilities, setMonthlyInsuranceAndUtilities] = useState(0);
  const [legalFees, setLegalFees] = useState(0);

  useEffect(() => {
    if (verifiedPrice) setHomePrice(verifiedPrice);
  }, [verifiedPrice]);

  useEffect(() => {
    if (externalPrice && Number.isFinite(externalPrice.value)) {
      setHomePrice(externalPrice.value);
    }
  }, [externalPrice]);

  const minDownPct = getMinimumDownPaymentPercent(homePrice);
  const effectiveDownPct = Math.max(minDownPct, downPaymentPct);

  const baseLiveRate =
    rateType === 'fixed' ? rates.fixedFiveYear.value : rates.variableFiveYear.value;
  const simulatedRate = Math.max(0.5, Number((baseLiveRate + rateShockDelta).toFixed(2)));

  useEffect(() => {
    if (typeof onLoanParamsChange === 'function') {
      onLoanParamsChange({
        homePrice,
        downPaymentPercent: effectiveDownPct,
        annualRatePercent: simulatedRate,
        amortizationYears,
      });
    }
  }, [homePrice, effectiveDownPct, simulatedRate, amortizationYears, onLoanParamsChange]);

  const baseResult = calculateAffordability({
    homePrice,
    downPaymentPercent: effectiveDownPct,
    annualRatePercent: baseLiveRate,
    amortizationYears,
    annualPropertyTaxRatePct: annualTaxRatePct,
    monthlyHeating,
    monthlyCondoFee,
  });

  const result = calculateAffordability({
    homePrice,
    downPaymentPercent: effectiveDownPct,
    annualRatePercent: simulatedRate,
    amortizationYears,
    annualPropertyTaxRatePct: annualTaxRatePct,
    monthlyHeating,
    monthlyCondoFee,
  });

  const shockMonthlyDiff = Math.round(result.monthlyMortgage - baseResult.monthlyMortgage);

  const isToronto =
    resolved.geo.id === 'city-of-toronto' || resolved.geo.id.startsWith('toronto-');
  const isMontreal = resolved.geo.id === 'montreal';

  const closing = calculateClosingCosts({
    homePrice,
    downPaymentPercent: effectiveDownPct,
    provinceCode: resolved.geo.provinceCode,
    isToronto,
    isMontreal,
    isFirstTimeBuyer,
    amortizationYears,
    legalAndClosingFees: legalFees,
  });

  const totalUserMonthlyCost =
    result.monthlyMortgage +
    result.monthlyPropertyTax +
    monthlyCondoFee +
    monthlyHeating +
    monthlyInsuranceAndUtilities;

  const cmhcRent = resolved.cmhcRent2Bed;

  return (
    <div className="space-y-6">
      <section
        id="calculator-section"
        aria-labelledby="calculator-heading"
        className="scroll-mt-24 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="calculator-heading"
                className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
              >
                Monthly Cost &amp; Affordability Calculator — {resolved.shortLocationLabel}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Uses live Bank of Canada rates + statutory Canadian OSFI B-20 stress test &amp; CMHC rules. Enter your own local tax/condo quotes below — nothing is guessed.
              </p>
            </div>
          </div>

          <div className="grid w-full grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 text-xs font-semibold sm:inline-flex sm:w-auto dark:border-zinc-800 dark:bg-zinc-950">
            <button
              type="button"
              onClick={() => setRateType('fixed')}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 transition ${
                rateType === 'fixed'
                  ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
              }`}
            >
              5-Yr Fixed ({rates.fixedFiveYear.value.toFixed(2)}%)
            </button>
            <button
              type="button"
              onClick={() => setRateType('variable')}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 transition ${
                rateType === 'variable'
                  ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
              }`}
            >
              5-Yr Variable ({rates.variableFiveYear.value.toFixed(2)}%)
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left column: Sliders & statutory options */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="slider-home-price" className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Home Price
                </label>
                <div className="flex items-center gap-2">
                  {verifiedPrice && homePrice !== verifiedPrice ? (
                    <button
                      type="button"
                      onClick={() => setHomePrice(verifiedPrice)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                  ) : null}
                  <span className="font-display text-lg font-bold text-zinc-950 tabular-nums dark:text-white">
                    {formatCAD(homePrice)}
                  </span>
                </div>
              </div>
              <input
                id="slider-home-price"
                type="range"
                min={100000}
                max={3500000}
                step={5000}
                value={homePrice}
                onChange={(e) => setHomePrice(Number(e.target.value))}
                className="fintech-slider mt-3 bg-zinc-200 dark:bg-zinc-800"
              />
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                {verifiedPrice
                  ? `Pre-filled from ${resolved.primaryPriceMetric.sourceName} (${formatCAD(verifiedPrice)}) — slide to test any budget.`
                  : 'No local MLS® resale benchmark loaded for this CMA — slide to enter the exact price of a home you are viewing.'}
              </p>
            </div>

            <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="slider-down-payment" className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Down Payment (%)
                </label>
                <div className="text-right">
                  <span className="font-display text-lg font-bold text-zinc-950 tabular-nums dark:text-white">
                    {effectiveDownPct}%
                  </span>
                  <span className="ml-1.5 text-xs font-medium text-zinc-500 tabular-nums dark:text-zinc-400">
                    ({formatCAD(result.downPaymentDollars)})
                  </span>
                </div>
              </div>
              <input
                id="slider-down-payment"
                type="range"
                min={minDownPct}
                max={50}
                step={1}
                value={effectiveDownPct}
                onChange={(e) => setDownPaymentPct(Number(e.target.value))}
                className="fintech-slider mt-3 bg-zinc-200 dark:bg-zinc-800"
              />
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                Statutory Canadian minimum: 5% up to $500k, 10% from $500k–$1.5M, and 20% at $1.5M+.
              </p>
              {result.cmhcPremium > 0 ? (
                <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                  Includes {formatCAD(result.cmhcPremium)} statutory CMHC insurance ({(result.cmhcRate * 100).toFixed(2)}%
                  {amortizationYears > 25 ? ', including +0.20% 30-year insured surcharge' : ''}) added to the loan.
                </p>
              ) : null}
            </div>

            {/* 25-Year vs 30-Year Toggle */}
            <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Loan Length (Amortization)</span>
                <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-1 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-900">
                  {[25, 30].map((yrs) => (
                    <button
                      key={yrs}
                      type="button"
                      onClick={() => setAmortizationYears(yrs)}
                      className={`min-h-[36px] rounded-lg px-3 py-1 transition ${
                        amortizationYears === yrs
                          ? 'bg-zinc-900 text-white dark:bg-emerald-500 dark:text-zinc-950'
                          : 'text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {yrs} Years
                    </button>
                  ))}
                </div>
              </div>
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                30 years lowers your monthly payment, but adds +0.20% CMHC insurance under 20% down and more total interest over time (eligible for first-time buyers or new builds under $1.5M).
              </p>
            </div>

            {/* Rate Shock Simulator */}
            <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  <Zap className="h-4 w-4 text-amber-500" />
                  Rate Shock Simulator
                </span>
                <span className="text-xs font-bold tabular-nums text-zinc-700 dark:text-zinc-200">
                  Testing {simulatedRate.toFixed(2)}%
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {RATE_SHOCK_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setRateShockDelta(opt.delta)}
                    className={`min-h-[40px] rounded-xl border px-2 py-1.5 text-xs font-semibold tabular-nums transition ${
                      rateShockDelta === opt.delta
                        ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950'
                        : 'border-zinc-200 bg-white text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right column: Live Results + User-Entered Local Bills + Official CMHC Rent Comparison */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/50 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/25">
                <span className="text-xs font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                  Monthly Mortgage Payment
                </span>
                <p className="font-display mt-2 text-3xl font-bold text-zinc-950 tabular-nums dark:text-white">
                  {formatCAD(result.monthlyMortgage)}
                  <span className="text-sm font-medium text-zinc-500">/mo</span>
                </p>
                <p className="mt-1 text-xs font-medium text-zinc-600 tabular-nums dark:text-zinc-300">
                  At {simulatedRate.toFixed(2)}% • {amortizationYears}-year Canadian semi-annual compounding
                </p>
                {rateShockDelta !== 0 ? (
                  <p className="mt-2 text-[11px] font-bold tabular-nums text-zinc-800 dark:text-zinc-200">
                    {shockMonthlyDiff < 0
                      ? `Saves ${formatCAD(Math.abs(shockMonthlyDiff))}/mo vs today`
                      : `Adds +${formatCAD(shockMonthlyDiff)}/mo vs today`}
                  </p>
                ) : null}
              </div>

              <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-5 dark:border-zinc-800 dark:bg-zinc-950/60">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
                    Income Needed (OSFI B-20 Stress Test)
                  </span>
                  <ShieldCheck className="h-4 w-4 text-zinc-400" />
                </div>
                <p className="font-display mt-2 text-3xl font-bold text-zinc-950 tabular-nums dark:text-white">
                  {formatCAD(result.requiredGrossAnnualIncome)}
                  <span className="text-sm font-medium text-zinc-500">/yr</span>
                </p>
                <p className="mt-1 text-xs text-zinc-600 tabular-nums dark:text-zinc-300">
                  Stress-tested at {result.stressTestRate.toFixed(2)}% (max of 5.25% or rate + 2%) using CMHC 39% GDS ceiling.
                </p>
              </div>
            </div>

            {/* 100% User-Entered Local Bills (ZERO hardcoded numbers!) */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-5 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Add Your Own Local Bills (Optional — $0 until entered)
                </span>
                <span className="font-display text-xl font-bold text-zinc-950 tabular-nums dark:text-white">
                  {formatCAD(totalUserMonthlyCost)}/mo
                </span>
              </div>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Because property tax bills, condo fees, and utility quotes vary by address, we start at $0 rather than guessing — type your actual listing numbers here.
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                <div className="rounded-xl border border-zinc-200/80 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                  <label htmlFor="user-tax-pct" className="block text-[10px] font-semibold uppercase text-zinc-500">
                    Prop. Tax (%/yr)
                  </label>
                  <input
                    id="user-tax-pct"
                    type="number"
                    min={0}
                    max={5}
                    step={0.05}
                    value={annualTaxRatePct}
                    onChange={(e) => setAnnualTaxRatePct(Math.max(0, Number(e.target.value)))}
                    className="mt-1 w-full rounded border border-zinc-200 bg-zinc-50 px-1.5 py-1 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </div>
                <div className="rounded-xl border border-zinc-200/80 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                  <label htmlFor="user-condo-fee" className="block text-[10px] font-semibold uppercase text-zinc-500">
                    Condo Fee ($/mo)
                  </label>
                  <input
                    id="user-condo-fee"
                    type="number"
                    min={0}
                    max={4000}
                    step={25}
                    value={monthlyCondoFee}
                    onChange={(e) => setMonthlyCondoFee(Math.max(0, Number(e.target.value)))}
                    className="mt-1 w-full rounded border border-zinc-200 bg-zinc-50 px-1.5 py-1 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </div>
                <div className="rounded-xl border border-zinc-200/80 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                  <label htmlFor="user-heating" className="block text-[10px] font-semibold uppercase text-zinc-500">
                    Heating ($/mo)
                  </label>
                  <input
                    id="user-heating"
                    type="number"
                    min={0}
                    max={1500}
                    step={25}
                    value={monthlyHeating}
                    onChange={(e) => setMonthlyHeating(Math.max(0, Number(e.target.value)))}
                    className="mt-1 w-full rounded border border-zinc-200 bg-zinc-50 px-1.5 py-1 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </div>
                <div className="rounded-xl border border-zinc-200/80 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                  <label htmlFor="user-ins-util" className="block text-[10px] font-semibold uppercase text-zinc-500">
                    Ins. &amp; Util ($/mo)
                  </label>
                  <input
                    id="user-ins-util"
                    type="number"
                    min={0}
                    max={2500}
                    step={25}
                    value={monthlyInsuranceAndUtilities}
                    onChange={(e) => setMonthlyInsuranceAndUtilities(Math.max(0, Number(e.target.value)))}
                    className="mt-1 w-full rounded border border-zinc-200 bg-zinc-50 px-1.5 py-1 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-950"
                  />
                </div>
              </div>
            </div>

            {/* Verified CMHC Rent vs. Monthly Cost Snapshot */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  Monthly Ownership vs. Official CMHC 2-Bedroom Rent
                </h3>
                <ProvenanceBadge metric={cmhcRent} compact />
              </div>

              {cmhcRent ? (
                <div className="mt-3 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-200">
                      <Home className="h-3.5 w-3.5 text-emerald-600" />
                      Your Monthly Total (Mortgage + entered bills)
                    </span>
                    <span className="font-bold tabular-nums text-zinc-950 dark:text-white">
                      {formatCAD(totalUserMonthlyCost)}/mo
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-200">
                      <Building2 className="h-3.5 w-3.5 text-indigo-500" />
                      CMHC Official 2-Bed Average Rent ({cmhcRent.geography})
                    </span>
                    <span className="font-bold tabular-nums text-zinc-950 dark:text-white">
                      {formatCAD(cmhcRent.value)}/mo
                    </span>
                  </div>
                  <p className="pt-1 text-zinc-500 dark:text-zinc-400">
                    Difference: <strong>{formatCAD(Math.abs(totalUserMonthlyCost - cmhcRent.value))}/mo</strong>{' '}
                    {totalUserMonthlyCost >= cmhcRent.value ? 'higher to own' : 'lower to own'} compared to CMHC&apos;s survey average across all occupied &amp; vacant 2-bedroom apartments.
                  </p>
                </div>
              ) : (
                <p className="mt-2.5 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  {DATA_UNAVAILABLE_TEXT}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Cash Needed on Closing Day (100% Statutory Canadian Rules) */}
      <section
        aria-labelledby="closing-day-heading"
        className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-400">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h2 id="closing-day-heading" className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl">
                Cash Needed on Closing Day — {resolved.shortLocationLabel}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Statutory provincial/municipal Land Transfer Tax, FTHB rebates, CMHC sales tax, plus your lawyer&apos;s quote.
              </p>
            </div>
          </div>

          <label
            htmlFor="fthb-toggle"
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 self-start rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
          >
            <input
              id="fthb-toggle"
              type="checkbox"
              checked={isFirstTimeBuyer}
              onChange={(e) => setIsFirstTimeBuyer(e.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
            <span>First-Time Home Buyer</span>
            {isFirstTimeBuyer && closing.totalRebate > 0 ? (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 tabular-nums dark:bg-emerald-950/70 dark:text-emerald-300">
                -{formatCAD(closing.totalRebate)}
              </span>
            ) : null}
          </label>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/25 dark:text-emerald-200">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>
            <strong>Statutory federal tax-free limits:</strong> Eligible first-time buyers can combine up to $40,000 lifetime FHSA contributions ($8,000/yr) plus up to $60,000 from an RRSP Home Buyers&apos; Plan per person.
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="divide-y divide-zinc-200/80 rounded-2xl border border-zinc-200/80 bg-zinc-50/60 px-4 lg:col-span-8 dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/50">
            <div className="py-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Down Payment ({effectiveDownPct}%)</span>
                <span className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
                  {formatCAD(closing.chosenDownPaymentDollars)}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                Minimum statutory down payment for {formatCAD(homePrice)}: {formatCAD(closing.minDownPaymentDollars)}.
              </p>
            </div>

            <div className="py-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Provincial Land Transfer Tax ({resolved.geo.province})
                </span>
                <span className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
                  {formatCAD(closing.netProvincialLtt)}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500">{closing.taxNote}</p>
            </div>

            {closing.isToronto ? (
              <div className="py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-rose-800 dark:text-rose-300">
                    City of Toronto Municipal Land Transfer Tax (Apr 2026 Brackets)
                  </span>
                  <span className="font-display text-base font-bold text-rose-700 tabular-nums dark:text-rose-300">
                    {formatCAD(closing.netMunicipalLtt)}
                  </span>
                </div>
              </div>
            ) : null}

            <div className="py-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  CMHC Mortgage Insurance ({(closing.cmhcRate * 100).toFixed(2)}%)
                </span>
                <span className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
                  {closing.cmhcPremium > 0 ? `${formatCAD(closing.cmhcPremium)} (in loan)` : '$0'}
                </span>
              </div>
            </div>

            {closing.cmhcPst > 0 ? (
              <div className="py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                    Provincial Sales Tax on CMHC ({Math.round(closing.cmhcPstRate * 100)}% {closing.provCode === 'QC' ? 'QST' : 'PST'}) — Cash Due
                  </span>
                  <span className="font-display text-base font-bold text-amber-800 tabular-nums dark:text-amber-300">
                    {formatCAD(closing.cmhcPst)}
                  </span>
                </div>
              </div>
            ) : null}

            <div className="py-3.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="edit-legal-fees" className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Your Legal &amp; Closing Fees Quote ($)
                </label>
                <input
                  id="edit-legal-fees"
                  type="number"
                  min={0}
                  max={25000}
                  step={250}
                  value={legalFees}
                  onChange={(e) => setLegalFees(Math.max(0, Number(e.target.value)))}
                  className="w-28 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-right font-display text-base font-bold text-zinc-950 tabular-nums dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                Starts at $0 so we never guess lawyer or inspection fees — type your real quotes here.
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-zinc-900 bg-zinc-900 p-6 text-white lg:col-span-4 dark:border-emerald-500/40 dark:bg-zinc-950">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Total Cash Needed Upfront
              </span>
              <p className="font-display mt-2 text-4xl font-bold tracking-tight tabular-nums">
                {formatCAD(closing.totalCashNeeded)}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                {formatCAD(closing.chosenDownPaymentDollars)} down + {formatCAD(closing.totalNetLtt)} land tax
                {closing.cmhcPst > 0 ? ` + ${formatCAD(closing.cmhcPst)} CMHC tax` : ''}
                {closing.legalAndClosingFees > 0 ? ` + ${formatCAD(closing.legalAndClosingFees)} legal fees` : ''}.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
