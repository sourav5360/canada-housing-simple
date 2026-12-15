import { useEffect, useState } from 'react';
import {
  Mic,
  Quote,
  ExternalLink,
  ArrowRight,
  AlertTriangle,
  Flame,
  Info,
  PlayCircle,
  MessageSquare,
  ThumbsUp,
} from 'lucide-react';
import { t } from '../utils/i18n';

const FALLBACK_DATA = {
  lastReviewed: '2026-12-15',
  profile: {
    name: 'Ron Butler',
    role: 'Principal Broker, Butler Mortgage • Co-host, The Angry Mortgage Podcast',
    xUrl: 'https://x.com/ronmortgageguy',
    youtubeUrl: 'https://www.youtube.com/@angrymortgage',
    websiteUrl: 'https://www.butlermortgage.ca/',
  },
  sayings: [
    {
      id: 'no-hopium',
      phrase: '“Skip the hopium.”',
      meaning:
        "Don't trust overly sunny sales hype promising overnight price booms — look at real jobs, bond yields, and your own monthly budget.",
    },
    {
      id: 'dog-crates',
      phrase: '“Dog-crate condos aren’t just dead — they’re buried.”',
      meaning:
        'Tiny sub-500 sq ft investor boxes were wildly overbuilt for speculators, not real families, and could take years to recover.',
    },
    {
      id: 'cashflow-test',
      phrase: '“Renewal is a cash-flow test, not a crystal ball.”',
      meaning:
        "You can't predict exact future interest rates, so prepare your monthly family budget early before your bank's renewal letter arrives.",
    },
    {
      id: 'shop-around',
      phrase: '“Never sign your bank’s first renewal letter.”',
      meaning:
        'Big banks count on homeowners being too busy to shop — comparing offers 120 days early can save thousands over 5 years.',
    },
  ],
  predictions: [
    {
      id: 'fixed-rates-5-pct',
      topic: 'rates',
      date: 'Dec 2026',
      sourceLabel: '@ronmortgageguy on X',
      tone: 'rose',
      headline:
        'Warns ~80% chance most 5-Year Fixed rates push back toward the 5% range in 2027',
      quote:
        '“All the ‘affordability’ created by falling house prices is wiped out by rising mortgage rates. The critical problem is first-time buyers.”',
      eli5: 'Even if house prices drop a little, higher bond yields pushing mortgage rates back near 5% can keep your monthly payment just as painful — so test higher rates before you buy.',
      actionLabel: 'Test +0.50% Rate Shock',
      actionTab: 'buy',
      actionAnchor: 'calculator-section',
    },
    {
      id: 'gta-condo-glut',
      topic: 'condos',
      date: '2026',
      sourceLabel: 'CTV News / MPA Mag',
      tone: 'rose',
      headline:
        'Tiny GTA investor condos face a multi-year hangover (stabilizing closer to 2027–2028)',
      quote:
        '“Sub-500 sq ft investment condos are not just dead — they’re buried.”',
      eli5: "Too many tiny studio and 1-bedroom condos were built at peak prices; buyers today have tons of choices and shouldn't rush or overpay for a cramped layout.",
      actionLabel: 'Compare Condo vs. Freehold',
      actionTab: 'pro',
      actionAnchor: 'house-tour-compare-section',
    },
    {
      id: 'renewal-wave',
      topic: 'renewals',
      date: '2026',
      sourceLabel: 'Debt Free in 30 Podcast',
      tone: 'amber',
      headline: '2026–2027 Mortgage Renewal Wave is a real monthly budget squeeze',
      quote: '“Renewal is a cash-flow test, not a crystal ball.”',
      eli5: "Homeowners leaving rock-bottom pandemic rates (~1.5%–2%) face much bigger monthly bills — check your new payment 4–6 months ahead instead of waiting for the bank's letter.",
      actionLabel: 'Check Renewal / Break Penalty',
      actionTab: 'own',
      actionAnchor: 'break-mortgage-section',
    },
    {
      id: 'ontario-floor-2027',
      topic: 'buyers',
      date: '2026',
      sourceLabel: 'BNN Bloomberg / Wealthy Barber #49',
      tone: 'amber',
      headline:
        'Ontario & BC markets need jobs and lower municipal fees before a true rebound',
      quote:
        'Points to rising unemployment, slower immigration growth, and steep city development fees keeping Ontario & GTA prices under pressure until at least 2027.',
      eli5: "Rate cuts alone don't magically make homes shoot up overnight when jobs feel shaky — buyers have time to negotiate carefully and check asking prices.",
      actionLabel: 'Check If a Home Is Overpriced',
      actionTab: 'pro',
      actionAnchor: 'deal-checker-section',
    },
    {
      id: 'cosign-private-traps',
      topic: 'buyers',
      date: '2026',
      sourceLabel: 'The Wealthy Barber Podcast #49',
      tone: 'rose',
      headline:
        'Watch out for hidden traps in co-signing, private mortgages, and pre-con levies',
      quote:
        'Warns families about the risks of co-signing mortgages, high-fee private lenders, and steep municipal development fees.',
      eli5: 'Never sign a contract, co-sign a loan, or take a private mortgage without a real estate lawyer checking every sneaky fee and exit clause first.',
      actionLabel: 'Scan a Contract for Red Flags',
      actionTab: 'contract',
      actionAnchor: 'contract-scanner-section',
    },
    {
      id: 'moving-costs-surprise',
      topic: 'renewals',
      date: '2026',
      sourceLabel: 'The Wealthy Barber Podcast #49',
      tone: 'emerald',
      headline: 'Moving homes costs far more than most Canadians expect',
      quote:
        'Reminds homeowners that Realtor commissions, Land Transfer Tax, legal fees, and penalties eat a massive chunk of home equity when moving.',
      eli5: 'Before upgrading or selling, add up every single closing bill first so you know the real cash left in your pocket.',
      actionLabel: 'Calculate Real Seller Net Cash',
      actionTab: 'own',
      actionAnchor: 'seller-proceeds-section',
    },
  ],
};

const TOPIC_FILTERS = [
  { id: 'all', label: 'All Takes' },
  { id: 'rates', label: 'Interest Rates' },
  { id: 'condos', label: 'GTA & Condos' },
  { id: 'renewals', label: 'Renewals & Moving' },
  { id: 'buyers', label: 'Buyers & Warnings' },
];

function formatCompactViews(views) {
  const n = Number(views || 0);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M views`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K views`;
  return n > 0 ? `${n} views` : '';
}

function formatShortDate(iso) {
  if (!iso) return '';
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export default function RonButlerTakes({ city, onJumpToTool, lang = 'en' }) {
  const [data, setData] = useState(FALLBACK_DATA);
  const [liveFeed, setLiveFeed] = useState(null);
  const [showAllVideos, setShowAllVideos] = useState(false);
  const [topic, setTopic] = useState('all');

  useEffect(() => {
    let cancelled = false;
    fetch('/data/ron-butler.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json?.predictions?.length) {
          setData(json);
        }
      })
      .catch(() => {
        // Keep bundled fallback
      });

    async function loadLiveYouTube() {
      try {
        const liveRes = await fetch('/api/ron-butler-feed');
        const ct = liveRes.headers.get('content-type') || '';
        if (liveRes.ok && ct.includes('application/json')) {
          const liveJson = await liveRes.json();
          if (!cancelled && liveJson?.videos?.length) {
            setLiveFeed(liveJson);
            return;
          }
        }
      } catch {
        // Fallback to static daily snapshot below
      }
      try {
        const staticRes = await fetch('/data/ron-butler-feed.json');
        if (staticRes.ok) {
          const staticJson = await staticRes.json();
          if (!cancelled && staticJson?.videos?.length) {
            setLiveFeed(staticJson);
          }
        }
      } catch {
        // Ignore if offline before first cache
      }
    }
    loadLiveYouTube();

    return () => {
      cancelled = true;
    };
  }, []);

  const filtered =
    topic === 'all'
      ? data.predictions
      : data.predictions.filter((p) => p.topic === topic);

  const isOntarioOrBc = city?.provinceCode === 'ON' || city?.provinceCode === 'BC';

  const toneAccent = {
    rose: {
      border: 'border-rose-200/90 dark:border-rose-900/60',
      badge: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
    },
    amber: {
      border: 'border-amber-200/90 dark:border-amber-900/60',
      badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
    },
    emerald: {
      border: 'border-emerald-200/90 dark:border-emerald-900/60',
      badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
    },
  };

  return (
    <section
      id="ron-butler-section"
      aria-labelledby="ron-butler-heading"
      className="scroll-mt-24 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-amber-400 dark:bg-amber-500/15 dark:text-amber-300">
            <Mic className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="ron-butler-heading"
                className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
              >
                {t(lang, 'ronTitle')}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                <Flame className="h-3 w-3" />
                No-Hopium Watch
              </span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {t(lang, 'ronSub')}
            </p>
          </div>
        </div>

        {/* Direct Links to Ron Butler's Public Channels */}
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={data.profile.xUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-zinc-900 hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-emerald-400"
          >
            <span>@ronmortgageguy</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={data.profile.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-rose-400 hover:text-rose-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-rose-400"
          >
            <span>Angry Mortgage Podcast</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Location-Aware Context Strip */}
      <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/25 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <span>
          {isOntarioOrBc ? (
            <>
              <strong>Relevant to {city.shortName} ({city.province}):</strong> Much of Ron Butler&apos;s bluntest 2026–2027 commentary focuses directly on Ontario, GTA, and BC — where high prices, small investor condos, and mortgage renewals are hitting hardest.
            </>
          ) : (
            <>
              <strong>How this applies to {city.shortName} ({city.province}):</strong> While Ron Butler&apos;s harshest warnings target Ontario &amp; BC condos, his calls on Canadian fixed mortgage rates, renewals, and moving costs affect buyers in every province.
            </>
          )}
        </span>
      </div>

      {/* Classic Ron Butler Sayings Strip */}
      <div className="mt-5">
        <div className="flex items-center gap-1.5">
          <Quote className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            {t(lang, 'ronSayingsTitle')}
          </h3>
        </div>
        <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {data.sayings.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/60"
            >
              <p className="font-display text-sm font-bold text-zinc-950 dark:text-white">
                {item.phrase}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {item.meaning}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Topic Filter Pills */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {TOPIC_FILTERS.map((f) => {
            const active = topic === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setTopic(f.id)}
                className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-zinc-900 text-white dark:bg-emerald-500 dark:text-zinc-950'
                    : 'border border-zinc-200 bg-zinc-50 text-zinc-600 hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
        <span className="text-[11px] font-medium text-zinc-400">
          Public commentary reviewed: {data.lastReviewed}
        </span>
      </div>

      {/* Predictions & Reality Checks Grid */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((item) => {
          const style = toneAccent[item.tone] || toneAccent.amber;
          return (
            <article
              key={item.id}
              className={`flex flex-col justify-between rounded-2xl border bg-zinc-50/50 p-5 transition hover:bg-white dark:bg-zinc-950/50 dark:hover:bg-zinc-950 ${style.border}`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${style.badge}`}>
                    {item.date} • {item.sourceLabel}
                  </span>
                </div>

                <h3 className="font-display mt-2.5 text-sm font-bold leading-snug text-zinc-950 sm:text-base dark:text-white">
                  {item.headline}
                </h3>

                <blockquote className="mt-2.5 border-l-2 border-zinc-300 pl-3 text-xs italic leading-relaxed text-zinc-600 dark:border-zinc-700 dark:text-zinc-300">
                  {item.quote}
                </blockquote>

                <p className="mt-3 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                  <strong className="font-semibold text-zinc-950 dark:text-white">
                    In simple words:
                  </strong>{' '}
                  {item.eli5}
                </p>
              </div>

              {onJumpToTool && item.actionLabel ? (
                <div className="mt-4 border-t border-zinc-200/70 pt-3 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => onJumpToTool(item.actionTab, item.actionAnchor)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 transition hover:text-emerald-800 hover:underline dark:text-emerald-400 dark:hover:text-emerald-300"
                  >
                    <span>{item.actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      {/* LIVE DAILY YOUTUBE FEED FROM @angrymortgage */}
      {liveFeed?.videos?.length ? (
        <div className="mt-6 rounded-2xl border border-zinc-200/90 bg-zinc-50/70 p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live Daily YouTube Scan
                </span>
                <h3 className="font-display text-sm font-bold text-zinc-950 sm:text-base dark:text-white">
                  Latest Angry Mortgage Episodes
                </h3>
              </div>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Automatically scans Ron Butler&apos;s official YouTube channel every day for new videos, episode notes, and topic warnings.
              </p>
            </div>

            {liveFeed.videos.length > 3 ? (
              <button
                type="button"
                onClick={() => setShowAllVideos((s) => !s)}
                className="min-h-[34px] rounded-xl border border-zinc-200 bg-white px-3 py-1 text-xs font-semibold text-zinc-700 transition hover:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {showAllVideos ? 'Show top 3' : `Show all ${liveFeed.videos.length}`}
              </button>
            ) : null}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {(showAllVideos ? liveFeed.videos : liveFeed.videos.slice(0, 3)).map((vid) => (
              <a
                key={vid.videoId}
                href={vid.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200/80 bg-white transition hover:border-emerald-400 hover:shadow-xs dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-emerald-500"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
                  <img
                    src={vid.thumbnail}
                    alt={vid.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/75 via-transparent to-transparent" />
                  <span className="absolute top-2 left-2 rounded-md bg-zinc-950/80 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                    {formatShortDate(vid.publishedDate)}
                  </span>
                  {vid.views > 0 ? (
                    <span className="absolute right-2 bottom-2 rounded-md bg-zinc-950/80 px-2 py-0.5 text-[10px] font-semibold text-zinc-100 tabular-nums">
                      {formatCompactViews(vid.views)}
                    </span>
                  ) : null}
                  <PlayCircle className="absolute bottom-2 left-2 h-6 w-6 text-white drop-shadow" />
                </div>

                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <div>
                    <div className="flex flex-wrap gap-1">
                      {(vid.tags || []).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <h4 className="font-display mt-2 line-clamp-2 text-xs font-bold leading-snug text-zinc-950 group-hover:text-emerald-700 sm:text-sm dark:text-white dark:group-hover:text-emerald-400">
                      {vid.title}
                    </h4>
                    <p className="mt-1.5 line-clamp-3 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                      {vid.summary}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                    <span>Watch on YouTube</span>
                    <ExternalLink className="h-3 w-3" />
                  </span>
                </div>
              </a>
            ))}
          </div>

          {/* Live Top Viewer Comments (auto-activates when free YOUTUBE_API_KEY is configured) */}
          {liveFeed.topComments?.length > 0 ? (
            <div className="mt-5 border-t border-zinc-200/80 pt-4 dark:border-zinc-800">
              <div className="flex items-center gap-1.5">
                <MessageSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  Top Viewer Comments on Recent Episodes
                </h4>
              </div>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {liveFeed.topComments.map((c, idx) => (
                  <div
                    key={`${c.videoId}-${idx}`}
                    className="rounded-xl border border-zinc-200/80 bg-white p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <p className="leading-relaxed text-zinc-700 dark:text-zinc-300">&ldquo;{c.text}&rdquo;</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">{c.author}</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <ThumbsUp className="h-3 w-3" />
                        {c.likes} • {formatShortDate(c.publishedDate)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-3.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <strong>Auto-Scan Active:</strong> New episodes &amp; descriptions refresh automatically every day for $0. To also pull top viewer comments automatically, add a free Google YouTube Data API v3 key named <code className="rounded bg-zinc-200/70 px-1 py-0.5 text-[10px] dark:bg-zinc-800">YOUTUBE_API_KEY</code> in your Cloudflare Pages Environment Variables.
            </p>
          )}
        </div>
      ) : null}

      {/* Clear Independence & Non-Affiliation Disclaimer */}
      <div className="mt-5 flex items-start gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-400">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
        <span>
          <strong>Independent summary:</strong> Summarizes publicly shared commentary from Ron Butler (Butler Mortgage / Angry Mortgage Podcast) in plain English for educational tracking. This site is not affiliated with, sponsored by, or endorsed by Ron Butler, and predictions are opinions — not financial advice.
        </span>
      </div>
    </section>
  );
}
