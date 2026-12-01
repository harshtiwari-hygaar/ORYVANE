import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <title>Page Not Found | ORYVANE</title>
      <meta name="robots" content="noindex, nofollow" />
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-red-700">
          Error 404
        </p>
        <h1 className="mt-2 text-3xl font-bold text-gray-900">Page Not Found</h1>
        <p className="mt-3 text-sm text-gray-600">
          Sorry, the page you requested could not be found on ORYVANE. Explore our latest arrivals or return to the homepage.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/new-arrivals/men"
            className="rounded bg-black px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-gray-800"
          >
            Shop New Arrivals
          </Link>
          <Link
            href="/"
            className="rounded border border-gray-300 px-6 py-3 text-xs font-bold uppercase tracking-wider text-gray-800 hover:border-black"
          >
            Go to Homepage
          </Link>
        </div>
      </div>
    </>
  );
}
