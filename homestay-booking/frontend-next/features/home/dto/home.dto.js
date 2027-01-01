import { z } from "zod";

const numberOrZero = z.preprocess(
  (value) => (value === undefined || value === null ? 0 : value),
  z.coerce.number(),
);

const stringArray = z.preprocess(
  (value) => (value === undefined || value === null ? [] : value),
  z.array(z.string()),
);

const roomDtoSchema = z.object({
  id: z.coerce.number().int().positive(),
  title: z.string(),
  location: z.string(),
  images: stringArray,
  amenities: stringArray,
  avg_rating: numberOrZero,
  review_count: numberOrZero,
  price_per_night: numberOrZero,
  min_price: numberOrZero,
  max_guests: numberOrZero,
  max_capacity: numberOrZero,
  units_total: numberOrZero,
  units_available: numberOrZero,
}).passthrough();

export const HomeRoomsResponseDtoSchema = z.object({
  rooms: z.array(roomDtoSchema),
  pagination: z.object({
    page: z.coerce.number().int().positive(),
    limit: z.coerce.number().int().positive(),
    total: z.coerce.number().int().nonnegative(),
    total_pages: z.coerce.number().int().positive(),
  }),
});
