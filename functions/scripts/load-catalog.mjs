// Load an import file into the catalogue table. Dry run unless --commit is passed.
// Usage: node functions/scripts/load-catalog.mjs data/catalog/lwin-wines.jsonl --table NAME [--limit 100] [--commit]
// Existing items are never overwritten. Every loaded id starts with "lwin-".
import { readFileSync } from "node:fs";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const file = args[0];
const table = opt("--table");
const commit = args.includes("--commit");
if (!file || !table) throw new Error("usage: load-catalog.mjs FILE --table NAME [--limit N] [--commit]");

const rows = readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const batch = rows.slice(0, Number(opt("--limit") ?? rows.length));
if (!commit) {
  console.log(`dry run: would add up to ${batch.length} wines to ${table}. First item:`, batch[0]);
  process.exit(0);
}

const doc = DynamoDBDocumentClient.from(new DynamoDBClient({ region: "us-east-1" }));
const now = new Date().toISOString();
let added = 0;
let skipped = 0;
async function put(b) {
  try {
    await doc.send(new PutCommand({
      TableName: table,
      Item: {
        ...b, PK: `BOTTLE#${b.id}`, SK: "#META", type: "Bottle",
        gsi1pk: "BOTTLE", gsi1sk: b.name, createdAt: now, updatedAt: now,
      },
      ConditionExpression: "attribute_not_exists(PK)",
    }));
    added++;
  } catch (e) {
    if (e.name !== "ConditionalCheckFailedException") throw e;
    skipped++;
  }
}
for (let i = 0; i < batch.length; i += 10) await Promise.all(batch.slice(i, i + 10).map(put));
console.log(`added ${added}, already present ${skipped}`);
