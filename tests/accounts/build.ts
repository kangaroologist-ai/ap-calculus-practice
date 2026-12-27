import { execFileSync } from "node:child_process";

// The account tests run on the built site, with the stand-in of tests/helpers/site.ts.
export default function build(): void {
  execFileSync("npm", ["run", "build"], { stdio: "inherit" });
}
