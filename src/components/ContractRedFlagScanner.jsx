import { useMemo, useRef, useState } from 'react';
import {
  FileSearch,
  Upload,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Copy,
  Check,
  Sparkles,
  FileText,
  Trash2,
  Scale,
} from 'lucide-react';
import {
  CONTRACT_TYPE_LABELS,
  SAMPLE_CONTRACTS,
  analyzeRealEstateContract,
  extractContractText,
} from '../utils/contractScanner';
import { t } from '../utils/i18n';

const FILTER_OPTIONS = [
  { id: 'all', label: 'All Findings' },
  { id: 'red', label: 'Red Flags' },
  { id: 'amber', label: 'Watch-Outs' },
  { id: 'missing', label: 'Missing Protections' },
  { id: 'good', label: 'Good Clauses' },
];

export default function ContractRedFlagScanner({ lang = 'en' }) {
  const fileInputRef = useRef(null);
  const [contractText, setContractText] = useState('');
  const [fileMeta, setFileMeta] = useState(null); // { name, pages }
  const [contractTypeOverride, setContractTypeOverride] = useState('auto');
  const [filter, setFilter] = useState('all');
  const [isReading, setIsReading] = useState(false);
  const [parseWarning, setParseWarning] = useState(null);
  const [parseError, setParseError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedQuestions, setCopiedQuestions] = useState(false);

  const report = useMemo(() => {
    if (contractText.trim().length < 25) return null;
    return analyzeRealEstateContract(contractText, contractTypeOverride);
  }, [contractText, contractTypeOverride]);

  const handleFile = async (file) => {
    if (!file) return;
    setIsReading(true);
    setParseError(null);
    setParseWarning(null);
    setFilter('all');

    try {
      const extracted = await extractContractText(file);
      setContractText(extracted.text);
      setFileMeta({ name: file.name, pages: extracted.pages });
      setContractTypeOverride('auto');
      if (extracted.warning) {
        setParseWarning(extracted.warning);
      }
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : 'Could not read this file. Try uploading a PDF, DOCX, or TXT file, or paste the clauses below.'
      );
    } finally {
      setIsReading(false);
    }
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  };

  const handleLoadSample = (sample) => {
    setParseError(null);
    setParseWarning(null);
    setFileMeta({ name: `${sample.label} (Demo)`, pages: 1 });
    setContractTypeOverride(sample.type);
    setContractText(sample.text);
    setFilter('all');
  };

  const handleClear = () => {
    setContractText('');
    setFileMeta(null);
    setParseError(null);
    setParseWarning(null);
    setContractTypeOverride('auto');
    setFilter('all');
  };

  const handleCopyQuestions = async () => {
    if (!report || report.lawyerQuestions.length === 0) return;
    const message = [
      'Hi — before signing, could we please review and clarify these items in the contract?',
      '',
      ...report.lawyerQuestions.map((q, i) => `${i + 1}. ${q}`),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(message);
      setCopiedQuestions(true);
      setTimeout(() => setCopiedQuestions(false), 2200);
    } catch {
      // ignore clipboard fallback
    }
  };

  const visibleFindings = useMemo(() => {
    if (!report) return [];
    if (filter === 'all') return report.findings;
    if (filter === 'red') {
      return report.findings.filter(
        (f) => f.category === 'red_flag' || (f.category === 'missing' && f.severity === 'red_flag')
      );
    }
    if (filter === 'amber') {
      return report.findings.filter(
        (f) => f.category === 'loophole' || (f.category === 'missing' && f.severity !== 'red_flag')
      );
    }
    if (filter === 'missing') {
      return report.findings.filter((f) => f.category === 'missing');
    }
    if (filter === 'good') {
      return report.findings.filter((f) => f.category === 'good');
    }
    return report.findings;
  }, [report, filter]);

  const verdictTheme = report
    ? {
        emerald: {
          panel: 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30',
          badge: 'bg-emerald-600 text-white',
          score: 'text-emerald-700 dark:text-emerald-400',
        },
        amber: {
          panel: 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30',
          badge: 'bg-amber-500 text-zinc-950',
          score: 'text-amber-700 dark:text-amber-400',
        },
        rose: {
          panel: 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/30',
          badge: 'bg-rose-600 text-white',
          score: 'text-rose-700 dark:text-rose-400',
        },
      }[report.tone]
    : null;

  return (
    <section
      id="contract-scanner-section"
      aria-labelledby="contract-scanner-heading"
      className="scroll-mt-24 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400">
            <FileSearch className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="contract-scanner-heading"
                className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
              >
                {t(lang, 'contractTitle')}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white dark:bg-emerald-500 dark:text-zinc-950">
                <Sparkles className="h-3 w-3" />
                Pro Tool
              </span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {t(lang, 'contractSub')}
            </p>
          </div>
        </div>

        {/* 100% Privacy Badge */}
        <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/50 dark:text-emerald-300">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          {t(lang, 'contractPrivacyBadge')}
        </span>
      </div>

      {/* Upload Dropzone + 1-Click Sample Buttons */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            aria-label="Upload a real estate contract file (PDF, DOCX, or TXT)"
            className={`flex min-h-[190px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
              isDragging
                ? 'border-emerald-500 bg-emerald-50/70 dark:border-emerald-400 dark:bg-emerald-950/30'
                : 'border-zinc-300 bg-zinc-50/70 hover:border-emerald-500 hover:bg-emerald-50/30 dark:border-zinc-700 dark:bg-zinc-950/60 dark:hover:border-emerald-500'
            }`}
          >
            <input
              ref={fileInputRef}
              id="contract-file-input"
              type="file"
              accept=".pdf,.docx,.txt,.md,.rtf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              onChange={handleInputChange}
              className="hidden"
            />
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-emerald-700 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-emerald-400 dark:ring-zinc-700">
              <Upload className="h-6 w-6" />
            </div>
            <p className="mt-3 font-display text-sm font-bold text-zinc-950 dark:text-white">
              {isReading ? 'Reading your contract...' : t(lang, 'contractUploadCta')}
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Supports <strong>PDF</strong>, <strong>Word (.docx)</strong>, and <strong>Text (.txt)</strong> files — scanned right on your device.
            </p>

            {fileMeta ? (
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                <FileText className="h-3.5 w-3.5" />
                {fileMeta.name}
                {fileMeta.pages ? ` (${fileMeta.pages} pg)` : ''}
              </span>
            ) : null}
          </div>

          {/* 1-Click Sample Contracts */}
          <div className="mt-3.5">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {t(lang, 'contractTrySample')}
            </span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SAMPLE_CONTRACTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleLoadSample(sample)}
                  className="min-h-[36px] rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-left text-xs font-semibold text-zinc-700 transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
                >
                  {sample.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              Don&apos;t have a contract handy? Tap a sample above to see how red flags and loopholes get caught.
            </p>
          </div>
        </div>

        {/* Right: Paste Box + Contract Type Picker */}
        <div className="flex flex-col lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="contract-paste-box"
              className="text-xs font-semibold text-zinc-800 dark:text-zinc-200"
            >
              {t(lang, 'contractPasteLabel')}
            </label>
            <div className="flex items-center gap-2">
              <select
                id="contract-type-select"
                aria-label="Contract type"
                value={contractTypeOverride}
                onChange={(e) => setContractTypeOverride(e.target.value)}
                className="min-h-[36px] rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-semibold text-zinc-700 focus:border-emerald-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
              >
                <option value="auto">Auto-Detect Contract Type</option>
                <option value="purchase">Home Purchase Offer (Resale)</option>
                <option value="precon">Pre-Construction Condo / Builder</option>
                <option value="lease">Residential Rental Lease</option>
                <option value="bra">Realtor / Brokerage Agreement</option>
              </select>

              {contractText ? (
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-600 transition hover:border-rose-300 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              ) : null}
            </div>
          </div>

          <textarea
            id="contract-paste-box"
            rows={8}
            value={contractText}
            onChange={(e) => {
              setContractText(e.target.value);
              if (!e.target.value) setFileMeta(null);
            }}
            placeholder="Paste Schedule A, a purchase offer, pre-construction addendum, or rental lease text here — we highlight every red flag, loophole, and missing safety clause in plain English..."
            className="mt-2 w-full flex-1 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-3.5 font-mono text-xs leading-relaxed text-zinc-900 placeholder:font-sans placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />

          <p className="mt-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            Nothing is uploaded to any server or saved online — closing this tab wipes your contract text instantly.
          </p>
        </div>
      </div>

      {/* Parse Warning / Error Messages */}
      {parseError ? (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          {parseError}
        </div>
      ) : null}
      {parseWarning ? (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          {parseWarning}
        </div>
      ) : null}

      {/* LIVE SCAN RESULTS */}
      {report && verdictTheme ? (
        <div className="mt-6 space-y-5 border-t border-zinc-200/80 pt-6 dark:border-zinc-800">
          {/* Counts-Based Verdict & Summary Banner (no numeric score) */}
          <div className={`rounded-2xl border p-5 ${verdictTheme.panel}`}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${verdictTheme.badge}`}>
                    <ShieldAlert className="h-3.5 w-3.5" />
                    {report.verdict}
                  </span>
                  <span className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 dark:bg-zinc-900/80 dark:text-zinc-300">
                    {CONTRACT_TYPE_LABELS[report.detectedType]?.[lang] ||
                      CONTRACT_TYPE_LABELS[report.detectedType]?.en}
                  </span>
                </div>
                <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  {report.summary}
                </p>
              </div>

              {/* Keyword Checks Run (coverage, not a score) */}
              <div className="flex shrink-0 items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-2xs dark:bg-zinc-900/90">
                <div className="text-right">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Keyword Checks Run
                  </span>
                  <span className={`font-display text-3xl font-extrabold tabular-nums ${verdictTheme.score}`}>
                    {report.coverage.checksRun}
                  </span>
                  <span className="block text-[10px] font-semibold text-zinc-500 tabular-nums dark:text-zinc-400">
                    {report.coverage.clauseRulesChecked} clause patterns +{' '}
                    {report.coverage.protectionChecksChecked} protection checks
                  </span>
                </div>
              </div>
            </div>

            {/* Count Pills + Key Extracted Numbers */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-rose-100 px-3 py-1 font-bold text-rose-800 tabular-nums dark:bg-rose-950/70 dark:text-rose-300">
                {report.redCount} Red Flag{report.redCount === 1 ? '' : 's'}
              </span>
              <span className="rounded-full bg-amber-100 px-3 py-1 font-bold text-amber-800 tabular-nums dark:bg-amber-950/70 dark:text-amber-300">
                {report.amberCount} Watch-Out{report.amberCount === 1 ? '' : 's'}
              </span>
              <span className="rounded-full bg-emerald-100 px-3 py-1 font-bold text-emerald-800 tabular-nums dark:bg-emerald-950/70 dark:text-emerald-300">
                {report.goodCount} Good Protection{report.goodCount === 1 ? '' : 's'}
              </span>
              <span className="text-zinc-500 tabular-nums dark:text-zinc-400">
                • {report.facts.wordCount.toLocaleString()} words scanned
              </span>
            </div>

            <p className="mt-3 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              <strong>How this verdict is made:</strong> counts only — 2+ red flags = high risk,
              1 red flag or 2+ watch-outs = caution, and a no-flags verdict needs at least{' '}
              {report.coverage.minWordsForNoFlagVerdict} words of text. There is no numeric safety
              score, because this is a keyword heuristic: it matches exact phrases from a fixed
              checklist against the text you provided, so it can miss reworded clauses, misread
              negations (e.g. a condition being waived), and cannot see pages or schedules you
              didn&apos;t include. Some explanations use Ontario examples — rules vary by province.
              This is not legal advice.
            </p>

            {/* Key Numbers & Dates Spotted */}
            {report.facts.uniqueDollars.length > 0 || report.facts.uniqueDates.length > 0 ? (
              <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-zinc-900/10 pt-3 text-[11px] text-zinc-700 dark:border-white/10 dark:text-zinc-300">
                {report.facts.uniqueDollars.length > 0 ? (
                  <span>
                    <strong>Amounts spotted:</strong> {report.facts.uniqueDollars.join(' • ')}
                  </span>
                ) : null}
                {report.facts.uniqueDates.length > 0 ? (
                  <span>
                    <strong>Dates spotted:</strong> {report.facts.uniqueDates.join(' • ')}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-zinc-900 text-white dark:bg-emerald-500 dark:text-zinc-950'
                      : 'border border-zinc-200 bg-zinc-50 text-zinc-600 hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Findings List */}
          {visibleFindings.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
              No items in this filter category for this document.
            </div>
          ) : (
            <div className="space-y-3.5">
              {visibleFindings.map((item) => {
                const isRed =
                  item.category === 'red_flag' ||
                  (item.category === 'missing' && item.severity === 'red_flag');
                const isGood = item.category === 'good';

                const cardStyle = isRed
                  ? 'border-rose-200/90 bg-rose-50/35 dark:border-rose-900/60 dark:bg-rose-950/20'
                  : isGood
                  ? 'border-emerald-200/90 bg-emerald-50/35 dark:border-emerald-900/60 dark:bg-emerald-950/20'
                  : 'border-amber-200/90 bg-amber-50/35 dark:border-amber-900/60 dark:bg-amber-950/20';

                const pillStyle = isRed
                  ? 'bg-rose-600 text-white'
                  : isGood
                  ? 'bg-emerald-600 text-white'
                  : 'bg-amber-500 text-zinc-950';

                const pillText =
                  item.category === 'red_flag'
                    ? 'Red Flag'
                    : item.category === 'missing'
                    ? 'Missing Protection'
                    : item.category === 'good'
                    ? 'Good Protection'
                    : 'Loophole / Watch-Out';

                const Icon = isRed ? ShieldAlert : isGood ? CheckCircle2 : AlertTriangle;

                return (
                  <article key={item.id} className={`rounded-2xl border p-4 sm:p-5 ${cardStyle}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${pillStyle}`}>
                        <Icon className="h-3 w-3" />
                        {pillText}
                      </span>
                      <h3 className="font-display text-sm font-bold text-zinc-950 sm:text-base dark:text-white">
                        {item.title}
                      </h3>
                    </div>

                    {item.snippet ? (
                      <blockquote className="mt-2.5 rounded-xl border border-zinc-200/80 bg-white/90 px-3 py-2 font-mono text-[11px] leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-300">
                        &ldquo;{item.snippet}&rdquo;
                      </blockquote>
                    ) : null}

                    <p className="mt-2.5 text-xs leading-relaxed text-zinc-800 sm:text-sm dark:text-zinc-200">
                      <strong className="font-semibold">In simple words:</strong> {item.eli5}
                    </p>

                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                      <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                        What to do before signing:
                      </strong>{' '}
                      {item.action}
                    </p>
                  </article>
                );
              })}
            </div>
          )}

          {/* 1-Click Copyable "Questions for Your Lawyer / Realtor" */}
          {report.lawyerQuestions.length > 0 ? (
            <div className="rounded-2xl border border-zinc-900 bg-zinc-900 p-5 text-white dark:border-emerald-500/40 dark:bg-zinc-950">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-bold sm:text-base">
                    Ready-to-Send Questions for Your Lawyer or Realtor ({report.lawyerQuestions.length})
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-300">
                    Copy this list in 1 tap and email or text it before you sign a single line.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyQuestions}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-emerald-400"
                >
                  {copiedQuestions ? (
                    <>
                      <Check className="h-4 w-4" />
                      Copied Questions!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy Questions
                    </>
                  )}
                </button>
              </div>
              <ol className="mt-3.5 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-zinc-200">
                {report.lawyerQuestions.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ol>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Clear Legal Educational Disclaimer */}
      <div className="mt-5 flex items-start gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/70 dark:text-zinc-400">
        <Scale className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
        <span>
          <strong>Not legal advice:</strong> This keyword-based helper spots common Canadian real estate red-flag phrases and missing clauses for educational review — it does not read or interpret your contract the way a lawyer would, and finding no flags does not mean a contract is safe. Always have a licensed Canadian real estate lawyer review any binding contract before signing.
        </span>
      </div>
    </section>
  );
}
