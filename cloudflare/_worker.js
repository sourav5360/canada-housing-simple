/**
 * Cloudflare Pages Advanced Mode Worker (_worker.js)
 * Serves:
 *  - GET /api/rates              -> Live Bank of Canada Valet API rates (cached 1 hr at Cloudflare Edge)
 *  - GET /api/commentators-feed  -> Live daily YouTube RSS scan of 5 top Canadian real estate commentators
 *                                   (Ron Butler, Tom Storey, Move Smartly / John Pasalis, Owen Bigland, Brad McCallum)
 *                                   + optional Top Viewer Comments when free YOUTUBE_API_KEY env var is set
 *                                   (cached 6 hrs at Cloudflare Edge — $0/month forever!)
 *  - GET /api/ron-butler-feed    -> Alias returning the same live feed filtered/compatible for Ron Butler
 *  - POST /api/feedback          -> Saves user feedback permanently into Cloudflare D1 (FEEDBACK_DB)
 *  - Everything else             -> env.ASSETS.fetch(request)
 */

const VALET_BASE = 'https://www.bankofcanada.ca/valet/observations';

const ENDPOINTS = {
  policyRate: `${VALET_BASE}/V39079/json?recent=2`,
  primeRate: `${VALET_BASE}/V80691311/json?recent=2`,
  gocFiveYearBondYield: `${VALET_BASE}/BD.CDN.5YR.DQ.YLD/json?recent=2`,
  postedFiveYear: `${VALET_BASE}/V80691335/json?recent=2`,
  uninsuredMortgages: `${VALET_BASE}/V122667786,V122667782/json?recent=2`,
};

const COMMENTATOR_CHANNELS = [
  {
    id: 'ron-butler',
    name: 'Ron Butler',
    channelTitle: 'Angry Mortgage Podcast',
    region: 'National Mortgages & Ontario',
    stance: 'Blunt Mortgage Realist',
    channelId: 'UC8vl-_vvvf7VZcxKPJ-v-Xg',
    channelUrl: 'https://www.youtube.com/@angrymortgage',
  },
  {
    id: 'tom-storey',
    name: 'Tom Storey',
    channelTitle: 'Tom Storey',
    region: 'Toronto & GTA',
    stance: 'Data-First GTA Analyst',
    channelId: 'UCCtAWwBphu0Wh5I4ErLJVKg',
    channelUrl: 'https://www.youtube.com/@TomStorey',
  },
  {
    id: 'move-smartly',
    name: 'John Pasalis',
    channelTitle: 'Move Smartly',
    region: 'GTA / Ontario Data & Condos',
    stance: 'Research & Condo Analyst',
    channelId: 'UCXJ4bggy2Mc1gF7X2IwPMmA',
    channelUrl: 'https://www.youtube.com/@MoveSmartly',
  },
  {
    id: 'owen-bigland',
    name: 'Owen Bigland',
    channelTitle: 'Owen Bigland',
    region: 'Vancouver & BC',
    stance: 'West Coast Market Tracker',
    channelId: 'UCC-tgdyvEjcTFpRcPn-9uFw',
    channelUrl: 'https://www.youtube.com/@OwenBigland',
  },
  {
    id: 'brad-mccallum',
    name: 'Brad McCallum',
    channelTitle: 'Brad McCallum — Calgary',
    region: 'Calgary & Alberta',
    stance: 'Alberta / Calgary Specialist',
    channelId: 'UCvyPq6HwC332dfjW8DPuoKQ',
    channelUrl: 'https://www.youtube.com/@BradMcCallum',
  },
];

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/atom+xml, application/xml, text/xml' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

function parseRate(raw, code) {
  const n = Number.parseFloat(String(raw ?? ''));
  if (!Number.isFinite(n) || n < 0 || n > 25) {
    throw new Error(`Invalid rate for ${code}`);
  }
  return Number(n.toFixed(2));
}

function extractPair(payload, code) {
  const obs = Array.isArray(payload?.observations)
    ? payload.observations
        .filter((o) => ISO_DATE_RE.test(o?.d || '') && o?.[code]?.v !== undefined)
        .sort((a, b) => a.d.localeCompare(b.d))
    : [];
  if (obs.length === 0) throw new Error(`No observations for ${code}`);
  const latest = obs[obs.length - 1];
  const prev = obs.length > 1 ? obs[obs.length - 2] : latest;

  const value = parseRate(latest[code]?.v, code);
  const previousValue = prev?.[code]?.v !== undefined ? parseRate(prev[code].v, code) : value;
  return { date: latest.d, value, previousValue };
}

function buildMonthlyPoints(payload, code) {
  const byMonth = new Map();
  for (const obs of payload?.observations || []) {
    if (!ISO_DATE_RE.test(obs?.d || '')) continue;
    const raw = obs?.[code]?.v;
    if (raw === undefined || raw === null || raw === '') continue;
    const num = Number.parseFloat(String(raw));
    if (!Number.isFinite(num)) continue;
    byMonth.set(obs.d.slice(0, 7), Number(num.toFixed(2)));
  }
  return [...byMonth.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, value]) => ({ date, value }));
}

function toVerifiedRateMetric(id, code, label, pair) {
  return {
    id,
    label,
    value: pair.value,
    previousValue: pair.previousValue,
    unit: 'percent',
    geography: 'Canada',
    asOfDate: pair.date,
    sourceName: 'Bank of Canada Valet API',
    sourceUrl: `${VALET_BASE}/${code}/json`,
    seriesCodeOrTable: code,
    retrievalMethod: 'live_api',
  };
}

async function handleRates(request, ctx) {
  const cache = caches.default;
  const cacheKey = new Request(new URL('/api/rates?schema=v2', request.url).toString(), { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  try {
    const fiveYearsAgo = new Date();
    fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5);
    const startDate = `${fiveYearsAgo.getFullYear()}-${String(fiveYearsAgo.getMonth() + 1).padStart(2, '0')}-01`;

    const [policyJson, primeJson, bondJson, postedJson, uninsuredJson, histPolicyJson, histBondJson] =
      await Promise.all([
        fetchJson(ENDPOINTS.policyRate),
        fetchJson(ENDPOINTS.primeRate),
        fetchJson(ENDPOINTS.gocFiveYearBondYield),
        fetchJson(ENDPOINTS.postedFiveYear),
        fetchJson(ENDPOINTS.uninsuredMortgages),
        fetchJson(`${VALET_BASE}/V39079/json?start_date=${startDate}`),
        fetchJson(`${VALET_BASE}/BD.CDN.5YR.DQ.YLD/json?start_date=${startDate}`),
      ]);

    const policy = extractPair(policyJson, 'V39079');
    const prime = extractPair(primeJson, 'V80691311');
    const bond5Yr = extractPair(bondJson, 'BD.CDN.5YR.DQ.YLD');
    const posted = extractPair(postedJson, 'V80691335');
    const fixed = extractPair(uninsuredJson, 'V122667786');
    const variable = extractPair(uninsuredJson, 'V122667782');

    if (prime.value < policy.value) {
      throw new Error('Prime rate unexpectedly below policy rate');
    }

    const policyMonthly = buildMonthlyPoints(histPolicyJson, 'V39079');
    const bondMonthly = buildMonthlyPoints(histBondJson, 'BD.CDN.5YR.DQ.YLD');
    const lastUpdated = [policy.date, prime.date, bond5Yr.date, posted.date, fixed.date].sort().at(-1);

    const payload = {
      sourceName: 'Bank of Canada Valet API',
      sourceUrl: 'https://www.bankofcanada.ca/valet/docs',
      lastUpdated,
      rates: {
        policyRate: toVerifiedRateMetric('boc-policy-rate', 'V39079', 'Bank of Canada Policy Interest Rate', policy),
        primeRate: toVerifiedRateMetric('boc-prime-rate', 'V80691311', 'Chartered Bank Prime Business Rate', prime),
        gocFiveYearBondYield: toVerifiedRateMetric(
          'boc-goc-5yr-bond-yield',
          'BD.CDN.5YR.DQ.YLD',
          'Government of Canada 5-Year Benchmark Bond Yield',
          bond5Yr
        ),
        postedFiveYear: toVerifiedRateMetric('boc-5yr-posted-mortgage', 'V80691335', 'Conventional 5-Year Posted Mortgage Rate', posted),
        fixedFiveYear: toVerifiedRateMetric('boc-5yr-uninsured-fixed', 'V122667786', '5-Year Uninsured Fixed Mortgage Rate (New Funds)', fixed),
        variableFiveYear: toVerifiedRateMetric('boc-5yr-uninsured-variable', 'V122667782', '5-Year Uninsured Variable Mortgage Rate (New Funds)', variable),
      },
      history: {
        policyRateMonthly: {
          id: 'boc-policy-rate-5yr-monthly',
          label: 'Bank of Canada Policy Interest Rate (5-Year Monthly History)',
          unit: 'percent',
          geography: 'Canada',
          asOfDate: policyMonthly[policyMonthly.length - 1]?.date || policy.date,
          sourceName: 'Bank of Canada Valet API',
          sourceUrl: `${VALET_BASE}/V39079/json`,
          seriesCodeOrTable: 'V39079',
          retrievalMethod: 'live_api',
          points: policyMonthly,
        },
        gocFiveYearBondMonthly: {
          id: 'boc-goc-5yr-bond-5yr-monthly',
          label: 'GoC 5-Year Benchmark Bond Yield (5-Year Monthly History)',
          unit: 'percent',
          geography: 'Canada',
          asOfDate: bondMonthly[bondMonthly.length - 1]?.date || bond5Yr.date,
          sourceName: 'Bank of Canada Valet API',
          sourceUrl: `${VALET_BASE}/BD.CDN.5YR.DQ.YLD/json`,
          seriesCodeOrTable: 'BD.CDN.5YR.DQ.YLD',
          retrievalMethod: 'live_api',
          points: bondMonthly,
        },
      },
    };

    const response = Response.json(payload, {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
      },
    });

    if (ctx && typeof ctx.waitUntil === 'function') {
      ctx.waitUntil(cache.put(cacheKey, response.clone()));
    }
    return response;
  } catch (err) {
    console.error(JSON.stringify({ event: 'rates_error', message: err instanceof Error ? err.message : String(err) }));
    return Response.json(
      { error: err instanceof Error ? err.message : 'Unable to fetch live Bank of Canada rates' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function extractTag(block, tag) {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(re);
  return m ? decodeXmlEntities(m[1]).trim() : '';
}

function classifyVideo(title, description, region) {
  const hay = `${title} ${description}`.toLowerCase();
  const tags = [];
  if (/\b(rate|bond|boc|bank of canada|fixed|variable|mortgage rate)\b/.test(hay)) tags.push('Interest Rates');
  if (/\b(condo|pre-?con|developer|tower|assignment)\b/.test(hay)) tags.push('Condos & Pre-Con');
  if (/\b(ontario|toronto|gta|brampton|mississauga)\b/.test(hay)) tags.push('Ontario / GTA');
  if (/\b(vancouver|bc|surrey|burnaby)\b/.test(hay)) tags.push('Vancouver / BC');
  if (/\b(calgary|alberta|edmonton)\b/.test(hay)) tags.push('Calgary / AB');
  if (/\b(renewal|renew|payment shock|amortization|delinquen|power of sale)\b/.test(hay)) tags.push('Renewals & Stress');
  if (/\b(crash|bad|disaster|worse|drop|fall|overpay|inflated|warning|unfortunate)\b/.test(hay)) tags.push('Caution');
  if (/\b(buyer'?s market|opportunity|deal|builder|guide|right property)\b/.test(hay)) tags.push('Buyer Tip');
  if (tags.length === 0) tags.push(region.split(' ')[0] || 'Housing');
  return tags.slice(0, 3);
}

function detectVideoTone(title, description) {
  const hay = `${title} ${description}`.toLowerCase();
  if (/\b(crash|bad|disaster|worse|overpay|inflated|warning|nuts|unfortunate|drop|fall|trap|shock)\b/.test(hay)) {
    return 'cautious';
  }
  if (/\b(buyer'?s market|opportunity|new builder|deal|rebound|recovery|best)\b/.test(hay)) {
    return 'opportunity';
  }
  return 'balanced';
}

function isLowSignalShortTitle(title, description) {
  if (description && description.length >= 25) return false;
  const clean = title.trim();
  if (/^#/.test(clean)) return true;
  if (/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2},?\s+\d{4}$/i.test(clean)) return true;
  return clean.length < 14;
}

function cleanSummary(desc, channelTitle) {
  const normalized = String(desc || '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) return `Watch this episode directly on ${channelTitle} on YouTube for the full breakdown.`;
  return normalized.length > 175 ? `${normalized.slice(0, 172).trim()}...` : normalized;
}

function parseChannelRss(xmlText, channel) {
  const entries = [...xmlText.matchAll(/<entry>([\s\S]*?)<\/entry>/gi)].map((m) => m[1]);
  const allVideos = entries
    .map((block) => {
      const videoId = extractTag(block, 'yt:videoId');
      const title = extractTag(block, 'title');
      const published = extractTag(block, 'published');
      const description = extractTag(block, 'media:description');
      const viewsMatch = block.match(/<media:statistics[^>]*views="(\d+)"/i);
      const views = viewsMatch ? Number(viewsMatch[1]) : 0;
      if (!videoId || !title) return null;
      return {
        videoId,
        commentatorId: channel.id,
        commentatorName: channel.name,
        channelTitle: channel.channelTitle,
        region: channel.region,
        title,
        url: `https://www.youtube.com/watch?v=${videoId}`,
        thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        published,
        publishedDate: published ? published.slice(0, 10) : '',
        views,
        summary: cleanSummary(description, channel.channelTitle),
        hasRichDescription: description.length >= 25,
        tags: classifyVideo(title, description, channel.region),
        tone: detectVideoTone(title, description),
        lowSignalShort: isLowSignalShortTitle(title, description),
      };
    })
    .filter(Boolean);

  const primary = allVideos.filter((v) => !v.lowSignalShort);
  const selected = (primary.length >= 2 ? primary : allVideos).slice(0, 4);
  return selected.map(({ lowSignalShort, ...rest }) => rest);
}

async function fetchTopCommentsAcrossChannels(videos, apiKey) {
  if (!apiKey) return [];
  // Pick the newest rich episode from each commentator (up to 5 channels = 5 cheap API calls)
  const seen = new Set();
  const picks = [];
  for (const v of videos) {
    if (!seen.has(v.commentatorId)) {
      seen.add(v.commentatorId);
      picks.push(v);
    }
  }

  const results = await Promise.allSettled(
    picks.map(async (vid) => {
      const url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${encodeURIComponent(
        vid.videoId
      )}&order=relevance&maxResults=2&textFormat=plainText&key=${encodeURIComponent(apiKey)}`;
      const json = await fetchJson(url);
      return (json.items || []).map((item) => {
        const top = item?.snippet?.topLevelComment?.snippet;
        const text = String(top?.textDisplay || '').replace(/\s+/g, ' ').trim();
        return {
          commentatorId: vid.commentatorId,
          commentatorName: vid.commentatorName,
          videoId: vid.videoId,
          videoTitle: vid.title,
          author: top?.authorDisplayName || 'YouTube Viewer',
          likes: Number(top?.likeCount || 0),
          publishedDate: String(top?.publishedAt || '').slice(0, 10),
          text: text.length > 220 ? `${text.slice(0, 217).trim()}...` : text,
        };
      });
    })
  );

  return results
    .filter((r) => r.status === 'fulfilled')
    .flatMap((r) => r.value)
    .filter((c) => c.text.length >= 15)
    .sort((a, b) => b.likes - a.likes)
    .slice(0, 8);
}

async function handleCommentatorsFeed(request, env, ctx, ronOnly = false) {
  const cache = caches.default;
  const cachePath = ronOnly ? '/api/ron-butler-feed' : '/api/commentators-feed';
  const cacheKey = new Request(new URL(cachePath, request.url).toString(), { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  try {
    const targetChannels = ronOnly ? [COMMENTATOR_CHANNELS[0]] : COMMENTATOR_CHANNELS;
    const settled = await Promise.allSettled(
      targetChannels.map(async (ch) => {
        const xml = await fetchText(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch.channelId}`);
        return { channel: ch, videos: parseChannelRss(xml, ch) };
      })
    );

    const videos = settled
      .filter((r) => r.status === 'fulfilled')
      .flatMap((r) => r.value.videos)
      .sort((a, b) => (b.published || '').localeCompare(a.published || ''));

    if (videos.length === 0) {
      throw new Error('Could not retrieve any commentator YouTube feeds');
    }

    const hasCommentsKey = Boolean(env?.YOUTUBE_API_KEY);
    const topComments = hasCommentsKey
      ? await fetchTopCommentsAcrossChannels(videos, env.YOUTUBE_API_KEY)
      : [];

    const toneCounts = {
      cautious: videos.filter((v) => v.tone === 'cautious').length,
      balanced: videos.filter((v) => v.tone === 'balanced').length,
      opportunity: videos.filter((v) => v.tone === 'opportunity').length,
    };

    const payload = {
      fetchedAt: new Date().toISOString(),
      commentsEnabled: hasCommentsKey,
      channels: targetChannels.map(({ id, name, channelTitle, region, stance, channelUrl }) => ({
        id,
        name,
        channelTitle,
        region,
        stance,
        channelUrl,
      })),
      toneCounts,
      videos,
      topComments,
    };

    const response = Response.json(payload, {
      status: 200,
      headers: {
        // Auto-refreshes every 6 hours at Cloudflare Edge (4x/day for $0/month!)
        'Cache-Control': 'public, max-age=1800, s-maxage=21600, stale-while-revalidate=86400',
      },
    });

    if (ctx && typeof ctx.waitUntil === 'function') {
      ctx.waitUntil(cache.put(cacheKey, response.clone()));
    }
    return response;
  } catch (err) {
    console.error(JSON.stringify({ event: 'commentators_feed_error', message: err instanceof Error ? err.message : String(err) }));
    return Response.json(
      { error: err instanceof Error ? err.message : 'Unable to fetch Canadian real estate YouTube feeds' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

async function handleFeedback(request, env) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let cityOrTopic = '';
    let details = '';
    let botField = '';

    if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      cityOrTopic = String(form.get('cityOrTopic') || '').trim().slice(0, 200);
      details = String(form.get('details') || '').trim().slice(0, 1000);
      botField = String(form.get('bot-field') || '');
    } else if (contentType.includes('application/json')) {
      const json = await request.json();
      cityOrTopic = String(json?.cityOrTopic || '').trim().slice(0, 200);
      details = String(json?.details || '').trim().slice(0, 1000);
      botField = String(json?.['bot-field'] || '');
    }

    if (botField) {
      return Response.json({ ok: true }, { status: 200 });
    }

    if (!cityOrTopic && !details) {
      return Response.json({ ok: false, error: 'Feedback cannot be empty' }, { status: 400 });
    }

    const createdAt = new Date().toISOString();
    let stored = false;

    if (env?.FEEDBACK_DB) {
      await env.FEEDBACK_DB.prepare(
        'INSERT INTO feedback (city_or_topic, details, created_at) VALUES (?, ?, ?)'
      )
        .bind(cityOrTopic || '(unspecified)', details || '(no details)', createdAt)
        .run();
      stored = true;
    }

    console.log(
      JSON.stringify({
        event: 'user_feedback',
        stored,
        cityOrTopic,
        details,
        timestamp: createdAt,
      })
    );

    return Response.json({ ok: true, stored }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error(JSON.stringify({ event: 'feedback_error', message: String(err) }));
    return Response.json({ ok: false, error: 'Invalid feedback payload' }, { status: 400 });
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/api/rates' && request.method === 'GET') {
      return handleRates(request, ctx);
    }

    if (url.pathname === '/api/commentators-feed' && request.method === 'GET') {
      return handleCommentatorsFeed(request, env, ctx, false);
    }

    if (url.pathname === '/api/ron-butler-feed' && request.method === 'GET') {
      return handleCommentatorsFeed(request, env, ctx, true);
    }

    if (url.pathname === '/api/feedback' && request.method === 'POST') {
      return handleFeedback(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};
