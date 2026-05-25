import { compile } from "./core/compiler.js";

const output = compile(
  "ah-dashboard",
  "../admin-panel/src/components/ah-dashboard"
);

console.log("\n===== FINAL COMPONENT =====\n");
console.log(output);