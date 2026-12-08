import React from 'react';
import { Plus, Minus, Flame, Sparkles } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function MenuItemCard({ item }) {
  const { cartItems, addItem, updateQuantity } = useCart();
  const cartItem = cartItems?.[item.id];
  const count = cartItem ? cartItem.quantity : 0;
  const isAvailable = item.is_available !== false && item.available !== false;

  const fallbackImages = {
    'mojito': '/menu-images/B_04_01_mint_mojito.png',
    'ice cream': '/menu-images/B_04_02_brownie_with_ice_cream.png',
    'coffee & milk': '/menu-images/A_06_03_cold_coffee.png',
    'juice': '/menu-images/A_06_08_watermelon_juice.png',
    'fried chicken': '/menu-images/krish_fried_chicken_strips_6pcs.jpg',
    'french fries': '/menu-images/A_07_01_french_fries.png',
    'sandwich': '/menu-images/A_07_06_chicken_sandwich.png',
    'snacks': '/menu-images/B_04_03_chicken_popcorn.png',
    'bun': '/menu-images/krish_bun_butter_jam.jpg',
    'maggi': '/menu-images/krish_masala_maggi.jpg',
    'bread omblate': '/menu-images/B_04_05_bread_omblate.png',
    'briyani': '/menu-images/B_01_01_chicken_biryani.png',
    'fried rice': '/menu-images/B_01_05_chicken_fried_rice.png',
    'noodles': '/menu-images/B_02_01_chicken_noodles.png',
    'parotta': '/menu-images/B_03_05_chilli_parotta.png',
    'others': '/menu-images/B_03_04_curd_rice_chicken_65.png',
    'omblate': '/menu-images/B_03_01_omblate.png',
  };

  const categoryKey = (item.category || '').toLowerCase();
  const displayImage =
    item.photo_url ||
    item.image_url ||
    fallbackImages[categoryKey] ||
    '/menu-images/A_06_03_cold_coffee.png';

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

  const origPrice = item.original_price ? parseFloat(item.original_price) : null;
  const currentPrice = parseFloat(item.price || 0);
  const hasOffer = origPrice && origPrice > currentPrice;
  const discountPercent = hasOffer ? Math.round(((origPrice - currentPrice) / origPrice) * 100) : 0;
  const offerBadgeText = item.offer_badge || (hasOffer ? `${discountPercent}% OFF` : null);

  const isSpicy =
    item.spicy ||
    item.name.toLowerCase().includes('schezwan') ||
    item.name.toLowerCase().includes('peri peri') ||
    item.name.toLowerCase().includes('chilly') ||
    item.name.toLowerCase().includes('chilli');

  return (
    <div
      className={`group relative claude-card rounded-2xl p-3 sm:p-4 transition-all duration-200 flex flex-col justify-between ${
        !isAvailable
          ? 'opacity-60'
          : count > 0
          ? 'border-[#2D5A27] ring-1 ring-[#2D5A27]/25 shadow-[0_6px_20px_rgba(45,90,39,0.12)]'
          : 'hover:border-[#2D5A27]/55 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(45,90,39,0.10)]'
      }`}
    >
      <div>
        {/* Image Frame */}
        <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-[#EFEAE0] mb-3 border border-[#E5DDD0]">
          <img
            src={displayImage}
            alt={item.name}
            className={`w-full h-full object-cover transition-transform duration-500 ease-out ${
              isAvailable ? 'group-hover:scale-105' : 'grayscale'
            }`}
            loading="lazy"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = fallbackImages[categoryKey] || '/menu-images/A_06_03_cold_coffee.png';
            }}
          />

          {/* Subtle bottom gradient for badge legibility */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/10 pointer-events-none" />

          {/* Veg / Non-Veg Official Indicator */}
          <div className="absolute top-2 left-2 bg-white/95 backdrop-blur-xs p-1 rounded-md border border-[#E5DDD0] shadow-xs">
            <div
              className={`w-3.5 h-3.5 border-[1.5px] rounded-2xs flex items-center justify-center ${
                isVeg ? 'border-[#1F7A4C]' : 'border-[#B9382C]'
              }`}
            >
              <div
                className={`w-1.5 h-1.5 rounded-full ${
                  isVeg ? 'bg-[#1F7A4C]' : 'bg-[#B9382C]'
                }`}
              />
            </div>
          </div>

          {/* Offer / Chef Pick Ribbon */}
          {offerBadgeText && isAvailable && (
            <div className="absolute top-2 right-2 bg-[#D97757] text-white text-[10px] font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-full shadow-sm flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5" />
              <span>{offerBadgeText}</span>
            </div>
          )}

          {/* Spicy Indicator */}
          {!offerBadgeText && isSpicy && (
            <div
              className="absolute top-2 right-2 bg-[#FCEEEC]/95 text-[#B9382C] px-2 py-0.5 rounded-full shadow-xs border border-[#B9382C]/25 flex items-center gap-1 text-[10px] font-bold"
              title="Spicy"
            >
              <Flame className="w-3 h-3" />
              <span>Spicy</span>
            </div>
          )}

          {/* Sold Out Overlay */}
          {!isAvailable && (
            <div className="absolute inset-0 bg-[#1F1E1D]/75 backdrop-blur-xs flex flex-col items-center justify-center p-2 text-center">
              <span className="bg-white text-[#1F1E1D] font-bold text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                Sold Out
              </span>
              <span className="text-[10px] text-[#E5DDD0] font-medium mt-1">Back soon</span>
            </div>
          )}
        </div>

        {/* Category Tag + Title + Description */}
        <div className="space-y-1">
          {item.category && (
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#2D5A27]">
              {item.category}
            </span>
          )}
          <h3 className="font-bold text-[#2B1E16] text-sm sm:text-[15px] leading-snug group-hover:text-[#2D5A27] transition-colors">
            {item.name}
          </h3>
          <p className="text-xs text-[#5C564E] line-clamp-2 leading-relaxed">
            {item.description || 'Prepared fresh to order at Jungle Cafe 67.'}
          </p>
        </div>
      </div>

      {/* Price & Prominent Add Control */}
      <div className="mt-3 pt-3 border-t border-[#E6ECE0] flex items-center justify-between gap-2">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-base sm:text-lg font-extrabold text-[#2B1E16] font-mono-num">
              ₹{currentPrice.toFixed(0)}
            </span>
            {hasOffer && (
              <span className="text-xs font-medium text-[#8A8277] line-through font-mono-num">
                ₹{origPrice.toFixed(0)}
              </span>
            )}
          </div>
          {hasOffer && (
            <p className="text-[10px] text-[#2D5A27] font-bold">
              Save ₹{(origPrice - currentPrice).toFixed(0)}
            </p>
          )}
        </div>

        {isAvailable ? (
          count > 0 ? (
            <div className="inline-flex items-center bg-[#EAF3E6] rounded-xl border border-[#2D5A27] p-0.5 shadow-2xs">
              <button
                type="button"
                onClick={() => updateQuantity(item.id, count - 1)}
                className="w-7 h-7 flex items-center justify-center rounded-lg text-[#2D5A27] hover:bg-[#2D5A27] hover:text-white transition cursor-pointer"
                aria-label={`Remove one ${item.name}`}
              >
                <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
              <span className="w-7 text-center text-xs font-extrabold text-[#2B1E16] font-mono-num">
                {count}
              </span>
              <button
                type="button"
                onClick={() => updateQuantity(item.id, count + 1)}
                className="w-7 h-7 flex items-center justify-center rounded-lg text-[#2D5A27] hover:bg-[#2D5A27] hover:text-white transition cursor-pointer"
                aria-label={`Add one more ${item.name}`}
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addItem(item)}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#2D5A27] hover:bg-[#23471E] text-white shadow-xs transition active:scale-95 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
              <span>Add</span>
            </button>
          )
        ) : (
          <span className="text-[11px] font-semibold text-[#8A8277] px-2 py-1 bg-[#EEF3E7] rounded-lg">
            Unavailable
          </span>
        )}
      </div>
    </div>
  );
}
