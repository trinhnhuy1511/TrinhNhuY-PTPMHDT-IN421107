import { z } from "zod";

export const FavoriteToggleRequestDtoSchema = z.object({
  room_id: z.coerce.number().int().positive(),
  is_favorite: z.boolean(),
});

const numberOrZero = z.preprocess(
  (value) => value === undefined || value === null ? 0 : value,
  z.coerce.number(),
);

export const FavoritesResponseDtoSchema = z.object({
  favorites: z.array(z.object({
    id: z.coerce.number().int().positive(),
    title: z.string(),
    location: z.string().nullable().optional(),
    images: z.array(z.string()).nullable().optional().default([]),
    amenities: z.array(z.string()).nullable().optional().default([]),
    avg_rating: numberOrZero,
    review_count: numberOrZero,
    min_price: numberOrZero,
    price_per_night: numberOrZero,
    units_total: numberOrZero,
    units_available: numberOrZero,
    max_capacity: numberOrZero,
    max_guests: numberOrZero,
  }).passthrough()).nullable().optional(),
});
