/* Run the sim on two refs and hand back both reports.
 *
 * Each ref is checked out into a throwaway worktree. This checkout's `sim/` and
 * `cli/` are copied over the ref's, so both sides are measured with the same
 * instrument and only the rules and cards differ; the ref's own `sim/` and
 * `cli/` are not used. `app/node_modules` is shared, not reinstalled.
 */

import { spawn, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { BalanceReport } from "@sim/report";
import type { CompareRequest } from "./args";

type RefSource = Extract<CompareRequest["source"], { kind: "refs" }>;

function git(root: string, args: readonly string[]): void {
  const r = spawnSync("git", ["-C", root, ...args], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${r.stderr.trim()}`);
}

function runSim(dir: string, ref: string, source: RefSource): Promise<BalanceReport> {
  const args = [
    join(dir, "bin", "nvu"),
    "sim",
    "--json",
    "--seeds",
    String(source.seeds),
    "--from",
    String(source.from),
    "--policy",
    source.policy,
    "--limit",
    String(source.limit),
    "--turns",
    String(source.turns),
  ];
  return new Promise((resolve, reject) => {
    const child = spawn("sh", args, { cwd: dir });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d: Buffer) => (stdout += d.toString()));
    child.stderr.on("data", (d: Buffer) => (stderr += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) return reject(new Error(`The sim failed on ${ref}: ${stderr.trim() || stdout.trim()}`));
      try {
        resolve(JSON.parse(stdout) as BalanceReport);
      } catch {
        reject(new Error(`The sim on ${ref} printed something other than a report: ${stdout.slice(0, 200)}`));
      }
    });
  });
}

async function reportAt(root: string, ref: string, source: RefSource): Promise<BalanceReport> {
  const scratch = mkdtempSync(join(tmpdir(), "nvu-compare-"));
  const dir = join(scratch, "tree");
  git(root, ["worktree", "add", "--detach", dir, ref]);
  try {
    for (const sub of ["sim", "cli"]) {
      cpSync(join(root, "app", "src", sub), join(dir, "app", "src", sub), { recursive: true, force: true });
    }
    symlinkSync(join(root, "app", "node_modules"), join(dir, "app", "node_modules"));
    return await runSim(dir, ref, source);
  } finally {
    spawnSync("git", ["-C", root, "worktree", "remove", "--force", dir]);
    rmSync(scratch, { recursive: true, force: true });
  }
}

/** Both sides run at once, each in its own worktree. */
export async function reportsForRefs(root: string, source: RefSource): Promise<[BalanceReport, BalanceReport]> {
  return Promise.all([reportAt(root, source.before, source), reportAt(root, source.after, source)]);
}
