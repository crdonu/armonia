// Datos guardados solo en este navegador. Se usa en el modo de pruebas.
import type { DataRepository } from '../application/ports';
import type { AppData } from '../domain/entities';
import { isAppData } from '../application/data';

export class LocalStorageRepository implements DataRepository {
  private readonly key: string;

  constructor(key: string) {
    this.key = key;
  }

  async load(): Promise<AppData | null> {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      return isAppData(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  async save(data: AppData): Promise<void> {
    try {
      localStorage.setItem(this.key, JSON.stringify(data));
    } catch {
      // Sin almacenamiento disponible: los datos viven solo en memoria.
    }
  }
}
