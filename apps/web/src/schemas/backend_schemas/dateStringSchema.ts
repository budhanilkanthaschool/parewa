import { z } from "zod";

export const DateStringSchema = z.iso.date({
  message: "Invalid date format. Expected format: yyyy-mm-dd",
});

export type DateString = z.infer<typeof DateStringSchema>;
