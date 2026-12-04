// The admin search box: learners, organisations, support requests,
// certificates and gift codes, from one query.
import { db } from "./database";
import { cleanGiftCode, lookUpGift } from "./gifts";

const like = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

export async function adminSearch(raw: unknown) {
  const q = String(raw ?? "")
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
  if (q.length < 2) return { q, learners: [], organisations: [], requests: [], certificates: [], gift: null };
  const sql = db();
  const pattern = like(q.toLowerCase());
  const number = /^#?\d{1,9}$/.test(q) ? Number(q.replace("#", "")) : null;
  const giftCode = cleanGiftCode(q);
  const [learners, organisations, requests, certificates, gift] = await Promise.all([
    sql`SELECT id, name, email, "createdAt" FROM "auth_user"
        WHERE lower(name) LIKE ${pattern} ESCAPE '\\' OR lower(email) LIKE ${pattern} ESCAPE '\\' OR id = ${q}
        ORDER BY "createdAt" DESC LIMIT 8`,
    sql`SELECT id, name, slug FROM organisations
        WHERE lower(name) LIKE ${pattern} ESCAPE '\\' OR lower(slug) LIKE ${pattern} ESCAPE '\\' ORDER BY name LIMIT 8`,
    number
      ? sql`SELECT number, subject, status, email FROM support_tickets WHERE number = ${number}`
      : sql`SELECT number, subject, status, email FROM support_tickets
            WHERE lower(email) LIKE ${pattern} ESCAPE '\\' OR lower(subject) LIKE ${pattern} ESCAPE '\\' OR lower(coalesce(name, '')) LIKE ${pattern} ESCAPE '\\'
            ORDER BY updated_at DESC LIMIT 8`,
    sql`SELECT code, learner_name, kind, revoked_at FROM certificates
        WHERE upper(code) = upper(${q}) OR lower(learner_name) LIKE ${pattern} ESCAPE '\\' ORDER BY issued_at DESC LIMIT 8`,
    giftCode ? lookUpGift(giftCode) : Promise.resolve(null),
  ]);
  return {
    q,
    learners: learners.map((r) => ({ id: r.id as string, name: (r.name as string) || "", email: r.email as string })),
    organisations: organisations.map((r) => ({ id: r.id as string, name: r.name as string, slug: r.slug as string })),
    requests: requests.map((r) => ({ number: r.number as number, subject: r.subject as string, status: r.status as "open" | "waiting" | "closed", email: r.email as string })),
    certificates: certificates.map((r) => ({ code: r.code as string, name: r.learner_name as string, kind: r.kind as string, withdrawn: Boolean(r.revoked_at) })),
    gift,
  };
}
