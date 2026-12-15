# pi-rex-editor

Edit a Pi prompt in a live Rex split, without suspending Pi.

## Install

Requires Pi, Rex (including the `rex` CLI on your PATH), and a terminal editor (`nvim` by default).

Install from GitHub:

```sh
pi install git:github.com/jSwoord/pi-split-editor-rex
```

Or, once published to npm:

```sh
pi install npm:@jsword/pi-rex-editor
```

For local development, run `pi install "$PWD"` from this directory, or try it without installing with `pi -e .`.

If `split-editor` or another custom editor extension is installed, disable it in `pi config` before using this extension: both replace Pi's editor component.

## Use

Start Pi in a Rex terminal pane, type a prompt, and press Pi's external-editor shortcut (Ctrl+G by default). The editor opens in a split to the right. Save and exit to return the text to Pi; the prompt is locked while the split is open. Pi remains visible and responsive.

The editor is chosen from Pi's `externalEditor` setting, then `$VISUAL`, then `$EDITOR`, then `nvim`. Editor commands may include arguments. Outside Rex, this extension leaves Pi's editor unchanged.

If the editor exits unsuccessfully or its pane is closed, the saved draft is still loaded and a warning is shown. If Pi reloads or exits while editing, the pane is left alone and its draft remains in a private `pi-rex-editor-*` directory under the system temporary directory for manual recovery. Errors also report the retained draft path. Remove recovered files when no longer needed.

## Test

```sh
npm test
```
