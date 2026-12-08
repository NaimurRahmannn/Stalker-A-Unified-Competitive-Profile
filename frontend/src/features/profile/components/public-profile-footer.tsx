import Image from "next/image";
import Link from "next/link";

export function PublicProfileFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
        <Link href="/" aria-label="STALKER home" className="flex min-h-11 items-center rounded-sm focus-visible:outline-teal-800">
          <Image
            src="/images/stalker_main_logo_lockup_transparent_generated.png"
            alt="STALKER"
            width={130}
            height={49}
            className="h-auto w-24 object-contain"
          />
        </Link>
        <p className="text-xs text-slate-600">© {new Date().getFullYear()} STALKER</p>
      </div>
    </footer>
  );
}
