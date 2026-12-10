const MAILPIT = process.env.MAILPIT_URL ?? "http://localhost:8025";

type Summary = { ID: string; Subject: string; Created: string };

/**
 * Waits for the newest email to `to` whose subject matches, and returns the
 * first link in it that points at `pathPrefix`, rewritten to a relative path
 * (emails use NEXT_PUBLIC_APP_URL, the test server runs on another port).
 */
export async function waitForEmailLink(to: string, subject: RegExp, pathPrefix: string, after = new Date(0)) {
  const deadline = Date.now() + 15_000;
  while (Date.now() < deadline) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
    const { messages } = (await res.json()) as { messages: Summary[] };
    const match = messages.find((m) => subject.test(m.Subject) && new Date(m.Created) >= after);
    if (match) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${match.ID}`)).json()) as { Text: string };
      const link = msg.Text.match(/https?:\/\/\S+/g)?.map((u) => new URL(u)).find((u) => u.pathname.startsWith(pathPrefix));
      if (!link) throw new Error(`No ${pathPrefix} link in "${match.Subject}"`);
      return link.pathname + link.search;
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`No email to ${to} matching ${subject}`);
}

export async function listSubjects(to: string) {
  const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
  const { messages } = (await res.json()) as { messages: Summary[] };
  return messages.map((m) => m.Subject);
}
