import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

export const secretBoxReady = () => (process.env.TOKEN_ENCRYPTION_KEY ?? "").length >= 32;

function key(): Buffer {
  if (!secretBoxReady()) throw new Error("TOKEN_ENCRYPTION_KEY needs at least 32 characters.");
  return Buffer.from(hkdfSync("sha256", process.env.TOKEN_ENCRYPTION_KEY!, "", "integration-secrets", 32));
}

/** Encrypts a secret for the database. `label` ties it to its use, so one can't stand in for another. */
export function seal(text: string, label: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv).setAAD(Buffer.from(label));
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return ["v1", iv, cipher.getAuthTag(), data].map(p => (typeof p === "string" ? p : p.toString("base64url"))).join(".");
}

/** Reads a sealed secret back. Throws if it was changed or sealed with another key. */
export function open(sealed: string, label: string): string {
  const [version, iv, tag, data] = sealed.split(".");
  if (version !== "v1" || !iv || !tag || !data) throw new Error("Not a sealed secret.");
  const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url"), { authTagLength: 16 })
    .setAAD(Buffer.from(label)).setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}
