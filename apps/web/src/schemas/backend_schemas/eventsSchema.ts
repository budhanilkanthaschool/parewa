import { z } from "zod";

export const EventSchema = z.object({
  _id: z.string(),
  title: z.string().min(1),
  date: z.iso.datetime({ offset: true }),
  slug: z.string().nullish(),
  location: z.string().nullish(),
});

export const EventsResponseSchema = z.object({
  success: z.boolean(),
  events: z.array(EventSchema),
});

export type Event = z.infer<typeof EventSchema>;

export type EventsResponse = z.infer<typeof EventsResponseSchema>;
