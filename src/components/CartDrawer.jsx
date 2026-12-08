import React, { useState } from 'react';
import {
  X,
  Trash2,
  Plus,
  Minus,
  Users,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Lock,
  Receipt,
  Smartphone,
  Volume2
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { api } from '../api';
import { unlockOrderAudio, playOrderConfirmationSound } from '../utils/sound';
import { isParcelTable } from '../utils/tableDisplay';

const triggerConfetti = async (opts) => {
  try {
    const { default: confetti } = await import('canvas-confetti');
    confetti(opts);
  } catch (err) {
    console.warn('Confetti animation skipped', err);
  }
};

export default function CartDrawer({ isOpen, onClose, onOrderSuccess, onOpenUpiModal }) {
  const {
    tableId,
    tableNumber,
    restaurantId,
    sessionToken,
    customerName,
    customerPhone,
    consentGiven,
    updateCustomerInfo,
    cartItems,
    updateQuantity,
    clearCart,
    cookingNotes,
    setCookingNotes,
    subtotal,
    discountAmount,
    grandTotal,
    dietaryStats,
    hasActiveSession,
    activeOrder,
    checkSession,
  } = useCart();

  const [nameInput, setNameInput] = useState(customerName || '');
  const [phoneInput, setPhoneInput] = useState(customerPhone || '');
  const [consentCheck, setConsentCheck] = useState(Boolean(consentGiven));

  React.useEffect(() => {
    if (customerName) setNameInput(customerName);
    if (customerPhone) setPhoneInput(customerPhone);
    if (consentGiven !== undefined) setConsentCheck(Boolean(consentGiven));
  }, [customerName, customerPhone, consentGiven]);

  const [splitWays, setSplitWays] = useState(2);
  const [splitResult, setSplitResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRemovingItem, setIsRemovingItem] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const itemsList = Object.values(cartItems || {});

  const activeDietaryStats = React.useMemo(() => {
    if (!activeOrder?.items || !Array.isArray(activeOrder.items)) {
      return { vegCount: 0, nonVegCount: 0, vegTotal: 0, nonVegTotal: 0 };
    }
    let vegCount = 0;
    let nonVegCount = 0;
    let vegTotal = 0;
    let nonVegTotal = 0;

    activeOrder.items.forEach((it) => {
      if (!it) return;
      const name = it.name || it.item_name || '';
      const isVeg =
        it.is_veg !== undefined
          ? Boolean(it.is_veg)
          : !(
              name.toLowerCase().includes('chicken') ||
              name.toLowerCase().includes('mutton') ||
              name.toLowerCase().includes('fish') ||
              name.toLowerCase().includes('meat') ||
              name.toLowerCase().includes('egg') ||
              name.toLowerCase().includes('prawn')
            );
      const qty = Number(it.quantity) || 1;
      const lineTotal = parseFloat(it.line_total || (it.price_at_order || it.price || 0) * qty || 0);
      if (isVeg) {
        vegCount += qty;
        vegTotal += lineTotal;
      } else {
        nonVegCount += qty;
        nonVegTotal += lineTotal;
      }
    });

    return { vegCount, nonVegCount, vegTotal, nonVegTotal };
  }, [activeOrder]);

  const isOrderEditable = Boolean(
    hasActiveSession &&
      activeOrder &&
      ((Array.isArray(activeOrder.orders) && activeOrder.orders.some((o) => o.status === 'PENDING')) ||
        activeOrder.status === 'PENDING')
  );

  const handleRemoveActiveItem = async (itemId, itemOrderId) => {
    const targetOrderId = itemOrderId || activeOrder?.id;
    if (!targetOrderId) return;
    const targetItem = (activeOrder.items || []).find((i) => i.id === itemId);
    const parentStatus = targetItem?.order_status || activeOrder.status;
    if (parentStatus && parentStatus !== 'PENDING') {
      alert(`Cannot remove dish because kitchen is already ${parentStatus.toLowerCase()}.`);
      return;
    }
    if (targetItem && targetItem.status && targetItem.status !== 'PENDING') {
      alert(`Cannot remove dish because it is already ${targetItem.status.toLowerCase()}.`);
      return;
    }
    if (!window.confirm('Are you sure you want to remove this item from your order?')) return;
    setIsRemovingItem(true);
    try {
      await api.removeOrderItem(targetOrderId, itemId);
      await checkSession(tableId);
    } catch (err) {
      alert(err.message || 'Failed to remove item');
    } finally {
      setIsRemovingItem(false);
    }
  };

  const handleCalculateSplit = async (ways) => {
    setSplitWays(ways);
    if (activeOrder?.id) {
      try {
        const split = await api.getBillSplit(activeOrder.id, ways);
        setSplitResult(split);
      } catch (err) {
        console.warn('Split error:', err.message);
      }
    } else {
      const baseShare = Math.floor((grandTotal / ways) * 100) / 100;
      setSplitResult({
        totalAmount: grandTotal,
        splitWays: ways,
        perPersonShare: parseFloat(baseShare || 0).toFixed(2),
      });
    }
  };

  if (!isOpen) return null;

  const handlePlaceOrder = async () => {
    setErrorMsg('');

    if (!hasActiveSession) {
      if (!nameInput.trim()) {
        setErrorMsg('Please enter your name.');
        return;
      }
      if (!phoneInput.trim()) {
        setErrorMsg('Please enter your mobile number.');
        return;
      }
      if (!consentCheck) {
        setErrorMsg('Please accept the order updates consent checkbox.');
        return;
      }
      updateCustomerInfo(nameInput.trim(), phoneInput.trim(), consentCheck);
    }

    if (itemsList.length === 0) {
      setErrorMsg('Your cart is empty.');
      return;
    }

    unlockOrderAudio();

    setIsSubmitting(true);
    try {
      if (hasActiveSession && activeOrder?.id) {
        const itemsPayload = itemsList.map((it) => ({
          menu_item_id: it.id,
          quantity: it.quantity,
          unit_price: parseFloat(it.price),
        }));

        const addRes = await api.addItemsToOrder(activeOrder.id, itemsPayload);

        playOrderConfirmationSound(true);
        triggerConfetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.8 },
        });

        clearCart();
        await checkSession(tableId);
        if (onOrderSuccess) {
          const isParcel = isParcelTable(tableNumber);
          onOrderSuccess(
            addRes?.isNewTicket
              ? `New ${isParcel ? 'parcel ' : ''}order sent to Jungle Cafe 67 kitchen! Ticket #${String(addRes.orderId || '').slice(0, 6)}`
              : isParcel
              ? 'Added to your parcel order & sent to kitchen!'
              : 'Added to your table bill & sent to kitchen!'
          );
        }
        onClose();
      } else {
        const orderPayload = {
          restaurantId,
          tableId,
          sessionToken: sessionToken || null,
          customer: {
            name: nameInput.trim(),
            phone: phoneInput.trim(),
            consentGiven: consentCheck,
          },
          notes: cookingNotes,
          items: itemsList.map((it) => ({
            menuItemId: it.id,
            quantity: it.quantity,
          })),
        };

        const res = await api.createOrder(orderPayload);

        playOrderConfirmationSound(false);
        triggerConfetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.7 },
        });

        clearCart();
        await checkSession(tableId);
        if (onOrderSuccess) onOrderSuccess(`Order sent to Jungle Cafe 67 kitchen! Ticket #${res.order?.id?.slice(0, 8)}`);
        onClose();
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit order');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#1F1E1D]/50 backdrop-blur-xs transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10">
        <div className="w-screen max-w-md bg-[#FAF7F2] border-l border-[#E5DDD0] shadow-2xl flex flex-col justify-between text-[#1F1E1D]">
          {/* Header */}
          <div className="px-5 py-4 border-b border-[#E5DDD0] flex items-center justify-between bg-white">
            <div>
              <h2 className="font-editorial font-semibold text-xl text-[#1F1E1D] leading-tight">
                {isParcelTable(tableNumber)
                  ? hasActiveSession
                    ? 'Parcel Bill & Summary'
                    : 'Your Parcel Order'
                  : hasActiveSession
                  ? 'Table Bill & Summary'
                  : 'Your Table Order'}
              </h2>
              <p className="text-xs text-[#6B645B] font-medium mt-0.5">
                {isParcelTable(tableNumber) ? 'Parcel / Takeaway' : `Table #${tableNumber || '1'}`} &bull; Jungle Cafe 67, Eachanari
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => playOrderConfirmationSound(hasActiveSession)}
                className="p-2 text-[#6B645B] hover:text-[#D97757] hover:bg-[#FDF1EC] rounded-full transition cursor-pointer"
                title="Test Confirmation Chime"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-[#6B645B] hover:text-[#1F1E1D] hover:bg-[#EFEAE0] rounded-full transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {/* Active Bill */}
            {hasActiveSession && activeOrder && (
              <div className="bg-white rounded-2xl border border-[#E5DDD0] p-4 space-y-3 shadow-xs">
                <div className="flex items-center justify-between pb-2.5 border-b border-[#EFEAE0]">
                  <div className="flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-[#1F7A4C]" />
                    <span className="font-bold text-[#1F1E1D] text-sm">
                      Active Bill #{String(activeOrder?.id || '').slice(0, 8)}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider border ${
                      activeOrder.status === 'PENDING'
                        ? 'bg-[#FEF6E6] text-[#B4690E] border-[#F4DDA8]'
                        : activeOrder.status === 'PREPARING'
                        ? 'bg-[#FDF1EC] text-[#B35536] border-[#F0C6B6]'
                        : activeOrder.status === 'READY'
                        ? 'bg-[#EAF5EF] text-[#1F7A4C] border-[#B7DEC7]'
                        : 'bg-[#EFEAE0] text-[#5C564E] border-[#E5DDD0]'
                    }`}
                  >
                    {activeOrder.status === 'PENDING' ? 'Sent to Kitchen' : activeOrder.status}
                  </span>
                </div>

                {/* Editability Notice */}
                <div
                  className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
                    isOrderEditable
                      ? 'bg-[#EAF5EF] text-[#1F7A4C] border-[#B7DEC7]'
                      : 'bg-[#FAF7F2] text-[#5C564E] border-[#E5DDD0]'
                  }`}
                >
                  {isOrderEditable ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1F7A4C] animate-pulse shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-[#8A8277] shrink-0" />
                  )}
                  <span className="font-semibold leading-relaxed">
                    {isOrderEditable
                      ? (activeOrder.items || []).some((it) => it.status && it.status !== 'PENDING')
                        ? 'Extra items sent to kitchen — new pending items can still be cancelled before cooking starts.'
                        : 'Cooking has not started yet — you can cancel any item before preparation begins.'
                      : activeOrder.status === 'SERVED'
                      ? 'All dishes served! You can add more items or pay your bill anytime.'
                      : 'Cooking in progress — items are locked.'}
                  </span>
                </div>

                {/* Placed Items */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B645B]">
                      Items on Your Bill ({activeOrder.items?.length || 0})
                    </p>
                  </div>
                  {(activeOrder.items || []).map((it) => {
                    const itemName = it.name || it.item_name || '';
                    const itIsVeg =
                      it.is_veg !== undefined
                        ? Boolean(it.is_veg)
                        : !(
                            itemName.toLowerCase().includes('chicken') ||
                            itemName.toLowerCase().includes('mutton') ||
                            itemName.toLowerCase().includes('fish') ||
                            itemName.toLowerCase().includes('meat') ||
                            itemName.toLowerCase().includes('egg') ||
                            itemName.toLowerCase().includes('prawn')
                          );

                    return (
                      <div
                        key={it.id}
                        className="flex items-center justify-between text-xs py-2 border-b border-[#EFEAE0] last:border-0"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-bold text-[#B35536] bg-[#FDF1EC] px-2 py-0.5 rounded-md text-xs shrink-0 font-mono-num">
                            {it.quantity}x
                          </span>
                          <div
                            className={`w-3 h-3 border flex items-center justify-center shrink-0 rounded-2xs ${
                              itIsVeg ? 'border-[#1F7A4C]' : 'border-[#B9382C]'
                            }`}
                          >
                            <div
                              className={`w-1 h-1 rounded-full ${
                                itIsVeg ? 'bg-[#1F7A4C]' : 'bg-[#B9382C]'
                              }`}
                            />
                          </div>
                          <div className="min-w-0">
                            <span className="font-semibold text-[#1F1E1D] text-xs block truncate">{itemName}</span>
                            <span className="text-[10px] text-[#8A8277] font-mono-num">
                              ₹{parseFloat(it.price_at_order || 0).toFixed(2)} each
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="font-bold text-[#1F1E1D] text-xs font-mono-num">
                            ₹{parseFloat(it.line_total || it.price_at_order * it.quantity || 0).toFixed(2)}
                          </span>
                          {it.status === 'SERVED' ? (
                            <span className="text-[10px] text-[#1F7A4C] bg-[#EAF5EF] border border-[#B7DEC7] px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Served</span>
                            </span>
                          ) : it.status === 'READY' ? (
                            <span className="text-[10px] text-[#1F7A4C] bg-[#EAF5EF] border border-[#B7DEC7] px-2 py-0.5 rounded-md font-bold">
                              Ready
                            </span>
                          ) : it.status === 'PREPARING' ? (
                            <span className="text-[10px] text-[#B4690E] bg-[#FEF6E6] border border-[#F4DDA8] px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                              <Lock className="w-3 h-3" />
                              <span>Cooking</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={isRemovingItem}
                              onClick={() => handleRemoveActiveItem(it.id, it.order_id)}
                              className="px-2 py-1 text-[#B9382C] hover:text-white hover:bg-[#B9382C] border border-[#B9382C]/30 rounded-lg transition flex items-center gap-1 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Cancel</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bill Breakdown */}
                <div className="pt-2 border-t border-[#EFEAE0] space-y-1 text-xs font-mono-num">
                  <div className="flex justify-between text-[#6B645B]">
                    <span className="font-sans">Placed Subtotal</span>
                    <span>₹{parseFloat(activeOrder.subtotal || 0).toFixed(2)}</span>
                  </div>
                  {(activeDietaryStats?.vegCount > 0 || activeDietaryStats?.nonVegCount > 0) && (
                    <div className="flex justify-between text-[#6B645B] text-[11px] font-sans">
                      <span>Dietary Split</span>
                      <span className="font-semibold text-[#1F1E1D]">
                        {activeDietaryStats.vegCount > 0 ? `${activeDietaryStats.vegCount} Veg` : ''}
                        {activeDietaryStats.vegCount > 0 && activeDietaryStats.nonVegCount > 0 ? ' • ' : ''}
                        {activeDietaryStats.nonVegCount > 0 ? `${activeDietaryStats.nonVegCount} Non-Veg` : ''}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between font-extrabold text-[#1F1E1D] text-sm pt-1.5 border-t border-[#EFEAE0]">
                    <span className="font-sans">Current Active Bill</span>
                    <span className="text-[#1F7A4C]">
                      ₹{parseFloat(activeOrder?.total || activeOrder?.total_amount || 0).toFixed(2)}
                    </span>
                  </div>
                </div>

                {onOpenUpiModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenUpiModal({
                        amount: parseFloat(activeOrder?.total || activeOrder?.total_amount || 0),
                        orderId: activeOrder?.id,
                        tableNumber
                      });
                    }}
                    className="w-full py-2.5 bg-[#1F7A4C] hover:bg-[#19653E] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Pay Bill via UPI (QR / GPay / PhonePe)</span>
                  </button>
                )}
              </div>
            )}

            {/* New Selected Items */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#6B645B]">
                  {hasActiveSession ? 'Add More Items' : 'Selected Items'} ({itemsList.length})
                </span>
                {itemsList.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="text-xs text-[#B9382C] hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Clear all
                  </button>
                )}
              </div>

              {itemsList.length === 0 ? (
                <div className="py-6 px-4 text-center bg-white rounded-2xl border border-dashed border-[#DDD5C7]">
                  <p className="text-xs font-semibold text-[#1F1E1D]">
                    {hasActiveSession ? 'Want to order something else?' : 'Your cart is empty'}
                  </p>
                  <p className="text-xs text-[#6B645B] mt-1">
                    {hasActiveSession
                      ? 'Browse the Jungle Cafe 67 menu and tap "+ Add" on any drink or dish to add it to your running bill.'
                      : 'Tap "+ Add" on any item from the Jungle Cafe 67 menu to begin.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {itemsList.map((item) => {
                    const itemIsVeg =
                      item.is_veg !== undefined
                        ? Boolean(item.is_veg)
                        : !(
                            item.name?.toLowerCase().includes('chicken') ||
                            item.name?.toLowerCase().includes('mutton') ||
                            item.name?.toLowerCase().includes('fish') ||
                            item.name?.toLowerCase().includes('meat') ||
                            item.name?.toLowerCase().includes('egg') ||
                            item.name?.toLowerCase().includes('prawn')
                          );

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-3 rounded-xl bg-white border border-[#E5DDD0]"
                      >
                        <div className="flex-1 pr-3 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <div
                              className={`w-3 h-3 border flex items-center justify-center shrink-0 rounded-2xs ${
                                itemIsVeg ? 'border-[#1F7A4C]' : 'border-[#B9382C]'
                              }`}
                            >
                              <div
                                className={`w-1 h-1 rounded-full ${
                                  itemIsVeg ? 'bg-[#1F7A4C]' : 'bg-[#B9382C]'
                                }`}
                              />
                            </div>
                            <p className="font-bold text-[#1F1E1D] text-sm leading-tight truncate">{item.name}</p>
                          </div>
                          <p className="text-xs text-[#6B645B] mt-1 pl-4.5 font-mono-num">
                            ₹{parseFloat(item.price).toFixed(2)} &bull;{' '}
                            <span className={itemIsVeg ? 'text-[#1F7A4C] font-semibold' : 'text-[#B9382C] font-semibold'}>
                              {itemIsVeg ? 'Veg' : 'Non-Veg'}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="inline-flex items-center bg-[#FDF1EC] rounded-lg border border-[#D97757]/50">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="w-7 h-7 flex items-center justify-center text-[#B35536] hover:bg-[#D97757] hover:text-white rounded-l-lg transition cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-6 text-center text-xs font-bold text-[#1F1E1D] font-mono-num">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              className="w-7 h-7 flex items-center justify-center text-[#B35536] hover:bg-[#D97757] hover:text-white rounded-r-lg transition cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <span className="font-bold text-sm text-[#1F1E1D] w-16 text-right font-mono-num">
                            ₹{(parseFloat(item.price) * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {/* Dietary Breakdown */}
                  <div className="p-3 bg-white rounded-2xl border border-[#E5DDD0] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#1F1E1D] uppercase tracking-wider text-[11px]">
                        Dietary Summary
                      </span>
                      <span className="text-[11px] text-[#6B645B] font-semibold">
                        {(dietaryStats?.vegCount || 0) + (dietaryStats?.nonVegCount || 0)} items
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2.5 rounded-xl bg-[#EAF5EF] border border-[#B7DEC7]">
                        <span className="text-xs font-bold text-[#1F7A4C] block">Pure Veg</span>
                        <p className="text-base font-extrabold text-[#1F7A4C] font-mono-num">
                          ₹{parseFloat(dietaryStats?.vegSubtotal || dietaryStats?.vegTotal || 0).toFixed(2)}
                        </p>
                        <p className="text-[10px] text-[#1F7A4C]/80 font-medium">
                          {dietaryStats?.vegCount || 0} {dietaryStats?.vegCount === 1 ? 'item' : 'items'}
                        </p>
                      </div>

                      <div className="p-2.5 rounded-xl bg-[#FCEEEC] border border-[#F2C7C1]">
                        <span className="text-xs font-bold text-[#B9382C] block">Non-Veg</span>
                        <p className="text-base font-extrabold text-[#B9382C] font-mono-num">
                          ₹{parseFloat(dietaryStats?.nonVegSubtotal || dietaryStats?.nonVegTotal || 0).toFixed(2)}
                        </p>
                        <p className="text-[10px] text-[#B9382C]/80 font-medium">
                          {dietaryStats?.nonVegCount || 0} {dietaryStats?.nonVegCount === 1 ? 'item' : 'items'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Cooking Instructions */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#5C564E] mb-1.5">
                Notes for Kitchen / Barista
              </label>
              <textarea
                value={cookingNotes}
                onChange={(e) => setCookingNotes(e.target.value)}
                placeholder="E.g. Less sugar, extra ice, less spicy..."
                rows={2}
                className="w-full text-xs p-3 rounded-xl border border-[#E5DDD0] bg-white text-[#1F1E1D] placeholder-[#8A8277] focus:border-[#D97757] outline-none"
              />
            </div>

            {/* Customer Details for New Session */}
            {!hasActiveSession && (
              <div className="p-4 rounded-2xl bg-[#FDF1EC] border border-[#F0C6B6] space-y-3">
                <p className="text-xs font-bold text-[#B35536] uppercase tracking-wider">
                  Your Details for This Order
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Your Name"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-[#E5DDD0] bg-white text-[#1F1E1D] placeholder-[#8A8277] outline-none focus:border-[#D97757]"
                  />
                  <input
                    type="tel"
                    placeholder="Mobile Number"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-[#E5DDD0] bg-white text-[#1F1E1D] placeholder-[#8A8277] outline-none focus:border-[#D97757]"
                  />
                </div>

                <label className="flex items-start gap-2 text-[11px] text-[#5C564E] cursor-pointer pt-0.5">
                  <input
                    type="checkbox"
                    checked={consentCheck}
                    onChange={(e) => setConsentCheck(e.target.checked)}
                    className="mt-0.5 rounded accent-[#D97757]"
                  />
                  <span>
                    Save my details for live table order status &amp; digital receipt.
                  </span>
                </label>
              </div>
            )}

            {/* Split Bill Calculator */}
            <div className="pt-2 border-t border-[#E5DDD0]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#1F1E1D] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#D97757]" />
                  <span>Split Bill</span>
                </span>
                <div className="flex gap-1">
                  {[2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => handleCalculateSplit(n)}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg transition cursor-pointer ${
                        splitWays === n
                          ? 'bg-[#D97757] text-white'
                          : 'bg-white text-[#5C564E] hover:text-[#1F1E1D] border border-[#E5DDD0]'
                      }`}
                    >
                      {n}x
                    </button>
                  ))}
                </div>
              </div>
              {splitResult && (
                <div className="bg-white rounded-xl p-2.5 text-xs flex justify-between items-center border border-[#E5DDD0]">
                  <span className="text-[#5C564E]">Per person ({splitWays} friends):</span>
                  <span className="font-extrabold text-[#B35536] text-sm font-mono-num">
                    ₹{splitResult.perPersonShare} each
                  </span>
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="p-3 bg-[#FCEEEC] border border-[#F2C7C1] rounded-xl flex items-center gap-2 text-xs text-[#B9382C] font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-5 border-t border-[#E5DDD0] bg-white space-y-3">
            {hasActiveSession && itemsList.length === 0 ? (
              <div className="space-y-1.5 text-xs text-[#5C564E]">
                <div className="flex justify-between">
                  <span>Placed Subtotal</span>
                  <span className="font-semibold text-[#1F1E1D] font-mono-num">
                    ₹{parseFloat(activeOrder?.subtotal || 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-[#1F1E1D] pt-2 border-t border-[#EFEAE0]">
                  <span>Active Bill Total</span>
                  <span className="text-[#1F7A4C] font-mono-num">
                    ₹{parseFloat(activeOrder?.total || activeOrder?.total_amount || 0).toFixed(2)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 text-xs text-[#5C564E]">
                {hasActiveSession && activeOrder && (
                  <div className="flex justify-between pb-1 border-b border-[#EFEAE0]">
                    <span>Previous Bill</span>
                    <span className="font-semibold text-[#1F1E1D] font-mono-num">
                      ₹{parseFloat(activeOrder?.total || activeOrder?.total_amount || 0).toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>{hasActiveSession ? 'New Items Subtotal' : 'Order Subtotal'}</span>
                  <span className="font-semibold text-[#1F1E1D] font-mono-num">
                    ₹{parseFloat(subtotal || 0).toFixed(2)}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#1F7A4C] font-semibold">
                    <span>Discount</span>
                    <span className="font-mono-num">-₹{parseFloat(discountAmount || 0).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-extrabold text-[#1F1E1D] pt-2 border-t border-[#EFEAE0]">
                  <span>{hasActiveSession ? 'Combined Total' : 'Grand Total'}</span>
                  <span className="text-[#1F7A4C] font-mono-num">
                    ₹{(hasActiveSession && activeOrder
                      ? parseFloat(activeOrder?.total || 0) + parseFloat(grandTotal || 0)
                      : parseFloat(grandTotal || 0)
                    ).toFixed(2)}
                  </span>
                </div>
              </div>
            )}

            {hasActiveSession && itemsList.length === 0 ? (
              <div className="space-y-2">
                {onOpenUpiModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenUpiModal({
                        amount: parseFloat(activeOrder?.total || activeOrder?.total_amount || 0),
                        orderId: activeOrder?.id,
                        tableNumber
                      });
                    }}
                    className="w-full py-3.5 bg-[#1F7A4C] hover:bg-[#19653E] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Pay Bill via Dynamic UPI</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3 bg-[#EFEAE0] hover:bg-[#E5DDD0] text-[#1F1E1D] font-bold text-xs uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>+ Browse Menu to Add More</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={isSubmitting || itemsList.length === 0}
                onClick={handlePlaceOrder}
                className="w-full py-3.5 bg-[#D97757] hover:bg-[#C46343] disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
              >
                {isSubmitting ? (
                  <span>Sending to Kitchen...</span>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {hasActiveSession
                        ? `Add ${itemsList.length} Item${itemsList.length > 1 ? 's' : ''} to Order`
                        : isParcelTable(tableNumber)
                        ? 'Confirm & Place Parcel Order'
                        : 'Confirm & Place Order'}
                    </span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
