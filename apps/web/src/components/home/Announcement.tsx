import { defineQuery } from "next-sanity";
import { z } from "zod";

import { urlFor } from "@/sanity/image";
import { sanityFetch } from "@/sanity/live";
import { SanityImageSchema } from "@/schemas/backend_schemas/sanityImageSchema";

import AnnouncementDialog from "./AnnouncementDialog";

const ANNOUNCEMENT_QUERY = defineQuery(`
  *[
    _type == "announcement" && defined(title) && defined(message) &&
    (!defined(expiresAt) || dateTime(expiresAt) > dateTime(now()))
  ] | order(_updatedAt desc)[0] {
    _id,
    _rev,
    title,
    message,
    image,
    "imageAlt": image.alt
  }
`);

const AnnouncementSchema = z.object({
  _id: z.string(),
  _rev: z.string(),
  title: z.string().trim().min(1),
  message: z.string().trim().min(1),
  image: z.unknown(),
  imageAlt: z.string().nullish(),
});

export default async function Announcement() {
  const { data } = await sanityFetch({ query: ANNOUNCEMENT_QUERY });
  const result = AnnouncementSchema.safeParse(data);
  if (!result.success) return null;

  const { _id, _rev, title, message, image, imageAlt } = result.data;
  const photo = SanityImageSchema.safeParse(image);
  return (
    <AnnouncementDialog
      key={`${_id}:${_rev}`}
      announcementKey={`${_id}:${_rev}`}
      title={title}
      message={message}
      imageUrl={photo.success ? urlFor(photo.data).width(1280).fit("max").auto("format").url() : undefined}
      imageAlt={imageAlt ?? ""}
    />
  );
}
