import { z } from 'zod';

export const FavoritesResponseDtoSchema = z.object({
  favorites: z.array(z.object({
    id: z.coerce.number(),
    title: z.string(),
  }).passthrough()).nullable().optional(),
});
