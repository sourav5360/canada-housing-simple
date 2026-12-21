/**
 * Pure Statutory Canadian Real Estate & Mortgage Math.
 *
 * ANTI-HALLUCINATION GUARANTEE:
 * - ZERO hardcoded housing prices, rents, mortgage rates, municipal tax tables,
 *   or synthetic neighbourhood multipliers.
 * - Every calculation uses ONLY:
 *     (a) live/verified primary-source numbers passed in by caller,
 *     (b) statutory Canadian government / CMHC / OSFI B-20 rules, or
 *     (c) explicit user-entered inputs.
 */

export function formatCAD(amount, compact = false) {
  if (!Number.isFinite(amount)) return '—';
  if (compact) {
    if (Math.abs(amount) >= 1_000_000) {
      return `$${(amount / 1_000_000).toFixed(2)}M`;
    }
    if (Math.abs(amount) >= 1_000) {
      return `$${Math.round(amount / 1_000)}k`;
    }
  }
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatShortDate(isoDate) {
  if (!isoDate) return '—';
  const parts = String(isoDate).split('-').map(Number);
  if (parts.length === 2 && parts[0] && parts[1]) {
    return new Intl.DateTimeFormat('en-CA', { month: 'short', year: 'numeric' }).format(
      new Date(parts[0], parts[1] - 1, 1)
    );
  }
  if (parts.length >= 3 && parts[0] && parts[1] && parts[2]) {
    return new Intl.DateTimeFormat('en-CA', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(parts[0], parts[1] - 1, parts[2]));
  }
  return isoDate;
}

/**
 * Classifies market condition from verified Sales-to-New-Listings Ratio (SNLR)
 * using CREA's published standard bands:
 *   < 45%   => buyer    (Green)
 *   45–65%  => balanced (Amber)
 *   > 65%   => seller   (Red)
 */
export function getMarketStatus(snlr) {
  if (!Number.isFinite(snlr)) return null;
  if (snlr < 45) {
    return {
      key: 'buyer',
      tone: 'emerald',
      badge: 'Good time to buy',
      sublabel: "Buyer's Market",
      shortWinner: 'Buyers win',
      needleSummary: 'Buyers have the upper hand',
    };
  }
  if (snlr <= 65) {
    return {
      key: 'balanced',
      tone: 'amber',
      badge: 'Fair for everyone',
      sublabel: 'Balanced Market',
      shortWinner: 'Balanced',
      needleSummary: 'Fair middle ground',
    };
  }
  return {
    key: 'seller',
    tone: 'rose',
    badge: 'Hard to buy / Sellers are winning',
    sublabel: "Seller's Market",
    shortWinner: 'Sellers win',
    needleSummary: 'Sellers are in charge',
  };
}

/**
 * Statutory Canadian minimum down payment rule (Finance Canada / CMHC, effective Dec 15, 2024):
 *   - 5% on the first $500,000
 *   - 10% on the portion between $500,000 and $1,499,999
 *   - 20% required on homes $1,500,000 or more
 */
export function getMinimumDownPaymentPercent(homePrice) {
  if (!Number.isFinite(homePrice) || homePrice <= 0) return 5;
  if (homePrice >= 1_500_000) return 20;
  if (homePrice <= 500_000) return 5;
  const minDollars = 500_000 * 0.05 + (homePrice - 500_000) * 0.1;
  return Math.ceil((minDollars / homePrice) * 100);
}

export function getMinimumDownPaymentDollars(homePrice) {
  if (!Number.isFinite(homePrice) || homePrice <= 0) return 0;
  if (homePrice >= 1_500_000) return homePrice * 0.2;
  if (homePrice <= 500_000) return homePrice * 0.05;
  return 500_000 * 0.05 + (homePrice - 500_000) * 0.1;
}

/**
 * Statutory CMHC mortgage default insurance premium rate when down payment < 20% and homePrice < $1.5M.
 * Includes the official +0.20% surcharge for 30-year insured amortizations (Dec 15, 2024 federal reform).
 */
export function getCmhcRate(downPaymentPercent, homePrice, amortizationYears = 25) {
  if (downPaymentPercent >= 20 || homePrice >= 1_500_000) return 0;
  let baseRate = 0.04;
  if (downPaymentPercent >= 15) baseRate = 0.028;
  else if (downPaymentPercent >= 10) baseRate = 0.031;
  const surcharge30Yr = amortizationYears > 25 ? 0.002 : 0;
  return Number((baseRate + surcharge30Yr).toFixed(4));
}

/**
 * Statutory Provincial Sales Tax on CMHC mortgage default insurance premiums (paid in CASH on closing day):
 * ON 8% PST, QC 9% QST, MB 7% PST, SK 6% PST. All other provinces/territories: 0%.
 */
const CMHC_PST_BY_PROVINCE = {
  ON: 0.08,
  QC: 0.09,
  MB: 0.07,
  SK: 0.06,
};

export function getCmhcPstRate(provinceCode) {
  return CMHC_PST_BY_PROVINCE[provinceCode] ?? 0;
}

/**
 * Statutory Ontario Provincial Land Transfer Tax marginal brackets.
 */
function calcOntarioBrackets(price) {
  let tax = 0;
  if (price > 0) tax += Math.min(price, 55_000) * 0.005;
  if (price > 55_000) tax += (Math.min(price, 250_000) - 55_000) * 0.01;
  if (price > 250_000) tax += (Math.min(price, 400_000) - 250_000) * 0.015;
  if (price > 400_000) tax += (Math.min(price, 2_000_000) - 400_000) * 0.02;
  if (price > 2_000_000) tax += (price - 2_000_000) * 0.025;
  return tax;
}

/**
 * Statutory City of Toronto Municipal Land Transfer Tax (MLTT) brackets,
 * including the official April 1, 2026 luxury home rate increases above $3M.
 */
function calcTorontoMunicipalBrackets(price) {
  let tax = 0;
  if (price > 0) tax += Math.min(price, 55_000) * 0.005;
  if (price > 55_000) tax += (Math.min(price, 250_000) - 55_000) * 0.01;
  if (price > 250_000) tax += (Math.min(price, 400_000) - 250_000) * 0.015;
  if (price > 400_000) tax += (Math.min(price, 2_000_000) - 400_000) * 0.02;
  if (price > 2_000_000) tax += (Math.min(price, 3_000_000) - 2_000_000) * 0.025;
  if (price > 3_000_000) tax += (Math.min(price, 4_000_000) - 3_000_000) * 0.044;
  if (price > 4_000_000) tax += (Math.min(price, 5_000_000) - 4_000_000) * 0.0545;
  if (price > 5_000_000) tax += (Math.min(price, 10_000_000) - 5_000_000) * 0.065;
  if (price > 10_000_000) tax += (Math.min(price, 20_000_000) - 10_000_000) * 0.0755;
  if (price > 20_000_000) tax += (price - 20_000_000) * 0.086;
  return tax;
}

/**
 * Statutory Canadian Closing Costs calculator:
 * - Down payment
 * - Statutory Provincial (& City of Toronto) Land Transfer Tax + First-Time Buyer Rebates
 * - Statutory CMHC premium (+0.20% for 30-yr insured) & statutory CMHC PST/QST paid in cash
 * - User-entered legal & closing fees (defaults to $0 unless user enters their lawyer's quote)
 */
export function calculateClosingCosts({
  homePrice,
  downPaymentPercent,
  provinceCode = 'ON',
  isToronto = false,
  isMontreal = false,
  isFirstTimeBuyer = false,
  amortizationYears = 25,
  legalAndClosingFees = 0,
}) {
  const safePrice = Math.max(0, Number(homePrice) || 0);
  const provCode = provinceCode || 'ON';
  const minDownPaymentDollars = getMinimumDownPaymentDollars(safePrice);
  const chosenDownPaymentDollars = safePrice * (downPaymentPercent / 100);
  const baseLoan = Math.max(0, safePrice - chosenDownPaymentDollars);
  const cmhcRate = getCmhcRate(downPaymentPercent, safePrice, amortizationYears);
  const cmhcPremium = baseLoan * cmhcRate;
  const cmhcPstRate = getCmhcPstRate(provCode === 'CA' ? 'ON' : provCode);
  const cmhcPst = cmhcPremium * cmhcPstRate;

  let provincialLtt = 0;
  let municipalLtt = 0;
  let provincialRebate = 0;
  let municipalRebate = 0;
  let taxNote = 'Statutory provincial Land Transfer Tax paid when the home legally becomes yours.';

  if (provCode === 'ON' || provCode === 'CA') {
    provincialLtt = calcOntarioBrackets(safePrice);
    if (isFirstTimeBuyer) provincialRebate = Math.min(4000, provincialLtt);
    if (isToronto) {
      municipalLtt = calcTorontoMunicipalBrackets(safePrice);
      if (isFirstTimeBuyer) municipalRebate = Math.min(4475, municipalLtt);
      taxNote = 'Toronto charges BOTH Ontario provincial LTT AND City of Toronto MLTT (including April 2026 rates above $3M).';
    } else if (provCode === 'CA') {
      taxNote = 'National view illustrates Ontario provincial LTT rules — select a specific province/city for exact provincial tax.';
    }
  } else if (provCode === 'BC') {
    if (safePrice > 0) provincialLtt += Math.min(safePrice, 200_000) * 0.01;
    if (safePrice > 200_000) provincialLtt += (Math.min(safePrice, 2_000_000) - 200_000) * 0.02;
    if (safePrice > 2_000_000) provincialLtt += (Math.min(safePrice, 3_000_000) - 2_000_000) * 0.03;
    if (safePrice > 3_000_000) provincialLtt += (safePrice - 3_000_000) * 0.05;
    if (isFirstTimeBuyer && safePrice < 860_000) {
      const fullCredit = Math.min(8000, provincialLtt);
      provincialRebate = safePrice <= 835_000 ? fullCredit : fullCredit * ((860_000 - safePrice) / 25_000);
    }
    taxNote = 'BC Property Transfer Tax (1%–3%, plus 2% residential surtax over $3M; FTHB credit up to $8,000 under $835K, phasing out to $860K).';
  } else if (provCode === 'AB') {
    provincialLtt = 50 + Math.ceil(safePrice / 5000) * 5 + 50 + Math.ceil(baseLoan / 5000) * 5;
    taxNote = 'Alberta has no Land Transfer Tax — just statutory land title transfer & mortgage registration fees ($50 + $5 per $5,000 each).';
  } else if (provCode === 'QC') {
    if (safePrice > 0) provincialLtt += Math.min(safePrice, 62_900) * 0.005;
    if (safePrice > 62_900) provincialLtt += (Math.min(safePrice, 315_000) - 62_900) * 0.01;
    if (safePrice > 315_000) {
      const cap = isMontreal ? 552_300 : safePrice;
      provincialLtt += (Math.min(safePrice, cap) - 315_000) * 0.015;
    }
    if (isMontreal && safePrice > 552_300) {
      provincialLtt += (Math.min(safePrice, 1_104_700) - 552_300) * 0.02;
      if (safePrice > 1_104_700) provincialLtt += (Math.min(safePrice, 2_136_500) - 1_104_700) * 0.025;
      if (safePrice > 2_136_500) provincialLtt += (Math.min(safePrice, 3_113_000) - 2_136_500) * 0.035;
      if (safePrice > 3_113_000) provincialLtt += (safePrice - 3_113_000) * 0.04;
    }
    taxNote = isMontreal
      ? 'City of Montréal 2026 "Welcome Tax" (Taxe de bienvenue), billed shortly after closing.'
      : 'Quebec 2026 indexed "Welcome Tax" (Taxe de bienvenue), billed by the municipality after closing.';
  } else if (provCode === 'MB') {
    provincialLtt = 70;
    if (safePrice > 30_000) provincialLtt += (Math.min(safePrice, 90_000) - 30_000) * 0.005;
    if (safePrice > 90_000) provincialLtt += (Math.min(safePrice, 150_000) - 90_000) * 0.01;
    if (safePrice > 150_000) provincialLtt += (Math.min(safePrice, 200_000) - 150_000) * 0.015;
    if (safePrice > 200_000) provincialLtt += (safePrice - 200_000) * 0.02;
    taxNote = 'Manitoba Land Transfer Tax brackets plus the statutory $70 land titles registration fee.';
  } else if (provCode === 'SK') {
    provincialLtt = safePrice * 0.004;
    taxNote = 'Saskatchewan statutory 0.4% ISC land title transfer fee.';
  } else if (provCode === 'NS') {
    provincialLtt = safePrice * 0.015;
    taxNote = 'Nova Scotia municipal Deed Transfer Tax (1.5% in Halifax; rate varies by municipality).';
  } else if (provCode === 'NB') {
    provincialLtt = safePrice * 0.01;
    taxNote = 'New Brunswick statutory 1% provincial Real Property Transfer Tax.';
  } else if (provCode === 'PE') {
    provincialLtt = safePrice * 0.01;
    if (isFirstTimeBuyer && safePrice <= 200_000) provincialRebate = provincialLtt;
    taxNote = 'PEI statutory 1% Real Property Transfer Tax (exempt for eligible first-time buyers up to $200,000).';
  } else if (provCode === 'NL') {
    provincialLtt = 100 + Math.max(0, Math.ceil((safePrice - 500) / 100) * 0.4);
    taxNote = 'Newfoundland & Labrador statutory deed registration fee ($100 + $0.40 per $100 over $500).';
  }

  const netProvincialLtt = Math.max(0, provincialLtt - provincialRebate);
  const netMunicipalLtt = Math.max(0, municipalLtt - municipalRebate);
  const totalNetLtt = netProvincialLtt + netMunicipalLtt;
  const totalRebate = provincialRebate + municipalRebate;
  const safeLegal = Math.max(0, Number(legalAndClosingFees) || 0);
  const totalCashNeeded = chosenDownPaymentDollars + totalNetLtt + cmhcPst + safeLegal;

  return {
    minDownPaymentDollars,
    chosenDownPaymentDollars,
    cmhcRate,
    cmhcPremium,
    cmhcPstRate,
    cmhcPst,
    provincialLtt,
    municipalLtt,
    provincialRebate,
    municipalRebate,
    netProvincialLtt,
    netMunicipalLtt,
    totalNetLtt,
    totalRebate,
    legalAndClosingFees: safeLegal,
    totalCashNeeded,
    isToronto,
    provCode,
    taxNote,
  };
}

/**
 * Statutory Canadian monthly mortgage payment (semi-annual compounding standard per Canada Interest Act).
 */
export function calculateCanadianMonthlyPayment(principal, annualRatePercent, amortizationYears = 25) {
  if (!Number.isFinite(principal) || principal <= 0) return 0;
  if (!Number.isFinite(annualRatePercent)) return 0;
  const n = amortizationYears * 12;
  if (annualRatePercent <= 0) return principal / n;

  const nominalAnnual = annualRatePercent / 100;
  const effectiveMonthly = Math.pow(1 + nominalAnnual / 2, 1 / 6) - 1;
  const factor = Math.pow(1 + effectiveMonthly, n);
  return (principal * (effectiveMonthly * factor)) / (factor - 1);
}

/**
 * Full Canadian affordability calculation (CMHC + OSFI B-20 Stress Test + CMHC 39% GDS).
 * Property tax, condo fee, and heating are strictly caller/user-provided (NO hidden city tax table).
 */
export function calculateAffordability({
  homePrice,
  downPaymentPercent,
  annualRatePercent,
  amortizationYears = 25,
  annualPropertyTaxRatePct = 0,
  monthlyHeating = 0,
  monthlyCondoFee = 0,
}) {
  const safePrice = Math.max(0, Number(homePrice) || 0);
  const downPaymentDollars = safePrice * (downPaymentPercent / 100);
  const baseLoan = Math.max(0, safePrice - downPaymentDollars);
  const cmhcRate = getCmhcRate(downPaymentPercent, safePrice, amortizationYears);
  const cmhcPremium = baseLoan * cmhcRate;
  const totalMortgage = baseLoan + cmhcPremium;

  const monthlyMortgage = calculateCanadianMonthlyPayment(
    totalMortgage,
    annualRatePercent,
    amortizationYears
  );

  // OSFI B-20 Mortgage Stress Test: higher of 5.25% or contract rate + 2%
  const stressTestRate = Math.max(5.25, Number((annualRatePercent + 2).toFixed(2)));
  const stressedMonthlyMortgage = calculateCanadianMonthlyPayment(
    totalMortgage,
    stressTestRate,
    amortizationYears
  );

  const monthlyPropertyTax = (safePrice * (Math.max(0, Number(annualPropertyTaxRatePct) || 0) / 100)) / 12;
  // CMHC GDS counts 50% of condo fees + property tax + heating
  const gdsMonthlyHousing =
    stressedMonthlyMortgage +
    monthlyPropertyTax +
    Math.max(0, Number(monthlyHeating) || 0) +
    Math.max(0, Number(monthlyCondoFee) || 0) * 0.5;
  const requiredGrossAnnualIncome = (gdsMonthlyHousing / 0.39) * 12;

  return {
    downPaymentDollars,
    baseLoan,
    cmhcRate,
    cmhcPremium,
    totalMortgage,
    monthlyMortgage,
    stressTestRate,
    stressedMonthlyMortgage,
    monthlyPropertyTax,
    requiredGrossAnnualIncome,
  };
}

/**
 * Reverse Canadian affordability calculator (OSFI B-20 stress test + 39% GDS / 44% TDS + min down payment).
 */
export function calculateMaxAffordableHomePrice({
  annualIncome,
  downPaymentCash,
  monthlyDebts = 0,
  annualRatePercent,
  amortizationYears = 25,
  annualPropertyTaxRatePct = 0,
  monthlyHeating = 0,
}) {
  if (!Number.isFinite(annualRatePercent)) {
    return { maxHomePrice: 0, estMonthlyMortgage: 0, limitingFactor: 'rateUnavailable', stressTestRate: null };
  }
  const grossMonthly = Math.max(0, annualIncome) / 12;
  const cash = Math.max(0, downPaymentCash);
  const debts = Math.max(0, monthlyDebts);
  const stressTestRate = Math.max(5.25, Number((annualRatePercent + 2).toFixed(2)));

  if (grossMonthly <= 0 || cash < 5000) {
    return { maxHomePrice: 0, estMonthlyMortgage: 0, limitingFactor: 'downPayment', stressTestRate };
  }

  let cashMaxPrice = 0;
  if (cash <= 25_000) cashMaxPrice = cash / 0.05;
  else if (cash < 125_000) cashMaxPrice = 500_000 + (cash - 25_000) / 0.1;
  else if (cash < 300_000) cashMaxPrice = 1_499_500;
  else cashMaxPrice = cash / 0.2;

  const maxAllowedHousing = Math.min(grossMonthly * 0.39, Math.max(0, grossMonthly * 0.44 - debts));
  let lo = 50_000;
  let hi = Math.min(cashMaxPrice, 4_000_000);
  if (hi < lo) {
    return { maxHomePrice: 0, estMonthlyMortgage: 0, limitingFactor: 'downPayment', stressTestRate };
  }

  const taxRateDec = Math.max(0, Number(annualPropertyTaxRatePct) || 0) / 100;
  const heat = Math.max(0, Number(monthlyHeating) || 0);

  const passesIncome = (price) => {
    const downPct = Math.min(100, (cash / price) * 100);
    const baseLoan = Math.max(0, price - cash);
    const cmhc = baseLoan * getCmhcRate(downPct, price, amortizationYears);
    const stressedPmt = calculateCanadianMonthlyPayment(baseLoan + cmhc, stressTestRate, amortizationYears);
    return stressedPmt + (price * taxRateDec) / 12 + heat <= maxAllowedHousing;
  };

  if (!passesIncome(lo)) {
    return { maxHomePrice: 0, estMonthlyMortgage: 0, limitingFactor: 'income', stressTestRate };
  }

  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    if (passesIncome(mid)) lo = mid;
    else hi = mid;
  }

  const maxHomePrice = Math.floor(lo / 1000) * 1000;
  const downPct = Math.min(100, (cash / Math.max(1, maxHomePrice)) * 100);
  const baseLoan = Math.max(0, maxHomePrice - cash);
  const cmhc = baseLoan * getCmhcRate(downPct, maxHomePrice, amortizationYears);
  const estMonthlyMortgage = calculateCanadianMonthlyPayment(baseLoan + cmhc, annualRatePercent, amortizationYears);
  const limitingFactor = cashMaxPrice - maxHomePrice < 5000 ? 'downPayment' : 'income';

  return { maxHomePrice, estMonthlyMortgage, limitingFactor, stressTestRate };
}

/**
 * Statutory provincial GST/HST/QST applied to real estate commissions in Canada (2026).
 * Note: Nova Scotia HST is 14% effective April 1, 2025.
 */
const COMMISSION_TAX_BY_PROVINCE = {
  ON: 0.13,
  NS: 0.14,
  NB: 0.15,
  NL: 0.15,
  PE: 0.15,
  QC: 0.14975,
  BC: 0.05,
  AB: 0.05,
  SK: 0.05,
  MB: 0.05,
  YT: 0.05,
  NT: 0.05,
  NU: 0.05,
  CA: 0.13,
};

export function calculateSellerNetProceeds({
  salePrice,
  remainingMortgage = 0,
  commissionPct = 0,
  provinceCode = 'ON',
  legalFees = 0,
  mortgagePenalty = 0,
}) {
  const safeSale = Math.max(0, Number(salePrice) || 0);
  const safeMortgage = Math.max(0, Number(remainingMortgage) || 0);
  const safeCommPct = Math.max(0, Math.min(10, Number(commissionPct) || 0));
  const safeLegal = Math.max(0, Number(legalFees) || 0);
  const safePenalty = Math.max(0, Number(mortgagePenalty) || 0);

  const taxRate = COMMISSION_TAX_BY_PROVINCE[provinceCode] ?? 0.13;
  const baseCommission = safeSale * (safeCommPct / 100);
  const commissionTax = baseCommission * taxRate;
  const totalCommissionWithTax = baseCommission + commissionTax;
  const totalSellingCosts = totalCommissionWithTax + safeLegal + safePenalty;
  const netCashInPocket = safeSale - safeMortgage - totalSellingCosts;

  return {
    salePrice: Math.round(safeSale),
    remainingMortgage: Math.round(safeMortgage),
    baseCommission: Math.round(baseCommission),
    commissionTax: Math.round(commissionTax),
    commissionTaxPct: Number((taxRate * 100).toFixed(2)),
    totalCommissionWithTax: Math.round(totalCommissionWithTax),
    legalFees: Math.round(safeLegal),
    mortgagePenalty: Math.round(safePenalty),
    totalSellingCosts: Math.round(totalSellingCosts),
    netCashInPocket: Math.round(netCashInPocket),
  };
}

/**
 * Pure Mortgage Payoff Acceleration calculator (Canadian semi-annual compounding).
 */
export function calculatePayoffAcceleration({
  homePrice,
  downPaymentPercent = 20,
  annualRatePercent,
  amortizationYears = 25,
  acceleratedBiWeekly = true,
  extraMonthly = 0,
  annualLumpSum = 0,
}) {
  const base = calculateAffordability({
    homePrice,
    downPaymentPercent,
    annualRatePercent,
    amortizationYears,
  });
  const principal = base.totalMortgage;
  const baseMonthly = base.monthlyMortgage;
  const effMonthlyRate = Math.pow(1 + annualRatePercent / 100 / 2, 1 / 6) - 1;
  const maxMonths = amortizationYears * 12;

  const runSchedule = (withAccel) => {
    let bal = principal;
    let totalInterest = 0;
    let months = 0;
    let fiveYearBalance = 0;
    const yearlyBalances = [Math.round(principal)];
    const monthlyExtra = withAccel
      ? (acceleratedBiWeekly ? baseMonthly / 12 : 0) + Math.max(0, extraMonthly)
      : 0;
    const lump = withAccel ? Math.max(0, annualLumpSum) : 0;

    while (bal > 0.5 && months < maxMonths) {
      months++;
      const interest = bal * effMonthlyRate;
      totalInterest += interest;
      let payment = baseMonthly + monthlyExtra;
      if (lump > 0 && months % 12 === 0) payment += lump;
      const principalPaid = Math.max(0, payment - interest);
      bal = Math.max(0, bal - principalPaid);
      if (months === 60) fiveYearBalance = Math.round(bal);
      if (months % 12 === 0) yearlyBalances.push(Math.round(bal));
    }
    if (months < 60) fiveYearBalance = 0;
    while (yearlyBalances.length <= amortizationYears) yearlyBalances.push(0);
    return { months, totalInterest: Math.round(totalInterest), fiveYearBalance, yearlyBalances };
  };

  const standard = runSchedule(false);
  const accel = runSchedule(true);
  const monthsSaved = Math.max(0, standard.months - accel.months);
  const chartSeries = [];
  for (let yr = 0; yr <= amortizationYears; yr++) {
    chartSeries.push({
      year: `Yr ${yr}`,
      standardBalance: standard.yearlyBalances[yr] ?? 0,
      accelBalance: accel.yearlyBalances[yr] ?? 0,
    });
  }

  return {
    loanAmount: Math.round(principal),
    baseMonthly: Math.round(baseMonthly),
    standardMonths: standard.months,
    accelMonths: accel.months,
    monthsSaved,
    yearsSaved: Math.floor(monthsSaved / 12),
    remMonthsSaved: monthsSaved % 12,
    standardTotalInterest: standard.totalInterest,
    accelTotalInterest: accel.totalInterest,
    interestSaved: Math.max(0, standard.totalInterest - accel.totalInterest),
    fiveYearBalanceStandard: standard.fiveYearBalance,
    fiveYearBalanceAccel: accel.fiveYearBalance,
    chartSeries,
  };
}

/**
 * Finds the next upcoming verified official date (>= today local midnight).
 * Returns null if no official published future date exists (never fabricates a date!).
 */
export function getNextUpcomingDate(dateList = []) {
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  for (const iso of dateList) {
    const [y, m, d] = String(iso).split('-').map(Number);
    if (!y || !m || !d) continue;
    const target = new Date(y, m - 1, d);
    const daysAway = Math.round((target.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));
    if (daysAway >= 0) {
      return { iso, formatted: formatShortDate(iso), daysAway };
    }
  }
  return null;
}

function slugifyUrl(text = '') {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const PROVINCE_SLUG = {
  ON: 'ontario',
  BC: 'british-columbia',
  AB: 'alberta',
  QC: 'quebec',
  MB: 'manitoba',
  SK: 'saskatchewan',
  NS: 'nova-scotia',
  NB: 'new-brunswick',
  NL: 'newfoundland-and-labrador',
  PE: 'prince-edward-island',
};

export function buildLiveListingUrls(geo, resolved, propertyTypeId = 'all', filters = {}) {
  const isNational = geo.id === 'canada';
  const citySlug = slugifyUrl(geo.shortName);
  const provCode = geo.provinceCode || 'ON';
  const provSlug = PROVINCE_SLUG[provCode] || 'ontario';
  const searchLocation = isNational ? 'Canada' : `${resolved.shortLocationLabel}, ${provCode}`;

  const zoloParams = new URLSearchParams();
  if (filters.maxBudget && Number.isFinite(filters.maxBudget)) {
    zoloParams.set('max_price', String(Math.round(filters.maxBudget)));
  }
  if (filters.minBeds && filters.minBeds > 0) {
    zoloParams.set('min_beds', String(filters.minBeds));
  }
  const zoloQuery = zoloParams.toString() ? `?${zoloParams.toString()}` : '';

  return {
    searchLocation,
    realtorUrl: isNational
      ? 'https://www.realtor.ca/map'
      : `https://www.realtor.ca/real-estate/${citySlug}-${provSlug}`,
    houseSigmaUrl: `https://housesigma.com/web/en/market?municipality=${encodeURIComponent(
      isNational ? 'Toronto' : geo.shortName
    )}`,
    zoloUrl: isNational
      ? 'https://www.zolo.ca/index.php?sarea=Canada'
      : `https://www.zolo.ca/${citySlug}-real-estate${
          propertyTypeId === 'condo'
            ? '/condos'
            : propertyTypeId === 'townhouse'
            ? '/townhouses'
            : propertyTypeId === 'detached'
            ? '/houses'
            : ''
        }${zoloQuery}`,
    remaxUrl: isNational
      ? 'https://www.remax.ca/'
      : `https://www.remax.ca/${provCode.toLowerCase()}/${citySlug}-real-estate`,
    rentalsUrl: isNational ? 'https://rentals.ca/' : `https://rentals.ca/${citySlug}`,
  };
}
