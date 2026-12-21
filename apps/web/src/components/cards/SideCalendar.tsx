"use client"

import { useEffect, useState } from "react"

import { Calendar } from "@/components/ui/calendar"
import { EventsResponseSchema } from "@/schemas/backend_schemas/eventsSchema"

import EventCard from "./EventCard"

function SideCalendar() {
  const [date, setDate] = useState<Date | undefined>(new Date())
  const [eventResult, setEventResult] = useState<{
    date: Date
    events: { title: string; datetime: string; slug: string }[]
  }>()
  const events = eventResult?.date === date ? eventResult?.events ?? [] : []

  useEffect(() => {
    if (!date) return
    const controller = new AbortController()

    const fetchEvents = async () => {
      try {
        // Preserve the selected calendar day when sending it to the server.
        const utcDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
        const formattedDate = utcDate.toISOString().split("T")[0]

        const params = new URLSearchParams({ date: formattedDate })

        const res = await fetch(`/api/get_events?${params.toString()}`, { signal: controller.signal })

        if (!res.ok) {
          throw new Error("Network response was not ok")
        }

        const parsed = EventsResponseSchema.safeParse(await res.json())
        if (!parsed.success) {
          console.error("Unexpected events response shape:", parsed.error)
          return
        }

        if (controller.signal.aborted) return
        setEventResult({
          date,
          events: parsed.data.events.map((event) => ({
            title: event.title,
            datetime: event.date,
            slug: event.slug,
          })),
        })
      } catch (error) {
        if (!controller.signal.aborted) console.error("Failed to fetch events:", error)
      }
    }
    fetchEvents()
    return () => controller.abort()
  }, [date])

  return (
    <div className="flex flex-col gap-5 md:w-[23vw]">
      <div className="mx-auto flex w-full flex-col max-w-[25rem]">
        <Calendar
          mode="single"
          selected={date}
          onSelect={setDate}
          className="w-full font-sans"
        />
      </div>
      <div className="flex flex-col gap-3 px-10">
        <div className="title font-heading text-2xl w-full text-center text-primary-foreground p-2 relative isolate">
          <div
            className="absolute inset-0 -z-10 mx-auto w-2/3 min-w-[6.25rem] max-w-[12.5rem] bg-primary"
            style={{ clipPath: "polygon(15% 0%, 100% 0%, 85% 100%, 0% 100%)" }}
          ></div>
          Events
        </div>

        <div className="cards flex flex-col gap-3">
          {events.length === 0 ? (
            <p className="mt-6 text-center text-lg text-muted-foreground">No events</p>
          ) : (
            events.map((event) => (
              <EventCard key={event.slug} title={event.title} datetime={event.datetime} />
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default SideCalendar
