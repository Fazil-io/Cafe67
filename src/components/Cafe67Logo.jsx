import React from 'react';

/**
 * Jungle Cafe 67 Brand Logo Component
 * Uses the shop's official transparent logo (/jungle_cafe_67_logo.png)
 * paired with Claude-style editorial typography.
 */
export default function Cafe67Logo({
  size = 'md', // 'sm' | 'md' | 'lg' | 'xl'
  showWordmark = true,
  showLocation = false,
  className = '',
}) {
  const imgDims = {
    sm: 'h-10 w-auto',
    md: 'h-14 w-auto',
    lg: 'h-24 w-auto',
    xl: 'h-32 w-auto',
  }[size] || 'h-14 w-auto';

  const titleClass = {
    sm: 'text-base sm:text-lg',
    md: 'text-xl sm:text-2xl',
    lg: 'text-2xl sm:text-3xl',
    xl: 'text-3xl sm:text-4xl',
  }[size] || 'text-xl sm:text-2xl';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <img
        src="/jungle_cafe_67_logo.png"
        alt="Jungle Cafe 67"
        className={`${imgDims} object-contain drop-shadow-[0_3px_10px_rgba(31,30,29,0.14)] shrink-0`}
      />

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className={`${titleClass} font-editorial font-semibold text-[#1F1E1D] tracking-tight`}>
            Jungle <span className="text-[#D97757]">Cafe 67</span>
          </span>
          {showLocation && (
            <span className="text-[11px] font-medium text-[#2D5A27] mt-1 tracking-wide">
              Eachanari &bull; Coimbatore
            </span>
          )}
        </div>
      )}
    </div>
  );
}
