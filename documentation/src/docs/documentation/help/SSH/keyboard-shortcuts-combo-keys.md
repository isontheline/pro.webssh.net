---
title: Keyboard Shortcuts
---

# Keyboard Shortcuts

!!! tip "Shortcuts / Combo Keys"
    Your favorite external keyboard doesn't have all useful keys? 

    Don't worry you can use combo keys listed on this page.

| Real Key | WebSSH' Combo Keys |
| --- | --- |
| Esc | Ctrl + Alt + Shift + E |

## Shift + Enter
Since WebSSH 33.4, `Shift + Enter` sends a line feed (the same as `Ctrl + J`) instead of a plain `Enter`: a new line in the prompt of Claude Code and other coding agents. See [Shift + Enter for a New Line](../howtos/SSH/shift-enter-new-line.md).

## Select all and copy
Since WebSSH 34.1, `⌘A` selects the whole terminal buffer, scrollback included, on macOS and on iPad with a hardware keyboard. `⌘C` then copies it.

To copy everything without selecting it, use the **...** menu of the terminal, then **Copy** > **Copy All**.

!!! note "tmux, vim and other full-screen programs"
    These programs manage their own history: only what is on screen can be selected. See [Scrollback buffer in tmux](../howtos/tmux/tmux-scrollback-buffer.md).

## Clear the terminal

| Shortcut | What it clears |
| --- | --- |
| `Ctrl + L` | The screen only |
| `⌘K` | The screen and the scrollback, since WebSSH 34.1 |

* **`Ctrl + L`** is sent to the remote program: most shells (bash, zsh, fish…) clear the screen and keep the line being typed, while programs such as vim redraw their display.
* **`⌘K`** works on macOS (also in the menu bar, **Edit** > **Clear Terminal**) and on iPad with a hardware keyboard. WebSSH empties its own display and keeps the current line; nothing is sent to the server.
* **Without a hardware keyboard**, since WebSSH 34.2: add the **Clear Terminal** key (`{CLEAR}`) to the bar above the keyboard, from **Settings → SSH → Keyboard Shortcut Bar**. It does what `⌘K` does. See [Keyboard Accessory View Customisation](../howtos/SSH/customise-keyboard-accessory-view-layout.md).

??? note "⌘K and the Clear Terminal key in tmux, vim and other full-screen programs"
    The program does not know that its display was cleared, so the screen stays incomplete until it is redrawn. Prefer `Ctrl + L` there. In tmux, `Ctrl + B` then `r` redraws the screen.

??? warning "⌥⌘K closes the connection"
    On macOS, `⌥⌘K` is the shortcut of **Connection** > **Stop**.
