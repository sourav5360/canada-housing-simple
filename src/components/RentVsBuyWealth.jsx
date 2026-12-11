import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Scale } from 'lucide-react';
import { calculateFiveYearWealth, formatCAD } from '../utils/mortgage';
import { t } from '../utils/i18n';

function WealthTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const buy = payload.find((p) => p.dataKey === 'buyNetWorth')?.value ?? 0;
  const rent = payload.find((p) => p.dataKey === 'rentNetWorth')?.value ?? 0;
  return (
    <div className="rounded-xl border border-zinc-200 bg-white/95 p-3 text-xs shadow-lg dark:border-zinc-700 dark:bg-zinc-900/95">
      <p className="font-bold text-zinc-900 dark:text-zinc-100">{label}</p>
      <p className="mt-1 font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
        Buy Net Wealth: {formatCAD(buy)}
      </p>
      <p className="mt-0.5 font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
        Rent &amp; Invest Wealth: {formatCAD(rent)}
      </p>
    </div>
  );
}

export default function RentVsBuyWealth({
  city,
  resolved,
  propertyTypeId,
  rates,
  darkMode,
  lang,
}) {
  const [homeGrowthPct, setHomeGrowthPct] = useState(3.0);
  const [investReturnPct, setInvestReturnPct] = useState(6.0);

  const wealth = useMemo(
    () =>
      calculateFiveYearWealth({
        homePrice: resolved.averagePrice,
        downPaymentPercent: 20,
        annualRatePercent: rates.fixedFiveYear.value,
        amortizationYears: 25,
        city,
        propertyTypeId,
        homeGrowthPct,
        investReturnPct,
        isFirstTimeBuyer: true,
      }),
    [resolved.averagePrice, rates.fixedFiveYear.value, city, propertyTypeId, homeGrowthPct, investReturnPct]
  );

  const gridColor = darkMode ? '#27272a' : '#f4f4f5';
  const axisColor = darkMode ? '#a1a1aa' : '#71717a';

  return (
    <section
      id="wealth-section"
      aria-labelledby="wealth-heading"
      className="scroll-mt-24 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-400">
          <Scale className="h-5 w-5" />
        </div>
        <div>
          <h2
            id="wealth-heading"
            className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
          >
            {t(lang, 'wealthTitle')} — {resolved.shortLocationLabel}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Compares buying this {formatCAD(resolved.averagePrice)} home (20% down, after closing &amp; selling fees) vs. renting at {formatCAD(city.rent)}/mo and investing the leftover cash.
          </p>
        </div>
      </div>

      {/* Verdict Banner */}
      <div
        className={`mt-5 rounded-2xl border p-4 sm:p-5 ${
          wealth.winner === 'buy'
            ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30'
            : 'border-indigo-200 bg-indigo-50/70 dark:border-indigo-900/60 dark:bg-indigo-950/30'
        }`}
      >
        <p className="font-display text-base font-bold text-zinc-950 sm:text-lg dark:text-white">
          {wealth.winner === 'buy'
            ? `Buying leaves you about ${formatCAD(wealth.advantageDollars)} richer after 5 years.`
            : `Renting & investing leaves you about ${formatCAD(wealth.advantageDollars)} richer after 5 years.`}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
          After 5 years: <strong className="text-emerald-700 dark:text-emerald-400">Buying = {formatCAD(wealth.buyFinal)}</strong> in home equity (after ~4.5% selling costs) vs.{' '}
          <strong className="text-indigo-700 dark:text-indigo-400">Renting &amp; Investing = {formatCAD(wealth.rentFinal)}</strong> in your investment account.
        </p>
      </div>

      {/* 2 Simple Assumption Sliders */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex items-center justify-between text-xs font-semibold">
            <label htmlFor="slider-home-growth" className="text-zinc-800 dark:text-zinc-200">
              Expected Home Price Growth
            </label>
            <span className="font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
              {homeGrowthPct.toFixed(1)}% / yr
            </span>
          </div>
          <input
            id="slider-home-growth"
            type="range"
            min={0}
            max={8}
            step={0.5}
            value={homeGrowthPct}
            onChange={(e) => setHomeGrowthPct(Number(e.target.value))}
            className="fintech-slider mt-2.5 bg-zinc-200 dark:bg-zinc-800"
          />
          <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            How fast you guess home prices will grow each year (3% is a calm long-term average).
          </p>
        </div>

        <div className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex items-center justify-between text-xs font-semibold">
            <label htmlFor="slider-invest-return" className="text-zinc-800 dark:text-zinc-200">
              Expected Stock / ETF Return
            </label>
            <span className="font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
              {investReturnPct.toFixed(1)}% / yr
            </span>
          </div>
          <input
            id="slider-invest-return"
            type="range"
            min={2}
            max={10}
            step={0.5}
            value={investReturnPct}
            onChange={(e) => setInvestReturnPct(Number(e.target.value))}
            className="fintech-slider mt-2.5 bg-zinc-200 dark:bg-zinc-800"
          />
          <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            What a renter earns each year by investing their down payment and monthly savings in index ETFs.
          </p>
        </div>
      </div>

      {/* Dual-Line 5-Year Wealth Chart */}
      <div className="mt-6 h-64 w-full sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={wealth.series} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis
              dataKey="year"
              tick={{ fill: axisColor, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tickFormatter={(v) => formatCAD(v, true)}
              tick={{ fill: axisColor, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={64}
            />
            <Tooltip content={<WealthTooltip />} />
            <Line
              type="monotone"
              dataKey="buyNetWorth"
              name="Buy Net Wealth"
              stroke="#10b981"
              strokeWidth={3}
              dot={{ r: 4 }}
            />
            <Line
              type="monotone"
              dataKey="rentNetWorth"
              name="Rent & Invest"
              stroke="#6366f1"
              strokeWidth={3}
              dot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            Buy Net Wealth
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 dark:text-indigo-400">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
            Rent &amp; Invest Savings
          </span>
        </div>
        <span>Assumes ~2.5%/yr rent growth and full ownership costs ({formatCAD(wealth.trueMonthlyOwnCost)}/mo).</span>
      </div>
    </section>
  );
}
