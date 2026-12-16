import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { PublicLayout } from '../components/layout/PublicLayout';

export function NotFoundPage() {
  return (
    <PublicLayout>
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <Compass className="h-10 w-10 text-[#18A999] mx-auto mb-4" aria-hidden="true" />
        <p className="font-mono text-xs font-semibold text-[#18A999] mb-2">404</p>
        <h1 className="font-display text-3xl font-extrabold text-[#102B3F] dark:text-white tracking-tight">
          Page not found
        </h1>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
          The route you requested does not exist or may have been moved.
        </p>
        <div className="mt-7 flex items-center justify-center gap-3">
          <Link
            to="/"
            className="px-5 py-2.5 rounded-xl bg-[#102B3F] hover:bg-[#1A3E59] dark:bg-[#18A999] dark:text-[#0B1620] text-white text-sm font-semibold transition-colors"
          >
            Go Home
          </Link>
          <Link
            to="/find-rides"
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-[#1E3548] text-sm font-semibold text-[#102B3F] dark:text-white hover:bg-slate-50 dark:hover:bg-[#132636]"
          >
            Find Rides
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
