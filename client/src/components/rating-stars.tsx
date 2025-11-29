import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface RatingStarsProps {
  rating: number;
  onRate?: (rating: number) => void;
  readonly?: boolean;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

export function RatingStars({
  rating,
  onRate,
  readonly = false,
  size = "md",
  showLabel = false,
}: RatingStarsProps) {
  const [hoverRating, setHoverRating] = useState(0);

  const sizes = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };

  const handleClick = (value: number) => {
    if (!readonly && onRate) {
      onRate(value);
    }
  };

  const displayRating = hoverRating || rating;

  return (
    <div className="flex items-center gap-1">
      <div
        className={cn(
          "flex items-center gap-0.5",
          !readonly && "cursor-pointer"
        )}
      >
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            disabled={readonly}
            onClick={() => handleClick(value)}
            onMouseEnter={() => !readonly && setHoverRating(value)}
            onMouseLeave={() => !readonly && setHoverRating(0)}
            className={cn(
              "transition-colors focus:outline-none disabled:cursor-default",
              !readonly && "hover:scale-110"
            )}
            data-testid={`button-star-${value}`}
            aria-label={`Rate ${value} stars`}
          >
            <Star
              className={cn(
                sizes[size],
                "transition-colors",
                value <= displayRating
                  ? "fill-yellow-400 text-yellow-400"
                  : "fill-transparent text-muted-foreground/50"
              )}
            />
          </button>
        ))}
      </div>
      {showLabel && rating > 0 && (
        <span className="ml-1 text-sm text-muted-foreground">
          ({rating.toFixed(1)})
        </span>
      )}
    </div>
  );
}
