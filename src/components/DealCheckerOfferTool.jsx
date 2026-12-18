import { useEffect, useState } from 'react';
import { BadgeCheck, Sparkles, Calculator, Gavel } from 'lucide-react';
import { evaluateHomeDeal, formatCAD } from '../utils/mortgage';
import { t } from '../utils/i18n';

const CONDITIONS = [
  { id: 'fixer', en: 'Needs Work', fr: 'À rénover', hint: 'Older kitchen, dated floors' },
  { id: 'average', en: 'Move-In Ready', fr: 'Prêt à habiter', hint: 'Clean, typical home' },
  { id: 'renovated', en: 'Fully Upgraded', fr: 'Tout rénové', hint: 'Modern kitchen & finishes' },
];

const LISTING_AGES = [
  { id: 'new', en: 'Just Listed (<7d)', fr: 'Nouveau (<7 j)' },
  { id: 'normal', en: '2–4 Weeks', fr: '2 à 4 semaines' },
  { id: 'stale', en: 'Sitting 45+ Days', fr: '45+ jours en vente' },
];

export default function DealCheckerOfferTool({
  resolved,
  onSendOfferToCalculator,
  lang = 'en',
}) {
  const [askingPrice, setAskingPrice] = useState(resolved.averagePrice);
  const [condition, setCondition] = useState('average');
  const [listingAge, setListingAge] = useState('normal');

  useEffect(() => {
    setAskingPrice(resolved.averagePrice);
  }, [resolved.averagePrice]);

  const deal = evaluateHomeDeal({
    askingPrice,
    benchmarkPrice: resolved.averagePrice,
    condition,
    listingAge,
    snlr: resolved.salesToNewListingsRatio,
    daysOnMarket: resolved.daysOnMarket,
  });

  const toneBadge = {
    emerald: 'bg-emerald-600 text-white',
    amber: 'bg-amber-500 text-zinc-950',
    rose: 'bg-rose-600 text-white',
  };

  const tonePanel = {
    emerald: 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/60 dark:bg-emerald-950/25',
    amber: 'border-amber-200 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/25',
    rose: 'border-rose-200 bg-rose-50/60 dark:border-rose-900/60 dark:bg-rose-950/25',
  };

  const verdictLabel =
    deal.verdict === 'bargain'
      ? t(lang, 'dealBargain')
      : deal.verdict === 'overpriced'
      ? t(lang, 'dealOverpriced')
      : t(lang, 'dealFair');

  return (
    <section
      id="deal-checker-section"
      aria-labelledby="deal-checker-heading"
      className="scroll-mt-24 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
            <Gavel className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="deal-checker-heading"
                className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
              >
                {t(lang, 'dealCheckerTitle')} — {resolved.shortLocationLabel}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white dark:bg-emerald-500 dark:text-zinc-950">
                <Sparkles className="h-3 w-3" />
                Pro Tool
              </span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {t(lang, 'dealCheckerSub')}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: User inputs */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <label
              htmlFor="deal-asking-price"
              className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
            >
              {t(lang, 'dealAskingLabel')}
            </label>
            <input
              id="deal-asking-price"
              type="number"
              min={100000}
              max={5000000}
              step={5000}
              value={askingPrice}
              onChange={(e) => setAskingPrice(Number(e.target.value))}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 font-display text-lg font-bold text-zinc-950 tabular-nums focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
            <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              Type any listing price you spotted on Realtor.ca or HouseSigma — area typical is {formatCAD(resolved.averagePrice)}.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <span className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              {t(lang, 'dealConditionLabel')}
            </span>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {CONDITIONS.map((c) => {
                const active = condition === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCondition(c.id)}
                    className={`min-h-[42px] rounded-xl border px-2 py-2 text-center text-xs font-semibold transition ${
                      active
                        ? 'border-zinc-900 bg-zinc-900 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                    }`}
                  >
                    {lang === 'fr' ? c.fr : c.en}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              Simple rule-of-thumb adjustment (+8% upgraded, -10% fixer-upper) — not an official appraisal; always check recent sold comparables.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
            <span className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              {t(lang, 'dealAgeLabel')}
            </span>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {LISTING_AGES.map((age) => {
                const active = listingAge === age.id;
                return (
                  <button
                    key={age.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setListingAge(age.id)}
                    className={`min-h-[42px] rounded-xl border px-2 py-2 text-center text-xs font-semibold transition ${
                      active
                        ? 'border-zinc-900 bg-zinc-900 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950'
                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
                    }`}
                  >
                    {lang === 'fr' ? age.fr : age.en}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              The longer a house sits unsold without offers, the more willing the seller is to accept a lower price.
            </p>
          </div>
        </div>

        {/* Right: Instant Verdict & Smart Offer Strategy */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-7">
          <div className={`rounded-2xl border p-5 ${tonePanel[deal.tone]}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${toneBadge[deal.tone]}`}>
                <BadgeCheck className="h-3.5 w-3.5" />
                {verdictLabel}
              </span>
              <span className="text-xs font-bold text-zinc-700 tabular-nums dark:text-zinc-200">
                {deal.deltaPct > 0 ? `+${deal.deltaPct}% above` : deal.deltaPct < 0 ? `${Math.abs(deal.deltaPct)}% below` : 'Right at'} estimated fair value ({formatCAD(deal.fairValue)})
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
              {deal.strategyTip}
            </p>
          </div>

          {/* 3-Tier Offer Strategy Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Bold Opening Offer
              </span>
              <p className="font-display mt-1 text-xl font-bold text-zinc-950 tabular-nums dark:text-white">
                {formatCAD(deal.lowball)}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                Great starting bid if the home has sat unsold for weeks.
              </p>
            </div>

            <div className="rounded-xl border-2 border-emerald-500/80 bg-emerald-50/40 p-4 dark:border-emerald-500/60 dark:bg-emerald-950/25">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Smart Sweet Spot
              </span>
              <p className="font-display mt-1 text-xl font-bold text-zinc-950 tabular-nums dark:text-white">
                {formatCAD(deal.sweetSpot)}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-300">
                Fair, realistic offer sellers take seriously without overpaying.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Max Walk-Away Price
              </span>
              <p className="font-display mt-1 text-xl font-bold text-zinc-950 tabular-nums dark:text-white">
                {formatCAD(deal.maxWalkAway)}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                Above this number, walk away — another home will come along.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950/70">
            <span className="text-xs text-zinc-600 dark:text-zinc-300">
              Want to see the exact monthly payment &amp; closing cash for this <strong className="text-zinc-950 dark:text-white">{formatCAD(deal.sweetSpot)}</strong> offer?
            </span>
            <button
              type="button"
              onClick={() => onSendOfferToCalculator(deal.sweetSpot)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
            >
              <Calculator className="h-3.5 w-3.5" />
              Test Offer in Calculator
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
