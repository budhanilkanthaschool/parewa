export class BrevoError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Brevo returned HTTP ${status}`);
    this.status = status;
  }
}

export function newsletterListId() {
  const value = process.env.BREVO_NEWSLETTER_LIST_ID ?? "";
  const id = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(id) || id < 1) {
    throw new Error("BREVO_NEWSLETTER_LIST_ID must be a positive integer.");
  }
  return id;
}

export async function brevoRequest(path: string, method = "GET", body?: object) {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  if (!apiKey) throw new Error("BREVO_API_KEY is required.");

  return fetch(`https://api.brevo.com/v3/${path}`, {
    method,
    headers: {
      "api-key": apiKey,
      "accept": "application/json",
      "content-type": "application/json",
    },
    body: body && JSON.stringify(body),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  });
}

export async function requestNewsletterConfirmation(email: string) {
  const templateId = Number(process.env.BREVO_NEWSLETTER_DOI_TEMPLATE_ID);
  if (!Number.isSafeInteger(templateId) || templateId < 1) {
    throw new Error("BREVO_NEWSLETTER_DOI_TEMPLATE_ID must be a positive integer.");
  }
  const confirmationUrl = new URL(process.env.BREVO_NEWSLETTER_CONFIRMATION_URL ?? "");
  if (confirmationUrl.protocol !== "https:" || confirmationUrl.username || confirmationUrl.password) {
    throw new Error("BREVO_NEWSLETTER_CONFIRMATION_URL must be an HTTPS URL.");
  }

  const response = await brevoRequest("contacts/doubleOptinConfirmation", "POST", {
    email,
    includeListIds: [newsletterListId()],
    templateId,
    redirectionUrl: confirmationUrl.href,
  });

  if (response.ok) return;
  if (response.status === 400) {
    const error = await response.json().catch(() => null);
    if (error?.code === "duplicate_parameter") return;
  }
  throw new BrevoError(response.status);
}
