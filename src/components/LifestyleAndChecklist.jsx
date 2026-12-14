import { useEffect, useState } from 'react';
import { Compass, ClipboardCheck, RotateCcw, Sparkles } from 'lucide-react';
import { getLifestyleScores } from '../utils/mortgage';
import { t } from '../utils/i18n';

const CHECKLIST_STORAGE_KEY = 'chp-buyer-checklist-v1';

const BUYER_STEPS = [
  {
    id: 'fhsa',
    title: 'Open an FHSA (First Home Savings Account)',
    note: 'Save up to $8,000/yr ($40,000 lifetime) tax-free — opening it early starts your room growing even if you only put in $100.',
  },
  {
    id: 'credit',
    title: 'Check Your Credit Score (Aim for 680+)',
    note: 'A strong score unlocks the lowest mortgage rates from Canadian banks and saves thousands in interest.',
  },
  {
    id: 'cash',
    title: 'Save Down Payment + Land Transfer Tax + $3,000 Legal',
    note: 'Use our Closing Day card above so closing fees never surprise you right before move-in day.',
  },
  {
    id: 'preapproval',
    title: 'Get a Free 120-Day Mortgage Pre-Approval (Rate Hold)',
    note: 'Locks in today’s interest rate for 4 months while you shop — if rates drop before closing, you still get the lower rate.',
  },
  {
    id: 'tour',
    title: 'Shortlist Neighbourhoods & Check Asking Prices',
    note: 'Compare homes in our Deal Checker above so you never get swept up into overpaying.',
  },
  {
    id: 'conditions',
    title: 'Protect Your Offer (Inspection / Status Certificate)',
    note: 'Have a pro check the roof & furnace (or condo reserve fund) and confirm final bank financing before removing conditions.',
  },
  {
    id: 'lawyer',
    title: 'Hire a Real Estate Lawyer & Pick Up Your Keys',
    note: 'Your lawyer checks the property title, handles Land Transfer Tax rebates, and hands over the keys on closing day.',
  },
];

export default function LifestyleAndChecklist({ city, resolved, lang = 'en' }) {
  const scores = getLifestyleScores(city, resolved);

  const [checkedIds, setCheckedIds] = useState(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // ignore
    }
  }, [checkedIds]);

  const toggleStep = (id) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const completedCount = checkedIds.length;
  const pctDone = Math.round((completedCount / BUYER_STEPS.length) * 100);

  return (
    <section
      id="pro-lifestyle-checklist"
      className="scroll-mt-24 grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      {/* Left: Area Lifestyle & Livability Scorecard */}
      <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs lg:col-span-5 dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
                {t(lang, 'lifestyleTitle')} — {resolved.shortLocationLabel}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white dark:bg-emerald-500 dark:text-zinc-950">
                <Sparkles className="h-2.5 w-2.5" />
                Pro
              </span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {t(lang, 'lifestyleSub')}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {scores.map((item) => {
            const barColor =
              item.score >= 8
                ? 'bg-emerald-500'
                : item.score >= 6.5
                ? 'bg-amber-500'
                : 'bg-indigo-500';
            return (
              <div key={item.key}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {item.label}
                  </span>
                  <span className="font-display text-sm font-bold text-zinc-950 tabular-nums dark:text-white">
                    {item.score.toFixed(1)} / 10
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${Math.min(100, Math.round(item.score * 10))}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {item.note}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Interactive Canadian Home-Buying Readiness Checklist */}
      <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs lg:col-span-7 dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-400">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50">
                {t(lang, 'checklistTitle')}
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                {t(lang, 'checklistSub')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 tabular-nums dark:bg-emerald-950/70 dark:text-emerald-300">
              {completedCount} / {BUYER_STEPS.length} ready ({pctDone}%)
            </span>
            {completedCount > 0 ? (
              <button
                type="button"
                onClick={() => setCheckedIds([])}
                aria-label="Reset checklist"
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1 text-[11px] font-semibold text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            ) : null}
          </div>
        </div>

        {/* Live Progress Bar */}
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${pctDone}%` }}
          />
        </div>

        {/* Interactive Checklist Items */}
        <ul className="mt-4 space-y-2.5">
          {BUYER_STEPS.map((step, index) => {
            const done = checkedIds.includes(step.id);
            return (
              <li key={step.id}>
                <label
                  htmlFor={`buyer-step-${step.id}`}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition select-none ${
                    done
                      ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/25'
                      : 'border-zinc-200/80 bg-zinc-50/60 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/50 dark:hover:border-zinc-700'
                  }`}
                >
                  <input
                    id={`buyer-step-${step.id}`}
                    type="checkbox"
                    checked={done}
                    onChange={() => toggleStep(step.id)}
                    className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-emerald-600"
                  />
                  <div className="min-w-0">
                    <span
                      className={`block text-xs font-bold sm:text-sm ${
                        done
                          ? 'text-emerald-800 line-through dark:text-emerald-300'
                          : 'text-zinc-900 dark:text-zinc-100'
                      }`}
                    >
                      {index + 1}. {step.title}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                      {step.note}
                    </span>
                  </div>
                </label>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
