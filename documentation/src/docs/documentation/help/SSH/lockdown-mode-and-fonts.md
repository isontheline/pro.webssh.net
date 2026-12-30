---
title: Lockdown Mode and the Terminal
---

# Lockdown Mode and the Terminal

!!! tip "Did you know?"
    Lockdown Mode also applies to the terminal of WebSSH: it switches off a few web technologies the terminal uses to draw text, fonts and images. WebSSH keeps working, with the adjustments described here.

## What Lockdown Mode changes

| Feature of the terminal | Under Lockdown Mode |
|---|---|
| Accelerated rendering (WebGL) | Not available. The terminal is drawn with the "Canvas" renderer instead. |
| Inline images (SIXEL / iTerm2) | Not available. |
| Custom fonts (MesloLGS NF and the fonts of your themes) | Not available on iPhone and iPad: a system font is used and the icons of fancy prompts (Powerline, Nerd Fonts) are missing. On a Mac the custom font keeps working. |

Connections, port forwarding, SFTP and the other tools are not affected.

## The terminal stays blank on a Mac

On macOS, WebSSH 34.1 and earlier keep the accelerated renderer under Lockdown Mode: the connection succeeds but the terminal, mashREPL included, stays blank.

Choose the "Canvas" renderer:

* Open the WebSSH settings (⌘, on a Mac)
* Go to "Advanced Settings"
* Go to the "SSH" section
* Change "Terminal Renderer" to "Canvas"
* Close the terminal and open it again

## The font is hard to read on iPhone or iPad

If the text of the terminal looks wrong under Lockdown Mode, tell WebSSH not to use custom fonts:

* Open the WebSSH settings
* Go to "Advanced Settings"
* Go to the "SSH" section
* Change "Custom Fonts Strategy" to "Disallow Custom Fonts"

The same settings are also available in the Settings app of iOS, under WebSSH.

## Still stuck?

[Enable verbose logging](../howtos/enabling-verbose-logging.md), reproduce the problem and send the logs to the [support](../../contact-me.md).
