import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  FileStorage,
  UploadUrlResult,
} from '../../application/ports/file-storage.port';

/**
 * Almacenamiento en disco local (legacy). No se usa en producción;
 * se conserva para desarrollo local sin credenciales de GCP.
 */
@Injectable()
export class LocalDiskFileStorage implements FileStorage {
  private readonly logger = new Logger(LocalDiskFileStorage.name);
  private readonly baseDir: string;

  constructor(config: ConfigService) {
    this.baseDir = resolve(config.getOrThrow<string>('UPLOADS_DIR'));
  }

  async initiateUpload(
    originalName: string,
    folder: string,
    _contentType: string,
  ): Promise<UploadUrlResult> {
    const extension = extname(originalName).toLowerCase() || '.bin';
    const relativePath = join(folder, `${randomUUID()}${extension}`)
      .split('\\')
      .join('/');
    const absolutePath = join(this.baseDir, relativePath);

    await mkdir(join(this.baseDir, folder), { recursive: true });

    // Para compatibilidad con la interfaz, escribimos un archivo vacío
    // que el cliente local simplemente sobreescribiría vía PUT al /uploads/...
    await writeFile(absolutePath, Buffer.alloc(0));

    return {
      path: relativePath,
      uploadUrl: `/uploads/${relativePath}`,
    };
  }

  async delete(path: string): Promise<void> {
    try {
      await unlink(join(this.baseDir, path));
    } catch (error) {
      this.logger.warn(
        `Failed to delete file "${path}": ${(error as Error).message}`,
      );
    }
  }

  resolveUrl(path: string): string {
    return `/uploads/${path}`;
  }
}
