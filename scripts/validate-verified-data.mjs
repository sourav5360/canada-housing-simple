#!/usr/bin/env node
/**
 * Fail-Fast Build Gate for Mandatory VerifiedMetric Provenance Schema.
 *
 * Validates every VerifiedMetric and VerifiedTimeSeries across all primary data files.
 * Exits with code 1 (failing the production build) if ANY metric has a missing/empty field,
 * invalid unit, non-ISO asOfDate, unapproved source URL domain, duplicate ID, or if any
 * unverified legacy dataset (such as public/data/housing.json) is present.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const VALID_UNITS = new Set(['CAD', 'percent', 'count', 'months', 'index']);
const VALID_METHODS = new Set(['live_api', 'verified_manual_import']);
const ISO_DATE_RE = /^\d{4}-\d{2}(-\d{2})?$/;

const APPROVED_DOMAINS = [
  'www.bankofcanada.ca',
  'bankofcanada.ca',
  'trreb.ca',
  'www.trreb.ca',
  'creastats.crea.ca',
  'stats.crea.ca',
  'www.crea.ca',
  'crea.ca',
  'www.cmhc-schl.gc.ca',
  'cmhc-schl.gc.ca',
  'www.statcan.gc.ca',
  'www150.statcan.gc.ca',
  'statcan.gc.ca',
];

const errors = [];
const seenIds = new Set();
let metricCount = 0;
let seriesCount = 0;

function isApprovedUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'https:') return false;
    return APPROVED_DOMAINS.includes(u.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function validateNonEmptyString(obj, field, ctx) {
  if (typeof obj[field] !== 'string' || obj[field].trim().length === 0) {
    errors.push(`${ctx}: "${field}" must be a non-empty string`);
    return false;
  }
  return true;
}

function validateMetric(metric, ctx) {
  metricCount++;
  if (!metric || typeof metric !== 'object' || Array.isArray(metric)) {
    errors.push(`${ctx}: expected VerifiedMetric object`);
    return;
  }

  if (validateNonEmptyString(metric, 'id', ctx)) {
    if (seenIds.has(metric.id)) {
      errors.push(`${ctx}: duplicate VerifiedMetric id "${metric.id}"`);
    } else {
      seenIds.add(metric.id);
    }
  }
  validateNonEmptyString(metric, 'label', ctx);

  if (typeof metric.value !== 'number' || !Number.isFinite(metric.value)) {
    errors.push(`${ctx} (${metric.id || 'no-id'}): "value" must be a finite number`);
  }

  if (!VALID_UNITS.has(metric.unit)) {
    errors.push(`${ctx} (${metric.id || 'no-id'}): invalid unit "${metric.unit}"`);
  }

  validateNonEmptyString(metric, 'geography', ctx);

  if (!validateNonEmptyString(metric, 'asOfDate', ctx) || !ISO_DATE_RE.test(metric.asOfDate)) {
    errors.push(`${ctx} (${metric.id || 'no-id'}): "asOfDate" must match YYYY-MM or YYYY-MM-DD (got "${metric.asOfDate}")`);
  }

  validateNonEmptyString(metric, 'sourceName', ctx);

  if (!validateNonEmptyString(metric, 'sourceUrl', ctx) || !isApprovedUrl(metric.sourceUrl)) {
    errors.push(`${ctx} (${metric.id || 'no-id'}): "sourceUrl" must be an https:// URL on an approved primary Canadian domain (got "${metric.sourceUrl}")`);
  }

  if (metric.seriesCodeOrTable !== undefined && (typeof metric.seriesCodeOrTable !== 'string' || !metric.seriesCodeOrTable.trim())) {
    errors.push(`${ctx} (${metric.id || 'no-id'}): optional "seriesCodeOrTable" cannot be empty if provided`);
  }

  if (!VALID_METHODS.has(metric.retrievalMethod)) {
    errors.push(`${ctx} (${metric.id || 'no-id'}): invalid retrievalMethod "${metric.retrievalMethod}"`);
  }
}

function validateTimeSeries(series, ctx) {
  seriesCount++;
  if (!series || typeof series !== 'object') {
    errors.push(`${ctx}: expected VerifiedTimeSeries object`);
    return;
  }
  if (validateNonEmptyString(series, 'id', ctx)) {
    if (seenIds.has(series.id)) {
      errors.push(`${ctx}: duplicate VerifiedTimeSeries id "${series.id}"`);
    } else {
      seenIds.add(series.id);
    }
  }
  validateNonEmptyString(series, 'label', ctx);
  if (!VALID_UNITS.has(series.unit)) {
    errors.push(`${ctx} (${series.id}): invalid unit "${series.unit}"`);
  }
  validateNonEmptyString(series, 'geography', ctx);
  if (!validateNonEmptyString(series, 'asOfDate', ctx) || !ISO_DATE_RE.test(series.asOfDate)) {
    errors.push(`${ctx} (${series.id}): invalid asOfDate "${series.asOfDate}"`);
  }
  validateNonEmptyString(series, 'sourceName', ctx);
  if (!validateNonEmptyString(series, 'sourceUrl', ctx) || !isApprovedUrl(series.sourceUrl)) {
    errors.push(`${ctx} (${series.id}): unapproved sourceUrl "${series.sourceUrl}"`);
  }
  validateNonEmptyString(series, 'seriesCodeOrTable', ctx);
  if (!VALID_METHODS.has(series.retrievalMethod)) {
    errors.push(`${ctx} (${series.id}): invalid retrievalMethod "${series.retrievalMethod}"`);
  }
  if (!Array.isArray(series.points) || series.points.length < 2) {
    errors.push(`${ctx} (${series.id}): points must contain at least 2 verified observations`);
  } else {
    series.points.forEach((pt, idx) => {
      if (typeof pt?.date !== 'string' || !ISO_DATE_RE.test(pt.date)) {
        errors.push(`${ctx} (${series.id}).points[${idx}]: invalid ISO date "${pt?.date}"`);
      }
      if (typeof pt?.value !== 'number' || !Number.isFinite(pt.value)) {
        errors.push(`${ctx} (${series.id}).points[${idx}]: value must be a finite number`);
      }
    });
  }
}

function walkObjectForMetrics(node, ctx) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    node.forEach((item, idx) => walkObjectForMetrics(item, `${ctx}[${idx}]`));
    return;
  }
  // Detect VerifiedTimeSeries
  if (Array.isArray(node.points) && 'seriesCodeOrTable' in node && 'sourceUrl' in node) {
    validateTimeSeries(node, ctx);
    return;
  }
  // Detect VerifiedMetric
  if ('value' in node && 'unit' in node && 'sourceUrl' in node && 'retrievalMethod' in node) {
    validateMetric(node, ctx);
    return;
  }
  for (const [key, val] of Object.entries(node)) {
    walkObjectForMetrics(val, `${ctx}.${key}`);
  }
}

function loadJson(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    errors.push(`Missing required verified dataset file: ${relPath}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (err) {
    errors.push(`Invalid JSON in ${relPath}: ${err.message}`);
    return null;
  }
}

// 1. Ensure legacy unverified files are removed
const legacyForbidden = [
  'public/data/housing.json',
  'public/data/ron-butler.json',
];
for (const rel of legacyForbidden) {
  if (fs.existsSync(path.join(ROOT, rel))) {
    errors.push(`Forbidden legacy unverified data file still exists: ${rel} (must be removed)`);
  }
}

// 2. Validate every required primary verified dataset
const requiredDatasets = [
  'public/data/rates.json',
  'src/data/trreb_verified.json',
  'src/data/crea_verified.json',
  'src/data/cmhc_statcan_verified.json',
];

for (const rel of requiredDatasets) {
  const data = loadJson(rel);
  if (data) {
    walkObjectForMetrics(data, rel);
  }
}

// 3. Enforce minimum expected counts so empty files cannot sneak past the gate
if (metricCount < 100) {
  errors.push(`Expected at least 100 VerifiedMetric entries across primary datasets, found only ${metricCount}`);
}
if (seriesCount < 10) {
  errors.push(`Expected at least 10 VerifiedTimeSeries entries across primary datasets, found only ${seriesCount}`);
}

if (errors.length > 0) {
  console.error(`\n[VERIFY-DATA FAILED] ${errors.length} schema/provenance error(s):\n`);
  for (const e of errors.slice(0, 40)) {
    console.error(`  - ${e}`);
  }
  if (errors.length > 40) {
    console.error(`  ... and ${errors.length - 40} more errors.`);
  }
  process.exit(1);
}

console.log(
  `[VERIFY-DATA PASSED] Validated ${metricCount} VerifiedMetric entries and ${seriesCount} VerifiedTimeSeries across ${requiredDatasets.length} primary Canadian datasets (0 errors).`
);
