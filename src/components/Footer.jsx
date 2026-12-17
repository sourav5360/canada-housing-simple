import { useState } from 'react';
import { ExternalLink, MessageSquarePlus, CheckCircle2 } from 'lucide-react';
import { t } from '../utils/i18n';

export default function Footer({ lang = 'en' }) {
  const [cityOrTopic, setCityOrTopic] = useState('');
  const [details, setDetails] = useState('');
  const [status, setStatus] = useState('idle'); // idle | submitting | sent | error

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

      let res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      });

      // Cloudflare answers /api/feedback with JSON (D1). On Netlify there is
      // no such function, so a non-JSON reply (e.g. the SPA fallback serving
      // index.html with HTTP 200) means nothing was saved — fall back to
      // Netlify Forms instead of falsely reporting success.
      const apiContentType = res.headers.get('content-type') || '';
      if (!apiContentType.includes('application/json')) {
        res = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body,
        });
      }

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
          {/* Disclaimer + Data Sources */}
          <div className="space-y-6 lg:col-span-7">
            <div>
              <p className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Canada Housing Simple
              </p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {t(lang, 'footerDisclaimer')}
              </p>
              <p className="mt-2.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {t(lang, 'footerUpdateNote')}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                {t(lang, 'officialSources')}
              </p>
              <ul className="mt-3 flex flex-wrap gap-2.5">
                <li>
                  <a
                    href="https://www.bankofcanada.ca/valet/docs"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 transition hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
                  >
                    <span>Bank of Canada (Valet API)</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.crea.ca/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 transition hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
                  >
                    <span>Canadian Real Estate Association (CREA)</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://trreb.ca/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 transition hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
                  >
                    <span>Toronto Regional Real Estate Board (TRREB)</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.statcan.gc.ca/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 transition hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-emerald-500 dark:hover:text-emerald-400"
                  >
                    <span>Statistics Canada</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Netlify Free Feedback Form: Request a City or Report a Number */}
          <div className="rounded-2xl border border-zinc-200/90 bg-zinc-50/80 p-5 lg:col-span-5 dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="flex items-center gap-2">
              <MessageSquarePlus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h2 className="font-display text-sm font-bold text-zinc-900 dark:text-zinc-100">
                {t(lang, 'feedbackTitle')}
              </h2>
            </div>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {t(lang, 'feedbackSub')}
            </p>

            {status === 'sent' ? (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="font-semibold">{t(lang, 'feedbackThanks')}</p>
                  <button
                    type="button"
                    onClick={() => setStatus('idle')}
                    className="mt-1 font-semibold underline"
                  >
                    {t(lang, 'feedbackAnother')}
                  </button>
                </div>
              </div>
            ) : (
              <form
                name="feedback"
                method="POST"
                data-netlify="true"
                netlify-honeypot="bot-field"
                onSubmit={handleSubmit}
                className="mt-3.5 space-y-2.5"
              >
                <input type="hidden" name="form-name" value="feedback" />
                <p className="hidden">
                  <label>
                    Leave blank: <input name="bot-field" />
                  </label>
                </p>

                <div>
                  <label htmlFor="feedback-city" className="sr-only">
                    City, neighbourhood, or topic
                  </label>
                  <input
                    id="feedback-city"
                    name="cityOrTopic"
                    type="text"
                    required
                    value={cityOrTopic}
                    onChange={(e) => setCityOrTopic(e.target.value)}
                    placeholder={t(lang, 'feedbackCityPlaceholder')}
                    className="min-h-[42px] w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>

                <div>
                  <label htmlFor="feedback-details" className="sr-only">
                    Details
                  </label>
                  <textarea
                    id="feedback-details"
                    name="details"
                    rows={2}
                    required
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder={t(lang, 'feedbackDetailsPlaceholder')}
                    className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>

                {status === 'error' ? (
                  <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                    {t(lang, 'feedbackError')}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="inline-flex min-h-[42px] w-full items-center justify-center rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
                >
                  {status === 'submitting' ? t(lang, 'feedbackSending') : t(lang, 'feedbackSend')}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
