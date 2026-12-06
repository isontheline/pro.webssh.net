---
title: Unable to agree upon client-to-server Error
description: Happen when client and server do not share any common secure algorithms.
---

# Unable to agree upon client-to-server Error
When WebSSH connects to your server, it utilizes the latest security algorithms to establish a secure connection between your device and the server. This ensures that your data is protected using advanced, reliable protocols designed to safeguard your information.

To further enhance security, WebSSH has disabled older, less secure algorithms by default. This change protects users from potential vulnerabilities and known security flaws, such as the Terrapin Attack, which could compromise connection integrity if weak algorithms are used.

If your server only supports some of these outdated or weak algorithms, you may experience connectivity issues when trying to establish a connection with WebSSH. In such cases, updating your server’s accepted algorithms is recommended to ensure compatibility and maintain a secure link with WebSSH.

## Choose an algorithms policy
Since WebSSH 34.0, what WebSSH offers a server is decided by a **policy**, which you choose from the app :

1.	Open WebSSH Settings
2.	Navigate to Security
3.	Select Algorithms
4.	Under Policy, choose one of the three policies

| Policy | What it offers |
| --- | --- |
| **Strict** (default) | Only the algorithms considered secure today. |
| **Compatible** | Adds algorithms still common on routers and embedded devices, such as `hmac-sha2-256`, `ecdh-sha2-nistp256` or the `ecdsa` host keys. Choose it first when a recent router or a NAS refuses the connection. |
| **Allow All** | Also adds the weak algorithms (SHA-1, MD5, CBC ciphers, `ssh-rsa`, `ssh-dss`…), for old devices. |

Each policy only adds to the one before it. The full list is in [Supported Algorithms](/documentation/help/SSH/supported-algorithms/).

Keep in mind that the further you go from Strict, the less secure the connections that use these algorithms are.

## Enable or disable a single algorithm
Under the policy, the same screen lists every algorithm with a switch, grouped by family : Key Exchange, Host Key, Encryption and Message Authentication (MAC).

When a server only needs one algorithm that your policy leaves out, switch that algorithm on rather than choosing a weaker policy. The policy is then shown as **Custom**, based on the policy you chose.

- An algorithm marked **Weak** is only offered by Allow All.
- An algorithm marked **Modified** was switched by hand.
- At least one algorithm stays enabled in each family.
- Choosing a policy again replaces the changes made by hand.

## One connection only
You can keep the app on Strict and make an exception for the servers that need it, an old switch or a router for example :

1.	Edit the connection
2.	In the SSH section, tap Security
3.	Select Algorithms
4.	Choose a policy, or switch a single algorithm on or off
5.	Save

On a connection the policy has one more choice :

- **Inherit from WebSSH settings** (default) : the connection follows the policy of the app, with the algorithms you changed there.
- **Strict**, **Compatible**, **Allow All** : that policy, for this connection only, whatever the app says.

The same can be written in your [SSH Config File](/documentation/help/SSH/ssh-config-file/), for every connection whose name matches the `Host` pattern :

```ssh_config
Host cisco-*
    #!WeakAlgorithms allow

Host router-*
    #!WeakAlgorithms compatible
```

`#!WeakAlgorithms` accepts `exclude` (Strict), `compatible` and `allow` (Allow All).

When they disagree, the SSH Config File wins over the connection, which wins over the app setting. The `Ciphers`, `HostKeyAlgorithms`, `KexAlgorithms` and `MACs` keywords still apply on top of everything else.

## When the connection fails
WebSSH tells you which of the two cases you are in :

- *This server only offers algorithms that this connection excludes*, followed by their names : enable one of them under Algorithms, in the security options of the connection, or choose the Compatible policy.
- *This server and the Next engine have no algorithm in common* : the server needs an algorithm the Next SSH engine does not have. Choose **Use Legacy for This Connection**.

??? info "Before WebSSH 34.0"
    - From WebSSH 27.10 to 33.6, the app setting was named **Weak Algorithms Strategy**, with two choices : Exclude Weak Algorithms (now Strict) and Allow Weak Algorithms (now Allow All).
    - WebSSH 33.6 added the same choice for one connection, on the Security screen of the connection, and the `#!WeakAlgorithms` directive.
    - Before WebSSH 27.10, algorithms could only be enabled from the [SSH Config File](/documentation/help/SSH/ssh-config-file/).

    Your previous choices are kept : nothing has to be set again after the update.

??? abstract "Related Errors"
    - This server only offers algorithms that this connection excludes
    - This server and the Next engine have no algorithm in common
    - No matching mac algorithms supported
    - Unable to agree upon server-to-client MAC algorithm
    - Failed to read KEX init response
    - Socket connection closed