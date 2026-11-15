import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import { env } from '../config/env';

export interface UploadResult {
  fileKey: string;
  fileUrl: string;
}

export interface IStorageService {
  uploadFile(file: Express.Multer.File, customKey?: string): Promise<UploadResult>;
  getFileStream(fileKey: string): Promise<Readable>;
  getFilePath?(fileKey: string): string;
  deleteFile(fileKey: string): Promise<void>;
}

/**
 * Local Disk Storage Service (Default for local development)
 * Stores files securely in `backend/uploads/`
 */
export class LocalStorageService implements IStorageService {
  private uploadsDir: string;

  constructor() {
    this.uploadsDir = path.resolve(process.cwd(), 'uploads');
    if (!fs.existsSync(this.uploadsDir)) {
      fs.mkdirSync(this.uploadsDir, { recursive: true });
    }
  }

  async uploadFile(file: Express.Multer.File, customKey?: string): Promise<UploadResult> {
    const ext = path.extname(file.originalname);
    const uniqueKey = customKey || `${Date.now()}-${Math.random().toString(36).substring(2, 9)}${ext}`;
    const destinationPath = path.join(this.uploadsDir, uniqueKey);

    // If file was stored in memory buffer
    if (file.buffer) {
      await fs.promises.writeFile(destinationPath, file.buffer);
    } else if (file.path) {
      // If file was written to a temp path by multer
      await fs.promises.copyFile(file.path, destinationPath);
      await fs.promises.unlink(file.path).catch(() => {});
    } else {
      throw new Error('Multer file has neither buffer nor path');
    }

    const fileUrl = `/api/documents/file/${uniqueKey}`;
    return { fileKey: uniqueKey, fileUrl };
  }

  async getFileStream(fileKey: string): Promise<Readable> {
    const filePath = this.getFilePath(fileKey);
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found on disk: ${fileKey}`);
    }
    return fs.createReadStream(filePath);
  }

  getFilePath(fileKey: string): string {
    // Sanitize fileKey to prevent directory traversal
    const safeKey = path.basename(fileKey);
    return path.join(this.uploadsDir, safeKey);
  }

  async deleteFile(fileKey: string): Promise<void> {
    const filePath = this.getFilePath(fileKey);
    if (fs.existsSync(filePath)) {
      await fs.promises.unlink(filePath).catch(() => {});
    }
  }
}

/**
 * AWS S3 Storage Service (For cloud deployments)
 */
export class S3StorageService implements IStorageService {
  private bucket: string;

  constructor() {
    this.bucket = env.AWS_S3_BUCKET_NAME;
  }

  async uploadFile(file: Express.Multer.File, customKey?: string): Promise<UploadResult> {
    const ext = path.extname(file.originalname);
    const key = customKey || `documents/${Date.now()}-${Math.random().toString(36).substring(2, 9)}${ext}`;
    
    // Dynamically import AWS SDK when needed
    const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3');
    const s3 = new S3Client({ region: env.AWS_REGION });

    await s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      })
    );

    const fileUrl = `https://${this.bucket}.s3.${env.AWS_REGION}.amazonaws.com/${key}`;
    return { fileKey: key, fileUrl };
  }

  async getFileStream(fileKey: string): Promise<Readable> {
    const { S3Client, GetObjectCommand } = await import('@aws-sdk/client-s3');
    const s3 = new S3Client({ region: env.AWS_REGION });

    const response = await s3.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: fileKey,
      })
    );

    if (!response.Body) {
      throw new Error(`Empty body returned from S3 for key: ${fileKey}`);
    }

    return response.Body as unknown as Readable;
  }

  async deleteFile(fileKey: string): Promise<void> {
    const { S3Client, DeleteObjectCommand } = await import('@aws-sdk/client-s3');
    const s3 = new S3Client({ region: env.AWS_REGION });

    await s3.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: fileKey,
      })
    );
  }
}

/**
 * Storage Factory
 */
export const getStorageService = (): IStorageService => {
  if (env.USE_LOCAL_STORAGE || !env.AWS_ACCESS_KEY_ID) {
    return new LocalStorageService();
  }
  return new S3StorageService();
};
