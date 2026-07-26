# Arquitectura multisucursal

## Objetivo

Cada sucursal debe continuar vendiendo cuando no tenga conexión a Internet. Las cajas se conectan a un servidor local dentro de la sucursal; este sincroniza la información con el servidor central.

## Componentes

- **Caja POS:** navegador con la interfaz React. Usa la red local de la sucursal.
- **Servidor de sucursal:** API local, base de datos local y agente de sincronización. Atiende cajas, impresora y futuras integraciones de balanza.
- **Servidor central:** API administrativa, base de datos consolidada, usuarios globales, catálogo maestro, reportes y respaldo.

## Regla de operación

1. La caja registra cada venta en el servidor de sucursal.
2. El servidor local confirma la venta antes de imprimir el comprobante.
3. El agente de sincronización envía eventos al central cuando exista conectividad.
4. El central confirma el evento. La sucursal conserva el evento para auditoría.

## Datos que deben identificar cada venta

- Identificador único de venta.
- Sucursal y caja de origen.
- Cajero responsable.
- Fecha y hora con zona horaria.
- Detalle, medios de pago, descuentos e impuestos.
- Estado de sincronización y trazabilidad de cambios.

## Estrategia de conflictos

- Las ventas y movimientos de stock son eventos inmutables; no se reemplazan entre sí.
- El catálogo, precios y usuarios se administran en el central y se distribuyen a sucursales.
- Los ajustes de inventario quedan auditados con usuario, motivo y hora.

## Próximo incremento técnico

Reemplazar el almacenamiento del navegador por una API local de sucursal y una base de datos PostgreSQL. Después se implementará el agente de sincronización con el servidor central.
