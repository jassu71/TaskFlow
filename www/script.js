
const form = document.getElementById("task-form");
const input = document.getElementById("task-input");
const list = document.getElementById("task-list");
const message = document.getElementById("message");

const totalElement = document.getElementById("total");
const completedElement = document.getElementById("completed");
const remainingElement = document.getElementById("remaining");

const STORAGE_KEY = "taskflow-tasks";

let tasks = loadTasks();
let currentFilter = "all";

document.getElementById("today").textContent =
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(new Date());

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];

    return Array.isArray(parsed) ? parsed.filter(task =>
      task &&
      typeof task.id === "string" &&
      typeof task.text === "string" &&
      typeof task.completed === "boolean"
    ) : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch {
    message.textContent = "Could not save tasks in this browser.";
    return false;
  }
}

function renderTasks() {
  list.replaceChildren();

  const visibleTasks = tasks.filter(task => {
    if (currentFilter === "active") return !task.completed;
    if (currentFilter === "completed") return task.completed;
    return true;
  });

  totalElement.textContent = tasks.length;
  completedElement.textContent =
    tasks.filter(task => task.completed).length;
  remainingElement.textContent =
    tasks.filter(task => !task.completed).length;

  if (visibleTasks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = tasks.length === 0
      ? "No tasks yet. Add your first task above!"
      : "No tasks in this filter.";
    list.appendChild(empty);
    return;
  }

  visibleTasks.forEach(task => {
    const item = document.createElement("li");
    item.className = "task-item" + (task.completed ? " done" : "");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", "Mark task complete");
    checkbox.addEventListener("change", () => {
      task.completed = checkbox.checked;
      saveTasks();
      renderTasks();
    });

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "small-button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => editTask(task));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "small-button delete";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    actions.append(editButton, deleteButton);
    item.append(checkbox, text, actions);
    list.appendChild(item);
  });
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) {
    message.textContent = "Please enter a task.";
    return;
  }

  tasks.unshift({
    id: crypto.randomUUID
      ? crypto.randomUUID()
      : String(Date.now()) + Math.random().toString(16).slice(2),
    text,
    completed: false
  });

  saveTasks();
  currentFilter = "all";
  updateFilterButtons();
  renderTasks();

  input.value = "";
  input.focus();
  message.textContent = "Task added.";
});

function editTask(task) {
  const updated = prompt("Edit your task:", task.text);

  if (updated === null) return;

  const text = updated.trim();

  if (!text) {
    message.textContent = "Task was not changed. Text cannot be empty.";
    return;
  }

  task.text = text.slice(0, 160);
  saveTasks();
  renderTasks();
  message.textContent = "Task updated.";
}

function deleteTask(id) {
  tasks = tasks.filter(task => task.id !== id);
  saveTasks();
  renderTasks();
  message.textContent = "Task deleted.";
}

function updateFilterButtons() {
  document.querySelectorAll(".filter").forEach(button => {
    const active = button.dataset.filter === currentFilter;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    updateFilterButtons();
    renderTasks();
  });
});

document.getElementById("clear-completed").addEventListener("click", () => {
  const completedCount = tasks.filter(task => task.completed).length;

  if (completedCount === 0) {
    message.textContent = "There are no completed tasks to clear.";
    return;
  }

  if (!confirm(`Delete ${completedCount} completed task(s)?`)) return;

  tasks = tasks.filter(task => !task.completed);
  saveTasks();
  renderTasks();
  message.textContent = "Completed tasks cleared.";
});

renderTasks();
updateFilterButtons();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .catch((error) => {
        console.error("Service worker registration failed:", error);
      });
  });
}