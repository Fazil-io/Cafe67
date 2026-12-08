import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  QrCode,
  Printer,
  ExternalLink,
  Copy,
  Check,
  MapPin,
  ArrowLeft,
  RefreshCw,
  ShoppingBag,
  UtensilsCrossed
} from 'lucide-react';
import Cafe67Logo from '../components/Cafe67Logo';
import SafeQRCode from '../components/SafeQRCode';
import { api } from '../api';

const RESTAURANT_ID = 'db4ed920-3d20-420a-9f54-99d3c0b48a08';
const CAFE67_MAPS_URL = 'https://maps.app.goo.gl/9vEo7HJGRPPqERF29';

export default function TableQrShowcasePage() {
  const [tables, setTables] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedId, setCopiedId] = useState('');
  const [filterMode, setFilterMode] = useState('ALL'); // 'ALL' | 'DINE_IN' | 'PARCEL'

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      try {
        const res = await api.getBulkTableQrs(RESTAURANT_ID);
        if (!cancelled) {
          setTables(Array.isArray(res?.tables) ? res.tables : []);
        }
      } catch (err) {
        console.warn('Could not fetch bulk QR tables, falling back to local 1-15:', err.message);
        if (!cancelled) {
          const origin = window.location.origin;
          const fallback = [
            {
              id: 'a1000000-0000-0000-0000-000000000000',
              number: 0,
              isParcel: true,
              label: 'Parcel / Takeaway',
              orderUrl: `${origin}/customer-menu?tableNumber=0&orderType=PARCEL`,
            },
            ...Array.from({ length: 15 }, (_, idx) => {
              const num = idx + 1;
              return {
                id: `table-${num}`,
                number: num,
                isParcel: false,
                label: `Table #${num}`,
                orderUrl: `${origin}/customer-menu?tableNumber=${num}`,
              };
            }),
          ];
          setTables(fallback);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';

  const getRelativeMenuPath = (tbl) => {
    if (tbl.isParcel || Number(tbl.number) === 0) {
      return `/customer-menu?tableNumber=0&orderType=PARCEL`;
    }
    return `/customer-menu?tableNumber=${tbl.number}`;
  };

  const getFullQrUrl = (tbl) => {
    if (tbl.isParcel || Number(tbl.number) === 0) {
      return `${origin}/customer-menu?tableId=${encodeURIComponent(tbl.id)}&tableNumber=0&orderType=PARCEL`;
    }
    return `${origin}/customer-menu?tableId=${encodeURIComponent(tbl.id)}&tableNumber=${tbl.number}`;
  };

  const handleCopy = (tbl) => {
    const url = getFullQrUrl(tbl);
    navigator.clipboard.writeText(url);
    setCopiedId(tbl.id);
    setTimeout(() => setCopiedId(''), 1800);
  };

  const visibleTables = tables.filter((t) => {
    const isParcel = Boolean(t.isParcel) || Number(t.number) === 0;
    if (filterMode === 'DINE_IN') return !isParcel;
    if (filterMode === 'PARCEL') return isParcel;
    return true;
  });

  return (
    <div className="min-h-screen claude-canvas text-[#2B1E16] pb-16">
      {/* Top Header (Hidden when printing) */}
      <header className="sticky top-0 z-30 bg-[#F7F8F1]/94 backdrop-blur-xl border-b border-[#DCE4D3] print:hidden">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/customer-menu?tableNumber=1"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-[#EEF3E7] border border-[#DCE4D3] text-xs font-semibold text-[#2B1E16] transition"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#2D5A27]" />
              <span>Back to Menu</span>
            </Link>
            <Cafe67Logo size="sm" />
          </div>

          <div className="flex items-center gap-2">
            <a
              href={CAFE67_MAPS_URL}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-[#EEF3E7] border border-[#DCE4D3] text-xs font-semibold text-[#5C564E]"
            >
              <MapPin className="w-3.5 h-3.5 text-[#D96B43]" />
              <span>Eachanari, Coimbatore</span>
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2D5A27] hover:bg-[#23471E] text-white text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print All Standees</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
        {/* Intro Banner */}
        <div className="claude-card rounded-3xl p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 print:hidden">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EAF3E6] border border-[#BDD4B5] text-[11px] font-bold text-[#2D5A27]">
              <QrCode className="w-3.5 h-3.5" />
              <span>Table QR Ordering Standees</span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#2B1E16]">
              Scan Any Table QR to Order at <span className="text-[#2D5A27]">Jungle</span>{' '}
              <span className="text-[#D96B43]">Cafe 67</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#5C564E] max-w-2xl leading-relaxed">
              Place each printed QR standee on its matching table. When guests scan a table QR, their menu automatically binds to that table number and sends orders straight to the kitchen.
            </p>
          </div>

          <div className="inline-flex p-1 bg-white rounded-xl border border-[#DCE4D3] gap-1 self-start md:self-center shrink-0">
            <button
              type="button"
              onClick={() => setFilterMode('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                filterMode === 'ALL' ? 'bg-[#2D5A27] text-white' : 'text-[#5C564E] hover:text-[#2B1E16]'
              }`}
            >
              All ({tables.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('DINE_IN')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                filterMode === 'DINE_IN' ? 'bg-[#2D5A27] text-white' : 'text-[#5C564E] hover:text-[#2B1E16]'
              }`}
            >
              Tables (1–15)
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('PARCEL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                filterMode === 'PARCEL' ? 'bg-[#D96B43] text-white' : 'text-[#5C564E] hover:text-[#2B1E16]'
              }`}
            >
              Parcel
            </button>
          </div>
        </div>

        {/* Table QR Cards Grid */}
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-[#5C564E]">
            <RefreshCw className="w-8 h-8 animate-spin text-[#2D5A27] mb-3" />
            <p className="text-sm font-bold text-[#2B1E16]">Generating Jungle Cafe 67 Table QR Standees...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 print:grid-cols-2 print:gap-4">
            {visibleTables.map((tbl) => {
              const isParcel = Boolean(tbl.isParcel) || Number(tbl.number) === 0;
              const qrUrl = getFullQrUrl(tbl);
              const relativePath = getRelativeMenuPath(tbl);
              const isCopied = copiedId === tbl.id;

              return (
                <div
                  key={tbl.id}
                  className="claude-card rounded-3xl p-5 flex flex-col items-center text-center justify-between space-y-4 break-inside-avoid border-2 border-[#DCE4D3] hover:border-[#2D5A27]/60 transition"
                >
                  {/* Top Standee Branding */}
                  <div className="w-full flex flex-col items-center space-y-2">
                    <Cafe67Logo size="md" showWordmark={false} />
                    <div>
                      <p className="font-editorial text-lg font-semibold text-[#2B1E16] leading-tight">
                        Jungle <span className="text-[#D96B43]">Cafe 67</span>
                      </p>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#2D5A27]">
                        Eachanari &bull; Coimbatore
                      </p>
                    </div>
                  </div>

                  {/* Bold Table Pill */}
                  <div
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider border ${
                      isParcel
                        ? 'bg-[#FEF6E4] text-[#8F5B12] border-[#F2D8A7]'
                        : 'bg-[#2D5A27] text-white border-[#2D5A27]'
                    }`}
                  >
                    {isParcel ? (
                      <ShoppingBag className="w-3.5 h-3.5" />
                    ) : (
                      <UtensilsCrossed className="w-3.5 h-3.5" />
                    )}
                    <span>{isParcel ? 'Parcel / Takeaway' : `Table #${tbl.number}`}</span>
                  </div>

                  {/* QR Code Frame */}
                  <div className="p-3 bg-white rounded-2xl border-2 border-[#DCE4D3] shadow-2xs">
                    <SafeQRCode value={qrUrl} size={160} level="M" />
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#2B1E16]">
                      Scan to Browse Menu &amp; Order
                    </p>
                    <p className="text-[10px] text-[#6B645B]">
                      Instant kitchen sync &bull; Easy UPI / Cash checkout
                    </p>
                  </div>

                  {/* Interactive Demo & Copy Controls (hidden when printing) */}
                  <div className="w-full pt-2 border-t border-[#E6ECE0] flex items-center gap-2 print:hidden">
                    <Link
                      to={relativePath}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#D96B43] hover:bg-[#C25832] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <span>Open Menu</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleCopy(tbl)}
                      className="py-2 px-3 rounded-xl bg-[#EEF3E7] hover:bg-[#DCEBD7] text-[#2D5A27] border border-[#BDD4B5] text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                      title="Copy Table QR URL"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Link</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
