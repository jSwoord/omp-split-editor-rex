import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export async function editInRex({ text, session, block, cwd, editor, signal }) {
  const dir = await mkdtemp(join(tmpdir(), "omp-split-editor-rex-"));
  const file = join(dir, "prompt.md");
  let cleanup = false;
  try {
    await writeFile(file, text, { encoding: "utf8", mode: 0o600 });
    if (signal.aborted) throw new Error("Session closed");
    const result = await new Promise((resolve, reject) => {
      const child = spawn("rex", ["split", "-s", session, "-b", block, "-c", cwd,
        "--split=right", "--ratio", "50", "--shell=none", "--wait", "--",
        "sh", "-c", `${editor} "$1"`, "sh", file], { signal, stdio: ["ignore", "ignore", "pipe"] });
      let stderr = "";
      child.stderr.on("data", chunk => { stderr = (stderr + chunk).slice(-8192); });
      child.on("error", reject);
      child.on("close", (code, childSignal) => resolve({ code, signal: childSignal, stderr: stderr.trim() }));
    });
    if (signal.aborted) throw new Error("Session closed");
    const contents = await readFile(file, "utf8");
    if (signal.aborted) throw new Error("Session closed");
    const edited = text.endsWith("\n") ? contents : contents.replace(/\n$/, "");
    cleanup = true;
    return { text: edited, ...result };
  } catch (error) {
    throw new Error(`${error instanceof Error ? error.message : String(error)}; draft retained at ${file}`);
  } finally {
    if (cleanup) await rm(dir, { recursive: true, force: true });
  }
}
