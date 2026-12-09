import { houseStyle } from "./vendor/house-style/eslint.config.js";

export default houseStyle({
  root: import.meta.dirname,
  scripts: ["scripts", "docs/images"],
  playwright: ["e2e/**"],
  ignores: ["api/**", "scraper/**", "web/**", "data/**"],
});
