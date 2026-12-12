// Add details to wines already in the table. Dry run unless --commit is passed.
// Usage: node functions/scripts/enrich-catalog.mjs data/catalog/wine-details.jsonl --table NAME [--limit 100] [--commit]
// Only fills attributes that are missing, and never creates a wine.
import { readFileSync } from "node:fs";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, UpdateCommand } from "@aws-sdk/lib-dynamodb";

const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const file = args[0];
const table = opt("--table");
if (!file || !table) throw new Error("usage: enrich-catalog.mjs FILE --table NAME [--limit N] [--commit]");

const rows = readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const batch = rows.slice(0, Number(opt("--limit") ?? rows.length));
if (!args.includes("--commit")) {
  console.log(`dry run: would fill details on up to ${batch.length} wines in ${table}. First:`, batch[0]);
  process.exit(0);
}

const doc = DynamoDBDocumentClient.from(new DynamoDBClient({ region: "us-east-1" }));
let updated = 0;
let missing = 0;
async function update({ id, source, ...fields }) {
  const names = { "#u": "updatedAt" };
  const values = { ":u": new Date().toISOString() };
  const sets = ["#u = :u"];
  Object.entries(fields)
    .filter(([, v]) => v != null && !(Array.isArray(v) && !v.length))
    .forEach(([k, v], i) => {
      names[`#f${i}`] = k;
      values[`:f${i}`] = v;
      sets.push(`#f${i} = if_not_exists(#f${i}, :f${i})`);
    });
  if (source) {
    // The LWIN link is already first in the list; add this source once.
    names["#s"] = "sources";
    names["#d"] = "detailSource";
    values[":s"] = [source];
    values[":d"] = source.label;
    values[":none"] = [];
  }
  const run = (extra) => doc.send(new UpdateCommand({
    TableName: table,
    Key: { PK: `BOTTLE#${id}`, SK: "#META" },
    UpdateExpression: `SET ${[...sets, ...extra].join(", ")}`,
    ConditionExpression: "attribute_exists(PK)",
    ExpressionAttributeNames: names,
    ExpressionAttributeValues: values,
  }));
  try {
    if (source) {
      try {
        await doc.send(new UpdateCommand({
          TableName: table,
          Key: { PK: `BOTTLE#${id}`, SK: "#META" },
          UpdateExpression: "SET #s = list_append(if_not_exists(#s, :none), :s), #d = :d",
          ConditionExpression: "attribute_exists(PK) AND attribute_not_exists(#d)",
          ExpressionAttributeNames: { "#s": "sources", "#d": "detailSource" },
          ExpressionAttributeValues: { ":s": [source], ":d": source.label, ":none": [] },
        }));
      } catch (e) {
        if (e.name !== "ConditionalCheckFailedException") throw e;
      }
      delete names["#s"];
      delete names["#d"];
      delete values[":s"];
      delete values[":d"];
      delete values[":none"];
    }
    await run([]);
    updated++;
  } catch (e) {
    if (e.name !== "ConditionalCheckFailedException") throw e;
    missing++;
  }
}
for (let i = 0; i < batch.length; i += 10) await Promise.all(batch.slice(i, i + 10).map(update));
console.log(`updated ${updated}, not in table ${missing}`);
