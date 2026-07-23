export interface UploadUrlResult {
  /** Ruta relativa persistida (p. ej. "products/uuid.png"). */
  path: string;
  /** URL firmada para que el cliente suba el archivo directamente. */
  uploadUrl: string;
}

export const FILE_STORAGE = Symbol('FileStorage');

/**
 * Abstracción de almacenamiento de archivos.
 * Hoy: presigned URLs con GCP Cloud Storage.
 * Mañana: R2 / S3 sin tocar el dominio ni los use cases.
 */
export interface FileStorage {
  /** Genera una URL firmada para que el cliente suba directamente. */
  initiateUpload(
    originalName: string,
    folder: string,
    contentType: string,
  ): Promise<UploadUrlResult>;
  /** Elimina un objeto del almacenamiento. */
  delete(path: string): Promise<void>;
  /** Resuelve una ruta relativa a una URL pública. */
  resolveUrl(path: string): string;
}
