# Mi Compra

Lista de compras personal con un catálogo de productos guardados por categoría. En **Productos**, usá **Nuevo producto** para guardar algo con su categoría y, si querés, una cantidad habitual. En **Mi lista**, tocá **Agregar producto**, elegí lo que necesitás y confirmá con **Agregar a la lista**. Podés cambiar la cantidad de esta compra o quitar un producto de la lista. El producto guardado queda disponible para elegirlo otra vez.

En **Categorías**, tocá **Nueva categoría** para crear una o usá el lápiz para cambiar su nombre y color. Los productos siguen asignados al editar la categoría.

Usá **Ordenar categorías** para ajustar el recorrido. El selector **Orden** cambia cómo se muestran los productos dentro de cada categoría. **Exportar** guarda un CSV del catálogo o de la lista actual, siguiendo el orden elegido.

En **Mi lista → Listas habituales**, creá una lista desde el catálogo o copiá los productos de la lista actual. Podés cambiar las cantidades en cada lista habitual, exportarla o cargarla para empezar otra compra.

Al finalizar una compra, la app conserva una copia en el historial. Al tocar **Volver a usar la lista**, desmarca todos los productos de la lista activa y conserva sus nombres, categorías y cantidades.

## Android

Descargá [Mi Compra en formato APK](distribucion/MiCompra.apk?raw=true) y abrí el archivo en un celular con Android 8.0 o posterior. Si Android te pide habilitar la instalación para la app con la que abriste el archivo, podés habilitarla para completar la instalación.

La app funciona sin conexión desde el primer inicio. La lista y el historial quedan guardados en la app, en ese dispositivo. La versión web y la versión de Android usan almacenamientos independientes.

### Compilar

Con JDK 17 o posterior y Android SDK Platform 35 instalados, ejecutá estos comandos desde la raíz del repositorio.

```sh
cd android
./gradlew :app:assembleDebug
```

El APK de desarrollo queda en `android/app/build/outputs/apk/debug/app-debug.apk`, relativo a la raíz del repositorio. El código de Android incluye directamente los archivos de `dist/`.

Para compilar un APK de distribución, usá `./gradlew :app:assembleRelease`. Esto genera un APK sin firma en `app/build/outputs/apk/release/`. Alinealo con `zipalign` y firmalo con `apksigner` antes de distribuirlo. Para instalar una actualización sobre una versión existente, firmá con la misma clave y aumentá `versionCode` en `android/app/build.gradle`.

## Versión web

Para probarla en la computadora, ejecutá este comando desde la raíz del repositorio.

```sh
python3 -m http.server 8000 --directory dist
```

Abrí [http://localhost:8000](http://localhost:8000). Los archivos de `dist/` funcionan sin compilación.

Para instalar la versión web desde Chrome en Android o Safari en iPhone, serví `dist/` por HTTPS. La primera carga requiere conexión. La lista y el historial se guardan en el navegador y se asocian a la dirección desde la que se abrió la app. Cuando cambies los archivos web, actualizá la versión de caché en `dist/sw.js` para distribuir la actualización.
