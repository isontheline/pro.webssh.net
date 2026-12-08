---
title: "Supported Algorithms"
description: "Ciphers, host key algorithms, key exchange algorithms and MACs supported by WebSSH, what each algorithms policy offers, and how to enable or disable them from the app or your SSH config file."
---

# Supported Algorithms
WebSSH offers a server the algorithms of a **policy**. The tables below show what each of the three policies offers :

- **Strict** (default) : only the algorithms considered secure today.
- **Compatible** : adds algorithms still common on routers and embedded devices.
- **Allow All** : also adds the weak algorithms, for old devices.

??? tip "Choosing a policy, or one algorithm, from the app"
    Since WebSSH 34.0 the policy and every algorithm can be set from the app, without an `ssh_config` file :

    - for every connection : WebSSH Settings > Security > Algorithms
    - for one connection : edit the connection, then Security > Algorithms

    Choose a policy at the top of the screen, or switch a single algorithm on or off below it. See [Unable to agree upon client-to-server Error](/documentation/help/SSH/unable-to-agree-upon-client-to-server/) for the details.

??? tip "SSH Config Tips"
    You can enable or disable algorithms using the `Ciphers`, `HostKeyAlgorithms`, `KexAlgorithms` and `MACs` keywords in your [ssh_config](/documentation/help/SSH/ssh-config-file/) file. They apply on top of the policy and of what was chosen in the app.

    For example, to enable the `ecdh-sha2-nistp521` key exchange algorithm, you can add the following line to your `ssh_config` file :
    ```ssh_config
    Host *
        KexAlgorithms +ecdh-sha2-nistp521
    ```

    To disable `aes128-ctr` cipher, you can add the following line to your `ssh_config` file :
    ```ssh_config
    Host *
        Ciphers -aes128-ctr
    ```

    To set only `ssh-rsa` and `ssh-ed25519` host key algorithms, you can add the following line to your `ssh_config` file :
    ```ssh_config
    Host *
        HostKeyAlgorithms ssh-rsa,ssh-ed25519
    ```
    
    `^` character is not supported by WebSSH. Only `+` and `-` are supported to enable or disable algorithms without changing the default ones.

    Write the `+` or `-` character only once, at the very beginning of the list : it applies to every algorithm of the list (`MACs +hmac-sha1,hmac-sha1-96`). Algorithm names must be written exactly as in the tables below.

## Ciphers
| Algorithm                       | Strict (default) | Compatible | Allow All |
|---------------------------------|------------------|------------|-----------|
| chacha20-poly1305@openssh.com   | ❌               | ❌         | ✅        |
| aes128-ctr                      | ✅               | ✅         | ✅        |
| aes256-ctr                      | ✅               | ✅         | ✅        |
| aes192-ctr                      | ❌               | ✅         | ✅        |
| aes128-cbc                      | ❌               | ❌         | ✅        |
| aes256-cbc                      | ❌               | ❌         | ✅        |
| aes192-cbc                      | ❌               | ❌         | ✅        |
| aes128-gcm@openssh.com          | ✅               | ✅         | ✅        |
| aes256-gcm@openssh.com          | ✅               | ✅         | ✅        |
| twofish256-cbc                  | ❌               | ❌         | ✅        |
| twofish128-cbc                  | ❌               | ❌         | ✅        |
| blowfish-cbc                    | ❌               | ❌         | ✅        |

??? tip "Need to enable one or more ciphers?"
    You can enable or disable ciphers using the `Ciphers` keyword in your [ssh_config](/documentation/help/SSH/ssh-config-file/) file.

    For example, to enable the `aes192-cbc` cipher, you can add the following line to your `ssh_config` file :
    ```ssh_config
    Host *
        Ciphers +aes192-cbc
    ```

    To disable `twofish256-cbc` and `twofish128-cbc` ciphers, you can add the following line to your `ssh_config` file :
    ```ssh_config
    Host *
        Ciphers -twofish256-cbc,twofish128-cbc
    ```

    To set only `aes128-ctr` and `aes256-ctr` ciphers, you can add the following line to your `ssh_config` file :
    ```ssh_config
    Host *
        Ciphers aes128-ctr,aes256-ctr
    ```

## HostKeyAlgorithms
| Algorithm             | Strict (default) | Compatible | Allow All |
|-----------------------|------------------|------------|-----------|
| ecdsa-sha2-nistp256   | ❌               | ✅         | ✅        |
| ecdsa-sha2-nistp384   | ❌               | ✅         | ✅        |
| ecdsa-sha2-nistp521   | ❌               | ✅         | ✅        |
| ssh-ed25519           | ✅               | ✅         | ✅        |
| rsa-sha2-256          | ✅               | ✅         | ✅        |
| rsa-sha2-512          | ✅               | ✅         | ✅        |
| ssh-mldsa44-ed25519 [^next] | ✅         | ✅         | ✅        |
| ssh-rsa               | ❌               | ❌         | ✅        |
| ssh-dss               | ❌               | ❌         | ✅        |

??? tip "Need to enable one or more host key algorithms?"
    You can enable or disable host key algorithms using the `HostKeyAlgorithms` keyword in your [ssh_config](/documentation/help/SSH/ssh-config-file/) file.

    For example, to enable the `ecdsa-sha2-nistp521` host key algorithm, you can add the following line to your `ssh_config` file :
    ```ssh_config
    Host *
        HostKeyAlgorithms +ecdsa-sha2-nistp521
    ```

    To disable `ssh-rsa` and `ssh-dss` host key algorithms, you can add the following line to your `ssh_config` file :
    ```ssh_config
    Host *
        HostKeyAlgorithms -ssh-rsa,ssh-dss
    ```

    To set only `ssh-rsa` and `ssh-ed25519` host key algorithms, you can add the following line to your `ssh_config` file :
    ```ssh_config
    Host *
        HostKeyAlgorithms ssh-rsa,ssh-ed25519
    ```

## KexAlgorithms
| Algorithm                              | Strict (default) | Compatible | Allow All |
|----------------------------------------|------------------|------------|-----------|
| mlkem768x25519-sha256 [^next]          | ✅               | ✅         | ✅        |
| sntrup761x25519-sha512 [^next]         | ✅               | ✅         | ✅        |
| sntrup761x25519-sha512@openssh.com [^next] | ✅               | ✅         | ✅        |
| curve25519-sha256                      | ✅               | ✅         | ✅        |
| curve25519-sha256@libssh.org           | ✅               | ✅         | ✅        |
| ecdh-sha2-nistp256                     | ❌               | ✅         | ✅        |
| ecdh-sha2-nistp384                     | ❌               | ✅         | ✅        |
| ecdh-sha2-nistp521                     | ❌               | ✅         | ✅        |
| diffie-hellman-group14-sha256          | ❌               | ✅         | ✅        |
| diffie-hellman-group16-sha512          | ✅               | ✅         | ✅        |
| diffie-hellman-group18-sha512          | ✅               | ✅         | ✅        |
| diffie-hellman-group-exchange-sha256   | ✅               | ✅         | ✅        |
| diffie-hellman-group1-sha1             | ❌               | ❌         | ✅        |
| diffie-hellman-group14-sha1            | ❌               | ❌         | ✅        |
| diffie-hellman-group-exchange-sha1     | ❌               | ❌         | ✅        |

??? tip "Need to enable one or more key exchange algorithms?"
    You can enable or disable key exchange algorithms using the `KexAlgorithms` keyword in your [ssh_config](/documentation/help/SSH/ssh-config-file/) file.

    For example, to enable the `ecdh-sha2-nistp521` key exchange algorithm, you can add the following line to your `ssh_config` file :
    ```ssh_config
    Host *
        KexAlgorithms +ecdh-sha2-nistp521
    ```

    To disable `diffie-hellman-group1-sha1`, `diffie-hellman-group14-sha1` and `diffie-hellman-group-exchange-sha1` key exchange algorithms, you can add the following line to your `ssh_config` file :
    ```ssh_config
    Host *
        KexAlgorithms -diffie-hellman-group1-sha1,diffie-hellman-group14-sha1,diffie-hellman-group-exchange-sha1
    ```

    To set only `curve25519-sha256` and `ecdh-sha2-nistp256` key exchange algorithms, you can add the following line to your `ssh_config` file :
    ```ssh_config
    Host *
        KexAlgorithms curve25519-sha256,ecdh-sha2-nistp256
    ```

## MACs
| Algorithm                       | Strict (default) | Compatible | Allow All |
|---------------------------------|------------------|------------|-----------|
| hmac-sha2-256                   | ❌               | ✅         | ✅        |
| hmac-sha2-512                   | ❌               | ✅         | ✅        |
| hmac-sha2-256-etm@openssh.com   | ✅               | ✅         | ✅        |
| hmac-sha2-512-etm@openssh.com   | ✅               | ✅         | ✅        |
| hmac-sha1-etm@openssh.com       | ❌               | ❌         | ✅        |
| hmac-sha1                       | ❌               | ❌         | ✅        |
| hmac-ripemd160                  | ❌               | ❌         | ✅        |
| hmac-sha1-96                    | ❌               | ❌         | ✅        |
| hmac-md5                        | ❌               | ❌         | ✅        |

??? tip "Need to enable one or more MAC algorithms?"
    You can enable or disable MAC algorithms using the `MACs` keyword in your [ssh_config](/documentation/help/SSH/ssh-config-file/) file.

    For example, to enable the `hmac-sha2-256` MAC algorithm, you can add the following line to your `ssh_config` file :
    ```ssh_config
    Host *
        MACs +hmac-sha2-256
    ```

    To disable `hmac-sha1` and `hmac-ripemd160` MAC algorithms, you can add the following line to your `ssh_config` file :
    ```ssh_config
    Host *
        MACs -hmac-sha1,hmac-ripemd160
    ```

    To set only `hmac-sha2-256` and `hmac-sha2-512` MAC algorithms, you can add the following line to your `ssh_config` file :
    ```ssh_config
    Host *
        MACs hmac-sha2-256,hmac-sha2-512
    ```

[^next]: Offered by the Next SSH engine only.
