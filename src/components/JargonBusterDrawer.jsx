import { useEffect, useState } from 'react';
import { HelpCircle, X, BookOpen } from 'lucide-react';
import { t } from '../utils/i18n';

const GLOSSARY_TERMS = [
  {
    term: 'Benchmark Price / HPI',
    definition:
      'The price of a normal, middle-of-the-road home in an area (Home Price Index) — it ignores mega-mansions and tiny fixer-uppers so the number stays realistic.',
  },
  {
    term: 'Stress Test',
    definition:
      'A safety check where Canadian banks test if you could still pay your mortgage if interest rates jumped 2% higher than your actual rate.',
  },
  {
    term: 'Amortization',
    definition:
      'The total number of years it takes to pay off your entire home loan — usually 25 years in Canada.',
  },
  {
    term: 'CMHC Insurance',
    definition:
      'An extra fee added to your mortgage if your down payment is under 20%, which protects the bank in case a borrower stops paying.',
  },
  {
    term: 'Fixed vs. Variable',
    definition:
      'A fixed mortgage locks in the exact same monthly payment for your term, while a variable mortgage moves up or down when interest rates change.',
  },
  {
    term: 'Sales-to-New-Listings Ratio',
    definition:
      'The simple score behind our Competition Meter that compares how many homes sold to how many new homes went up for sale.',
  },
  {
    term: 'Prime Rate',
    definition:
      'The starting interest rate Canadian big banks use to price variable mortgages, moving up or down right alongside the Bank of Canada.',
  },
  {
    term: 'Months of Inventory',
    definition:
      'How many months it would take for every home currently for sale to be bought if zero new listings came onto the market.',
  },
  {
    term: 'Accelerated Bi-Weekly',
    definition:
      'Paying half your monthly mortgage every 2 weeks (26 times a year), which sneaks in 1 full extra payment each year and shaves years off your loan.',
  },
  {
    term: 'Cap Rate (Capitalization Rate)',
    definition:
      'For rental properties: how much profit a home earns per year from rent compared to its price if you bought it with all cash.',
  },
  {
    term: 'Cash-on-Cash Return',
    definition:
      'How much leftover yearly cash a rental home puts in your pocket compared to the actual down payment + closing cash you put in.',
  },
  {
    term: 'Status Certificate',
    definition:
      'A report card for a condo building that a lawyer checks to make sure the building has enough savings and no surprise repair bills.',
  },
  {
    term: '120-Day Rate Hold',
    definition:
      'A free bank promise that locks in today’s mortgage interest rate for 4 months while you shop — if rates drop before closing, you get the lower rate.',
  },
  {
    term: 'Principal vs. Interest',
    definition:
      'Principal is the chunk of your payment that actually shrinks what you owe; interest is the fee the bank keeps for lending you the money.',
  },
  {
    term: 'IRD Penalty (Interest Rate Differential)',
    definition:
      'A fee banks charge if you break a fixed-rate mortgage early — it charges you the difference between your old higher rate and today’s lower rate.',
  },
  {
    term: 'Net Seller Proceeds',
    definition:
      'The real pile of cash left in your bank account after selling your home and paying off your old mortgage, Realtor fees, sales tax, and lawyer.',
  },
  {
    term: 'Schedule A',
    definition:
      'The custom fine-print page attached to a Canadian real estate offer where extra conditions, warranties, or sneaky loopholes are written.',
  },
  {
    term: 'Chattels vs. Fixtures',
    definition:
      'Fixtures are bolted down (like cabinets) and stay with the house; chattels can be unplugged (like fridges and washers) and must be written in the contract to stay.',
  },
  {
    term: 'Cooling-Off Period',
    definition:
      'A short legal window (such as 10 days on new Ontario condos) where you can cancel a contract and get your deposit back after a lawyer reviews it.',
  },
];

export default function JargonBusterDrawer({ lang = 'en' }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <>
      {/* Floating "?" Action Button (bottom-left so it never overlaps bottom-right host badges) */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Jargon Buster glossary"
        title="Open Jargon Buster glossary"
        className="fixed left-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 inline-flex min-h-[44px] min-w-[44px] sm:left-5 sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:min-h-[48px] sm:min-w-[48px] items-center justify-center gap-2 rounded-full bg-zinc-900 px-3.5 py-3 text-sm font-bold text-white shadow-lg shadow-zinc-950/25 ring-1 ring-white/10 transition hover:scale-[1.03] hover:bg-zinc-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none sm:px-4 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
      >
        <HelpCircle className="h-5 w-5" />
        <span className="hidden sm:inline">{t(lang, 'jargonBuster')}</span>
      </button>

      {/* Backdrop + Slide-over Sheet */}
      {open ? (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="jargon-buster-title"
        >
          <div
            className="fixed inset-0 bg-zinc-950/50 backdrop-blur-xs transition-opacity"
            onClick={() => setOpen(false)}
          />

          <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl dark:bg-zinc-950">
            <div className="flex items-start justify-between gap-3 border-b border-zinc-200 p-5 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
                  <BookOpen className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2
                    id="jargon-buster-title"
                    className="font-display text-lg font-bold text-zinc-950 dark:text-white"
                  >
                    {t(lang, 'jargonBuster')}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Confusing Canadian housing words, explained in 1 simple sentence.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Jargon Buster"
                className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {GLOSSARY_TERMS.map((item) => (
                <div
                  key={item.term}
                  className="rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-900/70"
                >
                  <h3 className="font-display text-sm font-bold text-zinc-950 dark:text-white">
                    {item.term}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                    {item.definition}
                  </p>
                </div>
              ))}
            </div>

            <div className="border-t border-zinc-200 p-4 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
              Press <kbd className="rounded border border-zinc-300 px-1.5 py-0.5 text-[10px] font-semibold dark:border-zinc-700">Esc</kbd> or click outside to close.
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
