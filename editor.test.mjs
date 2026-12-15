import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { editInRex } from "./editor.mjs";

test("Rex split returns edits, preserves drafts on interruption, and reports errors", async () => {
  const dir = await mkdtemp(join(tmpdir(), "rex-test-"));
  const oldPath = process.env.PATH;
  const argsFile = join(dir, "args");
  try {
    await writeFile(join(dir, "rex"), `#!/bin/sh
printf '%s\n' "$@" > '${argsFile}'
while [ "$1" != "--" ]; do shift; done
shift
exec "$@"
`, { mode: 0o700 });
    process.env.PATH = `${dir}:${oldPath}`;
    const options = { text: "original", session: "session-id", block: "block-id", cwd: dir, signal: new AbortController().signal };
    const result = await editInRex({ ...options, editor: "sh -c 'printf \"changed\\n\" > \"$1\"' sh" });
    assert.equal(result.text, "changed");
    assert.equal(result.code, 0);
    const args = await readFile(argsFile, "utf8");
    assert.match(args, /split\n-s\nsession-id\n-b\nblock-id\n/);
    assert.match(args, /--shell=none\n--wait\n--\n/);

    const failed = await editInRex({ ...options, text: "with newline\n", editor: "sh -c 'exit 7' sh" });
    assert.equal(failed.code, 7);
    assert.equal(failed.text, "with newline\n");

    const controller = new AbortController();
    controller.abort();
    let retained;
    await assert.rejects(editInRex({ ...options, editor: "nvim", signal: controller.signal }), error => {
      retained = error.message.match(/draft retained at (.+)$/)?.[1];
      return Boolean(retained);
    });
    assert.equal(await readFile(retained, "utf8"), "original");
    await rm(join(retained, ".."), { recursive: true, force: true });

    const running = new AbortController();
    const pending = editInRex({ ...options, editor: "exec sleep 30 #", signal: running.signal });
    setTimeout(() => running.abort(), 100);
    await assert.rejects(pending, error => {
      retained = error.message.match(/draft retained at (.+)$/)?.[1];
      return Boolean(retained);
    });
    assert.equal(await readFile(retained, "utf8"), "original");
    await rm(join(retained, ".."), { recursive: true, force: true });
  } finally {
    process.env.PATH = oldPath;
    await rm(dir, { recursive: true, force: true });
  }
});
