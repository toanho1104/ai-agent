/** Dependency rules matching ARCHITECTURE.md. */
module.exports = {
  forbidden: [
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
    { name: "lib-is-pure", comment: "src/lib holds framework-free logic", severity: "error", from: { path: "^src/lib/" }, to: { path: "^src/(app|components|store|hooks)/|^node_modules/(react|react-dom|next)/" } },
    { name: "ui-kit-self-contained", severity: "error", from: { path: "^src/components/ui/" }, to: { path: "^src/(app|store|hooks)/|^src/components/(?!ui/)" } },
    { name: "nothing-imports-routes", severity: "error", from: { path: "^src/(?!app/)" }, to: { path: "^src/app/" } },
    { name: "store-not-ui", severity: "error", from: { path: "^src/store/" }, to: { path: "^src/(app|components)/" } },
  ],
  options: { doNotFollow: { path: "node_modules" }, tsPreCompilationDeps: true, exclude: { path: "\\.test\\.tsx?$" } },
};
