/**
 * Canadian & GTA real estate math, grouped city/neighbourhood resolution,
 * market classification, and plain-English (ELI5) copy helpers.
 */

export const PROPERTY_TYPES = [
  { id: 'all', label: 'All Homes' },
  { id: 'detached', label: 'Detached House' },
  { id: 'townhouse', label: 'Townhouse' },
  { id: 'condo', label: 'Condo' },
];

export const REGION_ORDER = [
  { key: 'national', label: 'National' },
  { key: 'gta', label: 'GTA & Peel / York / Halton / Durham (ON)' },
  { key: 'ontario', label: 'Ontario (Big & Small Cities)' },
  { key: 'bc', label: 'British Columbia' },
  { key: 'alberta', label: 'Alberta' },
  { key: 'quebec', label: 'Quebec' },
  { key: 'prairies', label: 'Manitoba & Saskatchewan' },
  { key: 'atlantic', label: 'Atlantic Canada (NS, NB, NL, PE)' },
  { key: 'north', label: 'Northern Territories (YT, NT, NU)' },
];

/**
 * Dynamically groups all cities in housing.json by region so every city automatically
 * appears across dropdowns, search, and side-by-side comparisons.
 */
export function getCityGroups(cities = {}) {
  const byGroup = {};
  for (const city of Object.values(cities)) {
    const g = city.group || 'ontario';
    if (!byGroup[g]) byGroup[g] = [];
    byGroup[g].push(city.id);
  }
  return REGION_ORDER.filter((r) => (byGroup[r.key] || []).length > 0).map((r) => ({
    key: r.key,
    label: r.label,
    ids: byGroup[r.key],
  }));
}

export function getAllCityIds(cities = {}) {
  return getCityGroups(cities).flatMap((g) => g.ids);
}

export function formatCAD(amount, compact = false) {
  if (!Number.isFinite(amount)) return '$0';
  if (compact) {
    if (amount >= 1_000_000) {
      return `$${(amount / 1_000_000).toFixed(2)}M`;
    }
    if (amount >= 1_000) {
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
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('en-CA', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

/**
 * Resolves modelled metrics + scaled 5-year history for any (city, neighbourhood, propertyType).
 * areaId === 'all' or absent resolves city-wide stats.
 *
 * Honesty notes (2026-12-18 audit, Stage B):
 * - City detached/townhouse/condo breakdowns in housing.json are constant
 *   offsets from the all-homes figures, not measured per-type stats.
 * - Neighbourhood x property-type figures do not exist in the dataset; they
 *   are synthesized below (area price x a type multiplier; MOI/DOM/SNLR =
 *   area value + 0.6 x the city type delta, clamped).
 * - The dataset's previous-month MOI/DOM values are invented constant
 *   offsets (e.g. previousMOI = MOI + 0.1), so no prior-month MOI/DOM is
 *   exposed: previousMonthsOfInventory / previousDaysOnMarket are null and
 *   callers must show "no prior-month data" instead of a trend.
 * - For a neighbourhood and/or a property type, history5Year is the city
 *   curve rescaled by the current-price ratio, not a measured area/type
 *   history; city callouts are dropped in that case.
 * Callers use the isTypeBreakdown / isNeighbourhoodTypeEstimate /
 * historyIsRescaled flags to label these as modelled estimates.
 */
export function resolveSelectionMetrics(city, areaId = 'all', propertyTypeId = 'all') {
  const cityAll = city.stats.all;
  const cityType = city.stats[propertyTypeId] || cityAll;
  const area = areaId && areaId !== 'all' ? city.neighbourhoods?.[areaId] || null : null;
  const isOfficialCityBoard = city.dataBasis === 'official_board';
  const hasMeasuredCityType =
    propertyTypeId === 'all'
      ? isOfficialCityBoard
      : Boolean(city.hasMeasuredTypeStats && cityType?.isMeasured);
  const isTypeBreakdown = propertyTypeId !== 'all' && !hasMeasuredCityType;
  const isOfficialSelection = !area && hasMeasuredCityType;

  let averagePrice = cityType.averagePrice;
  let previousMonthPrice = cityType.previousMonthPrice;
  let monthsOfInventory = cityType.monthsOfInventory;
  // No measured prior-month MOI/DOM exists in the dataset (see note above).
  const previousMonthsOfInventory = null;
  let daysOnMarket = cityType.daysOnMarket;
  const previousDaysOnMarket = null;
  let salesToNewListingsRatio = cityType.salesToNewListingsRatio;
  let salesVolume = null;
  let vibe = null;

  if (area) {
    const typeFactor =
      propertyTypeId === 'all'
        ? 1
        : area.propertyMultipliers?.[propertyTypeId] ??
          cityType.averagePrice / Math.max(1, cityAll.averagePrice);

    averagePrice = Math.round((area.averagePrice * typeFactor) / 500) * 500;
    previousMonthPrice = Math.round((area.previousMonthPrice * typeFactor) / 500) * 500;

    const moiDelta = cityType.monthsOfInventory - cityAll.monthsOfInventory;
    const domDelta = cityType.daysOnMarket - cityAll.daysOnMarket;
    const snlrDelta = cityType.salesToNewListingsRatio - cityAll.salesToNewListingsRatio;

    monthsOfInventory = Number(Math.max(1.0, area.monthsOfInventory + moiDelta * 0.6).toFixed(1));
    daysOnMarket = Math.max(10, Math.round(area.daysOnMarket + domDelta * 0.6));
    salesToNewListingsRatio = Math.max(
      20,
      Math.min(85, Math.round(area.salesToNewListingsRatio + snlrDelta * 0.6))
    );
    salesVolume = area.salesVolume;
    vibe = area.vibe;
  }

  // Scale city's modelled 5-year history curve to match current averagePrice.
  // For a neighbourhood and/or property type this is a rescaled city curve,
  // not a measured history for that area/type, so city callouts (which
  // describe the city curve) are not carried over.
  const historyIsRescaled = Boolean(area) || propertyTypeId !== 'all';
  const baseCurrent = city.history[city.history.length - 1]?.price || cityAll.averagePrice || 1;
  const ratio = averagePrice / baseCurrent;
  const history5Year = city.history.map((pt, idx) => ({
    ...pt,
    ...(historyIsRescaled ? { callout: null } : null),
    price: idx === city.history.length - 1 ? averagePrice : Math.round((pt.price * ratio) / 500) * 500,
  }));

  return {
    isNeighbourhood: Boolean(area),
    propertyTypeId,
    // True when this selection's price/stats come directly from an official board report.
    isOfficialBoard: isOfficialSelection,
    boardSource: isOfficialSelection ? city.boardSource || null : null,
    priceMetricLabel: isOfficialSelection ? city.priceMetricLabel || 'MLS® HPI Benchmark' : 'Regional Estimate',
    // True when detached/townhouse/condo figures are modelled offsets rather than board-published per-type stats.
    isTypeBreakdown,
    // Neighbourhood x type figures are synthesized in this function.
    isNeighbourhoodTypeEstimate: Boolean(area) && propertyTypeId !== 'all',
    historyIsRescaled,
    area,
    areaId: area ? areaId : 'all',
    locationLabel: area ? `${city.shortName} — ${area.name}` : city.name,
    shortLocationLabel: area ? area.name : city.shortName,
    averagePrice,
    previousMonthPrice,
    monthsOfInventory,
    previousMonthsOfInventory,
    daysOnMarket,
    previousDaysOnMarket,
    salesToNewListingsRatio,
    salesVolume,
    vibe,
    history5Year,
    rent: city.rent,
    rentSource: city.rentSource || null,
  };
}

/**
 * Classifies market condition from Sales-to-New-Listings Ratio (SNLR):
 *   < 45%   => buyer  (Green)
 *   45–65%  => balanced (Amber)
 *   > 65%   => seller (Red)
 */
export function getMarketStatus(snlr) {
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

export function getPropertyPhrase(propertyTypeId) {
  switch (propertyTypeId) {
    case 'detached':
      return 'detached houses';
    case 'townhouse':
      return 'townhouses';
    case 'condo':
      return 'condos';
    default:
      return 'homes';
  }
}

/**
 * 2-sentence plain-English weather report tailored to the selected city or neighbourhood.
 */
export function getMarketWeatherSummary(city, resolved, propertyTypeId) {
  const place = resolved.isNeighbourhood
    ? `in ${resolved.shortLocationLabel} (${city.shortName})`
    : city.id === 'canada'
    ? 'across Canada'
    : `in ${city.shortName}`;

  const homes = getPropertyPhrase(propertyTypeId);
  const estimatePhrase = resolved.isOfficialBoard
    ? `In the latest ${resolved.boardSource || 'official board'} report`
    : resolved.isNeighbourhoodTypeEstimate
    ? 'In this modelled neighbourhood-by-type estimate'
    : resolved.isTypeBreakdown
    ? 'In this modelled type-breakdown estimate'
    : 'In this regional estimate';
  const status = getMarketStatus(resolved.salesToNewListingsRatio);
  const priceDiff = resolved.averagePrice - resolved.previousMonthPrice;
  const priceDirection =
    Math.abs(priceDiff) < 1500
      ? 'staying mostly flat'
      : priceDiff > 0
      ? 'creeping slightly higher'
      : 'dipping slightly';

  if (status.key === 'buyer') {
    return (
      `${estimatePhrase}, there are plenty of ${homes} for sale ${place}, and listings sit for about ${resolved.daysOnMarket} days before selling. ` +
      `Because buyers have lots of choice and prices are ${priceDirection}, you can take your time and negotiate a better deal.`
    );
  }
  if (status.key === 'balanced') {
    return (
      `${estimatePhrase}, the number of ${homes} for sale ${place} matches the number of people looking to buy, with homes selling in around ${resolved.daysOnMarket} days. ` +
      `Prices are ${priceDirection}, so neither buyers nor sellers are getting pushed around.`
    );
  }
  return (
    `${estimatePhrase}, there are not enough ${homes} for sale ${place} to keep up with buyers, so listings get snapped up in roughly ${resolved.daysOnMarket} days. ` +
    `With few choices and prices ${priceDirection}, sellers hold the power and popular homes can get multiple offers.`
  );
}

/**
 * Canadian minimum down payment rule:
 *   - 5% on the first $500,000
 *   - 10% on the portion between $500,000 and $1,499,999
 *   - 20% required on homes $1,500,000 or more
 */
export function getMinimumDownPaymentPercent(homePrice) {
  if (homePrice >= 1_500_000) return 20;
  if (homePrice <= 500_000) return 5;
  const minDollars = 500_000 * 0.05 + (homePrice - 500_000) * 0.1;
  return Math.ceil((minDollars / homePrice) * 100);
}

export function getMinimumDownPaymentDollars(homePrice) {
  if (homePrice >= 1_500_000) return homePrice * 0.2;
  if (homePrice <= 500_000) return homePrice * 0.05;
  return 500_000 * 0.05 + (homePrice - 500_000) * 0.1;
}

/**
 * Computes Ontario provincial marginal Land Transfer Tax brackets (2026).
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
 * Computes City of Toronto Municipal Land Transfer Tax (MLTT) brackets,
 * including the official April 1, 2026 luxury home rate increases above $3M.
 * Source: City of Toronto (toronto.ca/services-payments/property-taxes-utilities/municipal-land-transfer-tax-mltt).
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
 * Provincial Sales Tax charged in CASH on closing day on CMHC mortgage default insurance premiums.
 * Statutory rates: ON 8% PST, QC 9% QST, MB 7% PST, SK 6% PST. Other provinces/territories: 0%.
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
 * Estimates Provincial (and Toronto Municipal) Land Transfer Tax + First-Time Buyer Rebates
 * + statutory Provincial Sales Tax on CMHC insurance (paid in cash at closing).
 */
export function calculateClosingCosts({
  homePrice,
  downPaymentPercent,
  city,
  isFirstTimeBuyer = false,
  amortizationYears = 25,
  customLegalFees,
}) {
  const provCode = city?.provinceCode || 'ON';
  const isToronto = city?.id === 'toronto';
  const isMontreal = city?.id === 'montreal';
  const isNational = city?.id === 'canada';

  const minDownPaymentDollars = getMinimumDownPaymentDollars(homePrice);
  const chosenDownPaymentDollars = homePrice * (downPaymentPercent / 100);
  const baseLoan = Math.max(0, homePrice - chosenDownPaymentDollars);
  const cmhcRate = getCmhcRate(downPaymentPercent, homePrice, amortizationYears);
  const cmhcPremium = baseLoan * cmhcRate;
  const cmhcPstRate = getCmhcPstRate(isNational ? 'ON' : provCode);
  const cmhcPst = cmhcPremium * cmhcPstRate;

  let provincialLtt = 0;
  let municipalLtt = 0;
  let provincialRebate = 0;
  let municipalRebate = 0;
  let taxNote = 'One-time provincial government tax paid when the home legally becomes yours.';

  if (provCode === 'ON' || isNational) {
    provincialLtt = calcOntarioBrackets(homePrice);
    if (isFirstTimeBuyer) {
      provincialRebate = Math.min(4000, provincialLtt);
    }
    if (isToronto) {
      municipalLtt = calcTorontoMunicipalBrackets(homePrice);
      if (isFirstTimeBuyer) {
        municipalRebate = Math.min(4475, municipalLtt);
      }
      taxNote =
        'Toronto charges BOTH Ontario provincial tax AND a second City of Toronto MLTT (including April 2026 luxury rates above $3M).';
    } else if (isNational) {
      taxNote = 'Estimated using Ontario rules as a benchmark — pick your city above for exact provincial tax.';
    }
  } else if (provCode === 'BC') {
    if (homePrice > 0) provincialLtt += Math.min(homePrice, 200_000) * 0.01;
    if (homePrice > 200_000) provincialLtt += (Math.min(homePrice, 2_000_000) - 200_000) * 0.02;
    if (homePrice > 2_000_000) provincialLtt += (Math.min(homePrice, 3_000_000) - 2_000_000) * 0.03;
    // BC additional 2% residential PTT surtax above $3,000,000 (total 5% marginal rate)
    if (homePrice > 3_000_000) provincialLtt += (homePrice - 3_000_000) * 0.05;
    if (isFirstTimeBuyer && homePrice < 860_000) {
      // BC First-Time Home Buyers' Program: exempt on first $500K (up to $8,000 off) up to $835K,
      // phasing out linearly between $835,000 and $860,000.
      const fullCredit = Math.min(8000, provincialLtt);
      if (homePrice <= 835_000) {
        provincialRebate = fullCredit;
      } else {
        provincialRebate = fullCredit * ((860_000 - homePrice) / 25_000);
      }
    }
    taxNote =
      'BC Property Transfer Tax (1%–3%, plus 2% residential surtax over $3M; first-time buyers get up to $8,000 off under $835K, phasing out to $860K).';
  } else if (provCode === 'AB') {
    provincialLtt = 50 + Math.ceil(homePrice / 5000) * 5 + 50 + Math.ceil(baseLoan / 5000) * 5;
    taxNote = 'Good news: Alberta has no Land Transfer Tax — just statutory land title transfer & mortgage registration fees ($50 + $5 per $5,000 each).';
  } else if (provCode === 'QC') {
    // Official 2026 Quebec CPI-indexed Welcome Tax (Taxe de bienvenue) thresholds: $62,900 & $315,000
    if (homePrice > 0) provincialLtt += Math.min(homePrice, 62_900) * 0.005;
    if (homePrice > 62_900) provincialLtt += (Math.min(homePrice, 315_000) - 62_900) * 0.01;
    if (homePrice > 315_000) {
      const cap = isMontreal ? 552_300 : homePrice;
      provincialLtt += (Math.min(homePrice, cap) - 315_000) * 0.015;
    }
    if (isMontreal && homePrice > 552_300) {
      provincialLtt += (Math.min(homePrice, 1_104_700) - 552_300) * 0.02;
      if (homePrice > 1_104_700) provincialLtt += (Math.min(homePrice, 2_136_500) - 1_104_700) * 0.025;
      if (homePrice > 2_136_500) provincialLtt += (Math.min(homePrice, 3_113_000) - 2_136_500) * 0.035;
      if (homePrice > 3_113_000) provincialLtt += (homePrice - 3_113_000) * 0.04;
    }
    taxNote = isMontreal
      ? 'City of Montreal 2026 "Welcome Tax" (Taxe de bienvenue), billed shortly after closing.'
      : 'Quebec 2026 indexed "Welcome Tax" (Taxe de bienvenue), billed by the municipality after closing.';
  } else if (provCode === 'MB') {
    provincialLtt = 70; // Statutory $70 Manitoba Land Titles registration fee
    if (homePrice > 30_000) provincialLtt += (Math.min(homePrice, 90_000) - 30_000) * 0.005;
    if (homePrice > 90_000) provincialLtt += (Math.min(homePrice, 150_000) - 90_000) * 0.01;
    if (homePrice > 150_000) provincialLtt += (Math.min(homePrice, 200_000) - 150_000) * 0.015;
    if (homePrice > 200_000) provincialLtt += (homePrice - 200_000) * 0.02;
    taxNote = 'Manitoba Land Transfer Tax brackets plus the statutory $70 land titles registration fee.';
  } else if (provCode === 'SK') {
    provincialLtt = homePrice * 0.004;
    taxNote = 'Saskatchewan charges a statutory 0.4% ISC land title transfer fee instead of a steep LTT.';
  } else if (provCode === 'NS') {
    provincialLtt = homePrice * 0.015;
    taxNote = 'Nova Scotia municipalities charge a municipal Deed Transfer Tax (1.5% in Halifax; varies by town).';
  } else if (provCode === 'NB') {
    provincialLtt = homePrice * 0.01;
    taxNote = 'New Brunswick charges a flat 1% provincial Real Property Transfer Tax on closing day.';
  } else if (provCode === 'PE') {
    provincialLtt = homePrice * 0.01;
    if (isFirstTimeBuyer && homePrice <= 200_000) provincialRebate = provincialLtt;
    taxNote = 'PEI charges a 1% Real Property Transfer Tax (exempt for eligible first-time buyers up to $200,000).';
  } else if (provCode === 'NL') {
    provincialLtt = 100 + Math.max(0, Math.ceil((homePrice - 500) / 100) * 0.4);
    taxNote = 'Newfoundland & Labrador charges a deed registration fee ($100 + $0.40 per $100 over $500).';
  } else {
    provincialLtt = 450;
    taxNote = 'Northern territories charge a small statutory land titles registration fee at closing.';
  }

  const netProvincialLtt = Math.max(0, provincialLtt - provincialRebate);
  const netMunicipalLtt = Math.max(0, municipalLtt - municipalRebate);
  const totalNetLtt = netProvincialLtt + netMunicipalLtt;
  const totalRebate = provincialRebate + municipalRebate;
  const legalAndClosingFees =
    customLegalFees !== undefined && Number.isFinite(Number(customLegalFees))
      ? Math.max(0, Number(customLegalFees))
      : 3000;

  // CMHC insurance premium is usually added to the loan, EXCEPT provincial sales tax on CMHC (ON/QC/MB/SK), which must be paid in cash at closing.
  const totalCashNeeded = chosenDownPaymentDollars + totalNetLtt + cmhcPst + legalAndClosingFees;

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
    legalAndClosingFees,
    totalCashNeeded,
    isToronto,
    provCode,
    taxNote,
  };
}

/**
 * CMHC mortgage default insurance premium rate when down payment is under 20% and home price < $1.5M.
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
 * Computes Canadian monthly mortgage payment (semi-annual compounding standard).
 */
export function calculateCanadianMonthlyPayment(principal, annualRatePercent, amortizationYears = 25) {
  if (principal <= 0) return 0;
  const n = amortizationYears * 12;
  if (annualRatePercent <= 0) return principal / n;

  const nominalAnnual = annualRatePercent / 100;
  const effectiveMonthly = Math.pow(1 + nominalAnnual / 2, 1 / 6) - 1;
  const factor = Math.pow(1 + effectiveMonthly, n);
  return (principal * (effectiveMonthly * factor)) / (factor - 1);
}

/**
 * Full Canadian affordability calculation including CMHC (w/ 30-yr surcharge) & OSFI B-20 Stress Test.
 */
export function calculateAffordability({
  homePrice,
  downPaymentPercent,
  annualRatePercent,
  amortizationYears = 25,
  city = null,
}) {
  const downPaymentDollars = homePrice * (downPaymentPercent / 100);
  const baseLoan = Math.max(0, homePrice - downPaymentDollars);
  const cmhcRate = getCmhcRate(downPaymentPercent, homePrice, amortizationYears);
  const cmhcPremium = baseLoan * cmhcRate;
  const totalMortgage = baseLoan + cmhcPremium;

  const monthlyMortgage = calculateCanadianMonthlyPayment(
    totalMortgage,
    annualRatePercent,
    amortizationYears
  );

  // Canadian OSFI B-20 Mortgage Stress Test: higher of 5.25% or contract rate + 2%
  const stressTestRate = Math.max(5.25, Number((annualRatePercent + 2).toFixed(2)));
  const stressedMonthlyMortgage = calculateCanadianMonthlyPayment(
    totalMortgage,
    stressTestRate,
    amortizationYears
  );

  const taxRatePct = getMunicipalPropertyTaxRate(city);
  const estMonthlyTax = (homePrice * (taxRatePct / 100)) / 12;
  const estMonthlyHeat = 150;
  const totalMonthlyHousingAtStress = stressedMonthlyMortgage + estMonthlyTax + estMonthlyHeat;
  // CMHC standard 39% Gross Debt Service (GDS) ceiling
  const requiredGrossAnnualIncome = (totalMonthlyHousingAtStress / 0.39) * 12;

  return {
    downPaymentDollars,
    baseLoan,
    cmhcRate,
    cmhcPremium,
    totalMortgage,
    monthlyMortgage,
    stressTestRate,
    stressedMonthlyMortgage,
    taxRatePct,
    estMonthlyHeat,
    requiredGrossAnnualIncome,
  };
}

/**
 * Tailored 3-bullet plain-English guidance for Buyers, Owners, and Renters.
 */
export function getRoleAdvice({ city, resolved, propertyTypeId, rates }) {
  const place = resolved.shortLocationLabel;
  const homes = getPropertyPhrase(propertyTypeId);
  const status = getMarketStatus(resolved.salesToNewListingsRatio);
  const fixedRate = rates.fixedFiveYear.value;

  const calc20 = calculateAffordability({
    homePrice: resolved.averagePrice,
    downPaymentPercent: 20,
    annualRatePercent: fixedRate,
  });
  const monthlyDiff = Math.round(calc20.monthlyMortgage - city.rent);
  const rentCompareNote =
    monthlyDiff > 150
      ? `Right now, a typical mortgage in ${place} costs about ${formatCAD(monthlyDiff)} more per month than average 2-bedroom rent in ${city.shortName}, so renting saves you cash each month.`
      : monthlyDiff < -150
      ? `A typical mortgage in ${place} is about ${formatCAD(Math.abs(monthlyDiff))} less per month than ${city.shortName}'s 2-bedroom rent, so buying can pay off if you have a down payment.`
      : `A typical mortgage in ${place} costs almost the same each month as renting a 2-bedroom in ${city.shortName}, so your choice depends on how long you plan to stay.`;

  if (status.key === 'buyer') {
    return {
      buyer: [
        `Don't rush — ${homes} in ${place} are taking about ${resolved.daysOnMarket} days to sell, so you can visit several places and sleep on your choice.`,
        `Ask for a lower price and keep safety checks (like a home inspection) in your offer, because sellers have fewer buyers knocking.`,
        `With typical 5-year fixed loans around ${fixedRate.toFixed(2)}%, get a mortgage pre-approval first so you know your exact monthly budget.`,
      ],
      owner: [
        `If you plan to sell in ${place}, price your home realistically from day one — overpriced listings are sitting unsold for weeks.`,
        `If you are staying put, short-term price dips don't hurt you unless you sell, and borrowing rates around ${fixedRate.toFixed(2)}% help when your mortgage renews.`,
        `Thinking about moving up to a bigger house? A slower market is actually helpful for upgrading, since the bigger home is often discounted too.`,
      ],
      renter: [
        rentCompareNote,
        `Because so many ${homes} are sitting for sale around ${place}, some owners rent them out instead — giving you room to negotiate rent or ask for perks.`,
        `There is no rush to buy out of fear of missing out; use this calm stretch to grow your down payment savings.`,
      ],
    };
  }

  if (status.key === 'balanced') {
    return {
      buyer: [
        `You have fair breathing room in ${place}: ${homes} sell in roughly ${resolved.daysOnMarket} days, so good homes move steadily without wild bidding wars.`,
        `Offer close to recent sale prices rather than huge lowballs, and keep your inspection and financing conditions in place.`,
        `Lock in a rate hold around ${fixedRate.toFixed(2)}% before shopping so you are protected if borrowing costs wiggle.`,
      ],
      owner: [
        `Well-kept ${homes} in ${place} are selling smoothly at fair prices, usually within a month if priced accurately.`,
        `You don't need expensive renovations to sell — clean, bright photos and fair pricing do most of the heavy lifting right now.`,
        `If your mortgage renews soon, compare fixed (${fixedRate.toFixed(2)}%) and variable (${rates.variableFiveYear.value.toFixed(2)}%) offers early.`,
      ],
      renter: [
        rentCompareNote,
        `Home prices in ${place} aren't running away from you right now, so you can take your time deciding if you want to stay flexible or save to buy.`,
        `Compare total monthly costs (rent vs. mortgage + taxes + repairs) using the calculator below before making a move.`,
      ],
    };
  }

  return {
    buyer: [
      `Move quickly when you see a good home: ${homes} in ${place} sell in about ${resolved.daysOnMarket} days and may get competing offers.`,
      `Have your mortgage pre-approval letter ready before visiting open houses, and set a strict max budget so you don't overpay.`,
      `Consider nearby areas with more listings or homes that have been on the market for over 2 weeks for less competition.`,
    ],
    owner: [
      `This is a strong moment to sell in ${place} — low inventory (${resolved.monthsOfInventory} months) means buyers are competing for clean listings.`,
      `Remember that your next home will also be competitive if you stay in the same city, so plan where you'll move before listing.`,
      `Your home value has solid support right now, which can help when renewing your mortgage or comparing fixed (${fixedRate.toFixed(2)}%) vs. variable (${rates.variableFiveYear.value.toFixed(2)}%) rates.`,
    ],
    renter: [
      rentCompareNote,
      `Fast-moving home demand in ${place} can keep rentals tight too, so start looking at least 60 days early if you plan to move.`,
      `If buying feels too competitive today, keep building your savings — markets move in cycles and patience beats stretching your budget.`,
    ],
  };
}

/**
 * Finds the next upcoming date (>= today local midnight) from a sorted list of YYYY-MM-DD strings.
 */
export function getNextUpcomingDate(dateList = []) {
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  for (const iso of dateList) {
    const [y, m, d] = iso.split('-').map(Number);
    const target = new Date(y, m - 1, d);
    const diffMs = target.getTime() - todayMidnight.getTime();
    const daysAway = Math.round(diffMs / (1000 * 60 * 60 * 24));
    if (daysAway >= 0) {
      return {
        iso,
        formatted: formatShortDate(iso),
        daysAway,
      };
    }
  }

  const fallback = new Date(now.getFullYear(), now.getMonth() + 1, 15);
  const daysAway = Math.max(
    1,
    Math.round((fallback.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24))
  );
  const iso = `${fallback.getFullYear()}-${String(fallback.getMonth() + 1).padStart(2, '0')}-15`;
  return {
    iso,
    formatted: formatShortDate(iso),
    daysAway,
  };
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
  YT: 'yukon',
  NT: 'northwest-territories',
  NU: 'nunavut',
};

/**
 * Generates direct links to official live Canadian MLS & rental portals pre-targeted to
 * the exact selected city, neighbourhood, and property type.
 */
export function buildLiveListingUrls(city, resolved, propertyTypeId = 'all', filters = {}) {
  const isNational = city.id === 'canada';
  const citySlug = slugifyUrl(city.shortName);
  const provCode = city.provinceCode || 'ON';
  const provSlug = PROVINCE_SLUG[provCode] || 'ontario';
  const searchLocation = isNational
    ? 'Canada'
    : resolved.isNeighbourhood
    ? `${resolved.shortLocationLabel}, ${city.shortName}, ${provCode}`
    : `${city.shortName}, ${provCode}`;

  const typeWord =
    propertyTypeId === 'detached'
      ? 'detached house'
      : propertyTypeId === 'townhouse'
      ? 'townhouse'
      : propertyTypeId === 'condo'
      ? 'condo'
      : 'homes for sale';

  const zoloParams = new URLSearchParams();
  if (filters.maxBudget && Number.isFinite(filters.maxBudget)) {
    zoloParams.set('max_price', String(Math.round(filters.maxBudget)));
  }
  if (filters.minBeds && filters.minBeds > 0) {
    zoloParams.set('min_beds', String(filters.minBeds));
  }
  const zoloQuery = zoloParams.toString() ? `?${zoloParams.toString()}` : '';

  const zoloUrl = isNational
    ? 'https://www.zolo.ca/index.php?sarea=Canada'
    : `https://www.zolo.ca/${citySlug}-real-estate${
        propertyTypeId === 'condo'
          ? '/condos'
          : propertyTypeId === 'townhouse'
          ? '/townhouses'
          : propertyTypeId === 'detached'
          ? '/houses'
          : ''
      }${zoloQuery}`;

  const realtorUrl = isNational
    ? 'https://www.realtor.ca/map'
    : `https://www.realtor.ca/real-estate/${citySlug}-${provSlug}`;

  const houseSigmaUrl = `https://housesigma.com/web/en/market?municipality=${encodeURIComponent(
    isNational ? 'Toronto' : city.shortName
  )}`;

  const remaxUrl = isNational
    ? 'https://www.remax.ca/'
    : `https://www.remax.ca/${provCode.toLowerCase()}/${citySlug}-real-estate`;

  const rentalsUrl = isNational
    ? 'https://rentals.ca/'
    : `https://rentals.ca/${citySlug}`;

  const googleMlsUrl = `https://www.google.com/search?q=${encodeURIComponent(
    `${searchLocation} ${typeWord} Realtor.ca MLS`
  )}`;

  return {
    searchLocation,
    realtorUrl,
    zoloUrl,
    houseSigmaUrl,
    remaxUrl,
    rentalsUrl,
    googleMlsUrl,
  };
}

/**
 * Official 2026 Canadian municipal residential property tax rates (% of assessed value).
 * Sources: Municipal 2026 final tax bylaws, millrate.ca, glasslayer.ca, canadianpropertytax.com.
 * Note: Ontario rates apply to MPAC 2016 assessed values (often below current market value).
 */
const CITY_TAX_RATES = {
  toronto: 0.767,
  brampton: 1.253,
  mississauga: 1.088,
  caledon: 1.045,
  tottenham: 1.06,
  vaughan: 0.806,
  oakville: 0.858,
  milton: 0.843,
  markham: 0.727,
  'richmond-hill': 0.752,
  burlington: 0.946,
  ajax: 1.336,
  pickering: 1.337,
  whitby: 1.382,
  aurora: 0.874,
  ottawa: 1.272,
  hamilton: 1.557,
  'kitchener-waterloo': 1.419,
  kitchener: 1.406,
  waterloo: 1.432,
  cambridge: 1.512,
  guelph: 1.494,
  peterborough: 1.889,
  london: 1.525,
  windsor: 1.988,
  barrie: 1.468,
  vancouver: 0.336,
  'north-vancouver': 0.328,
  surrey: 0.34,
  burnaby: 0.351,
  victoria: 0.495,
  kelowna: 0.562,
  calgary: 0.665,
  edmonton: 1.036,
  montreal: 0.702,
  'quebec-city': 0.83,
  winnipeg: 1.321,
  saskatoon: 1.0,
  regina: 1.28,
  halifax: 1.113,
  moncton: 1.45,
  'st-johns': 0.91,
  charlottetown: 1.35,
};

const PROVINCE_TAX_FALLBACK = {
  ON: 1.15,
  BC: 0.45,
  AB: 0.85,
  QC: 0.82,
  MB: 1.3,
  SK: 1.08,
  NS: 1.15,
  NB: 1.42,
  NL: 0.92,
  PE: 1.3,
  YT: 1.15,
  NT: 1.1,
  NU: 1.1,
  CA: 0.95,
};

export function isExactCityPropertyTaxRate(city) {
  return Boolean(city?.id && Object.prototype.hasOwnProperty.call(CITY_TAX_RATES, city.id));
}

export function getMunicipalPropertyTaxRate(city) {
  if (!city) return 0.95;
  return CITY_TAX_RATES[city.id] ?? PROVINCE_TAX_FALLBACK[city.provinceCode] ?? 0.95;
}

export function getDefaultMonthlyBills(propertyTypeId = 'all') {
  return {
    condoFee:
      propertyTypeId === 'condo'
        ? 580
        : propertyTypeId === 'townhouse'
        ? 210
        : propertyTypeId === 'all'
        ? 140
        : 0,
    insurance: propertyTypeId === 'condo' ? 55 : 145,
    utilitiesAndUpkeep: propertyTypeId === 'condo' ? 140 : 310,
  };
}

/**
 * Full monthly ownership cost ("The Hidden Bills"):
 * Mortgage + Local Property Tax + Condo/Maintenance Fee + Home Insurance + Utilities & Upkeep.
 * Users can override condoFee, insurance, and utilitiesAndUpkeep with their own real quotes.
 */
export function calculateTrueMonthlyCost({
  homePrice,
  monthlyMortgage,
  city,
  propertyTypeId = 'all',
  customCondoFee,
  customInsurance,
  customUtilities,
}) {
  const taxRatePct = getMunicipalPropertyTaxRate(city);
  const isExactTaxRate = isExactCityPropertyTaxRate(city);
  const monthlyPropertyTax = (homePrice * (taxRatePct / 100)) / 12;
  const defaults = getDefaultMonthlyBills(propertyTypeId);

  const monthlyCondoFee =
    customCondoFee !== undefined && Number.isFinite(Number(customCondoFee))
      ? Math.max(0, Number(customCondoFee))
      : defaults.condoFee;
  const monthlyInsurance =
    customInsurance !== undefined && Number.isFinite(Number(customInsurance))
      ? Math.max(0, Number(customInsurance))
      : defaults.insurance;
  const monthlyUtilitiesAndUpkeep =
    customUtilities !== undefined && Number.isFinite(Number(customUtilities))
      ? Math.max(0, Number(customUtilities))
      : defaults.utilitiesAndUpkeep;

  const totalMonthlyCost =
    monthlyMortgage +
    monthlyPropertyTax +
    monthlyCondoFee +
    monthlyInsurance +
    monthlyUtilitiesAndUpkeep;

  return {
    taxRatePct,
    isExactTaxRate,
    monthlyPropertyTax,
    monthlyCondoFee,
    monthlyInsurance,
    monthlyUtilitiesAndUpkeep,
    totalMonthlyCost,
  };
}

/**
 * Reverse Canadian affordability engine ("What Can I Afford?"):
 * Given household income, down payment cash, and monthly debts, solves for the highest
 * home price passing Canadian GDS (39%), TDS (44%), OSFI B-20 stress test, and minimum down payment rules.
 */
export function calculateMaxAffordableHomePrice({
  annualIncome,
  downPaymentCash,
  monthlyDebts = 0,
  annualRatePercent = 4.73,
  amortizationYears = 25,
  city = null,
}) {
  const grossMonthly = Math.max(0, annualIncome) / 12;
  const cash = Math.max(0, downPaymentCash);
  const debts = Math.max(0, monthlyDebts);
  const taxRatePct = getMunicipalPropertyTaxRate(city);
  if (grossMonthly <= 0 || cash < 5000) {
    return {
      maxHomePrice: 0,
      estMonthlyMortgage: 0,
      limitingFactor: 'downPayment',
      taxRatePct,
      stressTestRate: Math.max(5.25, Number((annualRatePercent + 2).toFixed(2))),
    };
  }

  // Max price allowed purely by Canadian minimum down payment rules (5% / 10% / 20%)
  let cashMaxPrice = 0;
  if (cash <= 25_000) {
    cashMaxPrice = cash / 0.05;
  } else if (cash < 125_000) {
    cashMaxPrice = 500_000 + (cash - 25_000) / 0.1;
  } else if (cash < 300_000) {
    // Between $125k and $300k down: cap at $1,499,999 (since $1.5M+ strictly requires 20% = $300k)
    cashMaxPrice = 1_499_500;
  } else {
    cashMaxPrice = cash / 0.2;
  }

  const stressTestRate = Math.max(5.25, Number((annualRatePercent + 2).toFixed(2)));
  const maxHousingGds = grossMonthly * 0.39;
  const maxHousingTds = Math.max(0, grossMonthly * 0.44 - debts);
  const maxAllowedHousing = Math.min(maxHousingGds, maxHousingTds);

  // Binary search for max price supported by income under stress test
  let lo = 50_000;
  let hi = Math.min(cashMaxPrice, 4_000_000);
  if (hi < lo) {
    return { maxHomePrice: 0, estMonthlyMortgage: 0, limitingFactor: 'downPayment', taxRatePct, stressTestRate };
  }

  const passesIncome = (price) => {
    const downPct = Math.min(100, (cash / price) * 100);
    const baseLoan = Math.max(0, price - cash);
    const cmhc = baseLoan * getCmhcRate(downPct, price, amortizationYears);
    const stressedPmt = calculateCanadianMonthlyPayment(baseLoan + cmhc, stressTestRate, amortizationYears);
    const estTax = (price * (taxRatePct / 100)) / 12;
    const estHeat = 150;
    return stressedPmt + estTax + estHeat <= maxAllowedHousing;
  };

  if (!passesIncome(lo)) {
    return { maxHomePrice: 0, estMonthlyMortgage: 0, limitingFactor: 'income', taxRatePct, stressTestRate };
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

  return {
    maxHomePrice,
    estMonthlyMortgage,
    limitingFactor,
    taxRatePct,
    stressTestRate,
  };
}

/**
 * FHSA + RRSP Down Payment Savings Timeline simulator.
 * Statutory FHSA rules: $8,000/yr contribution room, $40,000 lifetime cap.
 * Illustrative assumptions: 3.0% HISA/GIC yield, 30% marginal tax refund bracket.
 */
export function calculateSavingsTimeline({
  targetCash,
  currentSavings = 25000,
  monthlySavings = 1500,
  useFhsa = true,
  savingsYieldPct = 3.0,
}) {
  const goal = Math.max(0, targetCash);
  const start = Math.max(0, currentSavings);
  if (start >= goal) {
    return { months: 0, years: 0, remMonths: 0, fhsaTaxBonusTotal: 0, monthsSavedWithFhsa: 0 };
  }
  const monthly = Math.max(50, monthlySavings);

  const simulate = (withFhsa) => {
    let bal = start;
    let months = 0;
    let fhsaLifetime = 0;
    let yearContrib = 0;
    let taxBonusTotal = 0;
    const monthlyGrowth = (Math.max(0, savingsYieldPct) / 100) / 12;

    while (bal < goal && months < 360) {
      months++;
      bal = bal * (1 + monthlyGrowth) + monthly;
      if (withFhsa && fhsaLifetime < 40_000) {
        const roomYear = Math.max(0, 8000 - yearContrib);
        const roomLife = Math.max(0, 40_000 - fhsaLifetime);
        const fhsaAdd = Math.min(monthly, roomYear, roomLife);
        yearContrib += fhsaAdd;
        fhsaLifetime += fhsaAdd;
      }
      // Annual tax refund reinvested every 12 months (~30% illustrative marginal bracket)
      if (months % 12 === 0) {
        if (withFhsa && yearContrib > 0) {
          const refund = yearContrib * 0.3;
          bal += refund;
          taxBonusTotal += refund;
        }
        yearContrib = 0;
      }
    }
    return { months, taxBonusTotal };
  };

  const simWith = simulate(useFhsa);
  const simWithout = simulate(false);

  return {
    months: simWith.months,
    years: Math.floor(simWith.months / 12),
    remMonths: simWith.months % 12,
    fhsaTaxBonusTotal: Math.round(simWith.taxBonusTotal),
    monthsSavedWithFhsa: Math.max(0, simWithout.months - simWith.months),
  };
}

/**
 * Rent vs. Buy 5-Year Wealth Check ("Which Leaves Me Richer?").
 */
export function calculateFiveYearWealth({
  homePrice,
  downPaymentPercent = 20,
  annualRatePercent = 4.73,
  amortizationYears = 25,
  city,
  propertyTypeId = 'all',
  homeGrowthPct = 3.0,
  investReturnPct = 6.0,
  isFirstTimeBuyer = true,
}) {
  const closing = calculateClosingCosts({
    homePrice,
    downPaymentPercent,
    city,
    isFirstTimeBuyer,
    amortizationYears,
  });
  const afford = calculateAffordability({
    homePrice,
    downPaymentPercent,
    annualRatePercent,
    amortizationYears,
    city,
  });
  const trueCost = calculateTrueMonthlyCost({
    homePrice,
    monthlyMortgage: afford.monthlyMortgage,
    city,
    propertyTypeId,
  });

  const nominal = annualRatePercent / 100;
  const effMonthlyRate = Math.pow(1 + nominal / 2, 1 / 6) - 1;
  const invMonthlyRate = investReturnPct / 100 / 12;
  const growthMonthlyRate = Math.pow(1 + homeGrowthPct / 100, 1 / 12) - 1;

  let remainingLoan = afford.totalMortgage;
  let currentHomeVal = homePrice;
  let investPortfolio = closing.totalCashNeeded; // renter invests down payment + closing cash
  let currentRent = city.rent;

  const series = [
    {
      year: 'Start',
      buyNetWorth: Math.round(closing.chosenDownPaymentDollars),
      rentNetWorth: Math.round(investPortfolio),
    },
  ];

  for (let yr = 1; yr <= 5; yr++) {
    for (let m = 0; m < 12; m++) {
      // Mortgage amortization step
      const interest = remainingLoan * effMonthlyRate;
      const principalPaid = Math.max(0, afford.monthlyMortgage - interest);
      remainingLoan = Math.max(0, remainingLoan - principalPaid);
      currentHomeVal = currentHomeVal * (1 + growthMonthlyRate);

      // Monthly cashflow difference invested (if renting is cheaper, renter invests difference; if buying is cheaper, portfolio still grows)
      const monthlySavingsIfRenting = trueCost.totalMonthlyCost - currentRent;
      investPortfolio = investPortfolio * (1 + invMonthlyRate) + Math.max(0, monthlySavingsIfRenting);
    }
    // Rent rises ~2.5% per year
    currentRent = currentRent * 1.025;

    // Net equity if sold at end of year (4.5% realtor + legal selling costs)
    const sellingCost = currentHomeVal * 0.045;
    const buyNetWorth = Math.max(0, currentHomeVal - remainingLoan - sellingCost);

    series.push({
      year: `Year ${yr}`,
      buyNetWorth: Math.round(buyNetWorth),
      rentNetWorth: Math.round(investPortfolio),
    });
  }

  const finalPoint = series[series.length - 1];
  const diff = finalPoint.buyNetWorth - finalPoint.rentNetWorth;

  return {
    series,
    buyFinal: finalPoint.buyNetWorth,
    rentFinal: finalPoint.rentNetWorth,
    winner: diff >= 0 ? 'buy' : 'rent',
    advantageDollars: Math.abs(diff),
    trueMonthlyOwnCost: Math.round(trueCost.totalMonthlyCost),
    startingRent: city.rent,
  };
}

/**
 * PRO FEATURE 1: "Is This Home a Good Deal?" Deal Checker & Smart Offer Negotiator.
 */
export function evaluateHomeDeal({
  askingPrice,
  benchmarkPrice,
  condition = 'average', // 'fixer' | 'average' | 'renovated'
  listingAge = 'normal', // 'new' (<7d) | 'normal' (14-30d) | 'stale' (45+d)
  snlr = 45,
  daysOnMarket = 28,
}) {
  const safeAsk = Math.max(50_000, Number(askingPrice) || benchmarkPrice);
  const safeBench = Math.max(50_000, Number(benchmarkPrice) || 650_000);

  const conditionFactor =
    condition === 'fixer' ? 0.9 : condition === 'renovated' ? 1.08 : 1.0;
  const fairValue = Math.round((safeBench * conditionFactor) / 1000) * 1000;
  const deltaDollars = safeAsk - fairValue;
  const deltaPct = ((safeAsk - fairValue) / fairValue) * 100;

  let verdict = 'fair';
  let tone = 'amber';
  if (deltaPct <= -4) {
    verdict = 'bargain';
    tone = 'emerald';
  } else if (deltaPct >= 5) {
    verdict = 'overpriced';
    tone = 'rose';
  }

  // Negotiation discount % based on market heat (SNLR) and how long the home sat unsold
  let marketDiscount = snlr < 45 ? 0.045 : snlr <= 65 ? 0.02 : -0.015;
  const ageDiscount = listingAge === 'stale' ? 0.035 : listingAge === 'normal' ? 0.01 : -0.01;
  const totalDiscount = Math.max(-0.03, Math.min(0.11, marketDiscount + ageDiscount));

  const sweetSpotBase = Math.min(safeAsk, fairValue) * (1 - Math.max(0, totalDiscount * 0.7));
  const sweetSpot = Math.round(sweetSpotBase / 1000) * 1000;
  const lowball = Math.round((sweetSpot * 0.96) / 1000) * 1000;
  const maxWalkAway = Math.round((fairValue * (snlr > 65 ? 1.03 : 1.0)) / 1000) * 1000;

  let strategyTip = '';
  if (snlr < 45) {
    strategyTip =
      listingAge === 'stale'
        ? `This home has been sitting unsold in a Buyer's Market (typical homes take ${daysOnMarket} days) — sellers are usually eager, so start near the Lowball offer and keep your inspection & financing conditions.`
        : `Buyers have the upper hand here right now — you don't need to rush into a bidding war; starting 3%–5% under asking with full safety conditions is completely normal.`;
  } else if (snlr <= 65) {
    strategyTip =
      listingAge === 'stale'
        ? `Even in a balanced market, a listing sitting 45+ days usually means it started too high — aim right at the Sweet Spot and ask for a normal closing date.`
        : `This is a fair, balanced market — offer close to the Sweet Spot value and include a financing & inspection clause so you stay protected.`;
  } else {
    strategyTip =
      listingAge === 'new'
        ? `Sellers are winning here right now — fresh listings can attract multiple offers, so get your mortgage pre-approval ready and stick strictly to your Max Walk-Away number.`
        : `Competition is hot in this area, but because this listing didn't sell right away, you still have room to negotiate near the Sweet Spot without overpaying.`;
  }

  return {
    fairValue,
    deltaDollars,
    deltaPct: Number(deltaPct.toFixed(1)),
    verdict,
    tone,
    lowball,
    sweetSpot,
    maxWalkAway,
    strategyTip,
  };
}

/**
 * PRO FEATURE 2: "Should I Buy Now or Wait 1 Year?" Market Timing Simulator.
 */
export function calculateBuyNowVsWait({
  homePrice,
  downPaymentPercent = 20,
  currentRate = 4.73,
  amortizationYears = 25,
  city,
  propertyTypeId = 'all',
  priceMovePct = 0, // -10 to +10 (%)
  rateMovePct = -0.25, // -1.00 to +1.00 (%)
  savingsYieldPct = 3.0, // Realistic 2026 Canadian HISA/GIC yield near 2.75% BoC policy rate
  isFirstTimeBuyer = true,
}) {
  const nowAfford = calculateAffordability({
    homePrice,
    downPaymentPercent,
    annualRatePercent: currentRate,
    amortizationYears,
    city,
  });
  const nowClosing = calculateClosingCosts({
    homePrice,
    downPaymentPercent,
    city,
    isFirstTimeBuyer,
    amortizationYears,
  });
  const nowTrueCost = calculateTrueMonthlyCost({
    homePrice,
    monthlyMortgage: nowAfford.monthlyMortgage,
    city,
    propertyTypeId,
  });

  // Scenario B: Wait 12 months
  const futurePrice = Math.max(100_000, Math.round((homePrice * (1 + priceMovePct / 100)) / 1000) * 1000);
  const futureRate = Math.max(1.0, Number((currentRate + rateMovePct).toFixed(2)));
  const futureAfford = calculateAffordability({
    homePrice: futurePrice,
    downPaymentPercent,
    annualRatePercent: futureRate,
    amortizationYears,
    city,
  });

  const rentPaidWhileWaiting = Math.round(city.rent * 12);
  const cashInterestEarnedWaiting = Math.round(nowClosing.totalCashNeeded * (Math.max(0, savingsYieldPct) / 100));
  const monthlyPaymentChange = Math.round(futureAfford.monthlyMortgage - nowAfford.monthlyMortgage);

  // 5-year comparative financial impact of waiting 1 year:
  // Waiting saves/costs: price drop/rise + 48 months of mortgage payment diff + cash interest - rent spent - 1 yr equity missed
  const effMonthlyRate = Math.pow(1 + currentRate / 100 / 2, 1 / 6) - 1;
  let yr1PrincipalBuiltIfBuyNow = 0;
  let bal = nowAfford.totalMortgage;
  for (let m = 0; m < 12; m++) {
    const interest = bal * effMonthlyRate;
    const princ = Math.max(0, nowAfford.monthlyMortgage - interest);
    yr1PrincipalBuiltIfBuyNow += princ;
    bal = Math.max(0, bal - princ);
  }
  const yr1UnrecoverableOwnCost = Math.round(
    (nowTrueCost.totalMonthlyCost - yr1PrincipalBuiltIfBuyNow / 12) * 12
  );
  const yr1PriceChangeDollars = futurePrice - homePrice;

  // Positive = Buying Now comes out ahead over 5 years; Negative = Waiting 1 Year comes out ahead
  const buyNowAdvantage = Math.round(
    yr1PriceChangeDollars +
      monthlyPaymentChange * 48 +
      rentPaidWhileWaiting -
      yr1UnrecoverableOwnCost -
      cashInterestEarnedWaiting
  );

  let verdict = 'toss_up';
  let tone = 'amber';
  if (buyNowAdvantage > 8000) {
    verdict = 'buy_now';
    tone = 'emerald';
  } else if (buyNowAdvantage < -8000) {
    verdict = 'wait';
    tone = 'indigo';
  }

  return {
    futurePrice,
    futureRate,
    nowMonthlyMortgage: Math.round(nowAfford.monthlyMortgage),
    futureMonthlyMortgage: Math.round(futureAfford.monthlyMortgage),
    monthlyPaymentChange,
    rentPaidWhileWaiting,
    cashInterestEarnedWaiting,
    yr1PriceChangeDollars,
    buyNowAdvantage,
    verdict,
    tone,
  };
}

/**
 * PRO FEATURE 3: Mortgage Payoff Accelerator & Lump-Sum Simulator (Canadian Semi-Annual Compounding).
 */
export function calculatePayoffAcceleration({
  homePrice,
  downPaymentPercent = 20,
  annualRatePercent = 4.73,
  amortizationYears = 25,
  acceleratedBiWeekly = true,
  extraMonthly = 250,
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

    // Accelerated bi-weekly pays 26 half-payments = 13 monthly payments/year (+1/12 extra each month)
    const monthlyExtra = withAccel
      ? (acceleratedBiWeekly ? baseMonthly / 12 : 0) + Math.max(0, extraMonthly)
      : 0;
    const lump = withAccel ? Math.max(0, annualLumpSum) : 0;

    while (bal > 0.5 && months < maxMonths) {
      months++;
      const interest = bal * effMonthlyRate;
      totalInterest += interest;
      let payment = baseMonthly + monthlyExtra;
      if (lump > 0 && months % 12 === 0) {
        payment += lump;
      }
      const principalPaid = Math.max(0, payment - interest);
      bal = Math.max(0, bal - principalPaid);

      if (months === 60) {
        fiveYearBalance = Math.round(bal);
      }
      if (months % 12 === 0) {
        yearlyBalances.push(Math.round(bal));
      }
    }
    if (months < 60) fiveYearBalance = 0;
    while (yearlyBalances.length <= amortizationYears) {
      yearlyBalances.push(0);
    }

    return {
      months,
      totalInterest: Math.round(totalInterest),
      fiveYearBalance,
      yearlyBalances,
    };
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
 * PRO FEATURE 4: Pro Investment & Rental Cash-Flow Analyzer (Cap Rate, Cash-on-Cash, 5-Yr ROI).
 */
export function calculateRentalInvestment({
  homePrice,
  downPaymentPercent = 20,
  annualRatePercent = 4.73,
  amortizationYears = 25,
  monthlyRent = 2500,
  city,
  propertyTypeId = 'all',
  vacancyAndRepairsPct = 8, // % of gross rent set aside for vacancies & maintenance
  expectedAppreciationPct = 3.0, // user-editable assumption (not guaranteed)
}) {
  const safeDownPct = Math.max(20, downPaymentPercent); // Investment properties in Canada require >=20% down
  const afford = calculateAffordability({
    homePrice,
    downPaymentPercent: safeDownPct,
    annualRatePercent,
    amortizationYears,
    city,
  });
  const closing = calculateClosingCosts({
    homePrice,
    downPaymentPercent: safeDownPct,
    city,
    isFirstTimeBuyer: false,
    amortizationYears,
  });
  const taxRatePct = getMunicipalPropertyTaxRate(city);
  const monthlyPropertyTax = (homePrice * (taxRatePct / 100)) / 12;
  const defaults = getDefaultMonthlyBills(propertyTypeId);
  const monthlyCondoFee = defaults.condoFee;
  const monthlyInsurance = propertyTypeId === 'condo' ? 65 : 165;
  const monthlyReserve = monthlyRent * (vacancyAndRepairsPct / 100);

  const operatingExpensesMonthly =
    monthlyPropertyTax + monthlyCondoFee + monthlyInsurance + monthlyReserve;
  const totalMonthlyOutflow = afford.monthlyMortgage + operatingExpensesMonthly;
  const monthlyCashFlow = monthlyRent - totalMonthlyOutflow;
  const annualCashFlow = monthlyCashFlow * 12;

  const annualNoi = (monthlyRent - operatingExpensesMonthly) * 12;
  const capRatePct = (annualNoi / Math.max(1, homePrice)) * 100;
  const grossYieldPct = ((monthlyRent * 12) / Math.max(1, homePrice)) * 100;
  const totalCashInvested = Math.max(1, closing.totalCashNeeded);
  const cashOnCashPct = (annualCashFlow / totalCashInvested) * 100;

  // Estimate Year 1 principal paid down by tenant
  const effMonthlyRate = Math.pow(1 + annualRatePercent / 100 / 2, 1 / 6) - 1;
  let bal = afford.totalMortgage;
  let year1PrincipalPaid = 0;
  for (let m = 0; m < 12; m++) {
    const interest = bal * effMonthlyRate;
    const princ = Math.max(0, afford.monthlyMortgage - interest);
    year1PrincipalPaid += princ;
    bal = Math.max(0, bal - princ);
  }

  // Total Year 1 Return (Cash Flow + Principal Paydown + user-chosen home appreciation assumption)
  const estAnnualAppreciation = homePrice * (Math.max(-10, Math.min(15, expectedAppreciationPct)) / 100);
  const totalYear1Gain = annualCashFlow + year1PrincipalPaid + estAnnualAppreciation;
  const totalReturnPct = (totalYear1Gain / totalCashInvested) * 100;

  let tone = 'rose';
  let grade = 'Negative Monthly Cash Flow';
  if (monthlyCashFlow >= 100) {
    tone = 'emerald';
    grade = 'Cash-Flow Positive';
  } else if (monthlyCashFlow >= -300) {
    tone = 'amber';
    grade = 'Near Break-Even';
  }

  return {
    monthlyMortgage: Math.round(afford.monthlyMortgage),
    monthlyPropertyTax: Math.round(monthlyPropertyTax),
    monthlyCondoFee: Math.round(monthlyCondoFee),
    monthlyInsurance: Math.round(monthlyInsurance),
    monthlyReserve: Math.round(monthlyReserve),
    totalMonthlyOutflow: Math.round(totalMonthlyOutflow),
    monthlyCashFlow: Math.round(monthlyCashFlow),
    annualCashFlow: Math.round(annualCashFlow),
    totalCashInvested: Math.round(totalCashInvested),
    capRatePct: Number(capRatePct.toFixed(2)),
    grossYieldPct: Number(grossYieldPct.toFixed(2)),
    cashOnCashPct: Number(cashOnCashPct.toFixed(1)),
    year1PrincipalPaid: Math.round(year1PrincipalPaid),
    totalReturnPct: Number(totalReturnPct.toFixed(1)),
    tone,
    grade,
  };
}

/**
 * PRO FEATURE 5: Neighbourhood & City Lifestyle Notes.
 *
 * Deliberately NOT scores: this app holds no sourced transit, walkability,
 * school, or lot-size data, so rating those out of 10 from an area name or
 * a price would be invented precision. Each row either states the basis it
 * does have (the modelled typical-price estimate, as a plain price band)
 * or says "Not rated" and what to verify instead.
 */
export function getLifestyleNotes(resolved) {
  const price = Number(resolved?.averagePrice) || null;
  const priceBand =
    price == null
      ? 'Price band unavailable'
      : price < 500_000
      ? 'Under $500k typical-price band'
      : price < 800_000
      ? '$500k–$800k typical-price band'
      : price < 1_100_000
      ? '$800k–$1.1M typical-price band'
      : 'Over $1.1M typical-price band';

  return [
    {
      key: 'value',
      label: 'Price Level (Not a Value Rating)',
      value: priceBand,
      note:
        price == null
          ? 'No typical-price estimate is loaded for this selection, so no price band is shown.'
          : `Basis: only this app's modelled typical-price estimate (${formatCAD(price)}) for the selected area and home type. A lower band means a lower estimated price — it says nothing about value for money, which depends on the specific home, street, and what you need nearby.`,
    },
    {
      key: 'transit',
      label: 'Commute & Transit',
      value: 'Not rated — no sourced data',
      note: 'This app has no transit schedules, station distances, or commute-time data, so we do not guess a rating from the city or area name. Check the actual route to work/school at rush hour before offering.',
    },
    {
      key: 'walk',
      label: 'Walkability & Shops',
      value: 'Not rated — no sourced data',
      note: 'No walkability or amenity dataset is loaded here. Walk the street yourself and check groceries, pharmacy, and daily errands from the exact address.',
    },
    {
      key: 'family',
      label: 'Family & Schools',
      value: 'Not rated — no sourced data',
      note: 'School quality and catchments cannot be inferred from price or from whether an area name sounds suburban. Confirm the assigned schools and catchment boundaries with the local school board for the exact address.',
    },
    {
      key: 'space',
      label: 'Space & Yards',
      value: 'Not rated — depends on the property',
      note: 'Lot size, yard, and interior space vary home by home, not by neighbourhood label. Compare the listing\u2019s lot dimensions and finished square footage for each property you tour.',
    },
  ];
}

/**
 * PRO FEATURE 6: "House A vs. House B" Tour Compare (Freehold vs. Condo Fee Trap).
 */
export function compareTwoHomes({
  homeA,
  homeB,
  annualRatePercent = 4.73,
  amortizationYears = 25,
  city,
}) {
  const taxRatePct = getMunicipalPropertyTaxRate(city);

  const analyze = (h) => {
    const price = Math.max(50_000, Number(h.price) || 500_000);
    const minDown = getMinimumDownPaymentPercent(price);
    const downPct = Math.max(minDown, Math.min(80, Number(h.downPct) || 20));
    const condoFee = Math.max(0, Number(h.condoFee) || 0);
    const isCondo = condoFee >= 250;

    const afford = calculateAffordability({
      homePrice: price,
      downPaymentPercent: downPct,
      annualRatePercent,
      amortizationYears,
      city,
    });
    const monthlyTax = (price * (taxRatePct / 100)) / 12;
    const monthlyInsurance = isCondo ? 55 : 145;
    const monthlyUtilities = isCondo ? 130 : 280;
    const totalMonthly =
      afford.monthlyMortgage + monthlyTax + condoFee + monthlyInsurance + monthlyUtilities;

    // 5-year unrecoverable cost vs equity built (3% growth)
    const effMonthlyRate = Math.pow(1 + annualRatePercent / 100 / 2, 1 / 6) - 1;
    let bal = afford.totalMortgage;
    let principalPaid5Yr = 0;
    for (let m = 0; m < 60; m++) {
      const interest = bal * effMonthlyRate;
      const princ = Math.max(0, afford.monthlyMortgage - interest);
      principalPaid5Yr += princ;
      bal = Math.max(0, bal - princ);
    }
    const futureVal5Yr = price * Math.pow(1.03, 5);
    const equity5Yr = Math.max(0, futureVal5Yr - bal);
    const condoFees5Yr = condoFee * 60;

    // Equivalent mortgage size represented by monthly condo fee (so users see the "Condo Fee Trap")
    const monthlyPer100k = calculateCanadianMonthlyPayment(100_000, annualRatePercent, amortizationYears);
    const condoFeeBuyingPowerLost =
      monthlyPer100k > 0 ? Math.round((condoFee / monthlyPer100k) * 100_000) : 0;

    return {
      name: h.name,
      price,
      downPct,
      downDollars: Math.round(afford.downPaymentDollars),
      monthlyMortgage: Math.round(afford.monthlyMortgage),
      monthlyTax: Math.round(monthlyTax),
      condoFee: Math.round(condoFee),
      monthlyInsurance,
      monthlyUtilities,
      totalMonthly: Math.round(totalMonthly),
      principalPaid5Yr: Math.round(principalPaid5Yr),
      equity5Yr: Math.round(equity5Yr),
      condoFees5Yr: Math.round(condoFees5Yr),
      condoFeeBuyingPowerLost,
    };
  };

  const a = analyze(homeA);
  const b = analyze(homeB);
  const monthlyDiff = a.totalMonthly - b.totalMonthly;
  const cheaperMonthly = monthlyDiff === 0 ? 'tie' : monthlyDiff < 0 ? 'A' : 'B';
  const higherEquity = a.equity5Yr === b.equity5Yr ? 'tie' : a.equity5Yr > b.equity5Yr ? 'A' : 'B';

  return {
    a,
    b,
    monthlyDiff: Math.abs(monthlyDiff),
    cheaperMonthly,
    higherEquity,
    equityDiff: Math.abs(a.equity5Yr - b.equity5Yr),
    taxRatePct,
  };
}

/**
 * Statutory provincial sales tax (GST/HST/QST) applied to real estate commissions in Canada (2026).
 * Note: Nova Scotia reduced HST from 15% to 14% effective April 1, 2025.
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

/**
 * PRO FEATURE 7: "What Will I Walk Away With?" Home Seller Net Proceeds & Move-Up Calculator.
 */
export function calculateSellerNetProceeds({
  salePrice,
  remainingMortgage = 0,
  commissionPct = 4.5,
  provinceCode = 'ON',
  legalFees = 2000,
  mortgagePenalty = 0,
}) {
  const safeSale = Math.max(50_000, Number(salePrice) || 0);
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

  // Rough next-home buying power assuming you put net cash as 20% down (minus ~3% closing cushion)
  const usableForDownPayment = Math.max(0, netCashInPocket * 0.92);
  const nextHomeAt20PctDown = Math.round((usableForDownPayment / 0.2) / 5000) * 5000;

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
    nextHomeAt20PctDown,
  };
}

/**
 * PRO FEATURE 8: "Should I Break My Mortgage Early?" Penalty vs. Savings Checker.
 */
export function calculateMortgageBreakPenalty({
  remainingBalance = 500_000,
  currentRate = 5.79,
  newRate = 4.73,
  monthsRemaining = 24,
  mortgageType = 'fixed', // 'fixed' | 'variable'
  dischargeAndSwitchFees = 1000,
}) {
  const bal = Math.max(10_000, Number(remainingBalance) || 0);
  const oldR = Math.max(0.5, Number(currentRate) || 0);
  const newR = Math.max(0.5, Number(newRate) || 0);
  const months = Math.max(1, Math.min(60, Number(monthsRemaining) || 12));
  const safeFees = Math.max(0, Number(dischargeAndSwitchFees) || 0);

  // Standard 3-month interest penalty
  const threeMonthPenalty = bal * (oldR / 100) * (3 / 12);

  // Base contract-rate IRD (Interest Rate Differential) floor.
  // Big 6 banks often charge MORE than this using posted-rate discount rules — always request a written payout quote.
  const rateDrop = Math.max(0, oldR - newR);
  const irdEstimate =
    mortgageType === 'fixed'
      ? bal * (rateDrop / 100) * (months / 12)
      : 0;

  const estimatedPenalty = Math.round(
    mortgageType === 'fixed' ? Math.max(threeMonthPenalty, irdEstimate) : threeMonthPenalty
  );
  const totalCostToSwitch = estimatedPenalty + safeFees;

  // Monthly & remaining-term payment comparison (using 20-year remaining amortization baseline)
  const oldMonthly = calculateCanadianMonthlyPayment(bal, oldR, 20);
  const newMonthly = calculateCanadianMonthlyPayment(bal, newR, 20);
  const monthlySavings = Math.round(oldMonthly - newMonthly);

  // Approximate interest saved over the remaining months of current term
  const grossTermSavings = Math.round(bal * ((oldR - newR) / 100) * (months / 12));
  const netGain = grossTermSavings - totalCostToSwitch;
  const breakEvenMonths =
    monthlySavings > 0 ? Math.ceil(totalCostToSwitch / monthlySavings) : null;

  let tone = 'rose';
  let verdict = 'wait';
  if (netGain >= 1500 && monthlySavings > 0) {
    tone = 'emerald';
    verdict = 'switch';
  } else if (netGain > -1500 && monthlySavings > 0) {
    tone = 'amber';
    verdict = 'close';
  }

  return {
    estimatedPenalty,
    penaltyMethod:
      mortgageType === 'fixed' && irdEstimate > threeMonthPenalty
        ? 'Contract-Rate IRD Floor (Big 6 posted IRD can be higher)'
        : '3-Month Interest',
    dischargeAndSwitchFees: safeFees,
    totalCostToSwitch,
    oldMonthly: Math.round(oldMonthly),
    newMonthly: Math.round(newMonthly),
    monthlySavings,
    grossTermSavings,
    netGain,
    breakEvenMonths,
    tone,
    verdict,
  };
}
