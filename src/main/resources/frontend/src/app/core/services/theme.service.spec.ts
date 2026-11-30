import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

type Listener = (evento: MediaQueryListEvent) => void;

function configurarMatchMedia(matches: boolean) {
  const listeners = new Set<Listener>();
  const media = {
    matches,
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addEventListener: (_tipo: string, listener: Listener) => listeners.add(listener),
    removeEventListener: (_tipo: string, listener: Listener) => listeners.delete(listener),
    addListener: (listener: Listener) => listeners.add(listener),
    removeListener: (listener: Listener) => listeners.delete(listener),
    dispatchEvent: () => true,
  };

  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => media),
  );

  return {
    cambiar: (nuevo: boolean) =>
      listeners.forEach((listener) => listener({ matches: nuevo } as MediaQueryListEvent)),
  };
}

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-tema');
    document.documentElement.style.colorScheme = '';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    document.documentElement.removeAttribute('data-tema');
    document.documentElement.style.colorScheme = '';
  });

  it('aplica claro y oscuro segun la preferencia', () => {
    configurarMatchMedia(false);
    TestBed.configureTestingModule({});
    const service = TestBed.inject(ThemeService);

    service.establecerPreferencia('claro');
    TestBed.flushEffects();
    expect(document.documentElement.dataset['tema']).toBe('claro');

    service.aplicarPreferencia('oscuro');
    TestBed.flushEffects();
    expect(document.documentElement.dataset['tema']).toBe('oscuro');
    expect(document.documentElement.style.colorScheme).toBe('oscuro');
    expect(localStorage.getItem('productos.tema')).toBe('claro');
  });

  it('sigue el tema del sistema cuando cambia la preferencia del navegador', () => {
    const sistema = configurarMatchMedia(false);
    TestBed.configureTestingModule({});
    const service = TestBed.inject(ThemeService);

    service.establecerPreferencia('sistema');
    TestBed.flushEffects();
    expect(document.documentElement.dataset['tema']).toBe('claro');

    sistema.cambiar(true);
    TestBed.flushEffects();
    expect(document.documentElement.dataset['tema']).toBe('oscuro');
  });

  it('recupera la preferencia guardada al iniciar', () => {
    localStorage.setItem('productos.tema', 'oscuro');
    configurarMatchMedia(false);
    TestBed.configureTestingModule({});
    TestBed.inject(ThemeService);

    TestBed.flushEffects();
    expect(document.documentElement.dataset['tema']).toBe('oscuro');
  });
});
