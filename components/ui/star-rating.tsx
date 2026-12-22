"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

type Props = {
  value?: number;        // 0–5 in 0.5 steps
  onChange?: (v: number) => void;
  readonly?: boolean;
  size?: "sm" | "md" | "lg";
  showValue?: boolean;
  className?: string;
  color?: string;        // star fill; defaults to the text color
};

const SIZES = {
  sm: { star: 14, gap: "gap-0.5", text: "text-xs" },
  md: { star: 20, gap: "gap-1",   text: "text-sm" },
  lg: { star: 28, gap: "gap-1.5", text: "text-base" },
};

export function StarRating({ value = 0, onChange, readonly = false, size = "md", showValue = false, className, color = "currentColor" }: Props) {
  const [hovered, setHovered] = useState<number | null>(null);
  const display = hovered ?? value;
  const { star, gap, text } = SIZES[size];

  function getStarFill(starIndex: number): "full" | "half" | "empty" {
    const v = display;
    if (v >= starIndex) return "full";
    if (v >= starIndex - 0.5) return "half";
    return "empty";
  }

  function handleMouseMove(e: React.MouseEvent<HTMLButtonElement>, starIndex: number) {
    const rect = e.currentTarget.getBoundingClientRect();
    const isLeft = e.clientX - rect.left < rect.width / 2;
    setHovered(isLeft ? starIndex - 0.5 : starIndex);
  }

  return (
    <div className={cn("flex items-center", gap, className)}>
      {[1, 2, 3, 4, 5].map((star_i) => {
        const fill = getStarFill(star_i);
        return readonly ? (
          <StaticStar key={star_i} fill={fill} size={star} color={color} index={star_i} />
        ) : (
          <motion.button
            key={star_i}
            type="button"
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.9 }}
            onMouseMove={(e) => handleMouseMove(e, star_i)}
            onMouseLeave={() => setHovered(null)}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const isLeft = e.clientX - rect.left < rect.width / 2;
              onChange?.(isLeft ? star_i - 0.5 : star_i);
            }}
            className="relative cursor-pointer"
            style={{ width: star, height: star }}
          >
            <StaticStar fill={fill} size={star} color={color} index={star_i} />
          </motion.button>
        );
      })}

      {showValue && value > 0 && (
        <span className={cn("ml-1 font-semibold tabular-nums text-foreground", text)}>
          {value.toFixed(1)}
        </span>
      )}
    </div>
  );
}

function StaticStar({ fill, size, index = 0, color = "currentColor" }: { fill: "full" | "half" | "empty"; size: number; index?: number; color?: string }) {
  const id = `half-${size}-${index}-${color.replace(/[^a-z0-9]/gi, "")}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0">
      {fill === "half" && (
        <defs>
          <linearGradient id={id}>
            <stop offset="50%" stopColor={color} />
            <stop offset="50%" stopColor="transparent" />
          </linearGradient>
        </defs>
      )}
      <path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        fill={fill === "full" ? color : fill === "half" ? `url(#${id})` : "transparent"}
        stroke={color}
        strokeOpacity={fill === "empty" ? 0.3 : 1}
        strokeWidth={fill === "empty" ? 1.5 : 0}
      />
    </svg>
  );
}

// Compact display-only rating with count
export function RatingBadge({ rating, count, size = "sm" }: { rating: number; count?: number; size?: "sm" | "md" }) {
  return (
    <div className="flex items-center gap-1.5">
      <StarRating value={rating} readonly size={size} />
      <span className={cn("font-semibold tabular-nums text-foreground", size === "sm" ? "text-xs" : "text-sm")}>
        {rating.toFixed(1)}
      </span>
      {count !== undefined && (
        <span className={cn("text-muted-foreground", size === "sm" ? "text-xs" : "text-sm")}>
          ({count.toLocaleString()})
        </span>
      )}
    </div>
  );
}
