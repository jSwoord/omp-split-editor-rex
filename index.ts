import { CustomEditor, type ExtensionAPI, type KeybindingsManager } from "@earendil-works/pi-coding-agent";
import type { EditorTheme, TUI } from "@earendil-works/pi-tui";
import { editInRex } from "./editor.mjs";

export default function (pi: ExtensionAPI) {
  let controller: AbortController | undefined;

  pi.on("session_start", (_event, ctx) => {
    const { REX_SESSION: session, REX_BLOCK: block } = process.env;
    if (ctx.mode !== "tui" || !session || !block) return;
    const lifetime = new AbortController();
    controller = lifetime;

    class RexEditor extends CustomEditor {
      private editing = false;

      constructor(tui: TUI, theme: EditorTheme, private readonly keys: KeybindingsManager) {
        super(tui, theme, keys);
      }

      handleInput(data: string): void {
        if (this.editing) return;
        if (!this.keys.matches(data, "app.editor.external")) return super.handleInput(data);
        this.editing = true;
        ctx.ui.setStatus("rex-editor", "Rex editor open");
        void this.open();
      }

      private async open(): Promise<void> {
        try {
          const result = await editInRex({
            text: this.getExpandedText(), session, block, cwd: ctx.cwd,
            editor: pi.getSettings().externalEditor || process.env.VISUAL || process.env.EDITOR || "nvim",
            signal: lifetime.signal,
          });
          if (lifetime.signal.aborted) return;
          this.setText(result.text);
          if (result.code !== 0) {
            ctx.ui.notify(`Rex editor exited ${result.code ?? result.signal ?? "without a status"}${result.stderr ? `: ${result.stderr}` : ""}; loaded the draft anyway`, "warning");
          }
        } catch (error) {
          if (!lifetime.signal.aborted) ctx.ui.notify(`Rex editor: ${error instanceof Error ? error.message : String(error)}`, "error");
        } finally {
          this.editing = false;
          if (!lifetime.signal.aborted) {
            ctx.ui.setStatus("rex-editor", undefined);
            this.tui.requestRender();
          }
        }
      }
    }

    ctx.ui.setEditorComponent((tui, theme, keys) => new RexEditor(tui, theme, keys));
  });

  pi.on("session_shutdown", () => {
    controller?.abort();
    controller = undefined;
  });
}
