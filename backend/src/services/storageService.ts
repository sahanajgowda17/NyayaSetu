import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { env } from '../config/env.js';

export interface ObjectStorageClient {
  isConfigured(): boolean;
  putEncryptedObject(key: string, ciphertext: Buffer): Promise<void>;
  getEncryptedObject(key: string): Promise<Buffer>;
  deleteObject(key: string): Promise<void>;
}

class S3ObjectStorage implements ObjectStorageClient {
  private client: S3Client | null = null;

  isConfigured(): boolean {
    return Boolean(env.S3_BUCKET && env.S3_ACCESS_KEY && env.S3_SECRET_KEY);
  }

  private getClient(): S3Client {
    if (!this.isConfigured()) {
      throw new Error(
        'Private object storage is not configured. Set S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY (and S3_ENDPOINT for MinIO).'
      );
    }
    if (!this.client) {
      this.client = new S3Client({
        region: env.S3_REGION,
        ...(env.S3_ENDPOINT ? { endpoint: env.S3_ENDPOINT } : {}),
        forcePathStyle: env.S3_FORCE_PATH_STYLE,
        credentials: {
          accessKeyId: env.S3_ACCESS_KEY,
          secretAccessKey: env.S3_SECRET_KEY,
        },
      });
    }
    return this.client;
  }

  async putEncryptedObject(key: string, ciphertext: Buffer): Promise<void> {
    await this.getClient().send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
        Body: ciphertext,
        // Always opaque binary ciphertext — never public ACL, never raw user MIME
        ContentType: 'application/octet-stream',
        CacheControl: 'no-store',
      })
    );
  }

  async getEncryptedObject(key: string): Promise<Buffer> {
    const res = await this.getClient().send(
      new GetObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
      })
    );
    if (!res.Body) {
      throw new Error('Encrypted object body is empty');
    }
    const bytes = await res.Body.transformToByteArray();
    return Buffer.from(bytes);
  }

  async deleteObject(key: string): Promise<void> {
    await this.getClient().send(
      new DeleteObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
      })
    );
  }
}

let activeStorage: ObjectStorageClient = new S3ObjectStorage();

export function getObjectStorage(): ObjectStorageClient {
  return activeStorage;
}

/** Used strictly by automated tests to inject an isolated in-memory storage backend. */
export function setObjectStorageForTesting(client: ObjectStorageClient): void {
  activeStorage = client;
}
