import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { DATA_UNAVAILABLE_TEXT } from '../data/verifiedCatalog';
import ProvenanceBadge from './ProvenanceBadge';

function formatMonth(ym) {
  const [y, m] = String(ym || '').split('-').map(Number);
  if (!y || !m) return ym || '';
  return new Intl.DateTimeFormat('en-CA', { month: 'short', year: '2-digit' }).format(
    new Date(y, m - 1, 1)
  );
}

function NhpiTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const pt = payload[0].payload;
  return (
    <div className="rounded-xl border border-zinc-200 bg-white/95 p-3 text-xs shadow-lg dark:border-zinc-700 dark:bg-zinc-900/95">
      <p className="font-semibold text-zinc-500 dark:text-zinc-400">{pt.date}</p>
      <p className="font-display mt-0.5 text-base font-bold text-zinc-950 tabular-nums dark:text-white">
        Index: {pt.value.toFixed(1)}
      </p>
      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Dec 2016 = 100 (StatCan NHPI)</p>
    </div>
  );
}

function RatesTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const pt = payload[0].payload;
  return (
    <div className="rounded-xl border border-zinc-200 bg-white/95 p-3 text-xs shadow-lg dark:border-zinc-700 dark:bg-zinc-900/95">
      <p className="font-semibold text-zinc-500 dark:text-zinc-400">{pt.date}</p>
      {pt.policy !== undefined ? (
        <p className="mt-1 font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
          BoC Policy Rate: {pt.policy.toFixed(2)}%
        </p>
      ) : null}
      {pt.bond5y !== undefined ? (
        <p className="mt-0.5 font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
          GoC 5-Yr Bond Yield: {pt.bond5y.toFixed(2)}%
        </p>
      ) : null}
    </div>
  );
}

export default function VerifiedTrendChart({ resolved, rateHistory, darkMode }) {
  const [view, setView] = useState('nhpi'); // 'nhpi' | 'rates'

  const nhpiSeries = resolved.nhpiHistory;
  const nhpiPoints = useMemo(
    () => (nhpiSeries?.points || []).map((pt) => ({ ...pt, label: formatMonth(pt.date) })),
    [nhpiSeries]
  );

  const nhpiChangePct = useMemo(() => {
    if (nhpiPoints.length < 2) return null;
    const first = nhpiPoints[0].value;
    const last = nhpiPoints[nhpiPoints.length - 1].value;
    return ((last - first) / first) * 100;
  }, [nhpiPoints]);

  const ratePoints = useMemo(() => {
    const policyPts = rateHistory?.policyRateMonthly?.points || [];
    const bondPts = rateHistory?.gocFiveYearBondMonthly?.points || [];
    const map = new Map();
    for (const p of policyPts) map.set(p.date, { date: p.date, label: formatMonth(p.date), policy: p.value });
    for (const b of bondPts) {
      const existing = map.get(b.date) || { date: b.date, label: formatMonth(b.date) };
      existing.bond5y = b.value;
      map.set(b.date, existing);
    }
    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [rateHistory]);

  const gridColor = darkMode ? '#27272a' : '#f4f4f5';
  const axisColor = darkMode ? '#a1a1aa' : '#71717a';

  return (
    <section
      aria-labelledby="verified-trend-heading"
      className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="verified-trend-heading"
              className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
            >
              {view === 'nhpi'
                ? `5-Year New Housing Price Index — ${nhpiSeries?.geography || resolved.shortLocationLabel}`
                : '5-Year Bank of Canada Policy Rate vs. 5-Year Bond Yield'}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {view === 'nhpi'
                ? '100% real monthly Statistics Canada index (Dec 2016 = 100) — zero synthetic or rescaled curves.'
                : '100% live monthly Bank of Canada Valet API data — the 5-year bond yield directly drives fixed mortgage rates.'}
            </p>
            <div className="mt-2">
              <ProvenanceBadge
                metric={view === 'nhpi' ? nhpiSeries : rateHistory?.policyRateMonthly}
              />
            </div>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 text-xs font-semibold dark:border-zinc-800 dark:bg-zinc-950">
          <button
            type="button"
            onClick={() => setView('nhpi')}
            className={`min-h-[38px] rounded-lg px-3 py-1.5 transition ${
              view === 'nhpi'
                ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
            }`}
          >
            New Home Prices (StatCan)
          </button>
          <button
            type="button"
            onClick={() => setView('rates')}
            className={`min-h-[38px] rounded-lg px-3 py-1.5 transition ${
              view === 'rates'
                ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
            }`}
          >
            BoC Rates &amp; 5Y Bond
          </button>
        </div>
      </div>

      {view === 'nhpi' ? (
        nhpiPoints.length < 2 ? (
          <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-6 text-center text-sm font-semibold text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
            {DATA_UNAVAILABLE_TEXT}
          </div>
        ) : (
          <>
            {nhpiChangePct !== null ? (
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-semibold tabular-nums dark:border-zinc-800 dark:bg-zinc-950">
                <span className="text-zinc-500 dark:text-zinc-400">5-Year Official NHPI Change:</span>
                <span className={nhpiChangePct >= 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                  {nhpiChangePct >= 0 ? '+' : ''}
                  {nhpiChangePct.toFixed(1)}%
                </span>
              </div>
            ) : null}

            <div className="mt-4 h-72 w-full sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={nhpiPoints} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
                  <defs>
                    <linearGradient id="nhpiGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={darkMode ? 0.28 : 0.2} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={28} />
                  <YAxis domain={['auto', 'auto']} tick={{ fill: axisColor, fontSize: 11 }} tickLine={false} axisLine={false} width={44} />
                  <Tooltip content={<NhpiTooltip />} />
                  <Area type="monotone" dataKey="value" stroke="#059669" strokeWidth={2.5} fill="url(#nhpiGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </>
        )
      ) : (
        <div className="mt-6 h-72 w-full sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={ratePoints} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={28} />
              <YAxis tickFormatter={(v) => `${v}%`} tick={{ fill: axisColor, fontSize: 11 }} tickLine={false} axisLine={false} width={42} />
              <Tooltip content={<RatesTooltip />} />
              <Line type="stepAfter" dataKey="policy" name="BoC Policy Rate" stroke="#059669" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="bond5y" name="GoC 5-Yr Bond Yield" stroke="#6366f1" strokeWidth={2.2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
