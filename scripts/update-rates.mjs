#!/usr/bin/env node
/**
 * Fetches live Canadian interest rates & 5-year benchmark rate history from the
 * official Bank of Canada Valet API (no API key required) and writes strict
 * VerifiedMetric / VerifiedTimeSeries JSON to public/data/rates.json.
 *
 * Safety:
 *  - Validates every API response and numeric value before writing.
 *  - Exits with code 1 without modifying public/data/rates.json on any error.
 */

import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(__dirname, '..', 'public', 'data', 'rates.json');

const VALET_BASE = 'https://www.bankofcanada.ca/valet/observations';
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const SERIES_CONFIG = {
  policyRate: {
    id: 'boc-policy-rate',
    code: 'V39079',
    label: 'Bank of Canada Policy Interest Rate',
    url: `${VALET_BASE}/V39079/json?recent=2`,
  },
  primeRate: {
    id: 'boc-prime-rate',
    code: 'V80691311',
    label: 'Chartered Bank Prime Business Rate',
    url: `${VALET_BASE}/V80691311/json?recent=2`,
  },
  gocFiveYearBondYield: {
    id: 'boc-goc-5yr-bond-yield',
    code: 'BD.CDN.5YR.DQ.YLD',
    label: 'Government of Canada 5-Year Benchmark Bond Yield',
    url: `${VALET_BASE}/BD.CDN.5YR.DQ.YLD/json?recent=2`,
  },
  postedFiveYear: {
    id: 'boc-5yr-posted-mortgage',
    code: 'V80691335',
    label: 'Conventional 5-Year Posted Mortgage Rate',
    url: `${VALET_BASE}/V80691335/json?recent=2`,
  },
  fixedFiveYear: {
    id: 'boc-5yr-uninsured-fixed',
    code: 'V122667786',
    label: '5-Year Uninsured Fixed Mortgage Rate (New Funds)',
    url: `${VALET_BASE}/V122667786,V122667782/json?recent=2`,
  },
  variableFiveYear: {
    id: 'boc-5yr-uninsured-variable',
    code: 'V122667782',
    label: '5-Year Uninsured Variable Mortgage Rate (New Funds)',
    url: `${VALET_BASE}/V122667786,V122667782/json?recent=2`,
  },
};

async function fetchJsonWithTimeout(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'CanadaHousingSimple/2.0 (Bank of Canada Valet API consumer)',
      },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText} from ${url}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function parseRate(rawValue, seriesCode) {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    throw new Error(`Missing value for series ${seriesCode}`);
  }
  const parsed = Number.parseFloat(String(rawValue));
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 25) {
    throw new Error(`Out-of-range rate "${rawValue}" for series ${seriesCode}`);
  }
  return Number(parsed.toFixed(2));
}

function extractPair(payload, code) {
  const obs = Array.isArray(payload?.observations)
    ? payload.observations
        .filter((o) => ISO_DATE_RE.test(o?.d || '') && o?.[code]?.v !== undefined && o[code].v !== '')
        .sort((a, b) => a.d.localeCompare(b.d))
    : [];
  if (obs.length === 0) {
    throw new Error(`No observations returned for ${code}`);
  }
  const latest = obs[obs.length - 1];
  const prev = obs.length > 1 ? obs[obs.length - 2] : latest;
  return {
    date: latest.d,
    value: parseRate(latest[code].v, code),
    previousValue: parseRate(prev[code].v, code),
    previousDate: prev.d,
  };
}

function buildMonthlyPoints(payload, code) {
  const byMonth = new Map();
  for (const obs of payload?.observations || []) {
    if (!ISO_DATE_RE.test(obs?.d || '')) continue;
    const raw = obs?.[code]?.v;
    if (raw === undefined || raw === null || raw === '') continue;
    const num = Number.parseFloat(String(raw));
    if (!Number.isFinite(num)) continue;
    // Keep the latest observation in each YYYY-MM month
    byMonth.set(obs.d.slice(0, 7), Number(num.toFixed(2)));
  }
  return [...byMonth.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, value]) => ({ date, value }));
}

function toVerifiedMetric(cfg, obs) {
  return {
    id: cfg.id,
    label: cfg.label,
    value: obs.value,
    previousValue: obs.previousValue,
    previousDate: obs.previousDate,
    unit: 'percent',
    geography: 'Canada',
    asOfDate: obs.date,
    sourceName: 'Bank of Canada Valet API',
    sourceUrl: `${VALET_BASE}/${cfg.code}/json`,
    seriesCodeOrTable: cfg.code,
    retrievalMethod: 'live_api',
  };
}

async function main() {
  console.log('Fetching live & 5-year historical rates from Bank of Canada Valet API...');

  const fiveYearsAgo = new Date();
  fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5);
  const startDate = `${fiveYearsAgo.getFullYear()}-${String(fiveYearsAgo.getMonth() + 1).padStart(2, '0')}-01`;

  const historyPolicyUrl = `${VALET_BASE}/V39079/json?start_date=${startDate}`;
  const historyBondUrl = `${VALET_BASE}/BD.CDN.5YR.DQ.YLD/json?start_date=${startDate}`;

  const [policyJson, primeJson, bondJson, postedJson, uninsuredJson, histPolicyJson, histBondJson] =
    await Promise.all([
      fetchJsonWithTimeout(SERIES_CONFIG.policyRate.url),
      fetchJsonWithTimeout(SERIES_CONFIG.primeRate.url),
      fetchJsonWithTimeout(SERIES_CONFIG.gocFiveYearBondYield.url),
      fetchJsonWithTimeout(SERIES_CONFIG.postedFiveYear.url),
      fetchJsonWithTimeout(SERIES_CONFIG.fixedFiveYear.url),
      fetchJsonWithTimeout(historyPolicyUrl),
      fetchJsonWithTimeout(historyBondUrl),
    ]);

  const policy = extractPair(policyJson, 'V39079');
  const prime = extractPair(primeJson, 'V80691311');
  const bond5Yr = extractPair(bondJson, 'BD.CDN.5YR.DQ.YLD');
  const posted = extractPair(postedJson, 'V80691335');
  const fixed = extractPair(uninsuredJson, 'V122667786');
  const variable = extractPair(uninsuredJson, 'V122667782');

  if (prime.value < policy.value) {
    throw new Error(`Unexpected data: prime rate (${prime.value}%) is lower than policy rate (${policy.value}%).`);
  }

  const policyHistoryPoints = buildMonthlyPoints(histPolicyJson, 'V39079');
  const bondHistoryPoints = buildMonthlyPoints(histBondJson, 'BD.CDN.5YR.DQ.YLD');
  if (policyHistoryPoints.length < 12 || bondHistoryPoints.length < 12) {
    throw new Error('Insufficient Bank of Canada historical observations returned.');
  }

  const lastUpdated = [policy.date, prime.date, bond5Yr.date, posted.date, fixed.date].sort().at(-1);

  const nextData = {
    sourceName: 'Bank of Canada Valet API',
    sourceUrl: 'https://www.bankofcanada.ca/valet/docs',
    lastUpdated,
    rates: {
      policyRate: toVerifiedMetric(SERIES_CONFIG.policyRate, policy),
      primeRate: toVerifiedMetric(SERIES_CONFIG.primeRate, prime),
      gocFiveYearBondYield: toVerifiedMetric(SERIES_CONFIG.gocFiveYearBondYield, bond5Yr),
      postedFiveYear: toVerifiedMetric(SERIES_CONFIG.postedFiveYear, posted),
      fixedFiveYear: toVerifiedMetric(SERIES_CONFIG.fixedFiveYear, fixed),
      variableFiveYear: toVerifiedMetric(SERIES_CONFIG.variableFiveYear, variable),
    },
    history: {
      policyRateMonthly: {
        id: 'boc-policy-rate-5yr-monthly',
        label: 'Bank of Canada Policy Interest Rate (5-Year Monthly History)',
        unit: 'percent',
        geography: 'Canada',
        asOfDate: policyHistoryPoints[policyHistoryPoints.length - 1].date,
        sourceName: 'Bank of Canada Valet API',
        sourceUrl: `${VALET_BASE}/V39079/json`,
        seriesCodeOrTable: 'V39079',
        retrievalMethod: 'live_api',
        points: policyHistoryPoints,
      },
      gocFiveYearBondMonthly: {
        id: 'boc-goc-5yr-bond-5yr-monthly',
        label: 'GoC 5-Year Benchmark Bond Yield (5-Year Monthly History)',
        unit: 'percent',
        geography: 'Canada',
        asOfDate: bondHistoryPoints[bondHistoryPoints.length - 1].date,
        sourceName: 'Bank of Canada Valet API',
        sourceUrl: `${VALET_BASE}/BD.CDN.5YR.DQ.YLD/json`,
        seriesCodeOrTable: 'BD.CDN.5YR.DQ.YLD',
        retrievalMethod: 'live_api',
        points: bondHistoryPoints,
      },
    },
  };

  await mkdir(dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, `${JSON.stringify(nextData, null, 2)}\n`, 'utf8');

  console.log(
    `Successfully updated ${OUTPUT_PATH} — Policy: ${policy.value}% (${policy.date}) | Prime: ${prime.value}% | GoC 5Y Bond: ${bond5Yr.value}% | 5Y Fixed: ${fixed.value}% | 5Y Variable: ${variable.value}%`
  );
}

main().catch((err) => {
  console.error('ERROR: Failed to update Bank of Canada rates. Existing rates.json was NOT modified.');
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
