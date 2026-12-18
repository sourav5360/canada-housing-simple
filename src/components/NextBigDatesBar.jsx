import { CalendarDays, Landmark, FileBarChart2, Building2 } from 'lucide-react';
import { getNextUpcomingDate } from '../utils/mortgage';
import { t } from '../utils/i18n';

function CountdownBadge({ daysAway, lang }) {
  if (daysAway === 0) {
    return (
      <span className="inline-flex shrink-0 whitespace-nowrap items-center rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
        {t(lang, 'today')}
      </span>
    );
  }
  if (daysAway === 1) {
    return (
      <span className="inline-flex shrink-0 whitespace-nowrap items-center rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-zinc-950">
        {t(lang, 'tomorrow')}
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 whitespace-nowrap items-center rounded-full bg-zinc-900 px-3 py-1 text-xs font-bold text-white tabular-nums dark:bg-zinc-100 dark:text-zinc-950">
      {t(lang, 'inDays', daysAway)}
    </span>
  );
}

export default function NextBigDatesBar({ upcomingDates, lang = 'en' }) {
  const nextBoc = getNextUpcomingDate(upcomingDates?.bocRateDecisions);
  const nextTrreb = getNextUpcomingDate(upcomingDates?.trrebReports);
  const nextCrea = getNextUpcomingDate(upcomingDates?.creaReports);

  const cards = [
    {
      title: t(lang, 'bocDecisionTitle'),
      date: nextBoc,
      icon: Landmark,
      note: t(lang, 'bocDecisionNote'),
    },
    {
      title: t(lang, 'trrebReportTitle'),
      date: nextTrreb,
      icon: Building2,
      note: t(lang, 'trrebReportNote'),
    },
    {
      title: t(lang, 'creaReportTitle'),
      date: nextCrea,
      icon: FileBarChart2,
      note: t(lang, 'creaReportNote'),
    },
  ];

  return (
    <section
      aria-labelledby="next-big-dates-heading"
      className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <CalendarDays className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
        <h2
          id="next-big-dates-heading"
          className="font-display text-base font-bold text-zinc-900 dark:text-zinc-50 sm:text-lg"
        >
          {t(lang, 'nextDatesTitle')}
        </h2>
      </div>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
        {t(lang, 'nextDatesSub')} Bank of Canada 2027 dates and the Jan 19, 2027 CREA release come from official published schedules; later monthly TRREB/CREA dates are typical release windows.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {cards.map(({ title, date, icon: Icon, note }) => (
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
                    {date.formatted}
                  </p>
                </div>
              </div>
              <CountdownBadge daysAway={date.daysAway} lang={lang} />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              {note}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
