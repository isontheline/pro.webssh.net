---
title: Keyboard Accessory View Customisation
description: "Customise the keys displayed above the keyboard in WebSSH: graphical layout editor or KeyboardAccessoryViewLayout directives inside the SSH config file."
---

# How to customise the keyboard accessory view layout?[^1]

* In order to customise the keyboard accessory view layout, you need to edit the [WebSSH SSH Config File](/documentation/help/SSH/ssh-config-file/). 
* You can define a keyboard layout on a per connection basis or globally. 
* The configuration is done by using the `#!KeyboardAccessoryViewLayout` keyword.

??? tip "Graphical Layout Editor (WebSSH 32.6+)"
    Since WebSSH 32.6 you can also customise the layout graphically, without editing the SSH Config File :

    * Open the editor from **Settings → SSH → Keyboard Shortcut Bar** or by tapping the **{EDIT}** key at the end of the default accessory bar.
    * The editor offers a live preview, drag & drop reordering, pages management and a key palette.
    * The layout built with the editor is stored on the device itself (it is not synced) and applies to all connections.
    * `#!KeyboardAccessoryViewLayout*` directives defined in the SSH Config File always take precedence over the layout built with the editor.
    * Since WebSSH 33.4, the default layouts end with a third page holding the **{COMPOSE}** and **{EDIT}** keys.
    * Since WebSSH 33.1, the **Aa | ⌃** control next to the pages lets you show **icons instead of text** on the special keys that are hard to tell apart on narrow iPhone keys : `{ESC}` `{TAB}` `{CTL}` `{ALT}` `{INS}` `{DEL}` `{HOME}` `{END}` `{PGUP}` `{PGDN}`. This choice is free, stored on the device and also applies to layouts defined in the SSH Config File.

??? tip "Customising the layout by idioms (iPhone / iPad)"
    Customising the layout by idioms is also available :
    
    * For iPhone use the keyword : `#!KeyboardAccessoryViewLayoutIdiomPhone`
    * For iPad use the keyword : `#!KeyboardAccessoryViewLayoutIdiomPad`
    * The layout defined by `#!KeyboardAccessoryViewLayout` will be used as a fallback if the layout for the current idiom is not defined.

??? info "iPhone Default Layout"
    The default iPhone layout is the following :
    ```
    {ESC}{TAB}{CTL}{FN}{ARROWS}[/][:][-][|]{PJUMP}{INS}{PGUP}{PGDN}{HOME}{END}[!][*][$]{PJUMP}{COMPOSE}{EDIT}
    ```

    If VoiceOver is enabled, the default iPhone layout will be :
    ```
    {ESC}{TAB}{CTL}{LEFT}{UP}{DOWN}{RIGHT}[/][|]{PJUMP}[:][-]{FN}{INS}{PGUP}{PGDN}{HOME}{END}{PJUMP}{COMPOSE}{EDIT}
    ```

??? info "iPad Default Layout"
    The default iPad layout is the following :
    ```
    {ESC}{TAB}{CTL}{FN}[/][*]{ARROWS}[|][:][-][!]{PJUMP}{INS}{PGUP}{PGDN}{HOME}{END}[$][.][`]{PJUMP}{COMPOSE}{EDIT}
    ```

    If VoiceOver is enabled, the default iPad layout will be :
    ```
    {ESC}{TAB}{CTL}{FN}[/]{LEFT}{UP}{DOWN}{RIGHT}[|][-]{PJUMP}[*][:][!][$][.]{INS}{PGUP}{PGDN}{HOME}{END}{PJUMP}{COMPOSE}{EDIT}
    ```

## Layout Syntax
Each accessory keyboard key is defined by a **Token** and it can be one of the following :

* A Character Key Token
* A Special Key Token

A **token** can be repeated multiple times and there are no separator between tokens. You can add as many tokens as you want but it's your responsibility to ensure that the layout will fit on the screen width. "Page Jump" key token is also available to add a new page.

### Example 1 (apply to a specific connection named "MY_SERVER") :
```bash
Host MY_SERVER
    # We define a layout with some keys splited on two panels as we are using the "Page Jump" key token : {PJUMP}
    #!KeyboardAccessoryViewLayout {ESC}{TAB}{CTL}{FN}[/][*]{ARROWS}[|][:][-][!]{PJUMP}{INS}{PGUP}{PGDN}{HOME}{END}[$][.]
```

### Example 2 (apply to all connections here as we use the wildcard * character) :
```bash
Host *
    # We define a custom layout using plain directional keys instead of the all-in-one {ARROWS} key token :
    #!KeyboardAccessoryViewLayout {ESC}{TAB}{CTL}{FN}{LEFT}{UP}{DOWN}{RIGHT}[/][*]
```

## Character Keys
Character Keys are defined by the character itself surrounded by brackets : `[X]`

Just replace `X` by the character you want to add. It could be a letter, a number or a special character. No matter the case, only one character is allowed.

### Example
```bash
Host *
    # When you press a Character Key, it will be sent to the terminal :
    #!KeyboardAccessoryViewLayout [A][B][C][X][Y][Z]
```

## Special Keys
Special Keys are defined by a token surrounded by braces : `{CMD}`

Just replace `CMD` by an allowed token. See below for the list of allowed tokens.

When you press a Special Key, the corresponding action will be executed.

### Allowed Special Keys Tokens

When you press a Special Key, the corresponding action will be executed.

| Token            | Description                                                      | Required Version |
|------------------|------------------------------------------------------------------|------------------|
| {ALT}            | Alt / Meta / Option Key                                          | 32.4             |
| {ARROWS}         | The all-in-one four arrows key                                   | 23.0             |
| {BRACKETS}       | All brackets options on same key                                 | 28.3             |
| {CLEAR}          | Clear Terminal Key : Clear the screen and the scrollback of the terminal, like `⌘K`. Nothing is sent to the server, see [Clear the terminal](../../SSH/keyboard-shortcuts-combo-keys.md#clear-the-terminal) | 34.2 |
| {COMPOSE}        | Compose Key : Swap the keys for a multi-line text field to write a prompt or a long command, then send it to the terminal, see [Compose Bar](../compose-bar.md) | 33.4 |
| {COPY_ALL}       | Copy All Key : Copy the whole terminal buffer (screen + scrollback) to the clipboard | 33.2 |
| {COPY_SCREEN}    | Copy Screen Key : Copy the visible terminal screen to the clipboard | 33.2          |
| {CTL}            | Control Key                                                      | 23.0             |
| {DEL}            | Delete Key                                                       | 23.0             |
| {DOWN}           | Down Arrow Key                                                   | 23.0             |
| {EDIT}           | Edit Key : Open the graphical Keyboard Accessory Layout Editor   | 32.6             |
| {END}            | End Key                                                          | 23.0             |
| {ENTER}          | Enter Key                                                        | 28.3             |
| {ESC}            | Escape / Meta Key                                                | 23.0             |
| {FN}             | Display the function keys page                                   | 23.0             |
| {HELP}           | Help Key : Show this help page                                   | 23.0             |
| {HOME}           | Home Key                                                         | 23.0             |
| {INS}            | Insert Key                                                       | 23.0             |
| {KEYMAP}         | Key Map Key : Turn the key map of the session on and off, see [Key Maps](../key-maps.md) | 33.5 |
| {LEFT}           | Left Arrow Key                                                   | 23.0             |
| {NEW_LINE}       | New Line Key : Send a line feed (same as Shift + Enter and Ctrl + J), see [Shift + Enter for a New Line](shift-enter-new-line.md) | 33.4 |
| {PASTE}          | Paste Key : Paste the clipboard content to the terminal          | 23.0             |
| {PASTE_PASSWORD} | Paste Password Key : Paste the current connection password       | 23.0             |
| {PASTE_SLOW}     | Paste Slowly Key : Paste the clipboard in small rate-limited chunks, see [Paste Slowly](../paste-slowly-serial-devices.md) | 33.3 |
| {PGDN}           | Page Down Key                                                    | 23.0             |
| {PGUP}           | Page Up Key                                                      | 23.0             |
| {PJUMP}          | Page Jump : Add a new keys page to allow you to subdivide layout | 23.0             |
| {RIGHT}          | Right Arrow Key                                                  | 23.0             |
| {SCROLLBACK}     | Scrollback Key : Open the terminal buffer in the text viewer     | 33.2             |
| {SEARCH}         | Search Key : Open the find bar to search the terminal buffer     | 32.10            |
| {SHIFT_TAB}      | Shift + Tab (Back-Tab) Key                                       | 32.6             |
| {TAB}            | Tab Key (long press : Shift + Tab)                               | 23.0             |
| {TOGGLE_KEYBOARD}| Toggle Keyboard : Show / Hide the virtual keyboard               | 30.5             |
| {UP}             | Up Arrow Key                                                     | 23.0             |

[^1]: In order to use this functionality, you must upgrade to WebSSH 23.0.1138