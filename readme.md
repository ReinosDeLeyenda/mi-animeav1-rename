# AnimeAV1 JDownloader Renamer

Extensión de navegador para modificar enlaces de descarga en AnimeAV1 añadiendo el parámetro `jd_name`, inyectar botones de envío directo a **JDownloader** (`📥 JD`) y agregar una barra de navegación (**< Anterior / Siguiente >**) dentro del modal de descargas con reapertura automática al cambiar de episodio.

---

## Requisitos

- Google Chrome o Microsoft Edge (navegador basado en Chromium).
- JDownloader abierto si utilizas el envío directo desde el botón `📥 JD`.
- Los archivos de la extensión (`manifest.json`, `content.js`, y tu script de fondo si corresponde) en una misma carpeta local.

---

## Pasos de instalación o actualización

1. **Prepara los archivos**
   - Abre la carpeta de tu extensión.
   - Sustituye el contenido de `content.js` por la última versión proporcionada.
   - Guarda el archivo en codificación **UTF-8 (sin BOM)**.
   - Asegúrate de que `manifest.json` apunta a `content.js` y de que no existen copias duplicadas del archivo en otra carpeta.

2. **Carga o recarga la extensión en el navegador**
   - Abre `chrome://extensions` (o `edge://extensions` en Edge).
   - Activa el **Modo de desarrollador** (esquina superior derecha).
   - Si es la primera vez: pulsa **Cargar descomprimida** y selecciona la carpeta de la extensión.
   - Si ya estaba instalada: localiza **AnimeAV1 JDownloader Renamer** y pulsa el icono de **Recargar** (flecha circular).
   - Comprueba que no aparezca ningún botón rojo de **Errores** en la tarjeta de la extensión.

3. **Recarga la pestaña de AnimeAV1**
   - Ve a la pestaña del episodio en AnimeAV1.
   - Haz una recarga forzada pulsando **`Ctrl + F5`**.

---

## Uso y verificación

1. **Comprobar los botones `📥 JD`**
   - Pulsa el botón de **Descargar** del episodio para abrir el modal.
   - Verifica que junto a los enlaces de hosters soportados (`mega.nz`, `1fichier.com`, `mp4upload.com`, `transfer.it`) aparece el botón azul **`📥 JD`**.
   - Verifica que al pasar el ratón o abrir el enlace el parámetro `jd_name` contiene el nombre del anime y el número de episodio.

2. **Comprobar la barra de navegación y reapertura automática**
   - En la parte superior del modal debería aparecer la barra con **`< Anterior`**, el título del episodio y **`Siguiente >`**.
   - Pulsa **`Siguiente >`** (o **`< Anterior`**) una sola vez y espera 1–2 segundos sin tocar nada.
   - El navegador cambiará al episodio correspondiente y la extensión pulsará automáticamente el botón `button[aria-label="Descargar"]` para reabrir el modal de descargas con los botones `📥 JD` listos.

---

## Solución de problemas rápida

- **No aparecen los cambios tras editar `content.js`**: asegúrate de guardar el archivo, pulsar **Recargar** en `chrome://extensions` y hacer `Ctrl + F5` en la pestaña.
- **No se reabre el modal al cambiar de episodio**:
  - La extensión guarda una marca temporal en `sessionStorage` (`jd_reopen_download_modal`) con respaldo en `window.name` (`JD_AUTO:`) durante 15 segundos.
  - Si el botón que abre el modal cambiara de atributo en la web, abre DevTools (`F12`), inspecciona el botón de descarga y verifica que sigue teniendo `aria-label="Descargar"`.
- **Errores en consola (`ERR_PROXY_CONNECTION_FAILED`, `500`, `hydration_mismatch`)**: pertenecen a la red, proxy/AdGuard o a la propia web (Svelte) y no son errores de sintaxis de la extensión.