import { z } from "zod";

export const subscribeNewsletterSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
});
