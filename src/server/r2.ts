// Cloudflare R2 object storage, for builder videos and audio too big for the
// database. Uses R2's S3-compatible API with signed links, so files go
// straight from the browser to R2 and back, never through our servers.
//
// Settings (Vercel): R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY,
// R2_BUCKET. The bucket stays private; every link we hand out expires.
import { createHash, createHmac } from "node:crypto";

export function r2Configured() {
  return Boolean(process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY && process.env.R2_BUCKET);
}

const sha256 = (data: string) => createHash("sha256").update(data).digest("hex");
const hmac = (key: Buffer | string, data: string) => createHmac("sha256", key).update(data).digest();
/** RFC 3986 encoding, as S3 signing needs. */
const encode = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

function settings() {
  const account = process.env.R2_ACCOUNT_ID!;
  return {
    host: `${account}.r2.cloudflarestorage.com`,
    bucket: process.env.R2_BUCKET!,
    keyId: process.env.R2_ACCESS_KEY_ID!,
    secret: process.env.R2_SECRET_ACCESS_KEY!,
  };
}

type Method = "GET" | "PUT" | "HEAD" | "DELETE";

/** AWS Signature Version 4, query-string form. Exported for the test against AWS's published example. */
export function presignWith(
  o: { host: string; path: string; region: string; keyId: string; secret: string },
  method: Method,
  seconds: number,
  now: Date,
  extra: Record<string, string> = {},
) {
  const amzDate = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const day = amzDate.slice(0, 8);
  const scope = `${day}/${o.region}/s3/aws4_request`;
  const query: Record<string, string> = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${o.keyId}/${scope}`,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": String(seconds),
    "X-Amz-SignedHeaders": "host",
    ...extra,
  };
  const canonicalQuery = Object.keys(query)
    .sort()
    .map((k) => `${encode(k)}=${encode(query[k])}`)
    .join("&");
  const canonical = [method, o.path, canonicalQuery, `host:${o.host}`, "", "host", "UNSIGNED-PAYLOAD"].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonical)].join("\n");
  const key = hmac(hmac(hmac(hmac(`AWS4${o.secret}`, day), o.region), "s3"), "aws4_request");
  const signature = createHmac("sha256", key).update(toSign).digest("hex");
  return `https://${o.host}${o.path}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

/**
 * A link that allows one method on one object for `seconds`. Used for
 * uploads from the browser (PUT) and for playing files (GET).
 */
export function presign(method: Method, key: string, seconds = 900, now = new Date(), extra: Record<string, string> = {}) {
  const s = settings();
  const path = `/${encode(s.bucket)}/${key.split("/").map(encode).join("/")}`;
  return presignWith({ host: s.host, path, region: "auto", keyId: s.keyId, secret: s.secret }, method, seconds, now, extra);
}

/** A signed request from the server (HEAD to check an upload, DELETE to remove it). */
async function signedFetch(method: "HEAD" | "DELETE", key: string) {
  return fetch(presign(method, key, 60), { method });
}

/** The size of an uploaded object in bytes, or null if it isn't there. */
export async function objectSize(key: string) {
  const res = await signedFetch("HEAD", key);
  if (!res.ok) return null;
  return Number(res.headers.get("content-length") ?? 0);
}

export async function deleteObject(key: string) {
  await signedFetch("DELETE", key).catch((error) => console.error("Could not delete a file from R2", error));
}
