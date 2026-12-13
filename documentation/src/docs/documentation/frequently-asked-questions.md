---
title: FAQ
faq_schema: true
seo_title: "WebSSH FAQ - Frequently Asked Questions"
description: "Answers to the most frequent questions about WebSSH: PRO purchase, private keys, snippets, port forwarding, SFTP, ssh_config and keyboard."
---

# FAQ - Frequently Asked Questions
??? abstract "Does WebSSH support ZMODEM, YMODEM or XMODEM transfers?"
    Unfortunately, WebSSH does not support ZMODEM, YMODEM or XMODEM transfers.
    A GitHub issue could be find to track this feature request : [#761](https://github.com/isontheline/pro.webssh.net/issues/761)

??? abstract "How can I lock access to the app?"
    Since WebSSH 30, the access lock feature rely on iOS / iPadOS 18 built-in "Lock an app" feature. To use it, please refer to the following Apple documentation :

    * [iPad User Guide](https://support.apple.com/en-gw/guide/ipad/ipad4026f2de/ipados)
    * [iPhone User Guide](https://support.apple.com/en-gw/guide/iphone/iph00f208d05/ios)

    If you are using an older version of WebSSH (prior to version 30), or if you are running macOS, you can use the built-in lock feature inside WebSSH :

    1. Open WebSSH
    2. Go to Settings
    3. Enable Face ID / Touch ID / Password Lock

??? abstract "Is it possible to force WebSSH to use IPv4 instead of IPv6 when connecting to a host?"
    Yes, it is possible to force WebSSH to use IPv4 instead of IPv6 when connecting to a host.

    To do so, please follow these steps :

    1. Go to WebSSH Settings
    2. Internet Protocol Strategy
    3. Choose "Try IPv4 host address before IPv6" or "Only use IPv4 for resolution"

    Once done, WebSSH will prioritize IPv4 connections when both IPv4 and IPv6 are available for a host.

??? abstract "Does WebSSH support Agent Forwarding?"
    Yes, since WebSSH 34.0 ([WebSSH PRO](/documentation/pricing/)). Edit your connection, open **Security** and enable **Agent Forwarding**, or add `ForwardAgent yes` to its entry in your [SSH Config File](/documentation/help/SSH/ssh-config-file/).

    Your keys never leave your device: WebSSH asks you before each signature a server requests, and you choose which keys are offered. See [Agent Forwarding](/documentation/help/SSH/agent-forwarding/), and [Agent Forwarding: Troubleshooting](/documentation/help/SSH/agent-forwarding-troubleshooting/) if a server does not see your keys.

??? abstract "Does Dynamic Port Forwarding forwards all my device traffic?"
    No, Dynamic Port Forwarding (DPF) in WebSSH only forwards traffic from subsequent connections made within WebSSH app itself. It does not route all device traffic through the SSH tunnel. So DPF could act as a bastion host to access remote services from within WebSSH.

??? abstract "How can I enable Dynamic Port Forwarding?"
    1. Add a new tunnel by choosing **Tunnel** tab and by pressing the **+** button
    2. Enable DPF forwarding by using "*" as the Port Forwarding rule
    3. Save the tunnel
    4. Launch your DPF forward (tap on it)
    5. Open any SSH or SFTP connection, it will go through the DPF forward

    More information about DPF is available here : [Dynamic Port Forwarding (DPF)](/documentation/help/networking/dynamic-port-forwarding/)

??? abstract "Can I expose a local port to the Internet with a public URL?"
    Yes. The **Public URL** tool gives a port of your device, or of a machine on your local network, a public `https://` address through a tunnel provider (tunnl.gg today), using SSH remote port forwarding. Pick the provider and the target, choose a Random, Stable or Pro address, press Start and share the address or its QR code. The address works only while the tunnel runs in WebSSH.

    More information : [Public URL](/documentation/help/networking/public-url/)

??? abstract "Can I check DNS propagation against my own resolvers, such as ISP caches or internal DNS servers?"
    Yes, since WebSSH 33.4 with WebSSH PRO. In the **Propagation** mode of the DNS Lookup tool, create a **resolver list** with the IP addresses of your resolvers, then check it in the **Resolvers** menu, alone or together with the worldwide list of public resolvers. Keep in mind that most ISP caches only answer from their own network.

    More information : [DNS Propagation](/documentation/help/networking/dns-propagation/)

??? abstract "How can I check that I own the PRO version of WebSSH?"
    To verify that you own the PRO version of WebSSH, please follow these steps:

    1. Open WebSSH on your device.
    2. Navigate to the "Settings" section (gear icon).
    3. Go down the "App Store" section
    4. If you have purchased the PRO version, you should see the message "Thank you for your purchase!" which confirms that the PRO features are unlocked.

??? abstract "What are snippets?"
    Snippets are reusable pieces of code / commands / scripts that can be quickly inserted into your terminal session. They help you save time by allowing you to reuse commonly used commands without having to type them out each time.

??? abstract "Does the backspace key could repeat when held down?"
    No, the backspace key does not repeat when held down in WebSSH. This is a limitation of the current implementation.

??? abstract "Can I use the ssh_config file to establish connections?"
    No, WebSSH doesn't use the ssh_config file to establish connections. Each connection in WebSSH is configured individually within the app itself.

    The ssh_config file is ONLY used to define or override default values for your connections when launching them.

    For more information about using ssh_config file in WebSSH, please refer to this documentation : [SSH Config File](/documentation/help/SSH/ssh-config-file/)

??? abstract "Can I define a Private Key inside the ssh_config file to be used globally for all connections?"
    No, WebSSH does not support - yet - defining a Private Key inside the ssh_config file for global use across all connections.
    I hope to add this feature in a future release.

??? abstract "How can I send a Return (Enter) key in a WebSSH snippet?"
    To send a Return (Enter) key in a WebSSH snippet, simply make a carriage return (new line) in the snippet editor where you want the Return key to be sent.

??? abstract "How can I arrange or update my server list in WebSSH?"
    WebSSH doesn't currently support arranging the server list manually. Servers are sorted alphabetically by default. However, you can use folders and tags to organize your servers into categories for easier access.

??? abstract "How can I prevent WebSSH disconnecting when switching apps on iPad or iPhone?"
    This is a limitation imposed by iOS and iPadOS operating systems. They have strict background execution limits for apps, about 30 seconds. After this time, the OS may suspend the app to save resources, which can lead to disconnections.

    On iPad you could use Split View or Slide Over to keep WebSSH active while using another app. This way, WebSSH remains in the foreground and is less likely to be suspended.

??? abstract "How can I quickly copy text from the WebSSH terminal on iOS or iPadOS?"
    Just use the standard text selection gestures of iOS / iPadOS to make a selection in the terminal, then tap "Copy" from the context menu that appears.

    If you want a better experience or to copy large amounts of text, you can use the top "..." menu, then choose "Copy" and select "Show Scrollback Buffer". This will open the full scrollback buffer in a separate view where you can easily select and copy large amounts of text.

??? abstract "How can I download a folder using SFTP?"
    Since WebSSH 31.3, long press the folder in the SFTP browser (right click on the Mac) and choose **Download**: the folder is downloaded with its subfolders. A whole folder can be uploaded too, from the **⋯** menu. See [Upload / Download Folders](/documentation/help/howtos/SFTP/upload-download-folders/).

??? abstract "Do you offer student or educator discounts for WebSSH PRO?"
    Yes, students and educators can qualify for a discount on WebSSH PRO. 
    
    Please [contact me](/documentation/contact-me/) for more details and the redeem link for the discount.

??? abstract "How can I increase the font size in WebSSH?"
    Just pinch in or out with two fingers on the terminal screen to adjust the font size dynamically. If you use a Mac with a trackpad, you can also use the pinch gesture on the trackpad to adjust the font size.

??? abstract "Does WebSSH support serial port connections?"
    Yes, since 29.0 WebSSH supports serial port connections BUT requires a Mac. Not available on iOS or iPadOS.

??? abstract "Can WebSSH open a raw TCP connection, like netcat or PuTTY Raw?"
    Yes, since 33.4. Enable the Telnet role of a server and turn **Raw connection** on: WebSSH then opens a plain TCP socket with no Telnet protocol, on iPhone, iPad and Mac. This is what serial-to-IP bridges and other devices that are not Telnet servers need. See [Raw TCP Connection](/documentation/help/howtos/raw-tcp-connection-serial-over-ip/).

??? abstract "Is WebSSH a Telnet client?"
    Yes. Enable the Telnet role of a server to open Telnet sessions, with a configurable port, local echo and character set (UTF-8 or CP437 for BBS). See [Telnet Connections](/documentation/help/howtos/telnet-connections/).

??? abstract "Can I store the passphrase for an encrypted private key in WebSSH?"
    Yes, WebSSH allows you to store the passphrase for an encrypted private key. When you add a private key that is encrypted, you will be prompted to enter the passphrase. You can choose to save the passphrase securely within the app so that you don't have to enter it each time you use the key.

??? abstract "How to create or import a Private Key into WebSSH?"
    1. Go to WebSSH Settings (gear icon)
    2. Choose "SSH Keys"
    3. Press "+" button
    4. Now choose if you want to create a new Private Key or import an existing one.

??? abstract "How much does WebSSH PRO cost?"
    The cost of WebSSH PRO may vary based on your region. Please check the App Store for the most up-to-date pricing information for WebSSH PRO in your area : https://apps.apple.com/us/app/webssh-sysadmin-tools/id497714887

    If you are a student or educator, you may be eligible for a discount. Please [contact me](/documentation/contact-me/) for more details.

??? abstract "What's a connection inside WebSSH?"
    A connection inside WebSSH represents a saved configuration that allows you to connect to a remote server using protocols like SSH, SFTP, or Telnet. Each connection contains details such as the server's hostname or IP address, port number, username, authentication method (password or private key), and other optional settings.

    By saving connections, you can quickly access and manage multiple servers without having to re-enter connection details each time.

    To summarize, a connection can be seen as a "server" profile that stores all the necessary information to establish a remote session.

??? abstract "How to edit, delete or clone an existing connection (aka server)?"
    If you want to edit / delete / clone an existing connection (server) inside WebSSH, please refer to this guide : [Edit / Delete / Clone a connection (server)](/documentation/help/howtos/edit-delete-clone-connection/)

??? abstract "Does WebSSH supports Apple Family Sharing?"
    Yes, WebSSH PRO supports Apple Family Sharing. Once you have purchased WebSSH PRO, you can share it with up to six family members (including you) using Apple's Family Sharing feature.

    For more information on how to set up Family Sharing, please refer to Apple's official documentation : [Set up Family Sharing](https://support.apple.com/en-us/HT201088)

??? abstract "Does WebSSH supports Key Repeat?"
    Unfortunately, WebSSH does not support Key Repeat at this time.
    Related GitHub issues could be found to track this feature request :

    - [#976](https://github.com/isontheline/pro.webssh.net/issues/976)
    - [#1196](https://github.com/isontheline/pro.webssh.net/issues/1196)

??? abstract "Can I keep an SSH key in the Secure Enclave or on a YubiKey?"
    Yes, since WebSSH 34.0. WebSSH can create a key in the Secure Enclave of your iPhone, iPad or Mac, or on a FIDO2 security key such as a YubiKey. The private part can then be neither read nor copied. A key made with `ssh-keygen -t ecdsa-sk` on a computer cannot be imported: the key must be created by WebSSH. See [Hardware Keys](/documentation/help/SSH/hardware-keys/).

??? abstract "How can I generate an SSH public/private key pair using WebSSH?"
    To generate an SSH [Public / Private Key Pair](/documentation/help/SSH/public-private-key/) using WebSSH, please refer to this guide : [Create or Import a Public/Private Key Pair](/documentation/help/howtos/create-or-import-public-private-key-pair/)

??? abstract "Can I deploy connections to a fleet of devices with an MDM such as Microsoft Intune or Jamf?"
    Yes, since WebSSH 33.4. Host a JSON file listing your connections on an HTTPS URL, then push that URL to the devices with the Managed App Configuration key `provisioningURL` : WebSSH creates the connections and keeps them up to date. The same works without an MDM, with a link or from the settings.

    Please refer to this guide : [Provision Connections from a URL](/documentation/help/howtos/provision-connections-from-url/)
