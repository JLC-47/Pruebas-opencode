import { TestBed } from '@angular/core/testing';
import { FavoritosService } from './favoritos.service';

describe('FavoritosService', () => {
  let service: FavoritosService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(FavoritosService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('alterna favoritos y persiste los cambios', () => {
    expect(service.alternar(3)).toBe(true);
    expect(service.esFavorito(3)).toBe(true);
    expect(service.cantidad()).toBe(1);
    expect(JSON.parse(localStorage.getItem('productos.favoritos') ?? '[]')).toEqual([3]);

    expect(service.alternar(3)).toBe(false);
    expect(service.esFavorito(3)).toBe(false);
    expect(service.cantidad()).toBe(0);
  });

  it('recupera favoritos guardados al iniciar', () => {
    localStorage.setItem('productos.favoritos', JSON.stringify([7, 7, 9]));
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    service = TestBed.inject(FavoritosService);

    expect(service.ids()).toEqual([7, 9]);
    expect(service.cantidad()).toBe(2);
  });

  it('limpia todos los favoritos', () => {
    service.agregar(1);
    service.agregar(2);
    service.limpiar();

    expect(service.ids()).toEqual([]);
    expect(localStorage.getItem('productos.favoritos')).toBeNull();
  });
});
