import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Perfil, PerfilRequest } from '../../core/models/perfil.model';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { PerfilService } from '../../core/services/perfil.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-perfil',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './perfil.component.html',
  styleUrl: './perfil.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PerfilComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly perfilService = inject(PerfilService);
  private readonly auth = inject(AuthService);
  private readonly notification = inject(NotificationService);
  private readonly theme = inject(ThemeService);
  private readonly destroyRef = inject(DestroyRef);

  readonly temas = ['claro', 'oscuro', 'sistema'];
  readonly idiomas = ['es', 'en'];

  readonly form = this.fb.group({
    nombre: ['', [Validators.maxLength(80)]],
    bio: ['', [Validators.maxLength(300)]],
    avatarUrl: ['', [Validators.maxLength(500)]],
    tema: ['claro', [Validators.required, Validators.pattern(/^(claro|oscuro|sistema)$/)]],
    idioma: ['es', [Validators.required, Validators.pattern(/^(es|en)$/)]],
    notificacionesActivas: [true],
  });

  readonly passwordForm = this.fb.group({
    contrasenaActual: ['', [Validators.required]],
    contrasenaNueva: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });

  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly guardandoPassword = signal(false);
  readonly error = signal<string | null>(null);
  readonly perfil = signal<Perfil | null>(null);
  readonly verContrasenaActual = signal(false);
  readonly verContrasenaNueva = signal(false);

  ngOnInit(): void {
    this.form.controls.tema.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((tema) => this.theme.aplicarPreferencia(tema));
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.perfilService
      .obtener()
      .pipe(
        finalize(() => this.cargando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (perfil) => this.aplicarPerfil(perfil),
        error: (error: Error) => this.error.set(error.message),
      });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.error.set(null);
    const request: PerfilRequest = this.form.getRawValue();

    this.perfilService
      .actualizar(request)
      .pipe(
        finalize(() => this.guardando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (perfil) => {
          this.aplicarPerfil(perfil);
          this.theme.establecerPreferencia(perfil.tema);
          this.form.markAsPristine();
          this.form.markAsUntouched();
          const usuario = this.auth.usuario();
          if (usuario) {
            this.auth.actualizarUsuario({
              ...usuario,
              nombre: perfil.nombre ?? undefined,
              bio: perfil.bio ?? undefined,
              avatarUrl: perfil.avatarUrl ?? undefined,
              tema: perfil.tema,
              idioma: perfil.idioma,
              notificacionesActivas: perfil.notificacionesActivas,
            });
          }
          this.notification.exito(
            'Perfil actualizado',
            'Tus preferencias se guardaron correctamente.',
          );
        },
        error: (error: Error) => {
          this.error.set(error.message);
          this.notification.error('No se pudo guardar el perfil', error.message);
        },
      });
  }

  cambiarContrasena(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.guardandoPassword.set(true);
    this.error.set(null);

    this.perfilService
      .cambiarContrasena(this.passwordForm.getRawValue())
      .pipe(
        finalize(() => this.guardandoPassword.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.passwordForm.reset({
            contrasenaActual: '',
            contrasenaNueva: '',
          });
          this.notification.exito(
            'Contrasena actualizada',
            'Ya puedes iniciar sesion con la nueva clave.',
          );
        },
        error: (error: Error) => {
          this.error.set(error.message);
          this.notification.error('No se pudo cambiar la contrasena', error.message);
        },
      });
  }

  avatarTexto(): string {
    const nombre = this.form.controls.nombre.value.trim();
    const username = this.perfil()?.username ?? this.auth.usuario()?.username ?? '?';
    return (nombre || username).charAt(0).toUpperCase();
  }

  etiquetaTema(tema: string): string {
    if (tema === 'claro') {
      return 'Claro';
    }
    return tema === 'oscuro' ? 'Oscuro' : 'Sistema';
  }

  alternarContrasena(campo: 'actual' | 'nueva'): void {
    if (campo === 'actual') {
      this.verContrasenaActual.update((visible) => !visible);
      return;
    }
    this.verContrasenaNueva.update((visible) => !visible);
  }

  fuerzaContrasena(): number {
    const valor = this.passwordForm.controls.contrasenaNueva.value;
    if (!valor) {
      return 0;
    }
    let fuerza = valor.length >= 8 ? 1 : 0;
    fuerza += valor.length >= 12 ? 1 : 0;
    fuerza += /[A-ZÁÉÍÓÚÑ]/.test(valor) || /\d/.test(valor) ? 1 : 0;
    fuerza += /[^A-Za-z0-9]/.test(valor) ? 1 : 0;
    return Math.min(fuerza, 4);
  }

  etiquetaFuerza(): string {
    return ['Sin definir', 'Baja', 'Media', 'Buena', 'Excelente'][this.fuerzaContrasena()];
  }

  descartarCambios(): void {
    const perfil = this.perfil();
    if (perfil) {
      this.aplicarPerfil(perfil);
    } else {
      this.form.reset({
        nombre: '',
        bio: '',
        avatarUrl: '',
        tema: 'claro',
        idioma: 'es',
        notificacionesActivas: true,
      });
    }
    this.theme.aplicarPreferencia(this.perfil()?.tema ?? 'sistema');
    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  private aplicarPerfil(perfil: Perfil): void {
    this.perfil.set(perfil);
    this.form.setValue({
      nombre: perfil.nombre ?? '',
      bio: perfil.bio ?? '',
      avatarUrl: perfil.avatarUrl ?? '',
      tema: perfil.tema,
      idioma: perfil.idioma,
      notificacionesActivas: perfil.notificacionesActivas,
    });
  }
}
