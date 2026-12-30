import { defineLive } from "next-sanity/live";
import type { QueryParams } from "@sanity/client";

import { client } from "@/sanity/client";

export const { SanityLive } = defineLive({
  client,
  serverToken: false,
  browserToken: false,
});

export async function sanityFetch<Query extends string>({
  query,
  params,
  revalidate = 0,
}: {
  query: Query;
  params?: QueryParams;
  revalidate?: number;
}) {
  // Article routes must stay fresh even when no browser is listening for live events.
  const data = await client.fetch(query, params ?? {}, {
    perspective: "published",
    next: { revalidate },
  });
  return { data };
}
