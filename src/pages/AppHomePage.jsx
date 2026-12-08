import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  UtensilsCrossed,
  Printer,
  ChevronRight,
  Users,
  ChefHat,
  History,
  Flame,
  CheckCircle2,
  Smartphone,
  Sparkles,
  Share,
  X,
  QrCode,
  LayoutDashboard,
  MapPin
} from 'lucide-react';
import WaiterPosPage from './WaiterPosPage';
import Cafe67Logo from '../components/Cafe67Logo';
import { api } from '../api';

const RESTAURANT_ID = 'db4ed920-3d20-420a-9f54-99d3c0b48a08';
const SAVED_SECTION_KEY = 'cafe67_pos_device_section';
const CAFE67_MAPS_URL = 'https://maps.app.goo.gl/9vEo7HJGRPPqERF29';

export default function AppHomePage({ initialSection = null }) {
  const [activeSection, setActiveSection] = useState(() => {
    if (initialSection) return initialSection;
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(SAVED_SECTION_KEY);
      if (saved === 'ORDER_ONLY' || saved === 'BILLING_SUITE') return saved;
    }
    return null;
  });

  const [rememberChoice, setRememberChoice] = useState(() => {
    if (typeof window !== 'undefined') {
      return Boolean(localStorage.getItem(SAVED_SECTION_KEY));
    }
    return false;
  });

  const [liveStatus, setLiveStatus] = useState({ occupiedCount: 0, vacantCount: 16, totalTables: 16 });
  const [showMobileInstallTip, setShowMobileInstallTip] = useState(() => {
    if (typeof window === 'undefined') return false;
    const isNative = Boolean(window.Capacitor?.isNativePlatform?.());
    const isStandalone =
      window.navigator.standalone === true ||
      window.matchMedia?.('(display-mode: standalone)')?.matches;
    const isMobile = /Android|iPhone|iPad|iPod/i.test(window.navigator.userAgent || '');
    const dismissed = localStorage.getItem('cafe67_app_tip_dismissed') === '1';
    return isMobile && !isNative && !isStandalone && !dismissed;
  });

  useEffect(() => {
    if (initialSection) {
      setActiveSection(initialSection);
    }
  }, [initialSection]);

  useEffect(() => {
    if (activeSection !== null) return;
    let cancelled = false;
    const fetchSummary = async () => {
      try {
        const data = await api.getPosTableStatus(RESTAURANT_ID);
        if (!cancelled && data) {
          setLiveStatus({
            occupiedCount: data.occupiedCount || 0,
            vacantCount: data.vacantCount || 0,
            totalTables: data.totalTables || 16
          });
        }
      } catch {}
    };
    fetchSummary();
    const timer = setInterval(fetchSummary, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [activeSection]);

  const handleSelectSection = (section) => {
    if (rememberChoice) {
      localStorage.setItem(SAVED_SECTION_KEY, section);
    } else {
      localStorage.removeItem(SAVED_SECTION_KEY);
    }
    setActiveSection(section);
  };

  const handleSwitchSection = () => {
    localStorage.removeItem(SAVED_SECTION_KEY);
    setRememberChoice(false);
    setActiveSection(null);
  };

  if (activeSection === 'ORDER_ONLY' || activeSection === 'BILLING_SUITE') {
    return (
      <WaiterPosPage
        appSection={activeSection}
        onSwitchSection={handleSwitchSection}
      />
    );
  }

  return (
    <div className="min-h-screen claude-canvas text-[#2B1E16] flex flex-col justify-between font-sans pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      {/* Install as App Tip Banner */}
      {showMobileInstallTip && (
        <div className="bg-[#EAF3E6] border-b border-[#BDD4B5] px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#2D5A27]">
          <div className="flex items-center gap-2 min-w-0">
            <Share className="w-4 h-4 shrink-0" />
            <p className="truncate sm:whitespace-normal">
              <span className="font-bold">Install App:</span> Tap browser menu &rarr;{' '}
              <span className="font-bold">Add to Home Screen</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              localStorage.setItem('cafe67_app_tip_dismissed', '1');
              setShowMobileInstallTip(false);
            }}
            className="p-1 rounded-lg text-[#2D5A27] hover:bg-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Centered Launcher */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-10 max-w-5xl w-full mx-auto space-y-7">
        {/* Brand Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center gap-3 claude-card px-5 py-3 rounded-3xl">
            <Cafe67Logo size="md" showLocation={true} />
          </div>

          <h1 className="text-2xl sm:text-4xl font-editorial font-semibold text-[#2B1E16] tracking-tight">
            Jungle <span className="text-[#D96B43]">Cafe 67</span> Workspace
          </h1>
          <p className="text-xs sm:text-sm text-[#5C564E] max-w-lg mx-auto leading-relaxed">
            Choose your station — launch floor <strong className="text-[#2D5A27]">Order Taking</strong>, cashier <strong className="text-[#D96B43]">Billing &amp; Ops</strong>, or jump straight to QR menus &amp; portals.
          </p>

          {/* Live Floor Status Pill */}
          <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-white border border-[#DCE4D3] text-xs font-bold shadow-2xs">
            <span className="flex items-center gap-1.5 text-[#D96B43]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D96B43] animate-pulse" />
              <span>{liveStatus.occupiedCount} Active Tables</span>
            </span>
            <span className="text-[#DCE4D3]">&bull;</span>
            <span className="flex items-center gap-1.5 text-[#2D5A27]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2D5A27]" />
              <span>{liveStatus.vacantCount} Vacant</span>
            </span>
          </div>
        </div>

        {/* Easy Access Quick Portal Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full">
          <Link
            to="/customer-menu?tableNumber=1"
            className="claude-card p-3.5 rounded-2xl hover:border-[#2D5A27] transition flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-xl bg-[#EAF3E6] text-[#2D5A27] flex items-center justify-center shrink-0">
              <QrCode className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#2B1E16] truncate">Customer Menu</p>
              <p className="text-[11px] text-[#5C564E] truncate">Table #1 Demo</p>
            </div>
          </Link>

          <Link
            to="/tables"
            className="claude-card p-3.5 rounded-2xl hover:border-[#2D5A27] transition flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-xl bg-[#FEF6E4] text-[#9E6A13] flex items-center justify-center shrink-0">
              <QrCode className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#2B1E16] truncate">All Table QRs</p>
              <p className="text-[11px] text-[#5C564E] truncate">Tables 1–15</p>
            </div>
          </Link>

          <Link
            to="/kitchen"
            className="claude-card p-3.5 rounded-2xl hover:border-[#D96B43] transition flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-xl bg-[#FDF0EB] text-[#D96B43] flex items-center justify-center shrink-0">
              <ChefHat className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#2B1E16] truncate">Kitchen KDS</p>
              <p className="text-[11px] text-[#5C564E] truncate">Live Chef Board</p>
            </div>
          </Link>

          <Link
            to="/admin"
            className="claude-card p-3.5 rounded-2xl hover:border-[#2D5A27] transition flex items-center gap-2.5"
          >
            <div className="w-9 h-9 rounded-xl bg-[#3B281B] text-white flex items-center justify-center shrink-0">
              <LayoutDashboard className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#2B1E16] truncate">Admin Portal</p>
              <p className="text-[11px] text-[#5C564E] truncate">Cashier &amp; Stats</p>
            </div>
          </Link>
        </div>

        {/* TWO SEPARATE SECTION CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full">
          {/* SECTION 1: ORDER TAKING */}
          <button
            type="button"
            onClick={() => handleSelectSection('ORDER_ONLY')}
            className="group text-left claude-card bg-gradient-to-br from-[#EAF3E6]/75 to-[#FFFDF8] rounded-3xl border-2 border-[#BDD4B5] hover:border-[#2D5A27] p-6 sm:p-7 transition-all flex flex-col justify-between gap-6 cursor-pointer active:scale-[0.99]"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div className="w-13 h-13 rounded-2xl bg-[#2D5A27] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition">
                  <UtensilsCrossed className="w-6 h-6" />
                </div>
                <span className="px-3 py-1 rounded-full bg-white text-[#2D5A27] border border-[#BDD4B5] text-[11px] font-bold uppercase tracking-wider">
                  Section 1
                </span>
              </div>

              <div>
                <h2 className="text-2xl font-editorial font-semibold text-[#2B1E16] group-hover:text-[#2D5A27] transition">
                  Order Taking
                </h2>
                <p className="text-xs text-[#5C564E] mt-1">
                  Dedicated floor captain &amp; waiter ordering terminal — clean, fast, distraction-free.
                </p>
              </div>

              <ul className="space-y-2 text-xs text-[#2B1E16] pt-2 border-t border-[#DCE4D3]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#2D5A27] shrink-0" />
                  <span>Interactive Floor Map (Tables #1–15 + Parcel)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#2D5A27] shrink-0" />
                  <span>Separate Customer 1, 2, 3, 4 Ordering Sections</span>
                </li>
                <li className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#2D5A27] shrink-0" />
                  <span>Instant Dispatch directly to Kitchen &amp; Billing</span>
                </li>
              </ul>
            </div>

            <div className="w-full py-3.5 px-5 rounded-2xl bg-[#2D5A27] group-hover:bg-[#23471E] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-between shadow-sm transition">
              <span>Open Order Taking</span>
              <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition" />
            </div>
          </button>

          {/* SECTION 2: BILLING & MANAGEMENT */}
          <button
            type="button"
            onClick={() => handleSelectSection('BILLING_SUITE')}
            className="group text-left claude-card bg-gradient-to-br from-[#FDF0EB]/75 to-[#FFFDF8] rounded-3xl border-2 border-[#F0C3B2] hover:border-[#D96B43] p-6 sm:p-7 transition-all flex flex-col justify-between gap-6 cursor-pointer active:scale-[0.99]"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div className="w-13 h-13 rounded-2xl bg-[#D96B43] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition">
                  <Printer className="w-6 h-6" />
                </div>
                <div className="flex items-center gap-2">
                  {liveStatus.occupiedCount > 0 && (
                    <span className="px-2.5 py-1 rounded-full bg-[#B9382C] text-white text-[10px] font-bold uppercase">
                      {liveStatus.occupiedCount} Open Bills
                    </span>
                  )}
                  <span className="px-3 py-1 rounded-full bg-white text-[#B35536] border border-[#F0C3B2] text-[11px] font-bold uppercase tracking-wider">
                    Section 2
                  </span>
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-editorial font-semibold text-[#2B1E16] group-hover:text-[#B35536] transition">
                  Billing &amp; Management
                </h2>
                <p className="text-xs text-[#5C564E] mt-1">
                  Cashier counter, thermal receipts, bills archive, food manager, kitchen KDS &amp; admin dashboard.
                </p>
              </div>

              <ul className="space-y-2 text-xs text-[#2B1E16] pt-2 border-t border-[#F0C3B2]/60">
                <li className="flex items-center gap-2">
                  <Printer className="w-4 h-4 text-[#D96B43] shrink-0" />
                  <span>4 Separate Customer Bills &amp; 80mm/58mm Slips</span>
                </li>
                <li className="flex items-center gap-2">
                  <History className="w-4 h-4 text-[#D96B43] shrink-0" />
                  <span>Searchable Bills History &amp; CSV Export</span>
                </li>
                <li className="flex items-center gap-2">
                  <ChefHat className="w-4 h-4 text-[#D96B43] shrink-0" />
                  <span>Food Manager, Highest Sold &amp; Unsold Tracker</span>
                </li>
                <li className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-[#D96B43] shrink-0" />
                  <span>Live Kitchen Display (KDS) &amp; Admin Analytics</span>
                </li>
              </ul>
            </div>

            <div className="w-full py-3.5 px-5 rounded-2xl bg-[#D96B43] group-hover:bg-[#C25832] text-white font-bold text-xs uppercase tracking-wider flex items-center justify-between shadow-sm transition">
              <span>Open Billing &amp; Ops</span>
              <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition" />
            </div>
          </button>
        </div>

        {/* Remember Device Preference */}
        <label className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white border border-[#DCE4D3] text-xs text-[#2B1E16] cursor-pointer hover:border-[#2D5A27]/50 transition select-none shadow-2xs">
          <input
            type="checkbox"
            checked={rememberChoice}
            onChange={(e) => setRememberChoice(e.target.checked)}
            className="w-4 h-4 rounded accent-[#2D5A27] cursor-pointer"
          />
          <Smartphone className="w-4 h-4 text-[#2D5A27] shrink-0" />
          <span>
            Remember my selected section on this device{' '}
            <span className="text-[#5C564E]">(switch anytime via top bar)</span>
          </span>
        </label>
      </main>

      {/* Footer */}
      <footer className="text-center py-4 px-4 text-xs text-[#5C564E] border-t border-[#DCE4D3] bg-[#F7F8F1]/80 flex flex-wrap items-center justify-center gap-2">
        <span className="font-semibold text-[#2B1E16]">Jungle Cafe 67</span>
        <span>&bull;</span>
        <a href={CAFE67_MAPS_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#2D5A27] hover:underline font-medium">
          <MapPin className="w-3.5 h-3.5 text-[#D96B43]" />
          <span>Eachanari, Coimbatore South</span>
        </a>
        <span>&bull;</span>
        <span>0% GST Local POS</span>
      </footer>
    </div>
  );
}
