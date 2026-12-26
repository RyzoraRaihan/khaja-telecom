import { Star } from "lucide-react";

export function RatingStars({ rating, size = 14, showValue = false }: { rating: number; size?: number; showValue?: boolean }) {
  const rounded = Math.round(rating * 2) / 2;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Rated ${rating} out of 5`}>
      <span className="inline-flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            width={size}
            height={size}
            strokeWidth={1.5}
            className={n <= rounded ? "fill-amber-400 text-amber-400" : "text-line"}
            aria-hidden="true"
          />
        ))}
      </span>
      {showValue ? <span className="text-xs text-muted">{rating.toFixed(1)}</span> : null}
    </span>
  );
}
