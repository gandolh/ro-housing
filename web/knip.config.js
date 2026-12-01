import preset from "../vendor/house-style/knip.json" with { type: "json" };

export default { ...preset, entry: ["eslint.config.js"], ignoreBinaries: ["eslint", "knip"] };
