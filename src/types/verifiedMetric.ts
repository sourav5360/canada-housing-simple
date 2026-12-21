/**
 * Mandatory Data Provenance Schema for Canada Housing Simple.
 * Every numeric statistic displayed in the UI MUST conform to VerifiedMetric.
 * The production build fails (scripts/validate-verified-data.mjs) if any required
 * field is missing, empty, non-finite, or points outside approved primary sources.
 */

export type VerifiedMetricUnit = 'CAD' | 'percent' | 'count' | 'months' | 'index';

export type VerifiedRetrievalMethod = 'live_api' | 'verified_manual_import';

export interface VerifiedMetric {
  id: string;
  label: string;
  value: number;
  unit: VerifiedMetricUnit;
  geography: string;          // e.g., "Canada", "GTA (TRREB)", "Toronto 416", "Peel Region"
  asOfDate: string;           // ISO format YYYY-MM or YYYY-MM-DD
  sourceName: string;         // e.g., "Bank of Canada Valet API", "TRREB Market Watch"
  sourceUrl: string;          // Direct URL to the exact dataset, API endpoint, or PDF
  seriesCodeOrTable?: string; // e.g., "V39079" or "Table 18-10-0205-01"
  retrievalMethod: VerifiedRetrievalMethod;
}

export interface VerifiedSeriesPoint {
  date: string; // ISO YYYY-MM or YYYY-MM-DD
  value: number;
}

export interface VerifiedTimeSeries {
  id: string;
  label: string;
  unit: VerifiedMetricUnit;
  geography: string;
  asOfDate: string;
  sourceName: string;
  sourceUrl: string;
  seriesCodeOrTable: string;
  retrievalMethod: VerifiedRetrievalMethod;
  points: VerifiedSeriesPoint[];
}
