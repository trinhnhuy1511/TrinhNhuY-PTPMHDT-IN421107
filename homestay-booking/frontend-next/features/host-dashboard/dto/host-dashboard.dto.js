import { z } from "zod";

const idSchema = z.coerce.number().int().positive();
const roomSchema = z.object({ id: idSchema }).passthrough();
const unitSchema = z.object({ id: idSchema }).passthrough();
const bookingSchema = z.object({ id: idSchema }).passthrough();

export const HostDashboardResponseDtoSchema = z.object({
  rooms: z.array(roomSchema).nullable().optional(),
  today: z.string().nullable().optional(),
  bookings: z.array(bookingSchema).nullable().optional(),
});
export const HostBookingsResponseDtoSchema = z.object({
  today: z.string().nullable().optional(),
  bookings: z.array(bookingSchema).nullable().optional(),
});
export const HostRoomResponseDtoSchema = z.object({ room: roomSchema });
export const HostUnitResponseDtoSchema = z.object({ unit: unitSchema });
export const HostToggleResponseDtoSchema = z.object({ is_active: z.boolean() });
export const HostCheckInResponseDtoSchema = z.object({ booking: bookingSchema, message: z.string() });
export const HostMessageResponseDtoSchema = z.object({ message: z.string().optional() }).passthrough();
export const HostIdRequestDtoSchema = z.object({ id: idSchema });
export const HostRoomIdRequestDtoSchema = z.object({ roomId: idSchema });
export const HostUnitIdRequestDtoSchema = z.object({ roomId: idSchema, unitId: idSchema });
export const HostRoomRequestDtoSchema = z.object({
  title: z.string().trim().min(2),
  location: z.string().trim().min(2),
  address: z.string().trim().min(3),
  description: z.string().trim().min(5),
  amenities: z.array(z.string().trim().min(1)),
  images: z.array(z.string().url()),
});
export const HostUnitRequestDtoSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim(),
  price_per_night: z.coerce.number().positive(),
  max_guests: z.coerce.number().int().positive().max(30),
  bedrooms: z.coerce.number().int().positive(),
  beds: z.coerce.number().int().positive(),
  bathrooms: z.coerce.number().int().positive(),
  amenities: z.array(z.string().trim().min(1)),
  images: z.array(z.string().url()),
});
