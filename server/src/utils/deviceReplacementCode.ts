import crypto from "crypto";

export const createReplacementCode = () => String(crypto.randomInt(100_000, 1_000_000));

export const hashReplacementCode = (code: string, accountSource: string, accountId: string, secret: string) =>
  crypto.createHmac("sha256", secret).update(`${accountSource}:${accountId}:${code}`).digest("hex");

export const legacyReplacementCodeHash = (code: string) => crypto.createHash("sha256").update(code).digest("hex");
