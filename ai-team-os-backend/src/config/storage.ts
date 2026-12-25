import {
  CreateBucketCommand,
  DeleteObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const endpoint = process.env.S3_ENDPOINT ?? "http://localhost:9000";
const region = process.env.S3_REGION ?? "us-east-1";
const bucket = process.env.S3_BUCKET ?? "ai-team-os";
const accessKeyId = process.env.S3_ACCESS_KEY_ID ?? "minioadmin";
const secretAccessKey =
  process.env.S3_SECRET_ACCESS_KEY ?? "minioadmin_dev_password";
const forcePathStyle = (process.env.S3_FORCE_PATH_STYLE ?? "true") === "true";

export const s3Client = new S3Client({
  endpoint,
  region,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
  forcePathStyle,
});

export const S3_BUCKET = bucket;

let bucketReady = false;

export async function ensureBucketExists(): Promise<void> {
  if (bucketReady) return;

  try {
    await s3Client.send(new HeadBucketCommand({ Bucket: bucket }));
  } catch {
    await s3Client.send(new CreateBucketCommand({ Bucket: bucket }));
  }

  bucketReady = true;
}

export async function uploadObject(params: {
  key: string;
  body: Buffer;
  contentType: string;
}): Promise<{ key: string; bucket: string }> {
  await ensureBucketExists();

  await s3Client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
    }),
  );

  return { key: params.key, bucket };
}

export async function deleteObject(key: string): Promise<void> {
  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );
}
