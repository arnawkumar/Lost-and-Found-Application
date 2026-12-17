import { Link } from 'react-router-dom';
import { Calendar, MapPin, ArrowRight, CheckCircle2, ShieldCheck, Tag } from 'lucide-react';
import { resolveImageUrl } from '../api/axios';
import CategoryIcon from './CategoryIcon';

export default function ItemCard({ item }) {
  const isLost = item.type === 'lost';
  const isReunited = item.status === 'reunited';
  const formattedDate = item.date
    ? new Date(item.date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Unknown date';

  const imgSrc = resolveImageUrl(item.imageUrl);

  return (
    <article className="group flex flex-col bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-1 transition-all duration-300">
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={item.itemName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-indigo-50 text-slate-400">
            <CategoryIcon categoryName={item.category} className="w-12 h-12 mb-2 text-indigo-300" />
            <span className="text-xs font-medium text-slate-400">No photo provided</span>
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold tracking-wide uppercase shadow-sm backdrop-blur-md ${
              isLost
                ? 'bg-rose-600/90 text-white'
                : 'bg-emerald-600/90 text-white'
            }`}
          >
            {isLost ? 'Lost' : 'Found'}
          </span>

          {isReunited ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-600/95 text-white shadow-sm">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Reunited
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/95 text-white shadow-sm">
              Active
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 p-5 flex flex-col">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 mb-2">
          <Tag className="w-3.5 h-3.5" />
          <span>{item.category}</span>
        </div>

        <h3 className="text-lg font-bold text-slate-900 line-clamp-1 group-hover:text-indigo-600 transition-colors">
          {item.itemName}
        </h3>

        <p className="mt-1.5 text-sm text-slate-600 line-clamp-2 flex-1">
          {item.description}
        </p>

        <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{item.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{formattedDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Condition: {item.condition || 'Unknown'}</span>
          </div>
        </div>

        <Link
          to={`/items/${item._id}`}
          className="mt-4 inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-indigo-600 transition-colors"
        >
          View Details
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </article>
  );
}
