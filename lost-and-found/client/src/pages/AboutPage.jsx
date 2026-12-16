import { Link } from 'react-router-dom';
import { CheckCircle2, HeartHandshake, Lock, ShieldCheck, Users } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14">
      <div className="text-center max-w-3xl mx-auto">
        <span className="text-xs font-bold uppercase tracking-widest text-indigo-300">
          About Lost &amp; Found
        </span>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-white mt-2">
          Built to Reunite People With What Matters Most
        </h1>
        <p className="mt-5 text-lg text-slate-300 leading-relaxed">
          Lost &amp; Found replaces scattered bulletin boards and risky public phone posts with one modern, searchable, privacy-respecting community hub.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Privacy First</h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Your Gmail address is never exposed publicly on listings. Interested users contact you through secure in-app messaging.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Moderated Community</h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Users can flag suspicious or fake posts, and our admin team reviews reports promptly to keep the platform trustworthy.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Verified Handovers</h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Ask claimants to describe hidden identifying details via chat and arrange handovers in well-lit public places.
          </p>
        </div>
      </div>

      <div className="bg-slate-900 text-white rounded-3xl p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-8">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
            Safe Handover Checklist
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              Always verify unique details (wallpaper, engraving, bag contents) before meeting.
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              Meet at busy public locations like transit security desks, libraries, or cafés.
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              Mark your item as Reunited once returned so community stats stay accurate.
            </li>
          </ul>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 shrink-0">
          <Link
            to="/browse"
            className="px-6 py-3 rounded-xl bg-white text-slate-900 font-bold text-sm hover:bg-slate-100 text-center"
          >
            Browse Items
          </Link>
          <Link
            to="/report-found"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-500"
          >
            <HeartHandshake className="w-4 h-4" />
            Report Found
          </Link>
        </div>
      </div>
    </div>
  );
}
