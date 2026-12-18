import { useEffect, useState } from 'react';
import {
  Calculator,
  RotateCcw,
  ShieldCheck,
  Home,
  Building2,
  Zap,
  Wallet,
  Sparkles,
  Receipt,
  PiggyBank,
  KeyRound,
} from 'lucide-react';
import {
  calculateAffordability,
  calculateClosingCosts,
  calculateSavingsTimeline,
  calculateTrueMonthlyCost,
  formatCAD,
  getDefaultMonthlyBills,
  getMinimumDownPaymentPercent,
} from '../utils/mortgage';
import { t } from '../utils/i18n';

const RATE_SHOCK_OPTIONS = [
  { label: '-0.50%', delta: -0.5 },
  { label: 'Current Rate', delta: 0 },
  { label: '+0.25%', delta: 0.25 },
  { label: '+0.50%', delta: 0.5 },
];

export default function AffordabilityCalculator({
  city,
  resolved,
  propertyTypeId,
  rates,
  externalPrice,
  lang = 'en',
}) {
  const averagePrice = resolved.averagePrice;
  const defaultBasementRent = Math.min(2800, Math.max(900, Math.round((city.rent * 0.72) / 50) * 50));
  const [homePrice, setHomePrice] = useState(averagePrice);
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [rateType, setRateType] = useState('fixed');
  const [amortizationYears, setAmortizationYears] = useState(25);
  const [rateShockDelta, setRateShockDelta] = useState(0);
  const [isFirstTimeBuyer, setIsFirstTimeBuyer] = useState(true);
  const [currentSavings, setCurrentSavings] = useState(35000);
  const [monthlySavings, setMonthlySavings] = useState(1800);
  const [useFhsaBoost, setUseFhsaBoost] = useState(true);
  const [includeBasementSuite, setIncludeBasementSuite] = useState(false);
  const [basementRent, setBasementRent] = useState(defaultBasementRent);

  const defaultBills = getDefaultMonthlyBills(propertyTypeId);
  const [customCondoFee, setCustomCondoFee] = useState(defaultBills.condoFee);
  const [customInsurance, setCustomInsurance] = useState(defaultBills.insurance);
  const [customUtilities, setCustomUtilities] = useState(defaultBills.utilitiesAndUpkeep);
  const [customLegalFees, setCustomLegalFees] = useState(3000);

  useEffect(() => {
    setHomePrice(averagePrice);
  }, [averagePrice]);

  useEffect(() => {
    setBasementRent(defaultBasementRent);
  }, [defaultBasementRent]);

  useEffect(() => {
    const nextBills = getDefaultMonthlyBills(propertyTypeId);
    setCustomCondoFee(nextBills.condoFee);
    setCustomInsurance(nextBills.insurance);
    setCustomUtilities(nextBills.utilitiesAndUpkeep);
  }, [propertyTypeId]);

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

  const baseResult = calculateAffordability({
    homePrice,
    downPaymentPercent: effectiveDownPct,
    annualRatePercent: baseLiveRate,
    amortizationYears,
    city,
  });

  const result = calculateAffordability({
    homePrice,
    downPaymentPercent: effectiveDownPct,
    annualRatePercent: simulatedRate,
    amortizationYears,
    city,
  });

  const shockMonthlyDiff = Math.round(result.monthlyMortgage - baseResult.monthlyMortgage);

  const closing = calculateClosingCosts({
    homePrice,
    downPaymentPercent: effectiveDownPct,
    city,
    isFirstTimeBuyer,
    amortizationYears,
    customLegalFees,
  });

  const trueCost = calculateTrueMonthlyCost({
    homePrice,
    monthlyMortgage: result.monthlyMortgage,
    city,
    propertyTypeId,
    customCondoFee,
    customInsurance,
    customUtilities,
  });

  const savingsPlan = calculateSavingsTimeline({
    targetCash: closing.totalCashNeeded,
    currentSavings,
    monthlySavings,
    useFhsa: useFhsaBoost,
  });

  const rent = city.rent;
  const netOwnershipMonthlyCost = includeBasementSuite
    ? Math.max(0, trueCost.totalMonthlyCost - basementRent)
    : trueCost.totalMonthlyCost;
  const monthlyDiff = netOwnershipMonthlyCost - rent;
  const maxBar = Math.max(netOwnershipMonthlyCost, rent, 1);
  const mortgageBarWidth = Math.round((netOwnershipMonthlyCost / maxBar) * 100);
  const rentBarWidth = Math.round((rent / maxBar) * 100);

  return (
    <div className="space-y-6">
      {/* Section 8: Interactive Monthly Cost & Affordability Calculator */}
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
                {t(lang, 'calcTitle')}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                {t(lang, 'calcSub')}
              </p>
            </div>
          </div>

          {/* Fixed vs Variable live rate toggle */}
          <div className="grid w-full grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 text-xs font-semibold sm:inline-flex sm:w-auto sm:self-start dark:border-zinc-800 dark:bg-zinc-950">
            <button
              type="button"
              onClick={() => setRateType('fixed')}
              className={`min-h-[40px] rounded-lg px-2.5 py-1.5 text-center transition sm:px-3 ${
                rateType === 'fixed'
                  ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              5-Yr Fixed ({rates.fixedFiveYear.value.toFixed(2)}%)
            </button>
            <button
              type="button"
              onClick={() => setRateType('variable')}
              className={`min-h-[40px] rounded-lg px-2.5 py-1.5 text-center transition sm:px-3 ${
                rateType === 'variable'
                  ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              5-Yr Variable ({rates.variableFiveYear.value.toFixed(2)}%)
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left column: Sliders + 25/30yr Toggle + Rate Shock Simulator */}
          <div className="space-y-5 lg:col-span-5">
            {/* Slider 1: Home Price */}
            <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="slider-home-price"
                  className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"
                >
                  {t(lang, 'homePriceLabel')}
                </label>
                <div className="flex items-center gap-2">
                  {homePrice !== averagePrice ? (
                    <button
                      type="button"
                      onClick={() => setHomePrice(averagePrice)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                    >
                      <RotateCcw className="h-3 w-3" />
                      {t(lang, 'resetAvg')}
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
                step={500}
                value={homePrice}
                onChange={(e) => setHomePrice(Number(e.target.value))}
                className="fintech-slider mt-3 bg-zinc-200 dark:bg-zinc-800"
              />

              <div className="mt-1.5 flex justify-between text-[11px] text-zinc-400 tabular-nums">
                <span>$100k</span>
                <span>Area avg: {formatCAD(averagePrice, true)}</span>
                <span>$3.5M</span>
              </div>

              <p className="mt-2.5 text-xs text-zinc-500 dark:text-zinc-400">
                How much the home sells for — we pre-filled it with {resolved.shortLocationLabel}&apos;s typical price.
              </p>
            </div>

            {/* Slider 2: Down Payment (%) */}
            <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="slider-down-payment"
                  className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"
                >
                  {t(lang, 'downPaymentLabel')}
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

              <div className="mt-1.5 flex justify-between text-[11px] text-zinc-400 tabular-nums">
                <span>Min {minDownPct}%</span>
                <span>20% (no CMHC)</span>
                <span>50%</span>
              </div>

              <p className="mt-2.5 text-xs text-zinc-500 dark:text-zinc-400">
                The cash you pay upfront — putting down 20% or more skips extra mortgage insurance fees.
              </p>

              {result.cmhcPremium > 0 ? (
                <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                  Includes {formatCAD(result.cmhcPremium)} in required Canadian mortgage insurance (CMHC at {(result.cmhcRate * 100).toFixed(2)}%{amortizationYears > 25 ? ', including the official +0.20% 30-year insured surcharge' : ''}) because your down payment is under 20%.
                </p>
              ) : null}
            </div>

            {/* 25-Year vs. 30-Year Amortization Toggle */}
            <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {t(lang, 'loanLengthLabel')}
                </span>
                <div
                  role="group"
                  aria-label="Choose amortization length"
                  className="inline-flex rounded-xl border border-zinc-200 bg-white p-1 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-900"
                >
                  {[25, 30].map((yrs) => {
                    const active = amortizationYears === yrs;
                    return (
                      <button
                        key={yrs}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setAmortizationYears(yrs)}
                        className={`min-h-[36px] rounded-lg px-3 py-1 transition ${
                          active
                            ? 'bg-zinc-900 text-white dark:bg-emerald-500 dark:text-zinc-950'
                            : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                        }`}
                      >
                        {t(lang, 'yearsLabel', yrs)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {t(lang, 'loanLengthNote')}
              </p>
            </div>

            {/* Rate Shock Simulator Buttons */}
            <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  <Zap className="h-4 w-4 text-amber-500" />
                  {t(lang, 'rateShockLabel')}
                </span>
                <span className="text-xs font-bold text-zinc-700 tabular-nums dark:text-zinc-200">
                  {t(lang, 'rateShockTesting', simulatedRate.toFixed(2))}
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {RATE_SHOCK_OPTIONS.map((opt) => {
                  const active = rateShockDelta === opt.delta;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRateShockDelta(opt.delta)}
                      className={`min-h-[40px] rounded-xl border px-2 py-1.5 text-xs font-semibold tabular-nums transition ${
                        active
                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-600'
                      }`}
                    >
                      {opt.delta === 0 ? t(lang, 'rateShockCurrent') : opt.label}
                    </button>
                  );
                })}
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {t(lang, 'rateShockNote')}
              </p>
            </div>
          </div>

          {/* Right column: 3 Live Results */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Result 1: Estimated Monthly Mortgage Payment */}
              <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/50 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/25">
                <span className="text-xs font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                  {t(lang, 'estMonthlyPayment')}
                </span>
                <p className="font-display mt-2 text-3xl font-bold text-zinc-950 tabular-nums dark:text-white">
                  {formatCAD(result.monthlyMortgage)}
                  <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">/mo</span>
                </p>
                <p className="mt-1 text-xs font-medium text-zinc-600 tabular-nums dark:text-zinc-300">
                  At {simulatedRate.toFixed(2)}% rate • {amortizationYears}-year payoff
                </p>

                {rateShockDelta !== 0 ? (
                  <p
                    className={`mt-2 inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                      shockMonthlyDiff < 0
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                        : 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200'
                    }`}
                  >
                    {shockMonthlyDiff < 0
                      ? `Saves ${formatCAD(Math.abs(shockMonthlyDiff))}/mo vs today`
                      : `Adds +${formatCAD(shockMonthlyDiff)}/mo vs today`}
                  </p>
                ) : null}

                <p className="mt-3 border-t border-emerald-200/70 pt-2.5 text-xs leading-relaxed text-zinc-600 dark:border-emerald-900/50 dark:text-zinc-400">
                  {t(lang, 'estMonthlyNote')}
                </p>
              </div>

              {/* Result 2: Rough Household Income Needed (with Stress Test) */}
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-5 dark:border-zinc-800 dark:bg-zinc-950/60">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
                    {t(lang, 'incomeNeeded')}
                  </span>
                  <ShieldCheck className="h-4 w-4 text-zinc-400" />
                </div>
                <p className="font-display mt-2 text-3xl font-bold text-zinc-950 tabular-nums dark:text-white">
                  ~{formatCAD(result.requiredGrossAnnualIncome)}
                  <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">/yr</span>
                </p>
                <p className="mt-1 text-xs font-medium text-zinc-600 tabular-nums dark:text-zinc-300">
                  Stress-tested at {result.stressTestRate.toFixed(2)}% (rate + 2%)
                </p>
                <p className="mt-3 border-t border-zinc-200/80 pt-2.5 text-xs leading-relaxed text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                  {t(lang, 'incomeNeededNote')}
                </p>
              </div>
            </div>

            {/* True Monthly Ownership Cost Breakdown ("The Hidden Bills") + Basement Suite Offset */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-5 dark:border-zinc-800 dark:bg-zinc-950/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  <Receipt className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  {t(lang, 'trueCostTitle')}
                </span>
                <span className="font-display text-xl font-bold text-zinc-950 tabular-nums dark:text-white">
                  {formatCAD(trueCost.totalMonthlyCost)}/mo
                </span>
              </div>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                {t(lang, 'trueCostSub', city.shortName, trueCost.taxRatePct.toFixed(2))}
                {!trueCost.isExactTaxRate ? ' (provincial average tax rate)' : ' (verified 2026 municipal rate)'}.
                {city.provinceCode === 'ON'
                  ? ' Note: Ontario taxes are billed on 2016 MPAC assessed value (often below market price), so this is a safe upper estimate.'
                  : ''}
              </p>

              <div className="mt-3.5 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                <div className="rounded-xl border border-zinc-200/70 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                  <span className="block text-[10px] font-semibold uppercase text-zinc-500 dark:text-zinc-400">
                    {t(lang, 'propertyTax')}
                  </span>
                  <span className="mt-1 block font-bold text-zinc-900 tabular-nums dark:text-white">
                    {formatCAD(trueCost.monthlyPropertyTax)}/mo
                  </span>
                </div>
                <div className="rounded-xl border border-zinc-200/70 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                  <label htmlFor="edit-condo-fee" className="block text-[10px] font-semibold uppercase text-zinc-500 dark:text-zinc-400">
                    {t(lang, 'condoFee')} (edit)
                  </label>
                  <input
                    id="edit-condo-fee"
                    type="number"
                    min={0}
                    max={4000}
                    step={25}
                    value={customCondoFee}
                    onChange={(e) => setCustomCondoFee(Math.max(0, Number(e.target.value)))}
                    className="mt-0.5 w-full rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-xs font-bold text-zinc-900 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>
                <div className="rounded-xl border border-zinc-200/70 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                  <label htmlFor="edit-insurance" className="block text-[10px] font-semibold uppercase text-zinc-500 dark:text-zinc-400">
                    {t(lang, 'insurance')} (edit)
                  </label>
                  <input
                    id="edit-insurance"
                    type="number"
                    min={0}
                    max={1500}
                    step={10}
                    value={customInsurance}
                    onChange={(e) => setCustomInsurance(Math.max(0, Number(e.target.value)))}
                    className="mt-0.5 w-full rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-xs font-bold text-zinc-900 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>
                <div className="rounded-xl border border-zinc-200/70 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                  <label htmlFor="edit-utilities" className="block text-[10px] font-semibold uppercase text-zinc-500 dark:text-zinc-400">
                    {t(lang, 'utilitiesRepairs')} (edit)
                  </label>
                  <input
                    id="edit-utilities"
                    type="number"
                    min={0}
                    max={2500}
                    step={20}
                    value={customUtilities}
                    onChange={(e) => setCustomUtilities(Math.max(0, Number(e.target.value)))}
                    className="mt-0.5 w-full rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-xs font-bold text-zinc-900 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  />
                </div>
              </div>
              <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                Condo fee, insurance, and utilities start with typical Canadian defaults — type your real quotes above to update every total instantly.
              </p>

              {/* Basement Suite / Rental Income Offset */}
              <div className="mt-4 border-t border-zinc-200/80 pt-3.5 dark:border-zinc-800">
                <label
                  htmlFor="basement-suite-toggle"
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-2.5 text-xs font-semibold text-zinc-800 select-none dark:text-zinc-200"
                >
                  <input
                    id="basement-suite-toggle"
                    type="checkbox"
                    checked={includeBasementSuite}
                    onChange={(e) => setIncludeBasementSuite(e.target.checked)}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  <KeyRound className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{t(lang, 'basementToggle')}</span>
                </label>

                {includeBasementSuite ? (
                  <div className="mt-3 rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <label
                        htmlFor="slider-basement-rent"
                        className="font-semibold text-zinc-800 dark:text-zinc-200"
                      >
                        {t(lang, 'basementRentLabel')}
                      </label>
                      <span className="font-display text-base font-bold text-emerald-700 tabular-nums dark:text-emerald-300">
                        -{formatCAD(basementRent)}/mo
                      </span>
                    </div>

                    <input
                      id="slider-basement-rent"
                      type="range"
                      min={600}
                      max={3500}
                      step={50}
                      value={basementRent}
                      onChange={(e) => setBasementRent(Number(e.target.value))}
                      className="fintech-slider mt-2 bg-emerald-200/70 dark:bg-emerald-900"
                    />

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/90 px-3 py-2 text-xs dark:bg-zinc-900/80">
                      <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                        {t(lang, 'basementNetLabel')}
                      </span>
                      <div className="text-right">
                        <span className="font-display text-lg font-bold text-zinc-950 tabular-nums dark:text-white">
                          {formatCAD(netOwnershipMonthlyCost)}/mo
                        </span>
                        <span className="ml-2 text-[11px] font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                          ({t(lang, 'basementYearlyOff', formatCAD(basementRent * 12))})
                        </span>
                      </div>
                    </div>

                    <p className="mt-2 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {t(lang, 'basementNote')}
                    </p>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Result 3: Rent vs. Buy Snapshot (Apples-to-Apples True Ownership vs Rent) */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {t(lang, 'rentVsOwnTitle', city.shortName)}
                </h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                    monthlyDiff > 0
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  }`}
                >
                  {monthlyDiff > 0
                    ? `Owning is +${formatCAD(monthlyDiff)}/mo more`
                    : `Owning is ${formatCAD(Math.abs(monthlyDiff))}/mo less`}
                </span>
              </div>

              <div className="mt-4 space-y-3">
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-200">
                      <Home className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      {t(lang, 'trueTotalOwn', amortizationYears, includeBasementSuite)}
                    </span>
                    <span className="font-bold text-zinc-900 tabular-nums dark:text-white">
                      {formatCAD(netOwnershipMonthlyCost)}/mo
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${mortgageBarWidth}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 dark:text-zinc-200">
                      <Building2 className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
                      {t(lang, 'avg2BedRent')}
                    </span>
                    <span className="font-bold text-zinc-900 tabular-nums dark:text-white">
                      {formatCAD(rent)}/mo
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                      style={{ width: `${rentBarWidth}%` }}
                    />
                  </div>
                </div>
              </div>

              <p className="mt-3.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {monthlyDiff > 0
                  ? `In ${city.shortName}, renting a typical 2-bedroom saves about ${formatCAD(monthlyDiff)} every month compared to ${includeBasementSuite ? 'your net cost after basement rent' : 'the full cost of owning (mortgage + taxes + bills)'}.`
                  : `In ${city.shortName}, ${includeBasementSuite ? 'your net monthly cost after basement rent' : 'the full monthly cost to own'} is roughly ${formatCAD(Math.abs(monthlyDiff))} cheaper than average 2-bedroom rent!`}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* "Cash Needed on Closing Day" Card (directly below the Monthly Mortgage Calculator) */}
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
              <h2
                id="closing-day-heading"
                className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
              >
                {t(lang, 'closingTitle')} — {city.shortName}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                {t(lang, 'closingSub', formatCAD(homePrice))}
              </p>
            </div>
          </div>

          {/* First-Time Home Buyer Toggle */}
          <label
            htmlFor="fthb-toggle"
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-3 self-start rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-semibold text-zinc-800 select-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
          >
            <input
              id="fthb-toggle"
              type="checkbox"
              checked={isFirstTimeBuyer}
              onChange={(e) => setIsFirstTimeBuyer(e.target.checked)}
              className="h-4.5 w-4.5 accent-emerald-600"
            />
            <span>{t(lang, 'fthbLabel')}</span>
            {isFirstTimeBuyer && closing.totalRebate > 0 ? (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 tabular-nums dark:bg-emerald-950/70 dark:text-emerald-300">
                -{formatCAD(closing.totalRebate)} rebate
              </span>
            ) : null}
          </label>
        </div>

        {/* FHSA + RRSP Home Buyers' Plan 1-sentence tax-free stacking tip */}
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-3.5 py-2.5 text-xs leading-relaxed text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/25 dark:text-emerald-200">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>
            <strong className="font-semibold">Tax-free down payment boost:</strong> First-time buyers can stack up to $40,000 tax-free from an FHSA plus up to $60,000 from an RRSP Home Buyers&apos; Plan (per person) to build their down payment faster.
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Itemized breakdown */}
          <div className="divide-y divide-zinc-200/80 rounded-2xl border border-zinc-200/80 bg-zinc-50/60 px-4 lg:col-span-8 dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/50">
            {/* Row 1: Minimum Required Down Payment */}
            <div className="py-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Minimum Required Down Payment
                </span>
                <span className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
                  {formatCAD(closing.minDownPaymentDollars)}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Canadian rule: 5% up to $500k, 10% between $500k and $1.5M, and 20% at $1.5M+ (your slider is set to {effectiveDownPct}% = {formatCAD(closing.chosenDownPaymentDollars)}).
              </p>
            </div>

            {/* Row 2: Provincial Land Transfer Tax */}
            <div className="py-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Provincial Land Transfer Tax ({city.province})
                </span>
                <div className="text-right">
                  <span className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
                    {formatCAD(closing.netProvincialLtt)}
                  </span>
                  {closing.provincialRebate > 0 ? (
                    <span className="ml-1.5 text-[11px] font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                      (saved {formatCAD(closing.provincialRebate)})
                    </span>
                  ) : null}
                </div>
              </div>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{closing.taxNote}</p>
            </div>

            {/* Row 2b: Toronto Municipal LTT (only when Toronto is selected) */}
            {closing.isToronto ? (
              <div className="py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-rose-800 dark:text-rose-300">
                    Toronto Municipal Land Transfer Tax
                  </span>
                  <div className="text-right">
                    <span className="font-display text-base font-bold text-rose-700 tabular-nums dark:text-rose-300">
                      {formatCAD(closing.netMunicipalLtt)}
                    </span>
                    {closing.municipalRebate > 0 ? (
                      <span className="ml-1.5 text-[11px] font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                        (saved {formatCAD(closing.municipalRebate)})
                      </span>
                    ) : null}
                  </div>
                </div>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Extra city-only tax charged exclusively inside the City of Toronto (first-time buyers get up to $4,475 off).
                </p>
              </div>
            ) : null}

            {/* Row 3: CMHC Mortgage Default Insurance */}
            <div className="py-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  CMHC Mortgage Insurance ({(closing.cmhcRate * 100).toFixed(2)}%)
                </span>
                <span className="font-display text-base font-bold text-zinc-950 tabular-nums dark:text-white">
                  {closing.cmhcPremium > 0 ? `${formatCAD(closing.cmhcPremium)} (in loan)` : '$0'}
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {closing.cmhcPremium > 0
                  ? `Required under 20% down${amortizationYears > 25 ? ' (includes official +0.20% 30-year surcharge)' : ''} — rolled into your mortgage loan.`
                  : 'Skipped! Putting 20% or more down means you pay zero CMHC mortgage insurance.'}
              </p>
            </div>

            {/* Row 3b: Provincial Sales Tax on CMHC Insurance (PAID IN CASH in ON / QC / MB / SK) */}
            {closing.cmhcPst > 0 ? (
              <div className="py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                    Provincial Sales Tax on CMHC ({Math.round(closing.cmhcPstRate * 100)}% {closing.provCode === 'QC' ? 'QST' : 'PST'})
                  </span>
                  <span className="font-display text-base font-bold text-amber-800 tabular-nums dark:text-amber-300">
                    {formatCAD(closing.cmhcPst)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Unlike the CMHC premium itself, {city.province} requires the sales tax on mortgage insurance to be paid in cash on closing day.
                </p>
              </div>
            ) : null}

            {/* Row 4: Editable Legal & Closing Fees */}
            <div className="py-3.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="edit-legal-fees" className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Estimated Legal &amp; Closing Fees (editable)
                </label>
                <input
                  id="edit-legal-fees"
                  type="number"
                  min={0}
                  max={25000}
                  step={250}
                  value={customLegalFees}
                  onChange={(e) => setCustomLegalFees(Math.max(0, Number(e.target.value)))}
                  className="w-28 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-right font-display text-base font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />
              </div>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Typical default ($3,000) covering real estate lawyer, title insurance, and home inspection — type your lawyer&apos;s exact quote.
              </p>
            </div>
          </div>

          {/* Right Total Cash Box */}
          <div className="flex flex-col justify-between rounded-2xl border border-zinc-900 bg-zinc-900 p-6 text-white lg:col-span-4 dark:border-emerald-500/40 dark:bg-zinc-950">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                {t(lang, 'totalCashUpfront')}
              </span>
              <p className="font-display mt-2 text-4xl font-bold tracking-tight tabular-nums">
                {formatCAD(closing.totalCashNeeded)}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                Your {effectiveDownPct}% down payment ({formatCAD(closing.chosenDownPaymentDollars)}) +{' '}
                {formatCAD(closing.totalNetLtt)} land tax
                {closing.cmhcPst > 0 ? ` + ${formatCAD(closing.cmhcPst)} CMHC tax` : ''} +{' '}
                {formatCAD(closing.legalAndClosingFees)} legal fees.
              </p>
            </div>

            <div className="mt-5 border-t border-zinc-800 pt-4 text-xs leading-relaxed text-zinc-400">
              Plan to keep a small extra safety cushion for moving trucks, utility hookups, and property tax adjustments.
            </div>
          </div>
        </div>

        {/* FHSA + RRSP Down Payment Savings Timeline Planner */}
        <div className="mt-6 rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-5 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <PiggyBank className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div>
                <h3 className="font-display text-sm font-bold text-zinc-950 sm:text-base dark:text-white">
                  {t(lang, 'fhsaTitle')}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  See how long it will take you to save the {formatCAD(closing.totalCashNeeded)} closing cash above.
                </p>
              </div>
            </div>

            <label
              htmlFor="fhsa-boost-toggle"
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 self-start rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 select-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <input
                id="fhsa-boost-toggle"
                type="checkbox"
                checked={useFhsaBoost}
                onChange={(e) => setUseFhsaBoost(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
              <span>{t(lang, 'fhsaToggle')}</span>
            </label>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label
                htmlFor="savings-current"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
              >
                {t(lang, 'alreadySaved')}
              </label>
              <input
                id="savings-current"
                type="number"
                min={0}
                max={2000000}
                step={2500}
                value={currentSavings}
                onChange={(e) => setCurrentSavings(Number(e.target.value))}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
              <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                Cash sitting in your TFSA, FHSA, RRSP, or savings today.
              </p>
            </div>

            <div>
              <label
                htmlFor="savings-monthly"
                className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
              >
                {t(lang, 'monthlySavingsLabel')}
              </label>
              <input
                id="savings-monthly"
                type="number"
                min={100}
                max={50000}
                step={100}
                value={monthlySavings}
                onChange={(e) => setMonthlySavings(Number(e.target.value))}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              />
              <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                How much extra money you can tuck away every single month.
              </p>
            </div>

            <div className="flex flex-col justify-center rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                {t(lang, 'timeToGoal')}
              </span>
              <p className="font-display mt-0.5 text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
                {savingsPlan.months === 0
                  ? t(lang, 'readyNow')
                  : `${savingsPlan.years > 0 ? `${savingsPlan.years} yr${savingsPlan.years > 1 ? 's' : ''} ` : ''}${savingsPlan.remMonths} mo`}
              </p>
              <p className="mt-1 text-[11px] text-zinc-600 dark:text-zinc-300">
                {savingsPlan.months === 0
                  ? 'You already have enough saved to cover closing day!'
                  : useFhsaBoost && savingsPlan.fhsaTaxBonusTotal > 0
                  ? `Includes ~${formatCAD(savingsPlan.fhsaTaxBonusTotal)} in FHSA tax refunds reinvested (saves ~${savingsPlan.monthsSavedWithFhsa} months).`
                  : 'Assumes a modest 4% savings interest rate while you save.'}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
