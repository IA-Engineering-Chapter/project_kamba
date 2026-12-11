const { test, expect } = require("@playwright/test");

const storageKey = "project-kamba-kanban";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate((key) => localStorage.removeItem(key), storageKey);
  await page.reload();
});

function column(page, name) {
  return page.getByRole("region", { name, exact: true });
}

test("muestra las seis tareas de ejemplo y sus contadores", async ({ page }) => {
  await expect(page.locator(".task-card")).toHaveCount(6);
  await expect(column(page, "To Do").locator(".column-count")).toHaveText("2");
  await expect(column(page, "In Progress").locator(".column-count")).toHaveText("2");
  await expect(column(page, "Done").locator(".column-count")).toHaveText("2");
  await expect(page.getByText("Diseñar wireframes")).toBeVisible();
  await expect(page.getByText("Definir paleta de colores")).toBeVisible();
});

test("filtra por prioridad, actualiza aria-pressed y cuenta solo lo visible", async ({ page }) => {
  const expected = { Alta: ["1", "1", "0"], Media: ["1", "0", "1"], Baja: ["0", "1", "1"] };
  for (const [label, counts] of Object.entries(expected)) {
    const filter = page.getByRole("button", { name: label, exact: true });
    await filter.click();
    await expect(filter).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".filter-button[aria-pressed='true']")).toHaveCount(1);
    for (const [index, status] of ["To Do", "In Progress", "Done"].entries()) {
      await expect(column(page, status).locator(".column-count")).toHaveText(counts[index]);
    }
    await expect(page.locator(".task-card")).toHaveCount(counts.reduce((sum, count) => sum + Number(count), 0));
  }

  await page.getByRole("button", { name: "Todas", exact: true }).click();
  await expect(page.locator(".task-card")).toHaveCount(6);
});

test("crea una tarjeta con la prioridad, columna y descripción elegidas", async ({ page }) => {
  const opener = page.getByRole("button", { name: "+ Nueva tarjeta" });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Crear tarjeta" });
  await expect(page.getByLabel("Título")).toBeFocused();
  await page.getByLabel("Título").fill("  Preparar demo  ");
  await page.getByLabel("Descripción").fill("Demostración para el equipo");
  await page.getByLabel("Prioridad", { exact: true }).selectOption("alta");
  await page.getByLabel("Columna").selectOption("in-progress");
  await page.getByRole("button", { name: "Guardar" }).click();

  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
  const task = column(page, "In Progress").locator(".task-card").filter({ hasText: "Preparar demo" });
  await expect(task).toBeVisible();
  await expect(task).toContainText("Demostración para el equipo");
  await expect(task.locator(".priority-badge")).toHaveText("Alta prioridad");
  await expect(column(page, "In Progress").locator(".column-count")).toHaveText("3");
});

test("rechaza títulos vacíos o con espacios y asocia el error al campo", async ({ page }) => {
  await page.getByRole("button", { name: "+ Nueva tarjeta" }).click();
  const title = page.getByLabel("Título");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(title).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#title-error")).toHaveText("Escribe un título para la tarea.");
  await expect(title).toHaveAttribute("aria-describedby", "title-error");
  await expect(page.locator(".task-card")).toHaveCount(6);

  await title.fill("   ");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.locator(".task-card")).toHaveCount(6);
});

test("cerrar, Escape y clic exterior cancelan; clic dentro conserva el diálogo", async ({ page }) => {
  const opener = page.getByRole("button", { name: "+ Nueva tarjeta" });
  const dialog = page.getByRole("dialog", { name: "Crear tarjeta" });
  await opener.click();
  await page.getByLabel("Descripción").click();
  await expect(dialog).toBeVisible();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).not.toBeVisible();
  await opener.click();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await opener.click();
  await page.mouse.click(8, 8);
  await expect(dialog).not.toBeVisible();
  await expect(page.locator(".task-card")).toHaveCount(6);
});

test("arrastra tarjetas entre columnas y persiste el nuevo estado", async ({ page }) => {
  await page.getByRole("heading", { name: "Diseñar wireframes" }).dragTo(column(page, "Done"));
  await expect(column(page, "Done").getByText("Diseñar wireframes")).toBeVisible();
  await expect(column(page, "To Do").locator(".column-count")).toHaveText("1");
  await expect(column(page, "Done").locator(".column-count")).toHaveText("3");
  const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storageKey);
  expect(stored.version).toBe(1);
  expect(stored.tasks.find((task) => task.id === "sample-wireframes").status).toBe("done");
});

test("anima la entrada en Done, pero no al soltar dentro de la misma columna", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByText("Diseñar wireframes").dragTo(column(page, "Done"));
  const doneCard = column(page, "Done").locator(".task-card").filter({ hasText: "Diseñar wireframes" });
  await expect(doneCard).toHaveClass(/is-completing/);
  await expect(doneCard).toHaveCSS("animation-name", "complete-entry");
  await expect(doneCard).not.toHaveClass(/is-completing/);
  await doneCard.getByRole("heading", { name: "Diseñar wireframes" }).dragTo(column(page, "Done"));
  await expect(doneCard).not.toHaveClass(/is-completing/);
});

test("borrar actualiza el contador y muestra el estado vacío", async ({ page }) => {
  for (const title of ["Diseñar wireframes", "Configurar GitHub Pages"]) {
    await page.getByRole("button", { name: `Borrar tarea: ${title}` }).click();
  }
  await expect(column(page, "To Do").locator(".column-count")).toHaveText("0");
  await expect(column(page, "To Do").getByText("No hay tarjetas en esta columna.")).toBeVisible();
});

test("crear, mover, borrar y recargar conserva los cambios", async ({ page }) => {
  await page.getByRole("button", { name: "+ Nueva tarjeta" }).click();
  await page.getByLabel("Título").fill("Tarea persistente");
  await page.getByRole("button", { name: "Guardar" }).click();
  await page.getByRole("heading", { name: "Tarea persistente" }).dragTo(column(page, "Done"));
  await page.reload();
  const card = column(page, "Done").locator(".task-card").filter({ hasText: "Tarea persistente" });
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Borrar tarea: Tarea persistente" }).click();
  await page.reload();
  await expect(page.getByText("Tarea persistente")).toHaveCount(0);
});

test("recupera ejemplos con JSON corrupto o un esquema inválido", async ({ page }) => {
  const invalidStates = [
    "{not json",
    JSON.stringify({ version: 1, tasks: [{ id: "x", title: "", description: "", priority: "alta", status: "todo" }] }),
    JSON.stringify({ version: 99, tasks: [] })
  ];
  for (const invalidData of invalidStates) {
    await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: storageKey, value: invalidData });
    await page.reload();
    await expect(page.locator(".task-card")).toHaveCount(6);
    await expect(page.getByText("Diseñar wireframes")).toBeVisible();
  }
});

test("sigue funcionando cuando el navegador bloquea localStorage", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("Storage is unavailable", "SecurityError");
      }
    });
  });
  await page.reload();
  await expect(page.locator(".task-card")).toHaveCount(6);
  await page.getByRole("button", { name: "+ Nueva tarjeta" }).click();
  await page.getByLabel("Título").fill("Disponible en sesión");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Disponible en sesión", { exact: true })).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test("permite una lista vacía guardada sin recrear ejemplos", async ({ page }) => {
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ version: 1, tasks: [] })), storageKey);
  await page.reload();
  await expect(page.locator(".task-card")).toHaveCount(0);
  await expect(column(page, "To Do").getByText("No hay tarjetas en esta columna.")).toBeVisible();
});

test("la vista móvil apila columnas y evita desbordamiento horizontal", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("button", { name: "+ Nueva tarjeta" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Todas" })).toBeVisible();
  await expect(page.getByRole("region", { name: "To Do" })).toBeVisible();
  await expect(page.getByRole("region", { name: "In Progress" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Done" })).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    pageWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
    columns: [...document.querySelectorAll(".column")].map((element) => {
      const { top, left, right } = element.getBoundingClientRect();
      return { top, left, right };
    })
  }));
  expect(dimensions.pageWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
  expect(dimensions.columns[1].top).toBeGreaterThan(dimensions.columns[0].top);
  expect(dimensions.columns[2].top).toBeGreaterThan(dimensions.columns[1].top);
  expect(dimensions.columns.every(({ left, right }) => left >= 0 && right <= dimensions.viewportWidth)).toBe(true);
});

test("avisa cuando falla el guardado al crear, mover y borrar", async ({ page }) => {
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    };
  });
  const failure = "No se pudieron guardar los cambios; seguirán disponibles durante esta sesión.";
  const announcements = page.locator("#announcements");
  const warning = page.locator("#storage-warning");
  await expect(warning).toBeHidden();

  await page.getByRole("button", { name: "+ Nueva tarjeta" }).click();
  await page.getByLabel("Título").fill("Sin guardar");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(announcements).toHaveText(`${failure} Tarea creada: Sin guardar`);
  await expect(warning).toHaveText(failure);
  await expect(warning).toBeVisible();

  await page.getByRole("heading", { name: "Sin guardar" }).dragTo(column(page, "Done"));
  await expect(announcements).toHaveText(`${failure} Sin guardar movida a Done.`);

  await page.getByRole("button", { name: "Borrar tarea: Sin guardar" }).click();
  await expect(announcements).toHaveText(`${failure} Tarea borrada: Sin guardar`);
});

test("oculta el aviso cuando el guardado vuelve a funcionar", async ({ page }) => {
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    let failed = false;
    Storage.prototype.setItem = function (...args) {
      if (!failed) {
        failed = true;
        throw new DOMException("Quota exceeded", "QuotaExceededError");
      }
      return original.apply(this, args);
    };
  });
  const warning = page.locator("#storage-warning");
  await page.getByRole("button", { name: "Borrar tarea: Diseñar wireframes" }).click();
  await expect(warning).toBeVisible();
  await page.getByRole("button", { name: "Borrar tarea: Configurar GitHub Pages" }).click();
  await expect(warning).toBeHidden();
  await expect(page.locator("#announcements")).toHaveText("Tarea borrada: Configurar GitHub Pages");
});
