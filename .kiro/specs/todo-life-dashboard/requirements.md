# Requirements Document

## Introduction

The To-Do List Life Dashboard is a client-side web application that helps users organize their day from a single browser page. It combines four core widgets — a live clock/greeting, a Pomodoro-style focus timer, a persistent to-do list, and a quick-links panel — all built with plain HTML, CSS, and Vanilla JavaScript. All user data is stored in the browser's Local Storage; no backend or build step is required.

---

## Glossary

- **Dashboard**: The single-page web application described in this document.
- **Clock_Widget**: The UI component that displays the current time, date, and greeting message.
- **Greeting**: A time-sensitive salutation ("Good morning", "Good afternoon", "Good evening") shown alongside the current time and date.
- **Focus_Timer**: The UI component that implements a 25-minute countdown timer.
- **Todo_List**: The UI component that manages the collection of tasks.
- **Task**: A single to-do item that has a text description and a completion state.
- **Quick_Links**: The UI component that displays user-defined shortcut buttons to external URLs.
- **Link**: A user-defined record consisting of a label and a URL stored in Quick_Links.
- **Local_Storage**: The browser's `localStorage` API used for all client-side persistence.
- **Storage_Manager**: The JavaScript module responsible for reading and writing data to Local_Storage.

---

## Requirements

### Requirement 1: Live Clock and Greeting

**User Story:** As a user, I want to see the current time, date, and a contextual greeting when I open the Dashboard, so that I am immediately oriented to the time of day.

#### Acceptance Criteria

1. THE Clock_Widget SHALL display the current time in HH:MM:SS format, updated every second.
2. THE Clock_Widget SHALL display the current date in a human-readable format (e.g., "Monday, July 14, 2025").
3. WHEN the local hour is between 05:00 and 11:59, THE Clock_Widget SHALL display the Greeting "Good morning".
4. WHEN the local hour is between 12:00 and 17:59, THE Clock_Widget SHALL display the Greeting "Good afternoon".
5. WHEN the local hour is between 18:00 and 04:59, THE Clock_Widget SHALL display the Greeting "Good evening".
6. THE Clock_Widget SHALL update the Greeting automatically without requiring a page reload when the hour boundary is crossed.

---

### Requirement 2: Focus Timer

**User Story:** As a user, I want a 25-minute countdown timer with start, stop, and reset controls, so that I can use the Pomodoro technique to stay focused.

#### Acceptance Criteria

1. THE Focus_Timer SHALL initialise with a countdown value of 25 minutes (1500 seconds).
2. WHEN the user activates the start control, THE Focus_Timer SHALL begin counting down one second per second.
3. WHEN the user activates the stop control, THE Focus_Timer SHALL pause the countdown at the current remaining time.
4. WHEN the user activates the reset control, THE Focus_Timer SHALL restore the countdown value to 25 minutes and stop any active countdown.
5. WHEN the countdown reaches zero, THE Focus_Timer SHALL stop automatically and display a visual indication that the session has ended.
6. WHILE the countdown is active, THE Focus_Timer SHALL disable the start control and enable the stop and reset controls.
7. WHILE the countdown is paused or stopped, THE Focus_Timer SHALL enable the start control and disable the stop control.
8. THE Focus_Timer SHALL display the remaining time in MM:SS format at all times.

---

### Requirement 3: To-Do List — Add and Display Tasks

**User Story:** As a user, I want to add tasks to a list and see them displayed, so that I can track what I need to do today.

#### Acceptance Criteria

1. THE Todo_List SHALL provide a text input field and an "Add" control for creating new Tasks.
2. WHEN the user submits a non-empty task description via the Add control or the Enter key, THE Todo_List SHALL append the new Task to the list with a completion state of incomplete.
3. IF the user attempts to submit an empty or whitespace-only task description, THEN THE Todo_List SHALL reject the submission and retain focus on the input field.
4. THE Todo_List SHALL display each Task with its description text, a completion toggle control, an edit control, and a delete control.
5. THE Storage_Manager SHALL persist all Tasks to Local_Storage after every add operation so that Tasks survive a page reload.

---

### Requirement 4: To-Do List — Edit Tasks

**User Story:** As a user, I want to edit the text of an existing task, so that I can correct mistakes or update task details.

#### Acceptance Criteria

1. WHEN the user activates the edit control for a Task, THE Todo_List SHALL replace the Task's display text with an editable input field pre-populated with the current description.
2. WHEN the user confirms the edit (via Enter key or a save control), THE Todo_List SHALL update the Task description with the new non-empty text and return to display mode.
3. IF the user confirms an edit with empty or whitespace-only text, THEN THE Todo_List SHALL discard the change and return the Task to display mode with the original description.
4. WHEN the user cancels the edit (via Escape key), THE Todo_List SHALL discard the change and return the Task to display mode with the original description.
5. THE Storage_Manager SHALL persist the updated Task to Local_Storage after every successful edit operation.

---

### Requirement 5: To-Do List — Complete and Delete Tasks

**User Story:** As a user, I want to mark tasks as done and delete tasks I no longer need, so that I can maintain an accurate and clean task list.

#### Acceptance Criteria

1. WHEN the user activates the completion toggle for an incomplete Task, THE Todo_List SHALL mark the Task as complete and apply a visual distinction (e.g., strikethrough text).
2. WHEN the user activates the completion toggle for a complete Task, THE Todo_List SHALL mark the Task as incomplete and remove the visual distinction.
3. WHEN the user activates the delete control for a Task, THE Todo_List SHALL remove the Task from the list permanently.
4. THE Storage_Manager SHALL persist the updated task collection to Local_Storage after every complete, incomplete, or delete operation.

---

### Requirement 6: To-Do List — Persistence Across Sessions

**User Story:** As a user, I want my tasks to be saved automatically, so that my list is still there when I reopen the Dashboard.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Storage_Manager SHALL read all Tasks from Local_Storage and THE Todo_List SHALL render them in the order they were saved.
2. IF no Tasks are found in Local_Storage on load, THEN THE Todo_List SHALL display an empty state message (e.g., "No tasks yet. Add one above!").
3. THE Storage_Manager SHALL store Tasks as a JSON array in Local_Storage under a fixed key.
4. FOR ALL sequences of add, edit, complete, and delete operations, THE Storage_Manager SHALL ensure that reloading the Dashboard produces a Todo_List identical to the state before reload (round-trip persistence property).

---

### Requirement 7: Quick Links — Add and Display Links

**User Story:** As a user, I want to add shortcut buttons to my favourite websites, so that I can navigate to them quickly from the Dashboard.

#### Acceptance Criteria

1. THE Quick_Links SHALL provide a label input field, a URL input field, and an "Add Link" control for creating new Links.
2. WHEN the user submits a non-empty label and a valid URL via the Add Link control, THE Quick_Links SHALL append a new shortcut button to the panel.
3. IF the user attempts to submit a Link with an empty label or an empty URL, THEN THE Quick_Links SHALL reject the submission and display an inline validation message identifying the missing field.
4. IF the user attempts to submit a URL that does not begin with "http://" or "https://", THEN THE Quick_Links SHALL reject the submission and display an inline validation message indicating the URL format requirement.
5. WHEN the user activates a shortcut button, THE Quick_Links SHALL open the associated URL in a new browser tab.
6. THE Storage_Manager SHALL persist all Links to Local_Storage after every add operation.

---

### Requirement 8: Quick Links — Delete Links

**User Story:** As a user, I want to remove quick links I no longer need, so that the panel stays relevant and uncluttered.

#### Acceptance Criteria

1. THE Quick_Links SHALL display a delete control alongside each shortcut button.
2. WHEN the user activates the delete control for a Link, THE Quick_Links SHALL remove the shortcut button from the panel permanently.
3. THE Storage_Manager SHALL persist the updated Links collection to Local_Storage after every delete operation.

---

### Requirement 9: Quick Links — Persistence Across Sessions

**User Story:** As a user, I want my quick links to be saved automatically, so that my shortcuts are still there when I reopen the Dashboard.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Storage_Manager SHALL read all Links from Local_Storage and THE Quick_Links SHALL render them in the order they were saved.
2. IF no Links are found in Local_Storage on load, THEN THE Quick_Links SHALL display an empty state message (e.g., "No links yet. Add one above!").
3. THE Storage_Manager SHALL store Links as a JSON array in Local_Storage under a fixed key separate from the Tasks key.
4. FOR ALL sequences of add and delete operations, THE Storage_Manager SHALL ensure that reloading the Dashboard produces a Quick_Links panel identical to the state before reload (round-trip persistence property).

---

### Requirement 10: Layout and Visual Design

**User Story:** As a user, I want a clean, readable dashboard layout, so that I can find and use each widget without confusion.

#### Acceptance Criteria

1. THE Dashboard SHALL present all four widgets (Clock_Widget, Focus_Timer, Todo_List, Quick_Links) on a single page without requiring vertical scrolling on a 1280×800 viewport or larger.
2. THE Dashboard SHALL use a single CSS file located at `css/style.css` and a single JavaScript file located at `js/app.js`.
3. THE Dashboard SHALL use semantic HTML elements (e.g., `<header>`, `<main>`, `<section>`, `<button>`) throughout its structure.
4. THE Dashboard SHALL apply a consistent visual hierarchy with clear typographic contrast between headings and body text.
5. WHEN the viewport width is below 768px, THE Dashboard SHALL reflow the widget layout to a single-column arrangement so that all widgets remain usable on mobile screens.

---

### Requirement 11: Browser Compatibility and Performance

**User Story:** As a user, I want the Dashboard to load quickly and work in any modern browser, so that I can use it reliably as my daily start page.

#### Acceptance Criteria

1. THE Dashboard SHALL load and render all widgets within 2 seconds on a standard broadband connection with no external network requests.
2. THE Dashboard SHALL function correctly in the current stable releases of Chrome, Firefox, Edge, and Safari without polyfills or transpilation.
3. THE Dashboard SHALL use only browser-native APIs (DOM, Local_Storage, `setInterval`, `Date`) and require no build tools, package managers, or external dependencies.
4. WHEN the user interacts with any control (add, edit, delete, timer buttons), THE Dashboard SHALL reflect the updated state in the UI within 100ms.
