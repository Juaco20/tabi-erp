# Tabi ERP

Plugin de WordPress / WooCommerce para la gestión de Tabi Coffee: dashboard, pedidos de la tienda en tiempo real, envíos Blue Express, calendario de eventos, gastos, documentos e IVA.

## Instalación

Descarga [`dist/tabi-erp.zip`](dist/tabi-erp.zip) y súbelo en **Plugins → Añadir nuevo → Subir plugin**. Después aparece **Tabi ERP** en el menú del administrador.

## Actualizaciones

El plugin revisa `update.json` de este repositorio. Cuando hay una versión nueva, WordPress la muestra en **Plugins** como cualquier otra actualización (o la instala sola si las actualizaciones automáticas están activadas para Tabi ERP).

Para publicar una versión: subir el número en el encabezado `Version:` y en `TABI_ERP_VERSION` de `tabi-erp/tabi-erp.php`, correr `./release.sh "qué cambió"` y hacer commit y push a `main`.

## Datos

El código no guarda datos ni claves. Pedidos, gastos, eventos y pagos viven en la base de datos del WordPress donde está instalado.
