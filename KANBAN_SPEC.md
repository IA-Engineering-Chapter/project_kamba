# Tablero Kanban — Especificación

Describe el comportamiento vigente del producto. Todo cambio funcional actualiza este documento, las pruebas y el README en el mismo PR.

## 1. Objetivo y stack

Tablero Kanban estático, adaptable y accesible, publicable en GitHub Pages.

- HTML5 semántico, CSS vanilla y JavaScript moderno.
- Sin frameworks, librerías externas (tampoco por CDN), dependencias de producción ni paso de build.
- La única dependencia de desarrollo permitida es `@playwright/test`. Node.js y npm solo se usan para las pruebas.
- Debe abrirse con doble clic en `index.html` y funcionar servido desde la raíz.

## 2. Estructura

```
index.html                       # Estructura del tablero y del diálogo
styles.css                       # Estilos, tokens, responsive y animación
app.js                           # Estado, render, filtros, drag & drop y persistencia
tests/kanban.spec.js             # Pruebas E2E
tests/serve.js                   # Servidor estático para las pruebas
playwright.config.js
package.json
package-lock.json
README.md
KANBAN_SPEC.md
.gitignore
.github/copilot-instructions.md  # Reglas de revisión
.github/prompts/                 # Prompts de planificación
.github/skills/                  # Agent Skills del repositorio
docs/                            # Propuestas y documentación de apoyo
```

La aplicación vive en la raíz: no crear `kanban/` ni `script.js`. No subir secretos, `node_modules/`, `test-results/` ni `playwright-report/`.

`tests/serve.js` solo sirve `index.html`, `styles.css` y `app.js`. Si se agrega otro archivo de producción, hay que registrarlo allí.

## 3. Modelo de datos

| Campo | Regla |
|---|---|
| `id` | Texto no vacío, único y estable |
| `title` | Obligatorio, sin espacios al inicio ni al final, máximo 100 caracteres |
| `description` | Texto opcional (puede ser vacío), máximo 500 caracteres |
| `priority` | `alta`, `media` o `baja` |
| `status` | `todo`, `in-progress` o `done` |

### Tarjetas iniciales

| Título | Descripción | Prioridad | Columna |
|---|---|---|---|
| Diseñar wireframes | Crear los mockups de las pantallas principales | alta | To Do |
| Configurar GitHub Pages | Preparar la publicación estática del proyecto | media | To Do |
| Revisar pull requests | Revisar y aprobar los PRs pendientes del equipo | alta | In Progress |
| Escribir pruebas E2E | Cubrir los flujos principales del tablero | baja | In Progress |
| Actualizar README | Documentar el uso y las pruebas del proyecto | baja | Done |
| Definir paleta de colores | Seleccionar los colores del sistema visual | media | Done |

## 4. Requisitos funcionales

### 4.1 Tablero y tarjetas

- Tres columnas fijas, en orden: **To Do**, **In Progress**, **Done**.
- Cada tarjeta muestra título, descripción (si existe), distintivo de prioridad ("Alta prioridad", etc.) y botón de borrado.
- El texto del usuario se inserta con `textContent`; nunca con `innerHTML`.
- Cada columna muestra el número de tarjetas visibles.
- Columna sin tarjetas visibles: "No hay tarjetas en esta columna." Con filtro activo: "No hay tarjetas con prioridad {alta|media|baja} en esta columna."
- El pie muestra el total de tareas del tablero, sin importar el filtro.

### 4.2 Filtros

- Botones **Todas** (activo al cargar), **Alta**, **Media** y **Baja**.
- Solo uno activo, indicado con `aria-pressed="true"`.
- El filtro afecta a las tres columnas y sus contadores. No se persiste.

### 4.3 Crear tarjeta

- El botón **+ Nueva tarjeta** abre un `<dialog>` modal con el formulario limpio y el foco en Título.
- Campos: Título (obligatorio), Descripción (opcional), Prioridad (por defecto `media`) y Columna (por defecto To Do).
- Título y descripción se recortan antes de guardar.
- Título vacío o solo con espacios: no se crea la tarjeta, se muestra "Escribe un título para la tarea.", el campo queda con `aria-invalid="true"`, asociado al error mediante `aria-describedby`, y recibe el foco. El error se limpia al escribir.
- **Cancelar**, **×**, Escape y clic fuera cierran sin guardar. Un clic dentro no cierra.
- Al cerrar, el foco vuelve al elemento que abrió el diálogo.

### 4.4 Borrar tarjeta

- El botón **×** (`aria-label="Borrar tarea: {título}"`) borra de inmediato, sin confirmación.

### 4.5 Mover tarjetas

- Arrastrar y soltar con la API nativa del navegador.
- La columna destino se resalta mientras se arrastra encima.
- Soltar en la misma columna no produce cambios.
- Una tarjeta que entra en Done al soltarla se anima una vez (`complete-entry`). No se anima al cargar, filtrar ni crearla directamente en Done.

### 4.6 Persistencia

- Clave de `localStorage`: `project-kamba-kanban`. Formato: `{ "version": 1, "tasks": [...] }`.
- Se guarda al crear, mover o borrar.
- Sin datos guardados se cargan las tarjetas iniciales. Una lista vacía válida se respeta.
- Con JSON corrupto, versión desconocida o alguna tarea inválida, se descarta lo guardado y se cargan las tarjetas iniciales.
- Si el almacenamiento está bloqueado o falla, el tablero sigue funcionando en memoria sin errores no controlados. Si falla al guardar al crear, mover o borrar, se muestra un aviso visible y un único anuncio `aria-live` con el error y la acción realizada. El aviso se oculta cuando un guardado posterior funciona.

## 5. Interfaz y accesibilidad

- Interfaz en español; los nombres de las columnas se mantienen en inglés.
- Tema oscuro. Colores base, de acento y de prioridad definidos como custom properties en `:root`.
- Todos los controles tienen nombre accesible y foco visible.
- Creación, borrado, movimiento y cambio de filtro se anuncian en una región `aria-live`.
- Tres columnas en escritorio; apiladas a 760 px o menos. Sin desbordamiento horizontal a 390 px.
- Con `prefers-reduced-motion: reduce`, animaciones y transiciones quedan prácticamente anuladas.

## 6. Pruebas

```bash
npm ci
npx playwright install chromium
npm test
```

Playwright levanta `tests/serve.js` en `http://127.0.0.1:4173`. Las pruebas E2E deben cubrir:

- Carga inicial y contadores.
- Creación y validación.
- Cierre del diálogo (Cancelar, Escape, clic exterior).
- Filtros, `aria-pressed` y contadores.
- Drag & drop y animación de Done.
- Borrado y estado vacío.
- Persistencia tras recarga, datos inválidos, almacenamiento bloqueado, fallo al guardar y lista vacía.
- Vista móvil.

## 7. Criterios de terminado

- [ ] `npm test` pasa.
- [ ] Sin errores en consola, `var`, `console.log` de depuración ni código comentado.
- [ ] Se cumplen las reglas de `.github/copilot-instructions.md`.
- [ ] Spec, README y pruebas reflejan el cambio.
- [ ] El merge lo realiza una persona.

## 8. Fuera del alcance actual

No implementar salvo que se pida: edición de tarjetas, reordenamiento dentro de una columna, mover tarjetas con teclado o controles alternativos al arrastre, columnas configurables, backend, cuentas de usuario y sincronización.

**Limitación conocida:** mover tarjetas depende de arrastrar y soltar, sin alternativa por teclado.

## 9. Publicación

GitHub Pages, sirviendo la rama elegida desde la carpeta raíz (`/`), sin compilación.
