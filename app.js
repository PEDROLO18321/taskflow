// ============================================================
// DB — localStorage wrapper (simula db.json com "users" e "todos")
// ============================================================

const DB = {
  read() {
    return {
      users: JSON.parse(localStorage.getItem('tf_users') || '[]'),
      todos: JSON.parse(localStorage.getItem('tf_todos') || '[]'),
    };
  },

  saveUsers(users) {
    localStorage.setItem('tf_users', JSON.stringify(users));
  },

  saveTodos(todos) {
    localStorage.setItem('tf_todos', JSON.stringify(todos));
  },

  getCurrentUser() {
    const raw = localStorage.getItem('tf_currentUser');
    return raw ? JSON.parse(raw) : null;
  },

  setCurrentUser(user) {
    localStorage.setItem('tf_currentUser', JSON.stringify(user));
  },

  clearCurrentUser() {
    localStorage.removeItem('tf_currentUser');
  },
};

// ============================================================
// AUTH — Prompt 1
// ============================================================

function switchTab(tab) {
  const isLogin = tab === 'login';
  document.getElementById('loginForm').classList.toggle('hidden', !isLogin);
  document.getElementById('registerForm').classList.toggle('hidden', isLogin);
  document.getElementById('tabLogin').className =
    'flex-1 py-2 text-sm font-medium rounded-lg transition-all ' +
    (isLogin ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white');
  document.getElementById('tabRegister').className =
    'flex-1 py-2 text-sm font-medium rounded-lg transition-all ' +
    (!isLogin ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white');
}

function showMsg(elementId, msg) {
  const el = document.getElementById(elementId);
  el.textContent = msg;
  el.classList.remove('hidden');
}

function hideMsg(elementId) {
  document.getElementById(elementId).classList.add('hidden');
}

// Prompt 1: validação — campos vazios, email errado, senha errada
function handleLogin(e) {
  e.preventDefault();
  hideMsg('loginError');

  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!email || !password) {
    showMsg('loginError', 'Preencha e-mail e senha.');
    return;
  }

  const { users } = DB.read();
  const user = users.find(u => u.email === email && u.password === password);

  if (!user) {
    showMsg('loginError', 'E-mail ou senha incorretos.');
    return;
  }

  DB.setCurrentUser(user);
  loadDashboard();
}

// Prompt 1: cadastro com validação
function handleRegister(e) {
  e.preventDefault();
  hideMsg('registerError');
  hideMsg('registerSuccess');

  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;

  if (!name || !email || !password) {
    showMsg('registerError', 'Preencha todos os campos.');
    return;
  }

  if (password.length < 6) {
    showMsg('registerError', 'Senha deve ter no mínimo 6 caracteres.');
    return;
  }

  const { users } = DB.read();

  if (users.find(u => u.email === email)) {
    showMsg('registerError', 'E-mail já cadastrado.');
    return;
  }

  const newUser = { id: Date.now(), name, email, password };
  users.push(newUser);
  DB.saveUsers(users);

  showMsg('registerSuccess', 'Conta criada com sucesso! Faça login.');
  document.getElementById('regName').value = '';
  document.getElementById('regEmail').value = '';
  document.getElementById('regPassword').value = '';

  setTimeout(() => switchTab('login'), 1500);
}

// Prompt 1: logout remove currentUser e volta para tela de login
function handleLogout() {
  DB.clearCurrentUser();
  document.getElementById('dashboard').classList.add('hidden');
  document.getElementById('authScreen').classList.remove('hidden');
  document.getElementById('loginEmail').value = '';
  document.getElementById('loginPassword').value = '';
}

// ============================================================
// DASHBOARD — Prompt 2
// ============================================================

function loadDashboard() {
  const user = DB.getCurrentUser();
  if (!user) return;

  document.getElementById('authScreen').classList.add('hidden');
  document.getElementById('dashboard').classList.remove('hidden');

  // Sidebar
  const initial = user.name.charAt(0).toUpperCase();
  document.getElementById('sidebarAvatar').textContent = initial;
  document.getElementById('sidebarName').textContent = user.name;
  document.getElementById('sidebarEmail').textContent = user.email;

  // Profile view
  document.getElementById('profileAvatar').textContent = initial;
  document.getElementById('profileName').textContent = user.name;
  document.getElementById('profileEmail').textContent = user.email;

  // Header: "Olá, [nome do usuário]" (Prompt 2)
  document.getElementById('headerGreeting').textContent = `Olá, ${user.name.split(' ')[0]}!`;

  setView('home');
}

// ============================================================
// NAVEGAÇÃO
// ============================================================

function setView(view) {
  document.getElementById('viewHome').classList.add('hidden');
  document.getElementById('viewTasks').classList.add('hidden');
  document.getElementById('viewCategories').classList.add('hidden');
  document.getElementById('viewProfile').classList.add('hidden');

  document.getElementById('view' + view.charAt(0).toUpperCase() + view.slice(1)).classList.remove('hidden');

  const subtitles = {
    home: 'Visão geral do seu dia',
    tasks: 'Gerencie suas tarefas',
    categories: 'Tarefas por categoria',
    profile: 'Suas informações',
  };
  document.getElementById('pageTitle').textContent = subtitles[view] || '';

  // Destaque nav ativo
  ['Home', 'Tasks', 'Categories', 'Profile'].forEach(n => {
    const el = document.getElementById('nav' + n);
    if (!el) return;
    const isActive = n.toLowerCase() === view;
    el.className =
      'nav-item w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ' +
      (isActive ? 'bg-violet-600/20 text-violet-400' : 'text-slate-400 hover:text-white hover:bg-slate-800');
  });

  if (view === 'home') renderHome();
  if (view === 'tasks') renderTasks();
  if (view === 'categories') renderCategories();
  if (view === 'profile') renderProfile();
}

// ============================================================
// CRUD — Prompts 2, 3, 4
// ============================================================

function getUserTodos() {
  const user = DB.getCurrentUser();
  const { todos } = DB.read();
  return todos.filter(t => t.userId === user.email);
}

function saveTodo(todo) {
  const { todos } = DB.read();
  const idx = todos.findIndex(t => t.id === todo.id);
  if (idx >= 0) todos[idx] = todo;
  else todos.push(todo);
  DB.saveTodos(todos);
}

function deleteTodo(id) {
  const { todos } = DB.read();
  DB.saveTodos(todos.filter(t => t.id !== id));
}

// Prompt 2: formulário inline de adicionar tarefa
// Campos: id (timestamp), userId (email), title, type, description, done (boolean, false)
function handleQuickAdd(e) {
  e.preventDefault();
  hideMsg('qaError');

  const title = document.getElementById('qaTitle').value.trim();
  if (!title) {
    showMsg('qaError', 'O título é obrigatório.');
    return;
  }

  const user = DB.getCurrentUser();
  const task = {
    id: Date.now(),
    userId: user.email,
    title,
    type: document.getElementById('qaType').value,
    priority: document.getElementById('qaPriority').value,
    due: null,
    tags: [],
    description: document.getElementById('qaDesc').value.trim(),
    done: false,   // inicia como false (Prompt 2)
    doneAt: null,
  };

  saveTodo(task);

  // Prompt 4: formulário limpa automaticamente após adicionar
  document.getElementById('quickAddForm').reset();

  renderTasks();
}

// Modal de edição (para tarefas já criadas)
function openTaskModal(id) {
  hideMsg('taskError');
  document.getElementById('taskForm').reset();
  document.getElementById('editTaskId').value = '';

  const { todos } = DB.read();
  const task = todos.find(t => t.id === id);
  if (!task) return;

  document.getElementById('editTaskId').value = task.id;
  document.getElementById('taskTitle').value = task.title;
  document.getElementById('taskType').value = task.type;
  document.getElementById('taskPriority').value = task.priority || 'media';
  document.getElementById('taskDue').value = task.due || '';
  document.getElementById('taskTags').value = (task.tags || []).join(', ');
  document.getElementById('taskDesc').value = task.description || '';

  document.getElementById('taskModal').classList.remove('hidden');
}

function closeTaskModal() {
  document.getElementById('taskModal').classList.add('hidden');
}

function handleSaveTask(e) {
  e.preventDefault();

  const title = document.getElementById('taskTitle').value.trim();
  if (!title) {
    showMsg('taskError', 'O título é obrigatório.');
    return;
  }

  const editId = Number(document.getElementById('editTaskId').value);
  const { todos } = DB.read();
  const existing = todos.find(t => t.id === editId);

  const task = {
    id: editId,
    userId: existing ? existing.userId : DB.getCurrentUser().email,
    title,
    type: document.getElementById('taskType').value,
    priority: document.getElementById('taskPriority').value,
    due: document.getElementById('taskDue').value || null,
    tags: document.getElementById('taskTags').value.split(',').map(t => t.trim()).filter(Boolean),
    description: document.getElementById('taskDesc').value.trim(),
    done: existing ? existing.done : false,
    doneAt: existing ? existing.doneAt : null,
  };

  saveTodo(task);
  closeTaskModal();
  refreshCurrentView();
}

// Prompt 2 + 4: "Concluir" muda done para true, aplica texto riscado e opacidade reduzida
// Prompt 4: botão muda de cor e texto para "Concluída ✓"
function toggleDone(id) {
  const { todos } = DB.read();
  const task = todos.find(t => t.id === id);
  if (!task) return;
  task.done = !task.done;
  task.doneAt = task.done ? new Date().toISOString() : null;
  DB.saveTodos(todos);
  refreshCurrentView();
}

let pendingDeleteId = null;

// Prompt 3: confirmação antes de deletar (evita deleção acidental)
function openDeleteModal(id) {
  pendingDeleteId = id;
  document.getElementById('deleteModal').classList.remove('hidden');
  document.getElementById('confirmDeleteBtn').onclick = () => {
    deleteTodo(pendingDeleteId);
    closeDeleteModal();
    refreshCurrentView();
  };
}

function closeDeleteModal() {
  document.getElementById('deleteModal').classList.add('hidden');
  pendingDeleteId = null;
}

function refreshCurrentView() {
  const subtitle = document.getElementById('pageTitle').textContent;
  const map = {
    'Visão geral do seu dia': 'home',
    'Gerencie suas tarefas': 'tasks',
    'Tarefas por categoria': 'categories',
    'Suas informações': 'profile',
  };
  setView(map[subtitle] || 'home');
}

// ============================================================
// HELPERS DE RENDERIZAÇÃO
// ============================================================

// Prompt 2: badge colorido — Trabalho=azul, Pessoal=roxo, Estudos=verde
const TYPE_COLORS = {
  Trabalho: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  Pessoal:  'bg-purple-500/20 text-purple-300 border-purple-500/30',
  Estudos:  'bg-green-500/20 text-green-300 border-green-500/30',
  Casa:     'bg-amber-500/20 text-amber-300 border-amber-500/30',
};

const PRIORITY_COLORS = {
  alta:  'bg-red-500/20 text-red-300 border-red-500/30',
  media: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  baixa: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
};

function isLate(task) {
  if (!task.due || task.done) return false;
  const due = new Date(task.due + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return due < today;
}

// Prompt 2: card com título, badge tipo, descrição, botão Concluir
// Prompt 4: animação fade-in, hover highlight, botão vira "Concluída ✓"
function buildTaskCard(task, compact = false) {
  const late = isLate(task);
  const typeClass = TYPE_COLORS[task.type] || 'bg-slate-500/20 text-slate-300 border-slate-500/30';
  const prioClass = PRIORITY_COLORS[task.priority] || '';

  const tagsHtml = (task.tags || [])
    .map(tag => `<span class="px-2 py-0.5 rounded-full bg-slate-700/60 text-slate-400 text-xs border border-slate-600/40">#${tag}</span>`)
    .join('');

  const dueHtml = task.due
    ? `<span class="text-xs ${late ? 'text-red-400' : 'text-slate-500'}">${late ? '⚠ ' : ''}${task.due}</span>`
    : '';

  // Prompt 4: botão "Concluir" → muda para "Concluída ✓" com cor verde após clique
  const doneButton = task.done
    ? `<button onclick="toggleDone(${task.id})"
         class="px-3 py-1.5 rounded-lg text-xs font-medium bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30 transition-colors">
         Concluída ✓
       </button>`
    : `<button onclick="toggleDone(${task.id})"
         class="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-700/60 text-slate-300 border border-slate-600/40 hover:bg-violet-600/20 hover:text-violet-300 hover:border-violet-500/30 transition-colors">
         Concluir
       </button>`;

  return `
    <div class="glass glass-hover rounded-xl p-4 fade-in transition-all ${task.done ? 'opacity-50' : ''}">
      <div class="flex items-start gap-3">
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap mb-1">
            <!-- Prompt 2: texto riscado quando concluída -->
            <p class="font-medium text-white text-sm ${task.done ? 'line-through text-slate-500' : ''}">${task.title}</p>
            <!-- Prompt 2: badge colorido com o tipo -->
            <span class="px-2 py-0.5 rounded-full border text-xs ${typeClass}">${task.type}</span>
            ${task.priority ? `<span class="px-2 py-0.5 rounded-full border text-xs ${prioClass}">${task.priority}</span>` : ''}
          </div>
          <!-- Prompt 2: descrição se existir -->
          ${task.description && !compact ? `<p class="text-slate-400 text-xs mt-1 mb-2">${task.description}</p>` : ''}
          <div class="flex items-center gap-2 flex-wrap mt-1">
            ${dueHtml}
            ${tagsHtml}
          </div>
        </div>
        <div class="flex items-center gap-2 flex-shrink-0">
          ${doneButton}
          ${!compact ? `
          <button onclick="openTaskModal(${task.id})" title="Editar"
            class="p-1.5 text-slate-400 hover:text-violet-400 transition-colors rounded-lg hover:bg-slate-800">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
            </svg>
          </button>
          <button onclick="openDeleteModal(${task.id})" title="Deletar"
            class="p-1.5 text-slate-400 hover:text-red-400 transition-colors rounded-lg hover:bg-slate-800">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
            </svg>
          </button>` : ''}
        </div>
      </div>
    </div>`;
}

// Prompt 2: mensagem quando não há tarefas
function emptyState(msg) {
  return `<p class="text-slate-500 text-sm text-center py-6">${msg}</p>`;
}

// ============================================================
// VIEWS
// ============================================================

function renderHome() {
  const tasks = getUserTodos();
  const today = new Date().toDateString();

  document.getElementById('statTotal').textContent = tasks.length;
  document.getElementById('statToday').textContent =
    tasks.filter(t => t.done && t.doneAt && new Date(t.doneAt).toDateString() === today).length;
  document.getElementById('statLate').textContent = tasks.filter(isLate).length;
  document.getElementById('statActive').textContent = tasks.filter(t => !t.done).length;

  const upcoming = tasks
    .filter(t => !t.done && t.due)
    .sort((a, b) => new Date(a.due) - new Date(b.due))
    .slice(0, 5);

  document.getElementById('upcomingList').innerHTML = upcoming.length
    ? upcoming.map(t => buildTaskCard(t, true)).join('')
    : emptyState('Nenhuma tarefa com data limite pendente.');
}

// Prompt 2: listagem com filtro por userId + "Nenhuma tarefa cadastrada ainda."
// Prompt 2: concluídas aparecem no final da lista
// Prompt 4: contador "X tarefas no total | Y concluídas"
function renderTasks() {
  const tasks = getUserTodos();
  const pending = tasks.filter(t => !t.done);
  const done = tasks.filter(t => t.done);
  const sorted = [...pending, ...done];

  // Prompt 4: contador no topo
  document.getElementById('taskCounter').textContent =
    `${tasks.length} no total · ${done.length} concluída${done.length !== 1 ? 's' : ''}`;

  document.getElementById('taskList').innerHTML = sorted.length
    ? sorted.map(t => buildTaskCard(t)).join('')
    : emptyState('Nenhuma tarefa cadastrada ainda.');
}

function renderCategories() {
  const tasks = getUserTodos();
  const cats = {
    Trabalho: 'catTrabalhoList',
    Pessoal:  'catPessoalList',
    Estudos:  'catEstudosList',
    Casa:     'catCasaList',
  };

  Object.entries(cats).forEach(([type, listId]) => {
    const filtered = tasks.filter(t => t.type === type);
    document.getElementById(listId).innerHTML = filtered.length
      ? filtered.map(t => buildTaskCard(t, true)).join('')
      : emptyState('Sem tarefas nesta categoria.');
  });
}

function renderProfile() {
  const tasks = getUserTodos();
  const done = tasks.filter(t => t.done).length;
  document.getElementById('profileTotal').textContent = tasks.length;
  document.getElementById('profileDone').textContent = done;
  document.getElementById('profilePending').textContent = tasks.length - done;
}

// ============================================================
// INIT — restaura sessão ao recarregar (Prompt 3: bug fix)
// ============================================================

(function init() {
  const user = DB.getCurrentUser();
  if (user) {
    loadDashboard();
  }
})();
