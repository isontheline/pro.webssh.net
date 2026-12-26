---
title: Web Browser
seo_title: "Web Browser over SSH Tunnel (SOCKS Proxy) - WebSSH"
description: "Browse your private websites through your own SSH server: the WebSSH embedded web browser uses a Dynamic Port Forwarding tunnel as a SOCKS proxy."
---
# Web Browser
Since WebSSH 23.8 you can now use an embedded Web Browser[^1] to access your websites.

The main goal is to be able to access your websites seemlessly through a secure SSH tunnel (aka [Dynamic Port Forwarding](/documentation/help/networking/dynamic-port-forwarding/)) like you would do with a SOCKS proxy.

This feature is still in progress and will be enhanced in the future. All [feedbacks](/support/) are welcome!

## Use your SSH Server as a Web Proxy / VPN
1. [Create a Dynamic Port Forwarding tunnel](/documentation/help/networking/dynamic-port-forwarding/)
2. Launch the tunnel
3. Open the WebSSH embedded Web Browser, two options to open it :
    1. Long press (iOS) or right click (macOS) on the tunnel and then choose "Web Browser"
    2. Go to the "Tools" section of WebSSH and then choose "Web Browser"
4. Use the navigation address bar to access your websites through your SSH server

## Pop-up windows
Some websites open a second window: a sign-in window, a remote console next to an admin interface...

- When you tap a link or a button that asks for a new window, WebSSH follows the "Links Opening a New Window" setting described below. By default it asks you where to open it.
- A pop-up window a page tries to open by itself, without a tap, is blocked. A small button then appears in the address bar. It opens a menu:
    - "Open in New Tab" or "Open in New Window" (Mac and iPad) opens the blocked address as an ordinary page
    - "Always Allow for This Site" lets this website ask for its windows by itself from now on; they then follow the "Links Opening a New Window" setting
    - "Never Allow for This Site" blocks them without showing the button again
    - "Ignore" only removes the button
- A pop-up window keeps the context of the page that opened it: same SSH tunnel, same standard or private session.

!!! tip "A sign-in window does not complete?"
    A sign-in window has to stay connected to the page that opened it. Set "Links Opening a New Window" to "New Tab", then tap the sign-in button of the website again.

The websites you allowed or refused are listed in the `•••` menu > "Privacy & Security" > "Pop-up Windows". Long press (iOS) or right click (macOS) a website to delete it: it will ask again. In a private session, your choice is only kept until the session ends.

## Links opening a new window
Some links and buttons ask to open a new window. By default WebSSH asks you where to open them. You can change that in the `•••` menu > "Settings" > "Links Opening a New Window":

| Value | Behavior |
| --- | --- |
| In Place | The link replaces the current page |
| New Tab | The link opens in a new tab, the current page stays open and the two pages stay connected |
| Ask | WebSSH asks where to open the link each time (default) |
| Refuse | The link is not opened at all; a short message above the navigation bar says so |

## Messages displayed by a page
The message, confirmation and text boxes a website displays by itself are shown by WebSSH, with the name of the website as their title.

If a page keeps displaying boxes, the second one comes with a "Don't show more messages from this page" checkbox. Once ticked, the boxes of that page are no longer displayed until you leave or reload it.

[^1]: Requires at least iOS 17 or macOS 14