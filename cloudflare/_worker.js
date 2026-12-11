/**
 * Cloudflare Pages Advanced Mode Worker (_worker.js)
 * Serves:
 *  - GET /api/rates     -> Live Bank of Canada Valet API rates (cached 1 hr at Cloudflare Edge)
 *  - POST /api/feedback -> Accepts city/number feedback submissions with structured JSON logging
 *  - Everything else    -> env.ASSETS.fetch(request) (static assets via Cloudflare Pages CDN)
 */

const ENDPOINTS = {
  policyRate: 'https://www.bankofcanada.ca/valet/observations/V39079/json?recent=2',
  primeRate: 'https://www.bankofcanada.ca/valet/observations/V80691311/json?recent=2',
  postedFiveYear: 'https://www.bankofcanada.ca/valet/observations/V80691335/json?recent=2',
  uninsuredMortgages: 'https://www.bankofcanada.ca/valet/observations/V122667786,V122667782/json?recent=2',
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`BoC HTTP ${res.status}`);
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
        policyRate: {
          series: 'V39079',
          label: 'Bank of Canada Policy Rate',
          value: policy.value,
          previousValue: policy.previousValue,
          date: policy.date,
        },
        primeRate: {
          series: 'V80691311',
          label: 'Bank Prime Rate',
          value: prime.value,
          previousValue: prime.previousValue,
          date: prime.date,
        },
        postedFiveYear: {
          series: 'V80691335',
          label: '5-Year Posted Mortgage Rate',
          value: posted.value,
          previousValue: posted.previousValue,
          date: posted.date,
        },
        fixedFiveYear: {
          series: 'V122667786',
          label: 'Typical 5-Year Fixed Mortgage',
          value: fixed.value,
          previousValue: fixed.previousValue,
          date: fixed.date,
        },
        variableFiveYear: {
          series: 'V122667782',
          label: 'Typical 5-Year Variable Mortgage',
          value: variable.value,
          previousValue: variable.previousValue,
          date: variable.date,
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

    if (url.pathname === '/api/feedback' && request.method === 'POST') {
      return handleFeedback(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};
