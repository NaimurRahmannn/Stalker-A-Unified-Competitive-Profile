import Image from "next/image";

export function StalkerBrand({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-display text-[1.375rem] font-bold leading-none tracking-[-0.03em] text-slate-950 ${className}`}>
      <Image src="/images/scout/Stalker-Mark.svg" alt="" width={68} height={32} loading="eager" unoptimized className="h-auto w-12" />
      Stalker
    </span>
  );
}
