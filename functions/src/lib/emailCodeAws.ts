import { SSMClient, GetParameterCommand } from "@aws-sdk/client-ssm";
import { doc, getItem, putItem, deleteItem, UpdateCommand } from "./ddb.js";
import { TABLE } from "./keys.js";
import { codeEmail, type CodeStore } from "./emailCode.js";

// DynamoDB + Resend implementation of CodeStore. Items carry a `ttl` (epoch secs)
// so the table's TTL setting clears them; expiry is also checked in code.
// Reuses the Resend API key the main Roam app already keeps in SSM.
const ssm = new SSMClient({});
const KEY_PARAM = process.env.RESEND_KEY_PARAM || "/roam/resend/api-key";
let cachedKey: string | null = null;
async function resendKey(): Promise<string> {
  if (!cachedKey) {
    const out = await ssm.send(new GetParameterCommand({ Name: KEY_PARAM, WithDecryption: true }));
    cachedKey = out.Parameter?.Value ?? "";
  }
  return cachedKey;
}

function appName(): string {
  try {
    const sub = new URL(process.env.APP_ORIGIN || "").hostname.split(".")[0];
    return sub ? `${sub[0].toUpperCase()}${sub.slice(1)} Roam` : "Roam";
  } catch {
    return "Roam";
  }
}

const now = () => Math.floor(Date.now() / 1000);
const codeKey = (k: string) => ({ PK: `EMAILCODE#${k}`, SK: "CODE" });
const tokenKey = (k: string) => ({ PK: `EMAILTOKEN#${k}`, SK: "TOKEN" });

export const awsCodeStore: CodeStore = {
  now,
  getCode: async (k) => getItem<any>(codeKey(k)),
  putCode: async (k, i) => void (await putItem({ ...codeKey(k), ...i, type: "EmailCode", ttl: i.expiresAt + 60 })),
  delCode: async (k) => deleteItem(codeKey(k)),
  getToken: async (k) => getItem<any>(tokenKey(k)),
  putToken: async (k, i) => void (await putItem({ ...tokenKey(k), ...i, type: "EmailToken", ttl: i.expiresAt + 60 })),
  async hit(bucket, max, ttlSec) {
    try {
      await doc.send(
        new UpdateCommand({
          TableName: TABLE,
          Key: { PK: `RATE#${bucket}`, SK: "COUNT" },
          UpdateExpression: "ADD n :one SET #t = if_not_exists(#t, :ttl)",
          ConditionExpression: "attribute_not_exists(n) OR n < :max",
          ExpressionAttributeNames: { "#t": "ttl" },
          ExpressionAttributeValues: { ":one": 1, ":max": max, ":ttl": now() + ttlSec },
        })
      );
      return true;
    } catch (e: any) {
      if (e?.name === "ConditionalCheckFailedException") return false;
      throw e;
    }
  },
  async send(to, code) {
    const name = appName();
    const m = codeEmail(code, name);
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${await resendKey()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: `${name} <hello@roamthrough.com>`, to: [to], subject: m.subject, html: m.html, text: m.text }),
      });
      if (!res.ok) { console.error("code email failed: Resend", res.status); return false; }
      return true;
    } catch (e) {
      console.error("code email failed", (e as Error).name);
      return false;
    }
  },
};
