document.addEventListener('DOMContentLoaded', (function () {
  'use strict';

  const StorageManager = {
    TASKS_KEY: 'tld_tasks',
    LINKS_KEY: 'tld_links',
    NAME_KEY:  'tld_name',

    loadTasks() {
      try {
        const raw = localStorage.getItem(this.TASKS_KEY);
        if (raw === null) return [];
        return JSON.parse(raw);
      } catch (e) {
        return [];
      }
    },

    saveTasks(tasks) {
      try {
        localStorage.setItem(this.TASKS_KEY, JSON.stringify(tasks));
      } catch (e) {
        // Storage unavailable (e.g. private browsing quota exceeded); in-memory state remains intact
      }
    },

    loadLinks() {
      try {
        const raw = localStorage.getItem(this.LINKS_KEY);
        if (raw === null) return [];
        return JSON.parse(raw);
      } catch (e) {
        return [];
      }
    },

    saveLinks(links) {
      try {
        localStorage.setItem(this.LINKS_KEY, JSON.stringify(links));
      } catch (e) {
        // Storage unavailable; in-memory state remains intact
      }
    },

    loadName() {
      try {
        return localStorage.getItem(this.NAME_KEY) || '';
      } catch (e) {
        return '';
      }
    },

    saveName(name) {
      try {
        localStorage.setItem(this.NAME_KEY, name);
      } catch (e) {
        // Storage unavailable
      }
    },
  };

  const ClockWidget = {
    _greeting: null,
    _time: null,
    _date: null,
    _name: '',

    getGreeting(hour) {
      if (hour >= 5 && hour <= 11) return 'Good morning';
      if (hour >= 12 && hour <= 17) return 'Good afternoon';
      return 'Good evening';
    },

    tick() {
      const now = new Date();

      // Format HH:MM:SS
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');
      const timeStr = `${hh}:${mm}:${ss}`;

      // Format human-readable date, e.g. "Monday, July 14, 2025"
      const dateStr = now.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

      const base = this.getGreeting(now.getHours());
      const greeting = this._name ? `${base}, ${this._name}!` : base;

      this._greeting.textContent = greeting;
      this._time.textContent = timeStr;
      this._date.textContent = dateStr;
    },

    setName(name) {
      const trimmed = name.trim();
      this._name = trimmed;
      StorageManager.saveName(trimmed);
      // Update greeting text immediately without waiting for next tick
      const base = this.getGreeting(new Date().getHours());
      this._greeting.textContent = trimmed ? `${base}, ${trimmed}!` : base;
    },

    init() {
      this._greeting = document.getElementById('greeting');
      this._time = document.getElementById('clock-time');
      this._date = document.getElementById('clock-date');
      this._name = StorageManager.loadName();

      // Pre-fill the name input if a name was saved
      const nameInput = document.getElementById('name-input');
      if (nameInput && this._name) {
        nameInput.value = this._name;
      }

      const nameForm = document.getElementById('name-form');
      if (nameForm) {
        nameForm.addEventListener('submit', (e) => {
          e.preventDefault();
          this.setName(nameInput.value);
        });
      }

      this.tick();
      setInterval(() => this.tick(), 1000);
    },
  };

  const FocusTimer = {
    INITIAL_SECONDS: 1500,
    remaining: 1500,
    intervalId: null,
    state: 'idle', // 'idle' | 'running' | 'paused' | 'ended'

    // DOM refs
    _display: null,
    _startBtn: null,
    _stopBtn: null,
    _resetBtn: null,
    _endedMsg: null,

    formatTime(seconds) {
      const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
      const ss = String(seconds % 60).padStart(2, '0');
      return `${mm}:${ss}`;
    },

    render() {
      this._display.textContent = this.formatTime(this.remaining);

      // Button enable/disable rules
      const running = this.state === 'running';
      const ended   = this.state === 'ended';

      this._startBtn.disabled = running || ended;
      this._stopBtn.disabled  = !running;
      this._resetBtn.disabled = false;

      // Show/hide session-complete message
      this._endedMsg.hidden = this.state !== 'ended';
    },

    start() {
      if (this.state === 'running') return; // no-op guard
      this.state = 'running';
      this.intervalId = setInterval(() => this.tick(), 1000);
      this.render();
    },

    tick() {
      this.remaining -= 1;
      if (this.remaining <= 0) {
        this.remaining = 0;
        this.state = 'ended';
        clearInterval(this.intervalId);
        this.intervalId = null;
      }
      this.render();
    },

    stop() {
      if (this.state === 'idle' || this.state === 'ended') return; // no-op guard
      this.state = 'paused';
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.render();
    },

    reset() {
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.remaining = this.INITIAL_SECONDS;
      this.state = 'idle';
      this.render();
    },

    init() {
      this._display  = document.getElementById('timer-display');
      this._startBtn = document.getElementById('timer-start');
      this._stopBtn  = document.getElementById('timer-stop');
      this._resetBtn = document.getElementById('timer-reset');
      this._endedMsg = document.getElementById('timer-ended-msg');

      this._startBtn.addEventListener('click', () => this.start());
      this._stopBtn.addEventListener('click',  () => this.stop());
      this._resetBtn.addEventListener('click', () => this.reset());

      this.render();
    },
  };

  const TodoList = {
    tasks: [],
    filter: 'all',   // 'all' | 'active' | 'completed'
    sort: 'date-asc', // 'date-asc' | 'date-desc' | 'name-asc' | 'name-desc'

    init() {
      this.tasks = StorageManager.loadTasks();
      this.render();

      const form = document.getElementById('todo-form');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('todo-input');
        this.addTask(input.value);
        input.value = '';
      });

      const filterSelect = document.getElementById('task-filter');
      if (filterSelect) {
        filterSelect.addEventListener('change', () => {
          this.filter = filterSelect.value;
          this.render();
        });
      }

      const sortSelect = document.getElementById('task-sort');
      if (sortSelect) {
        sortSelect.addEventListener('change', () => {
          this.sort = sortSelect.value;
          this.render();
        });
      }
    },

    addTask(text) {
      const trimmed = text.trim();
      if (!trimmed) {
        document.getElementById('todo-input').focus();
        return;
      }
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
      this.tasks.push({ id, text: trimmed, completed: false, createdAt: Date.now() });
      StorageManager.saveTasks(this.tasks);
      this.render();
    },

    editTask(id, text) {
      const trimmed = text.trim();
      const task = this.tasks.find((t) => t.id === id);
      if (!task) return;

      if (!trimmed) {
        // Empty input — revert the <li> to display mode with original text, no storage write
        const li = document.querySelector(`#task-list [data-id="${id}"]`);
        if (li) {
          li.removeAttribute('data-editing');
          this._renderTaskDisplay(li, task);
        }
        return;
      }

      task.text = trimmed;
      StorageManager.saveTasks(this.tasks);
      this.render();
    },

    /** Switch an existing <li> into edit mode (inline). */
    _enterEditMode(li, task) {
      li.setAttribute('data-editing', 'true');

      // Remove existing children except toggle and delete buttons
      const toggleBtn = li.querySelector('.task-toggle');
      const deleteBtn = li.querySelector('.task-delete');
      li.innerHTML = '';

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'task-edit-input';
      input.value = task.text;
      input.setAttribute('aria-label', 'Edit task text');

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'task-save';
      saveBtn.textContent = 'Save';
      saveBtn.setAttribute('aria-label', 'Save task');

      const commitEdit = () => {
        this.editTask(task.id, input.value);
      };

      const cancelEdit = () => {
        li.removeAttribute('data-editing');
        this._renderTaskDisplay(li, task);
      };

      saveBtn.addEventListener('click', commitEdit);

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commitEdit();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          cancelEdit();
        }
      });

      li.appendChild(input);
      li.appendChild(saveBtn);
      if (toggleBtn) li.appendChild(toggleBtn);
      if (deleteBtn) li.appendChild(deleteBtn);

      input.focus();
      input.select();
    },

    /** Restore an <li> to display mode (used on cancel or empty-edit revert). */
    _renderTaskDisplay(li, task) {
      const toggleBtn = li.querySelector('.task-toggle');
      const deleteBtn = li.querySelector('.task-delete');
      li.innerHTML = '';

      const span = document.createElement('span');
      span.className = 'task-text';
      span.textContent = task.text;

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'task-edit';
      editBtn.textContent = 'Edit';
      editBtn.setAttribute('aria-label', 'Edit task');
      editBtn.addEventListener('click', () => this._enterEditMode(li, task));

      li.appendChild(span);
      if (toggleBtn) li.appendChild(toggleBtn);
      li.appendChild(editBtn);
      if (deleteBtn) li.appendChild(deleteBtn);
    },

    deleteTask(id) {
      this.tasks = this.tasks.filter((t) => t.id !== id);
      StorageManager.saveTasks(this.tasks);
      this.render();
    },

    toggleTask(id) {
      const task = this.tasks.find((t) => t.id === id);
      if (!task) return;
      task.completed = !task.completed;
      StorageManager.saveTasks(this.tasks);
      this.render();
    },

    renderTask(task) {
      const li = document.createElement('li');
      li.setAttribute('data-id', task.id);
      if (task.completed) {
        li.classList.add('completed');
      }

      const span = document.createElement('span');
      span.className = 'task-text';
      span.textContent = task.text;

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'task-toggle';
      toggleBtn.textContent = '✓';
      toggleBtn.setAttribute('aria-label', task.completed ? 'Mark incomplete' : 'Mark complete');
      toggleBtn.addEventListener('click', () => this.toggleTask(task.id));

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'task-edit';
      editBtn.textContent = 'Edit';
      editBtn.setAttribute('aria-label', 'Edit task');
      // Enter edit mode inline — do not call editTask directly
      editBtn.addEventListener('click', () => this._enterEditMode(li, task));

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'task-delete';
      deleteBtn.textContent = 'Delete';
      deleteBtn.setAttribute('aria-label', 'Delete task');
      deleteBtn.addEventListener('click', () => this.deleteTask(task.id));

      li.appendChild(span);
      li.appendChild(toggleBtn);
      li.appendChild(editBtn);
      li.appendChild(deleteBtn);

      return li;
    },

    render() {
      const list = document.getElementById('task-list');
      const empty = document.getElementById('todo-empty');

      // Filter
      let visible = this.tasks.filter((t) => {
        if (this.filter === 'active') return !t.completed;
        if (this.filter === 'completed') return t.completed;
        return true;
      });

      // Sort
      visible = visible.slice().sort((a, b) => {
        switch (this.sort) {
          case 'date-desc':
            return (b.createdAt || 0) - (a.createdAt || 0);
          case 'name-asc':
            return a.text.localeCompare(b.text);
          case 'name-desc':
            return b.text.localeCompare(a.text);
          case 'date-asc':
          default:
            return (a.createdAt || 0) - (b.createdAt || 0);
        }
      });

      list.innerHTML = '';
      visible.forEach((task) => {
        list.appendChild(this.renderTask(task));
      });

      empty.hidden = visible.length > 0;
    },
  };

  const QuickLinks = {
    links: [],

    // DOM refs
    _form: null,
    _labelInput: null,
    _urlInput: null,
    _error: null,
    _list: null,
    _empty: null,

    isValidUrl(url) {
      return /^https?:\/\//i.test(url);
    },

    init() {
      this.links = StorageManager.loadLinks();

      this._form       = document.getElementById('links-form');
      this._labelInput = document.getElementById('link-label');
      this._urlInput   = document.getElementById('link-url');
      this._error      = document.getElementById('links-error');
      this._list       = document.getElementById('links-list');
      this._empty      = document.getElementById('links-empty');

      this._form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.addLink(this._labelInput.value, this._urlInput.value);
      });

      this.render();
    },

    addLink(label, url) {
      const trimmedLabel = label.trim();
      const trimmedUrl   = url.trim();

      if (!trimmedLabel) {
        this._error.textContent = 'Please enter a label.';
        this._error.hidden = false;
        return;
      }

      if (!trimmedUrl) {
        this._error.textContent = 'Please enter a URL.';
        this._error.hidden = false;
        return;
      }

      if (!this.isValidUrl(trimmedUrl)) {
        this._error.textContent = 'URL must start with http:// or https://';
        this._error.hidden = false;
        return;
      }

      const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
      this.links.push({ id, label: trimmedLabel, url: trimmedUrl });

      this._error.textContent = '';
      this._error.hidden = true;

      this._labelInput.value = '';
      this._urlInput.value   = '';

      StorageManager.saveLinks(this.links);
      this.render();
    },

    deleteLink(id) {
      this.links = this.links.filter((l) => l.id !== id);
      StorageManager.saveLinks(this.links);
      this.render();
    },

    renderLink(link) {
      const li = document.createElement('li');
      li.setAttribute('data-id', link.id);

      const a = document.createElement('a');
      a.href = link.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = link.label;

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'link-delete';
      deleteBtn.textContent = 'Delete';
      deleteBtn.setAttribute('aria-label', `Delete link: ${link.label}`);
      deleteBtn.addEventListener('click', () => this.deleteLink(link.id));

      li.appendChild(a);
      li.appendChild(deleteBtn);

      return li;
    },

    render() {
      this._list.innerHTML = '';
      this.links.forEach((link) => {
        this._list.appendChild(this.renderLink(link));
      });
      this._empty.hidden = this.links.length > 0;
    },
  };

  const ThemeManager = {
    THEME_KEY: 'tld_theme',
    theme: 'light',
    _btn: null,

    loadTheme() {
      try {
        const stored = localStorage.getItem(this.THEME_KEY);
        if (stored === 'dark') return 'dark';
        if (stored === 'light') return 'light';
        // null (absent) or corrupt data — fall through to OS preference
      } catch (e) {
        // localStorage unavailable — fall through to OS preference
      }
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    },

    saveTheme(theme) {
      try {
        localStorage.setItem(this.THEME_KEY, theme);
      } catch (e) {
        // silently swallow storage errors
      }
    },

    applyTheme(theme) {
      this.theme = theme;
      if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
      if (this._btn) {
        this._btn.textContent = theme === 'dark' ? '☀️' : '🌙';
        this._btn.setAttribute(
          'aria-label',
          theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
        );
      }
    },
    toggle() {
      const newTheme = this.theme === 'dark' ? 'light' : 'dark';
      this.applyTheme(newTheme);
      this.saveTheme(newTheme);
    },

    init() {
      const initialTheme = this.loadTheme();
      this._btn = document.getElementById('theme-toggle');
      this.applyTheme(initialTheme);
      this._btn.addEventListener('click', () => this.toggle());
    },
  };

  return function init() {
    ClockWidget.init();
    FocusTimer.init();
    TodoList.init();
    QuickLinks.init();
    ThemeManager.init();
  };
})());
