---
title: "Hardware Keys"
seo_title: "SSH Keys in the Secure Enclave or on a FIDO2 Security Key (YubiKey) - WebSSH"
description: "Create an SSH key that cannot be read or copied: in the Secure Enclave of your iPhone, iPad or Mac, or on a FIDO2 security key such as a YubiKey. What each one needs and what it does not do."
---

# Hardware Keys[^1]
A hardware key is an SSH key whose private part never enters WebSSH. A chip makes it and keeps it, and WebSSH can only ask that chip for a signature. Nothing can read or copy the key, not even WebSSH.

WebSSH knows two kinds:

| | Secure Enclave | Security Key |
| --- | --- | --- |
| What holds the key | The chip of your iPhone, iPad or Mac | A FIDO2 security key, such as a YubiKey |
| Where it works | On the device that made it | On every device you present the security key to |
| What it asks before signing | Face ID, Touch ID or the passcode, or nothing | A touch, with or without the PIN of the security key |
| Type of the SSH key | `ecdsa-sha2-nistp256` | `sk-ecdsa-sha2-nistp256@openssh.com` |
| What the server needs | Any server that accepts ECDSA keys | OpenSSH, tested with 9.2 and later |

Both are free: no [WebSSH PRO](/documentation/pricing/) is needed.

## Requirements
- The **Next** SSH engine, which is the default one. If a connection was set to Legacy, change it back in its **Security** options, under **SSH Engine**.
- For a Secure Enclave key: a device that has a Secure Enclave.
- For a security key: a FIDO2 security key. It connects over USB on iPhone, iPad and Mac, and over NFC on iPhone.

## Create a hardware key
1. Go to WebSSH Settings (gear icon)
2. Choose **SSH Keys**
3. Press the add button and choose to generate a key
4. In the **Hardware** menu, choose **Secure Enclave** or **Security Key**
5. Press **Generate**

The sheet of the new key then opens, with its public key. Copy it and add it to the `~/.ssh/authorized_keys` of your servers, as for any SSH key. You can also use [ssh-copy-id](/documentation/help/SSH/ssh-copy-id/) from a session that already logs in another way.

A hardware key has no passphrase and no choice of algorithm: both kinds are ECDSA 256 bits.

## Secure Enclave
### How it asks
Two choices are made when the key is created:

- **Ask for Confirmation**: Face ID, Touch ID or the passcode of the device is asked before the key signs. Turned off, the key signs as soon as the device is unlocked.
- **Ask Again**: how long one confirmation lasts, from **Every Time** to **After 5 Minutes**. With a few seconds, a group of connections opened together asks once.

**Ask for Confirmation** is part of the key and cannot be changed later.

### On your other devices
The key never leaves the device that made it. [iCloud](/documentation/help/iCloud/) syncs its name and its public key, so your other devices list it, but they cannot sign with it.

To use the same connection from another device:

1. On that device, open the key in **SSH Keys**, or try to connect: WebSSH offers **Create a Key for This Device**
2. Create the key. It joins the same entry, which then lists one public key per device
3. Add the public key of the new device to your servers, from a device that can already log in

Each device signs with its own key. The connection keeps pointing at the same entry.

### If the device is lost, erased or replaced
The key is lost with it, and cannot be recovered: it is in no backup and no export. Keep another way into your servers, or a key for a second device.

## Security Key
### How it works
WebSSH asks the system to talk to the security key. The system shows its own sheet: insert or bring the security key close, type its PIN if asked, then touch it.

When that sheet is needed, the sheet of WebSSH that is on screen steps aside and comes back afterwards. During a login, the connection sheet disappears for the time you touch the security key.

### The PIN
**Ask for the PIN** is on by default: the PIN of the security key is asked, then a touch, each time the key signs. Turned off, a touch is enough.

It can be changed later from the sheet of the key, in **SSH Keys**. WebSSH asks for Face ID, Touch ID or the passcode of the device before it changes.

??? warning "Servers that require user verification"
    A server can require that the user was verified, with `verify-required` on a line of `authorized_keys` or `PubkeyAuthOptions verify-required` in `sshd_config`. Such a server refuses a signature made without the PIN: keep **Ask for the PIN** on for it.

### On your other devices
The same key works on all your devices. [iCloud](/documentation/help/iCloud/) syncs its entry, which holds nothing secret, and the security key signs wherever you present it. There is one public key to install, whatever the number of devices.

### What a security key needs on the server
- The public key in `~/.ssh/authorized_keys`, as for any key. Its line starts with `sk-ecdsa-sha2-nistp256@openssh.com`.
- An OpenSSH server. WebSSH is tested with OpenSSH 9.2 and later.
- A server that accepts the signatures of security keys, which is the default. To check:

```bash
sudo sshd -T | grep -i pubkeyacceptedalgorithms
```

The list must hold `sk-ecdsa-sha2-nistp256@openssh.com` and `webauthn-sk-ecdsa-sha2-nistp256@openssh.com`.

### What is not supported
- **A key made elsewhere.** A key created with `ssh-keygen -t ecdsa-sk` or `-t ed25519-sk` on a computer cannot be imported. The key must be created by WebSSH.
- **Resident keys.** WebSSH does not read the keys stored on a security key.
- **Ed25519.** A key made through WebSSH is always ECDSA 256 bits.
- **Using the key outside WebSSH.** A key created by WebSSH is used from WebSSH only: `ssh` on a computer cannot use it.

### If you delete the key
The key stays on the security key, but WebSSH can no longer ask for it. Remove its line from the `authorized_keys` of your servers.

## Where a hardware key is used
A hardware key logs in wherever the key of a connection does: terminal, SFTP, SCP, port forwarding, Run on Hosts.

It is never used:

- By a session nobody is in front of: [Workflows](/documentation/workflows/) and Shortcuts. The chip or the security key must be able to ask you.
- With VPN over SSH.
- With the Legacy SSH engine.
- While WebSSH is locked or in the background. On iPhone and iPad, keep WebSSH in front while you log in.

When a hardware key cannot sign, the login ends with a sentence that says why. WebSSH never asks for a password in its place.

Hardware keys are not written to the files WebSSH exports: the connection is exported with the name of its key, without the key.

## With agent forwarding
Both kinds can be offered by [Agent Forwarding](/documentation/help/SSH/agent-forwarding/). WebSSH asks you to allow each signature first, then the hardware asks in its own way.

- A Secure Enclave key is offered by the device that holds it.
- A security key is offered on every device. **The server you run `ssh` on needs OpenSSH 10.3 or later**: an older `ssh` refuses the signature of a security key that comes from an agent. See [Agent Forwarding: Troubleshooting](/documentation/help/SSH/agent-forwarding-troubleshooting/#security-keys).

## When a login fails
| What WebSSH says | What to do |
| --- | --- |
| The key is held by the Secure Enclave of another device | Create a key for this device (see [On your other devices](#on-your-other-devices)) |
| The key is only used by sessions you open yourself | Workflows and Shortcuts cannot use a hardware key: choose another key for that connection |
| WebSSH must be unlocked and in front | Bring WebSSH to the front and connect again |
| The key was not confirmed, or the security key was not presented | Face ID, Touch ID or the system's sheet was cancelled, or nobody answered. Connect again |
| The key cannot be used with VPN over SSH | Choose another key for the connection, or turn VPN over SSH off |
| The login is refused by the server | The server does not know the public key, or does not accept its type. For a security key, check [what it needs on the server](#what-a-security-key-needs-on-the-server) |

To see why a server refuses a key, read what it logged:

```bash
sudo journalctl -u ssh -n 50 --no-pager
```

Use `-u sshd` where the service has that name, or read `/var/log/auth.log` or `/var/log/secure` on systems without `journalctl`.

[^1]: Available since WebSSH 34.0
