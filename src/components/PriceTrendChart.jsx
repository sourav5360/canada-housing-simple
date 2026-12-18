import { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceDot,
} from 'recharts';
import { MapPin } from 'lucide-react';
import { formatCAD, PROPERTY_TYPES } from '../utils/mortgage';

function formatHistoryMonth(isoMonth) {
  const [year, month] = String(isoMonth || '').split('-').map(Number);
  if (!year || !month) return isoMonth || '';
  return new Intl.DateTimeFormat('en-CA', { month: 'short', year: 'numeric' }).format(
    new Date(year, month - 1, 1)
  );
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const point = payload[0].payload;
  return (
    <div className="max-w-[230px] rounded-xl border border-zinc-200 bg-white/95 p-3 shadow-lg backdrop-blur-xs dark:border-zinc-700 dark:bg-zinc-900/95">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {label} ({point.date})
      </p>
      <p className="font-display mt-1 text-lg font-bold text-zinc-950 tabular-nums dark:text-white">
        Modelled estimate: {formatCAD(point.price)}
      </p>
      {point.callout ? (
        <p className="mt-1.5 border-t border-zinc-100 pt-1.5 text-xs leading-snug text-emerald-700 dark:border-zinc-800 dark:text-emerald-300">
          Pin: {point.callout}
        </p>
      ) : null}
    </div>
  );
}

export default function PriceTrendChart({ locationLabel, propertyTypeId, history, historyIsRescaled = false, isNeighbourhood = false, reportMonth, darkMode }) {
  const propertyLabel = PROPERTY_TYPES.find((p) => p.id === propertyTypeId)?.label ?? 'All Homes';

  const displayHistory = useMemo(
    () =>
      history.map((point, idx) =>
        idx === history.length - 1
          ? { ...point, label: formatHistoryMonth(point.date) }
          : point
      ),
    [history]
  );
  const lastPointLabel = displayHistory[displayHistory.length - 1]?.label || reportMonth;

  const { minPrice, maxPrice, change5YrPct, calloutPoints } = useMemo(() => {
    const prices = displayHistory.map((d) => d.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const first = prices[0] || 1;
    const last = prices[prices.length - 1] || first;
    const pct = ((last - first) / first) * 100;

    const pins = displayHistory
      .filter((d) => Boolean(d.callout))
      .map((d, idx) => ({ ...d, pinNumber: idx + 1 }));

    return {
      minPrice: Math.floor((min * 0.92) / 10000) * 10000,
      maxPrice: Math.ceil((max * 1.05) / 10000) * 10000,
      change5YrPct: pct,
      calloutPoints: pins,
    };
  }, [displayHistory]);

  const strokeColor = darkMode ? '#34d399' : '#059669';
  const gridColor = darkMode ? '#27272a' : '#f4f4f5';
  const axisColor = darkMode ? '#a1a1aa' : '#71717a';

  return (
    <section
      aria-labelledby="price-trend-heading"
      className="rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2
            id="price-trend-heading"
            className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
          >
            5-Year Modelled Price History (estimate) — {locationLabel} ({propertyLabel})
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {historyIsRescaled
              ? `Rescaled modelled estimate — the city curve rescaled to this ${isNeighbourhood ? 'neighbourhood' : 'home type'}, not a measured ${isNeighbourhood ? 'neighbourhood' : 'per-type'} history.`
              : 'Templated, modelled estimate history — not measured prices.'}{' '}
            The last point is the {reportMonth} estimate ({lastPointLabel}), not a live or current price.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1.5 text-xs font-semibold text-zinc-700 tabular-nums dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
          <span>Modelled 5-year change:</span>
          <span
            className={
              change5YrPct >= 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }
          >
            {change5YrPct >= 0 ? '+' : ''}
            {change5YrPct.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Responsive Recharts Area Chart */}
      <div className="mt-6 h-72 w-full sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={displayHistory} margin={{ top: 18, right: 16, left: 4, bottom: 8 }}>
            <defs>
              <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={strokeColor} stopOpacity={darkMode ? 0.28 : 0.2} />
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: axisColor, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              dy={8}
            />
            <YAxis
              domain={[minPrice, maxPrice]}
              tickFormatter={(val) => formatCAD(val, true)}
              tick={{ fill: axisColor, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={62}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="price"
              stroke={strokeColor}
              strokeWidth={2.75}
              fill="url(#priceGradient)"
              activeDot={{ r: 6, fill: strokeColor, stroke: darkMode ? '#18181b' : '#ffffff', strokeWidth: 2 }}
            />

            {/* Turning-point Callout Pins directly on the line */}
            {calloutPoints.map((pt) => (
              <ReferenceDot
                key={pt.date}
                x={pt.label}
                y={pt.price}
                r={10}
                fill={darkMode ? '#18181b' : '#ffffff'}
                stroke="#f59e0b"
                strokeWidth={2.5}
                label={{
                  value: String(pt.pinNumber),
                  position: 'center',
                  fill: darkMode ? '#fbbf24' : '#b45309',
                  fontSize: 10,
                  fontWeight: 700,
                }}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Plain-English Callout Pin Legend (always readable on mobile & desktop, never overlaps) */}
      {calloutPoints.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {calloutPoints.map((pt) => (
            <div
              key={pt.date}
              className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3 dark:border-amber-900/50 dark:bg-amber-950/25"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-[11px] font-bold text-zinc-950">
                {pt.pinNumber}
              </span>
              <div className="text-xs leading-snug">
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {pt.label} ({formatCAD(pt.price, true)}):
                </span>{' '}
                <span className="text-zinc-600 dark:text-zinc-300">{pt.callout}</span>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <p className="mt-4 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-500" />
        <span>
          Hover or tap any point to inspect the modelled estimate for that month.
          {historyIsRescaled
            ? ' This curve is rescaled from the city history, so it does not show measured turning points for this selection.'
            : ' The numbered pins are plain-English context for the modelled curve, not measured turning points.'}
        </span>
      </p>
    </section>
  );
}
