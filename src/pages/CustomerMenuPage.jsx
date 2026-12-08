import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Sparkles,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Receipt,
  MapPin,
  Coffee,
  UtensilsCrossed,
  BellRing,
  ShoppingBag,
  ExternalLink,
  Clock,
  Tag,
  QrCode
} from 'lucide-react';
import Navbar from '../components/Navbar';
import MenuItemCard from '../components/MenuItemCard';
import ItemNotch from '../components/ItemNotch';
import CartDrawer from '../components/CartDrawer';
import ServiceCallModal from '../components/ServiceCallModal';
import FeedbackModal from '../components/FeedbackModal';
import UpiPaymentModal from '../components/UpiPaymentModal';
import Cafe67Logo from '../components/Cafe67Logo';
import { isParcelTable, formatTableLabel } from '../utils/tableDisplay';
import { useCart } from '../context/CartContext';
import { api } from '../api';
import { socket } from '../socket';
import { unlockOrderAudio } from '../utils/sound';

const CAFE67_MAPS_URL = 'https://maps.app.goo.gl/9vEo7HJGRPPqERF29';
const CAFE67_ADDRESS = 'Eachanari, Coimbatore South, Tamil Nadu 641021';

class SafeModalBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(err, info) {
    console.warn('SafeModalBoundary caught modal exception:', err, info);
  }
  componentDidUpdate(prevProps) {
    if (prevProps.isOpen !== this.props.isOpen && this.state.hasError) {
      this.setState({ hasError: false, error: null });
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F1E1D]/60 backdrop-blur-xs">
          <div className="bg-[#FAF7F2] border border-[#E5DDD0] p-6 rounded-2xl max-w-sm text-center text-[#1F1E1D] space-y-3 shadow-2xl">
            <p className="font-bold text-sm">Order Drawer Notice</p>
            <p className="text-xs text-[#5C564E]">
              {this.state.error?.message || 'An error occurred while displaying your order.'}
            </p>
            <div className="flex gap-2 justify-center pt-2">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, error: null })}
                className="px-4 py-2 bg-[#D97757] text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Reload Drawer
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const CATEGORY_ICONS = {
  'coffee & milk': '☕',
  'mojito': '🍹',
  'juice': '🧃',
  'sandwich': '🥪',
  'french fries': '🍟',
  'fried chicken': '🍗',
  'snacks': '🍿',
  'bun': '🥯',
  'maggi': '🍜',
  'bread omblate': '🍳',
  'ice cream': '🍨',
  'briyani': '🍲',
  'fried rice': '🍚',
  'noodles': '🥢',
  'parotta': '🫓',
  'porotta': '🫓',
  'others': '🥘',
  'omblate': '🥚'
};

// Cafe & Drinks first for Cafe 67, then Kitchen & Meals
export const getCategoryPriority = (category = '') => {
  const norm = String(category).trim().toLowerCase();
  if (norm === 'coffee & milk') return 1;
  if (norm === 'mojito') return 2;
  if (norm === 'juice') return 3;
  if (norm === 'sandwich') return 4;
  if (norm === 'french fries') return 5;
  if (norm === 'fried chicken') return 6;
  if (norm === 'snacks') return 7;
  if (norm === 'bun') return 8;
  if (norm === 'maggi') return 9;
  if (norm === 'ice cream') return 10;
  if (norm === 'briyani' || norm === 'biryani') return 11;
  if (norm === 'fried rice' || norm === 'rice') return 12;
  if (norm === 'noodles' || norm === 'noodle') return 13;
  if (norm === 'parotta' || norm === 'porotta') return 14;
  return 20;
};

const CAFE_CATEGORIES = new Set([
  'mojito',
  'ice cream',
  'coffee & milk',
  'coffee and milk',
  'juice',
  'fried chicken',
  'french fries',
  'sandwich',
  'snacks',
  'bun',
  'maggi',
  'bread omblate'
]);

const RESTAURANT_CATEGORIES = new Set([
  'briyani',
  'fried rice',
  'noodles',
  'parotta',
  'porotta',
  'others',
  'omblate'
]);

export default function CustomerMenuPage() {
  const [searchParams] = useSearchParams();
  const urlTableId = searchParams.get('tableId') || '';
  const urlOrderType = searchParams.get('orderType') || '';
  const rawUrlTableNumber = searchParams.get('tableNumber');
  const urlTableNumber =
    rawUrlTableNumber !== null
      ? rawUrlTableNumber
      : urlOrderType.toUpperCase() === 'PARCEL'
        ? '0'
        : '1';

  const {
    tableId,
    setTableId,
    tableNumber,
    setTableNumber,
    restaurantId,
    setRestaurantId,
    sessionToken,
    sessionLabel,
    customerName,
    checkSession,
    hasActiveSession,
    activeOrder,
    totalItemCount = 0,
    grandTotal = 0,
  } = useCart();

  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [menuMode, setMenuMode] = useState('ALL'); // 'ALL' | 'CAFE' | 'RESTAURANT'
  const [dietaryFilter, setDietaryFilter] = useState('ALL'); // 'ALL' | 'VEG' | 'NON_VEG'
  const [specialsOnly, setSpecialsOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  // Modals
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isUpiModalOpen, setIsUpiModalOpen] = useState(false);
  const [upiPaymentData, setUpiPaymentData] = useState({ amount: 0, orderId: null });
  const [upiStatus, setUpiStatus] = useState({
    enabled: false,
    upiId: '',
    upiName: 'Jungle Cafe 67',
  });
  const [lastCompletedOrderId, setLastCompletedOrderId] = useState(() => {
    return localStorage.getItem('qr_last_order_id') || '';
  });

  const menuCatalogRef = useRef(null);
  const prevActiveOrderRef = useRef(null);

  const scrollToCatalog = () => {
    if (menuCatalogRef.current) {
      menuCatalogRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const refreshUpiStatus = React.useCallback(
    async (tId, rId) => {
      try {
        const info = await api.getUpiInfo(tId || tableId, rId || restaurantId);
        setUpiStatus({
          enabled: Boolean(info?.upiEnabled) && Boolean(info?.upiId),
          upiId: info?.upiId || '',
          upiName: info?.upiName || info?.restaurantName || 'Jungle Cafe 67',
        });
      } catch {
        // Keep previous status if offline
      }
    },
    [tableId, restaurantId]
  );

  const handleOpenUpiModal = (target) => {
    if (!upiStatus.enabled || !upiStatus.upiId) {
      setToastMessage('UPI payments are currently paused. Please pay via Cash or Card at the counter.');
      return;
    }
    setUpiPaymentData({
      amount: target?.amount || parseFloat(activeOrder?.total || activeOrder?.total_amount || 0),
      orderId: target?.orderId || activeOrder?.id
    });
    setIsUpiModalOpen(true);
  };

  const handleUpiPaymentSuccess = () => {
    setToastMessage('Bill settled via UPI! Thank you for visiting Jungle Cafe 67.');
    checkSession(tableId);
    setTimeout(() => setIsFeedbackModalOpen(true), 1200);
  };

  useEffect(() => {
    const handleUnlock = () => unlockOrderAudio();
    window.addEventListener('pointerdown', handleUnlock, { once: true, passive: true });
    window.addEventListener('keydown', handleUnlock, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, []);

  useEffect(() => {
    if (activeOrder?.id) {
      setLastCompletedOrderId(activeOrder.id);
      localStorage.setItem('qr_last_order_id', activeOrder.id);
    }
  }, [activeOrder?.id]);

  // Initialize table & fetch menu
  const loadMenuAndTable = React.useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    prevActiveOrderRef.current = null;
    try {
      let effectiveRestId = searchParams.get('restaurantId') || restaurantId;
      let effectiveTableId = urlTableId;

      if (!effectiveTableId || !effectiveRestId) {
        try {
          const targetTableNum = rawUrlTableNumber !== null
            ? rawUrlTableNumber
            : urlOrderType.toUpperCase() === 'PARCEL'
              ? '0'
              : null;
          const data = await api.getDefaultTable(targetTableNum);
          if (data.table) {
            if (!effectiveTableId) effectiveTableId = data.table.id;
            if (!effectiveRestId) effectiveRestId = data.table.restaurant_id;
            if (
              data.table.number !== undefined &&
              data.table.number !== null &&
              rawUrlTableNumber === null
            ) {
              setTableNumber(data.table.number);
            }
          }
        } catch (e) {
          console.warn('Fallback table fetch warning:', e);
        }
      }

      if (effectiveTableId) {
        setTableId(effectiveTableId);
        if (rawUrlTableNumber !== null || urlOrderType) setTableNumber(urlTableNumber);
        const sessData = await checkSession(effectiveTableId);
        if (sessData?.table?.restaurant_id) {
          effectiveRestId = sessData.table.restaurant_id;
        }
        if (
          sessData?.table?.number !== undefined &&
          sessData?.table?.number !== null &&
          rawUrlTableNumber === null
        ) {
          setTableNumber(sessData.table.number);
        }
      }

      if (!effectiveRestId) {
        effectiveRestId = 'db4ed920-3d20-420a-9f54-99d3c0b48a08';
      }

      if (effectiveRestId) {
        setRestaurantId(effectiveRestId);
        const menuData = await api.getMenu(effectiveRestId);
        const rawItems = Array.isArray(menuData)
          ? menuData
          : Array.isArray(menuData?.items)
            ? menuData.items
            : [];
        setMenuItems(rawItems);

        const uniqueCats = Array.from(new Set(rawItems.map((it) => it.category).filter(Boolean))).sort(
          (a, b) => {
            const pA = getCategoryPriority(a);
            const pB = getCategoryPriority(b);
            if (pA !== pB) return pA - pB;
            return a.localeCompare(b);
          }
        );
        setCategories(uniqueCats);
      }

      await refreshUpiStatus(effectiveTableId, effectiveRestId);
    } catch (err) {
      console.error('Failed to initialize menu:', err);
      setLoadError(err?.message || 'Unable to load menu right now. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [urlTableId, urlTableNumber, rawUrlTableNumber, urlOrderType]);

  useEffect(() => {
    loadMenuAndTable();
  }, [loadMenuAndTable]);

  useEffect(() => {
    if (isCartOpen) {
      refreshUpiStatus(tableId, restaurantId);
    }
  }, [isCartOpen, tableId, restaurantId, refreshUpiStatus]);

  useEffect(() => {
    if (!restaurantId && !tableId) return;
    const timer = setInterval(() => {
      refreshUpiStatus(tableId, restaurantId);
    }, 15000);
    return () => clearInterval(timer);
  }, [tableId, restaurantId, refreshUpiStatus]);

  useEffect(() => {
    function handleMenuUpdate() {
      if (restaurantId) {
        api.getMenu(restaurantId).then((data) => {
          const rawItems = Array.isArray(data) ? data : data?.items || [];
          setMenuItems(rawItems);
          const uniqueCats = Array.from(new Set(rawItems.map((it) => it.category).filter(Boolean))).sort(
            (a, b) => {
              const pA = getCategoryPriority(a);
              const pB = getCategoryPriority(b);
              if (pA !== pB) return pA - pB;
              return a.localeCompare(b);
            }
          );
          setCategories(uniqueCats);
        });
      }
    }

    function handleAvailabilityChanged(updated) {
      if (!updated?.id) return;
      setMenuItems((prev) =>
        (Array.isArray(prev) ? prev : []).map((it) =>
          it.id === updated.id ? { ...it, available: updated.available, is_available: updated.available } : it
        )
      );
    }

    function handleOrderStatusUpdate(data) {
      if (!data) return;
      if (!activeOrder || activeOrder.id === data.orderId || data.tableId === tableId) {
        const nextSt = data.status || data.newStatus;
        if (nextSt === 'PAID') {
          setToastMessage('Bill settled! Thank you for visiting Jungle Cafe 67.');
          checkSession(tableId);
          setTimeout(() => setIsFeedbackModalOpen(true), 1200);
        } else {
          setToastMessage(`Kitchen update: Order is now ${nextSt}!`);
          checkSession(tableId);
        }
      }
    }

    function handleSessionEnded() {
      setToastMessage('Bill settled! Thank you for visiting Jungle Cafe 67.');
      checkSession(tableId);
      setTimeout(() => setIsFeedbackModalOpen(true), 1200);
    }

    function handleItemsAdded() {
      if (tableId) checkSession(tableId);
    }

    socket.on('menu:updated', handleMenuUpdate);
    socket.on('menu:availability_changed', handleAvailabilityChanged);
    socket.on('order:status_updated', handleOrderStatusUpdate);
    socket.on('kitchen:ticket_advanced', handleOrderStatusUpdate);
    socket.on('order:items_added', handleItemsAdded);
    socket.on('order:dismissed', handleOrderStatusUpdate);
    socket.on('session:ended', handleSessionEnded);

    return () => {
      socket.off('menu:updated', handleMenuUpdate);
      socket.off('menu:availability_changed', handleAvailabilityChanged);
      socket.off('order:status_updated', handleOrderStatusUpdate);
      socket.off('kitchen:ticket_advanced', handleOrderStatusUpdate);
      socket.off('order:items_added', handleItemsAdded);
      socket.off('order:dismissed', handleOrderStatusUpdate);
      socket.off('session:ended', handleSessionEnded);
    };
  }, [restaurantId, activeOrder, tableId]);

  useEffect(() => {
    if (!tableId) return;
    const intervalTime = activeOrder ? 4000 : 18000;
    const pollInterval = setInterval(async () => {
      if (document.hidden) return;
      await checkSession(tableId, true);
    }, intervalTime);
    return () => clearInterval(pollInterval);
  }, [tableId, activeOrder]);

  useEffect(() => {
    const prev = prevActiveOrderRef.current;
    if (prev && prev.id) {
      if (!activeOrder) {
        setToastMessage('Bill settled! Thank you for dining at Jungle Cafe 67.');
        setTimeout(() => setIsFeedbackModalOpen(true), 800);
      } else if (activeOrder.status !== prev.status) {
        if (activeOrder.status === 'PAID') {
          setToastMessage('Bill settled! Thank you for dining at Jungle Cafe 67.');
          setTimeout(() => setIsFeedbackModalOpen(true), 800);
        } else if (activeOrder.status === 'PREPARING') {
          setToastMessage('Kitchen is preparing your order!');
        } else if (activeOrder.status === 'READY') {
          setToastMessage('Your order is ready and coming to your table!');
        } else if (activeOrder.status === 'SERVED') {
          setToastMessage('Served! Enjoy your meal at Jungle Cafe 67.');
        }
      }
    }
    prevActiveOrderRef.current = activeOrder ? { id: activeOrder.id, status: activeOrder.status } : null;
  }, [activeOrder]);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(''), 3500);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const modeCounts = React.useMemo(() => {
    let cafe = 0;
    let restaurant = 0;
    menuItems.forEach((it) => {
      const key = (it.category || '').toLowerCase();
      if (CAFE_CATEGORIES.has(key)) cafe++;
      else if (RESTAURANT_CATEGORIES.has(key)) restaurant++;
    });
    return { all: menuItems.length, cafe, restaurant };
  }, [menuItems]);

  const categoryCounts = React.useMemo(() => {
    const map = {};
    menuItems.forEach((it) => {
      const key = (it.category || '').toLowerCase();
      if (!key) return;
      map[key] = (map[key] || 0) + 1;
    });
    return map;
  }, [menuItems]);

  const displayedCategories = categories
    .filter((cat) => {
      const lower = cat.toLowerCase();
      if (menuMode === 'CAFE') return CAFE_CATEGORIES.has(lower);
      if (menuMode === 'RESTAURANT') return RESTAURANT_CATEGORIES.has(lower);
      return true;
    })
    .sort((a, b) => {
      const pA = getCategoryPriority(a);
      const pB = getCategoryPriority(b);
      if (pA !== pB) return pA - pB;
      return a.localeCompare(b);
    });

  const filteredItems = menuItems.filter((item) => {
    const isVeg =
      item.is_veg !== undefined
        ? Boolean(item.is_veg)
        : !item.name.toLowerCase().includes('chicken') &&
        !item.name.toLowerCase().includes('mutton') &&
        !item.name.toLowerCase().includes('fish') &&
        !item.name.toLowerCase().includes('meat') &&
        !item.name.toLowerCase().includes('egg') &&
        !item.name.toLowerCase().includes('omblate') &&
        !item.name.toLowerCase().includes('prawn');

    const catKey = (item.category || '').toLowerCase();
    const matchesMode =
      menuMode === 'ALL' ||
      (menuMode === 'CAFE' && CAFE_CATEGORIES.has(catKey)) ||
      (menuMode === 'RESTAURANT' && RESTAURANT_CATEGORIES.has(catKey));

    const matchesCategory = activeCategory === 'ALL' || catKey === activeCategory.toLowerCase();

    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      catKey.includes(searchQuery.toLowerCase());

    const matchesDiet =
      dietaryFilter === 'ALL' ||
      (dietaryFilter === 'VEG' && isVeg) ||
      (dietaryFilter === 'NON_VEG' && !isVeg);

    const hasDiscount = item.original_price && parseFloat(item.original_price) > parseFloat(item.price || 0);
    const matchesSpecial = !specialsOnly || Boolean(item.offer_badge) || hasDiscount;

    return matchesMode && matchesCategory && matchesSearch && matchesDiet && matchesSpecial;
  });

  const displayedItems = React.useMemo(() => {
    if (activeCategory === 'ALL') {
      return [...filteredItems].sort((a, b) => {
        const pA = getCategoryPriority(a.category);
        const pB = getCategoryPriority(b.category);
        if (pA !== pB) return pA - pB;
        const catCompare = (a.category || '').localeCompare(b.category || '');
        if (catCompare !== 0) return catCompare;
        return (a.name || '').localeCompare(b.name || '');
      });
    }
    return filteredItems;
  }, [filteredItems, activeCategory]);

  const dietCounts = React.useMemo(() => {
    let allVeg = 0;
    let allNonVeg = 0;
    filteredItems.forEach((it) => {
      const isVeg =
        it.is_veg !== undefined
          ? Boolean(it.is_veg)
          : !(
            it.name?.toLowerCase().includes('chicken') ||
            it.name?.toLowerCase().includes('mutton') ||
            it.name?.toLowerCase().includes('fish') ||
            it.name?.toLowerCase().includes('meat') ||
            it.name?.toLowerCase().includes('egg') ||
            it.name?.toLowerCase().includes('omblate') ||
            it.name?.toLowerCase().includes('prawn')
          );
      if (isVeg) allVeg++;
      else allNonVeg++;
    });
    return { allTotal: filteredItems.length, allVeg, allNonVeg };
  }, [filteredItems]);

  const effectiveTableNumber =
    tableNumber !== undefined && tableNumber !== null && tableNumber !== '' ? tableNumber : urlTableNumber;

  return (
    <div className="min-h-screen claude-canvas text-[#1F1E1D] pb-28 relative overflow-x-hidden">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto bg-[#1F1E1D] text-white text-xs font-semibold px-5 py-3 rounded-full shadow-xl border border-[#D97757]/60 flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-[#D97757] shrink-0" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Sticky Top Navbar */}
      <Navbar
        tableNumber={effectiveTableNumber}
        orderType={urlOrderType}
        sessionLabel={sessionLabel}
        customerName={customerName}
        hasActiveSession={hasActiveSession}
        cartItemCount={totalItemCount}
        onOpenCart={() => setIsCartOpen(true)}
        onViewBill={() => setIsCartOpen(true)}
        onCallWaiter={() => setIsServiceModalOpen(true)}
      />

      {/* Parcel Banner */}
      {isParcelTable(tableNumber, urlOrderType) && (
        <div className="bg-[#EAF5EF] border-b border-[#B7DEC7] px-4 py-2 text-center">
          <div className="max-w-5xl mx-auto flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-[#1F7A4C]">
            <span>Parcel / Takeaway Order</span>
            <span>&bull;</span>
            <span className="font-medium">Freshly packed at the Jungle Cafe 67 counter</span>
          </div>
        </div>
      )}

      {/* Jungle Cafe 67 Editorial Hero + Noticeable Quick Options */}
      <section className="max-w-5xl mx-auto px-4 pt-5 pb-4">
        <div className="claude-card rounded-3xl p-5 sm:p-7 space-y-5 relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="md:hidden shrink-0">
                  <Cafe67Logo size="md" showWordmark={false} />
                </div>
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EAF5EF] border border-[#B7DEC7] text-[11px] font-bold text-[#2D5A27]">
                    <span className="w-2 h-2 rounded-full bg-[#2D5A27]" />
                    <span>
                      {isParcelTable(effectiveTableNumber, urlOrderType)
                        ? 'Takeaway QR Menu'
                        : `${formatTableLabel(effectiveTableNumber)} • Scan & Order`}
                    </span>
                  </div>

                  <h1 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#1F1E1D] tracking-tight leading-tight">
                    Welcome to <span className="text-[#2D5A27]">Jungle</span>{' '}
                    <span className="text-[#D97757]">Cafe 67</span>
                  </h1>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-[#5C564E] max-w-xl leading-relaxed">
                Freshly brewed coffee, chilled mojitos, crisp cafe bites &amp; hot kitchen meals — order straight from your table with zero waiting.
              </p>

              {/* Shop Address & Google Maps Link */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <a
                  href={CAFE67_MAPS_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF7F2] hover:bg-[#EFEAE0] border border-[#E5DDD0] text-xs font-semibold text-[#1F1E1D] transition"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#D97757] shrink-0" />
                  <span>{CAFE67_ADDRESS}</span>
                  <ExternalLink className="w-3 h-3 text-[#8A8277]" />
                </a>

                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FDF1EC] border border-[#F0C6B6] text-xs font-semibold text-[#B35536]">
                  <Tag className="w-3.5 h-3.5" />
                  <span>Code CAFE67: 15% Off</span>
                </span>
              </div>
            </div>

            <div className="hidden md:flex flex-col items-center shrink-0 pr-2">
              <Cafe67Logo size="xl" showWordmark={false} />
            </div>
          </div>

          {/* Easy, Noticeable Quick-Action Option Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setMenuMode('CAFE');
                setActiveCategory('ALL');
                scrollToCatalog();
              }}
              className={`p-3.5 rounded-2xl border text-left transition cursor-pointer flex items-start gap-2.5 ${menuMode === 'CAFE'
                ? 'bg-[#EAF3E6] border-[#2D5A27] ring-1 ring-[#2D5A27]/25'
                : 'bg-[#FAFBF7] hover:bg-white border-[#DCE4D3] hover:border-[#2D5A27]/50'
                }`}
            >
              <div className="w-9 h-9 rounded-xl bg-[#2D5A27]/12 text-[#2D5A27] flex items-center justify-center shrink-0">
                <Coffee className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#2B1E16] leading-tight">Cafe &amp; Drinks</p>
                <p className="text-[11px] text-[#5C564E] mt-0.5">{modeCounts.cafe} items</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuMode('RESTAURANT');
                setActiveCategory('ALL');
                scrollToCatalog();
              }}
              className={`p-3.5 rounded-2xl border text-left transition cursor-pointer flex items-start gap-2.5 ${menuMode === 'RESTAURANT'
                ? 'bg-[#FEF6E4] border-[#E09F3E] ring-1 ring-[#E09F3E]/35'
                : 'bg-[#FAFBF7] hover:bg-white border-[#DCE4D3] hover:border-[#E09F3E]/60'
                }`}
            >
              <div className="w-9 h-9 rounded-xl bg-[#E09F3E]/18 text-[#9E6A13] flex items-center justify-center shrink-0">
                <UtensilsCrossed className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#2B1E16] leading-tight">Meals &amp; Kitchen</p>
                <p className="text-[11px] text-[#5C564E] mt-0.5">{modeCounts.restaurant} items</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setIsServiceModalOpen(true)}
              className="p-3.5 rounded-2xl border bg-[#FAFBF7] hover:bg-white border-[#DCE4D3] hover:border-[#D96B43]/60 text-left transition cursor-pointer flex items-start gap-2.5"
            >
              <div className="w-9 h-9 rounded-xl bg-[#D96B43]/14 text-[#D96B43] flex items-center justify-center shrink-0">
                <BellRing className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#2B1E16] leading-tight">Call Staff</p>
                <p className="text-[11px] text-[#5C564E] mt-0.5">Water, cutlery, bill</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="p-3.5 rounded-2xl border bg-[#3B281B] hover:bg-[#2B1E16] border-[#3B281B] text-left transition cursor-pointer flex items-start gap-2.5 text-white"
            >
              <div className="w-9 h-9 rounded-xl bg-[#D96B43] text-white flex items-center justify-center shrink-0">
                {totalItemCount > 0 ? (
                  <ShoppingBag className="w-4.5 h-4.5" />
                ) : (
                  <Receipt className="w-4.5 h-4.5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-white leading-tight">
                  {totalItemCount > 0 ? `Cart (${totalItemCount})` : hasActiveSession ? 'Active Bill' : 'View Cart'}
                </p>
                <p className="text-[11px] text-[#E6DACA] mt-0.5 font-mono-num">
                  {totalItemCount > 0
                    ? `₹${Number(grandTotal || 0).toFixed(0)}`
                    : hasActiveSession
                      ? `₹${parseFloat(activeOrder?.total || 0).toFixed(0)}`
                      : 'Tap to review'}
                </p>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Active Table Session Banner */}
      {hasActiveSession && (
        <div className="max-w-5xl mx-auto px-4 pb-4">
          <div className="bg-[#EAF5EF] border border-[#B7DEC7] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#1F7A4C] text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#1F1E1D] text-sm sm:text-base">
                      Welcome, {customerName || activeOrder?.customer_name || 'Guest'}!
                    </span>
                    <span className="bg-white text-[#1F7A4C] border border-[#B7DEC7] text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full">
                      {formatTableLabel(effectiveTableNumber, urlOrderType)} &bull; {sessionLabel || 'Guest 1'}
                    </span>
                  </div>
                  <p className="text-xs text-[#3E584A] mt-0.5 font-mono-num">
                    Order #{activeOrder?.id?.slice(0, 8)} &bull; Running Bill:{' '}
                    <strong className="text-[#1F7A4C]">
                      ₹{parseFloat(activeOrder?.total || activeOrder?.total_amount || 0).toFixed(2)}
                    </strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="px-4 py-2 bg-[#1F7A4C] hover:bg-[#19653E] text-white text-xs font-bold rounded-xl transition shrink-0 cursor-pointer flex items-center gap-1.5"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>View Bill</span>
              </button>
            </div>

            <div className="pt-2 border-t border-[#B7DEC7]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-[#1F7A4C]" />
                <span className="text-xs font-bold text-[#1F7A4C]">
                  Status:{' '}
                  {activeOrder?.status === 'PENDING'
                    ? 'Sent to Kitchen'
                    : activeOrder?.status === 'PREPARING'
                      ? 'Preparing Now'
                      : activeOrder?.status === 'READY'
                        ? 'Ready to Serve'
                        : activeOrder?.status === 'SERVED'
                          ? 'Served at Table'
                          : activeOrder?.status || 'Processing'}
                </span>
              </div>

              {Array.isArray(activeOrder?.items) && activeOrder.items.length > 0 && (
                <p className="text-xs text-[#3E584A] truncate max-w-md">
                  {(activeOrder.items || [])
                    .map((i) => `${i?.quantity || 1}x ${i?.name || i?.item_name || 'Item'}`)
                    .join(', ')}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sticky Noticeable Filter Bar */}
      <div
        ref={menuCatalogRef}
        className="sticky top-16 z-30 bg-[#F4F6EE]/94 backdrop-blur-xl border-y border-[#DCE4D3] py-3"
      >
        <div className="max-w-5xl mx-auto px-4 space-y-3">
          {/* Row 1: Search + Menu Section + Diet Toggle */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            {/* Search Box */}
            <div className="relative flex-1 lg:max-w-xs">
              <Search className="w-4 h-4 text-[#8A8277] absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search coffee, mojito, fries, briyani..."
                className="w-full pl-10 pr-9 py-2 text-xs sm:text-sm bg-white rounded-xl border border-[#DDD5C7] text-[#1F1E1D] placeholder-[#8A8277] focus:border-[#D97757] focus:ring-2 focus:ring-[#D97757]/15 outline-none transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-2 text-xs text-[#8A8277] hover:text-[#1F1E1D] font-bold cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Menu Section Switcher + Veg/Non-Veg Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex p-1 bg-white rounded-xl border border-[#DCE4D3] gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setMenuMode('ALL');
                    setActiveCategory('ALL');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${menuMode === 'ALL'
                    ? 'bg-[#2D5A27] text-white shadow-2xs'
                    : 'text-[#5C564E] hover:text-[#2B1E16]'
                    }`}
                >
                  All ({modeCounts.all})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuMode('CAFE');
                    setActiveCategory('ALL');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer ${menuMode === 'CAFE'
                    ? 'bg-[#2D5A27] text-white shadow-2xs'
                    : 'text-[#5C564E] hover:text-[#2B1E16]'
                    }`}
                >
                  <Coffee className="w-3.5 h-3.5" />
                  <span>Cafe</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuMode('RESTAURANT');
                    setActiveCategory('ALL');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer ${menuMode === 'RESTAURANT'
                    ? 'bg-[#2D5A27] text-white shadow-2xs'
                    : 'text-[#5C564E] hover:text-[#2B1E16]'
                    }`}
                >
                  <UtensilsCrossed className="w-3.5 h-3.5" />
                  <span>Meals</span>
                </button>
              </div>

              {/* Diet Filter */}
              <div className="inline-flex p-1 bg-white rounded-xl border border-[#DCE4D3] gap-1">
                <button
                  type="button"
                  onClick={() => setDietaryFilter('ALL')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${dietaryFilter === 'ALL'
                    ? 'bg-[#3B281B] text-white'
                    : 'text-[#5C564E] hover:text-[#2B1E16]'
                    }`}
                >
                  All Diet
                </button>
                <button
                  type="button"
                  onClick={() => setDietaryFilter('VEG')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${dietaryFilter === 'VEG'
                    ? 'bg-[#2D5A27] text-white'
                    : 'text-[#5C564E] hover:text-[#2B1E16]'
                    }`}
                >
                  <span className="w-2 h-2 rounded-full bg-current" />
                  <span>Veg</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDietaryFilter('NON_VEG')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${dietaryFilter === 'NON_VEG'
                    ? 'bg-[#B9382C] text-white'
                    : 'text-[#5C564E] hover:text-[#2B1E16]'
                    }`}
                >
                  <span className="w-2 h-2 rounded-full bg-current" />
                  <span>Non-Veg</span>
                </button>
              </div>

              {/* 1-Tap Specials / Offers Filter */}
              <button
                type="button"
                onClick={() => setSpecialsOnly((prev) => !prev)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border cursor-pointer ${specialsOnly
                  ? 'bg-[#D96B43] text-white border-[#D96B43] shadow-xs'
                  : 'bg-white text-[#D96B43] border-[#F0C3B2] hover:bg-[#FDF0EB]'
                  }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Specials</span>
              </button>
            </div>
          </div>

          {/* Row 2: Category Jump Strip with Counts */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            <button
              type="button"
              onClick={() => setActiveCategory('ALL')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 border ${activeCategory === 'ALL'
                ? 'bg-[#3B281B] text-white border-[#3B281B]'
                : 'bg-white text-[#5C564E] hover:text-[#2B1E16] border-[#DCE4D3]'
                }`}
            >
              <span>🌿 All Categories</span>
            </button>

            {displayedCategories.map((cat) => {
              const lower = cat.toLowerCase();
              const icon = CATEGORY_ICONS[lower] || '🍽️';
              const isSelected = activeCategory.toLowerCase() === lower;
              const catCount = categoryCounts[lower] || 0;

              return (
                <button
                  type="button"
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition capitalize cursor-pointer flex items-center gap-1.5 border ${isSelected
                    ? 'bg-[#2D5A27] text-white border-[#2D5A27] shadow-2xs'
                    : 'bg-white text-[#5C564E] hover:text-[#2B1E16] border-[#DCE4D3]'
                    }`}
                >
                  <span>{icon}</span>
                  <span>{cat}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono-num ${isSelected ? 'bg-white/20 text-white' : 'bg-[#EEF3E7] text-[#2D5A27]'
                      }`}
                  >
                    {catCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Menu Catalog Grid */}
      <main className="max-w-5xl mx-auto px-4 pt-6">
        {isLoading ? (
          <div className="py-24 flex flex-col items-center justify-center text-[#5C564E]">
            <RefreshCw className="w-8 h-8 animate-spin text-[#D97757] mb-3" />
            <p className="text-sm font-bold text-[#1F1E1D]">Loading Jungle Cafe 67 Menu...</p>
            <p className="text-xs text-[#8A8277] mt-1">Fetching fresh brews and dishes</p>
          </div>
        ) : loadError ? (
          <div className="py-16 text-center claude-card rounded-3xl p-8 max-w-md mx-auto">
            <AlertCircle className="w-11 h-11 text-[#B9382C] mx-auto mb-3" />
            <h3 className="font-editorial font-semibold text-[#1F1E1D] text-lg">Could not load menu</h3>
            <p className="text-xs text-[#5C564E] mt-1">{loadError}</p>
            <button
              type="button"
              onClick={loadMenuAndTable}
              className="mt-4 px-5 py-2.5 bg-[#2D5A27] hover:bg-[#23471E] text-white text-xs font-bold rounded-xl transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-16 text-center claude-card rounded-3xl p-8 max-w-md mx-auto">
            <AlertCircle className="w-11 h-11 text-[#D97757] mx-auto mb-3" />
            <h3 className="font-editorial font-semibold text-[#1F1E1D] text-lg">No matching items</h3>
            <p className="text-xs text-[#5C564E] mt-1">
              Nothing matched your current search or filter. Reset filters to view the full Jungle Cafe 67 menu.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('ALL');
                setDietaryFilter('ALL');
                setMenuMode('ALL');
                setSpecialsOnly(false);
              }}
              className="mt-4 px-5 py-2.5 bg-[#D97757] hover:bg-[#C46343] text-white text-xs font-bold rounded-xl transition cursor-pointer"
            >
              Show All Menu Items
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#5C564E] px-1">
              <span className="font-semibold text-[#1F1E1D] flex items-center gap-1.5">
                <span>
                  {activeCategory === 'ALL'
                    ? menuMode === 'CAFE'
                      ? 'Cafe & Drinks'
                      : menuMode === 'RESTAURANT'
                        ? 'Meals & Kitchen'
                        : 'Full Jungle Cafe 67 Menu'
                    : activeCategory}
                </span>
                <span className="text-[#8A8277]">&bull;</span>
                <span className="text-[#D97757] font-mono-num font-bold">{filteredItems.length} items</span>
              </span>

              <div className="flex items-center gap-2.5 text-[11px] font-semibold">
                <span className="text-[#1F7A4C] flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#1F7A4C]" />
                  {dietCounts.allVeg} Veg
                </span>
                <span className="text-[#D5CEC2]">&bull;</span>
                <span className="text-[#B9382C] flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#B9382C]" />
                  {dietCounts.allNonVeg} Non-Veg
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
              {displayedItems.map((item) => (
                <MenuItemCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        )}

        {/* Footer Info Card */}
        <footer className="mt-10 pt-6 border-t border-[#DCE4D3] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5C564E]">
          <div className="flex items-center gap-2">
            <Cafe67Logo size="sm" />
            <span>&bull; {CAFE67_ADDRESS}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/tables"
              className="inline-flex items-center gap-1.5 font-semibold text-[#2D5A27] hover:underline"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>All Table QR Standees</span>
            </Link>
            <a
              href={CAFE67_MAPS_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#D96B43] hover:underline"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>View Jungle Cafe 67 on Google Maps</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </footer>
      </main>

      {/* Floating Bottom Order Bar */}
      <ItemNotch
        onOpenCart={() => setIsCartOpen(true)}
        onOpenActiveBill={() => setIsCartOpen(true)}
        onOpenUpiModal={upiStatus.enabled && upiStatus.upiId ? handleOpenUpiModal : null}
      />

      {/* Cart & Ordering Drawer */}
      <SafeModalBoundary isOpen={isCartOpen}>
        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          onOrderSuccess={(msg) => setToastMessage(msg)}
          onOpenUpiModal={upiStatus.enabled && upiStatus.upiId ? handleOpenUpiModal : null}
        />
      </SafeModalBoundary>

      {/* Dynamic UPI Payment Modal */}
      <SafeModalBoundary isOpen={isUpiModalOpen}>
        <UpiPaymentModal
          isOpen={isUpiModalOpen}
          onClose={() => setIsUpiModalOpen(false)}
          amount={upiPaymentData.amount || parseFloat(activeOrder?.total || activeOrder?.total_amount || 0)}
          tableId={tableId || ''}
          tableNumber={effectiveTableNumber}
          orderId={upiPaymentData.orderId || activeOrder?.id}
          sessionToken={sessionToken || ''}
          customerName={customerName || ''}
          upiEnabled={upiStatus.enabled}
          upiId={upiStatus.upiId}
          upiName={upiStatus.upiName}
          onPaymentSuccess={handleUpiPaymentSuccess}
        />
      </SafeModalBoundary>

      {/* Service Request / Call Staff Modal */}
      <SafeModalBoundary isOpen={isServiceModalOpen}>
        <ServiceCallModal
          isOpen={isServiceModalOpen}
          onClose={() => setIsServiceModalOpen(false)}
          tableId={tableId || ''}
          tableNumber={effectiveTableNumber}
          sessionToken={sessionToken || ''}
          sessionLabel={sessionLabel || 'Guest 1'}
          customerName={customerName || ''}
          onCallSuccess={(msg) => setToastMessage(msg)}
        />
      </SafeModalBoundary>

      {/* 5-Star Feedback Modal */}
      <SafeModalBoundary isOpen={isFeedbackModalOpen}>
        <FeedbackModal
          isOpen={isFeedbackModalOpen}
          onClose={() => setIsFeedbackModalOpen(false)}
          orderId={lastCompletedOrderId || activeOrder?.id}
          tableId={tableId}
          restaurantId={restaurantId}
          onSubmitSuccess={(msg) => setToastMessage(msg)}
        />
      </SafeModalBoundary>
    </div>
  );
}
