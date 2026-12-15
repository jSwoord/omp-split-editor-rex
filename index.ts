import { type ExtensionAPI, getKeybindings } from "@oh-my-pi/pi-coding-agent";
import { editInRex } from "./editor.mjs";

export default function (pi: ExtensionAPI) {
  let controller: AbortController | undefined;
  let removeKeyHandler: (() => void) | undefined;

  pi.on("session_start", (_event, ctx) => {
    const { REX_SESSION: session, REX_BLOCK: block } = process.env;
    if (ctx.mode !== "tui" || !session || !block) return;
    const composer = ctx.ui.composer;
    if (!composer) return;

    controller?.abort();
    const lifetime = new AbortController();
    controller = lifetime;

    removeKeyHandler?.();
    let editing = false;
    removeKeyHandler = composer.addKeyHandler(key => {
      if (editing) return true;
      if (!getKeybindings().matches(key, "app.editor.external")) return false;
      editing = true;
      ctx.ui.setStatus("rex-editor", "Rex editor open");
      void open();
      return true;
    });

    async function open(): Promise<void> {
      try {
        const result = await editInRex({
          text: ctx.ui.getEditorText(), session, block, cwd: ctx.cwd,
          editor: process.env.VISUAL || process.env.EDITOR || "nvim",
          signal: lifetime.signal,
        });
        if (lifetime.signal.aborted) return;
        ctx.ui.setEditorText(result.text);
        if (result.code !== 0) {
          ctx.ui.notify(`Rex editor exited ${result.code ?? result.signal ?? "without a status"}${result.stderr ? `: ${result.stderr}` : ""}; loaded the draft anyway`, "warning");
        }
      } catch (error) {
        if (!lifetime.signal.aborted) ctx.ui.notify(`Rex editor: ${error instanceof Error ? error.message : String(error)}`, "error");
      } finally {
        editing = false;
        if (!lifetime.signal.aborted) ctx.ui.setStatus("rex-editor", undefined);
      }
    }
  });

  pi.on("session_shutdown", () => {
    controller?.abort();
    controller = undefined;
    removeKeyHandler?.();
    removeKeyHandler = undefined;
  });
}