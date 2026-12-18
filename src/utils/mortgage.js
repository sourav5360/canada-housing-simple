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
  const isTypeBreakdown = propertyTypeId !== 'all';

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
  const historyIsRescaled = Boolean(area) || isTypeBreakdown;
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
    // City type breakdowns are constant-offset modelled estimates.
    isTypeBreakdown,
    // Neighbourhood x type figures are synthesized in this function.
    isNeighbourhoodTypeEstimate: Boolean(area) && isTypeBreakdown,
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
  const estimatePhrase = resolved.isNeighbourhoodTypeEstimate
    ? 'In this modelled neighbourhood-by-type estimate'
    : resolved.isTypeBreakdown
    ? 'In this modelled type-breakdown estimate'
    : 'In this estimate';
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
 * Computes Ontario marginal Land Transfer Tax (also used by Toronto's matching municipal brackets).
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
 * Estimates Provincial (and Toronto Municipal) Land Transfer Tax + First-Time Buyer Rebates.
 */
export function calculateClosingCosts({
  homePrice,
  downPaymentPercent,
  city,
  isFirstTimeBuyer = false,
}) {
  const provCode = city?.provinceCode || 'ON';
  const isToronto = city?.id === 'toronto';
  const isMontreal = city?.id === 'montreal';
  const isNational = city?.id === 'canada';

  const minDownPaymentDollars = getMinimumDownPaymentDollars(homePrice);
  const chosenDownPaymentDollars = homePrice * (downPaymentPercent / 100);
  const baseLoan = Math.max(0, homePrice - chosenDownPaymentDollars);
  const cmhcRate = getCmhcRate(downPaymentPercent, homePrice);
  const cmhcPremium = baseLoan * cmhcRate;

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
      municipalLtt = calcOntarioBrackets(homePrice);
      if (isFirstTimeBuyer) {
        municipalRebate = Math.min(4475, municipalLtt);
      }
      taxNote = 'Toronto charges BOTH Ontario provincial tax AND a second City of Toronto tax on closing day.';
    } else if (isNational) {
      taxNote = 'Estimated using Ontario rules as a benchmark — pick your city above for exact provincial tax.';
    }
  } else if (provCode === 'BC') {
    if (homePrice > 0) provincialLtt += Math.min(homePrice, 200_000) * 0.01;
    if (homePrice > 200_000) provincialLtt += (Math.min(homePrice, 2_000_000) - 200_000) * 0.02;
    if (homePrice > 2_000_000) provincialLtt += (homePrice - 2_000_000) * 0.03;
    if (isFirstTimeBuyer && homePrice <= 835_000) {
      // BC First-Time Home Buyers' Program: exempt on first $500K (phased out $835K-$860K)
      provincialRebate = Math.min(8000, provincialLtt);
    }
    taxNote = 'BC Property Transfer Tax paid at closing (first-time buyers get up to $8,000 off under $835K).';
  } else if (provCode === 'AB') {
    provincialLtt = 50 + Math.ceil(homePrice / 5000) * 5 + 50 + Math.ceil(baseLoan / 5000) * 5;
    taxNote = 'Good news: Alberta has no big Land Transfer Tax — just a small land title registration fee.';
  } else if (provCode === 'QC') {
    if (homePrice > 0) provincialLtt += Math.min(homePrice, 58_900) * 0.005;
    if (homePrice > 58_900) provincialLtt += (Math.min(homePrice, 294_600) - 58_900) * 0.01;
    if (homePrice > 294_600) {
      const cap = isMontreal ? 500_000 : homePrice;
      provincialLtt += (Math.min(homePrice, cap) - 294_600) * 0.015;
    }
    if (isMontreal && homePrice > 500_000) {
      provincialLtt += (Math.min(homePrice, 1_000_000) - 500_000) * 0.02;
      if (homePrice > 1_000_000) provincialLtt += (homePrice - 1_000_000) * 0.025;
    }
    taxNote = 'Quebec\'s "Welcome Tax" (Taxe de bienvenue), billed by the city shortly after closing.';
  } else if (provCode === 'MB') {
    if (homePrice > 30_000) provincialLtt += (Math.min(homePrice, 90_000) - 30_000) * 0.005;
    if (homePrice > 90_000) provincialLtt += (Math.min(homePrice, 150_000) - 90_000) * 0.01;
    if (homePrice > 150_000) provincialLtt += (Math.min(homePrice, 200_000) - 150_000) * 0.015;
    if (homePrice > 200_000) provincialLtt += (homePrice - 200_000) * 0.02;
  } else if (provCode === 'SK') {
    provincialLtt = homePrice * 0.004;
    taxNote = 'Saskatchewan charges a modest ~0.4% land title transfer fee instead of a steep LTT.';
  } else if (provCode === 'NS') {
    provincialLtt = homePrice * 0.015;
    taxNote = 'Nova Scotia municipalities charge a ~1.5% Deed Transfer Tax when you buy.';
  } else if (provCode === 'NB') {
    provincialLtt = homePrice * 0.01;
    taxNote = 'New Brunswick charges a flat 1% Land Transfer Tax on closing day.';
  } else if (provCode === 'PE') {
    provincialLtt = homePrice * 0.01;
    if (isFirstTimeBuyer && homePrice <= 200_000) provincialRebate = provincialLtt;
  } else if (provCode === 'NL') {
    provincialLtt = 100 + Math.max(0, Math.ceil((homePrice - 500) / 100) * 0.4);
    taxNote = 'Newfoundland charges a smaller registration fee instead of a percentage land transfer tax.';
  } else {
    provincialLtt = 450;
    taxNote = 'Northern territories charge a small flat land titles registration fee at closing.';
  }

  const netProvincialLtt = Math.max(0, provincialLtt - provincialRebate);
  const netMunicipalLtt = Math.max(0, municipalLtt - municipalRebate);
  const totalNetLtt = netProvincialLtt + netMunicipalLtt;
  const totalRebate = provincialRebate + municipalRebate;
  const legalAndClosingFees = 3000;

  // Note: CMHC insurance is typically added to the mortgage loan (not cash at closing)
  const totalCashNeeded = chosenDownPaymentDollars + totalNetLtt + legalAndClosingFees;

  return {
    minDownPaymentDollars,
    chosenDownPaymentDollars,
    cmhcPremium,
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
 * CMHC mortgage default insurance premium rate when down payment is under 20%.
 */
export function getCmhcRate(downPaymentPercent, homePrice) {
  if (downPaymentPercent >= 20 || homePrice >= 1_500_000) return 0;
  if (downPaymentPercent >= 15) return 0.028;
  if (downPaymentPercent >= 10) return 0.031;
  return 0.04;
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
 * Full Canadian affordability calculation including CMHC & Stress Test.
 */
export function calculateAffordability({
  homePrice,
  downPaymentPercent,
  annualRatePercent,
  amortizationYears = 25,
}) {
  const downPaymentDollars = homePrice * (downPaymentPercent / 100);
  const baseLoan = Math.max(0, homePrice - downPaymentDollars);
  const cmhcRate = getCmhcRate(downPaymentPercent, homePrice);
  const cmhcPremium = baseLoan * cmhcRate;
  const totalMortgage = baseLoan + cmhcPremium;

  const monthlyMortgage = calculateCanadianMonthlyPayment(
    totalMortgage,
    annualRatePercent,
    amortizationYears
  );

  // Canadian Mortgage Stress Test: higher of 5.25% or contract rate + 2%
  const stressTestRate = Math.max(5.25, Number((annualRatePercent + 2).toFixed(2)));
  const stressedMonthlyMortgage = calculateCanadianMonthlyPayment(
    totalMortgage,
    stressTestRate,
    amortizationYears
  );

  const estMonthlyTax = (homePrice * 0.0085) / 12;
  const estMonthlyHeat = 150;
  const totalMonthlyHousingAtStress = stressedMonthlyMortgage + estMonthlyTax + estMonthlyHeat;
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

const CITY_STREETS = {
  brampton: ['Creditview Rd', 'Queen St E', 'Bovaird Dr W', 'Sandalwood Pkwy E', 'Chinguacousy Rd', 'Main St N'],
  tottenham: ['Mill St W', 'Queen St N', 'Dillane St E', 'Nolan Rd', 'Rogers Rd', 'Dufferin St'],
  toronto: ['Bay St', 'Queen St E', 'Yonge St', 'Bloor St W', 'King St W', 'Danforth Ave'],
  mississauga: ['Hurontario St', 'Lakeshore Rd E', 'Erin Mills Pkwy', 'Burnhamthorpe Rd W', 'Queen St S', 'Eglinton Ave W'],
  caledon: ['King St E', 'Mayfield Rd', 'Old Church Rd', 'Airport Rd', 'Queen St S', 'Highway 50'],
  vaughan: ['Major Mackenzie Dr W', 'Weston Rd', 'Islington Ave', 'Rutherford Rd', 'Highway 7', 'Bathurst St'],
  oakville: ['Lakeshore Rd E', 'Trafalgar Rd', 'Upper Middle Rd', 'Bronte Rd', 'Dundas St E', 'Speers Rd'],
  milton: ['Main St E', 'Derry Rd W', 'Thompson Rd S', 'Bronte St S', 'Louis St. Laurent Ave', 'Ontario St S'],
  calgary: ['17 Ave SW', 'Kensington Rd NW', 'Crowchild Trail NW', 'Mahogany Blvd SE', 'Tuscany Blvd NW', '14 St SW'],
  vancouver: ['West 4th Ave', 'Robson St', 'Main St', 'Cambie St', 'Commercial Dr', 'West Broadway'],
  montreal: ['Rue Saint-Denis', 'Rue Sherbrooke O', 'Rue Notre-Dame O', 'Avenue du Mont-Royal E', 'Rue Peel', 'Boulevard Rosemont'],
  ottawa: ['Bank St', 'Richmond Rd', 'Terry Fox Dr', 'Strandherd Dr', 'St-Joseph Blvd', 'Wellington St W'],
  halifax: ['Spring Garden Rd', 'Bedford Hwy', 'Portland St', 'Barrington St', 'Quinpool Rd', 'Robie St'],
  default: ['Main St', 'Maple Ave', 'King St W', 'Parkview Dr', 'Oakridge Blvd', 'Cedar Lane'],
};

function buildSampleAddress(city, resolved, item, idx) {
  const streets = CITY_STREETS[city.id] || CITY_STREETS.default;
  const street = streets[idx % streets.length];
  const baseNum = 104 + ((city.id.charCodeAt(0) * 17 + idx * 43) % 780);
  const prov = city.provinceCode && city.provinceCode !== 'CA' ? `, ${city.provinceCode}` : '';
  const unitPrefix = item.type === 'condo' ? `Unit ${(idx + 4) * 100 + 12} - ` : '';
  const areaPart = resolved.isNeighbourhood
    ? `${resolved.shortLocationLabel}, ${city.shortName}${prov}`
    : city.id === 'canada'
    ? 'Sample Canadian Neighbourhood'
    : `${city.shortName}${prov}`;
  return `${unitPrefix}${baseNum} ${street}, ${areaPart}`;
}

/**
 * Generates realistic, clearly labeled "Typical Example Listings" showing what different
 * budgets actually buy in the selected city / neighbourhood & home type, with local photos & sample street addresses.
 */
export function buildTypicalSampleListings(city, resolved, propertyTypeId, fixedRate) {
  const base = resolved.averagePrice;
  const place = resolved.shortLocationLabel;
  const cityLabel = resolved.isNeighbourhood ? `${place}, ${city.shortName}` : city.name;
  const areaNames = Object.values(city.neighbourhoods || {}).map((a) => a.name);
  const pickSpot = (idx) => {
    if (resolved.isNeighbourhood) return `${place}, ${city.shortName}`;
    if (areaNames.length > 0) return `${areaNames[idx % areaNames.length]}, ${city.shortName}`;
    return cityLabel;
  };

  const templates = {
    all: [
      {
        id: 'starter-condo',
        title: 'Bright 1-Bed + Den Condo',
        type: 'condo',
        typeLabel: 'Condo',
        photo: '/images/listings/condo-interior.jpg',
        mult: 0.64,
        beds: 1,
        baths: 1,
        sqft: 660,
        domDelta: 8,
        summary: 'Lowest monthly payment option here — great for a first-time solo buyer or couple who want transit nearby.',
      },
      {
        id: 'family-condo',
        title: 'Spacious 2-Bed Corner Condo',
        type: 'condo',
        typeLabel: 'Condo',
        photo: '/images/listings/condo-tower.jpg',
        mult: 0.78,
        beds: 2,
        baths: 2,
        sqft: 920,
        domDelta: 5,
        summary: 'Two full bathrooms and a balcony without worrying about shovelling snow or lawn care.',
      },
      {
        id: 'starter-town',
        title: '3-Bed Family Townhouse',
        type: 'townhouse',
        typeLabel: 'Townhouse',
        photo: '/images/listings/townhouse-modern.jpg',
        mult: 0.91,
        beds: 3,
        baths: 3,
        sqft: 1580,
        domDelta: -2,
        summary: 'The popular middle-ground family home with a garage, small backyard, and three bedrooms upstairs.',
      },
      {
        id: 'typical-semi',
        title: 'Move-In Ready 3-Bed Detached',
        type: 'detached',
        typeLabel: 'Detached House',
        photo: '/images/listings/detached-bungalow.jpg',
        mult: 1.0,
        beds: 3,
        baths: 3,
        sqft: 1850,
        domDelta: 0,
        summary: 'Right on the typical benchmark price for this area — finished basement and fenced yard.',
      },
      {
        id: 'family-detached',
        title: '4-Bed Double-Garage Family House',
        type: 'detached',
        typeLabel: 'Detached House',
        photo: '/images/listings/detached-family.jpg',
        mult: 1.18,
        beds: 4,
        baths: 4,
        sqft: 2450,
        domDelta: -3,
        summary: 'Extra bedroom and wider lot for growing families upgrading from a starter townhome.',
      },
      {
        id: 'executive-detached',
        title: 'Executive 4+1 Bed Upgraded Detached',
        type: 'detached',
        typeLabel: 'Detached House',
        photo: '/images/listings/detached-executive.jpg',
        mult: 1.38,
        beds: 5,
        baths: 4,
        sqft: 3150,
        domDelta: 6,
        summary: 'Top-end spacious home on a quiet street — sits a bit longer on the market because fewer buyers stretch this high.',
      },
    ],
    detached: [
      { id: 'det-1', title: 'Cozy 2+1 Bed Starter Bungalow', type: 'detached', typeLabel: 'Detached House', photo: '/images/listings/detached-bungalow.jpg', mult: 0.82, beds: 3, baths: 2, sqft: 1280, domDelta: -2, summary: 'Older single-storey home with a full backyard — lowest entry point for a detached house here.' },
      { id: 'det-2', title: '3-Bed Classic Family Backsplit', type: 'detached', typeLabel: 'Detached House', photo: '/images/listings/detached-family.jpg', mult: 0.93, beds: 3, baths: 2, sqft: 1650, domDelta: -1, summary: 'Solid neighbourhood house with separate side entrance potential and mature trees.' },
      { id: 'det-3', title: '3-Bed Two-Storey Detached', type: 'detached', typeLabel: 'Detached House', photo: '/images/listings/detached-family.jpg', mult: 1.0, beds: 3, baths: 3, sqft: 1980, domDelta: 0, summary: 'Typical detached home right at the area average with modern kitchen and private yard.' },
      { id: 'det-4', title: '4-Bed Double-Garage Family Home', type: 'detached', typeLabel: 'Detached House', photo: '/images/listings/detached-executive.jpg', mult: 1.12, beds: 4, baths: 3, sqft: 2480, domDelta: 2, summary: 'Roomy layout with main-floor office and double garage close to schools.' },
      { id: 'det-5', title: '4-Bed Ravine / Corner-Lot House', type: 'detached', typeLabel: 'Detached House', photo: '/images/listings/detached-family.jpg', mult: 1.24, beds: 4, baths: 4, sqft: 2850, domDelta: 4, summary: 'Wider premium lot with finished basement and upgraded finishes throughout.' },
      { id: 'det-6', title: '5-Bed Custom Executive Residence', type: 'detached', typeLabel: 'Detached House', photo: '/images/listings/detached-executive.jpg', mult: 1.42, beds: 5, baths: 5, sqft: 3500, domDelta: 9, summary: 'Luxury family house at the top of the local market with room for multi-generational living.' },
    ],
    townhouse: [
      { id: 'twn-1', title: '2-Bed Stacked Townhouse', type: 'townhouse', typeLabel: 'Townhouse', photo: '/images/listings/townhouse-modern.jpg', mult: 0.80, beds: 2, baths: 2, sqft: 1050, domDelta: 4, summary: 'Most affordable townhome style with lower entry price and a small monthly condo fee.' },
      { id: 'twn-2', title: '3-Bed Condo Townhome w/ Patio', type: 'townhouse', typeLabel: 'Townhouse', photo: '/images/listings/condo-interior.jpg', mult: 0.91, beds: 3, baths: 2, sqft: 1380, domDelta: 1, summary: 'Budget-friendly 3-bedroom layout where exterior roof and snow clearing are handled for you.' },
      { id: 'twn-3', title: '3-Bed Freehold Middle-Unit Town', type: 'townhouse', typeLabel: 'Townhouse', photo: '/images/listings/townhouse-modern.jpg', mult: 1.0, beds: 3, baths: 3, sqft: 1620, domDelta: 0, summary: 'No monthly condo fees — right at the typical townhouse price for this area.' },
      { id: 'twn-4', title: '3-Bed Freehold End-Unit Townhouse', type: 'townhouse', typeLabel: 'Townhouse', photo: '/images/listings/townhouse-modern.jpg', mult: 1.09, beds: 3, baths: 3, sqft: 1840, domDelta: -3, summary: 'Extra side windows make it feel almost like a semi-detached house, so these sell fast.' },
      { id: 'twn-5', title: '4-Bed Executive Three-Storey Town', type: 'townhouse', typeLabel: 'Townhouse', photo: '/images/listings/detached-family.jpg', mult: 1.18, beds: 4, baths: 4, sqft: 2120, domDelta: 2, summary: 'Large modern townhome with double garage and ground-floor bedroom or home office.' },
      { id: 'twn-6', title: '4-Bed Upgraded Ravine End-Unit', type: 'townhouse', typeLabel: 'Townhouse', photo: '/images/listings/townhouse-modern.jpg', mult: 1.26, beds: 4, baths: 4, sqft: 2290, domDelta: 5, summary: 'Top-spec townhome backing onto green space with a walkout basement.' },
    ],
    condo: [
      { id: 'cnd-1', title: 'Smart Studio / Junior 1-Bed', type: 'condo', typeLabel: 'Condo', photo: '/images/listings/condo-interior.jpg', mult: 0.76, beds: 1, baths: 1, sqft: 480, domDelta: 7, summary: 'Cheapest way to own in this area — lots of competing listings give buyers strong leverage.' },
      { id: 'cnd-2', title: '1-Bed + Den Transit Condo', type: 'condo', typeLabel: 'Condo', photo: '/images/listings/condo-tower.jpg', mult: 0.90, beds: 1, baths: 1, sqft: 650, domDelta: 3, summary: 'Includes a work-from-home den and underground parking close to transit and groceries.' },
      { id: 'cnd-3', title: '2-Bed Split-Layout Condo', type: 'condo', typeLabel: 'Condo', photo: '/images/listings/condo-interior.jpg', mult: 1.0, beds: 2, baths: 2, sqft: 840, domDelta: 0, summary: 'Typical 2-bedroom unit right at the benchmark condo price with bedrooms on opposite sides.' },
      { id: 'cnd-4', title: '2-Bed + Den High-Floor Corner Suite', type: 'condo', typeLabel: 'Condo', photo: '/images/listings/condo-tower.jpg', mult: 1.14, beds: 2, baths: 2, sqft: 980, domDelta: 2, summary: 'Wrap-around windows, unobstructed views, and extra space for a nursery or office.' },
      { id: 'cnd-5', title: '3-Bed Family-Size Condo Suite', type: 'condo', typeLabel: 'Condo', photo: '/images/listings/condo-interior.jpg', mult: 1.28, beds: 3, baths: 2, sqft: 1210, domDelta: 5, summary: 'Rare larger apartment built for families or downsizers who want one-level living.' },
      { id: 'cnd-6', title: 'Penthouse / Terrace 3-Bed Suite', type: 'condo', typeLabel: 'Condo', photo: '/images/listings/condo-tower.jpg', mult: 1.46, beds: 3, baths: 3, sqft: 1480, domDelta: 10, summary: 'Top-floor showcase condo with oversized outdoor terrace and two parking spots.' },
    ],
  };

  const list = templates[propertyTypeId] || templates.all;
  return list.map((item, idx) => {
    const price = Math.round((base * item.mult) / 500) * 500;
    const calc = calculateAffordability({
      homePrice: price,
      downPaymentPercent: 20,
      annualRatePercent: fixedRate,
    });
    const diffPct = Math.round(((price - base) / Math.max(1, base)) * 100);
    return {
      ...item,
      address: buildSampleAddress(city, resolved, item, idx),
      location: pickSpot(idx),
      price,
      monthlyMortgage: Math.round(calc.monthlyMortgage),
      estDaysOnMarket: Math.max(8, resolved.daysOnMarket + item.domDelta),
      diffPct,
    };
  });
}

const CITY_TAX_RATES = {
  toronto: 0.72,
  brampton: 1.05,
  mississauga: 0.91,
  caledon: 0.94,
  tottenham: 0.96,
  vaughan: 0.71,
  oakville: 0.75,
  milton: 0.73,
  markham: 0.67,
  'richmond-hill': 0.69,
  burlington: 0.85,
  ottawa: 1.19,
  hamilton: 1.29,
  'kitchener-waterloo': 1.16,
  london: 1.38,
  windsor: 1.78,
  barrie: 1.15,
  vancouver: 0.30,
  surrey: 0.42,
  burnaby: 0.34,
  victoria: 0.48,
  kelowna: 0.56,
  calgary: 0.66,
  edmonton: 0.99,
  montreal: 0.77,
  'quebec-city': 0.92,
  winnipeg: 1.28,
  saskatoon: 0.98,
  regina: 1.12,
  halifax: 1.15,
  moncton: 1.48,
  'st-johns': 0.89,
  charlottetown: 1.35,
};

const PROVINCE_TAX_FALLBACK = {
  ON: 1.05,
  BC: 0.48,
  AB: 0.78,
  QC: 0.88,
  MB: 1.25,
  SK: 1.02,
  NS: 1.18,
  NB: 1.42,
  NL: 0.92,
  PE: 1.30,
  YT: 1.15,
  NT: 1.10,
  NU: 1.10,
  CA: 0.95,
};

export function getMunicipalPropertyTaxRate(city) {
  if (!city) return 0.95;
  return CITY_TAX_RATES[city.id] ?? PROVINCE_TAX_FALLBACK[city.provinceCode] ?? 0.95;
}

/**
 * Full monthly ownership cost ("The Hidden Bills"):
 * Mortgage + Local Property Tax + Condo/Maintenance Fee + Home Insurance + Utilities & Upkeep.
 */
export function calculateTrueMonthlyCost({
  homePrice,
  monthlyMortgage,
  city,
  propertyTypeId = 'all',
}) {
  const taxRatePct = getMunicipalPropertyTaxRate(city);
  const monthlyPropertyTax = (homePrice * (taxRatePct / 100)) / 12;
  const monthlyCondoFee =
    propertyTypeId === 'condo'
      ? 580
      : propertyTypeId === 'townhouse'
      ? 210
      : propertyTypeId === 'all'
      ? 140
      : 0;
  const monthlyInsurance = propertyTypeId === 'condo' ? 55 : 145;
  const monthlyUtilitiesAndUpkeep = propertyTypeId === 'condo' ? 140 : 310;
  const totalMonthlyCost =
    monthlyMortgage +
    monthlyPropertyTax +
    monthlyCondoFee +
    monthlyInsurance +
    monthlyUtilitiesAndUpkeep;

  return {
    taxRatePct,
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
 * home price passing Canadian GDS (39%), TDS (44%), stress-test, and minimum down payment rules.
 */
export function calculateMaxAffordableHomePrice({
  annualIncome,
  downPaymentCash,
  monthlyDebts = 0,
  annualRatePercent = 4.66,
  amortizationYears = 25,
}) {
  const grossMonthly = Math.max(0, annualIncome) / 12;
  const cash = Math.max(0, downPaymentCash);
  const debts = Math.max(0, monthlyDebts);
  if (grossMonthly <= 0 || cash < 5000) {
    return {
      maxHomePrice: 0,
      estMonthlyMortgage: 0,
      limitingFactor: 'downPayment',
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
    return { maxHomePrice: 0, estMonthlyMortgage: 0, limitingFactor: 'downPayment', stressTestRate };
  }

  const passesIncome = (price) => {
    const downPct = Math.min(100, (cash / price) * 100);
    const baseLoan = Math.max(0, price - cash);
    const cmhc = baseLoan * getCmhcRate(downPct, price);
    const stressedPmt = calculateCanadianMonthlyPayment(baseLoan + cmhc, stressTestRate, amortizationYears);
    const estTax = (price * 0.0085) / 12;
    const estHeat = 150;
    return stressedPmt + estTax + estHeat <= maxAllowedHousing;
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
  const cmhc = baseLoan * getCmhcRate(downPct, maxHomePrice);
  const estMonthlyMortgage = calculateCanadianMonthlyPayment(baseLoan + cmhc, annualRatePercent, amortizationYears);
  const limitingFactor = cashMaxPrice - maxHomePrice < 5000 ? 'downPayment' : 'income';

  return {
    maxHomePrice,
    estMonthlyMortgage,
    limitingFactor,
    stressTestRate,
  };
}

/**
 * FHSA + RRSP Down Payment Savings Timeline simulator.
 */
export function calculateSavingsTimeline({
  targetCash,
  currentSavings = 25000,
  monthlySavings = 1500,
  useFhsa = true,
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
    const monthlyGrowth = 0.04 / 12; // modest 4% savings / GIC yield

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
      // Annual tax refund reinvested every 12 months (~30% marginal rate)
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
  annualRatePercent = 4.66,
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
  });
  const afford = calculateAffordability({
    homePrice,
    downPaymentPercent,
    annualRatePercent,
    amortizationYears,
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
  currentRate = 4.66,
  amortizationYears = 25,
  city,
  propertyTypeId = 'all',
  priceMovePct = 0, // -10 to +10 (%)
  rateMovePct = -0.25, // -1.00 to +1.00 (%)
  isFirstTimeBuyer = true,
}) {
  const nowAfford = calculateAffordability({
    homePrice,
    downPaymentPercent,
    annualRatePercent: currentRate,
    amortizationYears,
  });
  const nowClosing = calculateClosingCosts({
    homePrice,
    downPaymentPercent,
    city,
    isFirstTimeBuyer,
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
  });

  const rentPaidWhileWaiting = Math.round(city.rent * 12);
  const cashInterestEarnedWaiting = Math.round(nowClosing.totalCashNeeded * 0.04); // 4% safe GIC / savings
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
  annualRatePercent = 4.66,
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
  annualRatePercent = 4.66,
  amortizationYears = 25,
  monthlyRent = 2500,
  city,
  propertyTypeId = 'all',
  vacancyAndRepairsPct = 8, // % of gross rent set aside for vacancies & maintenance
}) {
  const safeDownPct = Math.max(20, downPaymentPercent); // Investment properties in Canada require >=20% down
  const afford = calculateAffordability({
    homePrice,
    downPaymentPercent: safeDownPct,
    annualRatePercent,
    amortizationYears,
  });
  const closing = calculateClosingCosts({
    homePrice,
    downPaymentPercent: safeDownPct,
    city,
    isFirstTimeBuyer: false,
  });
  const taxRatePct = getMunicipalPropertyTaxRate(city);
  const monthlyPropertyTax = (homePrice * (taxRatePct / 100)) / 12;
  const monthlyCondoFee =
    propertyTypeId === 'condo'
      ? 580
      : propertyTypeId === 'townhouse'
      ? 210
      : propertyTypeId === 'all'
      ? 140
      : 0;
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

  // Total Year 1 Return (Cash Flow + Principal Paydown + modest 3% appreciation)
  const estAnnualAppreciation = homePrice * 0.03;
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
 * PRO FEATURE 5: Neighbourhood & City Lifestyle Scorecard (1–10 ELI5 ratings).
 */
export function getLifestyleScores(city, resolved) {
  const id = city?.id || 'canada';
  const areaName = (resolved?.shortLocationLabel || '').toLowerCase();
  const price = resolved?.averagePrice || 680_000;

  const majorTransitHubs = new Set(['toronto', 'montreal', 'vancouver', 'ottawa', 'calgary', 'edmonton', 'mississauga', 'brampton', 'vaughan', 'markham', 'richmond-hill', 'burnaby', 'surrey', 'laval', 'halifax', 'winnipeg', 'hamilton', 'kitchener', 'waterloo']);
  const downtownKeywords = ['downtown', 'bay', 'king', 'queen', 'city centre', 'square one', 'beltline', 'yaletown', 'plateau', 'ville-marie', 'byward', 'corridor'];
  const isDowntownArea = downtownKeywords.some((k) => areaName.includes(k));
  const isMajorHub = majorTransitHubs.has(id);

  const transitScore = isDowntownArea ? 9.4 : isMajorHub ? 7.8 : 5.6;
  const walkScore = isDowntownArea ? 9.2 : id === 'toronto' || id === 'montreal' || id === 'vancouver' ? 8.4 : isMajorHub ? 7.1 : 6.2;
  const familyScore = isDowntownArea ? 6.8 : price > 950_000 ? 8.8 : 8.5;
  const spaceScore = isDowntownArea ? 5.2 : !isMajorHub ? 9.1 : 7.6;
  const valueScore = Math.max(4.0, Math.min(9.6, Number((10.5 - price / 230_000).toFixed(1))));

  return [
    {
      key: 'value',
      label: 'Value for Money',
      score: valueScore,
      note:
        valueScore >= 7.5
          ? 'Your dollar stretches much further here than in big-city cores.'
          : valueScore >= 6.0
          ? 'Middle-of-the-road Canadian pricing for the jobs and shops nearby.'
          : 'Pricier area — you pay extra for top location and high demand.',
    },
    {
      key: 'family',
      label: 'Family & Schools',
      score: familyScore,
      note: isDowntownArea
        ? 'Great parks and culture, though most homes are smaller condos.'
        : 'Quiet streets, parks, and family-sized layouts make it popular with parents.',
    },
    {
      key: 'transit',
      label: 'Commute & Transit',
      score: transitScore,
      note:
        transitScore >= 8.5
          ? 'Easy buses, trains, or subway right outside your door.'
          : transitScore >= 7.0
          ? 'Good highways and commuter rail/bus links into major job centres.'
          : 'Mostly a driving town — plan on owning a car for daily errands.',
    },
    {
      key: 'space',
      label: 'Space & Yards',
      score: spaceScore,
      note:
        spaceScore >= 8.5
          ? 'Bigger driveways, backyards, and breathing room compared to downtown.'
          : spaceScore >= 7.0
          ? 'Healthy mix of family backyards, townhomes, and newer condos.'
          : 'High-rise living — trade a backyard for short walks to restaurants.',
    },
    {
      key: 'walk',
      label: 'Walkability & Shops',
      score: walkScore,
      note:
        walkScore >= 8.0
          ? 'Coffee, groceries, and dining are an easy stroll away.'
          : 'Main plazas and parks are a short drive or quick bike ride away.',
    },
  ];
}

/**
 * PRO FEATURE 6: "House A vs. House B" Tour Compare (Freehold vs. Condo Fee Trap).
 */
export function compareTwoHomes({
  homeA,
  homeB,
  annualRatePercent = 4.66,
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
 * Provincial sales tax applied to real estate commissions in Canada.
 */
const COMMISSION_TAX_BY_PROVINCE = {
  ON: 0.13,
  NS: 0.15,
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
  newRate = 4.66,
  monthsRemaining = 24,
  mortgageType = 'fixed', // 'fixed' | 'variable'
}) {
  const bal = Math.max(10_000, Number(remainingBalance) || 0);
  const oldR = Math.max(0.5, Number(currentRate) || 0);
  const newR = Math.max(0.5, Number(newRate) || 0);
  const months = Math.max(1, Math.min(60, Number(monthsRemaining) || 12));

  // Standard 3-month interest penalty
  const threeMonthPenalty = bal * (oldR / 100) * (3 / 12);

  // Estimated Fixed IRD penalty (Interest Rate Differential)
  // Note: Big 6 banks often widen spread using posted rates (~0.25% extra cushion modeled conservatively)
  const rateDrop = Math.max(0, oldR - newR);
  const irdEstimate =
    mortgageType === 'fixed'
      ? bal * ((rateDrop + (rateDrop > 0 ? 0.25 : 0)) / 100) * (months / 12)
      : 0;

  const estimatedPenalty = Math.round(
    mortgageType === 'fixed' ? Math.max(threeMonthPenalty, irdEstimate) : threeMonthPenalty
  );
  const dischargeAndSwitchFees = 1000;
  const totalCostToSwitch = estimatedPenalty + dischargeAndSwitchFees;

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
        ? 'Estimated IRD (Fixed)'
        : '3-Month Interest',
    dischargeAndSwitchFees,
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
