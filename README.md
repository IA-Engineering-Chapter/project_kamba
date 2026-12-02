# Kamba Kanban

Tablero Kanban estático para organizar tareas en **To Do**, **In Progress** y **Done**. Incluye seis tarjetas de ejemplo, filtros por prioridad, creación y borrado de tarjetas, arrastre entre columnas y guardado local versionado.

## Uso

La aplicación de producción usa HTML semántico, CSS vanilla y JavaScript moderno, sin frameworks ni dependencias de producción. Abre `index.html` directamente en un navegador moderno; no hace falta compilar ni instalar paquetes para usar el tablero. Los datos se guardan en `localStorage` del navegador actual.

## Pruebas E2E

Las pruebas usan `@playwright/test` con Chromium. Desde la raíz del proyecto:

```bash
npm ci
npx playwright install chromium
npm test
```

## GitHub Pages

Publica la raíz del repositorio con GitHub Pages. En la configuración de Pages, selecciona la rama y la carpeta que contienen `index.html` (por ejemplo, la raíz de la rama elegida). No se requiere un paso de build.
