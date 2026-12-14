const STORAGE_KEY = "mcp2-todo-list";
const THEME_STORAGE_KEY = "mcp2-todo-theme";
const FILTER_STORAGE_KEY = "mcp2-todo-filter";

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const list = document.getElementById("todo-list");
const emptyState = document.getElementById("empty-state");
const remainingCount = document.getElementById("remaining-count");
const clearCompletedButton = document.getElementById("clear-completed");
const themeToggle = document.getElementById("theme-toggle");
const themeIcon = document.getElementById("theme-icon");
const themeLabel = document.getElementById("theme-label");
const filterButtons = document.querySelectorAll(".filter-button");
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
let currentFilter = "all";

// 從瀏覽器讀取已儲存的待辦事項。
function loadTodos() {
  const savedTodos = localStorage.getItem(STORAGE_KEY);
  if (!savedTodos) return [];

  try {
    const todos = JSON.parse(savedTodos);
    if (!Array.isArray(todos)) {
      throw new TypeError("儲存的待辦資料格式不正確。");
    }

    return todos.filter(
      (todo) =>
        todo &&
        typeof todo.id === "string" &&
        typeof todo.text === "string" &&
        typeof todo.completed === "boolean"
    );
  } catch (error) {
    console.error("無法讀取已儲存的待辦事項。", error);
    return [];
  }
}

let todos = loadTodos();

// 將目前的待辦事項保存到瀏覽器。
function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

// 套用指定主題並更新切換按鈕。
function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  themeIcon.textContent = isDark ? "☀️" : "🌙";
  themeLabel.textContent = isDark ? "淺色模式" : "深色模式";
  themeToggle.setAttribute("aria-pressed", String(isDark));
}

// 優先使用使用者保存的選擇，否則依照系統配色設定。
function initializeTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme === "light" || savedTheme === "dark") {
    applyTheme(savedTheme);
    return;
  }

  applyTheme(systemTheme.matches ? "dark" : "light");
}

// 依目前篩選條件取得要顯示的待辦事項。
function getVisibleTodos() {
  if (currentFilter === "active") {
    return todos.filter((todo) => !todo.completed);
  }
  if (currentFilter === "completed") {
    return todos.filter((todo) => todo.completed);
  }
  return todos;
}

// 依照目前篩選條件提供合適的空清單提示。
function getEmptyMessage() {
  if (todos.length === 0) {
    return "還沒有任何待辦事項,新增一個吧!";
  }
  if (currentFilter === "active") {
    return "目前沒有未完成的待辦事項；已完成的項目仍保留在「全部」清單中。";
  }
  if (currentFilter === "completed") {
    return "目前沒有已完成的待辦事項；未完成的項目仍保留在「全部」清單中。";
  }
  return "還沒有任何待辦事項,新增一個吧!";
}

// 更新清單、空狀態提示與未完成數量。
function renderTodos() {
  list.replaceChildren();

  const visibleTodos = getVisibleTodos();
  visibleTodos.forEach((todo) => {
    const item = document.createElement("li");
    item.className = todo.completed ? "todo-item is-completed" : "todo-item";

    const checkbox = document.createElement("input");
    checkbox.className = "todo-checkbox";
    checkbox.type = "checkbox";
    checkbox.checked = todo.completed;
    checkbox.setAttribute("aria-label", `標記「${todo.text}」為已完成`);
    checkbox.addEventListener("change", () => {
      todo.completed = checkbox.checked;
      saveTodos();
      renderTodos();
    });

    const text = document.createElement("span");
    text.className = "todo-text";
    text.textContent = todo.text;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "刪除";
    deleteButton.setAttribute("aria-label", `刪除「${todo.text}」`);
    deleteButton.addEventListener("click", () => {
      todos = todos.filter((itemTodo) => itemTodo.id !== todo.id);
      saveTodos();
      renderTodos();
    });

    item.append(checkbox, text, deleteButton);
    list.append(item);
  });

  emptyState.hidden = visibleTodos.length > 0;
  emptyState.textContent = getEmptyMessage();
  const remaining = todos.filter((todo) => !todo.completed).length;
  remainingCount.textContent = `未完成:${remaining} 項`;
  clearCompletedButton.disabled = !todos.some((todo) => todo.completed);
}

// 切換目前篩選條件並同步按鈕狀態。
function setFilter(filter) {
  currentFilter = filter;
  localStorage.setItem(FILTER_STORAGE_KEY, filter);

  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === filter;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  renderTodos();
}

// 載入並驗證篩選偏好，無效值回退為「全部」。
function initializeFilter() {
  const savedFilter = localStorage.getItem(FILTER_STORAGE_KEY);
  currentFilter = ["all", "active", "completed"].includes(savedFilter) ? savedFilter : "all";
  setFilter(currentFilter);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) {
    input.focus();
    return;
  }

  todos.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    text,
    completed: false,
  });
  saveTodos();
  renderTodos();

  input.value = "";
  input.focus();
});

clearCompletedButton.addEventListener("click", () => {
  const completedCount = todos.filter((todo) => todo.completed).length;
  if (completedCount === 0) return;

  const confirmed = window.confirm(
    `確定要清除 ${completedCount} 項已完成的待辦事項嗎？此操作無法復原。`
  );
  if (!confirmed) return;

  todos = todos.filter((todo) => !todo.completed);
  saveTodos();
  renderTodos();
});

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  applyTheme(nextTheme);
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => setFilter(button.dataset.filter));
});

systemTheme.addEventListener("change", (event) => {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme !== "light" && savedTheme !== "dark") {
    applyTheme(event.matches ? "dark" : "light");
  }
});

initializeTheme();
initializeFilter();
