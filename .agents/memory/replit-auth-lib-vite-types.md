---
name: replit-auth-web lib vite-env.d.ts shim
description: The replit-auth-web composite lib needs a local ImportMeta shim for import.meta.env
---

lib/replit-auth-web/src/use-auth.ts uses import.meta.env.BASE_URL. Composite libs don't have vite as a devDependency (and can't use "types": ["vite/client"] in tsconfig since vite isn't installed). The fix is to add lib/replit-auth-web/src/vite-env.d.ts declaring the ImportMeta interface manually.

**Why:** vite/client types are only available in artifact packages, not shared libs. Adding them to the lib's tsconfig produces TS2688.

**How to apply:** After copying the replit-auth-web template, immediately create the vite-env.d.ts shim in its src/ directory.
