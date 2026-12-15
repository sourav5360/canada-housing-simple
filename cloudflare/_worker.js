/**
 * Cloudflare Pages Advanced Mode Worker (_worker.js)
 * Serves:
 *  - GET /api/rates           -> Live Bank of Canada Valet API rates (cached 1 hr at Cloudflare Edge)
 *  - GET /api/ron-butler-feed -> Live daily Angry Mortgage (@angrymortgage) YouTube RSS feed
 *                                + optional Top Viewer Comments when free YOUTUBE_API_KEY env var is set
 *                                (cached 6 hrs at Cloudflare Edge — $0/month forever!)
 *  - POST /api/feedback       -> Saves user feedback permanently into Cloudflare D1 (FEEDBACK_DB)
 *  - Everything else          -> env.ASSETS.fetch(request) (static assets via Cloudflare Pages CDN)
 */

const ENDPOINTS = {
  policyRate: 'https://www.bankofcanada.ca/valet/observations/V39079/json?recent=2',
  primeRate: 'https://www.bankofcanada.ca/valet/observations/V80691311/json?recent=2',
  postedFiveYear: 'https://www.bankofcanada.ca/valet/observations/V80691335/json?recent=2',
  uninsuredMortgages: 'https://www.bankofcanada.ca/valet/observations/V122667786,V122667782/json?recent=2',
};

const ANGRY_MORTGAGE_CHANNEL_ID = 'UC8vl-_vvvf7VZcxKPJ-v-Xg';
const ANGRY_MORTGAGE_RSS = `https://www.youtube.com/feeds/videos.xml?channel_id=${ANGRY_MORTGAGE_CHANNEL_ID}`;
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

async function handleRates(request, ctx) {
  const cache = caches.default;
  const cacheKey = new Request(new URL('/api/rates', request.url).toString(), { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  try {
    const [policyJson, primeJson, postedJson, uninsuredJson] = await Promise.all([
      fetchJson(ENDPOINTS.policyRate),
      fetchJson(ENDPOINTS.primeRate),
      fetchJson(ENDPOINTS.postedFiveYear),
      fetchJson(ENDPOINTS.uninsuredMortgages),
    ]);

    const policy = extractPair(policyJson, 'V39079');
    const prime = extractPair(primeJson, 'V80691311');
    const posted = extractPair(postedJson, 'V80691335');
    const fixed = extractPair(uninsuredJson, 'V122667786');
    const variable = extractPair(uninsuredJson, 'V122667782');

    if (prime.value < policy.value) {
      throw new Error('Prime rate unexpectedly below policy rate');
    }

    const lastUpdated = [policy.date, prime.date, posted.date, fixed.date].sort().at(-1);

    const payload = {
      source: 'Bank of Canada (Valet API — Live)',
      sourceUrl: 'https://www.bankofcanada.ca/valet/docs',
      lastUpdated,
      rates: {
        policyRate: { series: 'V39079', label: 'Bank of Canada Policy Rate', value: policy.value, previousValue: policy.previousValue, date: policy.date },
        primeRate: { series: 'V80691311', label: 'Bank Prime Rate', value: prime.value, previousValue: prime.previousValue, date: prime.date },
        postedFiveYear: { series: 'V80691335', label: '5-Year Posted Mortgage Rate', value: posted.value, previousValue: posted.previousValue, date: posted.date },
        fixedFiveYear: { series: 'V122667786', label: 'Typical 5-Year Fixed Mortgage', value: fixed.value, previousValue: fixed.previousValue, date: fixed.date },
        variableFiveYear: { series: 'V122667782', label: 'Typical 5-Year Variable Mortgage', value: variable.value, previousValue: variable.previousValue, date: variable.date },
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

function classifyVideo(title, description) {
  const hay = `${title} ${description}`.toLowerCase();
  const tags = [];
  if (/\b(rate|bond|boc|bank of canada|fixed|variable|mortgage rate)\b/.test(hay)) tags.push('Interest Rates');
  if (/\b(condo|pre-?con|developer|tower|assignment)\b/.test(hay)) tags.push('Condos & Pre-Con');
  if (/\b(ontario|toronto|gta|brampton|mississauga|vancouver|bc)\b/.test(hay)) tags.push('Ontario / GTA');
  if (/\b(renewal|renew|payment shock|amortization|delinquen|power of sale)\b/.test(hay)) tags.push('Renewals & Stress');
  if (/\b(crash|bad|disaster|worse|drop|fall|recession|unemployment|economy)\b/.test(hay)) tags.push('Market Warning');
  if (tags.length === 0) tags.push('Housing Update');
  return tags.slice(0, 3);
}

function isLowSignalShortTitle(title, description) {
  if (description && description.length >= 25) return false;
  const clean = title.trim();
  if (/^#/.test(clean)) return true;
  if (/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2},?\s+\d{4}$/i.test(clean)) return true;
  return clean.length < 14;
}

function cleanSummary(desc) {
  const normalized = String(desc || '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) return 'Watch this episode directly on the Angry Mortgage Podcast YouTube channel for Ron Butler’s full breakdown.';
  return normalized.length > 180 ? `${normalized.slice(0, 177).trim()}...` : normalized;
}

function parseYouTubeRss(xmlText) {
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
        title,
        url: `https://www.youtube.com/watch?v=${videoId}`,
        thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        published,
        publishedDate: published ? published.slice(0, 10) : '',
        views,
        summary: cleanSummary(description),
        hasRichDescription: description.length >= 25,
        tags: classifyVideo(title, description),
        lowSignalShort: isLowSignalShortTitle(title, description),
      };
    })
    .filter(Boolean);

  // Prefer full episodes & titled segments over untitled date-only shorts
  const primary = allVideos.filter((v) => !v.lowSignalShort);
  const selected = (primary.length >= 4 ? primary : allVideos).slice(0, 6);
  return selected.map(({ lowSignalShort, ...rest }) => rest);
}

async function fetchTopYouTubeComments(videos, apiKey) {
  if (!apiKey) return [];
  const targets = videos.filter((v) => v.hasRichDescription).slice(0, 2);
  const picks = targets.length > 0 ? targets : videos.slice(0, 2);

  const results = await Promise.allSettled(
    picks.map(async (vid) => {
      const url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${encodeURIComponent(
        vid.videoId
      )}&order=relevance&maxResults=3&textFormat=plainText&key=${encodeURIComponent(apiKey)}`;
      const json = await fetchJson(url);
      return (json.items || []).map((item) => {
        const top = item?.snippet?.topLevelComment?.snippet;
        const text = String(top?.textDisplay || '').replace(/\s+/g, ' ').trim();
        return {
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
    .slice(0, 5);
}

async function handleRonButlerFeed(request, env, ctx) {
  const cache = caches.default;
  const cacheKey = new Request(new URL('/api/ron-butler-feed', request.url).toString(), { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let xmlText = '';
    try {
      const res = await fetch(ANGRY_MORTGAGE_RSS, {
        signal: controller.signal,
        headers: { Accept: 'application/atom+xml, application/xml, text/xml' },
      });
      if (!res.ok) throw new Error(`YouTube RSS HTTP ${res.status}`);
      xmlText = await res.text();
    } finally {
      clearTimeout(timer);
    }

    const videos = parseYouTubeRss(xmlText);
    const hasCommentsKey = Boolean(env?.YOUTUBE_API_KEY);
    const topComments = hasCommentsKey
      ? await fetchTopYouTubeComments(videos, env.YOUTUBE_API_KEY)
      : [];

    const payload = {
      channelTitle: 'Angry Mortgage Podcast (Ron Butler)',
      channelId: ANGRY_MORTGAGE_CHANNEL_ID,
      channelUrl: 'https://www.youtube.com/@angrymortgage',
      fetchedAt: new Date().toISOString(),
      commentsEnabled: hasCommentsKey,
      videos,
      topComments,
    };

    const response = Response.json(payload, {
      status: 200,
      headers: {
        // Auto-refreshes every 6 hours at the Cloudflare Edge (4x/day for $0/month!)
        'Cache-Control': 'public, max-age=1800, s-maxage=21600, stale-while-revalidate=86400',
      },
    });

    if (ctx && typeof ctx.waitUntil === 'function') {
      ctx.waitUntil(cache.put(cacheKey, response.clone()));
    }
    return response;
  } catch (err) {
    console.error(JSON.stringify({ event: 'ron_butler_feed_error', message: err instanceof Error ? err.message : String(err) }));
    return Response.json(
      { error: err instanceof Error ? err.message : 'Unable to fetch Angry Mortgage YouTube feed' },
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

    if (url.pathname === '/api/ron-butler-feed' && request.method === 'GET') {
      return handleRonButlerFeed(request, env, ctx);
    }

    if (url.pathname === '/api/feedback' && request.method === 'POST') {
      return handleFeedback(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};
