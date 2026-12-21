import { NextRequest, NextResponse } from "next/server";
import { defineQuery } from "next-sanity";
import { z } from "zod";

import { client } from "@/sanity/client";
import { DateStringSchema } from "@/schemas/backend_schemas/dateStringSchema";

const GET_EVENTS_QUERY = defineQuery(`
  *[_type == "event" && date >= $startDate && date < $endDate]{
    date,
    location,
    "slug": slug.current,
    title
  }
`)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const date = searchParams.get("date");

    const schemaVerification = DateStringSchema.safeParse(date);

    if (!schemaVerification.success) {
      return NextResponse.json({
        success: false,
        message: "Invalid date format. Expected format: yyyy-mm-dd",
        errors: z.treeifyError(schemaVerification.error),
      },
        { status: 400 }
      );
    }

    // Match the calendar day in the timezone used by Sanity Studio.
    const startDate = new Date(`${schemaVerification.data}T00:00:00+05:45`);
    const endDate = new Date(startDate);
    endDate.setUTCDate(endDate.getUTCDate() + 1);

    const events = await client.fetch(GET_EVENTS_QUERY,
      {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      }
    )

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
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
