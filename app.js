// Gestiona las tareas Kanban, sus interacciones accesibles y el guardado versionado.
const storageKey = "kamba-kanban-state";
const storageVersion = 1;
const statuses = ["todo", "in-progress", "done"];
const priorities = ["alta", "media", "baja"];
const examples = [
  { id: "sample-wireframes", title: "Diseñar wireframes", description: "Crear los mockups de las pantallas principales", priority: "alta", status: "todo" },
  { id: "sample-pages", title: "Configurar GitHub Pages", description: "Preparar la publicación estática del proyecto", priority: "media", status: "todo" },
  { id: "sample-reviews", title: "Revisar pull requests", description: "Revisar y aprobar los PRs pendientes del equipo", priority: "alta", status: "in-progress" },
  { id: "sample-e2e", title: "Escribir pruebas E2E", description: "Cubrir los flujos principales del tablero", priority: "baja", status: "in-progress" },
  { id: "sample-readme", title: "Actualizar README", description: "Documentar el uso y las pruebas del proyecto", priority: "baja", status: "done" },
  { id: "sample-colors", title: "Definir paleta de colores", description: "Seleccionar los colores del sistema visual", priority: "media", status: "done" }
];

let tasks = loadTasks();
let activeFilter = "all";
let animateDoneId = null;
let dialogOpener = null;
const board = document.querySelector(".board");
const dialog = document.querySelector(".task-dialog");
const taskForm = document.querySelector("#task-form");
const titleInput = document.querySelector("#task-title");
const titleError = document.querySelector("#title-error");

function isValidTask(task, ids) {
  return task !== null &&
    typeof task === "object" &&
    typeof task.id === "string" && task.id.length > 0 && !ids.has(task.id) &&
    typeof task.title === "string" && task.title.trim().length > 0 && task.title.length <= 100 &&
    typeof task.description === "string" && task.description.length <= 500 &&
    priorities.includes(task.priority) && statuses.includes(task.status);
}

function loadTasks() {
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored === null) return examples.map((task) => ({ ...task }));

    const data = JSON.parse(stored);
    if (!data || data.version !== storageVersion || !Array.isArray(data.tasks)) {
      return examples.map((task) => ({ ...task }));
    }

    const ids = new Set();
    for (const task of data.tasks) {
      if (!isValidTask(task, ids)) return examples.map((example) => ({ ...example }));
      ids.add(task.id);
    }
    return data.tasks.map((task) => ({ ...task }));
  } catch {
    return examples.map((task) => ({ ...task }));
  }
}

function saveTasks() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ version: storageVersion, tasks }));
  } catch {
    // El tablero continúa disponible en memoria si el navegador bloquea el almacenamiento.
  }
}

function visibleTasks(status) {
  return tasks.filter((task) => task.status === status && (activeFilter === "all" || task.priority === activeFilter));
}

function render() {
  for (const status of statuses) {
    const column = board.querySelector(`[data-status="${status}"]`);
    const list = column.querySelector(`[data-list="${status}"]`);
    const columnTasks = visibleTasks(status);
    list.replaceChildren();

    for (const task of columnTasks) {
      list.append(createTaskCard(task, task.id === animateDoneId));
    }

    column.querySelector(".column-count").textContent = String(columnTasks.length);
    column.classList.toggle("has-tasks", columnTasks.length > 0);
  }

  animateDoneId = null;
  const visibleCount = tasks.filter((task) => activeFilter === "all" || task.priority === activeFilter).length;
  const summary = document.querySelector("#task-summary");
  summary.textContent = `${visibleCount} ${visibleCount === 1 ? "tarjeta visible" : "tarjetas visibles"}`;
}

function createTaskCard(task, enteringDone) {
  const card = document.createElement("article");
  card.className = enteringDone ? "task-card just-completed" : "task-card";
  card.draggable = true;
  card.dataset.taskId = task.id;
  card.setAttribute("aria-label", task.title);

  const content = document.createElement("div");
  content.className = "task-content";
  const title = document.createElement("h3");
  title.className = "task-title";
  title.textContent = task.title;
  content.append(title);

  if (task.description) {
    const description = document.createElement("p");
    description.className = "task-description";
    description.textContent = task.description;
    content.append(description);
  }

  const meta = document.createElement("div");
  meta.className = "task-meta";
  const badge = document.createElement("span");
  badge.className = `priority-badge priority-${task.priority}`;
  badge.textContent = task.priority[0].toLocaleUpperCase("es") + task.priority.slice(1);
  meta.append(badge);
  content.append(meta);

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-task";
  deleteButton.type = "button";
  deleteButton.textContent = "×";
  deleteButton.setAttribute("aria-label", `Borrar tarea: ${task.title}`);
  deleteButton.addEventListener("click", () => {
    tasks = tasks.filter((item) => item.id !== task.id);
    saveTasks();
    render();
  });

  card.append(content, deleteButton);
  card.addEventListener("dragstart", (event) => {
    event.dataTransfer.setData("text/plain", task.id);
    event.dataTransfer.effectAllowed = "move";
    card.classList.add("dragging");
  });
  card.addEventListener("dragend", () => card.classList.remove("dragging"));
  if (enteringDone) {
    card.addEventListener("animationend", (event) => {
      if (event.animationName === "complete") card.classList.remove("just-completed");
    }, { once: true });
  }
  return card;
}

function createTaskId() {
  let id;
  do {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      id = crypto.randomUUID();
    } else {
      const randomPart = Array.from({ length: 4 }, () => Math.random().toString(36).slice(2)).join("");
      id = `task-${randomPart}`;
    }
  } while (tasks.some((task) => task.id === id));
  return id;
}

function closeTaskDialog() {
  if (dialog.open) dialog.close();
}

function clearTitleError() {
  titleError.textContent = "";
  titleInput.removeAttribute("aria-invalid");
}

document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((filterButton) => {
      const selected = filterButton === button;
      filterButton.setAttribute("aria-pressed", String(selected));
      filterButton.classList.toggle("is-active", selected);
    });
    render();
  });
});

document.querySelector("#open-task-dialog").addEventListener("click", (event) => {
  dialogOpener = event.currentTarget;
  taskForm.reset();
  clearTitleError();
  dialog.showModal();
  titleInput.focus();
});

document.querySelectorAll(".cancel-dialog, .close-dialog").forEach((button) => {
  button.addEventListener("click", closeTaskDialog);
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) closeTaskDialog();
});

dialog.addEventListener("close", () => {
  taskForm.reset();
  clearTitleError();
  dialogOpener?.focus();
});

titleInput.addEventListener("input", clearTitleError);

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(taskForm);
  const title = String(formData.get("title") ?? "").trim();
  if (!title) {
    titleError.textContent = "Escribe un título para la tarjeta.";
    titleInput.setAttribute("aria-invalid", "true");
    titleInput.focus();
    return;
  }

  tasks.push({
    id: createTaskId(),
    title: title.slice(0, 100),
    description: String(formData.get("description") ?? "").slice(0, 500),
    priority: String(formData.get("priority")),
    status: String(formData.get("status"))
  });
  saveTasks();
  render();
  closeTaskDialog();
});

board.querySelectorAll(".column").forEach((column) => {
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
    const destination = column.dataset.status;
    if (!task || !statuses.includes(destination) || task.status === destination) return;

    animateDoneId = destination === "done" ? task.id : null;
    task.status = destination;
    saveTasks();
    render();
  });
});

render();
