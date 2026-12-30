"use client";

import { useEffect, useState } from "react";
import { format, parseISO, startOfMonth } from "date-fns";
import { CalendarDays } from "lucide-react";

import { Calendar } from "@/components/ui/calendar";
import { eventDayKey } from "@/lib/event-dates";
import { type Event, EventsResponseSchema } from "@/schemas/backend_schemas/eventsSchema";

import EventCard from "./EventCard";

type MonthResult =
  | { month: string; eventsByDay: Map<string, Event[]> }
  | { month: string; error: true };

export default function SideCalendar({ today }: { today: string }) {
  const todayDate = parseISO(today);
  const [selected, setSelected] = useState(todayDate);
  const [month, setMonth] = useState(() => startOfMonth(todayDate));
  const [hovered, setHovered] = useState<Date>();
  const [focused, setFocused] = useState<Date>();
  const [result, setResult] = useState<MonthResult>();
  const [attempt, setAttempt] = useState(0);
  const monthKey = format(month, "yyyy-MM");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchMonth() {
      try {
        const params = new URLSearchParams({ month: monthKey });
        const response = await fetch(`/api/get_events?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Could not load events");

        const parsed = EventsResponseSchema.safeParse(await response.json());
        if (!parsed.success || !parsed.data.success) throw new Error("Invalid events response");

        const eventsByDay = new Map<string, Event[]>();
        for (const event of parsed.data.events) {
          const day = eventDayKey(new Date(event.date));
          const events = eventsByDay.get(day) ?? [];
          events.push(event);
          eventsByDay.set(day, events);
        }
        if (!controller.signal.aborted) setResult({ month: monthKey, eventsByDay });
      } catch {
        if (!controller.signal.aborted) setResult({ month: monthKey, error: true });
      }
    }

    void fetchMonth();
    return () => controller.abort();
  }, [monthKey, attempt]);

  function changeMonth(nextMonth: Date) {
    setMonth(nextMonth);
    setSelected(format(nextMonth, "yyyy-MM") === today.slice(0, 7) ? todayDate : startOfMonth(nextMonth));
    setHovered(undefined);
    setFocused(undefined);
  }

  const currentResult = result?.month === monthKey ? result : undefined;
  const eventsByDay = currentResult && "eventsByDay" in currentResult ? currentResult.eventsByDay : undefined;
  const previewDate = hovered ?? focused ?? selected;
  const events = eventsByDay?.get(format(previewDate, "yyyy-MM-dd")) ?? [];

  return (
    <aside aria-label="School events" className="mx-auto w-full max-w-sm self-start border border-border bg-card font-sans lg:mx-0 lg:w-80 lg:shrink-0">
      <div className="flex items-center gap-2.5 border-b-2 border-secondary bg-primary px-4 py-2.5 text-primary-foreground">
        <CalendarDays className="size-4" aria-hidden="true" />
        <h2 className="font-heading text-xl font-normal tracking-wide uppercase">Events</h2>
      </div>
      <Calendar
        mode="single"
        required
        today={todayDate}
        month={month}
        onMonthChange={changeMonth}
        selected={selected}
        onSelect={setSelected}
        onDayMouseEnter={(day) => setHovered(day)}
        onDayMouseLeave={() => setHovered(undefined)}
        onDayFocus={(day) => {
          setHovered(undefined);
          setFocused(day);
        }}
        onDayBlur={() => setFocused(undefined)}
        showOutsideDays={false}
        modifiers={{ hasEvents: (day) => !!eventsByDay?.has(format(day, "yyyy-MM-dd")) }}
        modifiersClassNames={{
          hasEvents: "after:pointer-events-none after:absolute after:bottom-1 after:left-1/2 after:z-20 after:size-1 after:-translate-x-1/2 after:rounded-full after:bg-secondary",
        }}
        className="w-full bg-card px-3 py-3 font-sans"
      />
      <div aria-live="polite" className="min-h-28 border-t border-border">
        <div className="border-b border-border bg-accent px-4 py-2">
          <h3 className="font-heading text-lg font-normal">
            <time dateTime={format(previewDate, "yyyy-MM-dd")}>{format(previewDate, "EEEE, MMMM d")}</time>
          </h3>
        </div>
        {!currentResult ? (
          <p className="px-4 py-4 text-sm font-normal text-foreground/70">Loading events…</p>
        ) : "error" in currentResult ? (
          <p className="px-4 py-4 text-sm font-normal">
            Events couldn’t load.{" "}
            <button
              type="button"
              className="font-semibold text-primary underline underline-offset-2"
              onClick={() => {
                setResult(undefined);
                setAttempt(attempt + 1);
              }}
            >
              Try again
            </button>
          </p>
        ) : events.length === 0 ? (
          <p className="px-4 py-4 text-sm font-normal text-foreground/70">No events scheduled.</p>
        ) : (
          <ol className="divide-y divide-border">
            {events.map((event) => <EventCard key={event._id} event={event} />)}
          </ol>
        )}
      </div>
    </aside>
  );
}
