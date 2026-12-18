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
  Radio,
} from 'lucide-react';
import { t } from '../utils/i18n';
import { getCommentatorToneCounts } from '../utils/commentatorMood';

const COMMENTATOR_META = [
  {
    id: 'ron-butler',
    name: 'Ron Butler',
    short: 'Ron Butler',
    channelTitle: 'Angry Mortgage Podcast',
    region: 'National Mortgages & ON',
    stance: 'Blunt Mortgage Realist',
    channelUrl: 'https://www.youtube.com/@angrymortgage',
    xUrl: 'https://x.com/ronmortgageguy',
  },
  {
    id: 'tom-storey',
    name: 'Tom Storey',
    short: 'Tom Storey (GTA)',
    channelTitle: 'Tom Storey',
    region: 'Toronto & GTA',
    stance: 'Data-First GTA Analyst',
    channelUrl: 'https://www.youtube.com/@TomStorey',
  },
  {
    id: 'move-smartly',
    name: 'John Pasalis',
    short: 'Move Smartly (Data)',
    channelTitle: 'Move Smartly',
    region: 'GTA / ON Data & Condos',
    stance: 'Research & Condo Analyst',
    channelUrl: 'https://www.youtube.com/@MoveSmartly',
  },
  {
    id: 'owen-bigland',
    name: 'Owen Bigland',
    short: 'Owen Bigland (BC)',
    channelTitle: 'Owen Bigland',
    region: 'Vancouver & BC',
    stance: 'West Coast Tracker',
    channelUrl: 'https://www.youtube.com/@OwenBigland',
  },
  {
    id: 'brad-mccallum',
    name: 'Brad McCallum',
    short: 'Brad McCallum (AB)',
    channelTitle: 'Brad McCallum — Calgary',
    region: 'Calgary & Alberta',
    stance: 'Calgary Specialist',
    channelUrl: 'https://www.youtube.com/@BradMcCallum',
  },
];

const RON_SAYINGS = [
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
];

const VERIFIED_PREDICTIONS = [
  {
    id: 'ron-fixed-5-pct',
    commentatorId: 'ron-butler',
    commentatorName: 'Ron Butler',
    date: 'Dec 2026',
    sourceLabel: '@ronmortgageguy on X',
    tone: 'rose',
    headline: 'Warns ~80% chance most 5-Year Fixed rates push back toward 5% in 2027',
    quote:
      '“All the ‘affordability’ created by falling house prices is wiped out by rising mortgage rates. The critical problem is first-time buyers.”',
    eli5: 'Even if house prices drop slightly, higher bond yields pushing rates near 5% keep monthly payments tough — always stress-test your budget higher before buying.',
    actionLabel: 'Test +0.50% Rate Shock',
    actionTab: 'buy',
    actionAnchor: 'calculator-section',
  },
  {
    id: 'ron-gta-condos',
    commentatorId: 'ron-butler',
    commentatorName: 'Ron Butler',
    date: '2026',
    sourceLabel: 'Angry Mortgage / CTV News',
    tone: 'rose',
    headline: 'Tiny GTA investor condos face a multi-year hangover (closer to 2027–2028)',
    quote: '“Sub-500 sq ft investment condos are not just dead — they’re buried.”',
    eli5: "Too many cramped investor boxes were built at peak prices; buyers today have tons of choice and shouldn't overpay for tiny layouts.",
    actionLabel: 'Compare Condo vs. Freehold',
    actionTab: 'pro',
    actionAnchor: 'house-tour-compare-section',
  },
  {
    id: 'tom-storey-gta-overpaying',
    commentatorId: 'tom-storey',
    commentatorName: 'Tom Storey',
    date: 'Dec 2026',
    sourceLabel: 'Tom Storey YouTube',
    tone: 'amber',
    headline: 'GTA condos sit unsold while turnkey family homes still draw competition',
    quote:
      'Highlights the two-speed Toronto market: most condos struggle to sell, while some buyers still overpay on renovated family homes without checking comparables.',
    eli5: 'Not every home in the same city behaves the same — condos give buyers massive bargaining power, while move-in-ready family houses still need careful price checks.',
    actionLabel: 'Check If a Listing Is Overpriced',
    actionTab: 'pro',
    actionAnchor: 'deal-checker-section',
  },
  {
    id: 'pasalis-condo-values',
    commentatorId: 'move-smartly',
    commentatorName: 'John Pasalis (Move Smartly)',
    date: 'Dec 2026',
    sourceLabel: 'Move Smartly YouTube',
    tone: 'rose',
    headline: 'Questions whether new pre-construction condo prices are artificially inflated',
    quote:
      'Breaks down the wide gap between developer asking prices and real resale condo values across Toronto and the GTA.',
    eli5: 'Brand-new builder condos often cost much more per square foot than a nearly identical 5-year-old resale condo right next door — always compare both and check closing levies.',
    actionLabel: 'Scan a Pre-Con Contract for Levies',
    actionTab: 'contract',
    actionAnchor: 'contract-scanner-section',
  },
  {
    id: 'owen-bigland-bc-buyers',
    commentatorId: 'owen-bigland',
    commentatorName: 'Owen Bigland',
    date: 'Dec 2026',
    sourceLabel: 'Owen Bigland YouTube',
    tone: 'emerald',
    headline: 'Vancouver is a Buyer’s Market — focus on quality & holding power',
    quote:
      'Notes that while Greater Vancouver favours buyers with more choice, picking the right floorplan, strata building, and long-term budget matters more than trying to time the exact bottom.',
    eli5: 'In a slow buyer’s market, take your time to inspect strata documents and pick a livable home you can comfortably hold for 5+ years.',
    actionLabel: 'Test Buy Now vs. Wait 1 Year',
    actionTab: 'pro',
    actionAnchor: 'buy-vs-wait-section',
  },
  {
    id: 'brad-mccallum-calgary',
    commentatorId: 'brad-mccallum',
    commentatorName: 'Brad McCallum',
    date: 'Dec 2026',
    sourceLabel: 'Brad McCallum YouTube',
    tone: 'emerald',
    headline: 'Calgary stays relatively affordable with active new-home builder supply',
    quote:
      'Tracks expanding Calgary communities, new home builders entering suburban master-planned areas, and steady migration compared to pricier Ontario & BC.',
    eli5: 'Calgary’s no-Land-Transfer-Tax advantage and active new construction give buyers much more house per dollar than Toronto or Vancouver.',
    actionLabel: 'Compare Calgary vs. Toronto',
    actionTab: 'pro',
    actionAnchor: 'city-compare-heading',
  },
  {
    id: 'ron-renewal-wave',
    commentatorId: 'ron-butler',
    commentatorName: 'Ron Butler',
    date: '2026',
    sourceLabel: 'Debt Free in 30 Podcast',
    tone: 'amber',
    headline: '2026–2027 Mortgage Renewal Wave is a real monthly cash-flow test',
    quote: '“Renewal is a cash-flow test, not a crystal ball.”',
    eli5: 'Homeowners leaving low pandemic rates face bigger monthly bills — check your renewal payment and penalty math 4–6 months ahead.',
    actionLabel: 'Check Renewal / Break Penalty',
    actionTab: 'own',
    actionAnchor: 'break-mortgage-section',
  },
  {
    id: 'ron-moving-costs',
    commentatorId: 'ron-butler',
    commentatorName: 'Ron Butler',
    date: '2026',
    sourceLabel: 'The Wealthy Barber #49',
    tone: 'amber',
    headline: 'Moving homes eats far more equity than most Canadians expect',
    quote:
      'Reminds owners that Realtor commissions + sales tax, Land Transfer Tax, legal fees, and penalties add up fast when upgrading.',
    eli5: 'Always subtract every single selling and closing bill before assuming how much cash you will have left for your next house.',
    actionLabel: 'Calculate Real Seller Net Cash',
    actionTab: 'own',
    actionAnchor: 'seller-proceeds-section',
  },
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
  return d.toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export default function RonButlerTakes({ city, onJumpToTool, lang = 'en' }) {
  const [liveFeed, setLiveFeed] = useState(null);
  const [feedStatus, setFeedStatus] = useState('loading'); // 'loading' | 'loaded' | 'unavailable'
  const [selectedVoice, setSelectedVoice] = useState('all');
  const [showAllVideos, setShowAllVideos] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadLiveCommentators() {
      try {
        const liveRes = await fetch('/api/commentators-feed');
        const ct = liveRes.headers.get('content-type') || '';
        if (liveRes.ok && ct.includes('application/json')) {
          const liveJson = await liveRes.json();
          if (!cancelled && liveJson?.videos?.length) {
            setLiveFeed(liveJson);
            setFeedStatus('loaded');
            return;
          }
        }
      } catch {
        // Fallback to static daily snapshot below
      }
      try {
        const staticRes = await fetch('/data/commentators-feed.json');
        if (staticRes.ok) {
          const staticJson = await staticRes.json();
          if (!cancelled && staticJson?.videos?.length) {
            setLiveFeed(staticJson);
            setFeedStatus('loaded');
            return;
          }
        }
      } catch {
        // Fall through to unavailable below
      }
      // No feed loaded: show unavailable rather than invented counts.
      if (!cancelled) setFeedStatus('unavailable');
    }
    loadLiveCommentators();

    return () => {
      cancelled = true;
    };
  }, []);

  const allVideos = liveFeed?.videos || [];
  const filteredVideos =
    selectedVoice === 'all'
      ? allVideos
      : allVideos.filter((v) => v.commentatorId === selectedVoice);

  const filteredPredictions =
    selectedVoice === 'all'
      ? VERIFIED_PREDICTIONS
      : VERIFIED_PREDICTIONS.filter((p) => p.commentatorId === selectedVoice);

  const filteredComments = (liveFeed?.topComments || []).filter(
    (c) => selectedVoice === 'all' || c.commentatorId === selectedVoice
  );

  // Real counts only, derived from the loaded feed's videos. Null while
  // loading, if the feed is unavailable/empty, or if no loaded video
  // carries a tone classification — never a hard-coded fallback.
  const toneCounts = getCommentatorToneCounts(allVideos);
  const cautiousPct = toneCounts ? Math.round((toneCounts.cautious / toneCounts.total) * 100) : 0;
  const balancedPct = toneCounts ? Math.round((toneCounts.balanced / toneCounts.total) * 100) : 0;
  const opportunityPct = toneCounts ? Math.max(0, 100 - cautiousPct - balancedPct) : 0;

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
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                <Radio className="h-3 w-3" />
                5 Channels Scanned Daily
              </span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {t(lang, 'ronSub')}
            </p>
          </div>
        </div>

        {/* Direct Links to Featured Channels */}
        <div className="flex flex-wrap items-center gap-1.5">
          {COMMENTATOR_META.map((ch) => (
            <a
              key={ch.id}
              href={ch.channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 transition hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-emerald-400"
            >
              <span>{ch.name}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          ))}
        </div>
      </div>

      {/* Commentator Mood Bar — real feed counts only, no fallback numbers */}
      {toneCounts ? (
        <div className="mt-5 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-zinc-900 dark:text-zinc-100">
              <Flame className="h-4 w-4 text-amber-500" />
              Commentator Mood Pulse (Across {toneCounts.total} Classified Videos From the Feed)
            </span>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold tabular-nums">
              <span className="text-rose-600 dark:text-rose-400">
                {cautiousPct}% Cautious ({toneCounts.cautious}/{toneCounts.total})
              </span>
              <span className="text-zinc-400">•</span>
              <span className="text-amber-600 dark:text-amber-400">
                {balancedPct}% Data / Neutral ({toneCounts.balanced}/{toneCounts.total})
              </span>
              <span className="text-zinc-400">•</span>
              <span className="text-emerald-700 dark:text-emerald-400">
                {opportunityPct}% Buyer Tips ({toneCounts.opportunity}/{toneCounts.total})
              </span>
            </div>
          </div>

          <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div className="bg-rose-500 transition-all" style={{ width: `${cautiousPct}%` }} />
            <div className="bg-amber-400 transition-all" style={{ width: `${balancedPct}%` }} />
            <div className="bg-emerald-500 transition-all" style={{ width: `${opportunityPct}%` }} />
          </div>

          <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            <strong>How this % is made:</strong> a simple keyword match on each loaded
            video&apos;s title and description — caution words (e.g. crash, warning, trap) are
            checked first, then buyer/opportunity words (e.g. deal, opportunity, best); anything
            else counts as neutral. It does not watch the videos or measure each
            commentator&apos;s actual view, and a single title word can misclassify a video — treat
            it as a rough headline-word tally for {city.shortName} ({city.province}) viewing, not
            a sentiment measurement.
          </p>
        </div>
      ) : (
        <div className="mt-5 rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5 font-bold text-zinc-900 dark:text-zinc-100">
            <Flame className="h-4 w-4 text-amber-500" />
            Commentator Mood Pulse
          </span>{' '}
          {feedStatus === 'loading'
            ? '— loading the latest videos; mood counts appear only once the real feed loads.'
            : '— unavailable right now because the video feed did not load. No mood percentages are shown without real feed counts.'}
        </div>
      )}

      {/* Commentator Filter Pills */}
      <div className="mt-5 flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter by Canadian real estate commentator">
        <button
          type="button"
          role="tab"
          aria-selected={selectedVoice === 'all'}
          onClick={() => {
            setSelectedVoice('all');
            setShowAllVideos(false);
          }}
          className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            selectedVoice === 'all'
              ? 'bg-zinc-900 text-white dark:bg-emerald-500 dark:text-zinc-950'
              : 'border border-zinc-200 bg-zinc-50 text-zinc-600 hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300'
          }`}
        >
          All 5 Voices (
          {feedStatus === 'loaded'
            ? allVideos.length
            : feedStatus === 'loading'
            ? 'loading…'
            : 'unavailable'}
          )
        </button>
        {COMMENTATOR_META.map((ch) => {
          const active = selectedVoice === ch.id;
          return (
            <button
              key={ch.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSelectedVoice(ch.id);
                setShowAllVideos(true);
              }}
              className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-zinc-900 text-white dark:bg-emerald-500 dark:text-zinc-950'
                  : 'border border-zinc-200 bg-zinc-50 text-zinc-600 hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300'
              }`}
            >
              {ch.short}
            </button>
          );
        })}
      </div>

      {/* LIVE DAILY YOUTUBE EPISODES GRID */}
      {filteredVideos.length > 0 ? (
        <div className="mt-5 rounded-2xl border border-zinc-200/90 bg-zinc-50/70 p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-950/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live Daily YouTube Scan
                </span>
                <h3 className="font-display text-sm font-bold text-zinc-950 sm:text-base dark:text-white">
                  Newest Episodes &amp; Market Takes
                </h3>
              </div>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Refreshes automatically every 6 hours from all 5 official YouTube feeds — zero manual updates needed.
              </p>
            </div>

            {filteredVideos.length > 6 ? (
              <button
                type="button"
                onClick={() => setShowAllVideos((s) => !s)}
                className="min-h-[34px] rounded-xl border border-zinc-200 bg-white px-3 py-1 text-xs font-semibold text-zinc-700 transition hover:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                {showAllVideos ? 'Show top 6' : `Show all ${filteredVideos.length}`}
              </button>
            ) : null}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {(showAllVideos ? filteredVideos : filteredVideos.slice(0, 6)).map((vid) => (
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
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-transparent" />
                  <span className="absolute top-2 left-2 rounded-md bg-zinc-950/85 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                    {vid.commentatorName}
                  </span>
                  <span className="absolute top-2 right-2 rounded-md bg-zinc-950/75 px-2 py-0.5 text-[10px] font-semibold text-zinc-200">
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

          {/* Live Top Viewer Comments across all 5 channels */}
          {filteredComments.length > 0 ? (
            <div className="mt-5 border-t border-zinc-200/80 pt-4 dark:border-zinc-800">
              <div className="flex items-center gap-1.5">
                <MessageSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  Top Viewer Comments Across Recent Episodes
                </h4>
              </div>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {filteredComments.map((c, idx) => (
                  <div
                    key={`${c.videoId}-${idx}`}
                    className="rounded-xl border border-zinc-200/80 bg-white p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <p className="leading-relaxed text-zinc-700 dark:text-zinc-300">&ldquo;{c.text}&rdquo;</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                        {c.author} • on {c.commentatorName}
                      </span>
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
              New episodes &amp; descriptions from all 5 commentators refresh automatically every day. Tap any video above to watch it and read viewer comments on YouTube.
            </p>
          )}
        </div>
      ) : null}

      {/* Famous Ron Butler Sayings Strip (shown on All or Ron Butler view) */}
      {selectedVoice === 'all' || selectedVoice === 'ron-butler' ? (
        <div className="mt-6">
          <div className="flex items-center gap-1.5">
            <Quote className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              {t(lang, 'ronSayingsTitle')}
            </h3>
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {RON_SAYINGS.map((item) => (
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
      ) : null}

      {/* Verified Key Predictions & Reality Checks Grid */}
      <div className="mt-6">
        <div className="flex items-center gap-1.5">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
            Key 2026–2027 Predictions &amp; Reality Checks (Explained Simply)
          </h3>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredPredictions.map((item) => {
            const style = toneAccent[item.tone] || toneAccent.amber;
            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border bg-zinc-50/50 p-5 transition hover:bg-white dark:bg-zinc-950/50 dark:hover:bg-zinc-950 ${style.border}`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${style.badge}`}>
                      {item.commentatorName} • {item.date}
                    </span>
                    <span className="text-[11px] font-medium text-zinc-400">
                      {item.sourceLabel}
                    </span>
                  </div>

                  <h4 className="font-display mt-2.5 text-sm font-bold leading-snug text-zinc-950 sm:text-base dark:text-white">
                    {item.headline}
                  </h4>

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
      </div>

      {/* Independence Disclaimer */}
      <div className="mt-5 flex items-start gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-400">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
        <span>
          <strong>Independent summary:</strong> Aggregates public YouTube RSS feeds and summarizes public commentary from Ron Butler, Tom Storey, John Pasalis (Move Smartly), Owen Bigland, and Brad McCallum for educational tracking. Not affiliated with or endorsed by any commentator, and predictions are opinions — not financial advice.
        </span>
      </div>
    </section>
  );
}
