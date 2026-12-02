// Verifica los flujos funcionales, accesibilidad básica y responsive del tablero en Chromium.
const { test, expect } = require("@playwright/test");

const storageKey = "kamba-kanban-state";
const column = (page, name) => page.getByRole("region", { name });

async function openCreateDialog(page) {
  await page.getByRole("button", { name: "Nueva tarjeta" }).click();
  await expect(page.getByRole("dialog", { name: "Crear tarjeta" })).toBeVisible();
}

async function createTask(page, { title, description = "", priority = "media", status = "todo" }) {
  await openCreateDialog(page);
  await page.getByLabel("Título").fill(title);
  await page.getByLabel("Descripción (opcional)").fill(description);
  await page.getByLabel("Prioridad", { exact: true }).selectOption(priority);
  await page.getByLabel("Columna").selectOption(status);
  await page.getByRole("button", { name: "Guardar" }).click();
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.evaluate((key) => localStorage.removeItem(key), storageKey);
  await page.reload();
});

test("muestra seis ejemplos y contadores por columna en la primera carga", async ({ page }) => {
  await expect(page.getByRole("article")).toHaveCount(6);
  await expect(column(page, "To Do").locator(".column-count")).toHaveText("2");
  await expect(column(page, "In Progress").locator(".column-count")).toHaveText("2");
  await expect(column(page, "Done").locator(".column-count")).toHaveText("2");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["To Do", "In Progress", "Done"]);
});

test("filtra prioridades y conserva contadores visibles correctos", async ({ page }) => {
  await page.getByRole("button", { name: "Alta", exact: true }).click();
  await expect(page.getByRole("button", { name: "Alta", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(column(page, "To Do").locator(".column-count")).toHaveText("1");
  await expect(column(page, "In Progress").locator(".column-count")).toHaveText("1");
  await expect(column(page, "Done").locator(".column-count")).toHaveText("0");

  await page.getByRole("button", { name: "Media", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(column(page, "To Do").locator(".column-count")).toHaveText("1");
  await expect(column(page, "Done").locator(".column-count")).toHaveText("1");
  await page.getByRole("button", { name: "Baja", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(column(page, "In Progress").locator(".column-count")).toHaveText("1");
  await expect(column(page, "Done").locator(".column-count")).toHaveText("1");
  await page.getByRole("button", { name: "Todas" }).click();
  await expect(page.getByRole("article")).toHaveCount(6);
  await expect(page.getByRole("button", { name: "Todas" })).toHaveAttribute("aria-pressed", "true");
});

test("crea una tarjeta con prioridad, columna y descripción", async ({ page }) => {
  await createTask(page, { title: "  Preparar demo  ", description: "Lista para revisión", priority: "alta", status: "in-progress" });
  await expect(page.getByRole("dialog")).toBeHidden();
  const task = page.getByRole("article", { name: "Preparar demo" });
  await expect(task).toBeVisible();
  await expect(task.getByText("Lista para revisión")).toBeVisible();
  await expect(task.getByText("Alta")).toBeVisible();
  await expect(column(page, "In Progress").locator(".column-count")).toHaveText("3");
  await expect(page.getByRole("button", { name: "Nueva tarjeta" })).toBeFocused();
});

test("rechaza títulos vacíos o solo con espacios y asocia el error", async ({ page }) => {
  await openCreateDialog(page);
  const title = page.getByLabel("Título");
  await title.fill("   ");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(title).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#title-error")).toHaveText("Escribe un título para la tarjeta.");
  await expect(page.getByRole("article")).toHaveCount(6);
});

test("cancelar, Escape y clic exterior cierran sin guardar; clic interior no cierra", async ({ page }) => {
  await openCreateDialog(page);
  await page.getByLabel("Título").fill("No guardar");
  await page.getByLabel("Descripción (opcional)").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("button", { name: "Nueva tarjeta" })).toBeFocused();

  await openCreateDialog(page);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();

  await openCreateDialog(page);
  await page.getByLabel("Título").fill("Tampoco guardar");
  await page.mouse.click(5, 5);
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("article")).toHaveCount(6);
});

test("arrastra una tarjeta, actualiza contadores y persiste el nuevo estado", async ({ page }) => {
  const task = page.getByRole("article", { name: "Diseñar wireframes" });
  await task.dragTo(column(page, "In Progress"));
  await expect(column(page, "To Do").locator(".column-count")).toHaveText("1");
  await expect(column(page, "In Progress").locator(".column-count")).toHaveText("3");
  await expect(column(page, "In Progress").getByRole("article", { name: "Diseñar wireframes" })).toBeVisible();
  await expect.poll(async () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)).tasks.find((item) => item.id === "sample-wireframes").status, storageKey)).toBe("in-progress");
  await page.reload();
  await expect(column(page, "In Progress").getByRole("article", { name: "Diseñar wireframes" })).toBeVisible();
});

test("anima la entrada en Done, pero no al mover una tarjeta dentro de Done", async ({ page }) => {
  await page.evaluate(() => {
    window.doneAnimationStarts = 0;
    document.addEventListener("animationstart", (event) => {
      if (event.animationName === "complete" && event.target.dataset.taskId === "sample-wireframes") {
        window.doneAnimationStarts += 1;
      }
    });
  });
  const task = page.getByRole("article", { name: "Diseñar wireframes" });
  await task.dragTo(column(page, "Done"));
  const movedTask = column(page, "Done").getByRole("article", { name: "Diseñar wireframes" });
  await expect(movedTask).toHaveClass(/just-completed/);
  await expect.poll(() => page.evaluate(() => window.doneAnimationStarts)).toBe(1);
  await expect(column(page, "Done").locator(".column-count")).toHaveText("3");
  await expect(movedTask).not.toHaveClass(/just-completed/);
  await movedTask.dragTo(column(page, "Done"));
  await expect.poll(() => page.evaluate(() => window.doneAnimationStarts)).toBe(1);
  await expect(column(page, "Done").getByRole("article", { name: "Diseñar wireframes" })).not.toHaveClass(/just-completed/);
});

test("borrar actualiza la lista y muestra el estado vacío", async ({ page }) => {
  await page.getByRole("button", { name: "Borrar tarea: Diseñar wireframes" }).click();
  await expect(page.getByRole("article")).toHaveCount(5);
  await expect(column(page, "To Do").locator(".column-count")).toHaveText("1");

  for (const title of ["Configurar GitHub Pages"]) {
    await page.getByRole("button", { name: `Borrar tarea: ${title}` }).click();
  }
  await expect(column(page, "To Do").getByText("No hay tarjetas en esta columna.")).toBeVisible();
});

test("conserva creación, movimiento y borrado al recargar", async ({ page }) => {
  await createTask(page, { title: "Tarea persistente", priority: "baja" });
  await page.getByRole("article", { name: "Escribir pruebas E2E" }).dragTo(column(page, "Done"));
  await page.getByRole("button", { name: "Borrar tarea: Revisar pull requests" }).click();
  await page.reload();
  await expect(page.getByRole("article", { name: "Tarea persistente" })).toBeVisible();
  await expect(column(page, "Done").getByRole("article", { name: "Escribir pruebas E2E" })).toBeVisible();
  await expect(page.getByRole("article", { name: "Revisar pull requests" })).toHaveCount(0);
});

test("recupera ejemplos ante JSON corrupto o un esquema inválido", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  for (const stored of ["{no es json", JSON.stringify({ version: 99, tasks: [] }), JSON.stringify({ version: 1, tasks: [{ id: "dup", title: "válida", description: "", priority: "media", status: "todo" }, { id: "dup", title: "repetida", description: "", priority: "alta", status: "done" }] })]) {
    await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: storageKey, value: stored });
    await page.reload();
    await expect(page.getByRole("article")).toHaveCount(6);
  }
  expect(pageErrors).toEqual([]);
});

test("acepta una lista vacía válida sin volver a cargar ejemplos", async ({ page }) => {
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ version: 1, tasks: [] })), storageKey);
  await page.reload();
  await expect(page.getByRole("article")).toHaveCount(0);
  await expect(page.getByText("No hay tarjetas en esta columna.")).toHaveCount(3);
});

test("sigue funcionando si el navegador bloquea localStorage", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() { throw new DOMException("Storage is blocked", "SecurityError"); }
    });
  });
  await page.reload();
  await expect(page.getByRole("article")).toHaveCount(6);
  await createTask(page, { title: "Solo en esta sesión" });
  await expect(page.getByRole("article", { name: "Solo en esta sesión" })).toBeVisible();
});

test("se adapta a móvil sin overflow ni controles superpuestos", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("article")).toHaveCount(6);
  const measurements = await page.evaluate(() => {
    const columns = [...document.querySelectorAll(".column")].map((element) => element.getBoundingClientRect());
    const filters = document.querySelector(".filters").getBoundingClientRect();
    const createButton = document.querySelector("#open-task-dialog").getBoundingClientRect();
    return {
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
      columns,
      filters,
      createButton
    };
  });
  expect(measurements.documentWidth).toBeLessThanOrEqual(measurements.viewportWidth);
  expect(measurements.columns[0].top).toBeLessThan(measurements.columns[1].top);
  expect(measurements.columns[1].top).toBeLessThan(measurements.columns[2].top);
  expect(measurements.filters.right).toBeLessThanOrEqual(measurements.viewportWidth);
  expect(measurements.createButton.right).toBeLessThanOrEqual(measurements.viewportWidth);
});
