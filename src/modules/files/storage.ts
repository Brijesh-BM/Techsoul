import "server-only";
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "@/lib/env";

/**
 * Thin wrapper over any S3-compatible object store (SeaweedFS locally, managed S3/R2 in production).
 * Buckets are private. Avatars are streamed by the app; other files are downloaded through
 * short-lived signed URLs issued after an authorization check (Blueprint E.9).
 */
let client: S3Client | null = null;

function config() {
  const { S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_REGION } = env;
  if (!S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) {
    throw new Error("Object storage is not configured (S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY).");
  }
  return { endpoint: S3_ENDPOINT, bucket: S3_BUCKET, region: S3_REGION, accessKeyId: S3_ACCESS_KEY_ID, secretAccessKey: S3_SECRET_ACCESS_KEY };
}

function getClient() {
  if (client) return client;
  const c = config();
  client = new S3Client({
    region: c.region,
    endpoint: c.endpoint,
    forcePathStyle: Boolean(c.endpoint), // required by SeaweedFS/MinIO-style endpoints
    credentials: { accessKeyId: c.accessKeyId, secretAccessKey: c.secretAccessKey },
  });
  return client;
}

export async function putObject(key: string, body: Uint8Array, contentType: string) {
  await getClient().send(
    new PutObjectCommand({ Bucket: config().bucket, Key: key, Body: body, ContentType: contentType }),
  );
}

/** Returns the object body as a web stream plus metadata, or null if it doesn't exist. */
export async function getObject(key: string) {
  try {
    const result = await getClient().send(new GetObjectCommand({ Bucket: config().bucket, Key: key }));
    if (!result.Body) return null;
    return {
      body: result.Body.transformToWebStream(),
      contentType: result.ContentType ?? "application/octet-stream",
      contentLength: result.ContentLength,
    };
  } catch (error) {
    if (error instanceof Error && (error.name === "NoSuchKey" || error.name === "NotFound")) return null;
    throw error;
  }
}

/** Signed links live 5 minutes (E.9). */
export const SIGNED_URL_SECONDS = 300;

/**
 * A short-lived download link. The response is always an attachment with a neutral content
 * type, so no uploaded file is ever rendered inline by a browser (E.9).
 */
export async function signedDownloadUrl(key: string, fileName: string): Promise<string> {
  const ascii = fileName.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return getSignedUrl(
    getClient(),
    new GetObjectCommand({
      Bucket: config().bucket,
      Key: key,
      ResponseContentDisposition: `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      ResponseContentType: "application/octet-stream",
      ResponseCacheControl: "private, no-store",
    }),
    { expiresIn: SIGNED_URL_SECONDS },
  );
}

export async function deleteObject(key: string) {
  await getClient().send(new DeleteObjectCommand({ Bucket: config().bucket, Key: key }));
}

/** Create the bucket if missing (local development / first deploy). */
export async function ensureBucket() {
  const { bucket } = config();
  try {
    await getClient().send(new HeadBucketCommand({ Bucket: bucket }));
  } catch {
    await getClient().send(new CreateBucketCommand({ Bucket: bucket }));
  }
}
