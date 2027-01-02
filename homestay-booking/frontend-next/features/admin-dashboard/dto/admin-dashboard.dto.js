import { z } from "zod";

const idSchema = z.coerce.number().int().positive();
const userSchema = z.object({
  id: idSchema,
  name: z.string(),
  email: z.string(),
  role: z.string(),
  is_active: z.union([z.boolean(), z.number()]),
}).passthrough();
const roomSchema = z.object({
  id: idSchema,
  title: z.string(),
  location: z.string(),
  host_name: z.string(),
}).passthrough();
const reviewSchema = z.object({
  id: idSchema,
  comment: z.string().nullable(),
  guest_name: z.string(),
  room_title: z.string(),
  rating: z.coerce.number(),
  is_hidden: z.union([z.boolean(), z.number()]),
}).passthrough();

export const AdminStatsResponseDtoSchema = z.object({
  stats: z.object({
    users: z.coerce.number(),
    homestays: z.coerce.number(),
    bookings: z.coerce.number(),
  }).nullable().optional(),
  revenue_by_month: z.array(z.object({ month: z.string(), revenue: z.coerce.number() }).passthrough()).nullable().optional(),
});
export const AdminUsersResponseDtoSchema = z.object({ users: z.array(userSchema).nullable().optional() });
export const AdminRoomsResponseDtoSchema = z.object({ rooms: z.array(roomSchema).nullable().optional() });
export const AdminReviewsResponseDtoSchema = z.object({ reviews: z.array(reviewSchema).nullable().optional() });
export const AdminToggleUserResponseDtoSchema = z.object({ is_active: z.boolean() });
export const AdminRoomApprovalRequestDtoSchema = z.object({ status: z.enum(["approved", "rejected"]) });
export const AdminReviewVisibilityRequestDtoSchema = z.object({ hidden: z.boolean() });
export const AdminIdRequestDtoSchema = z.object({ id: idSchema });
