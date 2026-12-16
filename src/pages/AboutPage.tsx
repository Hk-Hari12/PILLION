import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, ShieldCheck, Star, Users } from 'lucide-react';
import { PublicLayout } from '../components/layout/PublicLayout';

const ABOUT_IMAGE = '/src/assets/images/about_companions_road_1796629065882.jpg';

export function AboutPage() {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#18A999] mb-3">About PILLION</p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#102B3F] dark:text-white tracking-tight leading-tight">
              Making every intercity mile shared, dependable, and human
            </h1>
            <p className="mt-5 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Millions of highway seats travel empty every weekend between neighboring cities,
              campuses, and coastal getaways. PILLION connects everyday drivers with passengers
              heading down the same highway so both sides travel smarter.
            </p>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Every seat request is approved directly by the driver, every vehicle is registered
              with real seating limits, and every completed ride contributes to a transparent
              reputation record.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/find-rides"
                className="px-5 py-2.5 rounded-xl bg-[#102B3F] hover:bg-[#1A3E59] dark:bg-[#18A999] dark:text-[#0B1620] text-white font-semibold text-sm transition-colors"
              >
                Explore Rides
              </Link>
              <Link
                to="/register"
                className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-[#1E3548] text-[#102B3F] dark:text-white font-semibold text-sm hover:bg-slate-100 dark:hover:bg-[#132636] transition-colors"
              >
                Create Free Account
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[320px] rounded-2xl overflow-hidden bg-[#102B3F]/10 border border-slate-200 dark:border-[#1E3548]">
              {!imgFailed ? (
                <img
                  src={ABOUT_IMAGE}
                  alt="Three road-trip companions loading weekend bags into a car at a mountain overlook"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-10 text-center bg-[#102B3F] text-white">
                  <div>
                    <Compass className="h-10 w-10 text-[#18A999] mx-auto mb-3" />
                    <p className="font-display text-lg font-bold">Travel Together. Go Further.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white dark:bg-[#0E1D2B] border-t border-slate-200 dark:border-[#1E3548]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <h2 className="font-display text-2xl font-bold text-[#102B3F] dark:text-white mb-10">
            Core principles of the PILLION network
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-2.5">
              <ShieldCheck className="h-6 w-6 text-[#18A999]" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-[#102B3F] dark:text-white">
                Driver approval & contact privacy
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Drivers choose who rides in their car. Direct phone numbers are shared only after a
                seat request is confirmed, keeping personal contact details protected until both sides agree.
              </p>
            </div>
            <div className="space-y-2.5">
              <Users className="h-6 w-6 text-[#18A999]" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-[#102B3F] dark:text-white">
                One dual-role community
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                There is no rigid wall between drivers and passengers. Travel as a passenger today,
                register your car tomorrow, and manage both sides from a single workspace.
              </p>
            </div>
            <div className="space-y-2.5">
              <Star className="h-6 w-6 text-[#F4B942]" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-[#102B3F] dark:text-white">
                Verified post-journey reviews
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Only passengers with an accepted booking on a completed ride can submit a rating,
                limited strictly to one review per booking so scores remain trustworthy.
              </p>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
