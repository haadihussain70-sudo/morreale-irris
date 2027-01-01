import { useState, useCallback, PointerEvent } from 'react';
import { Wind, Plus, Check } from 'lucide-react';
import {
  FRAGRANCES,
  FRAGRANCE_LIST,
  MORREALE_FINISHES,
  FragranceItem,
  MorrealeVesselFinish,
  OlfactoryCategory,
} from '../data/fragrances';

interface SharedMotionProps {
  isUpright: boolean;
  isActive: boolean;
  reducedMotion: boolean;
  onAdd: (item: FragranceItem, variant?: string) => void;
  onOpenCart: () => void;
  onSpray?: (item?: FragranceItem) => void;
}

function useTilt3D(maxDeg = 7, disabled = false) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 50, py: 50 });

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (disabled) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(rect.width, 1);
      const ny = (e.clientY - rect.top) / Math.max(rect.height, 1);
      setTilt({
        rx: (0.5 - ny) * maxDeg * 2,
        ry: (nx - 0.5) * maxDeg * 2,
        px: nx * 100,
        py: ny * 100,
      });
    },
    [maxDeg, disabled]
  );

  const onPointerLeave = useCallback(() => {
    setTilt({ rx: 0, ry: 0, px: 50, py: 50 });
  }, []);

  return { tilt, onPointerMove, onPointerLeave };
}

/* Unique custom glass-bottle vector art for perfumes without raster photo (zero image repeats!) */
function UniqueBottleArt({ item }: { item: FragranceItem }) {
  const c = item.swatchHex;
  const s = item.silhouette ?? 'regal';
  return (
    <div
      className="w-full h-full flex items-center justify-center relative overflow-hidden"
      style={{
        background: `radial-gradient(circle at 48% 36%, ${c}68 0%, #3a122b 68%, #220a1c 100%)`,
      }}
    >
      {/* Subtle studio backlight halo */}
      <div
        className="w-24 h-24 rounded-full absolute blur-xl opacity-55"
        style={{ backgroundColor: c }}
      />
      <svg
        viewBox="0 0 120 150"
        className="w-[82px] h-[108px] relative z-10 drop-shadow-[0_14px_24px_rgba(0,0,0,0.55)]"
      >
        <defs>
          <linearGradient id={`g-${item.id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={c} stopOpacity="0.98" />
            <stop offset="48%" stopColor="#260c1d" stopOpacity="0.95" />
            <stop offset="100%" stopColor={c} stopOpacity="0.82" />
          </linearGradient>
          <linearGradient id={`cap-${item.id}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#d9b77c" />
            <stop offset="45%" stopColor="#f8e8c8" />
            <stop offset="100%" stopColor="#8a622a" />
          </linearGradient>
          <linearGradient id={`hi-${item.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(255,248,240,0.65)" />
            <stop offset="100%" stopColor="rgba(255,248,240,0)" />
          </linearGradient>
        </defs>

        {s === 'iris' && (
          <>
            <rect x="44" y="18" width="32" height="24" rx="4" fill="#680e2b" />
            <rect x="49" y="42" width="22" height="8" rx="2" fill={`url(#cap-${item.id})`} />
            <rect x="26" y="50" width="68" height="80" rx="14" fill={`url(#g-${item.id})`} stroke="rgba(246,234,217,0.45)" strokeWidth="1" />
            <rect x="31" y="56" width="8" height="66" rx="4" fill={`url(#hi-${item.id})`} />
            <text x="60" y="90" textAnchor="middle" fill="#f6ead9" fontSize="11" fontFamily="Bodoni Moda, serif">Isolvie</text>
            <text x="60" y="102" textAnchor="middle" fill="rgba(246,234,217,0.8)" fontSize="6.5" fontFamily="DM Sans, sans-serif">IRIS</text>
          </>
        )}

        {s === 'regal' && (
          <>
            <circle cx="60" cy="24" r="11" fill="#8f9bb4" />
            <rect x="46" y="34" width="28" height="14" rx="3" fill="#b4bfd4" />
            <path d="M28 56 Q28 46 60 46 Q92 46 92 56 L90 120 Q90 132 60 132 Q30 132 30 120 Z" fill={`url(#g-${item.id})`} stroke="rgba(246,234,217,0.35)" strokeWidth="1" />
            <rect x="35" y="56" width="7" height="64" rx="3.5" fill={`url(#hi-${item.id})`} />
            <text x="60" y="94" textAnchor="middle" fill="#f6ead9" fontSize="9.5" fontFamily="Bodoni Moda, serif">LAYTON</text>
          </>
        )}

        {s === 'arched' && (
          <>
            <path d="M44 26 L60 14 L76 26 L72 44 L48 44 Z" fill={`url(#cap-${item.id})`} />
            <path d="M26 60 Q26 44 60 44 Q94 44 94 60 L92 128 Q60 134 28 128 Z" fill={`url(#g-${item.id})`} stroke="rgba(232,188,108,0.45)" strokeWidth="1" />
            <rect x="32" y="58" width="7" height="60" rx="3.5" fill={`url(#hi-${item.id})`} />
            <rect x="48" y="76" width="24" height="24" rx="12" fill="none" stroke={`url(#cap-${item.id})`} strokeWidth="1.2" />
            <text x="60" y="91" textAnchor="middle" fill="#f8e8c8" fontSize="6" fontFamily="DM Sans, sans-serif">AMOUAGE</text>
          </>
        )}

        {s === 'cylinder' && (
          <>
            <path d="M40 24 Q40 16 60 16 Q80 16 80 24 L80 42 L40 42 Z" fill="#18181c" />
            <rect x="28" y="42" width="64" height="88" rx="16" fill={`url(#g-${item.id})`} stroke="rgba(246,234,217,0.42)" strokeWidth="1" />
            <rect x="34" y="52" width="7" height="66" rx="3.5" fill={`url(#hi-${item.id})`} />
            <rect x="34" y="66" width="52" height="42" rx="2" fill="#f6ead9" />
            <text x="60" y="84" textAnchor="middle" fill="#23181e" fontSize="8" fontWeight="600" fontFamily="DM Sans, sans-serif">BYREDO</text>
            <text x="60" y="96" textAnchor="middle" fill="#5e4b52" fontSize="5.2" fontFamily="DM Sans, sans-serif">GYPSY WATER</text>
          </>
        )}

        {s === 'crown' && (
          <>
            <rect x="44" y="18" width="32" height="22" rx="3" fill={`url(#cap-${item.id})`} />
            <rect x="48" y="40" width="24" height="8" rx="2" fill={`url(#cap-${item.id})`} />
            <rect x="26" y="48" width="68" height="82" rx="8" fill={`url(#g-${item.id})`} stroke="rgba(242,208,132,0.5)" strokeWidth="1" />
            <rect x="31" y="54" width="7" height="68" rx="3" fill={`url(#hi-${item.id})`} />
            <rect x="40" y="68" width="40" height="36" rx="2" fill="rgba(24,36,48,0.6)" stroke={`url(#cap-${item.id})`} strokeWidth="1" />
            <text x="60" y="86" textAnchor="middle" fill="#f8e8c8" fontSize="9" fontFamily="Bodoni Moda, serif">ROJA</text>
            <text x="60" y="96" textAnchor="middle" fill="rgba(248,232,200,0.8)" fontSize="5.5" fontFamily="DM Sans, sans-serif">ELYSIUM</text>
          </>
        )}
      </svg>
    </div>
  );
}

/* Framed studio portrait card with graceful fallback */
function StudioPhotoFrame({
  item,
  className = '',
  style,
}: {
  item: FragranceItem;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`overflow-hidden relative ${className}`}
      style={{
        backgroundColor: '#2a0d22',
        border: '1px solid rgba(246, 234, 217, 0.24)',
        ...style,
      }}
    >
      {item.image && !failed ? (
        <img
          src={item.image}
          alt={`${item.house} ${item.name}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-700 ease-out hover:scale-105"
        />
      ) : (
        <UniqueBottleArt item={item} />
      )}
    </div>
  );
}

/* =========================================================================
   SECTION 5: LATTAFA & ARMANI — Interactive 3D Dual Maison Archive
   ========================================================================= */
interface LattafaArmaniProps extends SharedMotionProps {
  selectedHouse: 'lattafa-khamrah' | 'armani-prive';
  onSelectHouse: (id: 'lattafa-khamrah' | 'armani-prive') => void;
}

export function SectionLattafaArmani({
  isUpright,
  isActive,
  reducedMotion,
  selectedHouse,
  onSelectHouse,
  onAdd,
  onSpray,
}: LattafaArmaniProps) {
  const item = FRAGRANCES[selectedHouse];
  const [added, setAdded] = useState(false);
  const { tilt, onPointerMove, onPointerLeave } = useTilt3D(6, reducedMotion);

  const handleAdd = () => {
    onAdd(item);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  if (isUpright) {
    return (
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute"
          style={{
            left: 'calc(50% - 171 * var(--u))',
            width: 'calc(342 * var(--u))',
            top: 'calc(50% + 20 * var(--u))',
            pointerEvents: isActive ? 'auto' : 'none',
          }}
        >
          <div
            className="relative grid grid-cols-2 rounded-full border p-[3px] mb-[14px]"
            style={{
              height: 'max(38px, calc(46 * var(--u)))',
              borderColor: 'rgba(246, 234, 217, 0.3)',
            }}
          >
            <div
              className="absolute top-[3px] bottom-[3px] left-[3px] rounded-full"
              style={{
                width: 'calc(50% - 3px)',
                backgroundColor: '#f6ead9',
                transform:
                  selectedHouse === 'lattafa-khamrah'
                    ? 'translateX(0%)'
                    : 'translateX(100%)',
                transition: 'transform 0.31s cubic-bezier(0.45, 0.05, 0.25, 1)',
              }}
            />
            {(['lattafa-khamrah', 'armani-prive'] as const).map((id) => {
              const active = selectedHouse === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectHouse(id)}
                  className="relative z-10 font-medium cursor-pointer transition-colors"
                  style={{
                    fontSize: 'max(12px, calc(14.5 * var(--u)))',
                    color: active ? '#5e0b26' : '#f6ead9',
                  }}
                >
                  {id === 'lattafa-khamrah' ? 'Lattafa' : 'Armani'}
                </button>
              );
            })}
          </div>

          <div className="flex gap-3 items-start">
            <StudioPhotoFrame
              item={item}
              className="rounded-[12px] shrink-0"
              style={{ width: 'calc(92 * var(--u))', height: 'calc(118 * var(--u))' }}
            />
            <div className="min-w-0">
              <h2
                className="font-display leading-[0.98] tracking-[-0.048em]"
                style={{ fontSize: 'calc(30 * var(--u))' }}
              >
                {item.name}
              </h2>
              <p
                className="mt-[6px] opacity-75"
                style={{ fontSize: 'max(11px, calc(12 * var(--u)))' }}
              >
                {item.ingredientLabel} · {item.volume}
              </p>
              <p
                className="mt-[8px] leading-[1.38] opacity-85"
                style={{ fontSize: 'max(11.5px, calc(12.5 * var(--u)))' }}
              >
                {item.summary}
              </p>
            </div>
          </div>

          <div className="flex gap-2 mt-[14px]">
            <button
              type="button"
              onClick={handleAdd}
              className="pill-action flex-1 rounded-full flex items-center justify-center font-medium cursor-pointer"
              style={{
                height: 'max(42px, calc(48 * var(--u)))',
                fontSize: 'max(13px, calc(15 * var(--u)))',
                gap: '0.55em',
              }}
            >
              <span>{added ? 'Bottle set' : `Add ${item.house}`}</span>
              <span aria-hidden="true">—</span>
              <span className="tabular-nums">{item.priceDisplay}</span>
            </button>
            {onSpray && (
              <button
                type="button"
                onClick={() => onSpray(item)}
                aria-label="Spray perfume"
                className="rounded-full border px-4 flex items-center justify-center cursor-pointer transition-colors hover:bg-[#f6ead9]/15"
                style={{ borderColor: 'rgba(246, 234, 217, 0.3)' }}
              >
                <Wind size={18} strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 pointer-events-none perspective-stage">
      <div
        className="flower-sprite flower-right absolute"
        style={{
          width: 'calc(440 * var(--u))',
          height: 'calc(440 * var(--u))',
          left: 'calc(-180 * var(--u))',
          bottom: 'calc(-60 * var(--u))',
          transform: 'rotate(20deg)',
          opacity: 0.32,
        }}
      />

      <div
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        className="absolute preserve-3d"
        style={{
          left: 'calc(50% - 26 * var(--u))',
          top: '50%',
          width: 'calc(664 * var(--u))',
          pointerEvents: isActive ? 'auto' : 'none',
          transform: `translateY(-50%) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition:
            tilt.rx === 0 && tilt.ry === 0
              ? 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)'
              : 'transform 0.14s ease-out',
        }}
      >
        <div
          className="relative flex gap-[calc(28*var(--u))] items-stretch"
          style={{
            padding: 'calc(30 * var(--u)) calc(32 * var(--u))',
            borderRadius: 'calc(18 * var(--u))',
            border: '1px solid rgba(246, 234, 217, 0.2)',
            background: `radial-gradient(circle at ${tilt.px}% ${tilt.py}%, rgba(124, 34, 82, 0.56) 0%, rgba(48, 12, 34, 0.62) 72%)`,
            backdropFilter: 'blur(12px)',
            boxShadow: '0 28px 60px rgba(18, 4, 14, 0.42)',
          }}
        >
          <StudioPhotoFrame
            item={item}
            className="rounded-[calc(12*var(--u))] shrink-0"
            style={{
              width: 'calc(206 * var(--u))',
              transform: 'translateZ(20px)',
            }}
          />

          <div className="flex-1 flex flex-col justify-between min-w-0">
            <div>
              <p
                className="opacity-70 mb-[calc(12*var(--u))]"
                style={{ fontSize: 'max(11.5px, calc(13.5 * var(--u)))' }}
              >
                Maison archive · {item.ingredientLabel} · {item.year}
              </p>

              <div
                className="relative grid grid-cols-2 rounded-full border p-[3px] mb-[calc(20*var(--u))]"
                style={{
                  height: 'max(38px, calc(48 * var(--u)))',
                  width: 'calc(292 * var(--u))',
                  borderColor: 'rgba(246, 234, 217, 0.3)',
                }}
              >
                <div
                  className="absolute top-[3px] bottom-[3px] left-[3px] rounded-full"
                  style={{
                    width: 'calc(50% - 3px)',
                    backgroundColor: '#f6ead9',
                    transform:
                      selectedHouse === 'lattafa-khamrah'
                        ? 'translateX(0%)'
                        : 'translateX(100%)',
                    transition: 'transform 0.31s cubic-bezier(0.45, 0.05, 0.25, 1)',
                  }}
                />
                {(
                  [
                    { id: 'lattafa-khamrah', label: 'Lattafa' },
                    { id: 'armani-prive', label: 'Armani' },
                  ] as const
                ).map(({ id, label }) => {
                  const active = selectedHouse === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectHouse(id)}
                      className="relative z-10 font-medium cursor-pointer transition-colors"
                      style={{
                        fontSize: 'max(12.5px, calc(16.5 * var(--u)))',
                        color: active ? '#5e0b26' : '#f6ead9',
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <h2
                className="font-display leading-[0.98] tracking-[-0.048em]"
                style={{ fontSize: 'calc(50 * var(--u))' }}
              >
                {item.name}
              </h2>
              <p
                className="mt-[calc(12*var(--u))] leading-[1.44] opacity-85"
                style={{ fontSize: 'max(12px, calc(16.5 * var(--u)))' }}
              >
                {item.summary}
              </p>

              <div
                className="mt-[calc(18*var(--u))] border-t"
                style={{ borderColor: 'rgba(246, 234, 217, 0.2)' }}
              >
                {[
                  { label: 'Top', value: item.notes.top },
                  { label: 'Heart', value: item.notes.heart },
                  { label: 'Base', value: item.notes.base },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-baseline justify-between gap-4 border-b py-[calc(9*var(--u))]"
                    style={{ borderColor: 'rgba(246, 234, 217, 0.2)' }}
                  >
                    <span
                      className="opacity-60 shrink-0"
                      style={{ fontSize: 'max(11px, calc(13.5 * var(--u)))' }}
                    >
                      {row.label}
                    </span>
                    <span
                      className="text-right font-medium truncate"
                      style={{ fontSize: 'max(11.5px, calc(14 * var(--u)))' }}
                    >
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-[calc(20*var(--u))] flex items-center gap-[calc(12*var(--u))]">
              <button
                type="button"
                onClick={handleAdd}
                className="pill-action rounded-full flex items-center justify-center font-medium cursor-pointer"
                style={{
                  height: 'max(40px, calc(52 * var(--u)))',
                  paddingLeft: 'calc(28 * var(--u))',
                  paddingRight: 'calc(28 * var(--u))',
                  fontSize: 'max(12.5px, calc(16.5 * var(--u)))',
                  gap: '0.6em',
                }}
              >
                <span>{added ? 'Bottle set' : `Add ${item.house}`}</span>
                <span aria-hidden="true">—</span>
                <span className="tabular-nums">{item.priceDisplay}</span>
              </button>
              {onSpray && (
                <button
                  type="button"
                  onClick={() => onSpray(item)}
                  className="rounded-full border flex items-center gap-2 font-medium cursor-pointer transition-colors hover:bg-[#f6ead9]/15"
                  style={{
                    height: 'max(40px, calc(52 * var(--u)))',
                    paddingLeft: 'calc(20 * var(--u))',
                    paddingRight: 'calc(20 * var(--u))',
                    borderColor: 'rgba(246, 234, 217, 0.3)',
                    fontSize: 'max(12px, calc(15 * var(--u)))',
                  }}
                >
                  <Wind size={16} strokeWidth={1.5} />
                  <span>Spray</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   SECTION 6: SHUMUKH — 3D Orbital Museum Tribute
   ========================================================================= */
export function SectionShumukh({
  isUpright,
  isActive,
  reducedMotion,
  onAdd,
  onSpray,
}: SharedMotionProps) {
  const item = FRAGRANCES['shumukh'];
  const [added, setAdded] = useState(false);
  const { tilt, onPointerMove, onPointerLeave } = useTilt3D(8, reducedMotion);

  const handleAdd = () => {
    onAdd(item);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  if (isUpright) {
    return (
      <div className="absolute inset-0 pointer-events-none perspective-stage">
        <div
          className="absolute"
          style={{
            left: '50%',
            top: 'calc(50% - 112 * var(--u))',
            width: 'calc(290 * var(--u))',
            height: 'calc(290 * var(--u))',
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div
            className="absolute inset-0 rounded-full orbit-ring-a"
            style={{ border: '1px solid rgba(232, 188, 108, 0.42)' }}
          />
          <div
            className="absolute inset-[14%] rounded-full orbit-ring-b"
            style={{ border: '1px dashed rgba(246, 234, 217, 0.28)' }}
          />
        </div>

        <div
          className="absolute text-center"
          style={{
            left: 'calc(50% - 171 * var(--u))',
            width: 'calc(342 * var(--u))',
            top: 'calc(50% + 48 * var(--u))',
            pointerEvents: isActive ? 'auto' : 'none',
          }}
        >
          <p
            className="opacity-70 mb-[6px]"
            style={{ fontSize: 'max(11px, calc(12 * var(--u)))' }}
          >
            Dubai · {item.ingredientLabel}
          </p>
          <h2
            className="font-display leading-[0.95] tracking-[-0.05em]"
            style={{ fontSize: 'calc(50 * var(--u))' }}
          >
            Shumukh
          </h2>
          <p
            className="mt-[8px] leading-[1.4] opacity-85"
            style={{ fontSize: 'max(12px, calc(13.5 * var(--u)))' }}
          >
            Indian agarwood, pure sandalwood, Turkish rose, and frankincense.
          </p>
          <div className="flex gap-2 justify-center mt-[14px]">
            <button
              type="button"
              onClick={handleAdd}
              className="pill-action rounded-full inline-flex items-center justify-center font-medium cursor-pointer"
              style={{
                height: 'max(42px, calc(48 * var(--u)))',
                paddingLeft: 'calc(24 * var(--u))',
                paddingRight: 'calc(24 * var(--u))',
                fontSize: 'max(13px, calc(15 * var(--u)))',
                gap: '0.6em',
              }}
            >
              <span>{added ? 'Flacon set' : 'Add flacon'}</span>
              <span aria-hidden="true">—</span>
              <span className="tabular-nums">{item.priceDisplay}</span>
            </button>
            {onSpray && (
              <button
                type="button"
                onClick={() => onSpray(item)}
                aria-label="Spray Shumukh"
                className="rounded-full border px-4 flex items-center justify-center cursor-pointer hover:bg-[#f6ead9]/15"
                style={{ borderColor: 'rgba(246, 234, 217, 0.3)' }}
              >
                <Wind size={18} strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="absolute inset-0 perspective-stage"
      style={{ pointerEvents: isActive ? 'auto' : 'none' }}
    >
      <div
        className="absolute pointer-events-none preserve-3d"
        style={{
          left: '50%',
          top: 'calc(50% + 22 * var(--u))',
          width: 'calc(660 * var(--u))',
          height: 'calc(660 * var(--u))',
          transform: `translate(-50%, -50%) rotateX(${tilt.rx * 0.45}deg) rotateY(${tilt.ry * 0.45}deg)`,
          transition: 'transform 0.35s ease-out',
        }}
      >
        <div
          className="absolute inset-0 rounded-full orbit-ring-a"
          style={{
            border: '1px solid rgba(232, 188, 108, 0.45)',
            boxShadow: '0 0 60px rgba(218, 166, 78, 0.2)',
          }}
        />
        <div
          className="absolute inset-[11%] rounded-full orbit-ring-b"
          style={{ border: '1px solid rgba(246, 234, 217, 0.24)' }}
        />
        <div
          className="absolute inset-[16%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(242, 198, 126, 0.26) 0%, rgba(168, 72, 108, 0.14) 55%, transparent 72%)',
          }}
        />
      </div>

      <div
        className="absolute pointer-events-none flex flex-col gap-[calc(22*var(--u))]"
        style={{
          left: 'calc(50% - 620 * var(--u))',
          top: '50%',
          width: 'calc(380 * var(--u))',
          transform: `translate3d(${tilt.ry * -1.4}px, calc(-50% + ${tilt.rx * 1.1}px), 32px)`,
          transition: 'transform 0.25s ease-out',
        }}
      >
        <div>
          <p
            className="opacity-70 mb-[calc(10*var(--u))]"
            style={{ fontSize: 'max(12px, calc(15 * var(--u)))' }}
          >
            The Spirit of Dubai · 2019
          </p>
          <h2
            className="font-display leading-[0.94] tracking-[-0.052em]"
            style={{ fontSize: 'calc(96 * var(--u))' }}
          >
            Shumukh
          </h2>
          <p
            className="mt-[calc(16*var(--u))] leading-[1.45] opacity-85"
            style={{ fontSize: 'max(12.5px, calc(18.5 * var(--u)))' }}
          >
            An homage to the singular $1.295M bespoke flacon — distilled into a wearable collector extrait.
          </p>
        </div>

        <StudioPhotoFrame
          item={item}
          className="rounded-[calc(12*var(--u))]"
          style={{
            width: 'calc(180 * var(--u))',
            height: 'calc(224 * var(--u))',
            boxShadow: '0 24px 48px rgba(18, 4, 14, 0.5)',
          }}
        />
      </div>

      <div
        className="absolute"
        style={{
          left: 'calc(50% + 266 * var(--u))',
          top: 'calc(50% - 146 * var(--u))',
          width: 'calc(346 * var(--u))',
          pointerEvents: isActive ? 'auto' : 'none',
          transform: `translate3d(${tilt.ry * 1.6}px, ${tilt.rx * -1.2}px, 40px)`,
          transition: 'transform 0.25s ease-out',
        }}
      >
        <div
          className="border-t"
          style={{ borderColor: 'rgba(246, 234, 217, 0.24)' }}
        >
          {[
            ['Agarwood', 'Aged Indian oud & amber'],
            ['Heart', 'Turkish rose & sandalwood'],
            ['Drydown', 'Frankincense & pure musk'],
            ['Volume', '50 ml · Extrait de Parfum'],
          ].map(([k, v]) => (
            <div
              key={k}
              className="border-b py-[calc(14*var(--u))]"
              style={{ borderColor: 'rgba(246, 234, 217, 0.24)' }}
            >
              <p
                className="opacity-60"
                style={{ fontSize: 'max(11px, calc(13.5 * var(--u)))' }}
              >
                {k}
              </p>
              <p
                className="font-display mt-[2px] tracking-[-0.03em]"
                style={{ fontSize: 'calc(24 * var(--u))' }}
              >
                {v}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-[calc(24*var(--u))] flex gap-[calc(10*var(--u))]">
          <button
            type="button"
            onClick={handleAdd}
            className="pill-action flex-1 rounded-full flex items-center justify-center font-medium cursor-pointer"
            style={{
              height: 'max(42px, calc(58 * var(--u)))',
              fontSize: 'max(13px, calc(18 * var(--u)))',
              gap: '0.6em',
            }}
          >
            <span>{added ? 'Flacon set' : 'Add flacon'}</span>
            <span aria-hidden="true">—</span>
            <span className="tabular-nums">{item.priceDisplay}</span>
          </button>
          {onSpray && (
            <button
              type="button"
              onClick={() => onSpray(item)}
              aria-label="Spray Shumukh"
              className="rounded-full border px-[calc(20*var(--u))] flex items-center justify-center cursor-pointer transition-colors hover:bg-[#f6ead9]/15"
              style={{ borderColor: 'rgba(246, 234, 217, 0.3)' }}
            >
              <Wind size={18} strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   SECTION 7: FREDERIC MALLE — 3D Fanned Dossier Stack
   ========================================================================= */
const MALLE_PANELS = [
  {
    id: 'composition',
    tab: 'Composition',
    heading: 'Four hundred roses',
    body: 'Composed by Dominique Ropion in Paris, each 100 ml flacon holds the essence of 400 Turkish roses balanced by dark patchouli heart, clove bud, and crisp raspberry.',
    detail: 'Turkish rose · Patchouli heart · Clove · Frankincense',
  },
  {
    id: 'silage',
    tab: 'Silage',
    heading: 'Measured presence',
    body: 'Opens with an opulent rosy spice that moves effortlessly across an evening room, then settles into an intimate veil of benzoin, white musk, and ambergris.',
    detail: 'Longevity 10–14 hours · Evening & autumn',
  },
  {
    id: 'architecture',
    tab: 'Edition',
    heading: 'Editions de Parfums',
    body: 'Frederic Malle treats perfumers as authors, placing the creator’s name directly beside the fragrance inside clean architectural proportions.',
    detail: 'Paris, 2010 · 100 ml Eau de Parfum',
  },
];

export function SectionFredericMalle({
  isUpright,
  isActive,
  reducedMotion,
  onAdd,
  onSpray,
}: SharedMotionProps) {
  const item = FRAGRANCES['frederic-malle'];
  const [activeIdx, setActiveIdx] = useState(0);
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    onAdd(item);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  if (isUpright) {
    const cur = MALLE_PANELS[activeIdx];
    return (
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute"
          style={{
            left: 'calc(50% - 171 * var(--u))',
            width: 'calc(342 * var(--u))',
            top: 'calc(50% + 26 * var(--u))',
            pointerEvents: isActive ? 'auto' : 'none',
          }}
        >
          <p
            className="opacity-70 mb-[4px]"
            style={{ fontSize: 'max(11px, calc(12 * var(--u)))' }}
          >
            Frederic Malle · Paris
          </p>
          <h2
            className="font-display leading-[0.98] tracking-[-0.048em]"
            style={{ fontSize: 'calc(36 * var(--u))' }}
          >
            Portrait of a Lady
          </h2>

          <div
            className="flex gap-5 mt-[12px] border-b pb-[8px]"
            style={{ borderColor: 'rgba(246, 234, 217, 0.24)' }}
          >
            {MALLE_PANELS.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className="font-medium cursor-pointer transition-opacity"
                style={{
                  fontSize: 'max(12px, calc(13 * var(--u)))',
                  opacity: idx === activeIdx ? 1 : 0.45,
                  textDecoration: idx === activeIdx ? 'underline' : 'none',
                  textUnderlineOffset: '5px',
                }}
              >
                {p.tab}
              </button>
            ))}
          </div>

          <p
            className="mt-[10px] leading-[1.42] opacity-85"
            style={{ fontSize: 'max(12px, calc(13.5 * var(--u)))' }}
          >
            {cur.body}
          </p>

          <div className="flex gap-2 mt-[14px]">
            <button
              type="button"
              onClick={handleAdd}
              className="pill-action flex-1 rounded-full flex items-center justify-center font-medium cursor-pointer"
              style={{
                height: 'max(42px, calc(48 * var(--u)))',
                fontSize: 'max(13px, calc(15 * var(--u)))',
                gap: '0.6em',
              }}
            >
              <span>{added ? 'Bottle set' : 'Add bottle'}</span>
              <span aria-hidden="true">—</span>
              <span className="tabular-nums">{item.priceDisplay}</span>
            </button>
            {onSpray && (
              <button
                type="button"
                onClick={() => onSpray(item)}
                aria-label="Spray Portrait of a Lady"
                className="rounded-full border px-4 flex items-center justify-center cursor-pointer hover:bg-[#f6ead9]/15"
                style={{ borderColor: 'rgba(246, 234, 217, 0.3)' }}
              >
                <Wind size={18} strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 pointer-events-none perspective-stage">
      <div
        className="flower-sprite flower-left absolute"
        style={{
          width: 'calc(520 * var(--u))',
          height: 'calc(520 * var(--u))',
          right: 'calc(-220 * var(--u))',
          top: 'calc(50% - 310 * var(--u))',
          transform: 'rotate(-8deg)',
          opacity: 0.34,
        }}
      />

      <div
        className="absolute"
        style={{
          left: 'calc(50% - 600 * var(--u))',
          top: '50%',
          width: 'calc(640 * var(--u))',
          pointerEvents: isActive ? 'auto' : 'none',
          transform: 'translateY(-50%)',
        }}
      >
        <div className="flex items-end justify-between gap-6">
          <div>
            <p
              className="opacity-70 mb-[calc(10*var(--u))]"
              style={{ fontSize: 'max(12px, calc(15 * var(--u)))' }}
            >
              Frederic Malle · Editions de Parfums
            </p>
            <h2
              className="font-display leading-[0.98] tracking-[-0.052em]"
              style={{ fontSize: 'calc(72 * var(--u))' }}
            >
              Portrait of a Lady
            </h2>
          </div>
          <StudioPhotoFrame
            item={item}
            className="rounded-[calc(10*var(--u))] shrink-0"
            style={{
              width: 'calc(112 * var(--u))',
              height: 'calc(142 * var(--u))',
              boxShadow: '0 20px 40px rgba(18, 4, 14, 0.45)',
            }}
          />
        </div>

        <div
          className="flex items-center gap-[calc(32*var(--u))] mt-[calc(22*var(--u))] border-b"
          style={{ borderColor: 'rgba(246, 234, 217, 0.24)' }}
        >
          {MALLE_PANELS.map((p, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className="relative pb-[calc(12*var(--u))] font-medium cursor-pointer transition-opacity"
                style={{
                  fontSize: 'max(13px, calc(18 * var(--u)))',
                  opacity: active ? 1 : 0.48,
                }}
              >
                {p.tab}
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: '-1px',
                    height: '2px',
                    backgroundColor: '#f6ead9',
                    transform: active ? 'scaleX(1)' : 'scaleX(0)',
                    transformOrigin: 'left center',
                    transition: 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                />
              </button>
            );
          })}
        </div>

        <div
          className="relative mt-[calc(24*var(--u))] preserve-3d"
          style={{ height: 'calc(222 * var(--u))' }}
        >
          {MALLE_PANELS.map((panel, idx) => {
            const rel = (idx - activeIdx + MALLE_PANELS.length) % MALLE_PANELS.length;
            const tx = rel * 18;
            const ty = rel * 10;
            const tz = -rel * 55;
            const ry = rel * -4.5;
            const opacity = rel === 0 ? 1 : rel === 1 ? 0.56 : 0.28;
            return (
              <button
                key={panel.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className="absolute inset-0 text-left flex flex-col justify-between cursor-pointer"
                style={{
                  padding: 'calc(26 * var(--u)) calc(30 * var(--u))',
                  borderRadius: 'calc(14 * var(--u))',
                  border: '1px solid rgba(246, 234, 217, 0.22)',
                  backgroundColor:
                    rel === 0
                      ? 'rgba(84, 22, 56, 0.72)'
                      : 'rgba(54, 14, 38, 0.54)',
                  backdropFilter: 'blur(10px)',
                  color: '#f6ead9',
                  transform: reducedMotion
                    ? 'none'
                    : `translate3d(${tx}px, ${ty}px, ${tz}px) rotateY(${ry}deg)`,
                  zIndex: 10 - rel,
                  opacity,
                  transition:
                    'transform 0.58s cubic-bezier(0.28, 0.08, 0.24, 1), opacity 0.42s ease, background-color 0.35s ease',
                }}
              >
                <div>
                  <h3
                    className="font-display tracking-[-0.04em] leading-none"
                    style={{ fontSize: 'calc(32 * var(--u))' }}
                  >
                    {panel.heading}
                  </h3>
                  <p
                    className="mt-[calc(12*var(--u))] leading-[1.46] opacity-90"
                    style={{ fontSize: 'max(12.5px, calc(17.5 * var(--u)))' }}
                  >
                    {panel.body}
                  </p>
                </div>
                <p
                  className="opacity-65 tabular-nums"
                  style={{ fontSize: 'max(11.5px, calc(14.5 * var(--u)))' }}
                >
                  {panel.detail}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-[calc(28*var(--u))] flex items-center gap-[calc(16*var(--u))]">
          <button
            type="button"
            onClick={handleAdd}
            className="pill-action rounded-full flex items-center justify-center font-medium cursor-pointer"
            style={{
              height: 'max(42px, calc(58 * var(--u)))',
              paddingLeft: 'calc(32 * var(--u))',
              paddingRight: 'calc(32 * var(--u))',
              fontSize: 'max(13px, calc(18 * var(--u)))',
              gap: '0.65em',
            }}
          >
            <span>{added ? 'Bottle set' : 'Add bottle'}</span>
            <span aria-hidden="true">—</span>
            <span className="tabular-nums">{item.priceDisplay}</span>
          </button>
          {onSpray && (
            <button
              type="button"
              onClick={() => onSpray(item)}
              className="rounded-full border flex items-center gap-2 font-medium cursor-pointer transition-colors hover:bg-[#f6ead9]/15"
              style={{
                height: 'max(42px, calc(58 * var(--u)))',
                paddingLeft: 'calc(22 * var(--u))',
                paddingRight: 'calc(22 * var(--u))',
                borderColor: 'rgba(246, 234, 217, 0.3)',
                fontSize: 'max(12.5px, calc(16 * var(--u)))',
              }}
            >
              <Wind size={16} strokeWidth={1.5} />
              <span>Spray</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   SECTION 8: LE MONDE SUR MESURE BY MORREALE PARIS
   ========================================================================= */
interface MorrealeProps extends SharedMotionProps {
  selectedFinish: MorrealeVesselFinish;
  onSelectFinish: (finish: MorrealeVesselFinish) => void;
}

export function SectionMorreale({
  isUpright,
  isActive,
  reducedMotion,
  selectedFinish,
  onSelectFinish,
  onAdd,
  onOpenCart,
  onSpray,
}: MorrealeProps) {
  const item = FRAGRANCES['morreale-paris'];
  const [added, setAdded] = useState(false);
  const { tilt, onPointerMove, onPointerLeave } = useTilt3D(7, reducedMotion);

  const handleAdd = () => {
    onAdd(item, selectedFinish.label);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  if (isUpright) {
    return (
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute"
          style={{
            left: 'calc(50% - 171 * var(--u))',
            width: 'calc(342 * var(--u))',
            top: 'calc(50% + 26 * var(--u))',
            pointerEvents: isActive ? 'auto' : 'none',
          }}
        >
          <p
            className="opacity-70 mb-[4px]"
            style={{ fontSize: 'max(11px, calc(12 * var(--u)))' }}
          >
            Morreale Paris · Bespoke Reserve
          </p>
          <h2
            className="font-display leading-[0.96] tracking-[-0.048em]"
            style={{ fontSize: 'calc(34 * var(--u))' }}
          >
            Le Monde sur Mesure
          </h2>

          <div className="flex gap-2 mt-[12px]">
            {MORREALE_FINISHES.map((fin) => {
              const active = fin.id === selectedFinish.id;
              return (
                <button
                  key={fin.id}
                  type="button"
                  onClick={() => onSelectFinish(fin)}
                  className="flex-1 py-2 px-2 rounded-full border font-medium cursor-pointer transition-colors"
                  style={{
                    fontSize: 'max(11px, calc(12 * var(--u)))',
                    backgroundColor: active ? '#f6ead9' : 'transparent',
                    color: active ? '#5e0b26' : '#f6ead9',
                    borderColor: 'rgba(246, 234, 217, 0.3)',
                  }}
                >
                  {fin.label.split(' ')[0]}
                </button>
              );
            })}
          </div>

          <p
            className="mt-[10px] leading-[1.4] opacity-85"
            style={{ fontSize: 'max(12px, calc(13 * var(--u)))' }}
          >
            {selectedFinish.subtitle}.
          </p>

          <div className="flex gap-2 mt-[14px]">
            <button
              type="button"
              onClick={handleAdd}
              className="pill-action flex-1 rounded-full flex items-center justify-center font-medium cursor-pointer"
              style={{
                height: 'max(42px, calc(48 * var(--u)))',
                fontSize: 'max(13px, calc(15 * var(--u)))',
                gap: '0.6em',
              }}
            >
              <span>{added ? 'Reserve set' : 'Add reserve'}</span>
              <span aria-hidden="true">—</span>
              <span className="tabular-nums">{item.priceDisplay}</span>
            </button>
            {onSpray && (
              <button
                type="button"
                onClick={() => onSpray(item)}
                aria-label="Spray Morreale Paris"
                className="rounded-full border px-4 flex items-center justify-center cursor-pointer hover:bg-[#f6ead9]/15"
                style={{ borderColor: 'rgba(246, 234, 217, 0.3)' }}
              >
                <Wind size={18} strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="absolute inset-0 perspective-stage"
      style={{ pointerEvents: isActive ? 'auto' : 'none' }}
    >
      <div
        className="absolute pointer-events-none preserve-3d float-3d-subtle"
        style={{
          left: 'calc(50% - 546 * var(--u))',
          top: 'calc(50% - 270 * var(--u))',
          width: 'calc(460 * var(--u))',
          height: 'calc(560 * var(--u))',
          transform: `rotateX(${tilt.rx * 0.7}deg) rotateY(${tilt.ry * 0.7}deg)`,
          transition: 'transform 0.3s ease-out',
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            border: '1px solid rgba(232, 188, 108, 0.42)',
            transform: 'translateZ(-40px)',
          }}
        />
        <div
          className="absolute inset-[18px]"
          style={{
            border: '1px solid rgba(246, 234, 217, 0.24)',
            transform: 'translateZ(-15px)',
          }}
        />
      </div>

      <div
        className="absolute preserve-3d"
        style={{
          left: 'calc(50% - 10 * var(--u))',
          top: '50%',
          width: 'calc(640 * var(--u))',
          pointerEvents: isActive ? 'auto' : 'none',
          transform: `translateY(-50%) rotateX(${tilt.rx * 0.35}deg) rotateY(${tilt.ry * 0.35}deg)`,
          transition: 'transform 0.22s ease-out',
        }}
      >
        <div className="flex items-start gap-[calc(26*var(--u))]">
          <StudioPhotoFrame
            item={item}
            className="rounded-[calc(12*var(--u))] shrink-0"
            style={{
              width: 'calc(180 * var(--u))',
              height: 'calc(238 * var(--u))',
              boxShadow: '0 24px 48px rgba(18, 4, 14, 0.5)',
              transform: 'translateZ(24px)',
            }}
          />

          <div className="min-w-0 flex-1">
            <p
              className="opacity-70 mb-[calc(10*var(--u))]"
              style={{ fontSize: 'max(12px, calc(15 * var(--u)))' }}
            >
              Morreale Paris · Haute Parfumerie
            </p>
            <h2
              className="font-display leading-[0.96] tracking-[-0.052em]"
              style={{ fontSize: 'calc(64 * var(--u))' }}
            >
              Le Monde sur Mesure
            </h2>
            <p
              className="mt-[calc(14*var(--u))] leading-[1.46] opacity-90"
              style={{ fontSize: 'max(12.5px, calc(17.5 * var(--u)))' }}
            >
              {item.summary}
            </p>
          </div>
        </div>

        <div className="mt-[calc(26*var(--u))]">
          <p
            className="opacity-65 mb-[calc(10*var(--u))]"
            style={{ fontSize: 'max(11.5px, calc(14 * var(--u)))' }}
          >
            Select live bottle finish
          </p>
          <div className="grid grid-cols-3 gap-[calc(12*var(--u))]">
            {MORREALE_FINISHES.map((fin) => {
              const active = fin.id === selectedFinish.id;
              return (
                <button
                  key={fin.id}
                  type="button"
                  onClick={() => onSelectFinish(fin)}
                  className="text-left cursor-pointer border rounded-[calc(10*var(--u))] transition-all"
                  style={{
                    padding: 'calc(13 * var(--u)) calc(15 * var(--u))',
                    backgroundColor: active
                      ? '#f6ead9'
                      : 'rgba(64, 16, 44, 0.56)',
                    color: active ? '#5e0b26' : '#f6ead9',
                    borderColor: active
                      ? '#f6ead9'
                      : 'rgba(246, 234, 217, 0.24)',
                  }}
                >
                  <p
                    className="font-medium leading-tight"
                    style={{ fontSize: 'max(12px, calc(16 * var(--u)))' }}
                  >
                    {fin.label}
                  </p>
                </button>
              );
            })}
          </div>
          <p
            className="mt-[calc(10*var(--u))] opacity-75"
            style={{ fontSize: 'max(11.5px, calc(15 * var(--u)))' }}
          >
            {selectedFinish.subtitle}
          </p>
        </div>

        <div className="mt-[calc(26*var(--u))] flex items-center gap-[calc(16*var(--u))]">
          <button
            type="button"
            onClick={handleAdd}
            className="pill-action rounded-full flex items-center justify-center font-medium cursor-pointer"
            style={{
              height: 'max(42px, calc(56 * var(--u)))',
              paddingLeft: 'calc(30 * var(--u))',
              paddingRight: 'calc(30 * var(--u))',
              fontSize: 'max(13px, calc(17.5 * var(--u)))',
              gap: '0.65em',
            }}
          >
            <span>{added ? 'Reserve set' : 'Add reserve'}</span>
            <span aria-hidden="true">—</span>
            <span className="tabular-nums">{item.priceDisplay}</span>
          </button>
          {onSpray && (
            <button
              type="button"
              onClick={() => onSpray(item)}
              className="rounded-full border flex items-center gap-2 font-medium cursor-pointer transition-colors hover:bg-[#f6ead9]/15"
              style={{
                height: 'max(42px, calc(56 * var(--u)))',
                paddingLeft: 'calc(20 * var(--u))',
                paddingRight: 'calc(20 * var(--u))',
                borderColor: 'rgba(246, 234, 217, 0.3)',
                fontSize: 'max(12px, calc(15.5 * var(--u)))',
              }}
            >
              <Wind size={16} strokeWidth={1.5} />
              <span>Spray</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenCart}
            className="nav-link font-medium ml-2"
            style={{ fontSize: 'max(13px, calc(17 * var(--u)))' }}
          >
            Review bag
          </button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   SECTION 9: THE COMPLETE VAULT — All 16 Unique Perfumes
   ========================================================================= */
interface VaultProps extends SharedMotionProps {
  activeVaultId: string;
  onSelectVaultPerfume: (item: FragranceItem, triggerSpray: boolean) => void;
}

const CATEGORIES: ('All' | OlfactoryCategory)[] = [
  'All',
  'Oud & Amber',
  'Floral & Rose',
  'Fresh & Woody',
];

export function SectionCollectionVault({
  isUpright,
  isActive,
  onAdd,
  activeVaultId,
  onSelectVaultPerfume,
}: VaultProps) {
  const [filter, setFilter] = useState<'All' | OlfactoryCategory>('All');
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const visibleItems =
    filter === 'All'
      ? FRAGRANCE_LIST
      : FRAGRANCE_LIST.filter((f) => f.category === filter);

  const handleQuickAdd = (item: FragranceItem) => {
    onAdd(item);
    setRecentlyAddedId(item.id);
    window.setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === item.id ? null : prev));
    }, 1200);
  };

  return (
    <div
      className="absolute inset-0"
      style={{ pointerEvents: isActive ? 'auto' : 'none' }}
    >
      <div
        className="absolute flex flex-col"
        style={
          isUpright
            ? {
                left: '16px',
                right: '16px',
                top: 'calc(max(52px, calc(58 * var(--u))) + 112px)',
                bottom: 'calc(max(42px, calc(42 * var(--u))) + 38px)',
              }
            : {
                left: 'calc(50% - 216 * var(--u))',
                right: 'calc(72 * var(--u))',
                top: 'calc(max(52px, calc(96 * var(--u))) + 12px)',
                bottom: 'calc(112 * var(--u))',
              }
        }
      >
        <div
          className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b shrink-0"
          style={{ borderColor: 'rgba(246, 234, 217, 0.22)' }}
        >
          <div>
            <p className="text-[12px] opacity-65 mb-0.5">
              16 unique fragrances · Click any perfume to preview live &amp; fall its ingredient
            </p>
            <h2
              className="font-display leading-none tracking-[-0.045em]"
              style={{ fontSize: isUpright ? '30px' : 'calc(44 * var(--u))' }}
            >
              The Vault ({FRAGRANCE_LIST.length})
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = filter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className="px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer border transition-colors whitespace-nowrap"
                  style={{
                    backgroundColor: active ? '#f6ead9' : 'rgba(64, 16, 44, 0.48)',
                    color: active ? '#5e0b26' : '#f6ead9',
                    borderColor: active ? '#f6ead9' : 'rgba(246, 234, 217, 0.22)',
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div
          onWheel={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          className="flex-1 drawer-scroll pt-4 pr-2"
        >
          <div
            className="grid gap-3.5"
            style={{
              gridTemplateColumns: isUpright
                ? 'repeat(2, minmax(0, 1fr))'
                : 'repeat(3, minmax(0, 1fr))',
            }}
          >
            {visibleItems.map((frag) => {
              const isSelected = frag.id === activeVaultId;
              const isAdded = recentlyAddedId === frag.id;

              return (
                <div
                  key={frag.id}
                  onClick={() => onSelectVaultPerfume(frag, false)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectVaultPerfume(frag, false);
                    }
                  }}
                  className="group rounded-[14px] overflow-hidden border flex flex-col justify-between cursor-pointer transition-all duration-300 hover:-translate-y-0.5"
                  style={{
                    backgroundColor: isSelected
                      ? 'rgba(104, 28, 68, 0.78)'
                      : 'rgba(54, 14, 38, 0.6)',
                    borderColor: isSelected
                      ? '#f6ead9'
                      : 'rgba(246, 234, 217, 0.18)',
                    backdropFilter: 'blur(10px)',
                  }}
                >
                  <div className="relative h-[138px] w-full overflow-hidden">
                    {frag.image ? (
                      <img
                        src={frag.image}
                        alt={`${frag.house} ${frag.name}`}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <UniqueBottleArt item={frag} />
                    )}
                  </div>

                  <div className="p-3 flex flex-col flex-1 justify-between">
                    <div>
                      <p className="text-[10.5px] opacity-65 truncate">
                        {frag.house} · {frag.volume}
                      </p>
                      <h3 className="font-display text-[17px] leading-[1.08] tracking-[-0.03em] mt-0.5 truncate">
                        {frag.name}
                      </h3>
                      <p className="text-[11px] opacity-70 mt-1 line-clamp-1">
                        {frag.ingredientLabel}
                      </p>
                    </div>

                    <div
                      className="flex items-center justify-between gap-2 mt-3 pt-2 border-t"
                      style={{ borderColor: 'rgba(246, 234, 217, 0.16)' }}
                    >
                      <span className="text-[13px] font-medium tabular-nums">
                        {frag.priceDisplay}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          title={`Spray ${frag.name}`}
                          aria-label={`Spray ${frag.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectVaultPerfume(frag, true);
                          }}
                          className="w-7 h-7 rounded-full border flex items-center justify-center cursor-pointer transition-colors hover:bg-[#f6ead9]/15"
                          style={{ borderColor: 'rgba(246, 234, 217, 0.28)' }}
                        >
                          <Wind size={13} strokeWidth={1.6} />
                        </button>
                        <button
                          type="button"
                          title={`Add ${frag.name}`}
                          aria-label={`Add ${frag.name} to bag`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleQuickAdd(frag);
                          }}
                          className="h-7 px-2.5 rounded-full bg-[#f6ead9] text-[#5e0b26] text-[11px] font-medium flex items-center gap-1 cursor-pointer hover:bg-[#fff4e4] transition-colors"
                        >
                          {isAdded ? (
                            <>
                              <Check size={12} strokeWidth={2} />
                              <span>Set</span>
                            </>
                          ) : (
                            <>
                              <Plus size={12} strokeWidth={2} />
                              <span>Add</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
