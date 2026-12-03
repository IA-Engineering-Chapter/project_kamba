# Reglas de revisión

Proyecto: tablero Kanban estático (HTML/CSS/JS vanilla), publicado en GitHub Pages.

Marca como problema:
- Dependencias o runtime de producción, o un paso de build. Solo se admite `@playwright/test` como devDependency.
- Archivos fuera de la estructura: debe haber `index.html`, `styles.css` y `app.js` en la raíz. Sin `kanban/` ni `script.js`.
- Falta de validación de título, o errores sin asociar al campo.
- Persistencia en localStorage sin manejar JSON corrupto, esquema inválido ni localStorage bloqueado.
- Accesibilidad: controles sin etiqueta, modal que no se cierra con Escape o clic exterior, filtros sin `aria-pressed`.
- No respetar `prefers-reduced-motion`; vista móvil con desbordamiento horizontal.
- Pruebas E2E que no cubran: carga inicial, creación y validación, filtros y contadores, drag & drop, borrado y persistencia tras recarga.
- Secretos, `node_modules` o informes de Playwright subidos al repo.

Cualquier incumplimiento debe indicarse como bloqueante.
