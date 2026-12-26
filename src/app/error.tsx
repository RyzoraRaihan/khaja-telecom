"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Page error", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-16 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">We could not load this page</h1>
      <p className="mt-3 max-w-md text-sm text-ink-soft">
        Please try again. If the problem continues, call us on 01886-996632 and we will help.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn btn-dark">Try again</button>
        <Link href="/" className="btn btn-outline">Go to homepage</Link>
      </div>
    </div>
  );
}
