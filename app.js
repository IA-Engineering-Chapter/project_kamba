const STORAGE_KEY = "project-kamba-kanban";
const STORAGE_VERSION = 1;
const STATUSES = ["todo", "in-progress", "done"];
const PRIORITIES = ["alta", "media", "baja"];
const PRIORITY_LABELS = { alta: "Alta", media: "Media", baja: "Baja" };
const SAVE_ERROR = "No se pudieron guardar los cambios; seguirán disponibles durante esta sesión.";

const initialTasks = [
  {
    id: "sample-wireframes",
    title: "Diseñar wireframes",
    description: "Crear los mockups de las pantallas principales",
    priority: "alta",
    status: "todo"
  },
  {
    id: "sample-github-pages",
    title: "Configurar GitHub Pages",
    description: "Preparar la publicación estática del proyecto",
    priority: "media",
    status: "todo"
  },
  {
    id: "sample-pull-requests",
    title: "Revisar pull requests",
    description: "Revisar y aprobar los PRs pendientes del equipo",
    priority: "alta",
    status: "in-progress"
  },
  {
    id: "sample-e2e-tests",
    title: "Escribir pruebas E2E",
    description: "Cubrir los flujos principales del tablero",
    priority: "baja",
    status: "in-progress"
  },
  {
    id: "sample-readme",
    title: "Actualizar README",
    description: "Documentar el uso y las pruebas del proyecto",
    priority: "baja",
    status: "done"
  },
  {
    id: "sample-color-palette",
    title: "Definir paleta de colores",
    description: "Seleccionar los colores del sistema visual",
    priority: "media",
    status: "done"
  }
];

const board = document.querySelector(".board");
const dialog = document.querySelector(".task-dialog");
const taskForm = document.querySelector(".task-form");
const titleInput = document.querySelector("#task-title");
const titleError = document.querySelector("#title-error");
const announcements = document.querySelector("#announcements");
const taskSummary = document.querySelector("#task-summary");
const storageWarning = document.querySelector("#storage-warning");
let tasks = loadTasks();
let activeFilter = "all";
let idSequence = 0;
let returnFocusTo = null;

function isValidTaskList(value) {
  if (!Array.isArray(value)) return false;
  const ids = new Set();

  return value.every((task) => {
    if (
      !task ||
      typeof task.id !== "string" ||
      task.id.trim() === "" ||
      ids.has(task.id) ||
      typeof task.title !== "string" ||
      task.title.trim() === "" ||
      task.title !== task.title.trim() ||
      task.title.length > 100 ||
      typeof task.description !== "string" ||
      task.description.length > 500 ||
      !PRIORITIES.includes(task.priority) ||
      !STATUSES.includes(task.status)
    ) {
      return false;
    }

    ids.add(task.id);
    return true;
  });
}

function loadTasks() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === null) return initialTasks.map((task) => ({ ...task }));

    const data = JSON.parse(stored);
    if (data?.version === STORAGE_VERSION && isValidTaskList(data.tasks)) {
      return data.tasks.map((task) => ({ ...task }));
    }
  } catch {
    // Continue with the in-memory board if storage is unavailable or malformed.
  }

  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage can be disabled by the browser; the board still works in memory.
  }
  return initialTasks.map((task) => ({ ...task }));
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: STORAGE_VERSION,
      tasks
    }));
    storageWarning.hidden = true;
    return true;
  } catch {
    storageWarning.textContent = SAVE_ERROR;
    storageWarning.hidden = false;
    return false;
  }
}

function announce(message) {
  announcements.textContent = message;
}

function announceChange(message, saved) {
  announce(saved ? message : `${SAVE_ERROR} ${message}`);
}

function visibleTasks(status) {
  return tasks.filter((task) =>
    task.status === status &&
    (activeFilter === "all" || task.priority === activeFilter)
  );
}

function render(animateTaskId = null) {
  for (const status of STATUSES) {
    const column = board.querySelector(`[data-status="${status}"]`);
    const list = column.querySelector(`[data-list="${status}"]`);
    const columnTasks = visibleTasks(status);

    list.replaceChildren(...columnTasks.map((task) => createTaskCard(task, task.id === animateTaskId)));
    column.querySelector(".column-count").textContent = String(columnTasks.length);
    column.querySelector(".column-count").setAttribute("aria-label", `${columnTasks.length} tarjetas visibles`);
    column.classList.toggle("has-tasks", columnTasks.length > 0);
    column.querySelector(".empty-state").textContent =
      activeFilter === "all"
        ? "No hay tarjetas en esta columna."
        : `No hay tarjetas con prioridad ${PRIORITY_LABELS[activeFilter].toLowerCase()} en esta columna.`;
  }

  const count = tasks.length;
  taskSummary.textContent = `${count} ${count === 1 ? "tarea" : "tareas"} en el tablero`;
}

function createTaskCard(task, isCompleting = false) {
  const card = document.createElement("li");
  card.className = `task-card${isCompleting ? " is-completing" : ""}`;
  card.draggable = true;
  card.dataset.taskId = task.id;

  const header = document.createElement("div");
  header.className = "task-card-header";

  const title = document.createElement("h3");
  title.className = "task-title";
  title.textContent = task.title;

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-task";
  deleteButton.type = "button";
  deleteButton.textContent = "×";
  deleteButton.setAttribute("aria-label", `Borrar tarea: ${task.title}`);
  deleteButton.addEventListener("click", () => {
    tasks = tasks.filter((item) => item.id !== task.id);
    const saved = saveTasks();
    render();
    announceChange(`Tarea borrada: ${task.title}`, saved);
  });
  header.append(title, deleteButton);

  const content = document.createElement("div");
  content.className = "task-card-content";
  if (task.description) {
    const description = document.createElement("p");
    description.className = "task-description";
    description.textContent = task.description;
    content.append(description);
  }

  const meta = document.createElement("div");
  meta.className = "card-meta";
  const priority = document.createElement("span");
  priority.className = `priority-badge priority-${task.priority}`;
  priority.textContent = `${PRIORITY_LABELS[task.priority]} prioridad`;
  meta.append(priority);

  card.append(header, content, meta);
  card.addEventListener("dragstart", (event) => {
    event.dataTransfer.setData("text/plain", task.id);
    event.dataTransfer.effectAllowed = "move";
    card.classList.add("dragging");
  });
  card.addEventListener("dragend", () => card.classList.remove("dragging"));
  if (isCompleting) {
    card.addEventListener("animationend", () => card.classList.remove("is-completing"), { once: true });
  }

  return card;
}

function createTaskId() {
  if (globalThis.crypto?.randomUUID) return `task-${globalThis.crypto.randomUUID()}`;
  if (globalThis.crypto?.getRandomValues) {
    const values = new Uint32Array(4);
    globalThis.crypto.getRandomValues(values);
    return `task-${Array.from(values, (value) => value.toString(16)).join("-")}`;
  }

  idSequence += 1;
  return `task-${Math.random().toString(36).slice(2)}-${idSequence}`;
}

function openDialog() {
  returnFocusTo = document.activeElement;
  taskForm.reset();
  clearTitleError();
  dialog.showModal();
  titleInput.focus();
}

function closeDialog() {
  if (dialog.open) dialog.close();
}

function clearTitleError() {
  titleError.textContent = "";
  titleInput.removeAttribute("aria-invalid");
}

document.querySelector("#new-task-button").addEventListener("click", openDialog);

document.querySelectorAll("[data-close-dialog]").forEach((button) => {
  button.addEventListener("click", closeDialog);
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) closeDialog();
});

dialog.addEventListener("close", () => {
  clearTitleError();
  returnFocusTo?.focus();
});

titleInput.addEventListener("input", clearTitleError);

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();

  if (!title) {
    titleError.textContent = "Escribe un título para la tarea.";
    titleInput.setAttribute("aria-invalid", "true");
    titleInput.focus();
    return;
  }

  const task = {
    id: createTaskId(),
    title: title.slice(0, 100),
    description: taskForm.elements.description.value.trim().slice(0, 500),
    priority: taskForm.elements.priority.value,
    status: taskForm.elements.status.value
  };
  tasks.push(task);
  const saved = saveTasks();
  render();
  closeDialog();
  announceChange(`Tarea creada: ${task.title}`, saved);
});

document.querySelectorAll(".filter-button").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll(".filter-button").forEach((filterButton) => {
      filterButton.setAttribute("aria-pressed", String(filterButton === button));
    });
    render();
    announce(`Filtro ${button.textContent} seleccionado.`);
  });
});

board.querySelectorAll(".column").forEach((column) => {
  const status = column.dataset.status;

  column.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    column.classList.add("is-over");
  });

  column.addEventListener("dragleave", (event) => {
    if (!column.contains(event.relatedTarget)) column.classList.remove("is-over");
  });

  column.addEventListener("drop", (event) => {
    event.preventDefault();
    column.classList.remove("is-over");
    const taskId = event.dataTransfer.getData("text/plain");
    const task = tasks.find((item) => item.id === taskId);
    if (!task || task.status === status) return;

    const enteredDone = status === "done" && task.status !== "done";
    task.status = status;
    const saved = saveTasks();
    render(enteredDone ? task.id : null);
    announceChange(`${task.title} movida a ${column.querySelector("h2").textContent}.`, saved);
  });
});

render();
