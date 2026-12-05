// ===== 我的待辦清單 =====
// 純前端實作,不使用任何框架或套件。資料存在瀏覽器的 localStorage。

const STORAGE_KEY = 'workshop-todos';
const FILTER_STORAGE_KEY = 'workshop-filter';

// 取得畫面上會用到的元素
const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const remainingCount = document.getElementById('remaining-count');
const clearCompletedButton = document.getElementById('clear-completed');
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const themeLabel = document.getElementById('theme-label');
const filterButtons = document.querySelectorAll('.filter-button');

// 所有待辦事項都放在這個陣列裡
// 每一筆的格式:{ id: '169...', text: '買牛奶', completed: false }
let todos = loadTodos();
let activeFilter = loadFilter();
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
const savedTheme = loadTheme();
let followsSystemTheme = savedTheme === null;

// ---------- 資料存取 ----------

/** 從 localStorage 讀回待辦清單,讀不到或格式壞掉就回傳空陣列 */
function loadTodos() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn('讀取待辦清單失敗,將以空清單開始。', error);
    return [];
  }
}

/** 把目前的待辦清單寫回 localStorage */
function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

/** 讀取使用者儲存的主題偏好 */
function loadTheme() {
  try {
    const savedTheme = localStorage.getItem('workshop-theme');
    return savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : null;
  } catch (error) {
    console.warn('讀取主題設定失敗,將依照作業系統設定顯示。', error);
    return null;
  }
}

/** 讀取篩選偏好,無效值會安全地回退成全部 */
function loadFilter() {
  try {
    const savedFilter = localStorage.getItem(FILTER_STORAGE_KEY);
    return ['all', 'active', 'completed'].includes(savedFilter) ? savedFilter : 'all';
  } catch (error) {
    console.warn('讀取篩選設定失敗,將使用「全部」篩選。', error);
    return 'all';
  }
}

/** 儲存目前的篩選偏好 */
function saveFilter() {
  try {
    localStorage.setItem(FILTER_STORAGE_KEY, activeFilter);
  } catch (error) {
    console.warn('儲存篩選設定失敗。', error);
  }
}

/** 同步篩選按鈕的選中狀態 */
function syncFilterButtons() {
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === activeFilter;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });
}

/** 套用主題並更新切換按鈕 */
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const isDark = theme === 'dark';
  themeIcon.textContent = isDark ? '☀️' : '🌙';
  themeLabel.textContent = isDark ? '淺色模式' : '深色模式';
  themeToggle.setAttribute('aria-pressed', String(isDark));
}

// ---------- 畫面繪製 ----------

/** 依照目前的 todos 陣列,重新畫出整份清單 */
function render() {
  list.replaceChildren();

  const visibleTodos = todos.filter((todo) => {
    if (activeFilter === 'active') return !todo.completed;
    if (activeFilter === 'completed') return todo.completed;
    return true;
  });

  visibleTodos.forEach((todo) => {
    const item = document.createElement('li');
    item.className = todo.completed ? 'todo-item completed' : 'todo-item';
    item.dataset.id = todo.id;

    // 完成勾選框
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.completed;
    checkbox.setAttribute('aria-label', `標記「${todo.text}」為完成`);

    // 待辦文字
    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    // 刪除按鈕
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'btn-delete';
    deleteButton.textContent = '✕';
    deleteButton.setAttribute('aria-label', `刪除「${todo.text}」`);

    item.append(checkbox, text, deleteButton);
    list.append(item);
  });

  // 依照篩選狀態顯示清單空白提示
  emptyState.hidden = visibleTodos.length > 0;
  if (activeFilter === 'active') {
    emptyState.textContent = '沒有未完成的待辦事項。';
  } else if (activeFilter === 'completed') {
    emptyState.textContent = '目前沒有已完成的事項；未完成的項目仍在清單中，只是被篩選隱藏，並未刪除。';
  } else {
    emptyState.textContent = '還沒有任何待辦事項,新增一個吧!';
  }

  // 更新未完成數量
  const remaining = todos.filter((todo) => !todo.completed).length;
  remainingCount.textContent = `未完成:${remaining} 項`;

  // 沒有已完成項目時停用清除按鈕
  const completedCount = todos.filter((todo) => todo.completed).length;
  clearCompletedButton.disabled = completedCount === 0;
  clearCompletedButton.setAttribute(
    'aria-label',
    completedCount === 0
      ? '目前沒有已完成的待辦事項可清除'
      : `清除所有 ${completedCount} 筆已完成的待辦事項`
  );
}

// ---------- 操作行為 ----------

/** 產生一組不會重複的 id(時間戳 + 隨機碼) */
function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** 新增一筆待辦 */
function addTodo(text) {
  todos.push({
    id: createId(),
    text,
    completed: false,
  });
  saveTodos();
  render();
}

/** 切換某一筆待辦的完成狀態 */
function toggleTodo(id) {
  todos = todos.map((todo) =>
    todo.id === id ? { ...todo, completed: !todo.completed } : todo
  );
  saveTodos();
  render();
}

/** 刪除某一筆待辦 */
function deleteTodo(id) {
  todos = todos.filter((todo) => todo.id !== id);
  saveTodos();
  render();
}

/** 清除所有已完成的待辦 */
function clearCompletedTodos() {
  const completedCount = todos.filter((todo) => todo.completed).length;
  if (completedCount === 0) return;

  const confirmed = window.confirm(`確定要清除 ${completedCount} 筆已完成的待辦事項嗎？此操作無法復原。`);
  if (!confirmed) return;

  todos = todos.filter((todo) => !todo.completed);
  saveTodos();
  render();
}

// ---------- 事件綁定 ----------

// 送出表單 = 新增待辦
form.addEventListener('submit', (event) => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) return; // 空白內容不新增

  addTodo(text);
  input.value = '';
  input.focus();
});

// 切換主題並儲存使用者偏好
themeToggle.addEventListener('click', () => {
  const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  followsSystemTheme = false;
  applyTheme(nextTheme);
  localStorage.setItem('workshop-theme', nextTheme);
});

// 使用者未手動選擇主題時,跟隨作業系統設定
systemTheme.addEventListener('change', (event) => {
  if (followsSystemTheme) {
    applyTheme(event.matches ? 'dark' : 'light');
  }
});

// 切換目前的清單篩選條件
filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    saveFilter();
    syncFilterButtons();
    render();
  });
});

// 確認後清除所有已完成的待辦
clearCompletedButton.addEventListener('click', clearCompletedTodos);

// 用事件委派處理清單內的點擊(勾選完成 / 刪除)
list.addEventListener('click', (event) => {
  const item = event.target.closest('.todo-item');
  if (!item) return;

  const id = item.dataset.id;

  if (event.target.matches('input[type="checkbox"]')) {
    toggleTodo(id);
  } else if (event.target.matches('.btn-delete')) {
    deleteTodo(id);
  }
});

// 初始主題優先使用儲存設定,否則依照作業系統設定
applyTheme(savedTheme || (systemTheme.matches ? 'dark' : 'light'));

// 頁面載入時套用儲存的篩選條件
syncFilterButtons();

// 頁面載入時先畫一次
render();
