# Implementation Plan: To-Do Life Dashboard

## Overview

Build a single-page dashboard with four widgets (clock/greeting, focus timer, to-do list, quick links) using plain HTML, CSS, and Vanilla JavaScript. All state is persisted to `localStorage`. The app is delivered as three files: `index.html`, `css/style.css`, and `js/app.js`.

## Tasks

- [x] 1. Set up project file structure and HTML skeleton
  - Replace the existing `index.html` with the dashboard markup defined in the design document
  - Create `css/style.css` (move/replace the existing `style.css` at the root — the final file must live at `css/style.css`)
  - Create `js/app.js` as an empty file with a `DOMContentLoaded` listener wrapping an IIFE
  - Verify the page loads in the browser with no console errors and the four `<section>` elements are present
  - _Requirements: 10.2, 10.3_

- [x] 2. Implement StorageManager
  - [x] 2.1 Write the `StorageManager` object in `js/app.js`
    - Implement `loadTasks()` — `localStorage.getItem(TASKS_KEY)`, parse JSON, return `[]` on `null` or parse error (wrap in `try/catch`)
    - Implement `saveTasks(tasks)` — `JSON.stringify` then `localStorage.setItem`, wrap in `try/catch`
    - Implement `loadLinks()` and `saveLinks(links)` with the same pattern using `LINKS_KEY`
    - Use storage keys `tld_tasks` and `tld_links`
    - _Requirements: 6.3, 9.3_

  - [ ]* 2.2 Write property test for task persistence round-trip (Property 10)
    - **Property 10: Task persistence round-trip**
    - For any array of task objects, `saveTasks` followed by `loadTasks` SHALL return a deeply equal array
    - **Validates: Requirements 6.3, 6.4, 3.5, 4.5, 5.4**

  - [ ]* 2.3 Write property test for link persistence round-trip (Property 14)
    - **Property 14: Link persistence round-trip**
    - For any array of link objects, `saveLinks` followed by `loadLinks` SHALL return a deeply equal array
    - **Validates: Requirements 9.3, 9.4, 7.6, 8.3**

- [x] 3. Implement ClockWidget
  - [x] 3.1 Write the `ClockWidget` object in `js/app.js`
    - Implement `getGreeting(hour)` as a pure function: `5–11` → "Good morning", `12–17` → "Good afternoon", `0–4` and `18–23` → "Good evening"
    - Implement `tick()` — reads `new Date()`, formats HH:MM:SS time string, formats human-readable date string (e.g., "Monday, July 14, 2025"), calls `getGreeting`, updates `#greeting`, `#clock-time`, and `#clock-date` DOM nodes
    - Implement `init()` — queries DOM refs, calls `tick()` immediately, then starts a `setInterval` every 1000 ms
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [ ]* 3.2 Write property test for greeting correctness (Property 1)
    - **Property 1: Greeting correctness for all hours**
    - For any integer hour in 0–23, `getGreeting(hour)` SHALL return exactly one of the three greeting strings with the correct mapping
    - **Validates: Requirements 1.3, 1.4, 1.5**

- [x] 4. Checkpoint — Verify clock widget
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement FocusTimer
  - [x] 5.1 Write the `FocusTimer` object in `js/app.js`
    - Implement `formatTime(seconds)` as a pure function returning a zero-padded `MM:SS` string
    - Implement `render()` — updates `#timer-display` with `formatTime(remaining)`, sets `disabled` on start/stop/reset buttons per state rules, shows/hides `#timer-ended-msg`
    - Implement `start()` — guard: no-op if `state === 'running'`; set `state = 'running'`, start `setInterval` calling `tick()` every 1000 ms, call `render()`
    - Implement `tick()` — decrement `remaining`; if `remaining <= 0` set `state = 'ended'`, clear interval, call `render()`; otherwise call `render()`
    - Implement `stop()` — guard: no-op if `state` is `idle` or `ended`; set `state = 'paused'`, clear interval, call `render()`
    - Implement `reset()` — always clear interval, set `remaining = INITIAL_SECONDS`, set `state = 'idle'`, call `render()`
    - Implement `init()` — query DOM refs, attach click listeners to `#timer-start`, `#timer-stop`, `#timer-reset`, call `render()`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8_

  - [ ]* 5.2 Write property test for timer display format round-trip (Property 2)
    - **Property 2: Timer display format round-trip**
    - For any integer seconds in 0–1500, `formatTime(seconds)` SHALL return a `MM:SS` string that parses back to the original value
    - **Validates: Requirements 2.8**

  - [ ]* 5.3 Write property test for timer reset restores initial state (Property 3)
    - **Property 3: Timer reset always restores initial state**
    - For any timer state, calling `reset()` SHALL set `remaining` to 1500, `state` to `'idle'`, and clear any active interval
    - **Validates: Requirements 2.4**

  - [ ]* 5.4 Write property test for timer button states (Property 4)
    - **Property 4: Timer button states match timer state**
    - For any timer state, the enable/disable configuration of start/stop/reset buttons SHALL match the rules in the design
    - **Validates: Requirements 2.6, 2.7**

- [x] 6. Checkpoint — Verify focus timer
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implement TodoList — add and display
  - [x] 7.1 Write the `TodoList` object skeleton and `addTask` / `render` / `renderTask` in `js/app.js`
    - Define `tasks` array; implement `init()` — load from `StorageManager`, call `render()`
    - Implement `addTask(text)` — trim input; if empty, retain focus on `#todo-input` and return; otherwise push `{ id, text, completed: false }` (use the ID generation pattern from the design), call `StorageManager.saveTasks`, call `render()`
    - Implement `renderTask(task)` — returns an `<li>` element containing: description text, a completion toggle `<button>`, an edit `<button>`, and a delete `<button>`; apply a CSS class for completed tasks
    - Implement `render()` — clear `#task-list`, append `renderTask` for each task, toggle `#todo-empty` visibility
    - Attach `submit` listener on `#todo-form` in `init()`
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [ ]* 7.2 Write property test for task add (Property 5)
    - **Property 5: Task add — valid input grows list, invalid input rejected**
    - Valid non-whitespace text SHALL increase `tasks.length` by 1 with `completed === false`; whitespace-only SHALL leave array unchanged
    - **Validates: Requirements 3.2, 3.3**

  - [ ]* 7.3 Write property test for task render controls (Property 6)
    - **Property 6: Task render contains all required controls**
    - For any task object, `renderTask(task)` SHALL produce a DOM element containing description text, toggle, edit, and delete controls
    - **Validates: Requirements 3.4**

- [x] 8. Implement TodoList — edit tasks
  - [x] 8.1 Add `editTask` to `TodoList` in `js/app.js`
    - Implement `editTask(id, text)` — trim text; if empty, revert `<li>` to display mode with original text (no storage write); otherwise update `tasks` array, call `StorageManager.saveTasks`, call `render()`
    - In `renderTask`, wire the edit button to switch the `<li>` to edit mode: replace description text with a pre-populated `<input>`, add a save button; handle Enter key and Escape key on the input (Escape reverts without saving)
    - Track edit mode via `data-editing` attribute on the `<li>` (not in the data model)
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [ ]* 8.2 Write property test for task edit (Property 7)
    - **Property 7: Task edit — valid input updates text, whitespace discards change**
    - Valid text SHALL update `task.text`; whitespace-only SHALL leave `task.text` equal to its original value
    - **Validates: Requirements 4.2, 4.3**

- [x] 9. Implement TodoList — complete and delete tasks
  - [x] 9.1 Add `toggleTask` and `deleteTask` to `TodoList` in `js/app.js`
    - Implement `toggleTask(id)` — flip `task.completed`, call `StorageManager.saveTasks`, call `render()`
    - Implement `deleteTask(id)` — filter out the task by id, call `StorageManager.saveTasks`, call `render()`
    - Wire toggle and delete buttons in `renderTask`
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [ ]* 9.2 Write property test for toggle completion involution (Property 8)
    - **Property 8: Toggle completion is an involution**
    - Toggling a task's completion state twice SHALL return it to its original `completed` value
    - **Validates: Requirements 5.1, 5.2**

  - [ ]* 9.3 Write property test for delete removes task (Property 9)
    - **Property 9: Delete removes task from list**
    - For any list with at least one task, `deleteTask(id)` SHALL produce a list containing no task with that id
    - **Validates: Requirements 5.3**

- [x] 10. Checkpoint — Verify to-do list
  - Ensure all tests pass, ask the user if questions arise.

- [x] 11. Implement QuickLinks — add and display
  - [x] 11.1 Write the `QuickLinks` object with `addLink` / `render` / `renderLink` / `isValidUrl` in `js/app.js`
    - Implement `isValidUrl(url)` as a pure function — returns `true` if the string starts with `http://` or `https://` (case-insensitive)
    - Define `links` array; implement `init()` — load from `StorageManager`, call `render()`
    - Implement `addLink(label, url)` — trim both fields; if label is empty show error in `#links-error`; if url is empty or fails `isValidUrl` show appropriate error in `#links-error`; on valid input push `{ id, label, url }`, clear error, call `StorageManager.saveLinks`, call `render()`
    - Implement `renderLink(link)` — returns an `<li>` containing an `<a href="{url}" target="_blank">` with the label text, and a delete `<button>`
    - Implement `render()` — clear `#links-list`, append `renderLink` for each link, toggle `#links-empty` visibility
    - Attach `submit` listener on `#links-form` in `init()`
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

  - [ ]* 11.2 Write property test for link add (Property 11)
    - **Property 11: Link add — valid input grows list, invalid input rejected**
    - Valid label + valid URL SHALL increase `links.length` by 1; empty label, empty URL, or invalid URL SHALL leave array unchanged
    - **Validates: Requirements 7.2, 7.3, 7.4**

  - [ ]* 11.3 Write property test for link render controls (Property 12)
    - **Property 12: Link render contains delete control**
    - For any link object, `renderLink(link)` SHALL produce a DOM element containing a delete control and an `<a>` with `href === link.url` and `target="_blank"`
    - **Validates: Requirements 7.5, 8.1**

- [x] 12. Implement QuickLinks — delete links
  - [x] 12.1 Add `deleteLink` to `QuickLinks` in `js/app.js`
    - Implement `deleteLink(id)` — filter out the link by id, call `StorageManager.saveLinks`, call `render()`
    - Wire delete button in `renderLink`
    - _Requirements: 8.1, 8.2, 8.3_

  - [ ]* 12.2 Write property test for delete removes link (Property 13)
    - **Property 13: Delete removes link from list**
    - For any list with at least one link, `deleteLink(id)` SHALL produce a list containing no link with that id
    - **Validates: Requirements 8.2**

- [x] 13. Checkpoint — Verify quick links
  - Ensure all tests pass, ask the user if questions arise.

- [x] 14. Implement CSS layout and visual design
  - [x] 14.1 Write the full `css/style.css` stylesheet
    - CSS reset (`box-sizing`, `margin`, `padding`)
    - `<header>` with `<h1>` — sticky or static, clean typography
    - `.dashboard-grid` — CSS Grid, `grid-template-columns: 1fr 1fr`, `gap: 1.5rem`, `max-width: 1280px`, centred
    - `@media (max-width: 767px)` — `grid-template-columns: 1fr` (single column)
    - Each `<section>` as a card: white background, `border-radius`, `box-shadow`, `padding`
    - Clock widget: large time display, muted date, prominent greeting
    - Timer: large `<output>` display, button group with clear enabled/disabled states
    - To-do list: form row, task `<li>` items with strikethrough for completed tasks, empty-state paragraph
    - Quick links: form row, link `<li>` items as styled anchor buttons with delete control, error paragraph, empty-state paragraph
    - Consistent typographic hierarchy (headings vs body text)
    - _Requirements: 10.1, 10.4, 10.5_

- [x] 15. Wire all widgets together and finalise `js/app.js`
  - [x] 15.1 Call `init()` on all four widget objects inside the `DOMContentLoaded` listener
    - Ensure `StorageManager`, `ClockWidget`, `FocusTimer`, `TodoList`, and `QuickLinks` are all defined before the `DOMContentLoaded` callback
    - Verify no global variables leak outside the IIFE
    - _Requirements: 10.2, 11.3_

- [x] 16. Final checkpoint — Full integration verification
  - Ensure all tests pass, ask the user if questions arise.
  - Open `index.html` directly in Chrome, Firefox, Edge, and Safari (file:// or local server) and verify all four widgets render and function correctly
  - Resize viewport below 768 px and confirm single-column layout
  - Add tasks and links, reload the page, confirm data persists
  - _Requirements: 11.1, 11.2, 11.3, 11.4_

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation after each major widget
- Property tests validate universal correctness properties (Properties 1–14 from the design document)
- No test framework setup is required per NFR-1; property tests are optional sub-tasks
- The existing `style.css` at the project root is a placeholder — the final stylesheet must be at `css/style.css` as required by the design
