---
title: Syntax highlighting for your own file types
seo_title: "Syntax Highlighting for Custom File Extensions in the SFTP Editor on iPhone, iPad and Mac - WebSSH"
description: "Tell WebSSH which syntax highlighting to use for a file extension or a file name it does not know, such as .tmpl or .inc shown as HTML, in the SFTP editor and in the Text Editor. These files then open without the “extension not recognized” question."
---

# Syntax highlighting for your own file types[^1]
The editor of WebSSH picks the syntax highlighting from the name of the file: `index.html` is shown as HTML, `deploy.sh` as Bash. A file whose extension it does not know, such as a template named `page.tmpl` or an include named `menu.inc`, is shown as plain text.

You can tell WebSSH which language to use for an extension or for a file name. The choice applies everywhere: every connection, the editor of the SFTP and SCP file browsers, and the [Text Editor](/documentation/tools/) tool.

??? tip "Synced through iCloud"
    If you have enabled iCloud inside WebSSH, your associations are synced on all your devices.

## From the editor
1. Open the file.
2. Tap the **•••** button, then **Syntax Highlighting**.
3. Choose the language. The file is shown in it at once, for this time only.
4. Open **•••** ▸ **Syntax Highlighting** again and tap **Always Use for “.tmpl” Files**.

From now on every file with that extension is shown in that language. Tap the same entry again to forget the choice.

**Manage Associations…**, in the same menu, opens the list of everything you chose.

For a file without an extension, such as `Jenkinsfile`, the entry reads **Always Use for “Jenkinsfile” Files** and remembers the whole name.

## From the settings
Open **Settings ▸ Advanced Settings ▸ SFTP ▸ Syntax Highlighting**. The screen lists your associations; the **[+]** button adds one.

| What you type | What it means | Example |
| --- | --- | --- |
| A text that starts with a dot | Every file whose name ends with it | `.tmpl` matches `page.tmpl` |
| Several extensions | Same rule, a longer ending | `.html.tmpl` matches `page.html.tmpl` |
| A text without a leading dot | The file with exactly that name | `Jenkinsfile` |

Upper and lower case do not matter. A sentence under the field says how WebSSH understood what you typed.

When several associations match a file, the most specific one wins: with `.tmpl` shown as HTML and `.html.tmpl` shown as PHP, `page.html.tmpl` is shown as PHP and `page.tmpl` as HTML.

To change an association, tap it. To remove it, touch and hold it (right-click on the Mac) and choose **Delete**.

## No more “Extension not recognized”
A file you gave a language to is a text file for WebSSH: the file browser opens it in the editor without asking **Extension not recognized**.

If you only want to skip that question without choosing a language, two other ways exist:

- **Settings ▸ Advanced Settings ▸ SFTP ▸ Unknown Files Edit Strategy**, set to **Edit without asking**, for every unknown file;
- the `#!SFTPTextEditorDefaultFileExtensions` line of the [SSH Config File](/documentation/help/SSH/ssh-config-file/), for the connections it matches.

## Turning the highlighting off
**Plain Text** is in the list of languages. Associate it with an extension when you do not want the highlighting WebSSH would choose by itself.

## What WebSSH highlights by itself
Astro, Bash, C, C++, C#, CSS, Elixir, Elm, Go, Haskell, HTML, Java, JavaScript, JSON, JSON5, Julia, LaTeX, Lua, Markdown, OCaml, Perl, PHP, Python, R, Ruby, Rust, SCSS, SQL, Svelte, Swift, TOML, TSX, TypeScript and YAML, from their usual extensions.

A few common files have no highlighting of their own and borrow the closest one: `.env`, `Dockerfile`, `Makefile`, `.conf`, `.gitignore` and `.dockerignore` are shown as Bash, `.ini` as TOML. The colours are then an approximation. Associate **Plain Text**, or another language, with one of them if you prefer.

[^1]: Available since WebSSH 34.2
