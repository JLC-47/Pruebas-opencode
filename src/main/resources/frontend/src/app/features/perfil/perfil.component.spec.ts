import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { Perfil } from '../../core/models/perfil.model';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { PerfilService } from '../../core/services/perfil.service';
import { ThemeService } from '../../core/services/theme.service';
import { PerfilComponent } from './perfil.component';

const perfil: Perfil = {
  id: 1,
  username: 'cliente',
  roles: ['USER'],
  nombre: 'Cliente Ejemplo',
  bio: 'Me gusta comprar tecnologia',
  avatarUrl: '',
  tema: 'claro',
  idioma: 'es',
  notificacionesActivas: true,
  enabled: true,
};

describe('PerfilComponent', () => {
  let perfilMock: {
    obtener: ReturnType<typeof vi.fn>;
    actualizar: ReturnType<typeof vi.fn>;
    cambiarContrasena: ReturnType<typeof vi.fn>;
  };
  let authMock: {
    usuario: ReturnType<typeof signal>;
    actualizarUsuario: ReturnType<typeof vi.fn>;
  };
  let notificationMock: {
    exito: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
  };
  let themeMock: {
    aplicarPreferencia: ReturnType<typeof vi.fn>;
    establecerPreferencia: ReturnType<typeof vi.fn>;
  };

  async function configurar() {
    perfilMock = {
      obtener: vi.fn(() => of(perfil)),
      actualizar: vi.fn(() => of(perfil)),
      cambiarContrasena: vi.fn(() => of(void 0)),
    };
    authMock = {
      usuario: signal({ id: 1, username: 'cliente', roles: ['USER'] }),
      actualizarUsuario: vi.fn(),
    };
    notificationMock = { exito: vi.fn(), error: vi.fn() };
    themeMock = { aplicarPreferencia: vi.fn(), establecerPreferencia: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [PerfilComponent],
      providers: [
        provideRouter([]),
        { provide: PerfilService, useValue: perfilMock },
        { provide: AuthService, useValue: authMock },
        { provide: NotificationService, useValue: notificationMock },
        { provide: ThemeService, useValue: themeMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(PerfilComponent);
    return { fixture, componente: fixture.componentInstance };
  }

  it('carga el perfil y rellena el formulario', async () => {
    const { fixture, componente } = await configurar();
    fixture.detectChanges();

    expect(perfilMock.obtener).toHaveBeenCalled();
    expect(componente.form.getRawValue()).toEqual({
      nombre: 'Cliente Ejemplo',
      bio: 'Me gusta comprar tecnologia',
      avatarUrl: '',
      tema: 'claro',
      idioma: 'es',
      notificacionesActivas: true,
    });
    expect(themeMock.aplicarPreferencia).toHaveBeenCalledWith('claro');
  });

  it('aplica el tema en vivo al cambiar la preferencia', async () => {
    const { fixture, componente } = await configurar();
    fixture.detectChanges();

    componente.form.controls.tema.setValue('oscuro');

    expect(themeMock.aplicarPreferencia).toHaveBeenCalledWith('oscuro');
  });

  it('guarda las preferencias y actualiza la sesion', async () => {
    const { fixture, componente } = await configurar();
    fixture.detectChanges();

    componente.form.patchValue({
      nombre: 'Ana Perez',
      tema: 'oscuro',
      idioma: 'en',
      notificacionesActivas: false,
    });
    componente.guardar();

    expect(perfilMock.actualizar).toHaveBeenCalledWith(
      expect.objectContaining({ nombre: 'Ana Perez', tema: 'oscuro', idioma: 'en' }),
    );
    expect(authMock.actualizarUsuario).toHaveBeenCalledWith(
      expect.objectContaining({ tema: 'claro', nombre: 'Cliente Ejemplo' }),
    );
    expect(themeMock.establecerPreferencia).toHaveBeenCalledWith('claro');
    expect(notificationMock.exito).toHaveBeenCalled();
  });

  it('no guarda cuando el formulario es invalido', async () => {
    const { fixture, componente } = await configurar();
    fixture.detectChanges();

    componente.form.controls.tema.setValue('rosa');
    componente.guardar();

    expect(perfilMock.actualizar).not.toHaveBeenCalled();
    expect(componente.form.controls.tema.touched).toBe(true);
  });

  it('cambia la contrasena y limpia el formulario', async () => {
    const { fixture, componente } = await configurar();
    fixture.detectChanges();

    componente.passwordForm.setValue({
      contrasenaActual: 'claveActual123',
      contrasenaNueva: 'claveNueva123',
    });
    componente.cambiarContrasena();

    expect(perfilMock.cambiarContrasena).toHaveBeenCalledWith({
      contrasenaActual: 'claveActual123',
      contrasenaNueva: 'claveNueva123',
    });
    expect(componente.passwordForm.controls.contrasenaNueva.value).toBe('');
    expect(notificationMock.exito).toHaveBeenCalled();
  });

  it('descarta los cambios sin guardar y restaura el perfil', async () => {
    const { fixture, componente } = await configurar();
    fixture.detectChanges();

    componente.form.patchValue({ nombre: 'Otro nombre', tema: 'oscuro' });
    componente.form.markAsDirty();
    expect(componente.form.dirty).toBe(true);

    componente.descartarCambios();

    expect(componente.form.controls.nombre.value).toBe('Cliente Ejemplo');
    expect(componente.form.controls.tema.value).toBe('claro');
    expect(componente.form.dirty).toBe(false);
  });

  it('calcula la seguridad de la contrasena nueva', async () => {
    const { fixture, componente } = await configurar();
    fixture.detectChanges();

    expect(componente.fuerzaContrasena()).toBe(0);

    componente.passwordForm.controls.contrasenaNueva.setValue('claveLarga123!');

    expect(componente.fuerzaContrasena()).toBe(4);
    expect(componente.etiquetaFuerza()).toBe('Excelente');
  });

  it('muestra el error cuando no se puede cargar el perfil', async () => {
    const { fixture, componente } = await configurar();
    perfilMock.obtener.mockReturnValue(throwError(() => new Error('Fallo de red')));
    fixture.detectChanges();

    expect(componente.error()).toBe('Fallo de red');
  });
});
