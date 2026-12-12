// Scheduled: writes the public catalogue to S3 as one gzipped JSON file, which
// CloudFront serves from /media/catalog.json. Much faster than listBottles, at
// the price of admin edits taking up to about 15 minutes to reach visitors.
import { gzipSync } from "node:zlib";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { queryGsi1 } from "./lib/ddb.js";

const s3 = new S3Client({});
// Same fields the web app asks listBottles for; nothing else leaves the table.
const FIELDS = [
  "id", "brand", "name", "expression", "abv", "grapeRegion", "aging", "aromas",
  "flavors", "tastingNotes", "story", "accent", "verified", "additiveFree", "imageKeys",
  "grapes", "body", "acidity", "pairings",
];

export async function handler() {
  const items = await queryGsi1<Record<string, unknown>>("BOTTLE");
  if (!items.length) throw new Error("no bottles found; keeping the previous snapshot");
  const bottles = items.map((item) =>
    Object.fromEntries(FIELDS.filter((f) => item[f] != null).map((f) => [f, item[f]]))
  );
  await s3.send(new PutObjectCommand({
    Bucket: process.env.UPLOAD_BUCKET!,
    Key: "media/catalog.json",
    Body: gzipSync(JSON.stringify(bottles)),
    ContentType: "application/json",
    ContentEncoding: "gzip",
    CacheControl: "public, max-age=300",
  }));
  return { count: bottles.length };
}
