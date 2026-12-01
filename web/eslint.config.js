import { houseStyle } from "../vendor/house-style/eslint.config.js";

export default [
  ...houseStyle({
    root: import.meta.dirname,
    web: "src",
  }),
  {
    name: "ro-housing-web/react-hooks-warns",
    files: ["src/**"],
    rules: { "react-hooks/set-state-in-effect": "warn", "react-hooks/refs": "warn" },
  },
];
