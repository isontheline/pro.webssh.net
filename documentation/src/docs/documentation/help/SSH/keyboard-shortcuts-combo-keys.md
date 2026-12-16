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

## Clear the screen
Press `Ctrl + L`. The key is sent to the remote program: most shells (bash, zsh, fish…) clear the screen and keep the line being typed, while programs such as vim redraw their display.

`Ctrl + L` clears the screen only, the scrollback may still hold the previous output. To clear both, run this command at the shell prompt:

```bash
clear; printf '\033[3J'
```

You can save it as a [snippet](../howtos/snippets.md), turn on **Execute on tap** and give it a [keyboard shortcut](../howtos/snippets.md#keyboard-shortcuts) (WebSSH PRO).

!!! warning "⌥⌘K closes the connection"
    On macOS, `⌥⌘K` is the shortcut of **Connection** > **Stop**.
