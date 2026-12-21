import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Rocket, Sparkles } from 'lucide-react';
import { calculatePayoffAcceleration, formatCAD } from '../utils/mortgage';
import { t } from '../utils/i18n';

export default function MortgagePayoffAccelerator({
  resolved,
  rates,
  syncedLoan,
  darkMode,
  lang = 'en',
}) {
  const [acceleratedBiWeekly, setAcceleratedBiWeekly] = useState(true);
  const [extraMonthly, setExtraMonthly] = useState(0);
  const [annualLumpSum, setAnnualLumpSum] = useState(0);
  const [amortizationYears, setAmortizationYears] = useState(syncedLoan?.amortizationYears ?? 25);

  useEffect(() => {
    if (syncedLoan?.amortizationYears) {
      setAmortizationYears(syncedLoan.amortizationYears);
    }
  }, [syncedLoan?.amortizationYears]);

  const basePrice = syncedLoan?.homePrice ?? resolved.primaryPriceMetric?.value ?? 500000;
  const downPaymentPercent = syncedLoan?.downPaymentPercent ?? 20;
  const activeRate = syncedLoan?.annualRatePercent ?? rates.fixedFiveYear.value;

  const sim = calculatePayoffAcceleration({
    homePrice: basePrice,
    downPaymentPercent,
    annualRatePercent: activeRate,
    amortizationYears,
    acceleratedBiWeekly,
    extraMonthly,
    annualLumpSum,
  });

  const gridStroke = darkMode ? '#27272a' : '#e4e4e7';
  const axisTick = darkMode ? '#a1a1aa' : '#71717a';

  return (
    <section
      id="payoff-accelerator-section"
      aria-labelledby="payoff-accelerator-heading"
      className="scroll-mt-24 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
            <Rocket className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="payoff-accelerator-heading"
                className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
              >
                {t(lang, 'payoffTitle')} — {resolved.shortLocationLabel}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white dark:bg-emerald-500 dark:text-zinc-950">
                <Sparkles className="h-3 w-3" />
                Pro Tool
              </span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {t(lang, 'payoffSub')}
            </p>
          </div>
        </div>

        <div className="inline-flex self-start rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 text-xs font-semibold dark:border-zinc-800 dark:bg-zinc-950">
          {[25, 30].map((yrs) => (
            <button
              key={yrs}
              type="button"
              onClick={() => setAmortizationYears(yrs)}
              className={`min-h-[36px] rounded-lg px-3 py-1 transition ${
                amortizationYears === yrs
                  ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
              }`}
            >
              {yrs} yrs
            </button>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex flex-col justify-between rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <label
            htmlFor="accel-biweekly-toggle"
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm font-semibold text-zinc-900 select-none dark:text-zinc-100"
          >
            <input
              id="accel-biweekly-toggle"
              type="checkbox"
              checked={acceleratedBiWeekly}
              onChange={(e) => setAcceleratedBiWeekly(e.target.checked)}
              className="h-4.5 w-4.5 accent-emerald-600"
            />
            <span>Accelerated Bi-Weekly</span>
          </label>
          <p className="mt-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
            Pays half your mortgage every 2 weeks (26 times a year) — sneaking in 1 full extra payment every year effortlessly!
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="slider-extra-monthly" className="font-semibold text-zinc-800 dark:text-zinc-200">
              Extra Monthly Top-Up
            </label>
            <span className="font-display text-base font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
              +{formatCAD(extraMonthly)}/mo
            </span>
          </div>
          <input
            id="slider-extra-monthly"
            type="range"
            min={0}
            max={1500}
            step={50}
            value={extraMonthly}
            onChange={(e) => setExtraMonthly(Number(e.target.value))}
            className="fintech-slider mt-3 bg-zinc-200 dark:bg-zinc-800"
          />
          <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
            Every extra dollar goes 100% toward shrinking your loan balance — zero goes to bank interest.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="slider-lump-sum" className="font-semibold text-zinc-800 dark:text-zinc-200">
              Yearly Lump Sum (Bonus / Tax Refund)
            </label>
            <span className="font-display text-base font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
              +{formatCAD(annualLumpSum)}/yr
            </span>
          </div>
          <input
            id="slider-lump-sum"
            type="range"
            min={0}
            max={25000}
            step={500}
            value={annualLumpSum}
            onChange={(e) => setAnnualLumpSum(Number(e.target.value))}
            className="fintech-slider mt-3 bg-zinc-200 dark:bg-zinc-800"
          />
          <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
            Most Canadian mortgages let you drop a penalty-free lump sum (10%–20% per year) straight onto your balance.
          </p>
        </div>
      </div>

      {/* 3 Jaw-Dropping Pro Savings Cards */}
      <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/25">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
            Time Shaved Off Mortgage
          </span>
          <p className="font-display mt-1 text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
            {sim.monthsSaved === 0
              ? '0 months'
              : `${sim.yearsSaved > 0 ? `${sim.yearsSaved} yr${sim.yearsSaved > 1 ? 's' : ''} ` : ''}${sim.remMonthsSaved} mo sooner`}
          </p>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
            How much earlier you burn the mortgage and own your home 100% free and clear.
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/90 bg-emerald-50/60 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/25">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
            Bank Interest Saved Forever
          </span>
          <p className="font-display mt-1 text-2xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
            {formatCAD(sim.interestSaved)}
          </p>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
            Real money that stays in your family&apos;s pocket instead of going to the bank as interest.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Balance Left at 5-Yr Renewal
          </span>
          <p className="font-display mt-1 text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
            {formatCAD(sim.fiveYearBalanceAccel)}
          </p>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Down from {formatCAD(sim.fiveYearBalanceStandard)} on the normal plan (starts at {formatCAD(sim.loanAmount)} loan).
          </p>
        </div>
      </div>

      {/* Mortgage Balance Paydown Chart */}
      <div className="mt-5 h-64 w-full min-w-0 sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={sim.chartSeries} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
            <XAxis
              dataKey="year"
              tick={{ fill: axisTick, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tickFormatter={(v) => formatCAD(v, true)}
              tick={{ fill: axisTick, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={64}
            />
            <Tooltip
              formatter={(value, name) => [
                formatCAD(value),
                name === 'standardBalance' ? 'Normal Monthly Balance' : 'Accelerated Balance',
              ]}
              contentStyle={{
                borderRadius: '12px',
                border: `1px solid ${gridStroke}`,
                backgroundColor: darkMode ? '#09090b' : '#ffffff',
                fontSize: '12px',
              }}
            />
            <Area
              type="monotone"
              dataKey="standardBalance"
              stroke="#71717a"
              strokeWidth={2}
              strokeDasharray="5 4"
              fill="#71717a"
              fillOpacity={0.08}
            />
            <Area
              type="monotone"
              dataKey="accelBalance"
              stroke="#10b981"
              strokeWidth={2.5}
              fill="#10b981"
              fillOpacity={0.18}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
        The dashed grey line is a regular monthly mortgage; the green line shows your loan hitting $0 years faster.
      </p>
    </section>
  );
}
