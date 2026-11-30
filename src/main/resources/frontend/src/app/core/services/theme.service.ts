import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';

export type TemaPreferencia = 'claro' | 'oscuro' | 'sistema';

const STORAGE_KEY = 'productos.tema';
const CONSULTA_OSCURA = '(prefers-color-scheme: dark)';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly mediaQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(CONSULTA_OSCURA)
      : null;
  private readonly preferencia = signal<TemaPreferencia>(this.leerPreferenciaGuardada());
  private readonly sistemaOscuro = signal(this.mediaQuery?.matches ?? false);

  readonly preferenciaActual = this.preferencia.asReadonly();
  readonly oscuro = computed(
    () =>
      this.preferencia() === 'oscuro' || (this.preferencia() === 'sistema' && this.sistemaOscuro()),
  );
  readonly temaAplicado = computed(() => (this.oscuro() ? 'oscuro' : 'claro'));

  constructor() {
    if (this.mediaQuery) {
      this.mediaQuery.addEventListener('change', this.alCambiarSistema);
      this.destroyRef.onDestroy(() =>
        this.mediaQuery?.removeEventListener('change', this.alCambiarSistema),
      );
    }

    effect(() => {
      const tema = this.temaAplicado();
      this.document.documentElement.dataset['tema'] = tema;
      this.document.documentElement.style.colorScheme = tema;
    });
  }

  aplicarPreferencia(tema: string | null | undefined): void {
    this.preferencia.set(this.normalizar(tema));
  }

  establecerPreferencia(tema: string | null | undefined): void {
    const normalizado = this.normalizar(tema);
    this.preferencia.set(normalizado);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, normalizado);
    }
  }

  private alCambiarSistema = (evento: MediaQueryListEvent): void => {
    this.sistemaOscuro.set(evento.matches);
  };

  private leerPreferenciaGuardada(): TemaPreferencia {
    if (typeof localStorage === 'undefined') {
      return 'sistema';
    }
    return this.normalizar(localStorage.getItem(STORAGE_KEY));
  }

  private normalizar(tema: string | null | undefined): TemaPreferencia {
    return tema === 'claro' || tema === 'oscuro' || tema === 'sistema' ? tema : 'sistema';
  }
}
