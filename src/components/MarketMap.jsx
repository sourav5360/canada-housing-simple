import { useState } from 'react';
import { Globe2 } from 'lucide-react';
import {
  PROPERTY_TYPES,
  formatCAD,
  getMarketStatus,
  resolveSelectionMetrics,
} from '../utils/mortgage';
import { t } from '../utils/i18n';

// Clean stylized coordinates for Canada & GTA/Simcoe interactive maps
const CANADA_PINS = [
  { id: 'whitehorse', x: 130, y: 120 },
  { id: 'yellowknife', x: 265, y: 130 },
  { id: 'iqaluit', x: 650, y: 125 },
  { id: 'victoria', x: 100, y: 315 },
  { id: 'vancouver', x: 128, y: 292 },
  { id: 'kelowna', x: 174, y: 295 },
  { id: 'edmonton', x: 248, y: 245 },
  { id: 'calgary', x: 238, y: 296 },
  { id: 'saskatoon', x: 325, y: 268 },
  { id: 'regina', x: 348, y: 306 },
  { id: 'winnipeg', x: 425, y: 312 },
  { id: 'thunder-bay', x: 505, y: 326 },
  { id: 'brampton', x: 590, y: 360 },
  { id: 'toronto', x: 618, y: 368 },
  { id: 'ottawa', x: 668, y: 342 },
  { id: 'montreal', x: 706, y: 332 },
  { id: 'quebec-city', x: 742, y: 306 },
  { id: 'moncton', x: 812, y: 324 },
  { id: 'halifax', x: 838, y: 348 },
  { id: 'st-johns', x: 896, y: 294 },
];

const GTA_PINS = [
  { id: 'barrie', x: 432, y: 58 },
  { id: 'alliston', x: 292, y: 92 },
  { id: 'tottenham', x: 382, y: 148 },
  { id: 'orangeville', x: 204, y: 158 },
  { id: 'caledon', x: 302, y: 204 },
  { id: 'newmarket', x: 496, y: 144 },
  { id: 'vaughan', x: 465, y: 222 },
  { id: 'richmond-hill', x: 525, y: 208 },
  { id: 'markham', x: 596, y: 222 },
  { id: 'oshawa', x: 760, y: 222 },
  { id: 'brampton', x: 356, y: 266 },
  { id: 'milton', x: 235, y: 312 },
  { id: 'mississauga', x: 400, y: 318 },
  { id: 'toronto', x: 530, y: 298 },
  { id: 'oakville', x: 324, y: 358 },
  { id: 'hamilton', x: 205, y: 384 },
];

const FILL_HEX = {
  emerald: '#10b981',
  amber: '#f59e0b',
  rose: '#f43f5e',
};

export default function MarketMap({
  cities,
  selectedCityId,
  selectedPropertyType,
  onSelectCity,
  lang,
}) {
  const [view, setView] = useState('gta'); // 'gta' | 'canada'
  const [hoveredId, setHoveredId] = useState(null);

  const pins = view === 'gta' ? GTA_PINS : CANADA_PINS;
  const propertyLabel =
    PROPERTY_TYPES.find((p) => p.id === selectedPropertyType)?.label ?? 'All Homes';

  const activePinId = hoveredId || (pins.some((p) => p.id === selectedCityId) ? selectedCityId : pins[0].id);
  const activeCity = cities[activePinId];
  const activeMetrics = activeCity
    ? resolveSelectionMetrics(activeCity, 'all', selectedPropertyType)
    : null;
  const activeStatus = activeMetrics
    ? getMarketStatus(activeMetrics.salesToNewListingsRatio)
    : null;

  return (
    <section
      id="map-section"
      aria-labelledby="market-map-heading"
      className="scroll-mt-24 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
            <Globe2 className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="market-map-heading"
              className="font-display text-lg font-bold text-zinc-900 dark:text-zinc-50 sm:text-xl"
            >
              {t(lang, 'mapTitle')} ({propertyLabel})
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {t(lang, 'mapSub')}{' '}
              {selectedPropertyType !== 'all'
                ? t(lang, 'modelledTypeNote')
                : 'Pin prices and colours use estimates, not measured stats.'}
            </p>
          </div>
        </div>

        {/* Canada vs GTA Zoom Switch */}
        <div
          role="tablist"
          aria-label="Switch map region"
          className="grid w-full grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 text-xs font-semibold sm:inline-flex sm:w-auto dark:border-zinc-800 dark:bg-zinc-950"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === 'gta'}
            onClick={() => setView('gta')}
            className={`min-h-[40px] rounded-lg px-3 py-1.5 transition ${
              view === 'gta'
                ? 'bg-zinc-900 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            {t(lang, 'mapGtaTab')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'canada'}
            onClick={() => setView('canada')}
            className={`min-h-[40px] rounded-lg px-3 py-1.5 transition ${
              view === 'canada'
                ? 'bg-zinc-900 text-white shadow-xs dark:bg-emerald-500 dark:text-zinc-950'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            {t(lang, 'mapCanadaTab')}
          </button>
        </div>
      </div>

      {/* Interactive SVG Map Canvas */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-zinc-200/80 bg-gradient-to-b from-slate-50 to-zinc-100/80 p-3 dark:border-zinc-800 dark:from-zinc-950 dark:to-zinc-900">
        <svg
          viewBox="0 0 960 430"
          className="h-auto w-full select-none"
          role="img"
          aria-label={view === 'gta' ? 'Interactive GTA and Simcoe housing map' : 'Interactive Canada housing map'}
        >
          {view === 'canada' ? (
            /* Stylized Canada regional landmass backdrop */
            <g className="fill-white stroke-zinc-200 dark:fill-zinc-900 dark:stroke-zinc-800" strokeWidth="2">
              {/* Territories / North */}
              <path d="M90 155 L170 65 L350 75 L465 125 L560 95 L710 75 L735 160 L545 190 L440 200 L220 195 Z" />
              {/* BC + Prairies */}
              <path d="M90 155 L220 195 L440 200 L485 265 L480 345 L310 340 L185 335 L88 328 L80 230 Z" />
              {/* Ontario + Quebec */}
              <path d="M440 200 L545 190 L690 185 L815 245 L790 325 L665 375 L575 390 L480 345 L485 265 Z" />
              {/* Atlantic */}
              <path d="M790 300 L860 288 L875 352 L795 362 Z" />
              <path d="M878 265 L928 278 L920 322 L875 316 Z" />
            </g>
          ) : (
            /* Stylized GTA + Simcoe + Lake Ontario shoreline backdrop */
            <g>
              <rect
                x="24"
                y="18"
                width="912"
                height="394"
                rx="18"
                className="fill-white stroke-zinc-200 dark:fill-zinc-900 dark:stroke-zinc-800"
                strokeWidth="2"
              />
              {/* Lake Simcoe */}
              <ellipse
                cx="510"
                cy="75"
                rx="46"
                ry="26"
                className="fill-sky-100/90 stroke-sky-200 dark:fill-sky-950/60 dark:stroke-sky-900"
              />
              <text x="510" y="79" textAnchor="middle" className="fill-sky-700 text-[10px] font-semibold dark:fill-sky-300">
                Lake Simcoe
              </text>
              {/* Lake Ontario */}
              <path
                d="M210 412 Q380 370 560 330 Q740 295 936 280 L936 412 Z"
                className="fill-sky-100/90 stroke-sky-200 dark:fill-sky-950/60 dark:stroke-sky-900"
              />
              <text x="690" y="378" textAnchor="middle" className="fill-sky-700 text-[12px] font-semibold dark:fill-sky-300">
                Lake Ontario
              </text>
              {/* Highway guide lines (400 / 401 / 410) */}
              <path
                d="M170 345 Q380 280 540 286 T830 218"
                fill="none"
                strokeDasharray="5 5"
                className="stroke-zinc-300 dark:stroke-zinc-700"
                strokeWidth="1.5"
              />
              <path
                d="M445 72 L462 292"
                fill="none"
                strokeDasharray="5 5"
                className="stroke-zinc-300 dark:stroke-zinc-700"
                strokeWidth="1.5"
              />
            </g>
          )}

          {/* Interactive City Dots */}
          {pins.map((pin) => {
            const c = cities[pin.id];
            if (!c) return null;
            const m = resolveSelectionMetrics(c, 'all', selectedPropertyType);
            const st = getMarketStatus(m.salesToNewListingsRatio);
            const isSelected = selectedCityId === pin.id;
            const isHovered = hoveredId === pin.id;
            const fill = FILL_HEX[st.tone];

            return (
              <g
                key={pin.id}
                transform={`translate(${pin.x}, ${pin.y})`}
                onClick={() => onSelectCity(pin.id, 'all')}
                onMouseEnter={() => setHoveredId(pin.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="cursor-pointer"
              >
                {isSelected ? (
                  <circle r="16" fill={fill} opacity="0.22" />
                ) : null}
                <circle
                  r={isSelected || isHovered ? 10 : 7.5}
                  fill={fill}
                  stroke="#ffffff"
                  strokeWidth="2.5"
                />
                <text
                  y={isSelected || isHovered ? -14 : -11}
                  textAnchor="middle"
                  className="fill-zinc-800 text-[11px] font-bold dark:fill-zinc-100"
                >
                  {c.shortName}
                </text>
                <text
                  y="21"
                  textAnchor="middle"
                  className="fill-zinc-500 text-[10px] font-semibold tabular-nums dark:fill-zinc-400"
                >
                  {formatCAD(m.averagePrice, true)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Live Map Inspector Bar */}
      {activeCity && activeMetrics && activeStatus ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50 px-4 py-3 text-xs dark:border-zinc-800 dark:bg-zinc-950/70">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: FILL_HEX[activeStatus.tone] }}
            />
            <strong className="font-display text-sm text-zinc-950 dark:text-white">
              {activeCity.name}
            </strong>
            <span className="text-zinc-500 dark:text-zinc-400">•</span>
            <span className="font-bold text-zinc-900 tabular-nums dark:text-zinc-100">
              {formatCAD(activeMetrics.averagePrice)}
              {activeMetrics.isTypeBreakdown ? ' modelled est.' : ' est.'}
            </span>
            <span className="text-zinc-500 dark:text-zinc-400">•</span>
            <span className="text-zinc-600 dark:text-zinc-300">
              {activeStatus.sublabel} (est. {activeMetrics.salesToNewListingsRatio}% SNLR, est. {activeMetrics.daysOnMarket} days to sell)
            </span>
          </div>
          {selectedCityId !== activeCity.id ? (
            <button
              type="button"
              onClick={() => onSelectCity(activeCity.id, 'all')}
              className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-emerald-500 dark:text-zinc-950"
            >
              {t(lang, 'mapLoadCity', activeCity.shortName)}
            </button>
          ) : (
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              {t(lang, 'mapViewing')}
            </span>
          )}
        </div>
      ) : null}
    </section>
  );
}
