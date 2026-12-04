import { salonInfo } from '../seed'

export function BrandLogo({ dark = false, subtitle }) {
  return (
    <div className="group flex items-center gap-3">
      {/* Custom Monogram Mark */}
      <div
        className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-transform duration-300 group-hover:scale-105 ${
          dark
            ? 'border-[#E7C6B9]/40 bg-[#E7C6B9] text-[#2A221E]'
            : 'border-[#3E322C] bg-[#2A221E] text-[#E7C6B9]'
        }`}
      >
        <span className="font-display text-base font-bold tracking-tight">ON</span>
        <span
          className={`pointer-events-none absolute inset-1 rounded-full border ${
            dark ? 'border-[#2A221E]/20' : 'border-[#E7C6B9]/30'
          }`}
        />
      </div>

      <div>
        <span
          className={`font-display block text-xl font-semibold leading-none tracking-wide ${
            dark ? 'text-white' : 'text-[#2A221E]'
          }`}
        >
          {salonInfo.brandName}
        </span>
        <span
          className={`mt-1 block text-[10px] uppercase tracking-[0.22em] ${
            dark ? 'text-[#C8B7AE]' : 'text-[#8C766A]'
          }`}
        >
          {subtitle || 'Nail & Salon'}
        </span>
      </div>
    </div>
  )
}
