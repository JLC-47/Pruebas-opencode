import { Injectable, computed, signal } from '@angular/core';

const STORAGE_KEY = 'productos.favoritos';

@Injectable({ providedIn: 'root' })
export class FavoritosService {
  private readonly idsSignal = signal<number[]>(this.leer());

  readonly ids = this.idsSignal.asReadonly();
  readonly cantidad = computed(() => this.idsSignal().length);

  alternar(id: number): boolean {
    if (this.esFavorito(id)) {
      this.quitar(id);
      return false;
    }
    this.agregar(id);
    return true;
  }

  agregar(id: number): void {
    this.idsSignal.update((ids) => (ids.includes(id) ? ids : [...ids, id]));
    this.guardar();
  }

  quitar(id: number): void {
    this.idsSignal.update((ids) => ids.filter((favorito) => favorito !== id));
    this.guardar();
  }

  esFavorito(id: number): boolean {
    return this.idsSignal().includes(id);
  }

  limpiar(): void {
    this.idsSignal.set([]);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  private guardar(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.idsSignal()));
    }
  }

  private leer(): number[] {
    if (typeof localStorage === 'undefined') {
      return [];
    }

    try {
      const valor = localStorage.getItem(STORAGE_KEY);
      if (!valor) {
        return [];
      }
      const favoritos = JSON.parse(valor) as unknown;
      if (!Array.isArray(favoritos)) {
        localStorage.removeItem(STORAGE_KEY);
        return [];
      }
      return [...new Set(favoritos.filter((id): id is number => typeof id === 'number'))];
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return [];
    }
  }
}
