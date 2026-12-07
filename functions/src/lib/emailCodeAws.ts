import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";
import { doc, getItem, putItem, deleteItem, UpdateCommand } from "./ddb.js";
import { TABLE } from "./keys.js";
import { codeEmail, type CodeStore } from "./emailCode.js";

// DynamoDB + SES implementation of CodeStore. Items carry a `ttl` (epoch secs)
// so the table's TTL setting clears them; expiry is also checked in code.
const ses = new SESv2Client({});
const FROM = process.env.CODE_FROM_EMAIL || "hello@roamthrough.com";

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
    const m = codeEmail(code, appName());
    try {
      await ses.send(
        new SendEmailCommand({
          FromEmailAddress: FROM,
          Destination: { ToAddresses: [to] },
          Content: {
            Simple: {
              Subject: { Data: m.subject },
              Body: { Text: { Data: m.text }, Html: { Data: m.html } },
            },
          },
        })
      );
      return true;
    } catch (e) {
      console.error("code email failed", (e as Error).name);
      return false;
    }
  },
};
