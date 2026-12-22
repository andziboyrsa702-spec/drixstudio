import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#000000] p-6 text-[#f4f4f4]">
      <div className="w-full max-w-md rounded-lg border border-[#1d1d1d] bg-[#0e0e0e] p-8 text-center">
        <div className="font-mono text-xs uppercase tracking-[0.22em] text-[#ed1c2b]">404</div>
        <h1 className="mt-2 text-lg font-semibold text-white">Page not found</h1>
        <p className="mt-1.5 text-xs text-[#8a8a8a]">
          That studio route does not exist or may have been moved.
        </p>
        <div className="mt-5 flex items-center justify-center gap-2">
          <Link
            href="/"
            className="inline-flex h-8 items-center rounded bg-[#c91522] px-4 text-xs font-medium text-white hover:bg-[#ed1c2b]"
          >
            Open Overview
          </Link>
          <Link
            href="/projects"
            className="inline-flex h-8 items-center rounded border border-[#2d2d2d] bg-[#161616] px-4 text-xs text-[#d4d4d4] hover:border-[#525252] hover:text-white"
          >
            Projects
          </Link>
        </div>
      </div>
    </div>
  );
}
