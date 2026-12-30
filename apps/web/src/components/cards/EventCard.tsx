import { MapPin } from "lucide-react";

import { EVENT_TIME_ZONE } from "@/lib/event-dates";
import type { Event } from "@/schemas/backend_schemas/eventsSchema";

const eventTimeFormatter = new Intl.DateTimeFormat("en-US", {
  timeStyle: "short",
  timeZone: EVENT_TIME_ZONE,
});

export default function EventCard({ event }: { event: Event }) {
  return (
    <li className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-3 px-4 py-3">
      <time dateTime={event.date} className="pt-0.5 font-mono text-xs font-semibold whitespace-nowrap text-primary">
        {eventTimeFormatter.format(new Date(event.date))}
      </time>
      <div className="border-l-2 border-primary/25 pl-3">
        <div className="font-serif text-sm leading-snug font-semibold wrap-break-word">{event.title}</div>
        {event.location && (
          <div className="mt-1 flex items-start gap-1.5 text-xs font-normal text-foreground/70">
            <MapPin className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
            <span className="wrap-break-word">{event.location}</span>
          </div>
        )}
      </div>
    </li>
  );
}
