# Especificación: Tablero Kanban

## Objetivo

Implementar un tablero Kanban estático, responsive y usable para gestionar tareas en tres estados. Debe funcionar al abrir `index.html` directamente en un navegador moderno y poder publicarse en GitHub Pages desde la raíz del repositorio, sin proceso de build.

Esta especificación define el resultado deseado. Se permite reemplazar la interfaz y el modelo actuales cuando sea necesario para cumplirla, pero se deben reutilizar los archivos existentes y conservar las funciones que aquí se requieren.

## Alcance

Incluye tarjetas iniciales de ejemplo, creación y borrado de tareas, filtros de prioridad, drag & drop, persistencia local, diseño adaptable y pruebas E2E. No incluye cuentas de usuario, sincronización entre dispositivos, backend, edición de tarjetas, fechas límite, búsqueda ni colaboración en tiempo real.

## Stack y restricciones

- HTML semántico, CSS vanilla y JavaScript moderno sin frameworks.
- Sin React, Vue, Tailwind, Bootstrap, jQuery, CDN ni dependencias de producción.
- Sin bundler ni paso de compilación. El tablero debe seguir funcionando con doble clic en `index.html` y en GitHub Pages.
- Se permite `@playwright/test` como dependencia de desarrollo para pruebas E2E. Node.js/npm solo se requieren para ejecutar las pruebas.
- No uses `innerHTML` para insertar contenido derivado de tareas. Construye elementos DOM y asigna texto con `textContent`.
- No uses `document.write()`, `var` ni logs de depuración.

## Archivos de entrega

Trabaja en los archivos existentes en la raíz:

- `index.html`: estructura semántica y punto de entrada del tablero.
- `styles.css`: tema, componentes, estados visuales y responsive.
- `app.js`: datos, renderizado, interacciones y persistencia.
- `README.md`: uso, características, pruebas y despliegue.

Añade solo los archivos de tooling necesarios para pruebas:

- `package.json` y `package-lock.json`: scripts y dependencias de desarrollo.
- `playwright.config.js`: configuración de Playwright y servidor local de pruebas.
- `tests/kanban.spec.js`: pruebas E2E.
- `tests/serve.js`: servidor estático local para las pruebas, usando módulos integrados de Node.js y sirviendo únicamente la raíz del proyecto.

No crees una carpeta de aplicación `kanban/` ni renombres `app.js` a `script.js`. No añadas archivos fuera de los anteriores sin una necesidad técnica justificada.

## Requisitos funcionales

### Columnas y tareas

El tablero presenta exactamente tres columnas, en este orden: **To Do**, **In Progress** y **Done**. Cada columna muestra su nombre, un contador y sus tarjetas. Si no tiene tarjetas, muestra un estado vacío legible.

Cada tarea contiene:

- Identificador único y estable.
- Título obligatorio, recortado de espacios y limitado a 100 caracteres.
- Descripción opcional, limitada a 500 caracteres.
- Prioridad: `alta`, `media` o `baja`.
- Estado: `todo`, `in-progress` o `done`.

La tarjeta muestra título, descripción cuando exista, badge de prioridad y un botón accesible para borrarla. El valor interno del estado puede usar los identificadores indicados; la interfaz muestra los nombres de columna anteriores. Los valores del usuario se insertan como texto, nunca como HTML.

Al iniciar por primera vez, carga al menos estas seis tareas de ejemplo, dos por columna. Si hay un estado válido guardado, este reemplaza los ejemplos y no se duplican. Los datos iniciales deben tener identificadores fijos y las tareas creadas deben recibir identificadores únicos; no uses únicamente `Date.now()` como ID.

| Título | Descripción | Prioridad | Estado |
|---|---|---|---|
| Diseñar wireframes | Crear los mockups de las pantallas principales | alta | To Do |
| Configurar GitHub Pages | Preparar la publicación estática del proyecto | media | To Do |
| Revisar pull requests | Revisar y aprobar los PRs pendientes del equipo | alta | In Progress |
| Escribir pruebas E2E | Cubrir los flujos principales del tablero | baja | In Progress |
| Actualizar README | Documentar el uso y las pruebas del proyecto | baja | Done |
| Definir paleta de colores | Seleccionar los colores del sistema visual | media | Done |

### Filtros

Coloca una barra de filtros antes del tablero con cuatro botones: **Todas**, **Alta**, **Media** y **Baja**. **Todas** está seleccionado inicialmente. Un filtro muestra las tareas de esa prioridad en todas las columnas; no cambia ni elimina los datos subyacentes.

El botón seleccionado debe exponerse con `aria-pressed`. Cada contador muestra el número de tarjetas visibles según el filtro activo. Al cambiar de filtro, crear, borrar o mover una tarjeta, se actualizan las tarjetas visibles y los contadores. El estado vacío debe seguir siendo comprensible cuando un filtro no coincida con ninguna tarjeta.

### Crear una tarea

Un botón **+ Nueva tarjeta** abre un diálogo modal con:

- Título: texto obligatorio, máximo 100 caracteres.
- Descripción: texto opcional, máximo 500 caracteres.
- Prioridad: opciones Alta, Media y Baja; valor inicial Media.
- Columna: opciones To Do, In Progress y Done; valor inicial To Do.
- Acciones Guardar y Cancelar.

Al guardar, recorta el título y rechaza valores vacíos o solo con espacios. La validación se presenta junto al campo y no crea una tarjeta inválida. Una creación correcta añade la tarjeta a la columna elegida, guarda los cambios, actualiza contadores respetando el filtro activo, cierra el diálogo y devuelve el foco al botón que lo abrió.

Cancelar, Escape y clic en el fondo exterior cierran el diálogo sin crear una tarjeta. Un clic dentro del formulario no debe cerrarlo. Al abrirlo, el foco pasa al título; al cerrarlo, el foco vuelve al control que lo abrió.

### Borrar una tarea

Cada tarjeta tiene un botón de borrar con nombre accesible que identifica la tarea. Al confirmar la acción directamente mediante el botón, la tarjeta desaparece, el cambio se persiste y se actualizan los contadores y estados vacíos. No hace falta un diálogo de confirmación.

### Drag & drop

Implementa el movimiento con la API nativa de arrastre del navegador. Las tarjetas pueden moverse entre cualquiera de las tres columnas. Al soltar una tarjeta, su estado se actualiza, se persiste y los contadores se recalculan. El filtro activo se conserva; si la prioridad de la tarjeta no coincide, deja de mostrarse en su nueva columna sin perderse.

La columna de destino presenta un estado visual perceptible durante el arrastre. Al entrar una tarjeta a Done desde otro estado, aplica una animación breve. Mover una tarjeta dentro de Done no debe volver a disparar la animación. La animación debe respetar `prefers-reduced-motion`.

### Persistencia y recuperación

Guarda el estado completo de las tareas en `localStorage` después de crear, borrar o mover una tarea. Al recargar, restaura las tareas y sus estados. Define una clave estable y un formato versionado para los datos guardados. Un estado válido con una lista vacía también es válido: si el usuario borró todas las tareas, no vuelvas a insertar las tareas de ejemplo.

Al leer datos guardados, valida que el formato sea correcto y que cada tarea tenga ID único, título válido, descripción de tipo texto, prioridad permitida y estado permitido. Si el JSON está corrupto o el esquema no es compatible, la aplicación no debe fallar ni mostrar datos parcialmente inválidos: descarta el estado inválido y carga las tareas de ejemplo. Si el navegador bloquea `localStorage`, el tablero debe seguir funcionando durante la sesión sin persistencia y sin errores no controlados.

## Requisitos visuales y responsive

Usa un tema oscuro inspirado en GitHub y define en `:root` custom properties para todos los colores, radios, sombras y espaciado reutilizable. Incluye colores claramente distinguibles para las tres prioridades y asegúrate de que texto, badges, foco y controles tengan contraste legible.

En escritorio, el tablero presenta las tres columnas en una cuadrícula de igual ancho. En viewports estrechos, las columnas se apilan en una sola columna, sin desbordamiento horizontal de la página. Los títulos, descripciones, botones y badges deben ajustarse sin solaparse ni cambiar inesperadamente el tamaño de las tarjetas.

Define estados visibles para hover, foco por teclado, arrastre, destino de drop y filtro activo. La animación de entrada a Done y cualquier transición no esencial se reducen o desactivan bajo `prefers-reduced-motion: reduce`.

## Accesibilidad

- Usa landmarks semánticos (`header`, `main`, `section`) y encabezados en orden lógico.
- Cada columna tiene un encabezado asociado y cada botón tiene texto visible o un nombre accesible.
- El diálogo tiene nombre accesible, campos con etiquetas y errores asociados a sus campos.
- Los filtros exponen el estado seleccionado; los contadores y mensajes de estado pueden anunciar cambios relevantes mediante una región `aria-live` sin interrumpir cada pulsación.
- Todos los controles son operables con teclado y muestran un indicador de foco visible.
- No comuniques prioridad, estado de arrastre o filtro únicamente mediante color.

## Pruebas automatizadas

Usa `@playwright/test` en desarrollo y Chromium para probar el producto en navegador. Configura Playwright para iniciar el servidor local de `tests/serve.js` y cerrar el proceso al terminar. El servidor solo debe enlazarse a localhost y servir archivos desde la raíz del proyecto. Ejecuta las pruebas responsive al menos a 1280 × 800 px y 390 × 844 px.

Añade los scripts npm `test` para ejecutar `playwright test` y `test:ui` solo si resulta útil para desarrollo. Documenta estos pasos en el README:

```bash
npm ci
npx playwright install chromium
npm test
```

Las pruebas deben limpiar `localStorage` antes de cada caso, salvo en la prueba de persistencia. Cubre como mínimo:

| Caso | Resultado esperado |
|---|---|
| Primera carga sin datos guardados | Se muestran las seis tareas de ejemplo y los contadores coinciden con las tarjetas. |
| Filtros de prioridad | Cada filtro muestra solo su prioridad, actualiza `aria-pressed` y calcula contadores visibles correctos; Todas restaura la vista completa. |
| Crear tarea válida | Se crea en la columna y prioridad seleccionadas, se muestra la descripción y el modal se cierra. |
| Título vacío o con espacios | No se crea la tarea y se anuncia un error asociado al campo. |
| Cerrar modal | Cancelar, Escape y clic exterior no crean una tarea; un clic dentro no cierra el modal. |
| Drag & drop | La tarea pasa a la columna destino, persiste el nuevo estado y ambos contadores se actualizan. |
| Entrada a Done | La tarea llega a Done y se activa su animación cuando el movimiento reducido no está habilitado. |
| Borrar tarea | La tarjeta se elimina, el contador cambia y el estado vacío aparece cuando corresponde. |
| Persistencia | Crear, mover o borrar y recargar conserva el estado esperado. |
| Datos almacenados inválidos | JSON corrupto o esquema no válido recupera las tareas de ejemplo sin error no controlado. |
| Viewport móvil | Las tres columnas son utilizables, los controles no se solapan y la página no presenta desbordamiento horizontal. |

Usa selectores accesibles (roles, nombres y etiquetas) siempre que sea posible. No hagas depender las pruebas de pausas arbitrarias ni de detalles decorativos exactos. La verificación de diseño en móvil debe comprobar el comportamiento y la ausencia de solapamiento/desbordamiento, no una captura pixel-perfect.

## README

Actualiza `README.md` para describir el tablero, las funciones implementadas, el stack de producción, cómo abrir `index.html`, cómo instalar y ejecutar las pruebas E2E, y cómo publicar la raíz en GitHub Pages. No afirmes que el sitio ya está desplegado ni incluyas una URL o badge ficticio. Indica que GitHub Pages debe configurarse para servir desde la rama/carpeta elegida en el repositorio.

## Criterios de aceptación

- [ ] `index.html` abre directamente en un navegador moderno y funciona sin build ni dependencias de producción.
- [ ] Se muestran tres columnas en el orden especificado y seis tareas iniciales cuando no hay datos válidos guardados.
- [ ] Crear, filtrar, arrastrar, borrar y recargar produce los resultados descritos en esta especificación.
- [ ] Los contadores siempre reflejan las tareas visibles y los estados vacíos son correctos.
- [ ] Modal, campos, filtros y acciones son accesibles por teclado y tienen nombres/etiquetas accesibles.
- [ ] El layout funciona en escritorio y móvil sin solapamiento ni overflow horizontal de página.
- [ ] La animación de Done solo se dispara al entrar en esa columna y respeta movimiento reducido.
- [ ] Los datos inválidos de `localStorage` y su indisponibilidad no bloquean el uso del tablero.
- [ ] `npm ci`, `npx playwright install chromium` y `npm test` funcionan desde la raíz; toda la suite E2E pasa.
- [ ] README describe comandos reales y no contiene enlaces de despliegue inventados.

## Fuera de alcance

No añadir backend, autenticación, sincronización en la nube, edición de tarjetas, frameworks, dependencias de producción ni pasos de build. No reestructurar la aplicación dentro de una carpeta nueva.
