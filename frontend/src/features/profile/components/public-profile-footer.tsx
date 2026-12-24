import Link from "next/link";
import { StalkerBrand } from "@/components/shared/stalker-brand";

export function PublicProfileFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[78rem] flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
        <Link href="/" aria-label="STALKER home" className="flex min-h-11 items-center rounded-sm focus-visible:outline-primary">
          <StalkerBrand />
        </Link>
        <p className="text-xs text-slate-600">© {new Date().getFullYear()} STALKER</p>
      </div>
    </footer>
  );
}
