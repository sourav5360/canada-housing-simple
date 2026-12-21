import { useState } from 'react';
import { KeyRound, Home, Building2, RefreshCw } from 'lucide-react';
import { calculateCanadianMonthlyPayment, formatCAD, getMarketStatus } from '../utils/mortgage';
import { DATA_UNAVAILABLE_TEXT } from '../data/verifiedCatalog';

const TABS = [
  { id: 'buyer', label: 'I want to buy', icon: KeyRound },
  { id: 'owner', label: 'I already own', icon: Home },
  { id: 'renter', label: 'I am renting', icon: Building2 },
];

export default function RoleAdviceTabs({ resolved, rates }) {
  const [activeTab, setActiveTab] = useState('buyer');
  const [remainingBalance, setRemainingBalance] = useState(400000);
  const [oldRate, setOldRate] = useState(2.5);
  const [yearsRemaining, setYearsRemaining] = useState(20);

  const snlr = resolved.snlrMetric?.value ?? null;
  const status = snlr !== null ? getMarketStatus(snlr) : null;
  const fixedRate = rates.fixedFiveYear.value;
  const variableRate = rates.variableFiveYear.value;
  const place = resolved.shortLocationLabel;

  const oldMonthly = calculateCanadianMonthlyPayment(remainingBalance, oldRate, yearsRemaining);
  const newMonthly = calculateCanadianMonthlyPayment(remainingBalance, fixedRate, yearsRemaining);
  const renewalDiff = Math.round(newMonthly - oldMonthly);

  const bullets = {
    buyer: status
      ? [
          status.key === 'buyer'
            ? `Verified board data shows a Buyer's Market in ${place} (${snlr}% SNLR${resolved.ldomMetric ? `, avg ${resolved.ldomMetric.value} listing days` : ''}) — take time to compare listings and keep inspection/financing conditions.`
            : status.key === 'balanced'
            ? `Verified board data shows a Balanced Market in ${place} (${snlr}% SNLR) — offer close to recent sold comparables and keep protective conditions.`
            : `Verified board data shows a Seller's Market in ${place} (${snlr}% SNLR) — have your mortgage pre-approval and max walk-away price ready before touring.`,
          `Live Bank of Canada uninsured 5-year mortgage rates sit at ${fixedRate.toFixed(2)}% fixed (${rates.fixedFiveYear.seriesCodeOrTable}) and ${variableRate.toFixed(2)}% variable (${rates.variableFiveYear.seriesCodeOrTable}).`,
          `Always stress-test your budget at ${Math.max(5.25, fixedRate + 2).toFixed(2)}% (OSFI B-20 statutory rule) and confirm closing Land Transfer Tax before signing an offer.`,
        ]
      : [
          `Local resale SNLR data for ${place} is currently ${DATA_UNAVAILABLE_TEXT.toLowerCase()}. Check recent sold comparables on HouseSigma or with a local realtor before bidding.`,
          `Live Bank of Canada 5-year uninsured rates sit at ${fixedRate.toFixed(2)}% fixed and ${variableRate.toFixed(2)}% variable (5-year GoC bond yield: ${rates.gocFiveYearBondYield?.value.toFixed(2) ?? '—'}%).`,
          `Use the Affordability Calculator below with your exact listing price, local property tax rate, and lawyer's quote.`,
        ],
    owner: [
      `Live Bank of Canada Policy Rate is ${rates.policyRate.value.toFixed(2)}% (${rates.policyRate.seriesCodeOrTable}) and Chartered Bank Prime is ${rates.primeRate.value.toFixed(2)}% (${rates.primeRate.seriesCodeOrTable}).`,
      `Use the Renewal Payment Calculator below to test your exact remaining balance and old rate against today's ${fixedRate.toFixed(2)}% fixed rate.`,
      `Shop competing renewal offers 120 days before maturity rather than signing your lender's first auto-renewal letter.`,
    ],
    renter: [
      resolved.cmhcRent2Bed
        ? `Official CMHC survey average 2-bedroom apartment rent in ${resolved.cmhcRent2Bed.geography} is ${formatCAD(resolved.cmhcRent2Bed.value)}/month (Table 34-10-0133-01, ${resolved.cmhcRent2Bed.asOfDate}). Note that newly listed vacant apartments often ask more than the all-unit CMHC average.`
        : `Official CMHC 2-bedroom rent for ${place} is ${DATA_UNAVAILABLE_TEXT.toLowerCase()}.`,
      resolved.cmhcHousingStarts
        ? `CMHC reports ${resolved.cmhcHousingStarts.value.toLocaleString('en-CA')} annualized housing starts in ${resolved.cmhcHousingStarts.geography} (${resolved.cmhcHousingStarts.asOfDate}), tracking new future housing supply.`
        : `Track CMHC housing starts and official rental vacancy releases before locking into a long-term move.`,
      `Eligible first-time buyers can shelter up to $8,000/yr ($40,000 lifetime) tax-free in an FHSA while renting and building a down payment.`,
    ],
  };

  return (
    <section
      aria-labelledby="role-advice-heading"
      className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div>
        <h2 id="role-advice-heading" className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
          What Does This Mean For Me?
        </h2>
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          Plain-English takeaways strictly anchored to verified primary numbers for {place}.
        </p>

        <div role="tablist" className="mt-4 grid grid-cols-3 gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-950">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                activeTab === id
                  ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>

        <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">
          {bullets[activeTab].map((b, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              <span>{b}</span>
            </li>
          ))}
        </ul>

        {/* Statutory Mortgage Renewal Payment Mini-Tool inside "I already own" */}
        {activeTab === 'owner' ? (
          <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
              <RefreshCw className="h-3.5 w-3.5 text-emerald-600" />
              Mortgage Renewal Payment Check (vs. Live {fixedRate.toFixed(2)}% BoC Fixed)
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div>
                <label htmlFor="ren-bal" className="block text-[10px] font-semibold uppercase text-zinc-500">
                  Balance ($)
                </label>
                <input
                  id="ren-bal"
                  type="number"
                  min={10000}
                  max={3000000}
                  step={10000}
                  value={remainingBalance}
                  onChange={(e) => setRemainingBalance(Math.max(0, Number(e.target.value)))}
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                />
              </div>
              <div>
                <label htmlFor="ren-rate" className="block text-[10px] font-semibold uppercase text-zinc-500">
                  Old Rate (%)
                </label>
                <input
                  id="ren-rate"
                  type="number"
                  min={0.5}
                  max={12}
                  step={0.1}
                  value={oldRate}
                  onChange={(e) => setOldRate(Math.max(0.1, Number(e.target.value)))}
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                />
              </div>
              <div>
                <label htmlFor="ren-yrs" className="block text-[10px] font-semibold uppercase text-zinc-500">
                  Years Left
                </label>
                <input
                  id="ren-yrs"
                  type="number"
                  min={1}
                  max={30}
                  step={1}
                  value={yearsRemaining}
                  onChange={(e) => setYearsRemaining(Math.max(1, Math.min(30, Number(e.target.value))))}
                  className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums dark:border-zinc-700 dark:bg-zinc-900"
                />
              </div>
            </div>
            <p className="mt-3 text-xs text-zinc-700 tabular-nums dark:text-zinc-300">
              Old payment: <strong>{formatCAD(oldMonthly)}/mo</strong> → At {fixedRate.toFixed(2)}%: <strong>{formatCAD(newMonthly)}/mo</strong>{' '}
              ({renewalDiff >= 0 ? `+${formatCAD(renewalDiff)}/mo` : `${formatCAD(renewalDiff)}/mo`}).
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
