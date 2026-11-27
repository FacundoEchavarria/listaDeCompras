# Mi Compra

Lista de compras personal con un catálogo de productos guardados por categoría. En **Mi lista**, tocá **Agregar producto** y buscá por nombre para sumarlo con un toque. **Nuevo producto** te deja guardarlo en el catálogo y agregarlo a la compra. También podés usar **Ver catálogo por categorías** para elegir varios a la vez.

En el editor de cada producto de la lista podés anotar la cantidad, una indicación para esa compra y el estado. **Modo súper** muestra primero los pendientes con controles más grandes. Usá **Ver todos** para revisar los productos comprados o marcados como **No había**.

En **Categorías**, tocá **Nueva categoría** para crear una o usá el lápiz para cambiar su nombre y color. Los productos siguen asignados al editar la categoría.

Usá **Ordenar categorías** para ajustar el recorrido. El selector **Orden** cambia cómo se muestran los productos dentro de cada categoría. **Exportar** guarda un CSV del catálogo o de la lista actual, siguiendo el orden elegido.

En **Mi lista → Listas habituales**, creá una lista desde el catálogo o copiá los productos de la lista actual. Podés cambiar las cantidades en cada lista habitual, exportarla o cargarla para empezar otra compra.

Al finalizar una compra, la app guarda en el historial los estados, cantidades y notas. **Volver a usar toda la lista** desmarca todos los productos y limpia las notas para la nueva compra. **Pasar solo los agotados** copia esos productos como pendientes y conserva sus cantidades y notas.

## Mi Compra Familiar

**Personal** conserva las compras de este dispositivo. **Familia** comparte catálogo, categorías, lista actual, habituales e historial nuevo con las cuentas de Google autorizadas. La cuenta administradora puede copiar los datos de un solo celular y autorizar o revocar familiares desde **Grupo familiar**.

Después de entrar una vez con conexión, la app muestra la última lista disponible y sincroniza las ediciones cuando vuelve internet. Finalizar, reemplazar o reutilizar una compra familiar requiere conexión.

Para actualizar un grupo que ya usa Familia a la versión 1.5.1, esperá a que los cambios de todos los celulares se sincronicen. Publicá las reglas y la versión web juntas e instalá el APK actualizado en todos los Android. Esta versión cambia cómo se sincronizan los productos y las listas habituales.

### Activar en Firebase Spark

1. En tu proyecto Spark, habilitá Google en Firebase Authentication y creá la base de Firestore en modo nativo. Conservá el plan Spark.
2. Registrá la aplicación web y Android con el paquete `com.facundoechavarria.micompra`. Para Android, registrá las huellas SHA-1 y SHA-256 del certificado que firma el APK de distribución. Podés consultarlas con `apksigner verify --print-certs distribucion/MiCompra.apk`.
3. Copiá `firebase.local.example.json` como `firebase.local.json` y completá la configuración pública de ambas aplicaciones. El `android.webClientId` es el identificador OAuth de tipo web del mismo proyecto. El archivo local se ignora en Git. Conservá las credenciales administrativas y la clave de firma fuera del código y del APK.
4. En Firestore, creá `setup/family` con el campo `owner` igual al correo de Google del administrador en minúsculas. Creá también `families/home/members/<correo>` con un campo `email` del mismo valor. El administrador va a crear los datos del grupo al importar desde su celular.
5. Con la sesión de Firebase del propietario autorizada, ejecutá `npm ci` y `npx firebase deploy --project ID_DEL_PROYECTO --only firestore:rules,hosting`. Usá `https://ID_DEL_PROYECTO.firebaseapp.com` como enlace para iPhone. Abrilo en Safari y agregalo a la pantalla de inicio desde **Compartir**.
6. Compilá y firmá el APK con el mismo `firebase.local.json`. Probá el ingreso de dos familiares, el acceso denegado de una cuenta externa y una edición sin conexión antes de reemplazar el APK de distribución.

### Validar en desarrollo

`npm run test:local` prueba la lectura de datos locales y la conservación de las compras anteriores. `npm run test:family` prueba cómo se combinan los cambios. `npm run test:rules` arranca el emulador local de Firestore y prueba las reglas, la copia inicial y la sincronización entre dos cuentas de prueba. Requiere Java y puede descargar el emulador. `npm run build:web` prepara los archivos en `build/web`.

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
