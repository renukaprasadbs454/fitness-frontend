import { missing } from "../lib/site.ts";

if (missing.length === 0) {
  console.log("Ready: every company detail is filled in.");
} else {
  console.log(`Still to fill in, in lib/site.ts:\n${missing.map((label) => `  - ${label}`).join("\n")}`);
  process.exitCode = 1;
}
