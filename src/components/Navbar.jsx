import React from 'react';
import { Link } from 'react-router-dom';
import { BellRing, Receipt, MapPin, ShoppingBag, QrCode } from 'lucide-react';
import Cafe67Logo from './Cafe67Logo';
import { isParcelTable, formatTableLabel } from '../utils/tableDisplay';

const CAFE67_MAPS_URL = 'https://maps.app.goo.gl/9vEo7HJGRPPqERF29';

export default function Navbar({
  tableNumber,
  orderType = '',
  sessionLabel,
  customerName,
  hasActiveSession = false,
  cartItemCount = 0,
  onViewBill,
  onCallWaiter,
  onOpenCart,
}) {
  const hasTableInfo = tableNumber !== undefined && tableNumber !== null && tableNumber !== '';
  const parcelMode = isParcelTable(tableNumber, orderType);

  return (
    <header className="sticky top-0 z-40 bg-[#F7F8F1]/94 backdrop-blur-xl border-b border-[#DCE4D3] transition-all">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-2.5">
        {/* Left: Jungle Cafe 67 Brand + Active Table Pill */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <Cafe67Logo size="sm" />

          {(hasTableInfo || parcelMode) && (
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold shrink-0 ${
                parcelMode
                  ? 'bg-[#FEF6E4] border-[#F2D8A7] text-[#8F5B12]'
                  : 'bg-[#EAF3E6] border-[#BDD4B5] text-[#2D5A27]'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-[#2D5A27] animate-pulse" />
              <span className="font-mono-num font-bold">
                {parcelMode ? 'Parcel' : formatTableLabel(tableNumber)}
              </span>
              {sessionLabel && (
                <span className="hidden md:inline font-normal text-[#5C564E]">&bull; {sessionLabel}</span>
              )}
              {customerName && (
                <span className="hidden lg:inline font-medium text-[#2B1E16]">({customerName})</span>
              )}
            </div>
          )}
        </div>

        {/* Right: Easy Noticeable Options */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Table QR Standees Hub */}
          <Link
            to="/tables"
            title="View & Scan All Table QR Codes"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#2D5A27] bg-[#EAF3E6] hover:bg-[#DCEBD7] border border-[#BDD4B5] transition active:scale-95"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Table QRs</span>
          </Link>

          {/* Shop Location / Google Maps */}
          <a
            href={CAFE67_MAPS_URL}
            target="_blank"
            rel="noreferrer"
            title="Open Jungle Cafe 67 on Google Maps"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#5C564E] hover:text-[#2B1E16] bg-white hover:bg-[#EEF3E7] border border-[#DCE4D3] transition active:scale-95"
          >
            <MapPin className="w-3.5 h-3.5 text-[#D96B43]" />
            <span>Directions</span>
          </a>

          {/* Call Staff */}
          {onCallWaiter && (
            <button
              type="button"
              onClick={onCallWaiter}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#2B1E16] bg-white hover:bg-[#FDF0EB] hover:border-[#D96B43]/50 transition active:scale-95 border border-[#DCE4D3] cursor-pointer shadow-2xs"
            >
              <BellRing className="w-3.5 h-3.5 text-[#D96B43]" />
              <span>Call Staff</span>
            </button>
          )}

          {/* Active Bill */}
          {hasActiveSession && onViewBill && cartItemCount === 0 && (
            <button
              type="button"
              onClick={onViewBill}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#2D5A27] bg-[#EAF3E6] hover:bg-[#DCEBD7] transition active:scale-95 border border-[#BDD4B5] cursor-pointer"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>My Bill</span>
            </button>
          )}

          {/* Cart CTA */}
          {cartItemCount > 0 && onOpenCart && (
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#D96B43] hover:bg-[#C25832] text-white transition active:scale-95 shadow-sm cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 stroke-[2.25]" />
              <span>Cart ({cartItemCount})</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
