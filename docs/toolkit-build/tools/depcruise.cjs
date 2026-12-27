/** Grader rules: the toolkit template plus two rules stated in the architecture table (UI kit imports nothing outside itself; routes do not import routes). */
module.exports = {
  forbidden: [
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
    { name: "lib-is-pure", severity: "error", from: { path: "^src/lib/" }, to: { path: "^src/(app|components|store|hooks)/|^node_modules/(react|react-dom|next)/" } },
    { name: "ui-kit-self-contained", severity: "error", from: { path: "^src/components/ui/" }, to: { path: "^src/(?!components/ui/)" } },
    { name: "nothing-imports-routes", severity: "error", from: { path: "^src/(?!app/)" }, to: { path: "^src/app/" } },
    { name: "routes-do-not-import-routes", severity: "error", from: { path: "^src/app/" }, to: { path: "^src/app/.*\\.(ts|tsx)$" } },
    { name: "hooks-not-ui", severity: "error", from: { path: "^src/hooks/" }, to: { path: "^src/(app|components)/" } },
  ],
  options: { doNotFollow: { path: "node_modules" }, tsPreCompilationDeps: true, exclude: { path: "\\.test\\.tsx?$" } },
};
