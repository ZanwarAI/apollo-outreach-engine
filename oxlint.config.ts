import { defineConfig } from "oxlint";

import core from "ultracite/oxlint/core";
import react from "ultracite/oxlint/react";

export default defineConfig({
  extends: [core, react],
  overrides: [
    {
      files: ["**/routeTree.gen.ts"],
      rules: {
        "unicorn/filename-case": "off",
        "unicorn/no-abusive-eslint-disable": "off",
      },
    },
    {
      files: ["src/scripts/**"],
      rules: {
        complexity: "off",
        "sort-keys": "off",
        "unicorn/consistent-function-scoping": "off",
      },
    },
  ],
  rules: {
    "no-inline-comments": "off",
    "no-plusplus": "off",
    "no-use-before-define": "off",
    "promise/avoid-new": "off",
    "promise/prefer-await-to-then": "off",
    "react-perf/jsx-no-new-function-as-prop": "off",
    "require-await": "off",
    "unicorn/filename-case": "off",
  },
});
