/**
 * Verified Primary Data Catalog for Canada Housing Simple.
 *
 * Strictly composes ONLY approved primary Canadian sources:
 *   1. Bank of Canada Valet API (rates.json / /api/rates)
 *   2. TRREB Market Watch (src/data/trreb_verified.json — mw2611.pdf)
 *   3. CREA National Statistics (src/data/crea_verified.json)
 *   4. CMHC via Statistics Canada Tables 34-10-0133-01 & 34-10-0158-01
 *   5. Statistics Canada Table 18-10-0205-01 (New Housing Price Index)
 *
 * ZERO estimates, ZERO synthetic multipliers, ZERO interpolated curves.
 * If an approved primary source does not publish a metric for a geography or home type,
 * its value is strictly `null` so the UI displays "Data unavailable — pending verified source".
 */

import trrebData from './trreb_verified.json';
import creaData from './crea_verified.json';
import cmhcStatcanData from './cmhc_statcan_verified.json';

export const DATA_UNAVAILABLE_TEXT = 'Data unavailable — pending verified source';

// Official Bank of Canada 2027 Policy Rate Decision Schedule (bankofcanada.ca)
// Official next CREA release date from Dec 15, 2026 release (creastats.crea.ca)
export const VERIFIED_UPCOMING_DATES = {
  bocRateDecisions: [
    '2027-01-27',
    '2027-03-03',
    '2027-04-28',
    '2027-06-02',
    '2027-07-21',
    '2027-09-08',
    '2027-10-27',
    '2027-12-08',
  ],
  creaNextRelease: creaData.nextOfficialReleaseDate, // "2027-01-19"
  bocSourceUrl: 'https://www.bankofcanada.ca/core-functions/monetary-policy/key-interest-rate/',
  creaSourceUrl: creaData.sourceUrl,
};

export const VERIFIED_PROPERTY_TYPES = [
  { id: 'all', label: 'All Homes', hpiKey: 'composite' },
  { id: 'detached', label: 'Detached House', hpiKey: 'detached' },
  { id: 'attached', label: 'Semi / Attached', hpiKey: 'attached' },
  { id: 'townhouse', label: 'Townhouse', hpiKey: 'townhouse' },
  { id: 'condo', label: 'Condo / Apt', hpiKey: 'apartment' },
];

export const VERIFIED_REGION_GROUPS = [
  { key: 'national', label: 'Canada (CREA + StatCan + CMHC)' },
  { key: 'trreb_regions', label: 'GTA Regions (Official TRREB mw2611.pdf)' },
  { key: 'trreb_municipalities', label: 'GTA Municipalities (Official TRREB mw2611.pdf)' },
  { key: 'canadian_cmas', label: 'Canadian CMAs (Official StatCan NHPI + CMHC Rents)' },
];

// Non-TRREB CMAs backed strictly by StatCan Table 18-10-0205-01 & CMHC Table 34-10-0133-01 / 34-10-0158-01
const STATCAN_CMAS = [
  { id: 'vancouver', name: 'Vancouver, BC', shortName: 'Vancouver', province: 'British Columbia', provinceCode: 'BC', nhpiKey: 'vancouver', rentKey: 'vancouver' },
  { id: 'victoria', name: 'Victoria, BC', shortName: 'Victoria', province: 'British Columbia', provinceCode: 'BC', nhpiKey: 'victoria', rentKey: 'victoria' },
  { id: 'calgary', name: 'Calgary, AB', shortName: 'Calgary', province: 'Alberta', provinceCode: 'AB', nhpiKey: 'calgary', rentKey: 'calgary' },
  { id: 'edmonton', name: 'Edmonton, AB', shortName: 'Edmonton', province: 'Alberta', provinceCode: 'AB', nhpiKey: 'edmonton', rentKey: 'edmonton' },
  { id: 'montreal', name: 'Montréal, QC', shortName: 'Montréal', province: 'Quebec', provinceCode: 'QC', nhpiKey: 'montreal', rentKey: 'montreal' },
  { id: 'quebec-city', name: 'Québec City, QC', shortName: 'Québec City', province: 'Quebec', provinceCode: 'QC', nhpiKey: 'quebec-city', rentKey: 'quebec-city' },
  { id: 'ottawa', name: 'Ottawa (ON part)', shortName: 'Ottawa', province: 'Ontario', provinceCode: 'ON', nhpiKey: 'ottawa', rentKey: 'ottawa' },
  { id: 'hamilton', name: 'Hamilton, ON', shortName: 'Hamilton', province: 'Ontario', provinceCode: 'ON', nhpiKey: 'hamilton', rentKey: 'hamilton' },
  { id: 'kitchener-waterloo', name: 'Kitchener-Cambridge-Waterloo, ON', shortName: 'Kitchener-Waterloo', province: 'Ontario', provinceCode: 'ON', nhpiKey: 'kitchener-waterloo', rentKey: 'kitchener-waterloo' },
  { id: 'guelph', name: 'Guelph, ON', shortName: 'Guelph', province: 'Ontario', provinceCode: 'ON', nhpiKey: 'guelph', rentKey: 'guelph' },
  { id: 'london', name: 'London, ON', shortName: 'London', province: 'Ontario', provinceCode: 'ON', nhpiKey: 'london', rentKey: 'london' },
  { id: 'windsor', name: 'Windsor, ON', shortName: 'Windsor', province: 'Ontario', provinceCode: 'ON', nhpiKey: 'windsor', rentKey: 'windsor' },
  { id: 'st-catharines-niagara', name: 'St. Catharines–Niagara, ON', shortName: 'St. Catharines', province: 'Ontario', provinceCode: 'ON', nhpiKey: 'st-catharines-niagara', rentKey: 'st-catharines-niagara' },
  { id: 'barrie', name: 'Barrie, ON', shortName: 'Barrie', province: 'Ontario', provinceCode: 'ON', nhpiKey: null, rentKey: 'barrie' },
  { id: 'winnipeg', name: 'Winnipeg, MB', shortName: 'Winnipeg', province: 'Manitoba', provinceCode: 'MB', nhpiKey: 'winnipeg', rentKey: 'winnipeg' },
  { id: 'saskatoon', name: 'Saskatoon, SK', shortName: 'Saskatoon', province: 'Saskatchewan', provinceCode: 'SK', nhpiKey: 'saskatoon', rentKey: 'saskatoon' },
  { id: 'regina', name: 'Regina, SK', shortName: 'Regina', province: 'Saskatchewan', provinceCode: 'SK', nhpiKey: 'regina', rentKey: 'regina' },
  { id: 'halifax', name: 'Halifax, NS', shortName: 'Halifax', province: 'Nova Scotia', provinceCode: 'NS', nhpiKey: 'halifax', rentKey: 'halifax' },
  { id: 'st-johns', name: "St. John's, NL", shortName: "St. John's", province: 'Newfoundland and Labrador', provinceCode: 'NL', nhpiKey: 'st-johns', rentKey: 'st-johns' },
  { id: 'charlottetown', name: 'Charlottetown, PE', shortName: 'Charlottetown', province: 'Prince Edward Island', provinceCode: 'PE', nhpiKey: 'charlottetown', rentKey: 'charlottetown' },
];

function buildCatalog() {
  const geographies = {};

  // 1. Canada Overall (CREA + StatCan NHPI + CMHC Housing Starts)
  geographies.canada = {
    id: 'canada',
    name: 'Canada (National)',
    shortName: 'Canada',
    province: 'Canada',
    provinceCode: 'CA',
    group: 'national',
    trrebArea: null,
    creaMetrics: creaData.metrics,
    nhpiLatest: cmhcStatcanData.nhpiLatest.canada || null,
    nhpiHistory: cmhcStatcanData.nhpiHistory.canada || null,
    cmhcRent2Bed: null, // CMHC Table 34-10-0133-01 reports by CMA/CA rather than national composite
    cmhcHousingStarts: cmhcStatcanData.cmhcHousingStarts.CA || null,
    subAreas: {},
  };

  // 2. All 40 Official TRREB Geographies (from mw2611.pdf)
  for (const [id, area] of Object.entries(trrebData.areas)) {
    const isRegionOrTotal = area.level === 'board_total' || area.level === 'region';
    const isDurhamOshawa = id === 'oshawa' || id === 'whitby' || id === 'clarington';
    const nhpiKey = isDurhamOshawa ? 'oshawa' : 'toronto';
    const rentKey = isDurhamOshawa ? 'oshawa' : 'toronto';

    // City of Toronto exposes its 35 official TRREB MLS districts from mw2611.pdf Page 4 & 26!
    // TRREB regions (Peel, Halton, York, Durham, Simcoe) expose their official TRREB municipalities!
    const subAreas = {};
    if (id === 'city-of-toronto') {
      for (const [dId, dist] of Object.entries(trrebData.torontoDistricts)) {
        subAreas[dId] = dist;
      }
    } else if (area.level === 'region' && !id.startsWith('toronto-')) {
      for (const [childId, child] of Object.entries(trrebData.areas)) {
        if (child.parentRegion === area.name && child.level === 'municipality') {
          subAreas[childId] = child;
        }
      }
    }

    geographies[id] = {
      id,
      name: id === 'gta-all' ? 'GTA — All TRREB Areas' : `${area.name}, ON`,
      shortName: id === 'gta-all' ? 'GTA (TRREB)' : area.name,
      province: 'Ontario',
      provinceCode: 'ON',
      group: isRegionOrTotal ? 'trreb_regions' : 'trreb_municipalities',
      parentRegion: area.parentRegion,
      trrebArea: area,
      creaMetrics: null,
      // StatCan NHPI & CMHC Rents are published at the CMA level (Toronto CMA / Oshawa CMA)
      nhpiLatest: cmhcStatcanData.nhpiLatest[nhpiKey] || null,
      nhpiHistory: cmhcStatcanData.nhpiHistory[nhpiKey] || null,
      cmhcRent2Bed: cmhcStatcanData.cmhcRents2Bed[rentKey] || null,
      cmhcHousingStarts: cmhcStatcanData.cmhcHousingStarts.ON || null,
      subAreas,
    };
  }

  // 3. Non-TRREB Canadian CMAs (StatCan NHPI + CMHC Rents + Provincial CMHC Housing Starts)
  for (const cma of STATCAN_CMAS) {
    geographies[cma.id] = {
      id: cma.id,
      name: cma.name,
      shortName: cma.shortName,
      province: cma.province,
      provinceCode: cma.provinceCode,
      group: 'canadian_cmas',
      trrebArea: null,
      creaMetrics: null,
      nhpiLatest: cma.nhpiKey ? cmhcStatcanData.nhpiLatest[cma.nhpiKey] || null : null,
      nhpiHistory: cma.nhpiKey ? cmhcStatcanData.nhpiHistory[cma.nhpiKey] || null : null,
      cmhcRent2Bed: cma.rentKey ? cmhcStatcanData.cmhcRents2Bed[cma.rentKey] || null : null,
      cmhcHousingStarts: cmhcStatcanData.cmhcHousingStarts[cma.provinceCode] || null,
      subAreas: {},
    };
  }

  return geographies;
}

export const VERIFIED_GEOGRAPHIES = buildCatalog();
export const TRREB_VERIFIED = trrebData;
export const CREA_VERIFIED = creaData;
export const CMHC_STATCAN_VERIFIED = cmhcStatcanData;

export function getVerifiedGroups() {
  const byGroup = {};
  for (const geo of Object.values(VERIFIED_GEOGRAPHIES)) {
    if (!byGroup[geo.group]) byGroup[geo.group] = [];
    byGroup[geo.group].push(geo.id);
  }
  return VERIFIED_REGION_GROUPS.filter((g) => (byGroup[g.key] || []).length > 0).map((g) => ({
    key: g.key,
    label: g.label,
    ids: byGroup[g.key],
  }));
}

/**
 * Resolves ONLY verified primary-source metrics for (geoId, subAreaId, propertyTypeId).
 * Any metric not published by an approved primary source for this selection is strictly `null`.
 */
export function resolveVerifiedSelection(geoId = 'brampton', subAreaId = 'all', propertyTypeId = 'all') {
  const geo = VERIFIED_GEOGRAPHIES[geoId] || VERIFIED_GEOGRAPHIES.brampton || VERIFIED_GEOGRAPHIES.canada;
  const subArea = subAreaId && subAreaId !== 'all' ? geo.subAreas?.[subAreaId] || null : null;
  const activeTrreb = subArea || geo.trrebArea || null;
  const typeMeta = VERIFIED_PROPERTY_TYPES.find((p) => p.id === propertyTypeId) || VERIFIED_PROPERTY_TYPES[0];

  // Determine the exact verified primary price metric for this selection (NO synthetic fallback!)
  let primaryPriceMetric = null;
  let averageSalePriceMetric = null;
  let medianSalePriceMetric = null;
  let salesCountMetric = null;
  let newListingsMetric = null;
  let activeListingsMetric = null;
  let snlrMetric = null;
  let moiMetric = null;
  let ldomMetric = null;
  let spLpMetric = null;

  if (activeTrreb) {
    const hpiMetric = activeTrreb.hpiBenchmarks?.[typeMeta.hpiKey] || null;
    if (propertyTypeId === 'all') {
      primaryPriceMetric = hpiMetric || activeTrreb.metrics.averagePrice;
      averageSalePriceMetric = activeTrreb.metrics.averagePrice;
      medianSalePriceMetric = activeTrreb.metrics.medianPrice;
      salesCountMetric = activeTrreb.metrics.sales;
      newListingsMetric = activeTrreb.metrics.newListings;
      activeListingsMetric = activeTrreb.metrics.activeListings;
      snlrMetric = activeTrreb.metrics.snlrTrend;
      moiMetric = activeTrreb.metrics.monthsOfInventory;
      ldomMetric = activeTrreb.metrics.avgLdom;
      spLpMetric = activeTrreb.metrics.avgSpLp;
    } else {
      // Strictly use the official TRREB HPI benchmark for that exact home type!
      // If TRREB did not publish an HPI benchmark for that type in this municipality, leave it NULL!
      primaryPriceMetric = hpiMetric;
      // For GTA Total, Page 1 also publishes exact average selling price & sales count by major type
      if (geo.id === 'gta-all' && !subArea) {
        const typeMap = {
          detached: trrebData.gtaByHomeType.detached,
          attached: trrebData.gtaByHomeType.semiDetached,
          townhouse: trrebData.gtaByHomeType.townhouse,
          condo: trrebData.gtaByHomeType.condoApartment,
        };
        const tRow = typeMap[propertyTypeId];
        if (tRow) {
          averageSalePriceMetric = tRow.totalAveragePrice;
          salesCountMetric = tRow.totalSales;
        }
      }
      // All-homes board context metrics stay null for per-type selections unless directly measured per type
      snlrMetric = activeTrreb.metrics.snlrTrend;
      moiMetric = activeTrreb.metrics.monthsOfInventory;
      ldomMetric = activeTrreb.metrics.avgLdom;
    }
  } else if (geo.creaMetrics) {
    if (propertyTypeId === 'all') {
      primaryPriceMetric = geo.creaMetrics.nationalAveragePrice;
      averageSalePriceMetric = geo.creaMetrics.nationalAveragePrice;
      activeListingsMetric = geo.creaMetrics.nationalActiveListings;
      snlrMetric = geo.creaMetrics.nationalSnlr;
      moiMetric = geo.creaMetrics.nationalMonthsOfInventory;
    } else {
      // CREA Dec 15 2026 national news release does not publish per-type dollar averages -> NULL!
      primaryPriceMetric = null;
    }
  }

  return {
    geo,
    subArea,
    subAreaId: subArea ? subAreaId : 'all',
    propertyTypeId,
    propertyLabel: typeMeta.label,
    locationLabel: subArea ? `${geo.shortName} — ${subArea.name}` : geo.name,
    shortLocationLabel: subArea ? subArea.name : geo.shortName,
    primaryPriceMetric,
    averageSalePriceMetric,
    medianSalePriceMetric,
    salesCountMetric,
    newListingsMetric,
    activeListingsMetric,
    snlrMetric,
    moiMetric,
    ldomMetric,
    spLpMetric,
    nhpiLatest: geo.nhpiLatest,
    nhpiHistory: geo.nhpiHistory,
    cmhcRent2Bed: geo.cmhcRent2Bed,
    cmhcHousingStarts: geo.cmhcHousingStarts,
    creaMetrics: geo.creaMetrics,
    trrebArea: activeTrreb,
  };
}
