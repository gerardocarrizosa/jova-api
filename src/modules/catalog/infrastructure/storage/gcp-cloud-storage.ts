import { randomUUID } from 'node:crypto';
import { extname, join } from 'node:path';

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Storage } from '@google-cloud/storage';

import {
  FileStorage,
  UploadUrlResult,
} from '../../application/ports/file-storage.port';

/**
 * Almacenamiento en GCP Cloud Storage usando presigned URLs (V4).
 * El cliente sube directamente al bucket; el servidor solo genera
 * la URL firmada y registra la ruta relativa en la base de datos.
 */
@Injectable()
export class GcpCloudStorage implements FileStorage {
  private readonly logger = new Logger(GcpCloudStorage.name);
  private readonly bucketName: string;
  private readonly storage: Storage;
  private readonly publicUrlBase: string;

  constructor(config: ConfigService) {
    this.bucketName = config.getOrThrow<string>('GCS_BUCKET_NAME');
    this.storage = new Storage();
    this.publicUrlBase = `https://storage.googleapis.com/${this.bucketName}`;
  }

  async initiateUpload(
    originalName: string,
    folder: string,
    contentType: string,
  ): Promise<UploadUrlResult> {
    const extension = extname(originalName).toLowerCase() || '.bin';
    const relativePath = join(folder, `${randomUUID()}${extension}`)
      .split('\\')
      .join('/');

    const [url] = await this.storage
      .bucket(this.bucketName)
      .file(relativePath)
      .getSignedUrl({
        version: 'v4',
        action: 'write',
        expires: Date.now() + 10 * 60 * 1000, // 10 minutos
        contentType,
      });

    return { path: relativePath, uploadUrl: url };
  }

  async delete(path: string): Promise<void> {
    try {
      await this.storage.bucket(this.bucketName).file(path).delete();
    } catch (error) {
      this.logger.warn(
        `Failed to delete "gs://${this.bucketName}/${path}": ${(error as Error).message}`,
      );
    }
  }

  resolveUrl(path: string): string {
    return `${this.publicUrlBase}/${path}`;
  }
}
