---
name: CSS @import order in index.css
description: Google Fonts @import must come before all other imports in Tailwind CSS index.css files
---

PostCSS requires @import url() to precede all other statements. In the pnpm workspace Vite scaffold, index.css starts with @import "tailwindcss" and @import "tw-animate-css". Any external font @import must be placed BEFORE these, as the very first line.

**Why:** PostCSS processes @import rules in document order and enforces the CSS spec — external @imports must precede all other content including other @imports like tailwindcss.

**How to apply:** Whenever index.css has a Google Fonts or other external @import url(), confirm it is at line 1. If the design subagent placed it mid-file, move it to the very top before @import "tailwindcss".
