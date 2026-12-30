import { createClient } from "@sanity/client";
import { randomUUID } from "node:crypto";

import { BrevoError, brevoRequest, newsletterListId } from "../src/lib/newsletter/brevo.ts";
import { subscribeNewsletterSchema } from "../src/schemas/frontend_schemas/newsletterSchema.ts";

const publicRecords = '*[_type == "newsletterEmail" && _id in path("*") && (defined(email) || defined(name))]';
const archivedRecords = '*[_type == "newsletterEmail" && _id in path("privateNewsletter.*")]';

class MigrationError extends Error {}

function connectSanity() {
  const token = process.env.SANITY_NEWSLETTER_MIGRATION_TOKEN ?? process.env.SANITY_API_TOKEN;
  if (!token) throw new MigrationError("Set SANITY_NEWSLETTER_MIGRATION_TOKEN in the local web environment.");

  return createClient({
    token,
    projectId: process.env.SANITY_STUDIO_PROJECT_ID,
    dataset: process.env.SANITY_STUDIO_DATASET,
    apiVersion: process.env.SANITY_STUDIO_API_VERSION,
    useCdn: false,
    perspective: "raw",
  });
}

async function archive(client) {
  const records = await client.fetch(publicRecords);
  for (const { _id, _rev, email, name, subscribed } of records) {
    await client.transaction()
      .create({
        _id: `privateNewsletter.${randomUUID()}`,
        _type: "newsletterEmail",
        ...(email === undefined ? {} : { email }),
        ...(name === undefined ? {} : { name }),
        subscribed: subscribed === true,
      })
      .patch(_id, patch => patch.ifRevisionId(_rev).unset(["email", "name"]).set({ subscribed: false }))
      .commit();
  }

  if (await client.fetch(`count(${publicRecords})`) !== 0) {
    throw new MigrationError("Legacy records still exist. Stop the old signup writer and run the archive again.");
  }
  const anonymous = client.withConfig({ token: undefined, perspective: "published" });
  try {
    if (await anonymous.fetch('count(*[_type == "newsletterEmail" && (defined(email) || defined(name))])') !== 0) {
      throw new MigrationError("Subscriber details are still visible to anonymous queries.");
    }
  } catch (error) {
    // Private datasets reject anonymous queries altogether.
    if (error.statusCode !== 401 && error.statusCode !== 403) throw error;
  }
  console.log(`Archived ${records.length} record(s) and verified anonymous access reveals no subscriber details.`);
}

async function fetchContact(path) {
  const response = await brevoRequest(path);
  if (response.status === 404) return null;
  if (!response.ok) throw new BrevoError(response.status);
  return response.json();
}

async function syncContact(email, subscribed, listId) {
  const path = `contacts/${encodeURIComponent(email)}?identifierType=email_id`;
  const contact = await fetchContact(path);
  const inList = contact?.listIds?.includes(listId);

  if (!subscribed) {
    if (inList) {
      const response = await brevoRequest(path, "PUT", { unlinkListIds: [listId] });
      if (!response.ok) throw new BrevoError(response.status);
      if ((await fetchContact(path))?.listIds?.includes(listId)) {
        throw new MigrationError("Brevo still reports a withdrawn contact on the newsletter list.");
      }
    }
    return;
  }

  if (inList || contact?.emailBlacklisted || contact?.listUnsubscribed?.includes(listId)) return;

  const response = await brevoRequest("contacts", "POST", {
    email,
    listIds: [listId],
    updateEnabled: true,
  });
  if (!response.ok) throw new BrevoError(response.status);
  if (!(await fetchContact(path))?.listIds?.includes(listId)) {
    throw new MigrationError("Brevo did not confirm the contact's newsletter list membership.");
  }
}

async function sync(client) {
  if (await client.fetch(`count(${publicRecords})`) !== 0) {
    throw new MigrationError("Archive the public records before syncing them to Brevo.");
  }
  const listId = newsletterListId();
  const list = await brevoRequest(`contacts/lists/${listId}`);
  if (!list.ok) throw new BrevoError(list.status);

  const groups = new Map();
  let skipped = 0;
  for (const record of await client.fetch(archivedRecords)) {
    const parsed = subscribeNewsletterSchema.safeParse({ email: record.email });
    if (!parsed.success) {
      skipped++;
      continue;
    }
    const email = parsed.data.email;
    const records = groups.get(email) ?? [];
    records.push(record);
    groups.set(email, records);
  }

  let processed = 0;
  for (const [email, records] of groups) {
    const pending = records.filter(record => record.brevoMigratedListId !== listId);
    if (pending.length === 0) continue;

    // An ambiguous legacy consent record never overrides an opt-out.
    await syncContact(email, records.every(record => record.subscribed === true), listId);
    const transaction = client.transaction();
    for (const { _id, _rev } of pending) {
      transaction.patch(_id, patch => patch.ifRevisionId(_rev).set({ brevoMigratedListId: listId }));
    }
    await transaction.commit();
    processed++;
  }
  console.log(`Processed ${processed} address(es) for the Brevo list. Skipped ${skipped} invalid or missing address(es).`);
}

async function main() {
  const [mode = "--check", ...rest] = process.argv.slice(2);
  if (rest.length || !["--check", "--archive", "--sync"].includes(mode)) {
    throw new MigrationError("Choose one migration mode: --check, --archive, or --sync.");
  }
  const client = connectSanity();
  if (mode === "--archive") return archive(client);
  if (mode === "--sync") return sync(client);

  const [visible, archived] = await Promise.all([
    client.fetch(`count(${publicRecords})`),
    client.fetch(`count(${archivedRecords})`),
  ]);
  console.log(`Found ${visible} subscriber record(s) at public Sanity IDs and ${archived} in the private archive.`);
}

try {
  await main();
} catch (error) {
  // Provider response bodies and SDK errors can include subscriber addresses.
  if (error instanceof BrevoError || error instanceof MigrationError) console.error(error.message);
  else console.error("Newsletter migration stopped. Check configuration and permissions, then rerun the same mode.");
  process.exitCode = 1;
}
