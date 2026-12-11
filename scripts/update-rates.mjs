#!/usr/bin/env node
/**
 * Fetches live Canadian interest rates from the free Bank of Canada Valet API
 * and writes validated output to public/data/rates.json.
 *
 * Usage:
 *   node scripts/update-rates.mjs
 *
 * Safety:
 *   - Validates every API response and numeric value before writing.
 *   - If any request fails or returns unexpected data, exits with code 1
 *     and leaves public/data/rates.json untouched.
 *   - Output is deterministic based on Bank of Canada observation dates so
 *     GitHub Actions only commits when rate values or dates actually change.
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(__dirname, '..', 'public', 'data', 'rates.json');

const ENDPOINTS = {
  policyRate: {
    url: 'https://www.bankofcanada.ca/valet/observations/V39079/json?recent=1',
    series: ['V39079'],
  },
  primeRate: {
    url: 'https://www.bankofcanada.ca/valet/observations/V80691311/json?recent=1',
    series: ['V80691311'],
  },
  postedFiveYear: {
    url: 'https://www.bankofcanada.ca/valet/observations/V80691335/json?recent=1',
    series: ['V80691335'],
  },
  uninsuredMortgages: {
    url: 'https://www.bankofcanada.ca/valet/observations/V122667786,V122667782/json?recent=1',
    series: ['V122667786', 'V122667782'],
  },
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

async function fetchJsonWithTimeout(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'CanadaRealEstateTracker/1.0 (Bank of Canada Valet API consumer)',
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

function extractObservation(payload, seriesCodes, label) {
  if (!payload || !Array.isArray(payload.observations) || payload.observations.length === 0) {
    throw new Error(`No observations returned for ${label}`);
  }

  const latest = payload.observations[payload.observations.length - 1];
  if (!latest || typeof latest.d !== 'string' || !ISO_DATE_RE.test(latest.d)) {
    throw new Error(`Invalid or missing observation date for ${label}`);
  }

  const values = {};
  for (const code of seriesCodes) {
    const entry = latest[code];
    if (!entry || typeof entry !== 'object') {
      throw new Error(`Missing series object ${code} in ${label}`);
    }
    values[code] = parseRate(entry.v, code);
  }

  return {
    date: latest.d,
    values,
  };
}

async function readExistingRates() {
  try {
    const raw = await readFile(OUTPUT_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function resolvePreviousRate(existing, key, newValue) {
  const prevStored = existing?.rates?.[key]?.value;
  const prevPrevious = existing?.rates?.[key]?.previousValue;

  if (typeof prevStored === 'number' && Number.isFinite(prevStored)) {
    if (prevStored !== newValue) {
      return prevStored;
    }
    if (typeof prevPrevious === 'number' && Number.isFinite(prevPrevious)) {
      return prevPrevious;
    }
    return prevStored;
  }
  return newValue;
}

async function main() {
  console.log('Fetching live interest rates from Bank of Canada Valet API...');

  const [policyJson, primeJson, postedJson, uninsuredJson] = await Promise.all([
    fetchJsonWithTimeout(ENDPOINTS.policyRate.url),
    fetchJsonWithTimeout(ENDPOINTS.primeRate.url),
    fetchJsonWithTimeout(ENDPOINTS.postedFiveYear.url),
    fetchJsonWithTimeout(ENDPOINTS.uninsuredMortgages.url),
  ]);

  const policy = extractObservation(policyJson, ENDPOINTS.policyRate.series, 'Policy Rate (V39079)');
  const prime = extractObservation(primeJson, ENDPOINTS.primeRate.series, 'Prime Rate (V80691311)');
  const posted = extractObservation(postedJson, ENDPOINTS.postedFiveYear.series, '5-Year Posted Rate (V80691335)');
  const uninsured = extractObservation(
    uninsuredJson,
    ENDPOINTS.uninsuredMortgages.series,
    'Uninsured 5-Year Fixed & Variable Rates (V122667786, V122667782)'
  );

  const policyValue = policy.values.V39079;
  const primeValue = prime.values.V80691311;
  const postedValue = posted.values.V80691335;
  const fixed5YearValue = uninsured.values.V122667786;
  const variable5YearValue = uninsured.values.V122667782;

  // Cross-field sanity check: Prime rate should be at least policy rate
  if (primeValue < policyValue) {
    throw new Error(`Unexpected data: prime rate (${primeValue}%) is lower than policy rate (${policyValue}%).`);
  }

  const existing = await readExistingRates();
  const latestObservationDate = [policy.date, prime.date, posted.date, uninsured.date].sort().at(-1);

  const nextData = {
    source: 'Bank of Canada (Valet API)',
    sourceUrl: 'https://www.bankofcanada.ca/valet/docs',
    lastUpdated: latestObservationDate,
    rates: {
      policyRate: {
        series: 'V39079',
        label: 'Bank of Canada Policy Rate',
        value: policyValue,
        previousValue: resolvePreviousRate(existing, 'policyRate', policyValue),
        date: policy.date,
      },
      primeRate: {
        series: 'V80691311',
        label: 'Bank Prime Rate',
        value: primeValue,
        previousValue: resolvePreviousRate(existing, 'primeRate', primeValue),
        date: prime.date,
      },
      postedFiveYear: {
        series: 'V80691335',
        label: '5-Year Posted Mortgage Rate',
        value: postedValue,
        previousValue: resolvePreviousRate(existing, 'postedFiveYear', postedValue),
        date: posted.date,
      },
      fixedFiveYear: {
        series: 'V122667786',
        label: 'Typical 5-Year Fixed Mortgage',
        value: fixed5YearValue,
        previousValue: resolvePreviousRate(existing, 'fixedFiveYear', fixed5YearValue),
        date: uninsured.date,
      },
      variableFiveYear: {
        series: 'V122667782',
        label: 'Typical 5-Year Variable Mortgage',
        value: variable5YearValue,
        previousValue: resolvePreviousRate(existing, 'variableFiveYear', variable5YearValue),
        date: uninsured.date,
      },
    },
  };

  const serialized = `${JSON.stringify(nextData, null, 2)}\n`;
  await mkdir(dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, serialized, 'utf8');

  console.log(`Successfully updated ${OUTPUT_PATH}`);
  console.log(
    `Policy: ${policyValue}% (${policy.date}) | Prime: ${primeValue}% (${prime.date}) | ` +
      `5Y Fixed: ${fixed5YearValue}% | 5Y Variable: ${variable5YearValue}% | 5Y Posted: ${postedValue}%`
  );
}

main().catch((err) => {
  console.error('ERROR: Failed to update Bank of Canada rates. Existing rates.json was NOT modified.');
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
