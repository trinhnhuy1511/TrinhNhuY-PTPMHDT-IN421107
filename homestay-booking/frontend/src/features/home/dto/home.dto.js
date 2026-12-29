import { z } from 'zod';

const roomDtoSchema = z.object({
  id: z.coerce.number(),
  title: z.string(),
}).passthrough();

export const HomeRoomsResponseDtoSchema = z.object({
  rooms: z.array(roomDtoSchema).nullable().optional(),
  pagination: z.object({
    page: z.coerce.number(),
    limit: z.coerce.number(),
    total: z.coerce.number(),
    total_pages: z.coerce.number(),
  }).nullable().optional(),
});
