import { useState } from 'react';
import { ExternalLink, MessageSquarePlus, CheckCircle2 } from 'lucide-react';

const APPROVED_PRIMARY_SOURCES = [
  { label: 'Bank of Canada (Valet API)', href: 'https://www.bankofcanada.ca/valet/docs' },
  { label: 'TRREB Market Watch (mw2611.pdf)', href: 'https://trreb.ca/wp-content/files/market-stats/market-watch/mw2611.pdf' },
  { label: 'CREA National Statistics', href: 'https://creastats.crea.ca/en-CA/' },
  { label: 'CMHC Housing Data & Datasets', href: 'https://www.cmhc-schl.gc.ca/professionals/housing-markets-data-and-research/housing-data-statistics-sources-datasets' },
  { label: 'StatCan NHPI (Table 18-10-0205-01)', href: 'https://www150.statcan.gc.ca/t1/tbl/en/tv.action?pid=1810020501' },
  { label: 'StatCan / CMHC Rents (Table 34-10-0133-01)', href: 'https://www150.statcan.gc.ca/t1/tbl/en/tv.action?pid=3410013301' },
  { label: 'StatCan / CMHC Starts (Table 34-10-0158-01)', href: 'https://www150.statcan.gc.ca/t1/tbl/en/tv.action?pid=3410015801' },
];

export default function Footer() {
  const [cityOrTopic, setCityOrTopic] = useState('');
  const [details, setDetails] = useState('');
  const [status, setStatus] = useState('idle');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!cityOrTopic.trim() && !details.trim()) return;
    setStatus('submitting');
    try {
      const body = new URLSearchParams({
        'form-name': 'feedback',
        cityOrTopic: cityOrTopic.trim(),
        details: details.trim(),
      }).toString();

      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      });
      if (res.ok) {
        setStatus('sent');
        setCityOrTopic('');
        setDetails('');
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  };

  return (
    <footer className="mt-14 border-t border-zinc-200/90 bg-white pb-[env(safe-area-inset-bottom)] dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto max-w-6xl px-3.5 py-10 sm:px-6 lg:px-8 2xl:max-w-7xl">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div>
              <p className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Canada Housing Simple — 100% Primary-Source Architecture
              </p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                For educational and informational purposes only. Not financial, mortgage, legal, or real estate advice.
              </p>
              <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                Interest rates update automatically every weekday from the Bank of Canada Valet API. Resale, rental, housing-start, and NHPI figures are verified imports strictly from official primary Canadian releases — zero estimates or synthetic projections.
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Approved Primary Data Sources
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {APPROVED_PRIMARY_SOURCES.map((src) => (
                  <li key={src.label}>
                    <a
                      href={src.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                    >
                      <span>{src.label}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200/90 bg-zinc-50/80 p-5 lg:col-span-5 dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h2 className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Submit an Official Board PDF or Report an Issue
              </h2>
            </div>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Want another official Canadian real estate board report imported? Send the primary source URL here.
            </p>

            {status === 'sent' ? (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-semibold">Received — thank you!</p>
                  <button type="button" onClick={() => setStatus('idle')} className="mt-1 underline">
                    Send another note
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-3.5 space-y-2.5">
                <input
                  type="text"
                  required
                  value={cityOrTopic}
                  onChange={(e) => setCityOrTopic(e.target.value)}
                  placeholder="City / Board / Metric"
                  className="min-h-[42px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
                <textarea
                  rows={2}
                  required
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Official source URL or feedback..."
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
                {status === 'error' ? (
                  <p className="text-[11px] font-medium text-rose-600">Could not submit right now — please try again.</p>
                ) : null}
                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="inline-flex min-h-[42px] w-full items-center justify-center rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-emerald-500 dark:text-zinc-950"
                >
                  {status === 'submitting' ? 'Sending...' : 'Send Feedback'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
