# Tablero Kanban

Tablero Kanban estático, adaptable y accesible para organizar tareas en **To Do**, **In Progress** y **Done**.

## Funciones

- Seis tarjetas iniciales de ejemplo, con título, descripción y prioridad.
- Crear tarjetas desde un diálogo accesible y borrarlas directamente desde el tablero.
- Filtrar todas las columnas por prioridad.
- Mover tarjetas entre columnas mediante arrastrar y soltar.
- Guardar y restaurar el tablero en el almacenamiento local del navegador.
- Avisar cuando los cambios no se pueden guardar.
- Diseño oscuro responsive y compatible con movimiento reducido.

La aplicación de producción usa HTML semántico, CSS vanilla y JavaScript moderno. No requiere frameworks, dependencias de producción ni un proceso de compilación.

## Uso local

Abre `index.html` directamente en un navegador moderno. El navegador puede restringir el almacenamiento local al abrir archivos; en ese caso, el tablero seguirá funcionando durante la sesión, pero no persistirá los cambios. También puedes servir la raíz del proyecto con cualquier servidor estático local.

## Pruebas E2E

Node.js y npm solo se requieren para ejecutar las pruebas automatizadas. Desde la raíz del proyecto:

```bash
npm ci
npx playwright install chromium
npm test
```

Playwright inicia para las pruebas un servidor local que solo sirve los archivos estáticos de la raíz del proyecto y se enlaza a `localhost`.

## Publicar con GitHub Pages

Configura GitHub Pages en los ajustes del repositorio para servir desde la rama y carpeta elegidas. Para publicar la aplicación desde la raíz, selecciona la rama correspondiente y la carpeta raíz (`/`). No hace falta compilar ni generar archivos adicionales.
