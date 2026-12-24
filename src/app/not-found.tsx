import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#000000] p-6 text-[#f5f5f7]">
      <div className="w-full max-w-md rounded-lg border border-white/[0.08] bg-[rgba(8,8,12,0.68)] p-8 text-center">
        <div className="font-mono text-xs uppercase tracking-[0.22em] text-[#ff453a]">404</div>
        <h1 className="mt-2 text-lg font-semibold text-white">Page not found</h1>
        <p className="mt-1.5 text-xs text-[#a1a1aa]">
          That studio route does not exist or may have been moved.
        </p>
        <div className="mt-5 flex items-center justify-center gap-2">
          <Link
            href="/"
            className="inline-flex h-8 items-center rounded bg-[#d11a2a] px-4 text-xs font-medium text-white hover:bg-[#d11a2a]"
          >
            Open Overview
          </Link>
          <Link
            href="/projects"
            className="inline-flex h-8 items-center rounded border border-white/[0.08] bg-[rgba(18,18,24,0.58)] px-4 text-xs text-[#f5f5f7] hover:border-white/[0.16] hover:text-white"
          >
            Projects
          </Link>
        </div>
      </div>
    </div>
  );
}
