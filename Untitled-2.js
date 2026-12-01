// Gestiona las tareas, el arrastre entre columnas y el guardado local.
const storageKey = "cuaderno-kanban-tasks";
const statuses = ["backlog", "doing", "finished"];
const board = document.querySelector(".board");

let tasks = loadTasks();

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (!Array.isArray(saved)) return [];

    return saved.filter((task) =>
      task &&
      typeof task.id === "string" &&
      typeof task.title === "string" &&
      statuses.includes(task.status)
    );
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(storageKey, JSON.stringify(tasks));
}

function render() {
  for (const status of statuses) {
    const column = document.querySelector(`[data-status="${status}"]`);
    const list = column.querySelector(`[data-list="${status}"]`);
    const columnTasks = tasks.filter((task) => task.status === status);

    list.replaceChildren();

    for (const task of columnTasks) {
      list.append(createTaskCard(task));
    }

    column.querySelector(".column-count").textContent = columnTasks.length;
    column.classList.toggle("has-tasks", columnTasks.length > 0);
  }

  const total = tasks.length;
  document.querySelector("#task-summary").textContent =
    `${total} ${total === 1 ? "tarea en el tablero" : "tareas en el tablero"}`;
}

function createTaskCard(task) {
  const card = document.createElement("article");
  card.className = "task-card";
  card.draggable = true;
  card.dataset.taskId = task.id;

  const title = document.createElement("p");
  title.className = "task-title";
  title.textContent = task.title;

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-task";
  deleteButton.type = "button";
  deleteButton.textContent = "×";
  deleteButton.setAttribute("aria-label", `Eliminar tarea: ${task.title}`);
  deleteButton.addEventListener("click", () => {
    tasks = tasks.filter((item) => item.id !== task.id);
    saveTasks();
    render();
  });

  card.append(title, deleteButton);

  card.addEventListener("dragstart", (event) => {
    event.dataTransfer.setData("text/plain", task.id);
    event.dataTransfer.effectAllowed = "move";
    requestAnimationFrame(() => card.classList.add("dragging"));
  });

  card.addEventListener("dragend", () => {
    card.classList.remove("dragging");
  });

  return card;
}

document.querySelectorAll(".column").forEach((column) => {
  const form = column.querySelector(".add-form");
  const input = form.elements.title;
  const status = column.dataset.status;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = input.value.trim();
    if (!title) return;

    tasks.push({
      id: crypto.randomUUID(),
      title,
      status
    });

    saveTasks();
    render();
    form.reset();
    input.focus();
  });

  column.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    column.classList.add("is-over");
  });

  column.addEventListener("dragleave", (event) => {
    if (!column.contains(event.relatedTarget)) {
      column.classList.remove("is-over");
    }
  });

  column.addEventListener("drop", (event) => {
    event.preventDefault();
    column.classList.remove("is-over");

    const taskId = event.dataTransfer.getData("text/plain");
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;

    task.status = status;
    saveTasks();
    render();
  });
});

render();