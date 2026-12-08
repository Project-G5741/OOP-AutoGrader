import { FastForward } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';

export function AutoSkipToggleButton({ enabled = false, onToggle, className = '' }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={onToggle}
      className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-extrabold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] ${
        enabled
          ? 'border-[#D97706] bg-[#2B180A] text-[#FEF3C7] shadow-[0_4px_14px_rgba(43,24,10,0.28)] hover:bg-[#3D2410]'
          : 'border-[#DFB66C] bg-[#FFFBF0]/92 text-[#5C3A16] shadow-sm hover:border-[#C9963B] hover:bg-white'
      } ${className}`}
    >
      <FastForward
        className={`h-3.5 w-3.5 shrink-0 ${enabled ? 'text-[#FBBF24]' : 'text-[#B4690E]'}`}
      />
      <span>Auto Skip</span>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 transition-colors ${
          enabled ? 'bg-[#F59E0B]' : 'bg-[#E5D2B0]'
        }`}
      >
        <span
          className={`block h-3 w-3 rounded-full shadow-sm ${
            prefersReducedMotion ? '' : 'transition-transform duration-150'
          } ${enabled ? 'translate-x-3 bg-[#FFFBEB]' : 'translate-x-0 bg-[#FFFDF7]'}`}
        />
      </span>
    </button>
  );
}
