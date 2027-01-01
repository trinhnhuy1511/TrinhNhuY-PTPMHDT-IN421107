"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { Heart } from "lucide-react";
import { toggleFavoriteAction } from "../actions/favorites.actions.js";

export default function FavoriteToggleClient({ roomId, initialFavorite = false, variant = "icon" }) {
  const [favorite, setFavorite] = useState(initialFavorite);
  const [error, setError] = useState(null);
  const [pending, startTransition] = useTransition();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => setFavorite(initialFavorite), [initialFavorite]);

  function toggle() {
    setError(null);
    startTransition(async () => {
      const result = await toggleFavoriteAction(roomId, favorite);
      if (result.error) {
        setError(result);
        return;
      }
      setFavorite(result.isFavorite);
      router.refresh();
    });
  }

  return (
    <span style={{ display: "inline-grid", justifyItems: "center", gap: 4 }}>
      <button
        type="button"
        className={variant === "button"
          ? `btn ${favorite ? "btn-primary" : "btn-outline"}`
          : `room-favorite-btn${favorite ? " active" : ""}`}
        aria-label={favorite ? "Bỏ lưu homestay yêu thích" : "Lưu homestay yêu thích"}
        aria-pressed={favorite}
        disabled={pending}
        onClick={toggle}
      >
        <Heart size={18} fill={favorite ? "currentColor" : "none"} />
        {variant === "button" ? (favorite ? "Đã yêu thích" : "Lưu yêu thích") : null}
      </button>
      {error && (
        <span className="badge badge-danger" role="alert">
          {error.loginRequired
            ? <Link href={`/?auth=required&next=${encodeURIComponent(pathname)}`}>Đăng nhập để lưu yêu thích</Link>
            : error.error}
        </span>
      )}
    </span>
  );
}
