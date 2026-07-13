---
name: Design subagent bad customFetch imports
description: Design subagent sometimes imports customFetch from the private path inside @workspace/api-client-react
---

The design subagent occasionally imports `customFetch` from `@workspace/api-client-react/src/custom-fetch` — a path that isn't exported in the package's exports map. This causes a Vite pre-transform error: "Missing './src/custom-fetch' specifier".

**Why:** The generated api.ts file internally imports customFetch, and the subagent mistakenly copies that internal import path instead of using the generated hooks.

**How to apply:** After every design subagent run, grep for `api-client-react/src` in the artifacts/*/src/ directory. Replace customFetch-based useQuery calls with the proper generated hooks (e.g. useGetDashboard instead of useQuery + customFetch). Replace customFetch-based mutations with the proper useMutation hooks.
