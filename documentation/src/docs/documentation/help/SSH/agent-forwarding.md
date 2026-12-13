---
title: "Agent Forwarding"
seo_title: "SSH Agent Forwarding (ssh -A) on iPhone, iPad and Mac - WebSSH"
description: "Use your SSH keys from a remote server without copying them there: WebSSH forwards its agent, lets you choose the keys it offers and asks you before each signature."
---

# Agent Forwarding[^1]
Agent forwarding lets a program running on a server use the SSH keys stored in WebSSH, without the keys ever being copied to that server. From a bastion you can `ssh` to another machine, `git pull` over SSH or run `rsync`, exactly as you would with `ssh -A` on a computer.

The private keys stay on your device. The server only sees the list of public keys WebSSH offers, and asks WebSSH to sign when a program needs one of them. WebSSH asks you before each signature.

??? info "WebSSH PRO"
    Agent forwarding is part of [WebSSH PRO](/documentation/pricing/).

??? warning "Only forward your agent to servers you trust"
    While the session is open, anyone with administrator rights on that server can ask your keys for a signature. WebSSH shows you every request and signs nothing you have not allowed, so allow only what you started yourself.

## Requirements
- [WebSSH PRO](/documentation/pricing/).
- The **Next** SSH engine, which is the default one. If the connection was set to Legacy, change it back in its **Security** options, under **SSH Engine**.
- A terminal session. The agent is not forwarded on SFTP and SCP sessions, port forwardings, VPN over SSH or persistent (mosh) sessions. With a jump host, the agent goes to the final server only, never to the hops.
- A server that allows it: `AllowAgentForwarding` of `sshd` is `yes` by default.

## Turn it on for a connection
1. Edit your connection
2. Open **Security**
3. Enable **Agent Forwarding**
4. Go back and save the connection
5. Connect, or reconnect if the session is already open

A session gets its agent when it opens: turning the switch on does nothing for a terminal that is already connected.

### From the SSH Config File
The same can be written in your [SSH Config File](/documentation/help/SSH/ssh-config-file/), for every connection whose name matches the `Host` pattern:

```ssh_config
Host bastion-*
    ForwardAgent yes
```

`ForwardAgent yes` and `ForwardAgent no` win over the switch of the connection. Any other value (a socket path, a variable) is ignored.

## Choose the keys offered
By default a connection offers:

1. The key it logs in with, if it uses one
2. The keys checked in **WebSSH Settings > Security > Agent Keys**

To decide for one connection only, open its **Security** options, then **Offered Keys**, and choose **A list for this connection**. The connection then offers exactly the keys checked there. Its own key is checked to begin with and can be unchecked, for instance to log in to a bastion with one key and offer another one to the servers behind it.

The fewer keys you offer, the better: a server lists every key it is offered, and the next server gives up after a few keys that it does not know.

### Hardware keys
A key held by the Secure Enclave or by a security key can be offered too (see [Hardware Keys](/documentation/help/SSH/hardware-keys/)):

- A Secure Enclave key is offered by the device that holds it. On your other devices it is skipped.
- A security key is offered on every device. For it, the server you run `ssh` on needs **OpenSSH 10.3 or later**: an older `ssh` refuses the signature of a security key that comes from an agent.

## Allow a signature
Each time a program on the server wants to use one of your keys, WebSSH shows a sheet with:

- The session that asks
- The key, by the name it has in WebSSH
- The user the program logs in as
- The host key fingerprint of the server it logs in to, when the server you are connected to runs OpenSSH 8.9 or later. It is the fingerprint `ssh` prints in the terminal the first time it meets that server, so you can compare the two.

You then choose between **Deny** and **Allow**. Turn on **Don't ask again for this key during this session** before you allow, and the key signs without a question until the session ends.

Good to know about this sheet:

- Listing the keys (`ssh-add -l`) never asks anything. Only a signature does.
- Without an answer within two minutes, the request is refused.
- A request is refused while WebSSH is locked or in the background. On iPhone and iPad, keep WebSSH in front while a remote command needs your key.
- A key protected by a passphrase that WebSSH does not remember asks for it in the same sheet, the first time it is used. The key the connection logs in with reuses the passphrase you typed at login.
- A [hardware key](/documentation/help/SSH/hardware-keys/) asks in its own way once you have allowed the request: Face ID or Touch ID for a Secure Enclave key, the system's sheet for a security key. **Don't ask again for this key during this session** skips the sheet of WebSSH, never the hardware.
- **Don't ask again for this key during this session** is forgotten when the session is closed or reconnected.
- **Allow** answers one second after the sheet appears, so that a key pressed too early does not allow a request you have not read.
- Your key never leaves your device: only the signature is sent to the server.

## See and change the keys during a session
On the terminal, press the "..." ellipsis button, choose **Tools**, then **Agent Keys**. On macOS it is also in the **Connection** menu.

The sheet lists the keys the session offers right now. From there you can:

- Add one of your other keys with the add button at the top right. The server sees it at once.
- Stop offering a key from its context menu (long press or right click).
- Choose **Always Offer These Keys for This Connection** to save the list you ended up with. Otherwise your changes last until the session closes.

On a session that does not forward its agent, the same sheet tells you why.

## Check that it works
Once connected, run this on the server:

```bash
ssh-add -l
```

It should list your keys, by the name they have in WebSSH. The **Connection Info** sheet of the terminal also shows **Agent Forwarding: Active** in its Security section.

If it does not, see [Agent Forwarding: Troubleshooting](/documentation/help/SSH/agent-forwarding-troubleshooting/).

## Good to know
- When agent forwarding cannot be set up (no PRO, a server that refuses it), the connection still opens, without the agent.
- The server cannot change what WebSSH offers: `ssh-add -D`, `ssh-add -x` or adding a key from the server all fail.
- To go further than the first server, the `ssh` you run there must forward the agent too: `ssh -A next-server`, or `ForwardAgent yes` in the `~/.ssh/config` of that server.
- The list of a connection is synced with [iCloud](/documentation/help/iCloud/) like the rest of the connection. The list of **WebSSH Settings** belongs to each device. A key that is not on a device is simply skipped there.

[^1]: Available since WebSSH 34.0
