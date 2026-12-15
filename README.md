# omp-split-editor-rex

Edit a Pi prompt in a live Rex split, without suspending Pi.

## Install

Requires Pi, Rex (including the `rex` CLI on your PATH), and a terminal editor (`nvim` by default).

Install from GitHub:

```sh
omp plugin install git:github.com/jSwoord/omp-split-editor-rex
```

For base Pi (`@earendil-works/pi-coding-agent`), use the companion package `@jsword/pi-split-editor-rex` instead. The two packages share the Rex split implementation but target different host APIs.

For local development, run `omp plugin link "$PWD"` from this directory, or try it without installing with `omp -e .`.

If another extension intercepts the external-editor shortcut, disable it if the two conflict: in Rex this extension claims that key before omp's built-in handler.

## Use

Start Pi in a Rex terminal pane, type a prompt, and press Pi's external-editor shortcut (Ctrl+G by default). The editor opens in a split to the right. Save and exit to return the text to Pi; the prompt is locked while the split is open. Pi remains visible and responsive.

The editor is chosen from `$VISUAL`, then `$EDITOR`, then `nvim`. Editor commands may include arguments. Outside Rex, this extension leaves omp's editor unchanged.

If the editor exits unsuccessfully or its pane is closed, the saved draft is still loaded and a warning is shown. If Pi reloads or exits while editing, the pane is left alone and its draft remains in a private `omp-split-editor-rex-*` directory under the system temporary directory for manual recovery. Errors also report the retained draft path. Remove recovered files when no longer needed.

## Test

```sh
npm test
```
