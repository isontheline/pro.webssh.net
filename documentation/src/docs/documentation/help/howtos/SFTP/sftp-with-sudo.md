---
title: SFTP with sudo
seo_title: "SFTP with sudo on iPhone, iPad and Mac: Browse and Edit Root-Owned Files - WebSSH"
description: "Open the WebSSH SFTP file browser with root rights while you log in as an ordinary user: the SFTP server of the host is started through sudo, as WinSCP does. Server setup, the switch, the SSH Config directive and the errors explained."
---

# SFTP with sudo[^1]
SFTP normally works with the rights of the user you log in as. When root logins are closed on a server, which is the right thing to do, the file browser cannot open `/etc/nginx/nginx.conf` for writing, nor look inside `/root`.

With **Open SFTP with sudo**, WebSSH asks the server to start its SFTP server through `sudo` instead of the usual SFTP subsystem. You still log in as yourself, and the file browser reads and writes with the rights of root. It is the technique WinSCP uses when its SFTP server setting is given a sudo command.

??? info "WebSSH PRO"
    Opening SFTP with sudo is part of [WebSSH PRO](/documentation/pricing/).

??? warning "The file browser then has the rights of root"
    Every action of the browser, a recursive delete included, is done as root: nothing on the server stops a mistake. And the sudo rule below lets whoever logs in as that user read and write any file of the server, so protect that login as you would protect root (a key rather than a password, no shared account).

## Requirements
- [WebSSH PRO](/documentation/pricing/).
- The **Next** SSH engine, which is the default one. If the connection was set to Legacy, change it back in its **Security** options, under **SSH Engine**.
- A connection with the **SFTP** role.
- On the server, a sudo rule that lets your user run the SFTP server **without a password**. WebSSH cannot type a sudo password here: the SFTP session has no terminal to ask it in.

## Prepare the server
### 1. Find the SFTP server program
It is a file named `sftp-server`. Its place depends on the system:

| System | Path |
| --- | --- |
| Debian, Ubuntu, Raspberry Pi OS | `/usr/lib/openssh/sftp-server` |
| RHEL, Rocky Linux, AlmaLinux, Fedora, Amazon Linux | `/usr/libexec/openssh/sftp-server` |
| Alpine, Arch Linux, openSUSE | `/usr/lib/ssh/sftp-server` |
| macOS, FreeBSD, OpenBSD | `/usr/libexec/sftp-server` |

To check on your server:

```bash
ls -l /usr/lib/openssh/sftp-server /usr/libexec/openssh/sftp-server /usr/lib/ssh/sftp-server /usr/libexec/sftp-server 2>/dev/null
```

### 2. Allow it in sudo
Create a rule for your user with `visudo`, which checks the syntax before saving:

```bash
sudo visudo -f /etc/sudoers.d/webssh-sftp
```

One line, with your user name and the path found above:

```
alice ALL=(root) NOPASSWD: /usr/lib/openssh/sftp-server
```

The rule allows this one program, as root, without a password. It does not let `alice` run anything else through sudo.

### 3. Check it
Logged in as that user:

```bash
sudo -n -l /usr/lib/openssh/sftp-server
```

It prints the path when the rule works. Anything else, `sudo: a password is required` or nothing at all, means it does not: check the user name and the path of the rule.

## Turn it on for a connection
1. Edit your connection
2. Open **Security**
3. Enable **Open SFTP with sudo**
4. Go back and save the connection
5. Launch its SFTP role

WebSSH finds the SFTP server program by itself, in the places of the table above, and starts it with `sudo -n`.

The switch is shown for a connection that has the SFTP role. Like the rest of the connection, it is synced with [iCloud](/documentation/help/iCloud/).

## Or with the SSH Config File
When the program is somewhere else, or when you want another command than `sudo`, give the whole command in your [WebSSH SSH Config File](/documentation/help/SSH/ssh-config-file/):

```
Host web-*
    #!SFTPServer "sudo -n /usr/libexec/openssh/sftp-server"
```

- The command is run as it is written. Keep `-n` with sudo: without it, a sudo that wants a password waits for an answer nobody can give.
- The line takes precedence over the switch. The **Security** screen of the connection shows it when it applies.
- `#!SFTPServer none` asks for the ordinary SFTP, even when the switch is on.

## How to know the browser works as root
Open the **⋯** menu of the file browser and choose **Connection Info**: **Transport** reads `SFTP (sudo)`.

The browser still opens in the home directory of your user, or in your [startup folder](/documentation/help/howtos/SFTP/startup-folder-path/): the SFTP server keeps the directory of the login. Browse to `/etc`, `/root` or `/var/log` from there.

## What it applies to
Only the **SFTP** role of the connection. The following keep the rights of your user:

- the file browser opened from a terminal (**Browse Files**) and files dropped onto a terminal;
- the [SCP](/documentation/help/howtos/scp-file-browser/) role;
- the files tools of the AI assistants and the file nodes of the [Workflows](/documentation/workflows/).

## When it does not open
WebSSH never opens the files without sudo in its place: the connection sheet says why, with the words of the server.

| Message | Cause and remedy |
| --- | --- |
| `sudo: a password is required` | sudo wants a password for this command, or does not allow it at all: both say the same thing. Check the rule with `sudo -n -l` and the path it names |
| `sudo: a terminal is required to read the password` | Same cause, with a command written without `-n` |
| `… sftp-server: not found` (exit status 127) | The path of your `#!SFTPServer` line does not exist on this server |
| *The SFTP server program was not found on this server* | The switch is on and the program is in none of the usual places: give its command with a `#!SFTPServer` line |
| *the command did not answer as an SFTP server* | The command runs but something else is written first, often by a start-up file of the shell (`.bashrc`) that prints text even without a terminal |
| *Opening SFTP with sudo needs the Next engine* | The connection, or the jump host it goes through, is set to the Legacy engine |

[^1]: Available since WebSSH 34.0
