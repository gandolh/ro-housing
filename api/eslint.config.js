import { houseStyle } from "../vendor/house-style/eslint.config.js";

export default [
  ...houseStyle({
    root: import.meta.dirname,
    server: "src",
    console: ["src/seed.ts", "src/server.ts"],
    ignores: ["src/features/saved/details/fixtures/**"],
  }),
];
