import { useState } from 'react';
import { KeyRound, Home, Building, CheckCircle2, RefreshCw } from 'lucide-react';
import {
  calculateCanadianMonthlyPayment,
  formatCAD,
  getRoleAdvice,
  PROPERTY_TYPES,
} from '../utils/mortgage';

const ROLES = [
  { id: 'buyer', label: 'I want to buy', icon: KeyRound },
  { id: 'owner', label: 'I already own', icon: Home },
  { id: 'renter', label: 'I am renting', icon: Building },
];

export default function RoleAdviceTabs({ city, resolved, propertyTypeId, rates }) {
  const [activeRole, setActiveRole] = useState('buyer');
  const [remainingBalance, setRemainingBalance] = useState(450000);
  const [oldRate, setOldRate] = useState(2.19);

  const advice = getRoleAdvice({ city, resolved, propertyTypeId, rates });
  const bullets = advice[activeRole] || [];
  const propertyLabel = PROPERTY_TYPES.find((p) => p.id === propertyTypeId)?.label ?? 'All Homes';

  // Renewal Shock calculation (20-year remaining amortization standard for 5-year renewal)
  const todayRate = rates.fixedFiveYear.value;
  const safeBalance = Math.max(0, Number.isFinite(remainingBalance) ? remainingBalance : 0);
  const safeOldRate = Math.max(0.1, Math.min(20, Number.isFinite(oldRate) ? oldRate : 2.19));
  const oldMonthly = calculateCanadianMonthlyPayment(safeBalance, safeOldRate, 20);
  const newMonthly = calculateCanadianMonthlyPayment(safeBalance, todayRate, 20);
  const renewalDiff = Math.round(newMonthly - oldMonthly);

  return (
    <section
      aria-labelledby="role-advice-heading"
      className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div>
        <h2
          id="role-advice-heading"
          className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50"
        >
          What Does This Mean For Me?
        </h2>
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          Tap the button that matches your life right now to get simple, plain-English tips for {resolved.shortLocationLabel} ({propertyLabel}).
        </p>

        {/* 3 Role Tabs */}
        <div
          role="tablist"
          aria-label="Choose your housing role"
          className="mt-4 grid grid-cols-1 gap-1.5 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-950/70 sm:grid-cols-3"
        >
          {ROLES.map((role) => {
            const Icon = role.icon;
            const isActive = activeRole === role.id;
            return (
              <button
                key={role.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveRole(role.id)}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold transition sm:text-sm ${
                  isActive
                    ? 'bg-zinc-900 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{role.label}</span>
              </button>
            );
          })}
        </div>

        {/* 3 Tailored Plain-English Bullet Points */}
        <ul className="mt-5 space-y-3" role="tabpanel">
          {bullets.map((point, index) => (
            <li
              key={index}
              className="flex items-start gap-3 rounded-xl border border-zinc-100 bg-zinc-50/80 p-3.5 dark:border-zinc-800/80 dark:bg-zinc-950/50"
            >
              <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">{point}</p>
            </li>
          ))}
        </ul>

        {/* Mortgage Renewal Shock Mini-Tool (inside "I already own" tab) */}
        {activeRole === 'owner' ? (
          <div className="mt-5 rounded-2xl border border-amber-200/90 bg-amber-50/50 p-4 dark:border-amber-900/60 dark:bg-amber-950/25">
            <div className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <h3 className="font-display text-sm font-bold text-zinc-950 dark:text-white">
                Mortgage Renewal Shock Mini-Tool
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-300">
              Type what you still owe and your old rate to see how much your payment changes when you renew at today&apos;s {todayRate.toFixed(2)}% fixed rate.
            </p>

            <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="renewal-balance"
                  className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                >
                  Remaining Mortgage ($)
                </label>
                <input
                  id="renewal-balance"
                  type="number"
                  min={10000}
                  max={3000000}
                  step={5000}
                  value={remainingBalance}
                  onChange={(e) => setRemainingBalance(Number(e.target.value))}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  How much loan money you still owe the bank right now.
                </p>
              </div>

              <div>
                <label
                  htmlFor="renewal-old-rate"
                  className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                >
                  Your Old Interest Rate (%)
                </label>
                <input
                  id="renewal-old-rate"
                  type="number"
                  min={0.5}
                  max={12}
                  step={0.05}
                  value={oldRate}
                  onChange={(e) => setOldRate(Number(e.target.value))}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                />
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  The rate you signed 3–5 years ago (many 2021 owners had ~2%).
                </p>
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2.5 rounded-xl border border-zinc-200/80 bg-white p-3.5 sm:grid-cols-3 dark:border-zinc-800 dark:bg-zinc-900">
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Old Payment
                </span>
                <span className="font-display text-lg font-bold text-zinc-900 tabular-nums dark:text-zinc-100">
                  {formatCAD(oldMonthly)}/mo
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  At Today&apos;s {todayRate.toFixed(2)}%
                </span>
                <span className="font-display text-lg font-bold text-zinc-950 tabular-nums dark:text-white">
                  {formatCAD(newMonthly)}/mo
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Monthly Change
                </span>
                <span
                  className={`font-display text-lg font-bold tabular-nums ${
                    renewalDiff > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {renewalDiff > 0
                    ? `+${formatCAD(renewalDiff)}/mo`
                    : `${formatCAD(renewalDiff)}/mo`}
                </span>
              </div>
            </div>

            <p className="mt-2 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-300">
              {renewalDiff > 0
                ? `Based on 20 years left on your loan, renewing at today's rate would add about ${formatCAD(renewalDiff)} to your monthly budget.`
                : `Good news — based on 20 years left on your loan, renewing at today's rate could actually save you about ${formatCAD(Math.abs(renewalDiff))} each month!`}
            </p>
          </div>
        ) : null}
      </div>

      <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
        These 3 tips update automatically whenever you switch cities, neighbourhoods, or home types above.
      </p>
    </section>
  );
}
