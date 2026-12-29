import { z } from 'zod';

const numericValue = z.coerce.number();
const stringList = z.array(z.string()).nullable().optional();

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
  booked_ranges: z.array(z.object({
    check_in: z.string(),
    check_out: z.string(),
  }).passthrough()).nullable().optional(),
}).passthrough();

const reviewDtoSchema = z.object({
  id: numericValue,
  rating: numericValue,
  guest_name: z.string(),
  comment: z.string().nullable(),
  check_in: z.string(),
  check_out: z.string(),
  unit_name: z.string().nullable().optional(),
}).passthrough();

export const RoomDetailResponseDtoSchema = z.object({
  room: roomDtoSchema,
  units: z.array(unitDtoSchema).nullable().optional(),
  reviews: z.array(reviewDtoSchema).nullable().optional(),
});
