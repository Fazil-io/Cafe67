import React, { useEffect, useState } from 'react';
import { LayoutDashboard, ChefHat, ShieldCheck, Share, X } from 'lucide-react';
import AdminDashboardPage from './AdminDashboardPage';
import AdminLoginPage from './AdminLoginPage';
import KitchenPage from './KitchenPage';
import Cafe67Logo from '../components/Cafe67Logo';
import { api } from '../api';
import {
  getSyncToken,
  hydratePersistentAuth,
  removePersistentToken,
  setPersistentToken,
} from '../utils/persistentAuth';

export default function OwnerAppPage() {
  const [activePortal, setActivePortal] = useState('admin'); // 'admin' | 'kitchen'
  const [adminToken, setAdminToken] = useState(() => getSyncToken('qr_admin_token'));
  const [showIosInstallTip, setShowIosInstallTip] = useState(() => {
    if (typeof window === 'undefined') return false;
    const isIos = /iPhone|iPad|iPod/i.test(window.navigator.userAgent || '');
    const isStandalone =
      window.navigator.standalone === true ||
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.Capacitor?.isNativePlatform?.();
    const dismissed = localStorage.getItem('cafe67_ios_tip_dismissed') === '1';
    return isIos && !isStandalone && !dismissed;
  });

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Jungle Cafe 67 — Owner App';

    let manifestLink = document.querySelector('link[rel="manifest"]');
    let createdManifest = false;
    const prevManifestHref = manifestLink ? manifestLink.getAttribute('href') : null;

    if (!manifestLink) {
      manifestLink = document.createElement('link');
      manifestLink.setAttribute('rel', 'manifest');
      document.head.appendChild(manifestLink);
      createdManifest = true;
    }
    manifestLink.setAttribute('href', '/owner-manifest.webmanifest');

    return () => {
      document.title = prevTitle;
      if (createdManifest && manifestLink.parentNode) {
        manifestLink.parentNode.removeChild(manifestLink);
      } else if (manifestLink && prevManifestHref) {
        manifestLink.setAttribute('href', prevManifestHref);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    hydratePersistentAuth().then(async ({ adminToken: restoredAdmin, kitchenToken: restoredKitchen }) => {
      if (cancelled) return;
      if (restoredAdmin) {
        setAdminToken(restoredAdmin);
        if (!restoredKitchen) {
          try {
            const v = await api.verifyAdminSession(restoredAdmin);
            if (!cancelled && v?.valid && v?.kitchenToken) {
              await setPersistentToken('qr_kitchen_token', v.kitchenToken);
            }
          } catch {}
        }
      }
    });
    const syncToken = () => setAdminToken(getSyncToken('qr_admin_token'));
    window.addEventListener('storage', syncToken);
    return () => {
      cancelled = true;
      window.removeEventListener('storage', syncToken);
    };
  }, []);

  const isAdminUnlocked = Boolean(adminToken);

  return (
    <div className="min-h-screen claude-canvas text-[#2B1E16] flex flex-col font-sans">
      {/* Light Top Header Bar */}
      <header className="sticky top-0 z-50 bg-[#F7F8F1]/95 backdrop-blur-xl border-b border-[#DCE4D3] px-4 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] shadow-2xs print:hidden">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Cafe67Logo size="sm" showWordmark={false} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-editorial font-semibold text-lg text-[#2B1E16] truncate">
                  Jungle <span className="text-[#D96B43]">Cafe 67</span>
                </span>
                <span className="hidden xs:inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EAF3E6] text-[#2D5A27] border border-[#BDD4B5] shrink-0">
                  <ShieldCheck className="w-3 h-3" />
                  Owner App
                </span>
              </div>
              <p className="text-[10px] font-medium text-[#5C564E] truncate">
                Eachanari, Coimbatore &bull; Admin &amp; Kitchen Suite
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 p-1 rounded-2xl bg-white border border-[#DCE4D3]">
            <button
              type="button"
              onClick={() => setActivePortal('admin')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activePortal === 'admin'
                  ? 'bg-[#2D5A27] text-white shadow-xs'
                  : 'text-[#5C564E] hover:text-[#2B1E16]'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Admin Panel</span>
            </button>
            <button
              type="button"
              onClick={() => setActivePortal('kitchen')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activePortal === 'kitchen'
                  ? 'bg-[#D96B43] text-white shadow-xs'
                  : 'text-[#5C564E] hover:text-[#2B1E16]'
              }`}
            >
              <ChefHat className="w-3.5 h-3.5" />
              <span>Kitchen Panel</span>
            </button>
          </div>
        </div>
      </header>

      {showIosInstallTip && (
        <div className="bg-[#EAF3E6] border-b border-[#BDD4B5] px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#2D5A27] print:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <Share className="w-4 h-4 shrink-0" />
            <p className="truncate sm:whitespace-normal">
              <span className="font-bold">Install on iPhone:</span> Tap Safari{' '}
              <span className="font-bold">Share</span> &rarr; <span className="font-bold">Add to Home Screen</span>
            </p>
          </div>
          <button
            type="button"
            aria-label="Dismiss iPhone install tip"
            onClick={() => {
              localStorage.setItem('cafe67_ios_tip_dismissed', '1');
              setShowIosInstallTip(false);
            }}
            className="p-1 rounded-lg text-[#2D5A27] hover:bg-white shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Active Owner Portal Content */}
      <main className="flex-1">
        {activePortal === 'admin' ? (
          isAdminUnlocked ? (
            <AdminDashboardPage
              embedded={true}
              onLogout={() => {
                removePersistentToken('qr_admin_token');
                setAdminToken('');
              }}
            />
          ) : (
            <AdminLoginPage
              embedded={true}
              onLoginSuccess={(tok) => setAdminToken(tok || getSyncToken('qr_admin_token'))}
            />
          )
        ) : (
          <KitchenPage embedded={true} />
        )}
      </main>

      {/* Bottom Tab Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-50 bg-[#F7F8F1]/95 backdrop-blur-xl border-t border-[#DCE4D3] pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(31,30,29,0.08)] print:hidden">
        <div className="max-w-md mx-auto grid grid-cols-2 gap-2 px-4 py-2">
          <button
            type="button"
            onClick={() => setActivePortal('admin')}
            className={`py-2.5 px-3 rounded-2xl flex items-center justify-center gap-2 text-xs font-bold transition cursor-pointer border ${
              activePortal === 'admin'
                ? 'bg-[#2D5A27] text-white border-[#2D5A27] shadow-xs'
                : 'bg-white text-[#5C564E] hover:text-[#2B1E16] border-[#DCE4D3]'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            <span>Admin Panel</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePortal('kitchen')}
            className={`py-2.5 px-3 rounded-2xl flex items-center justify-center gap-2 text-xs font-bold transition cursor-pointer border ${
              activePortal === 'kitchen'
                ? 'bg-[#D96B43] text-white border-[#D96B43] shadow-xs'
                : 'bg-white text-[#5C564E] hover:text-[#2B1E16] border-[#DCE4D3]'
            }`}
          >
            <ChefHat className="w-4 h-4 shrink-0" />
            <span>Kitchen Panel</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
