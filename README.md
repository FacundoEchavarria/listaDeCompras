# Mi Compra

Lista de compras personal, agrupada por categorías. Se pueden agregar, editar y eliminar productos, asignar cantidades y marcar lo comprado.

Al finalizar una compra, la app conserva una copia en el historial. Al tocar **Volver a usar la lista**, desmarca todos los productos de la lista activa y conserva sus nombres, categorías y cantidades.

## Probar en la computadora

Desde la raíz del proyecto, ejecutá:

```sh
python3 -m http.server 8000 --directory dist
```

Abrí [http://localhost:8000](http://localhost:8000). Los archivos de la aplicación están en `dist/` y no requieren instalación de dependencias ni compilación.

## Usar en el celular

Serví la carpeta `dist/` por HTTPS. Una vez que abras la app, podés instalarla desde Chrome en Android o usar **Compartir → Agregar a inicio** en Safari en iPhone. La descarga inicial requiere conexión. La lista y el historial se guardan en el navegador de ese dispositivo. Si se borran los datos del sitio o se usa otra dirección, la lista guardada no aparecerá. Los cambios realizados en dispositivos distintos quedan en sus respectivos navegadores.

Cuando se cambie alguno de los archivos de la app, actualizá la versión de caché en `dist/sw.js` para distribuir la actualización a quienes la usen sin conexión.
