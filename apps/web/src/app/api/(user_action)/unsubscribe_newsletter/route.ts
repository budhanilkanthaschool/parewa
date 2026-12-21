import { NextResponse } from "next/server";

export function POST() {
  return NextResponse.json(
    {
      success: false,
      message: "Use the unsubscribe link at the bottom of a Parewa newsletter.",
    },
    { status: 410 },
  );
}
