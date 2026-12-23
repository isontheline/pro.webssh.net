---
title: Ask for the User at Connection
seo_title: "Ask for the User at Connection: One Saved Server, Several Users - WebSSH"
description: "Leave the User field of a connection empty and WebSSH asks which user to log in with each time you connect, on iPhone, iPad and Mac. One saved server for several users, nothing remembered."
---
# Ask for the User at Connection

??? abstract "What is it?"
    Since WebSSH 34.2[^1], a connection saved with an **empty User field** asks for the user each time you launch it. One saved server is enough when you log in with several users: no need to keep one connection per user. It is free.

## How to use it

1. Edit your connection (or create a new one) and leave the **User** field empty
2. Launch the connection: WebSSH asks for the user before connecting
3. Type the user, then **Continue**

The connection then goes on as usual: with the private key of the connection, or with the password that WebSSH asks for when the server wants one.

!!! info "Nothing is remembered"
    The user you type is used for this session only. It is not saved on the connection, not synced through iCloud and not suggested the next time. If you always log in with the same user, type it in the **User** field of the connection instead.

## What asks, and when

* Every kind of launch asks: terminal (SSH and persistent sessions), SFTP, SCP, port forwardings and VPN over SSH. Telnet has no User field and is not concerned.
* The user is asked **again at every launch** from your servers list, so you can open two sessions of the same server with two users.
* A session that **reconnects** (the `r` key on a closed session, or **Restart connection**) keeps the user it was opened with.
* A [jump host](../../guides/ssh-jump-host-bastion-iphone-ipad-mac.md) saved without a user asks too, when its turn comes. The host the question is about is shown above the field.
* An address without a user typed in the search field, or opened as a [deep link](use-deep-linking.md), asks the same way:

```
ssh://my.server.com
```

??? question "I am not asked, WebSSH logs in with another user"
    Your [SSH Config File](../SSH/ssh-config-file.md) has a `User` line that matches this connection. It takes precedence, as it does over the User field.

??? question "A workflow or a shortcut fails on this connection"
    A run that nobody is in front of cannot show a question. Give the connection a user, or run it by hand.

[^1]: Asking for the user at connection requires WebSSH 34.2 or later.
