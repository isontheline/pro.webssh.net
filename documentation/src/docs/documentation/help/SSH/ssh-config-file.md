---
title: SSH Config File
description: "Define default or overriding values for your WebSSH connections with an SSH config file, synced across your devices through iCloud."
---

# SSH Config File

??? tip "Synced through iCloud"
    If you have enabled iCloud inside WebSSH your SSH Config File will be synced on all your devices.

??? tip "Import / Export"
    This file never creates connections by itself. To turn existing `ssh_config` aliases into WebSSH connections, or to write all your WebSSH connections into a single `ssh_config` file, use the `webssh import sshconfig` and `webssh export sshconfig` commands of mashREPL : [Import](/documentation/help/howtos/mashREPL/import/) / [Export](/documentation/help/howtos/mashREPL/export/).

??? warning "Configuration Overwrite"
    When you define a SSH Config File inside WebSSH, it will overwrite the default configuration you have done inside each matched connections.

    For example, if you have defined a SSH Config File with a RemoteCommand but you have already defined a RemoteCommand inside a connection, the connection RemoteCommand will be overwritten by the SSH Config File RemoteCommand.

    This overwrite only happens when launching a connection. If you edit a connection, you won't see the SSH Config File values.

Since WebSSH 20.6 you can setup a SSH Config File in order to define default - or to override - values for your connections.

In order to edit the WebSSH SSH Config File just need to :

1. Open WebSSH Settings :gear:
2. Scroll to "SSH" settings section
3. Tap on "Edit /etc/ssh/ssh_config"

# Supported Features [^1]
| Keyword | Type | Expected value | Since | Example usage |
| --- | --- | --- | --- | --- |
| [Ciphers](https://man.openbsd.org/cgi-bin/man.cgi/OpenBSD-current/man5/ssh_config.5#Ciphers) | String | List of ciphers to use. Comma separated | 27.4 | [See Ciphers](/documentation/help/SSH/supported-algorithms/#ciphers) |
| [ForwardAgent](https://man.openbsd.org/cgi-bin/man.cgi/OpenBSD-current/man5/ssh_config.5#ForwardAgent) | String | `yes` or `no`. Wins over the Agent Forwarding switch of the connection. Any other value is ignored. See [Agent Forwarding](/documentation/help/SSH/agent-forwarding/) | 34.0 | `ForwardAgent yes` |
| [Host](https://man.openbsd.org/cgi-bin/man.cgi/OpenBSD-current/man5/ssh_config.5#Host) | String | Connection name (aka alias) pattern. See below for examples. | 20.6 | `Host MY_SERVER_NAME` |
| [HostKeyAlgorithms](https://man.openbsd.org/cgi-bin/man.cgi/OpenBSD-current/man5/ssh_config.5#HostKeyAlgorithms) | String | List of host key algorithms to use. Comma separated | 27.4 | [See HostKeyAlgorithms](/documentation/help/SSH/supported-algorithms/#hostkeyalgorithms) |
| [Hostname](https://man.openbsd.org/cgi-bin/man.cgi/OpenBSD-current/man5/ssh_config.5#Hostname) | String | Connection host | 20.6 | `Hostname my.host.com` |
| [KexAlgorithms](https://man.openbsd.org/cgi-bin/man.cgi/OpenBSD-current/man5/ssh_config.5#KexAlgorithms) | String | List of key exchange algorithms to use. Comma separated | 27.4 | [See KexAlgorithms](/documentation/help/SSH/supported-algorithms/#kexalgorithms) |
| [MACs](https://man.openbsd.org/cgi-bin/man.cgi/OpenBSD-current/man5/ssh_config.5#MACs) | String | List of MACs to use. Comma separated | 27.4 | [See MACs](/documentation/help/SSH/supported-algorithms/#macs)  |
| [Port](https://man.openbsd.org/cgi-bin/man.cgi/OpenBSD-current/man5/ssh_config.5#Port) | Integer | Connection port | 20.6 | `Port 2222` |
| [RemoteCommand](https://man.openbsd.org/cgi-bin/man.cgi/OpenBSD-current/man5/ssh_config.5#RemoteCommand) | String | The command to launch instead of requesting a default Shell | 20.6 | `RemoteCommand /bin/bash` |
| [SetEnv](https://man.openbsd.org/cgi-bin/man.cgi/OpenBSD-current/man5/ssh_config.5#SetEnv) | String | Environment variable to set. Sent when a terminal session opens and, since 34.2 with the Next SSH engine, with the commands of [Run on Hosts](/documentation/help/howtos/run-snippet-on-multiple-hosts/) and of the SSH nodes of the [Workflows](/documentation/workflows/). The server only takes the variables its `AcceptEnv` allows | 23.6 | `SetEnv MY_ENV="Awesome!"` |
| [User](https://man.openbsd.org/cgi-bin/man.cgi/OpenBSD-current/man5/ssh_config.5#User) | String | Connection user | 20.6 | `User myuser` |

## Host Patterns
> ℹ️ **New in WebSSH 29.6:** You can now use **regular expressions** in `Host` patterns by wrapping them with slashes.  
> This allows advanced matching beyond the standard `*` and `?` wildcards.

- Patterns without slashes behave like OpenSSH (`*`, `?`, `!`)
- Patterns wrapped in `/.../` are treated as full regular expressions
- `!` still works to exclude matching hosts

> ⚠️ Be sure to escape special regex characters like `.` or `+` when needed.

### Standard wildcard pattern
```ssh
Host *.example.com
    User defaultuser
```

### Regex pattern: matches prod-01.example.com, prod-99.example.com, etc.
```ssh
Host /^prod-[0-9]+.example.com$/
    User deploy
```

### Negated regex pattern: excludes test-* hosts
```ssh
Host !/^test-.*/
    User production
```

### Insensitive regex pattern: matches both prod-01.example.com and PROD-01.EXAMPLE.COM
```ssh
Host /(?i)^prod-[0-9]+.example.com$/
    User deploy
```

# Special Features 
All special features are prefixed by `#!` and are not part of the SSH Config File specification.

| Keyword | Type | Expected value | Since | Example usage |
| --- | --- | --- | --- | --- |
| #!AltArrowKeysMode | String | Encoding used when sending ALT + Arrow keys. Possible values : `readline` (words motion : `ESC b` / `ESC f`), `csi` (standard xterm modifier sequences `\e[1;3A-D` understood by Zellij / tmux / byobu) | 32.4 | `#!AltArrowKeysMode csi` |
| #!BackgroundColor | String | Terminal background color. Any CSS value. | 22.4 | `#!BackgroundColor pink` |
| #!BadgeColor | String | Terminal badge color. Any CSS value. | 29.6 | `#!BadgeColor red` |
| #!BadgeContent | String | Terminal badge content. Any text value. | 29.6 | `#!BadgeContent "My Server - Production"` |
| #!BadgeFontSize | Integer | Terminal badge font size in pixels. | 29.6 | `#!BadgeFontSize 14` |
| #!BadgePosition | String | Terminal badge position. Possible values : `top-left`, `top-center`, `top-right`, `bottom-left`,  `bottom-center`, `bottom-right`| 29.6 | `#!BadgePosition top-right` |
| #!ColorTheme | String | Terminal color theme. Possible values : any valid theme name | 24.5 | `#!ColorTheme "GITHUB DARK"` |
| #!CursorColor | String | Terminal cursor color. Any CSS value. | 22.4 | `#!CursorColor magenta` |
| #!CursorKeysMode | String | Terminal cursor keys mode. Possible values : `normal`, `application` | 24.5 | `#!CursorKeysMode application` |
| #!FixedSize | String | Fixed terminal size (cols **x** rows) | 21.4 | `#!FixedSize 80x25` |
| #!FontSize | Integer | Font size in pixels | 21.1 | `#!FontSize 14` |
| #!ForegroundColor | String | Terminal foreground color. Any CSS value. | 22.4 | `#!ForegroundColor grey` |
| #!KeyboardAccessoryViewLayout | String | Keyboard accessory view layout. See [Keyboard Accessory View Customisation](/documentation/help/howtos/SSH/customise-keyboard-accessory-view-layout/) | 23.0 | `#!KeyboardAccessoryView {ESC}{TAB}{CTL}{FN}[/][*]{ARROWS}[|][:][-][!]{PJUMP}{INS}{PGUP}{PGDN}{HOME}{END}[$][.]` |
| #!KeyboardAccessoryViewLayoutIdiomPad | String | Same as above (overwrites) but only apply to iPad devices | 23.0 | See above |
| #!KeyboardAccessoryViewLayoutIdiomPhone | String | Same as above (overwrites) but only apply to iPhone devices | 23.0 | See above |
| #!SFTPPort | Integer | Port used for SFTP connections when SFTP is served on a different port than SSH (dedicated SFTP daemon). Overrides `Port` for SFTP launches only, SCP keeps the SSH port. | 33.2 | `#!SFTPPort 2022` |
| #!SFTPServer | String | Command the server runs in place of its SFTP subsystem, for SFTP launches only: the SFTP server of the host started through sudo, so that the file browser works with the rights of root. Takes precedence over the **Open SFTP with sudo** switch of the connection; `none` asks for the ordinary SFTP. See [SFTP with sudo](/documentation/help/howtos/SFTP/sftp-with-sudo/) | 34.0 | `#!SFTPServer "sudo -n /usr/lib/openssh/sftp-server"` |
| #!SFTPTextEditorDefaultFileExtensions | String | Default file extensions for SFTP text editor. It will allow you to bypass the "Are you sure to edit?" dialog. Comma-separated values. The list replaces the built-in one: repeat the usual extensions you still want. To choose the syntax highlighting of an extension as well, see [Syntax highlighting for your own file types](/documentation/help/howtos/SFTP/syntax-highlighting-file-types/) | 23.0 | `#!SFTPTextEditorDefaultFileExtensions .txt,.json,.md` |
| #!RemoteCharacterSet | String | Remote character set to use. Only applicable to telnet connections. Possible values : `UTF-8`, `CP437` | 26.2 | `#!RemoteCharacterSet CP437` |
| #!TermType | String | $TERM environment variable value | 21.4 | `#!TermType xterm-256color` |
| #!WeakAlgorithms | String | [Algorithms policy](/documentation/help/SSH/unable-to-agree-upon-client-to-server/) for the matching connections, whatever the app setting and the connection say. Possible values : `exclude` (Strict), `compatible` (since 34.0), `allow` (Allow All) | 33.6 | `#!WeakAlgorithms allow` |

[^1]: Based on [OpenBSD ssh_config Man](https://man.openbsd.org/cgi-bin/man.cgi/OpenBSD-current/man5/ssh_config.5?query=ssh_config&sec=5)
