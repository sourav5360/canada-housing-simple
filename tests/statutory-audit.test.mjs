import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import * as M from '../src/utils/mortgage.js';
import {
  TRREB_VERIFIED,
  CREA_VERIFIED,
  CMHC_STATCAN_VERIFIED,
  VERIFIED_UPCOMING_DATES,
  resolveVerifiedSelection,
} from '../src/data/verifiedCatalog.js';

const ROOT = path.resolve(import.meta.dir, '..');
const ratesJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/rates.json'), 'utf8'));

describe('Zero-Hallucination Provenance Architecture & Statutory Canadian Rules', () => {
  test('legacy unverified files and synthetic generators are completely removed', () => {
    expect(fs.existsSync(path.join(ROOT, 'public/data/housing.json'))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, 'public/data/ron-butler.json'))).toBe(false);
    expect(M.buildTypicalSampleListings).toBeUndefined();
    expect(M.getMunicipalPropertyTaxRate).toBeUndefined();
  });

  test('fail-fast build validator (scripts/validate-verified-data.mjs) passes with 0 errors', () => {
    const out = execSync('bun scripts/validate-verified-data.mjs', { cwd: ROOT, encoding: 'utf8' });
    expect(out).toContain('[VERIFY-DATA PASSED]');
  });

  test('Bank of Canada live Valet API rates enforce VerifiedMetric schema', () => {
    expect(ratesJson.rates.policyRate.seriesCodeOrTable).toBe('V39079');
    expect(ratesJson.rates.gocFiveYearBondYield.seriesCodeOrTable).toBe('BD.CDN.5YR.DQ.YLD');
    expect(ratesJson.rates.policyRate.retrievalMethod).toBe('live_api');
    expect(ratesJson.rates.policyRate.sourceUrl).toContain('https://www.bankofcanada.ca/valet/');
    expect(ratesJson.history.policyRateMonthly.points.length).toBeGreaterThanOrEqual(48);
  });

  test('TRREB mw2611.pdf verified metrics match official November 2026 PDF verbatim', () => {
    expect(TRREB_VERIFIED.sourceUrl).toBe('https://trreb.ca/wp-content/files/market-stats/market-watch/mw2611.pdf');
    expect(TRREB_VERIFIED.areas['gta-all'].metrics.averagePrice.value).toBe(991853);
    expect(TRREB_VERIFIED.areas.brampton.hpiBenchmarks.composite.value).toBe(818700);
    expect(TRREB_VERIFIED.areas.brampton.hpiBenchmarks.detached.value).toBe(962600);
    expect(TRREB_VERIFIED.areas.brampton.hpiBenchmarks.apartment.value).toBe(384600);
    expect(TRREB_VERIFIED.areas.mississauga.hpiBenchmarks.composite.value).toBe(853300);
    expect(TRREB_VERIFIED.areas['city-of-toronto'].hpiBenchmarks.composite.value).toBe(926200);
    expect(TRREB_VERIFIED.areas['new-tecumseth'].hpiBenchmarks.composite.value).toBe(740200);
    // Unreported cells remain strictly null (never guessed!)
    expect(TRREB_VERIFIED.areas.brock.hpiBenchmarks.apartment).toBeNull();
    expect(Object.keys(TRREB_VERIFIED.torontoDistricts).length).toBe(35);
  });

  test('CREA, CMHC & Statistics Canada primary datasets match official tables verbatim', () => {
    expect(CREA_VERIFIED.metrics.nationalAveragePrice.value).toBe(662124);
    expect(CREA_VERIFIED.metrics.nationalSnlr.value).toBe(47.1);
    expect(CREA_VERIFIED.metrics.nationalMonthsOfInventory.value).toBe(5.3);
    expect(CMHC_STATCAN_VERIFIED.nhpiLatest.canada.value).toBe(119.9);
    expect(CMHC_STATCAN_VERIFIED.cmhcRents2Bed.toronto.value).toBe(2046);
    expect(CMHC_STATCAN_VERIFIED.cmhcRents2Bed.vancouver.value).toBe(2419);
    expect(CMHC_STATCAN_VERIFIED.cmhcHousingStarts.CA.value).toBe(258438);
    expect(VERIFIED_UPCOMING_DATES.creaNextRelease).toBe('2027-01-19');
    expect(VERIFIED_UPCOMING_DATES.bocRateDecisions[1]).toBe('2027-03-03');
  });

  test('non-TRREB CMA returns null for local resale price instead of hallucinating', () => {
    const cal = resolveVerifiedSelection('calgary', 'all', 'all');
    expect(cal.primaryPriceMetric).toBeNull();
    expect(cal.snlrMetric).toBeNull();
    expect(cal.nhpiLatest.value).toBeGreaterThan(100);
    expect(cal.cmhcRent2Bed.value).toBe(1913);
    expect(cal.cmhcHousingStarts.value).toBe(64262);
  });

  test('CMHC 30-year +0.20% surcharge, CMHC PST/QST, April 2026 Toronto MLTT, BC PTT, QC 2026 Welcome Tax & NS 14% HST', () => {
    expect(M.getCmhcRate(5, 600_000, 30)).toBe(0.042);
    expect(M.getCmhcRate(10, 600_000, 30)).toBe(0.033);
    expect(M.getCmhcPstRate('ON')).toBe(0.08);
    expect(M.getCmhcPstRate('QC')).toBe(0.09);

    const tor35 = M.calculateClosingCosts({
      homePrice: 3_500_000,
      downPaymentPercent: 20,
      provinceCode: 'ON',
      isToronto: true,
    });
    expect(Math.round(tor35.provincialLtt)).toBe(73975);
    expect(Math.round(tor35.municipalLtt)).toBe(83475);

    const bcMid = M.calculateClosingCosts({
      homePrice: 847_500,
      downPaymentPercent: 20,
      provinceCode: 'BC',
      isFirstTimeBuyer: true,
    });
    expect(Math.round(bcMid.provincialRebate)).toBe(4000);

    const qcMtl = M.calculateClosingCosts({
      homePrice: 600_000,
      downPaymentPercent: 20,
      provinceCode: 'QC',
      isMontreal: true,
    });
    expect(Math.round(qcMtl.provincialLtt)).toBe(7349);

    const nsSell = M.calculateSellerNetProceeds({
      salePrice: 500_000,
      remainingMortgage: 200_000,
      commissionPct: 4,
      provinceCode: 'NS',
    });
    expect(nsSell.commissionTaxPct).toBe(14);
  });
});
