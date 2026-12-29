---
title: "Agent Forwarding: Troubleshooting"
seo_title: "Troubleshoot SSH Agent Forwarding: Commands to Find What Is Wrong - WebSSH"
description: "Commands to run on the server when agent forwarding does not work with WebSSH: check SSH_AUTH_SOCK, ssh-add -l, AllowAgentForwarding, authorized_keys options, sudo and tmux."
---

# Agent Forwarding: Troubleshooting
[Agent forwarding](/documentation/help/SSH/agent-forwarding/) involves three parties: WebSSH, the server you are connected to, and the server you want to reach from there. The commands below tell you which one says no. Run them **on the server you are connected to**, in the WebSSH terminal, unless stated otherwise.

## 1. Does the session have an agent?
```bash
echo "$SSH_AUTH_SOCK"
```

- A path such as `/tmp/ssh-XXXXaBcDeF/agent.12345`: the server accepted the forwarding. Go to [step 2](#2-does-the-agent-offer-your-keys).
- Nothing: the session has no agent. Go to [step 3](#3-the-session-has-no-agent).

## 2. Does the agent offer your keys?
```bash
ssh-add -l
```

| Answer | Meaning |
| --- | --- |
| One line per key, with its fingerprint and its name in WebSSH | The agent works. If a login still fails, go to [step 4](#4-the-keys-are-listed-but-the-login-fails) |
| `The agent has no identities.` | The agent is forwarded but offers no key. Check the keys of the connection (**Security > Offered Keys**), or add one from **Tools > Agent Keys** |
| `Could not open a connection to your authentication agent.` | `SSH_AUTH_SOCK` is empty: the session has no agent. See [step 3](#3-the-session-has-no-agent), or [sudo](#5-sudo-tmux-and-screen) if the command runs under `sudo` |
| `Error connecting to agent: No such file or directory` | `SSH_AUTH_SOCK` points to the socket of a session that was closed. See [tmux and screen](#5-sudo-tmux-and-screen) |

To print the public keys themselves, for instance to add one to the `authorized_keys` of another server:

```bash
ssh-add -L
```

## 3. The session has no agent
### Ask WebSSH first
On the terminal, press the "..." ellipsis button, choose **Tools**, then **Agent Keys**. When the session has no agent, the sheet gives the reason:

| What the sheet says | What to do |
| --- | --- |
| This session does not forward its agent | Enable **Agent Forwarding** in the **Security** options of the connection, or add `ForwardAgent yes` to your [SSH Config File](/documentation/help/SSH/ssh-config-file/), then reconnect |
| Agent forwarding needs the Next engine | Set **SSH Engine** back to Next (or to inherit) in the **Security** options of the connection, then reconnect |
| Agent forwarding is a PRO feature | See [WebSSH PRO](/documentation/pricing/), or [restore your purchases](/documentation/help/restore-purchases/) |
| The server does not allow agent forwarding | Continue below |
| The agent could not be forwarded | Reconnect. If it happens again, read the WebSSH logs (see the end of this page) |
| A terminal opened from a file session does not forward the agent | The terminal was opened with **Open Terminal** from the file browser. Open the connection as a terminal instead |

The same reason is shown in the **Connection Info** sheet, in its Security section, and written in the WebSSH logs (**Settings > Maintenance > Log Reports**).

Also check that nothing turns it off in your SSH Config File: a `ForwardAgent no` under a `Host` pattern that matches the connection wins over the switch.

### What the server is configured to do
```bash
sudo sshd -T | grep -i allowagentforwarding
```

`allowagentforwarding yes` is what you want. This prints the global configuration only: a `Match` block can say otherwise for your user or your address. To see what applies to a given connection:

```bash
sudo sshd -T -C user=alice,host=client.example.com,addr=203.0.113.10 | grep -i allowagentforwarding
```

Replace `alice` with your user on the server and `203.0.113.10` with the address you connect from (`echo $SSH_CLIENT` prints it).

To find where it is set:

```bash
sudo grep -rniE "allowagentforwarding|^match" /etc/ssh/sshd_config /etc/ssh/sshd_config.d/ 2>/dev/null
```

After changing the configuration, check it and reload the server. The service is named `ssh` on Debian and Ubuntu, `sshd` on most other systems:

```bash
sudo sshd -t && sudo systemctl reload ssh
```

Then reconnect from WebSSH: a session gets its agent when it opens.

### What your key is allowed to do
A key can be forbidden to forward the agent in `authorized_keys`, whatever `sshd_config` says:

```bash
grep -nE "no-agent-forwarding|restrict" ~/.ssh/authorized_keys
```

Remove `no-agent-forwarding` from the line of the key you log in with. If the line starts with `restrict`, add `agent-forwarding` after it:

```
restrict,pty,agent-forwarding ssh-ed25519 AAAA... my-key
```

### What the server logged
```bash
sudo journalctl -u ssh -n 50 --no-pager
```

Use `-u sshd` where the service has that name, or read `/var/log/auth.log` or `/var/log/secure` on systems without `journalctl`.

## 4. The keys are listed but the login fails
Ask `ssh` what it does with the agent:

```bash
ssh -v user@next-server 2>&1 | grep -iE "agent|offering|accepts|denied|sign|failures"
```

| What you read | Meaning |
| --- | --- |
| `Will attempt key: my-key ED25519 SHA256:... agent` | `ssh` found the key in the forwarded agent |
| `Offering public key: my-key ...` then `Server accepts key: my-key ...` | The next server knows the key. WebSSH now asks you to allow the signature |
| `sign_and_send_pubkey: signing failed for ED25519 "my-key" from agent: agent refused operation` | WebSSH refused: you chose **Deny**, nobody answered within two minutes, or WebSSH was locked or in the background |
| `Offering public key` for each key, never `Server accepts key`, then `Permission denied (publickey)` | The next server does not know any of your keys. Add the right line of `ssh-add -L` to its `~/.ssh/authorized_keys` |
| `Received disconnect ... Too many authentication failures` | The next server gave up before reaching the right key. Offer fewer keys: **Security > Offered Keys > A list for this connection** |
| `agent key ECDSA-SK SHA256:... returned incorrect signature type`, then `signing failed for ECDSA-SK "my-key" from agent: signature algorithm not supported` | The key is held by a security key, and the `ssh` of this server is older than OpenSSH 10.3. See [Security keys](#security-keys) |

For a Git host, the same test without a shell:

```bash
ssh -T git@github.com
```

To recognise the server named in the WebSSH sheet, compare the host key fingerprint it shows with the ones of the server you meant to reach:

```bash
ssh-keyscan next-server 2>/dev/null | ssh-keygen -lf -
```

To go one server further, the `ssh` you run on the first server must forward the agent too:

```bash
ssh -A user@next-server
```

### Security keys
A [security key](/documentation/help/SSH/hardware-keys/#security-key) signs in a form that the `ssh` program accepts from an agent since OpenSSH 10.3. With an older one, you allow the request, touch the security key, and `ssh` then drops the signature without sending it:

```
agent key ECDSA-SK SHA256:... returned incorrect signature type
sign_and_send_pubkey: signing failed for ECDSA-SK "my-key" from agent: signature algorithm not supported
```

Check the version on the server you are connected to:

```bash
ssh -V
```

What can be done:

- Update OpenSSH on that server to 10.3 or later. On Debian 13, it is in the `trixie-backports` suite.
- Or offer another key to that server: an ordinary key, or a Secure Enclave key.

Logging in directly with the security key is not concerned: only its use through the agent is.

## 5. sudo, tmux and screen
### sudo
`sudo` does not pass `SSH_AUTH_SOCK` to the command it runs, so `sudo git pull` finds no agent. Keep the variable for that command:

```bash
sudo --preserve-env=SSH_AUTH_SOCK git pull
```

### tmux and screen
A shell inside tmux or screen keeps the `SSH_AUTH_SOCK` it was started with. After you reconnect and attach to the same session, that socket is gone:

```bash
ls -l "$SSH_AUTH_SOCK"
```

`No such file or directory` confirms it. In tmux, take the socket of the new connection:

```bash
eval "$(tmux show-environment -s SSH_AUTH_SOCK)"
```

New tmux windows get the right value by themselves; only the shells that were already open need this. In screen, open a new shell outside screen, print `echo $SSH_AUTH_SOCK` and export that value in the old one.

## Still stuck?
[Enable verbose logging](/documentation/help/howtos/enabling-verbose-logging/), reproduce, and read the WebSSH logs: they say whether the agent was forwarded and how many keys were offered, why a session opened without its agent, and when a signature was refused because WebSSH was locked or in the background.
