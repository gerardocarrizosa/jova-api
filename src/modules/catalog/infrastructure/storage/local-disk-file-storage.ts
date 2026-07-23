import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  FileStorage,
  StoredFile,
} from '../../application/ports/file-storage.port';

/**
 * Almacenamiento en disco local. La ruta persistida es relativa (folder/uuid.ext)
 * para que migrar a R2/S3 solo requiera otra implementación de FileStorage.
 */
@Injectable()
export class LocalDiskFileStorage implements FileStorage {
  private readonly logger = new Logger(LocalDiskFileStorage.name);
  private readonly baseDir: string;

  constructor(config: ConfigService) {
    this.baseDir = resolve(config.getOrThrow<string>('UPLOADS_DIR'));
  }

  async save(
    buffer: Buffer,
    originalName: string,
    folder: string,
  ): Promise<StoredFile> {
    const extension = extname(originalName).toLowerCase() || '.bin';
    const relativePath = join(folder, `${randomUUID()}${extension}`);
    const absolutePath = join(this.baseDir, relativePath);

    await mkdir(join(this.baseDir, folder), { recursive: true });
    await writeFile(absolutePath, buffer);

    return { path: relativePath.split('\\').join('/') };
  }

  async delete(path: string): Promise<void> {
    try {
      await unlink(join(this.baseDir, path));
    } catch (error) {
      // Borrar un archivo inexistente no debe romper la operación de negocio.
      this.logger.warn(
        `Failed to delete file "${path}": ${(error as Error).message}`,
      );
    }
  }
}
