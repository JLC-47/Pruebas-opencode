import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ResumenVentas } from '../../core/models/vendedor.model';
import { VendedorService } from '../../core/services/vendedor.service';

@Component({
  selector: 'app-vendedor-ventas',
  imports: [RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './vendedor-ventas.component.html',
  styleUrl: './vendedor-ventas.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VendedorVentasComponent implements OnInit {
  private readonly vendedorService = inject(VendedorService);
  private readonly destroyRef = inject(DestroyRef);

  readonly resumen = signal<ResumenVentas | null>(null);
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);

  readonly ticketPromedio = computed(() => {
    const datos = this.resumen();
    if (!datos || datos.pedidos === 0) {
      return 0;
    }
    return Math.round(datos.totalVendido / datos.pedidos);
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);

    this.vendedorService
      .obtenerVentas()
      .pipe(
        finalize(() => this.cargando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (resumen) => this.resumen.set(resumen),
        error: (error: Error) => this.error.set(error.message),
      });
  }

  exportarCsv(): void {
    const datos = this.resumen();
    if (!datos || datos.ventas.length === 0) {
      return;
    }

    const filas: string[][] = [
      ['Fecha', 'Pedido', 'Comprador', 'Producto', 'Cantidad', 'Subtotal'],
      ...datos.ventas.map((venta) => [
        venta.fecha,
        `#${venta.compraId}`,
        venta.comprador,
        venta.producto,
        String(venta.cantidad),
        String(venta.subtotal),
      ]),
    ];

    const csv = filas
      .map((fila) => fila.map((valor) => `"${valor.replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' }));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = 'mis-ventas.csv';
    enlace.click();
    URL.revokeObjectURL(url);
  }
}
