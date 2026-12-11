# Cambios y mejoras sugeridas

Propuestas sobre el commit `c4ceb1b`. Solo la 1 está implementada.

## Problemas reproducidos en Chromium

| # | Prioridad | Problema | Propuesta |
|---|---|---|---|
| 1 | Corregido | Si falla el guardado, el aviso se sobrescribe de inmediato con "Tarea creada". Incumple la intención de la spec 4.6. El mismo patrón existe al borrar y mover. | Que `saveTasks()` devuelva éxito o fallo y se anuncie un solo mensaje; mostrarlo también en pantalla (la región es solo para lectores). Añadir prueba E2E. |
| 2 | Alta | Con dos pestañas abiertas, la última que guarda borra los cambios de la otra. | Escuchar el evento `storage`, recargar el estado y volver a renderizar. |
| 3 | Media | Datos con versión desconocida se eliminan. Cumple la spec 4.6, pero se pierde información. | Respaldar en otra clave antes de descartar y definir migraciones por versión. |
| 4 | Media | Tras borrar con teclado, el foco cae en `body`. | Mover el foco a la tarjeta siguiente o al botón de nueva tarjeta. |

## Mejoras de producto y proceso

| # | Prioridad | Mejora |
|---|---|---|
| 5 | Alta | Mover tarjetas sin arrastrar (selector de columna o botones), la limitación conocida de la spec 8. Verificar además el comportamiento táctil en dispositivos reales. |
| 6 | Media | Opción de deshacer al borrar. |
| 7 | Media | GitHub Actions que ejecute `npm test` y `check.mjs` en cada PR. |
| 8 | Baja | Edición de tarjetas. Requiere sacarla de "fuera del alcance". |

## Orden sugerido
2, 5 y 7; después el resto. Un PR por mejora, con spec y pruebas actualizadas.

## Para publicar el skill como 1.0.0
- Usarlo en al menos dos PR reales y ajustar falsos positivos.
- Agregar pruebas del script con casos que deban fallar.
- Etiquetar la versión y no modificarla después.
