---
title: The rules and flags left lowered for now
created: 2026-12-01
status: promoted
tags: [house-style]
---

# The rules and flags left lowered for now

**Promoted on 2026-12-12 to [brief 51](../briefs/todo/51-the-listings-page-knows-it-is-loading-without-an-effect.md).**

Until 2026-12-01 each of these sat in its config as a dated comment. The no-comments pass (house style rule 24) took
the comments out, and a lowered rule or a flag left off now keeps its "what turns it back" here. Close an item when the
config is back to the house default; the todo closes with the last one.

- **`web/eslint.config.js`.** Warnings for now (2026-11-11): four pages load their data by setting state inside an effect, and SavedPage reads a ref while rendering. Fixing them changes when the pages render, so each needs a test first. When the pages load through a data hook and the ref read moves into an effect or handler, this block goes and both rules are errors again.
- **`api/tsconfig.json`.** The house flags, written out here and not extended from the vendored house-style copy: the Docker build stage copies only api/, so a base one folder up would not exist there. `npm run house-style:sync -- --check` does not see them, so when the house base changes, change this file by hand to match.
