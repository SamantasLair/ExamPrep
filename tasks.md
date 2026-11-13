# Tasks: Zero-Trust Static Analysis & React 19 / TypeScript Clean-Up

- [x] 1. React 19 Hydration & Portal Guard (`react-hooks/set-state-in-effect`): Implement `useIsClient` via `useSyncExternalStore` for client portal mounting, replace synchronous `setState` in `useEffect`, and maintain AST invariants in `uiPlacementMatrix.test.ts` & `focusTrackerVM.test.ts`.
- [x] 2. Strict Type Safety (`@typescript-eslint/no-explicit-any`): Completely eliminated remaining `any` types in `src/lib/mockSupabase.ts`, `src/lib/types.ts`, `src/lib/batchSyncManager.ts`, and admin/course viewmodels.
- [x] 3. JSX Hygiene & Unused Variables: Replaced unescaped quotes with `&quot;`, cleaned all unused imports/variables, and added proper `@next/next/no-img-element` rules.
- [x] 4. Vitest ESM Clean-up: Migrated configuration to `vitest.config.mjs` using ESM `fileURLToPath(new URL('.', import.meta.url))`, eliminating CommonJS deprecation warnings in Node ESM.
- [x] 5. Full Zero-Trust Verification: Verified `npm run lint` (0 errors, 0 warnings), `npm test` (43 files, 404 tests passing 100%), and `npm run build` (Next.js 16.1.6 Turbopack production compilation success).
