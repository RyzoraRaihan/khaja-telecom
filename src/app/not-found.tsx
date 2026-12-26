import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 py-16 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">This page was not found</h1>
      <p className="mt-3 max-w-md text-sm text-ink-soft">
        The link may be old or the product may have moved. Try the homepage, the product catalogue or search.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn btn-dark">Go to homepage</Link>
        <Link href="/products" className="btn btn-outline">Browse products</Link>
        <Link href="/track" className="btn btn-outline">Track an order</Link>
      </div>
    </div>
  );
}
