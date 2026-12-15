import { type ExtensionAPI, type ExtensionContext, getKeybindings } from "@oh-my-pi/pi-coding-agent";
import { editInRex } from "./editor.mjs";

export function editorCommand(env: Record<string, string | undefined> = process.env): string {
  return env.VISUAL || env.EDITOR || "nvim";
}

export function editorExitStatus(result: { code: number | null; signal: string | null }): number | string {
  return result.code ?? result.signal ?? "without a status";
}

export default function (pi: ExtensionAPI) {
  let controller: AbortController | undefined;

  pi.on("session_start", (_event, ctx: ExtensionContext) => {
    const { REX_SESSION: session, REX_BLOCK: block } = process.env;
    if (ctx.mode !== "tui" || !session || !block) return;
    const sessionName: string = session;
    const blockName: string = block;
    const composer = ctx.ui.composer;
    if (!composer) return;

    controller?.abort();
    const lifetime = new AbortController();
    controller = lifetime;

    let editing = false;
    const removeKeyHandler = composer.addKeyHandler(key => {
      if (editing) return true;
      if (!getKeybindings().matches(key, "app.editor.external")) return false;
      editing = true;
      ctx.ui.setStatus("rex-editor", "Rex editor open");
      void open();
      return true;
    });
    lifetime.signal.addEventListener("abort", removeKeyHandler, { once: true });

    async function open(): Promise<void> {
      try {
        const result = await editInRex({
          text: ctx.ui.getEditorText(), session: sessionName, block: blockName, cwd: ctx.cwd,
          editor: editorCommand(),
          signal: lifetime.signal,
        });
        if (lifetime.signal.aborted) return;
        ctx.ui.setEditorText(result.text);
        if (result.code !== 0) {
          ctx.ui.notify(`Rex editor exited ${editorExitStatus(result)}${result.stderr ? `: ${result.stderr}` : ""}; loaded the draft anyway`, "warning");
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
  });
}