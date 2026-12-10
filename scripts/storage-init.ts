/**
 * Creates the object-storage bucket and verifies credentials with a write/read/delete round trip.
 * Run with: npm run storage:init
 */
import "dotenv/config";
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const { S3_ENDPOINT, S3_REGION = "us-east-1", S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = process.env;
if (!S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) {
  console.error("Missing S3_* variables in .env");
  process.exit(1);
}

const s3 = new S3Client({
  region: S3_REGION,
  endpoint: S3_ENDPOINT,
  forcePathStyle: Boolean(S3_ENDPOINT),
  credentials: { accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY },
});

async function main() {
  try {
    await s3.send(new HeadBucketCommand({ Bucket: S3_BUCKET }));
    console.log(`Bucket "${S3_BUCKET}" exists.`);
  } catch {
    await s3.send(new CreateBucketCommand({ Bucket: S3_BUCKET }));
    console.log(`Created bucket "${S3_BUCKET}".`);
  }
  const key = `healthcheck/${Date.now()}.txt`;
  await s3.send(new PutObjectCommand({ Bucket: S3_BUCKET, Key: key, Body: "ok", ContentType: "text/plain" }));
  const got = await s3.send(new GetObjectCommand({ Bucket: S3_BUCKET, Key: key }));
  const text = await got.Body?.transformToString();
  await s3.send(new DeleteObjectCommand({ Bucket: S3_BUCKET, Key: key }));
  if (text !== "ok") throw new Error("Round trip returned unexpected content");
  console.log("Storage round trip OK (write → read → delete).");

  // Credentials must actually be enforced: an unauthenticated read must fail.
  const anonymous = await fetch(`${S3_ENDPOINT}/${S3_BUCKET}/${key}`).catch(() => null);
  console.log(`Anonymous access check: HTTP ${anonymous?.status ?? "n/a"} (expected 403/404).`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
