import React, { useState } from 'react';
import { X, Droplets, Utensils, Receipt, BellRing, Check } from 'lucide-react';
import { api } from '../api';

export default function ServiceCallModal({
  isOpen,
  onClose,
  tableId,
  tableNumber,
  sessionToken,
  sessionLabel,
  customerName,
  onCallSuccess
}) {
  const [selectedType, setSelectedType] = useState('WATER');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  if (!isOpen) return null;

  const requestOptions = [
    { type: 'WATER', label: 'Drinking Water', icon: Droplets, desc: 'Fresh chilled or regular water' },
    { type: 'CUTLERY', label: 'Cutlery & Napkins', icon: Utensils, desc: 'Extra spoons, forks & tissues' },
    { type: 'BILL', label: 'Request Bill', icon: Receipt, desc: 'Ready for table checkout' },
    { type: 'CALL_WAITER', label: 'Call Staff', icon: BellRing, desc: 'General table assistance' },
  ];

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await api.callWaiter(tableId, selectedType, note, sessionToken, sessionLabel, customerName);
      setSentSuccess(true);
      setTimeout(() => {
        setSentSuccess(false);
        if (onCallSuccess) onCallSuccess(`Jungle Cafe 67 staff alerted for ${selectedType.replace('_', ' ')}!`);
        onClose();
      }, 1200);
    } catch (err) {
      alert(err.message || 'Failed to call staff');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F1E1D]/55 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-sm bg-[#FAF7F2] rounded-3xl p-5 sm:p-6 shadow-2xl border border-[#E5DDD0] text-[#1F1E1D]">
        <div className="flex items-center justify-between pb-3 border-b border-[#E5DDD0]">
          <div>
            <h3 className="font-editorial font-semibold text-lg text-[#1F1E1D]">
              {Number(tableNumber) === 0 ? 'Parcel Counter' : `Table #${tableNumber}`}
              {sessionLabel ? ` • ${sessionLabel}` : ''}
            </h3>
            <p className="text-xs text-[#6B645B]">How can our Jungle Cafe 67 team assist you?</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#6B645B] hover:text-[#1F1E1D] rounded-full hover:bg-[#EFEAE0] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {sentSuccess ? (
          <div className="py-8 text-center space-y-2.5">
            <div className="w-12 h-12 bg-[#EAF5EF] text-[#1F7A4C] border border-[#B7DEC7] rounded-full flex items-center justify-center mx-auto">
              <Check className="w-6 h-6 stroke-[3]" />
            </div>
            <p className="font-bold text-[#1F1E1D] text-sm">Staff Notified!</p>
            <p className="text-xs text-[#5C564E]">
              {Number(tableNumber) === 0
                ? 'Someone at the Jungle Cafe 67 Parcel Counter will assist you shortly.'
                : `A Jungle Cafe 67 team member is heading to Table #${tableNumber}.`}
            </p>
          </div>
        ) : (
          <div className="py-4 space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              {requestOptions.map((opt) => {
                const Icon = opt.icon;
                const isSelected = selectedType === opt.type;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => setSelectedType(opt.type)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#FDF1EC] border-[#D97757] ring-1 ring-[#D97757]/30'
                        : 'bg-white border-[#E5DDD0] hover:border-[#D97757]/50'
                    }`}
                  >
                    <Icon className={`w-5 h-5 mb-1.5 ${isSelected ? 'text-[#D97757]' : 'text-[#6B645B]'}`} />
                    <p className="text-xs font-bold text-[#1F1E1D]">{opt.label}</p>
                    <p className="text-[11px] text-[#6B645B] leading-tight mt-0.5">{opt.desc}</p>
                  </button>
                );
              })}
            </div>

            <div>
              <input
                type="text"
                placeholder="Optional note (e.g. 2 glasses, warm water)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full text-xs p-3 rounded-xl border border-[#E5DDD0] bg-white text-[#1F1E1D] placeholder-[#8A8277] outline-none focus:border-[#D97757]"
              />
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmit}
              className="w-full py-3 bg-[#D97757] hover:bg-[#C46343] text-white font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-sm cursor-pointer disabled:opacity-40"
            >
              {isSubmitting ? 'Notifying Staff...' : 'Send Request to Staff'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
