import { type NextRequest, NextResponse } from "next/server";

import { BrevoError, requestNewsletterConfirmation } from "@/lib/newsletter/brevo";
import { subscribeNewsletterSchema } from "@/schemas/frontend_schemas/newsletterSchema";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = subscribeNewsletterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "Invalid email format." },
      { status: 400 },
    );
  }

  try {
    await requestNewsletterConfirmation(parsed.data.email);
    return NextResponse.json({
      success: true,
      message: "If confirmation is needed, check your inbox for a link from Parewa.",
    });
  } catch (error) {
    console.error(
      "Newsletter confirmation failed.",
      error instanceof BrevoError ? { status: error.status } : undefined,
    );
    return NextResponse.json(
      { success: false, message: "Newsletter signup is temporarily unavailable. Please try again later." },
      { status: 503 },
    );
  }
}
