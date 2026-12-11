/**
 * Free Netlify Function (v2) serving live Bank of Canada Valet API interest rates
 * at /api/rates with CDN caching (1 hr fresh, 24 hr stale-while-revalidate).
 *
 * Fetches the 2 most recent observations so rate-change arrows update automatically
 * the moment the Bank of Canada publishes a new decision!
 */

const ENDPOINTS = {
  policyRate: {
    url: 'https://www.bankofcanada.ca/valet/observations/V39079/json?recent=2',
    series: ['V39079'],
  },
  primeRate: {
    url: 'https://www.bankofcanada.ca/valet/observations/V80691311/json?recent=2',
    series: ['V80691311'],
  },
  postedFiveYear: {
    url: 'https://www.bankofcanada.ca/valet/observations/V80691335/json?recent=2',
    series: ['V80691335'],
  },
  uninsuredMortgages: {
    url: 'https://www.bankofcanada.ca/valet/observations/V122667786,V122667782/json?recent=2',
    series: ['V122667786', 'V122667782'],
  },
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

export default async () => {
  try {
    const [policyJson, primeJson, postedJson, uninsuredJson] = await Promise.all([
      fetchJson(ENDPOINTS.policyRate.url),
      fetchJson(ENDPOINTS.primeRate.url),
      fetchJson(ENDPOINTS.postedFiveYear.url),
      fetchJson(ENDPOINTS.uninsuredMortgages.url),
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

    return Response.json(payload, {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=300',
        'Netlify-CDN-Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Unable to fetch live Bank of Canada rates' },
      {
        status: 502,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  }
};

export const config = {
  path: '/api/rates',
  method: ['GET'],
};
