import { ExternalLink, ShieldCheck } from 'lucide-react';

/**
 * Displays mandatory source provenance for any VerifiedMetric or VerifiedTimeSeries.
 */
export default function ProvenanceBadge({ metric, compact = false }) {
  if (!metric) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[10px] font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
        Data unavailable — pending verified source
      </span>
    );
  }

  const methodLabel = metric.retrievalMethod === 'live_api' ? 'Live API' : 'Verified Import';

  return (
    <a
      href={metric.sourceUrl}
      target="_blank"
      rel="noopener noreferrer"
      title={`${metric.sourceName} • ${metric.seriesCodeOrTable || ''} • As of ${metric.asOfDate}`}
      className={`inline-flex max-w-full items-center gap-1 rounded-md border border-emerald-200/80 bg-emerald-50/60 px-2 py-0.5 text-[10px] font-semibold text-emerald-900 transition hover:border-emerald-400 hover:bg-emerald-100/70 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:border-emerald-700 ${
        compact ? 'truncate' : 'flex-wrap'
      }`}
    >
      <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
      <span className="truncate">
        {metric.sourceName}
        {metric.seriesCodeOrTable && !compact ? ` • ${metric.seriesCodeOrTable}` : ''}
      </span>
      <span className="opacity-60">•</span>
      <span className="shrink-0 tabular-nums">{metric.asOfDate}</span>
      {!compact ? (
        <>
          <span className="opacity-60">•</span>
          <span className="shrink-0">{methodLabel}</span>
        </>
      ) : null}
      <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-75" />
    </a>
  );
}
