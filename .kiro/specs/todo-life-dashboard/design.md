# Design Document: To-Do Life Dashboard

## Overview

The To-Do Life Dashboard is a single-page, client-side web application built with plain HTML, CSS, and Vanilla JavaScript. It presents four interactive widgets on one screen: a live clock/greeting, a Pomodoro focus timer, a persistent to-do list, and a quick-links panel. All state is stored in the browser's `localStorage` API; there is no backend, no build step, and no external dependencies.

The application is delivered as three files:

```
index.html       — structure and markup
css/style.css    — all styling
js/app.js        — all behaviour
```

The design prioritises simplicity, correctness, and maintainability. Because there is no module bundler, the JavaScript is organised as a single IIFE (Immediately Invoked Function Expression) with clearly separated logical sections for each widget and the storage layer.

---

## Architecture

The application follows a **widget-per-section** architecture. Each widget owns its own DOM subtree, its own state object in memory, and delegates persistence to a shared `StorageManager` object. There is no global mutable state outside of the widget objects themselves.

```
┌─────────────────────────────────────────────────────────┐
│                        index.html                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ ClockWidget  │  │ FocusTimer   │  │  TodoList    │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│                    ┌──────────────┐                     │
│                    │ QuickLinks   │                     │
│                    └──────────────┘                     │
│                           │                             │
│                    ┌──────────────┐                     │
│                    │StorageManager│                     │
│                    └──────┬───────┘                     │
│                           │                             │
│                    ┌──────▼───────┐                     │
│                    │ localStorage │                     │
│                    └──────────────┘                     │
└─────────────────────────────────────────────────────────┘
```

### Execution Flow

1. The browser parses `index.html` and loads `css/style.css` and `js/app.js`.
2. `js/app.js` wraps everything in a `DOMContentLoaded` listener.
3. Each widget module initialises itself: reads persisted state from `StorageManager`, renders its initial DOM, and attaches event listeners.
4. `ClockWidget` starts a `setInterval` tick every 1 000 ms.
5. `FocusTimer` manages its own `setInterval` tick, started/stopped by user controls.
6. User interactions mutate in-memory state, re-render the relevant DOM fragment, and call `StorageManager` to persist.

---

## Components and Interfaces

### StorageManager

Responsible for all `localStorage` reads and writes. Centralising I/O here makes it easy to swap the storage backend in tests.

```javascript
const StorageManager = {
  TASKS_KEY: 'tld_tasks',
  LINKS_KEY: 'tld_links',

  // Returns parsed array or [] on missing/corrupt data
  loadTasks()  { ... },
  saveTasks(tasks)  { ... },

  loadLinks()  { ... },
  saveLinks(links) { ... },
};
```

- `loadTasks()` / `loadLinks()` — call `localStorage.getItem`, parse JSON, return array. On `null` or `JSON.parse` error, return `[]`.
- `saveTasks(tasks)` / `saveLinks(links)` — call `JSON.stringify` then `localStorage.setItem`.

### ClockWidget

Manages the `<section id="clock-widget">` subtree.

```javascript
const ClockWidget = {
  init()   { /* query DOM refs, start tick */ },
  tick()   { /* update time, date, greeting */ },
  getGreeting(hour) { /* pure function → string */ },
};
```

- `getGreeting(hour)` is a pure function: `0–4` → "Good evening", `5–11` → "Good morning", `12–17` → "Good afternoon", `18–23` → "Good evening".
- `tick()` is called every second via `setInterval`. It reads `new Date()`, formats the time and date strings, calls `getGreeting`, and updates the relevant DOM text nodes.

### FocusTimer

Manages the `<section id="focus-timer">` subtree.

```javascript
const FocusTimer = {
  INITIAL_SECONDS: 1500,
  remaining: 1500,
  intervalId: null,
  state: 'idle', // 'idle' | 'running' | 'paused' | 'ended'

  init()    { /* query DOM refs, render, attach listeners */ },
  start()   { /* set state=running, start interval */ },
  stop()    { /* set state=paused, clear interval */ },
  reset()   { /* set state=idle, remaining=1500, clear interval, render */ },
  tick()    { /* decrement remaining, render, check zero */ },
  render()  { /* update MM:SS display and button states */ },
  formatTime(seconds) { /* pure function → "MM:SS" string */ },
};
```

Button enable/disable rules:
- `running`: start disabled, stop enabled, reset enabled.
- `idle` / `paused`: start enabled, stop disabled, reset enabled.
- `ended`: start disabled, stop disabled, reset enabled.

### TodoList

Manages the `<section id="todo-list">` subtree.

```javascript
const TodoList = {
  tasks: [],   // [{ id, text, completed }]

  init()              { /* load from storage, render */ },
  addTask(text)       { /* validate, push, save, render */ },
  editTask(id, text)  { /* validate, update, save, render */ },
  deleteTask(id)      { /* filter, save, render */ },
  toggleTask(id)      { /* flip completed, save, render */ },
  render()            { /* rebuild task list DOM */ },
  renderTask(task)    { /* returns <li> element */ },
};
```

Each task object:
```javascript
{ id: string, text: string, completed: boolean }
```

`id` is generated with `Date.now().toString(36) + Math.random().toString(36).slice(2)` — a short, collision-resistant string that does not require a library.

Edit mode is tracked per-task via a `data-editing` attribute on the `<li>` element rather than in the task data model, keeping the persisted shape clean.

### QuickLinks

Manages the `<section id="quick-links">` subtree.

```javascript
const QuickLinks = {
  links: [],   // [{ id, label, url }]

  init()             { /* load from storage, render */ },
  addLink(label, url){ /* validate, push, save, render */ },
  deleteLink(id)     { /* filter, save, render */ },
  render()           { /* rebuild links DOM */ },
  isValidUrl(url)    { /* pure function → boolean */ },
};
```

Each link object:
```javascript
{ id: string, label: string, url: string }
```

`isValidUrl(url)` checks that the string starts with `http://` or `https://` (case-insensitive). This is a pure function.

---

## Data Models

### Task

```typescript
interface Task {
  id: string;          // unique identifier
  text: string;        // non-empty task description
  completed: boolean;  // false = incomplete, true = complete
}
```

Stored in `localStorage` under key `tld_tasks` as a JSON array:

```json
[
  { "id": "lx3k9abc", "text": "Buy groceries", "completed": false },
  { "id": "lx3k9def", "text": "Read chapter 3", "completed": true }
]
```

### Link

```typescript
interface Link {
  id: string;    // unique identifier
  label: string; // display text for the button
  url: string;   // must start with http:// or https://
}
```

Stored in `localStorage` under key `tld_links` as a JSON array:

```json
[
  { "id": "lx3k9ghi", "label": "GitHub", "url": "https://github.com" },
  { "id": "lx3k9jkl", "label": "MDN", "url": "https://developer.mozilla.org" }
]
```

### Storage Keys

| Key | Contents |
|---|---|
| `tld_tasks` | JSON array of Task objects |
| `tld_links` | JSON array of Link objects |

The keys are prefixed with `tld_` to avoid collisions with other applications sharing the same origin.

---

## HTML Structure

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Life Dashboard</title>
  <link rel="stylesheet" href="css/style.css" />
</head>
<body>
  <header>
    <h1>Life Dashboard</h1>
  </header>

  <main class="dashboard-grid">

    <section id="clock-widget" aria-label="Clock and greeting">
      <p id="greeting"></p>
      <time id="clock-time"></time>
      <p id="clock-date"></p>
    </section>

    <section id="focus-timer" aria-label="Focus timer">
      <h2>Focus Timer</h2>
      <output id="timer-display">25:00</output>
      <div class="timer-controls">
        <button id="timer-start">Start</button>
        <button id="timer-stop" disabled>Stop</button>
        <button id="timer-reset">Reset</button>
      </div>
      <p id="timer-ended-msg" hidden>Session complete!</p>
    </section>

    <section id="todo-list" aria-label="To-do list">
      <h2>To-Do List</h2>
      <form id="todo-form">
        <input id="todo-input" type="text" placeholder="Add a task…" autocomplete="off" />
        <button type="submit">Add</button>
      </form>
      <ul id="task-list"></ul>
      <p id="todo-empty" hidden>No tasks yet. Add one above!</p>
    </section>

    <section id="quick-links" aria-label="Quick links">
      <h2>Quick Links</h2>
      <form id="links-form">
        <input id="link-label" type="text" placeholder="Label" autocomplete="off" />
        <input id="link-url" type="url" placeholder="https://…" autocomplete="off" />
        <button type="submit">Add Link</button>
      </form>
      <p id="links-error" role="alert" hidden></p>
      <ul id="links-list"></ul>
      <p id="links-empty" hidden>No links yet. Add one above!</p>
    </section>

  </main>

  <script src="js/app.js"></script>
</body>
</html>
```

---

## CSS Layout

The dashboard uses CSS Grid for the four-widget layout.

```css
/* Desktop: 2×2 grid */
.dashboard-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: auto auto;
  gap: 1.5rem;
  padding: 1.5rem;
  max-width: 1280px;
  margin: 0 auto;
}

/* Mobile: single column below 768px */
@media (max-width: 767px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}
```

Each `<section>` is a self-contained card with a white background, border-radius, and subtle box-shadow.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Greeting correctness for all hours

*For any* integer hour in the range 0–23, `ClockWidget.getGreeting(hour)` SHALL return exactly one of "Good morning", "Good afternoon", or "Good evening", with the mapping: 5–11 → "Good morning", 12–17 → "Good afternoon", and all other hours (0–4, 18–23) → "Good evening".

**Validates: Requirements 1.3, 1.4, 1.5**

---

### Property 2: Timer display format round-trip

*For any* integer number of seconds in the range 0–1500, `FocusTimer.formatTime(seconds)` SHALL return a string matching the pattern `MM:SS` where MM is zero-padded minutes and SS is zero-padded seconds, and parsing the output back to total seconds SHALL yield the original input value.

**Validates: Requirements 2.8**

---

### Property 3: Timer reset always restores initial state

*For any* timer state (remaining seconds in [0, 1500], state in {idle, running, paused, ended}), calling `reset()` SHALL set remaining to 1500, set state to idle, and clear any active interval.

**Validates: Requirements 2.4**

---

### Property 4: Timer button states match timer state

*For any* timer state, the enable/disable configuration of the start, stop, and reset buttons SHALL match the rules: running → start disabled, stop enabled, reset enabled; idle or paused → start enabled, stop disabled, reset enabled; ended → start disabled, stop disabled, reset enabled.

**Validates: Requirements 2.6, 2.7**

---

### Property 5: Task add — valid input grows list, invalid input rejected

*For any* task list state: (a) adding a valid (non-whitespace) task description SHALL increase the task array length by exactly one and the new task SHALL have `completed === false`; (b) adding a whitespace-only string SHALL leave the task array unchanged.

**Validates: Requirements 3.2, 3.3**

---

### Property 6: Task render contains all required controls

*For any* task object, the DOM element produced by `TodoList.renderTask(task)` SHALL contain the task's description text, a completion toggle control, an edit control, and a delete control.

**Validates: Requirements 3.4**

---

### Property 7: Task edit — valid input updates text, whitespace discards change

*For any* existing task: (a) confirming an edit with a valid (non-whitespace) string SHALL update the task's text to the new value; (b) confirming an edit with a whitespace-only string SHALL leave the task's text equal to its original value.

**Validates: Requirements 4.2, 4.3**

---

### Property 8: Toggle completion is an involution

*For any* task, toggling its completion state twice SHALL return the task to its original `completed` value (i.e., `toggle(toggle(task)).completed === task.completed`).

**Validates: Requirements 5.1, 5.2**

---

### Property 9: Delete removes task from list

*For any* task list containing at least one task, calling `deleteTask(id)` for a task that exists in the list SHALL produce a list that does not contain any task with that id.

**Validates: Requirements 5.3**

---

### Property 10: Task persistence round-trip

*For any* sequence of add, edit, complete/incomplete, and delete operations on the task list, calling `StorageManager.saveTasks(tasks)` followed by `StorageManager.loadTasks()` SHALL return an array that is deeply equal to the saved array (same tasks, same order, same field values).

**Validates: Requirements 6.3, 6.4, 3.5, 4.5, 5.4**

---

### Property 11: Link add — valid input grows list, invalid input rejected

*For any* links list state: (a) adding a valid label and a URL beginning with `http://` or `https://` SHALL increase the links array length by exactly one; (b) adding an empty label, an empty URL, or a URL that does not begin with `http://` or `https://` SHALL leave the links array unchanged.

**Validates: Requirements 7.2, 7.3, 7.4**

---

### Property 12: Link render contains delete control

*For any* link object, the DOM element produced by `QuickLinks.renderLink(link)` SHALL contain a delete control and an anchor element with `href === link.url` and `target="_blank"`.

**Validates: Requirements 7.5, 8.1**

---

### Property 13: Delete removes link from list

*For any* links list containing at least one link, calling `deleteLink(id)` for a link that exists in the list SHALL produce a list that does not contain any link with that id.

**Validates: Requirements 8.2**

---

### Property 14: Link persistence round-trip

*For any* sequence of add and delete operations on the links list, calling `StorageManager.saveLinks(links)` followed by `StorageManager.loadLinks()` SHALL return an array that is deeply equal to the saved array (same links, same order, same field values).

**Validates: Requirements 9.3, 9.4, 7.6, 8.3**

---

## Error Handling

### Input Validation

- **Empty / whitespace task**: `addTask` and `editTask` trim the input; if the result is empty, the operation is aborted. The input field retains focus.
- **Empty label or URL for a link**: `addLink` checks both fields before mutating state. An inline error message is shown in `#links-error` (role="alert") identifying the missing field.
- **Invalid URL format**: `isValidUrl` rejects strings that do not start with `http://` or `https://`. The same inline error element is used.
- **Edit cancelled via Escape**: The `<li>` reverts to display mode with the original text; no storage write occurs.

### Storage Errors

- `loadTasks` / `loadLinks` wrap `JSON.parse` in a `try/catch`. On any error (corrupt data, `null`), they return `[]` and the widget renders an empty state.
- `saveTasks` / `saveLinks` wrap `localStorage.setItem` in a `try/catch`. If `localStorage` is full or unavailable (e.g., private browsing with storage blocked), the error is silently swallowed — the in-memory state remains correct for the current session. A future enhancement could surface a toast notification.

### Timer Edge Cases

- Calling `start()` while already running is a no-op (guarded by `state === 'running'` check).
- Calling `stop()` while idle/ended is a no-op.
- `reset()` always clears the interval regardless of current state, preventing double-interval bugs.

---

## Testing Strategy

### Unit Tests

Unit tests cover specific examples and edge cases for pure functions and state transitions. Recommended framework: **Jest** (or any test runner that can import a CommonJS/ESM module). Because `js/app.js` is a single file, the pure functions (`getGreeting`, `formatTime`, `isValidUrl`) and the storage-layer logic can be extracted into testable units or tested via a thin wrapper.

Key unit test scenarios:

- `getGreeting` returns correct string for boundary hours (0, 4, 5, 11, 12, 17, 18, 23).
- `formatTime(0)` → `"00:00"`, `formatTime(1500)` → `"25:00"`, `formatTime(65)` → `"01:05"`.
- `isValidUrl` accepts `http://` and `https://` prefixes; rejects `ftp://`, bare domains, empty strings.
- `addTask` with whitespace-only input leaves task array unchanged.
- `editTask` with whitespace-only input leaves task text unchanged.
- `toggleTask` flips `completed` from `false` to `true` and back.
- `StorageManager.loadTasks` returns `[]` when `localStorage` is empty or contains invalid JSON.

### Property-Based Tests

Property-based tests verify universal properties across many generated inputs. Recommended library: **fast-check** (browser-compatible, no build step required for Node-based test runs).

Each property test runs a minimum of **100 iterations**.

| Property | Tag |
|---|---|
| Property 1: Greeting correctness | `Feature: todo-life-dashboard, Property 1: greeting correctness for all hours` |
| Property 2: Timer display format round-trip | `Feature: todo-life-dashboard, Property 2: timer display format round-trip` |
| Property 3: Timer reset always restores initial state | `Feature: todo-life-dashboard, Property 3: timer reset always restores initial state` |
| Property 4: Timer button states match timer state | `Feature: todo-life-dashboard, Property 4: timer button states match timer state` |
| Property 5: Task add — valid grows list, invalid rejected | `Feature: todo-life-dashboard, Property 5: task add valid grows list invalid rejected` |
| Property 6: Task render contains all required controls | `Feature: todo-life-dashboard, Property 6: task render contains all required controls` |
| Property 7: Task edit — valid updates text, whitespace discards | `Feature: todo-life-dashboard, Property 7: task edit valid updates text whitespace discards` |
| Property 8: Toggle completion is an involution | `Feature: todo-life-dashboard, Property 8: toggle completion is an involution` |
| Property 9: Delete removes task from list | `Feature: todo-life-dashboard, Property 9: delete removes task from list` |
| Property 10: Task persistence round-trip | `Feature: todo-life-dashboard, Property 10: task persistence round-trip` |
| Property 11: Link add — valid grows list, invalid rejected | `Feature: todo-life-dashboard, Property 11: link add valid grows list invalid rejected` |
| Property 12: Link render contains delete control | `Feature: todo-life-dashboard, Property 12: link render contains delete control` |
| Property 13: Delete removes link from list | `Feature: todo-life-dashboard, Property 13: delete removes link from list` |
| Property 14: Link persistence round-trip | `Feature: todo-life-dashboard, Property 14: link persistence round-trip` |

### Integration / Manual Tests

Because the application has no backend and runs entirely in the browser, integration testing is done manually or with a browser automation tool (e.g., Playwright):

- Load the page in Chrome, Firefox, Edge, and Safari; verify all four widgets render.
- Add tasks, reload the page, verify tasks persist.
- Add links, reload the page, verify links persist.
- Resize the viewport below 768 px; verify single-column layout.
- Run through a full Pomodoro cycle (or a shortened version) to verify timer reaches zero and shows the ended state.
- Verify the page loads with no network requests (check DevTools Network tab).
