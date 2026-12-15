// Prints this computer's name on the local Wi-Fi, like "my-laptop.local", for `pnpm dev`.
import { execFileSync } from "node:child_process";
import { hostname } from "node:os";

let name = "";
if (process.platform === "darwin") {
  try {
    // The router can give the Mac another host name, but phones find it by this one.
    name = execFileSync("scutil", ["--get", "LocalHostName"], { encoding: "utf8" }).trim();
  } catch {
    // not set: use the host name
  }
}
name ||= hostname().split(".")[0];
process.stdout.write(`${/^[A-Za-z0-9-]+$/.test(name) ? `${name.toLowerCase()}.local` : ""}\n`);
