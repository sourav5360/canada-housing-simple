import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import * as M from '../src/utils/mortgage.js';

const housing = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dir, '../public/data/housing.json'), 'utf8')
);

describe('Canadian Statutory Rules & Zero-Hallucination Data Audit (2026-2027)', () => {
  test('fake sample listings generator is completely removed', () => {
    expect(M.buildTypicalSampleListings).toBeUndefined();
  });

  test('CMHC default insurance includes official +0.20% 30-year insured surcharge', () => {
    expect(M.getCmhcRate(5, 600_000, 25)).toBe(0.04);
    expect(M.getCmhcRate(5, 600_000, 30)).toBe(0.042);
    expect(M.getCmhcRate(10, 600_000, 25)).toBe(0.031);
    expect(M.getCmhcRate(10, 600_000, 30)).toBe(0.033);
    expect(M.getCmhcRate(15, 600_000, 25)).toBe(0.028);
    expect(M.getCmhcRate(15, 600_000, 30)).toBe(0.03);
    expect(M.getCmhcRate(20, 600_000, 30)).toBe(0);
    expect(M.getCmhcRate(10, 1_500_000, 30)).toBe(0);
  });

  test('provincial sales tax on CMHC premium is charged in cash at closing (ON 8%, QC 9%, MB 7%, SK 6%)', () => {
    expect(M.getCmhcPstRate('ON')).toBe(0.08);
    expect(M.getCmhcPstRate('QC')).toBe(0.09);
    expect(M.getCmhcPstRate('MB')).toBe(0.07);
    expect(M.getCmhcPstRate('SK')).toBe(0.06);
    expect(M.getCmhcPstRate('BC')).toBe(0);
    expect(M.getCmhcPstRate('AB')).toBe(0);

    const onClosing = M.calculateClosingCosts({
      homePrice: 800_000,
      downPaymentPercent: 10,
      city: { id: 'brampton', provinceCode: 'ON' },
      isFirstTimeBuyer: true,
      amortizationYears: 30,
    });
    expect(Math.round(onClosing.cmhcPremium)).toBe(23760);
    expect(Number(onClosing.cmhcPst.toFixed(2))).toBe(1900.8);
    expect(Math.round(onClosing.totalCashNeeded)).toBe(
      Math.round(80_000 + onClosing.totalNetLtt + 1900.8 + 3000)
    );
  });

  test('Toronto April 1, 2026 MLTT luxury brackets (> $3M = 4.40%)', () => {
    const tor35 = M.calculateClosingCosts({
      homePrice: 3_500_000,
      downPaymentPercent: 20,
      city: { id: 'toronto', provinceCode: 'ON' },
      isFirstTimeBuyer: false,
    });
    expect(Math.round(tor35.provincialLtt)).toBe(73975);
    expect(Math.round(tor35.municipalLtt)).toBe(83475);
  });

  test('BC Property Transfer Tax >$3M residential surtax (5%) and $835k-$860k linear FTHB phase-out', () => {
    const bc35 = M.calculateClosingCosts({
      homePrice: 3_500_000,
      downPaymentPercent: 20,
      city: { id: 'vancouver', provinceCode: 'BC' },
      isFirstTimeBuyer: false,
    });
    expect(Math.round(bc35.provincialLtt)).toBe(93000);

    const bcMidPhase = M.calculateClosingCosts({
      homePrice: 847_500,
      downPaymentPercent: 20,
      city: { id: 'vancouver', provinceCode: 'BC' },
      isFirstTimeBuyer: true,
    });
    expect(Math.round(bcMidPhase.provincialRebate)).toBe(4000);
  });

  test('Quebec 2026 CPI-indexed Welcome Tax & Montreal tiers', () => {
    const qcMtl = M.calculateClosingCosts({
      homePrice: 600_000,
      downPaymentPercent: 20,
      city: { id: 'montreal', provinceCode: 'QC' },
      isFirstTimeBuyer: false,
    });
    expect(Math.round(qcMtl.provincialLtt)).toBe(7349);
  });

  test('Manitoba statutory $70 land titles fee & Nova Scotia 14% HST (effective Apr 1, 2025)', () => {
    const mb = M.calculateClosingCosts({
      homePrice: 400_000,
      downPaymentPercent: 20,
      city: { id: 'winnipeg', provinceCode: 'MB' },
    });
    expect(Math.round(mb.provincialLtt)).toBe(5720);

    const nsSell = M.calculateSellerNetProceeds({
      salePrice: 500_000,
      remainingMortgage: 200_000,
      commissionPct: 4,
      provinceCode: 'NS',
    });
    expect(nsSell.commissionTaxPct).toBe(14);
    expect(nsSell.commissionTax).toBe(2800);
  });

  test('Official 2027 Bank of Canada schedule, Jan 19 CREA release, and Nov 2026 board provenance', () => {
    expect(housing.reportMonth).toBe('November 2026');
    expect(housing.upcomingDates.bocRateDecisions).toEqual([
      '2027-01-27',
      '2027-03-03',
      '2027-04-28',
      '2027-06-02',
      '2027-07-21',
      '2027-09-08',
      '2027-10-27',
      '2027-12-08',
    ]);
    expect(housing.upcomingDates.creaReports[0]).toBe('2027-01-19');
    expect(housing.cities.canada.stats.all.averagePrice).toBe(644100);
    expect(housing.cities.calgary.stats.all.averagePrice).toBe(559500);
    expect(M.resolveSelectionMetrics(housing.cities.vancouver, 'all', 'detached').isOfficialBoard).toBe(true);
    expect(M.resolveSelectionMetrics(housing.cities.vancouver, 'all', 'detached').isTypeBreakdown).toBe(false);
    expect(M.resolveSelectionMetrics(housing.cities.tottenham, 'all', 'all').isOfficialBoard).toBe(false);
  });
});
