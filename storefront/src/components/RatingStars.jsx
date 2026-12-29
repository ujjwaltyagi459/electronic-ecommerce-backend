import React from 'react';
import { Star } from 'lucide-react';

export default function RatingStars({ rating = 0, count }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-3.5 w-3.5 ${
              star <= Math.round(rating)
                ? 'fill-amber-400 text-amber-400'
                : 'fill-slate-200 text-slate-200'
            }`}
          />
        ))}
      </div>
      <span className="text-xs font-medium text-slate-600">
        {rating.toFixed(1)}
        {typeof count === 'number' && (
          <span className="ml-1 text-slate-400">({count})</span>
        )}
      </span>
    </div>
  );
}
