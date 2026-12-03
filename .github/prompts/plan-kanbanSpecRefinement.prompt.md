## Plan: Refinar especificación Kanban

Actualizar `KANBAN_SPEC.md` para que un agente cloud pueda implementar el rediseño sin contradicciones ni decisiones implícitas. La aplicación seguirá siendo estática, vanilla y desplegable en GitHub Pages; Playwright se permitirá solo como tooling de desarrollo para validar flujos reales del navegador.

**Steps**
1. Reorganizar la especificación como requisitos de producto y criterios de aceptación, conservando el flujo elegido: tres estados To Do / In Progress / Done, tareas con título, descripción y prioridad, tarjetas de ejemplo, filtros, creación mediante modal, drag & drop y animación de finalización.
2. Corregir rutas/estructura para trabajar sobre los archivos existentes en raíz (`index.html`, `styles.css`, `app.js`, `README.md`), sin crear `kanban/` ni renombrar `app.js` a `script.js`.
3. Cerrar requisitos que hoy son ambiguos: validación y límites de campos; comportamiento de cancelar, Escape y clic exterior del modal; contadores visibles con filtros; estados vacíos; persistencia y recuperación ante datos inválidos; identificadores estables; borrado de tarjetas (capacidad ya presente); accesibilidad de controles; responsive y respeto a `prefers-reduced-motion`.
4. Reemplazar la lista de archivos cerrada y la prohibición absoluta de npm por una excepción acotada: ninguna dependencia/runtime de producción ni build; `@playwright/test` como dependencia de desarrollo. Especificar configuración, comandos y ubicación de pruebas para instalación limpia.
5. Añadir matriz de pruebas E2E para carga inicial, creación y validación, filtros/contadores, drag & drop entre columnas, entrada en Done, borrado y persistencia tras recarga; incluir viewport de escritorio y móvil. Actualizar los criterios de terminado y el README esperado para reflejar el proyecto real.

**Relevant files**
- `/home/femero1978/projects/IA-Engineering-Chapter/project_kamba/KANBAN_SPEC.md` — documento a refinar; requisitos actuales incluyen el producto objetivo pero tienen rutas incompatibles, persistencia opcional y criterios de prueba incompletos.
- `/home/femero1978/projects/IA-Engineering-Chapter/project_kamba/index.html` — estructura actual en raíz y controles/columnas que el documento debe sustituir o adaptar.
- `/home/femero1978/projects/IA-Engineering-Chapter/project_kamba/app.js` — implementación actual y referencia para persistencia, renderizado, drag & drop y borrado.
- `/home/femero1978/projects/IA-Engineering-Chapter/project_kamba/styles.css` — punto de partida visual y responsive existente; el rediseño define su propio estilo según la spec.
- `/home/femero1978/projects/IA-Engineering-Chapter/project_kamba/README.md` — debe quedar documentado como parte del resultado del agente.

**Verification**
1. Revisar la especificación final para que cada requisito tenga resultado observable y no haya contradicciones entre stack, rutas, dependencias, entrega y despliegue.
2. Verificar que la matriz de Playwright cubra cada criterio crítico y que el documento identifique comandos reproducibles (`npm ci`, instalación de Chromium y ejecución de tests).
3. Confirmar que no se exijan pruebas de unidad aparte de las E2E ni dependencias de ejecución para el tablero estático.

**Decisions**
- El documento describe el rediseño indicado en la spec, no la UI actual.
- Se trabaja en archivos existentes de la raíz, no en una carpeta `kanban/` nueva.
- Playwright E2E queda autorizado como dependencia de desarrollo; producción continúa sin framework, dependencias ni bundler.
- Se conservará como requisito el borrado ya ofrecido por la app actual; edición de tareas no se agregará al alcance salvo que el usuario la pida.
- Persistencia dejará de ser opcional y tendrá criterios de recuperación definidos, ya que el tablero actual guarda datos en `localStorage`.
