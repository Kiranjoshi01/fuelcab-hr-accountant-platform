export function FuelCabLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* FuelCab curved forest-green swoosh + emblem */}
      <svg
        viewBox="0 0 48 48"
        className={compact ? 'h-8 w-8 shrink-0' : 'h-10 w-10 shrink-0'}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="24" cy="24" r="22" className="fill-[#1D523B]/10 dark:fill-[#7AC93B]/15" />
        <path
          d="M11 30.5C13.8 18.5 23.5 11 36 12C29.5 15.8 25.5 22.2 24.5 31.5C20.5 29.8 15.8 29.5 11 30.5Z"
          className="fill-[#1D523B] dark:fill-[#7AC93B]"
        />
        <circle cx="31.5" cy="28.5" r="5.5" className="fill-[#F97316]" />
      </svg>
      <div className="leading-none">
        <div className="flex items-baseline text-[21px] font-extrabold tracking-tight">
          <span className="text-[#1D523B] dark:text-[#86EFAC]">FUEL</span>
          <span className="text-[#F97316]">CAB</span>
        </div>
        {!compact && (
          <div className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#1D523B]/80 dark:text-emerald-200/70">
            Service For Your Comfort
          </div>
        )}
      </div>
    </div>
  );
}
