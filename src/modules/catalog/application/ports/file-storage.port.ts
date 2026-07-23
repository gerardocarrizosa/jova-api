export interface StoredFile {
  /** Ruta relativa persistida (p. ej. "products/uuid.png"); se sirve bajo /uploads. */
  path: string;
}

export const FILE_STORAGE = Symbol('FileStorage');

/**
 * Abstracción de almacenamiento de archivos. Hoy: disco local.
 * Mañana: Cloudflare R2 / S3 sin tocar el dominio ni los use cases.
 */
export interface FileStorage {
  save(
    buffer: Buffer,
    originalName: string,
    folder: string,
  ): Promise<StoredFile>;
  delete(path: string): Promise<void>;
}
