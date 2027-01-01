import { z } from "zod";

const numericValue = z.coerce.number();
const stringList = z.preprocess(
  (value) => (value === undefined || value === null ? [] : value),
  z.array(z.string()),
);

const roomDtoSchema = z.object({
  id: numericValue,
  title: z.string(),
  location: z.string(),
  address: z.string(),
  description: z.string(),
  host_name: z.string(),
  host_phone: z.string().nullable().optional(),
  price_per_night: numericValue,
  avg_rating: numericValue,
  review_count: numericValue,
  amenities: stringList,
  images: stringList,
}).passthrough();

const unitDtoSchema = z.object({
  id: numericValue,
  name: z.string(),
  description: z.string().nullable().optional(),
  price_per_night: numericValue,
  max_guests: numericValue,
  bedrooms: numericValue,
  beds: numericValue,
  bathrooms: numericValue,
  available: z.boolean(),
  reason: z.string().nullable().optional(),
  images: stringList,
  amenities: stringList,
  booked_ranges: z.preprocess(
    (value) => (value === undefined || value === null ? [] : value),
    z.array(z.object({
      check_in: z.string(),
      check_out: z.string(),
    }).passthrough()),
  ),
}).passthrough();

const reviewDtoSchema = z.object({
  id: numericValue,
  rating: numericValue,
  guest_name: z.string(),
  comment: z.string().nullable().optional(),
  check_in: z.string(),
  check_out: z.string(),
  unit_name: z.string().nullable().optional(),
}).passthrough();

export const RoomDetailResponseDtoSchema = z.object({
  room: roomDtoSchema,
  units: z.preprocess(
    (value) => (value === undefined || value === null ? [] : value),
    z.array(unitDtoSchema),
  ),
  reviews: z.preprocess(
    (value) => (value === undefined || value === null ? [] : value),
    z.array(reviewDtoSchema),
  ),
});
