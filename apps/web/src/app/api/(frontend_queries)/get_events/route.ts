import { NextRequest, NextResponse } from "next/server";
import { defineQuery } from "next-sanity";
import { z } from "zod";

import { sanityFetch } from "@/sanity/live";
import { DateStringSchema } from "@/schemas/backend_schemas/dateStringSchema";
import { EventSchema } from "@/schemas/backend_schemas/eventsSchema";

const GET_EVENTS_QUERY = defineQuery(`
  *[_type == "event" && dateTime(date) >= dateTime($startDate) && dateTime(date) < dateTime($endDate)]
  | order(dateTime(date) asc, _id asc) {
    _id,
    date,
    location,
    "slug": slug.current,
    title
  }
`)

const EventRangeSchema = z.union([
  z.object({ date: DateStringSchema, month: z.null() }),
  z.object({ date: z.null(), month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) }),
]);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const schemaVerification = EventRangeSchema.safeParse({
      date: searchParams.get("date"),
      month: searchParams.get("month"),
    });

    if (!schemaVerification.success) {
      return NextResponse.json({
        success: false,
        message: "Provide a date (yyyy-mm-dd) or a month (yyyy-mm).",
        errors: z.treeifyError(schemaVerification.error),
      },
        { status: 400 }
      );
    }

    const { date, month } = schemaVerification.data;
    const startDay = date ?? `${month}-01`;
    // Calculate the next calendar boundary before converting Kathmandu midnight to UTC.
    const nextDay = new Date(`${startDay}T00:00:00Z`);
    if (month) nextDay.setUTCMonth(nextDay.getUTCMonth() + 1);
    else nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    const utcFromKathmandu = (day: string) => new Date(`${day}T00:00:00+05:45`).toISOString();

    const { data } = await sanityFetch({
      query: GET_EVENTS_QUERY,
      params: {
        startDate: utcFromKathmandu(startDay),
        endDate: utcFromKathmandu(nextDay.toISOString().split("T")[0]),
      },
    });
    const events = data.flatMap((event) => {
      const result = EventSchema.safeParse(event);
      return result.success ? [result.data] : [];
    });

    return NextResponse.json({
      success: true,
      message: "Events fetched successfully",
      events,
      route: "/api/get_events",
      query: Object.fromEntries(searchParams.entries()),
    });
  } catch (error) {
    console.error("Error in GET /api/get_events:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}
