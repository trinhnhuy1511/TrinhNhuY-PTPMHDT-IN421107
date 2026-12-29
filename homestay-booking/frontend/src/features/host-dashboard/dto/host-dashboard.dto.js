import { z } from 'zod';

const roomDtoSchema = z.object({ id: z.coerce.number() }).passthrough();
const bookingDtoSchema = z.object({ id: z.coerce.number() }).passthrough();

export const HostRoomsResponseDtoSchema = z.object({
  rooms: z.array(roomDtoSchema).nullable().optional(),
});

export const HostBookingsResponseDtoSchema = z.object({
  today: z.string().nullable().optional(),
  bookings: z.array(bookingDtoSchema).nullable().optional(),
});

export const HostToggleResponseDtoSchema = z.object({
  is_active: z.boolean(),
});

export const HostRoomResponseDtoSchema = z.object({
  room: roomDtoSchema,
});

export const HostUnitResponseDtoSchema = z.object({
  unit: z.object({ id: z.coerce.number() }).passthrough(),
});

export const HostCheckInResponseDtoSchema = z.object({
  booking: bookingDtoSchema,
  message: z.string(),
});

export const HostMessageResponseDtoSchema = z.object({
  message: z.string().optional(),
}).passthrough();

export const HostRoomRequestDtoSchema = z.object({
  title: z.string(),
  location: z.string(),
  address: z.string(),
  description: z.string(),
  amenities: z.array(z.string()),
  images: z.array(z.string()),
});

export const HostUnitRequestDtoSchema = z.object({
  name: z.string(),
  description: z.string(),
  price_per_night: z.coerce.number(),
  max_guests: z.coerce.number(),
  bedrooms: z.coerce.number(),
  beds: z.coerce.number(),
  bathrooms: z.coerce.number(),
  amenities: z.array(z.string()),
  images: z.array(z.string()),
});
