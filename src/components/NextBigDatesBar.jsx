import { CalendarDays, Landmark, FileBarChart2, ExternalLink } from 'lucide-react';
import { getNextUpcomingDate } from '../utils/mortgage';
import { DATA_UNAVAILABLE_TEXT, VERIFIED_UPCOMING_DATES } from '../data/verifiedCatalog';

export default function NextBigDatesBar() {
  const nextBoc = getNextUpcomingDate(VERIFIED_UPCOMING_DATES.bocRateDecisions);
  const nextCrea = getNextUpcomingDate([VERIFIED_UPCOMING_DATES.creaNextRelease]);

  const cards = [
    {
      title: 'Next Bank of Canada Policy Rate Decision',
      date: nextBoc,
      icon: Landmark,
      sourceUrl: VERIFIED_UPCOMING_DATES.bocSourceUrl,
      sourceLabel: 'Official Bank of Canada 2027 Schedule',
      note: 'Official announcement date when the Bank of Canada decides whether to raise, hold, or cut its policy interest rate (V39079).',
    },
    {
      title: 'Next CREA National Housing Statistics Release',
      date: nextCrea,
      icon: FileBarChart2,
      sourceUrl: VERIFIED_UPCOMING_DATES.creaSourceUrl,
      sourceLabel: 'Official CREA Dec 15, 2026 News Release',
      note: 'Exact next official national MLS® statistics release date published directly in CREA’s latest news release.',
    },
  ];

  return (
    <section
      aria-labelledby="next-big-dates-heading"
      className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <CalendarDays className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
        <h2 id="next-big-dates-heading" className="font-display text-base font-bold text-zinc-900 dark:text-zinc-50 sm:text-lg">
          Next Official Release Dates
        </h2>
      </div>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
        Only official published dates are shown — unannounced future monthly release dates are never guessed.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {cards.map(({ title, date, icon: Icon, sourceUrl, sourceLabel, note }) => (
          <div
            key={title}
            className="flex flex-col justify-between rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-950/60"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-zinc-700 shadow-2xs ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-700">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    {title}
                  </p>
                  <p className="font-display mt-0.5 text-base font-bold text-zinc-950 sm:text-lg dark:text-white">
                    {date ? date.formatted : DATA_UNAVAILABLE_TEXT}
                  </p>
                </div>
              </div>
              {date ? (
                <span className="inline-flex shrink-0 items-center rounded-full bg-zinc-900 px-3 py-1 text-xs font-bold text-white tabular-nums dark:bg-zinc-100 dark:text-zinc-950">
                  {date.daysAway === 0 ? 'Today' : date.daysAway === 1 ? 'Tomorrow' : `In ${date.daysAway} days`}
                </span>
              ) : null}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">{note}</p>
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              <span>{sourceLabel}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
