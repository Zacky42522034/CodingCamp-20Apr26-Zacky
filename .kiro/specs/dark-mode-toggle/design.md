# Design Document: Dark Mode Toggle

## Overview

This feature adds a light/dark theme toggle to the To-Do Life Dashboard. The implementation is intentionally minimal: a single `ThemeManager` object is added to the existing IIFE in `js/app.js`, a toggle button is added to the `<header>` in `index.html`, and a `[data-theme="dark"]` CSS block is added to `css/style.css` that overrides the existing `:root` color tokens.

No new dependencies, no build step, and no changes to the existing widget objects are required. Theme application is handled entirely through CSS custom-property overrides scoped to `[data-theme="dark"]` on `<html>`, so all four widgets and the header update simultaneously via the CSS cascade.

The chosen theme is persisted in `localStorage` under the key `tld_theme`. On first visit, the OS-level `prefers-color-scheme` preference is used as the default.

---

## Architecture

The feature follows the same object-literal pattern already used by `StorageManager`, `ClockWidget`, `FocusTimer`, `TodoList`, and `QuickLinks` — all defined inside a single IIFE in `js/app.js`.

```
┌─────────────────────────────────────────────────────────────┐
│  index.html                                                 │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  <header>                                            │   │
│  │    <h1>Life Dashboard</h1>                           │   │
│  │    <button id="theme-toggle" …>🌙</button>  ← NEW   │   │
│  │  </header>                                           │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  js/app.js  (IIFE)                                          │
│                                                             │
│  StorageManager  ← unchanged                               │
│  ClockWidget     ← unchanged                               │
│  FocusTimer      ← unchanged                               │
│  TodoList        ← unchanged                               │
│  QuickLinks      ← unchanged                               │
│  ThemeManager    ← NEW                                     │
│                                                             │
│  init() calls ThemeManager.init() in addition to existing  │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│  css/style.css                                              │
│                                                             │
│  :root { … }              ← existing light tokens          │
│  [data-theme="dark"] { … } ← NEW dark token overrides      │
│  #theme-toggle { … }       ← NEW button styles             │
│  body { transition: … }    ← NEW smooth color transition   │
└─────────────────────────────────────────────────────────────┘

Theme state flow:
  User click → ThemeManager.toggle()
             → ThemeManager.applyTheme(newTheme)
             → document.documentElement.setAttribute / removeAttribute
             → CSS cascade applies [data-theme="dark"] overrides to all elements
             → ThemeManager.saveTheme(newTheme)
             → localStorage.setItem('tld_theme', newTheme)
```

**Key architectural decisions:**

- **CSS-only theme application**: `applyTheme()` only touches `document.documentElement` and the toggle button. No per-widget JavaScript is needed because the CSS cascade propagates the theme change to all descendants automatically.
- **Single source of truth**: `ThemeManager.theme` holds the in-memory active theme. It is always in sync with the DOM attribute and localStorage (except when localStorage is unavailable, in which case in-memory state is authoritative).
- **No flash of wrong theme**: `ThemeManager.init()` is called at `DOMContentLoaded`, which fires before the browser paints interactive content. The `loadTheme()` → `applyTheme()` sequence runs synchronously, so the correct theme is applied before the user sees the page.

---

## Components and Interfaces

### ThemeManager (new object in `js/app.js`)

```javascript
const ThemeManager = {
  THEME_KEY: 'tld_theme',
  theme: 'light',           // in-memory active theme: 'light' | 'dark'
  _btn: null,               // reference to #theme-toggle button

  /**
   * Reads the persisted theme from localStorage.
   * Falls back to prefers-color-scheme, then defaults to 'light'.
   * Returns 'light' or 'dark' — never any other value.
   */
  loadTheme(),

  /**
   * Writes the given theme to localStorage under THEME_KEY.
   * Wrapped in try/catch — storage errors are silently swallowed.
   */
  saveTheme(theme),

  /**
   * Sets or removes data-theme="dark" on document.documentElement.
   * Updates this.theme (in-memory state).
   * Updates the toggle button's aria-label and textContent icon.
   */
  applyTheme(theme),

  /**
   * Flips the active theme between 'light' and 'dark'.
   * Calls applyTheme() then saveTheme().
   */
  toggle(),

  /**
   * Queries #theme-toggle, attaches click listener, calls loadTheme()
   * then applyTheme() to set the initial state.
   */
  init(),
};
```

#### Method specifications

**`loadTheme()`**
1. Calls `localStorage.getItem(this.THEME_KEY)` inside a `try/catch`.
2. If the stored value is exactly `'dark'`, returns `'dark'`.
3. If the stored value is exactly `'light'`, returns `'light'`.
4. If the stored value is `null` (key absent), checks `window.matchMedia('(prefers-color-scheme: dark)').matches`. Returns `'dark'` if true, `'light'` otherwise.
5. If the stored value is anything else (corrupt data), falls through to the `prefers-color-scheme` check as if the key were absent.
6. If `localStorage` throws, catches the error and falls through to the `prefers-color-scheme` check.
7. Always returns either `'light'` or `'dark'`.

**`saveTheme(theme)`**
1. Calls `localStorage.setItem(this.THEME_KEY, theme)` inside a `try/catch`.
2. On error, silently continues — in-memory state is unaffected.

**`applyTheme(theme)`**
1. Sets `this.theme = theme`.
2. If `theme === 'dark'`: calls `document.documentElement.setAttribute('data-theme', 'dark')`.
3. If `theme !== 'dark'`: calls `document.documentElement.removeAttribute('data-theme')`.
4. Updates `this._btn.textContent` to `'🌙'` when dark, `'☀️'` when light.
5. Updates `this._btn.setAttribute('aria-label', ...)` to `'Switch to light mode'` when dark, `'Switch to dark mode'` when light.

**`toggle()`**
1. Computes `newTheme = this.theme === 'dark' ? 'light' : 'dark'`.
2. Calls `this.applyTheme(newTheme)`.
3. Calls `this.saveTheme(newTheme)`.

**`init()`**
1. Calls `this.loadTheme()` to get the initial theme.
2. Queries `document.getElementById('theme-toggle')` and stores the reference in `this._btn`.
3. Calls `this.applyTheme(initialTheme)` to set the DOM and button state.
4. Attaches a `'click'` event listener on `this._btn` that calls `this.toggle()`.

### HTML changes (`index.html`)

Add a `<button>` element inside `<header>`, after the existing `<h1>`:

```html
<header>
  <h1>Life Dashboard</h1>
  <button id="theme-toggle" type="button" aria-label="Switch to dark mode">🌙</button>
</header>
```

- `type="button"` prevents accidental form submission.
- `aria-label` is updated dynamically by `applyTheme()` to always describe the action the button will perform (not the current state).
- The emoji icon (`🌙` / `☀️`) provides a visible indicator of the current theme.

### CSS changes (`css/style.css`)

**1. Header layout** — flex the header to position the button to the right of the h1:

```css
header {
  /* existing properties … */
  display: flex;
  align-items: center;
  justify-content: space-between;
}
```

**2. Toggle button styles** — minimal, icon-only button that fits the header:

```css
#theme-toggle {
  background: none;
  border: 1px solid var(--color-border);
  border-radius: calc(var(--radius) / 2);
  cursor: pointer;
  font-size: 1.25rem;
  line-height: 1;
  padding: 0.375rem 0.5rem;
  color: var(--color-heading);
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

#theme-toggle:hover {
  background-color: var(--color-bg);
}

#theme-toggle:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
```

**3. Smooth color transition on `body`**:

```css
body {
  /* existing properties … */
  transition: background-color 0.2s ease, color 0.2s ease;
}
```

**4. Dark theme token overrides** — a `[data-theme="dark"]` block that overrides only the color tokens. Layout, spacing, and font tokens are unchanged:

```css
[data-theme="dark"] {
  --color-bg:          #0f1117;
  --color-card:        #1a1d27;
  --color-border:      #2d3148;
  --color-shadow:      rgba(0, 0, 0, 0.4);
  --color-shadow-md:   rgba(0, 0, 0, 0.55);
  --color-text:        #e2e8f0;
  --color-heading:     #f1f5f9;
  --color-muted:       #94a3b8;
  --color-disabled-bg: #2d3148;
  --color-disabled-fg: #64748b;

  /* Primary, danger, and success colors work on both themes — unchanged */
}
```

**5. Hard-coded color overrides** — several rules in the existing stylesheet use hard-coded hex values instead of tokens. These need explicit dark overrides:

```css
/* Form inputs */
[data-theme="dark"] form input[type="text"],
[data-theme="dark"] form input[type="url"] {
  background-color: var(--color-card);
}

/* Task list items */
[data-theme="dark"] #task-list li {
  background-color: var(--color-card);
}

[data-theme="dark"] #task-list li:hover {
  background-color: #22263a;
}

/* Inline edit input */
[data-theme="dark"] .task-edit-input {
  background-color: var(--color-card);
  color: var(--color-text);
}

/* Quick links list items */
[data-theme="dark"] #links-list li {
  background-color: var(--color-card);
}

[data-theme="dark"] #links-list li:hover {
  background-color: #22263a;
}

/* Timer reset button hover (hard-coded #c8cdd2) */
[data-theme="dark"] #timer-reset:hover:not(:disabled) {
  background-color: #3a3f5c;
}
```

---

## Data Models

### Theme value

The theme is represented as a plain string with exactly two valid values:

```
type Theme = 'light' | 'dark'
```

### localStorage entry

| Key | Type | Valid values | Default |
|-----|------|-------------|---------|
| `tld_theme` | `string` | `'light'`, `'dark'` | absent (first visit) |

Any value other than `'light'` or `'dark'` stored under `tld_theme` is treated as absent — `loadTheme()` falls through to the `prefers-color-scheme` check.

### In-memory state

`ThemeManager.theme` holds the current active theme as a `'light'` or `'dark'` string. It is always set by `applyTheme()` before any DOM or storage writes, so it is the authoritative in-memory source of truth.

### DOM state

The active theme is reflected in the DOM via a single attribute on `<html>`:

| Theme | DOM state |
|-------|-----------|
| `'light'` | `<html>` has no `data-theme` attribute |
| `'dark'` | `<html data-theme="dark">` |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: applyTheme sets correct DOM state for any theme value

*For any* theme value in `{'light', 'dark'}`, calling `applyTheme(theme)` SHALL result in `document.documentElement` having `data-theme="dark"` set if and only if `theme === 'dark'`, AND the toggle button's `aria-label` SHALL reference the opposite theme (i.e., `'Switch to light mode'` when dark, `'Switch to dark mode'` when light).

**Validates: Requirements 1.4, 2.1, 2.4**

### Property 2: loadTheme always returns a valid theme value

*For any* state of `localStorage` — including `null` (key absent), a valid `'light'` or `'dark'` value, corrupt/arbitrary string data, or a thrown storage error — `loadTheme()` SHALL return exactly `'light'` or `'dark'` and never any other value.

**Validates: Requirements 3.3, 3.4, 4.1, 4.2, 4.3**

### Property 3: toggle is an involution

*For any* initial active theme, calling `toggle()` twice in succession SHALL restore `ThemeManager.theme`, `document.documentElement`'s `data-theme` attribute, and the toggle button's `aria-label` to their original values.

**Validates: Requirements 2.1, 2.4, 3.1, 3.2**

---

## Error Handling

### localStorage unavailability

Both `saveTheme()` and `loadTheme()` wrap all `localStorage` calls in `try/catch` blocks. This matches the pattern already used by `StorageManager.saveTasks()` and `StorageManager.loadLinks()`.

- **Read failure** (`loadTheme`): Falls through to `prefers-color-scheme` detection, then defaults to `'light'`. The dashboard renders with a valid theme.
- **Write failure** (`saveTheme`): The error is silently swallowed. The in-memory `ThemeManager.theme` remains correct; the preference simply won't survive a page reload.

### Missing DOM element

`ThemeManager.init()` queries `#theme-toggle` after `DOMContentLoaded`. Since the button is a static element in `index.html`, it will always be present when `init()` runs. No defensive null-check is strictly required, but `applyTheme()` should guard against `this._btn` being `null` to avoid errors if the button is ever accidentally removed:

```javascript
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
```

### Corrupt localStorage data

If `localStorage.getItem('tld_theme')` returns a value that is neither `'light'` nor `'dark'` (e.g., `'null'`, `'undefined'`, or any other string), `loadTheme()` treats it as absent and falls through to the `prefers-color-scheme` check. This prevents corrupt data from causing an invalid theme state.

---

## Testing Strategy

### Unit tests (example-based)

Unit tests cover specific behaviors and edge cases that are not addressed by property tests:

- **Structural**: `#theme-toggle` button exists inside `<header>` in the rendered HTML.
- **Initialization — localStorage present**: When `tld_theme = 'dark'` is in localStorage, `init()` applies the dark theme on load.
- **Initialization — OS preference dark**: When localStorage is empty and `prefers-color-scheme: dark` matches, `init()` applies the dark theme.
- **Initialization — OS preference light / undetermined**: When localStorage is empty and `prefers-color-scheme: dark` does not match, `init()` applies the light theme.
- **localStorage error on read**: When `localStorage.getItem` throws, `loadTheme()` returns a valid theme without crashing.
- **localStorage error on write**: When `localStorage.setItem` throws, `saveTheme()` does not crash and in-memory state is unchanged.
- **No page reload on toggle**: Calling `toggle()` does not change `window.location`.

### Property-based tests

Property-based testing is appropriate for this feature because `ThemeManager`'s logic functions (`applyTheme`, `loadTheme`, `toggle`) are pure or near-pure with respect to their inputs and have universal properties that hold across all valid input values.

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript property-based testing library).

**Configuration**: Each property test runs a minimum of **100 iterations**.

**Tag format**: `// Feature: dark-mode-toggle, Property {N}: {property_text}`

#### Property test 1 — applyTheme sets correct DOM state

```
// Feature: dark-mode-toggle, Property 1: applyTheme sets correct DOM state for any theme value
fc.assert(
  fc.property(fc.constantFrom('light', 'dark'), (theme) => {
    ThemeManager.applyTheme(theme);
    const hasDarkAttr = document.documentElement.getAttribute('data-theme') === 'dark';
    const expectedAttr = theme === 'dark';
    const expectedLabel = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    return hasDarkAttr === expectedAttr
      && ThemeManager._btn.getAttribute('aria-label') === expectedLabel;
  }),
  { numRuns: 100 }
);
```

#### Property test 2 — loadTheme always returns a valid theme value

```
// Feature: dark-mode-toggle, Property 2: loadTheme always returns a valid theme value
fc.assert(
  fc.property(
    fc.oneof(
      fc.constant(null),           // key absent
      fc.constant('light'),        // valid
      fc.constant('dark'),         // valid
      fc.string()                  // arbitrary/corrupt data
    ),
    (storedValue) => {
      if (storedValue === null) {
        localStorage.removeItem('tld_theme');
      } else {
        localStorage.setItem('tld_theme', storedValue);
      }
      const result = ThemeManager.loadTheme();
      return result === 'light' || result === 'dark';
    }
  ),
  { numRuns: 100 }
);
```

#### Property test 3 — toggle is an involution

```
// Feature: dark-mode-toggle, Property 3: toggle is an involution
fc.assert(
  fc.property(fc.constantFrom('light', 'dark'), (initialTheme) => {
    ThemeManager.applyTheme(initialTheme);
    const originalAttr = document.documentElement.getAttribute('data-theme');
    const originalLabel = ThemeManager._btn.getAttribute('aria-label');

    ThemeManager.toggle();
    ThemeManager.toggle();

    const restoredAttr = document.documentElement.getAttribute('data-theme');
    const restoredLabel = ThemeManager._btn.getAttribute('aria-label');
    return restoredAttr === originalAttr && restoredLabel === originalLabel;
  }),
  { numRuns: 100 }
);
```

### Integration / accessibility checks

- **WCAG contrast**: Run [axe-core](https://github.com/dequelabs/axe-core) against the rendered page in both light and dark themes to verify color contrast ratios meet WCAG 2.1 AA (4.5:1 for normal text, 3:1 for large text). This is a one-time smoke check, not a property test.
- **CSS token coverage**: Manually verify that all hard-coded colors in `style.css` have corresponding `[data-theme="dark"]` overrides by inspecting computed styles on representative elements in both themes.
