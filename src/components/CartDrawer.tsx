import { useState } from 'react';
import { Minus, Plus, X, Check } from 'lucide-react';
import { FragranceItem } from '../data/fragrances';

export interface CartEntry {
  item: FragranceItem;
  qty: number;
  variant?: string;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  entries: CartEntry[];
  onUpdateQty: (id: string, variant: string | undefined, delta: number) => void;
  onRemove: (id: string, variant: string | undefined) => void;
  onClear: () => void;
  isNight: boolean;
}

export function CartDrawer({
  open,
  onClose,
  entries,
  onUpdateQty,
  onRemove,
  onClear,
  isNight,
}: CartDrawerProps) {
  const [ordered, setOrdered] = useState(false);

  const subtotal = entries.reduce((acc, e) => acc + e.item.price * e.qty, 0);

  const handleCheckout = () => {
    setOrdered(true);
    setTimeout(() => {
      onClear();
    }, 300);
  };

  const handleClose = () => {
    setOrdered(false);
    onClose();
  };

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={handleClose}
        aria-hidden={!open}
        style={{
          opacity: open ? 1 : 0,
          pointerEvents: open ? 'auto' : 'none',
          transition: 'opacity 0.28s ease',
        }}
        className="fixed inset-0 z-50 bg-[#2b0916]/35 backdrop-blur-[2px]"
      />

      {/* Drawer panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
        style={{
          transform: open ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.38s cubic-bezier(0.32, 0.08, 0.24, 1)',
          backgroundColor: isNight ? '#3d122d' : '#f4ece2',
          color: isNight ? '#f6ead9' : '#5e0b26',
          borderLeft: isNight
            ? '1px solid rgba(246, 234, 217, 0.18)'
            : '1px solid rgba(94, 11, 38, 0.2)',
        }}
        className="fixed top-0 right-0 bottom-0 z-[55] w-full max-w-[420px] flex flex-col"
      >
        {/* Header */}
        <div
          style={{
            borderBottom: isNight
              ? '1px solid rgba(246, 234, 217, 0.18)'
              : '1px solid rgba(94, 11, 38, 0.2)',
          }}
          className="flex items-center justify-between px-7 py-6"
        >
          <h2 className="font-display text-[32px] leading-none tracking-[-0.04em]">
            Your bag
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bag"
            className="w-10 h-10 flex items-center justify-center rounded-full cursor-pointer transition-opacity hover:opacity-70"
          >
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 drawer-scroll px-7 py-6">
          {ordered ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div
                style={{
                  borderColor: isNight
                    ? 'rgba(246, 234, 217, 0.35)'
                    : 'rgba(94, 11, 38, 0.3)',
                }}
                className="w-14 h-14 rounded-full border flex items-center justify-center mb-6"
              >
                <Check size={24} strokeWidth={1.5} />
              </div>
              <h3 className="font-display text-[30px] leading-tight tracking-[-0.04em] mb-3">
                Reservation noted
              </h3>
              <p className="text-[15px] leading-relaxed opacity-75 max-w-[280px] mb-8">
                Your fragrance selection has been prepared locally. Continue exploring the stage anytime.
              </p>
              <button
                type="button"
                onClick={handleClose}
                style={{
                  backgroundColor: isNight ? '#f6ead9' : '#5e0b26',
                  color: isNight ? '#5e0b26' : '#f6ead9',
                }}
                className="h-12 px-8 rounded-full text-[15px] font-medium cursor-pointer transition-opacity hover:opacity-90"
              >
                Return to stage
              </button>
            </div>
          ) : entries.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <p className="font-display text-[28px] tracking-[-0.04em] mb-2">
                Nothing added yet
              </p>
              <p className="text-[15px] opacity-70 max-w-[250px] leading-relaxed">
                Select Isolvie Iris or any maison bottle from the collection to place it here.
              </p>
            </div>
          ) : (
            <div className="flex flex-col">
              {entries.map((entry) => {
                const key = `${entry.item.id}::${entry.variant ?? ''}`;
                return (
                  <div
                    key={key}
                    style={{
                      borderBottom: isNight
                        ? '1px solid rgba(246, 234, 217, 0.16)'
                        : '1px solid rgba(94, 11, 38, 0.18)',
                    }}
                    className="py-5 first:pt-1"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[12px] tracking-[0.04em] opacity-65 mb-1">
                          {entry.item.house} · {entry.item.volume}
                        </p>
                        <h3 className="font-display text-[24px] leading-tight tracking-[-0.03em]">
                          {entry.item.name}
                        </h3>
                        {entry.variant && (
                          <p className="text-[13px] opacity-70 mt-1">
                            Finish: {entry.variant}
                          </p>
                        )}
                      </div>
                      <p className="text-[16px] font-medium tabular-nums shrink-0 mt-1">
                        ${(entry.item.price * entry.qty).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex items-center justify-between mt-4">
                      <div
                        style={{
                          borderColor: isNight
                            ? 'rgba(246, 234, 217, 0.28)'
                            : 'rgba(94, 11, 38, 0.25)',
                        }}
                        className="inline-flex items-center border rounded-full h-8 px-1 gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.item.id, entry.variant, -1)}
                          aria-label={`Decrease ${entry.item.name} quantity`}
                          className="w-6 h-6 flex items-center justify-center rounded-full cursor-pointer hover:opacity-70"
                        >
                          <Minus size={13} strokeWidth={1.6} />
                        </button>
                        <span className="text-[13px] font-medium tabular-nums min-w-[16px] text-center">
                          {entry.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.item.id, entry.variant, 1)}
                          aria-label={`Increase ${entry.item.name} quantity`}
                          className="w-6 h-6 flex items-center justify-center rounded-full cursor-pointer hover:opacity-70"
                        >
                          <Plus size={13} strokeWidth={1.6} />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemove(entry.item.id, entry.variant)}
                        className="text-[13px] opacity-65 underline underline-offset-4 cursor-pointer hover:opacity-100"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {!ordered && entries.length > 0 && (
          <div
            style={{
              borderTop: isNight
                ? '1px solid rgba(246, 234, 217, 0.18)'
                : '1px solid rgba(94, 11, 38, 0.2)',
            }}
            className="px-7 py-6"
          >
            <div className="flex items-baseline justify-between mb-5">
              <span className="text-[14px] opacity-70">Subtotal</span>
              <span className="font-display text-[28px] tracking-[-0.03em] tabular-nums">
                ${subtotal.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCheckout}
              style={{
                backgroundColor: isNight ? '#f6ead9' : '#5e0b26',
                color: isNight ? '#5e0b26' : '#f6ead9',
              }}
              className="w-full h-13 rounded-full text-[16px] font-medium cursor-pointer transition-opacity hover:opacity-90"
            >
              Reserve selection
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
