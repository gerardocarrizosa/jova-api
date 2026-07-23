export const FOLIO_GENERATOR = Symbol('FolioGenerator');

/** Genera folios consecutivos únicos (secuencia de base de datos). */
export interface FolioGenerator {
  next(): Promise<number>;
}
