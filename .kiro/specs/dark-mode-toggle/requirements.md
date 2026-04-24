# Requirements Document

## Introduction

This feature adds a Light/Dark mode toggle to the To-Do Life Dashboard. Users can switch between a light theme (the existing default) and a dark theme at any time. The chosen theme is persisted in `localStorage` so it survives page reloads and browser restarts. On first visit, the dashboard respects the user's OS-level color-scheme preference. The implementation builds on the existing CSS custom-property architecture — dark mode is applied by overriding the `:root` token values under a `data-theme="dark"` attribute on `<html>`, requiring no new dependencies and no build step.

---

## Glossary

- **Dashboard**: The single-page To-Do Life Dashboard web application.
- **ThemeToggle**: The UI control (button) that switches between light and dark themes.
- **ThemeManager**: The JavaScript module responsible for reading, applying, and persisting the active theme.
- **Active Theme**: The currently applied visual theme — either `"light"` or `"dark"`.
- **Theme Token**: A CSS custom property defined in `:root` that controls a color value used throughout the Dashboard.
- **StorageManager**: The existing JavaScript object that handles all `localStorage` reads and writes.
- **OS Preference**: The color-scheme preference reported by the browser via `prefers-color-scheme` media query.
- **Persisted Theme**: The theme value stored in `localStorage` under the key `tld_theme`.

---

## Requirements

### Requirement 1: Theme Toggle Control

**User Story:** As a user, I want a clearly visible toggle button in the Dashboard header, so that I can switch between light and dark themes at any time without leaving the page.

#### Acceptance Criteria

1. THE Dashboard SHALL render a ThemeToggle button inside the `<header>` element.
2. THE ThemeToggle SHALL be keyboard-focusable and operable via the Enter and Space keys.
3. THE ThemeToggle SHALL have an accessible label that describes the action it will perform (e.g., "Switch to dark mode" when light is active, "Switch to light mode" when dark is active).
4. WHEN the Active Theme changes, THE ThemeToggle SHALL update its accessible label to reflect the new target theme.
5. THE ThemeToggle SHALL display a visible icon or text indicator that communicates the current Active Theme to the user.

---

### Requirement 2: Applying the Dark Theme

**User Story:** As a user, I want the entire Dashboard to switch to a dark color scheme when I activate dark mode, so that I can use the app comfortably in low-light environments.

#### Acceptance Criteria

1. WHEN the user activates dark mode, THE ThemeManager SHALL set `data-theme="dark"` on the `<html>` element.
2. WHILE `data-theme="dark"` is set on `<html>`, THE Dashboard SHALL apply dark-theme overrides for all Theme Tokens, including background, card, border, shadow, text, and heading colors.
3. WHILE `data-theme="dark"` is set on `<html>`, THE Dashboard SHALL maintain sufficient color contrast between text and background colors to meet WCAG 2.1 AA contrast requirements (minimum 4.5:1 for normal text, 3:1 for large text).
4. WHEN the user activates light mode, THE ThemeManager SHALL remove the `data-theme="dark"` attribute from the `<html>` element, restoring all Theme Tokens to their default light values.
5. THE Dashboard SHALL apply the theme transition without a full page reload.

---

### Requirement 3: Theme Persistence

**User Story:** As a user, I want my theme preference to be remembered across sessions, so that I do not have to re-select my preferred theme every time I open the Dashboard.

#### Acceptance Criteria

1. WHEN the user activates dark mode, THE ThemeManager SHALL persist the value `"dark"` to `localStorage` under the key `tld_theme`.
2. WHEN the user activates light mode, THE ThemeManager SHALL persist the value `"light"` to `localStorage` under the key `tld_theme`.
3. WHEN the Dashboard loads and a Persisted Theme exists in `localStorage`, THE ThemeManager SHALL apply the Persisted Theme before the first paint.
4. IF `localStorage` is unavailable or throws an error during a read or write, THEN THE ThemeManager SHALL continue operating using the in-memory Active Theme without crashing.

---

### Requirement 4: Default Theme on First Visit

**User Story:** As a first-time user, I want the Dashboard to automatically use a theme that matches my OS preference, so that I get a comfortable experience without any manual configuration.

#### Acceptance Criteria

1. WHEN the Dashboard loads and no Persisted Theme exists in `localStorage`, THE ThemeManager SHALL read the OS Preference via the `prefers-color-scheme` media query.
2. WHEN the OS Preference is `dark` and no Persisted Theme exists, THE ThemeManager SHALL apply the dark theme as the initial Active Theme.
3. WHEN the OS Preference is `light` or cannot be determined and no Persisted Theme exists, THE ThemeManager SHALL apply the light theme as the initial Active Theme.

---

### Requirement 5: Theme Consistency Across Widgets

**User Story:** As a user, I want all four dashboard widgets to update simultaneously when I toggle the theme, so that the interface looks cohesive and no widget is left in the wrong color scheme.

#### Acceptance Criteria

1. WHEN the Active Theme changes, THE Dashboard SHALL apply the new theme to all four widget sections (clock, focus timer, to-do list, quick links) simultaneously via the CSS custom-property override mechanism.
2. WHEN the Active Theme changes, THE Dashboard SHALL apply the new theme to the `<header>` and `<body>` background simultaneously with the widget sections.
3. THE Dashboard SHALL not require per-widget JavaScript updates when the theme changes — theme application SHALL be handled entirely through CSS custom-property overrides scoped to `[data-theme="dark"]` on `<html>`.
