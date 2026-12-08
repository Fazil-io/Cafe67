import React from 'react';
import { ShoppingBag, ChevronRight, Receipt, Smartphone } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function ItemNotch({ onOpenCart, onOpenActiveBill, onOpenUpiModal }) {
  const { totalItemCount, grandTotal, hasActiveSession, activeOrder, dietaryStats } = useCart();

  if (totalItemCount === 0 && !hasActiveSession) return null;

  const handleBarClick = () => {
    if (totalItemCount > 0 && onOpenCart) {
      onOpenCart();
    } else if (onOpenActiveBill) {
      onOpenActiveBill();
    }
  };

  return (
    <div className="fixed bottom-4 inset-x-0 z-40 max-w-lg mx-auto px-4 pointer-events-none transition-all duration-300">
      <div
        onClick={handleBarClick}
        className="pointer-events-auto bg-[#1F1E1D] text-white rounded-2xl p-3 shadow-[0_16px_38px_rgba(31,30,29,0.28)] border border-[#3B3834] flex items-center justify-between gap-2.5 cursor-pointer hover:border-[#D97757] transition-all active:scale-[0.99] select-none"
      >
        {/* Left Info */}
        <div className="flex items-center gap-3 pl-1 min-w-0">
          {totalItemCount > 0 ? (
            <>
              <div className="relative w-10 h-10 rounded-xl bg-[#D97757] text-white font-bold flex items-center justify-center text-sm shrink-0">
                <ShoppingBag className="w-5 h-5 stroke-[2.25]" />
                <span className="absolute -top-1.5 -right-1.5 bg-[#FAF7F2] text-[#1F1E1D] text-[10px] font-extrabold w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#1F1E1D]">
                  {totalItemCount}
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold leading-tight">
                  <span className="uppercase tracking-wider text-[#F0B29C] font-bold">
                    {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'} selected
                  </span>
                  {(dietaryStats?.vegCount > 0 || dietaryStats?.nonVegCount > 0) && (
                    <span className="text-[10px] font-medium text-[#B8B0A6] truncate">
                      ({dietaryStats.vegCount > 0 ? `${dietaryStats.vegCount} Veg` : ''}
                      {dietaryStats.vegCount > 0 && dietaryStats.nonVegCount > 0 ? ', ' : ''}
                      {dietaryStats.nonVegCount > 0 ? `${dietaryStats.nonVegCount} Non-Veg` : ''})
                    </span>
                  )}
                </div>
                <p className="text-base font-extrabold text-white tracking-tight leading-none mt-1 font-mono-num">
                  ₹{Number(grandTotal || 0).toFixed(2)}
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="w-10 h-10 rounded-xl bg-[#1F7A4C]/25 text-[#5FD195] flex items-center justify-center border border-[#1F7A4C]/40 shrink-0">
                <Receipt className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-[#7CE0AA] font-bold leading-tight flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#5FD195] animate-pulse" />
                  <span>Active Table Bill</span>
                </p>
                <p className="text-base font-extrabold text-white tracking-tight leading-none mt-1 truncate font-mono-num">
                  ₹{parseFloat(activeOrder?.total || activeOrder?.total_amount || 0).toFixed(2)}
                  <span className="text-[11px] text-[#B8B0A6] font-sans font-normal ml-1.5">
                    ({activeOrder?.status === 'PENDING' ? 'Sent to Kitchen' : activeOrder?.status || 'Active'})
                  </span>
                </p>
              </div>
            </>
          )}
        </div>

        {/* Right Actions */}
        {totalItemCount > 0 ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onOpenCart) onOpenCart();
            }}
            className="flex items-center gap-1.5 bg-[#D97757] hover:bg-[#C46343] active:scale-95 text-white font-bold px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-all cursor-pointer shrink-0 shadow-sm"
          >
            <span>View Order</span>
            <ChevronRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        ) : (
          <div className="flex items-center gap-1.5 shrink-0">
            {onOpenUpiModal && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenUpiModal({
                    amount: parseFloat(activeOrder?.total || activeOrder?.total_amount || 0),
                    orderId: activeOrder?.id
                  });
                }}
                className="flex items-center gap-1 bg-[#1F7A4C] hover:bg-[#19653E] active:scale-95 text-white font-bold px-3 py-2 rounded-xl text-xs transition-all cursor-pointer"
                title="Pay Bill via UPI"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Pay UPI</span>
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onOpenActiveBill) onOpenActiveBill();
              }}
              className="flex items-center gap-1 bg-[#D97757] hover:bg-[#C46343] active:scale-95 text-white font-bold px-3.5 py-2 rounded-xl text-xs transition-all cursor-pointer"
            >
              <span>View Bill</span>
              <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
