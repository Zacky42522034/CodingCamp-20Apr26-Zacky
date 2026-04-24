# Implementation Plan: Dark Mode Toggle

## Overview

Add a light/dark theme toggle to the To-Do Life Dashboard by making targeted changes to three files: `index.html` (toggle button), `css/style.css` (dark token overrides and button styles), and `js/app.js` (ThemeManager object). No new dependencies or build steps are required.

## Tasks

- [x] 1. Add the theme toggle button to `index.html`
  - Insert `<button id="theme-toggle" type="button" aria-label="Switch to dark mode">🌙</button>` inside `<header>`, immediately after `<h1>Life Dashboard</h1>`
  - _Requirements: 1.1, 1.2, 1.3, 1.5_

- [x] 2. Add header layout and toggle button styles to `css/style.css`
  - [x] 2.1 Make the header a flex row
    - Add `display: flex; align-items: center; justify-content: space-between` to the existing `header` rule so the button sits to the right of the `<h1>`
    - _Requirements: 1.1_

  - [x] 2.2 Add `#theme-toggle` button styles
    - Add the `#theme-toggle`, `#theme-toggle:hover`, and `#theme-toggle:focus-visible` rules (icon-only, border using `--color-border`, hover background, focus outline)
    - _Requirements: 1.2, 1.5_

  - [x] 2.3 Add smooth color transition to `body`
    - Append `transition: background-color 0.2s ease, color 0.2s ease` to the existing `body` rule
    - _Requirements: 2.5_

- [x] 3. Add dark theme CSS overrides to `css/style.css`
  - [x] 3.1 Add `[data-theme="dark"]` token override block
    - Add the `[data-theme="dark"]` rule that overrides all color custom properties: `--color-bg`, `--color-card`, `--color-border`, `--color-shadow`, `--color-shadow-md`, `--color-text`, `--color-heading`, `--color-muted`, `--color-disabled-bg`, `--color-disabled-fg`
    - _Requirements: 2.2, 2.3, 5.1, 5.2, 5.3_

  - [x] 3.2 Add hard-coded color overrides for dark mode
    - Add `[data-theme="dark"]` scoped rules for: form inputs (`background-color: var(--color-card)`), `#task-list li` and `#task-list li:hover`, `.task-edit-input`, `#links-list li` and `#links-list li:hover`, and `#timer-reset:hover:not(:disabled)`
    - _Requirements: 2.2, 2.3, 5.1_

- [x] 4. Implement `ThemeManager` in `js/app.js`
  - [x] 4.1 Implement `loadTheme()` and `saveTheme(theme)`
    - Add `ThemeManager` object literal inside the IIFE, before `return function init()`
    - Implement `loadTheme()`: reads `tld_theme` from localStorage inside a `try/catch`; returns `'dark'` if stored value is `'dark'`, `'light'` if `'light'`, otherwise falls through to `window.matchMedia('(prefers-color-scheme: dark)').matches` and returns `'dark'` or `'light'`; always returns one of the two valid values
    - Implement `saveTheme(theme)`: calls `localStorage.setItem('tld_theme', theme)` inside a `try/catch`; silently swallows errors
    - _Requirements: 3.1, 3.2, 3.4, 4.1, 4.2, 4.3_

  - [ ]* 4.2 Write property test for `loadTheme()` — Property 2
    - **Property 2: loadTheme always returns a valid theme value**
    - For any localStorage state (`null`, `'light'`, `'dark'`, arbitrary string, or thrown error), `loadTheme()` returns exactly `'light'` or `'dark'`
    - Use `fc.oneof(fc.constant(null), fc.constant('light'), fc.constant('dark'), fc.string())` as the input generator; run 100 iterations
    - **Validates: Requirements 3.3, 3.4, 4.1, 4.2, 4.3**

  - [x] 4.3 Implement `applyTheme(theme)`
    - Sets `this.theme = theme`
    - Sets or removes `data-theme="dark"` on `document.documentElement` based on the theme value
    - Guards against `this._btn` being `null` before updating `textContent` (`'☀️'` for dark, `'🌙'` for light) and `aria-label` (`'Switch to light mode'` for dark, `'Switch to dark mode'` for light)
    - _Requirements: 1.3, 1.4, 1.5, 2.1, 2.4_

  - [ ]* 4.4 Write property test for `applyTheme()` — Property 1
    - **Property 1: applyTheme sets correct DOM state for any theme value**
    - For any theme in `{'light', 'dark'}`, after calling `applyTheme(theme)`: `document.documentElement` has `data-theme="dark"` if and only if `theme === 'dark'`, and `_btn.getAttribute('aria-label')` equals the opposite-theme label
    - Use `fc.constantFrom('light', 'dark')` as the input generator; run 100 iterations
    - **Validates: Requirements 1.4, 2.1, 2.4**

  - [x] 4.5 Implement `toggle()` and `init()`
    - Implement `toggle()`: computes `newTheme = this.theme === 'dark' ? 'light' : 'dark'`, calls `this.applyTheme(newTheme)` then `this.saveTheme(newTheme)`
    - Implement `init()`: calls `this.loadTheme()`, queries `document.getElementById('theme-toggle')` and stores it in `this._btn`, calls `this.applyTheme(initialTheme)`, attaches a `'click'` listener that calls `this.toggle()`
    - Call `ThemeManager.init()` inside `return function init()` alongside the existing widget init calls
    - _Requirements: 1.2, 2.1, 2.4, 3.1, 3.2, 3.3_

  - [ ]* 4.6 Write property test for `toggle()` — Property 3
    - **Property 3: toggle is an involution**
    - For any initial theme in `{'light', 'dark'}`, calling `toggle()` twice restores `ThemeManager.theme`, `document.documentElement`'s `data-theme` attribute, and `_btn.getAttribute('aria-label')` to their original values
    - Use `fc.constantFrom('light', 'dark')` as the input generator; run 100 iterations
    - **Validates: Requirements 2.1, 2.4, 3.1, 3.2**

- [x] 5. Final checkpoint — Ensure all tests pass
  - Verify the toggle button appears in the header and is keyboard-operable (Tab + Enter/Space)
  - Verify dark mode applies to all four widgets and the header simultaneously with no per-widget JS changes
  - Verify the chosen theme survives a page reload (localStorage persistence)
  - Verify first-visit behavior: no `tld_theme` key → OS preference is respected
  - Ensure all tests pass; ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use [fast-check](https://github.com/dubzzz/fast-check) with a minimum of 100 iterations each
- The CSS cascade handles all four widgets simultaneously — no per-widget JS is needed (Requirement 5.3)
- `applyTheme()` must guard against `this._btn === null` to be safe if the button is ever absent
