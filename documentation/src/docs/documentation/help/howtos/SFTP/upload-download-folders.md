---
title: Upload / Download Folders
seo_title: "Upload or Download a Whole Folder over SFTP or SCP on iPhone, iPad and Mac - WebSSH"
description: "Send a folder with its subfolders to a server, or download one from it, with the WebSSH SFTP and SCP file browser: how to pick the folder on iPhone and iPad, and what each sync mode does."
---

# How to upload or download a whole folder?[^1]
The SFTP and [SCP](/documentation/help/howtos/scp-file-browser/) file browsers transfer a folder with everything it contains, subfolders included. The folder keeps its name on the other side.

## Upload a folder
1. Browse to the remote directory that will receive the folder
2. Open the **⋯** menu at the top right and choose **Upload a folder**
3. Pick the folder (see below)
4. Choose a [sync mode](#sync-modes): the upload starts

=== "iPhone / iPad"
    The folder picker is the one of iOS, and a folder is chosen by **opening** it:

    1. Tap the folder you want to send, to go inside it
    2. Tap **Open** at the top right

    The folder you are in is the one that gets sent.

    !!! tip "There is nothing to tick"
        Tapping a folder opens it instead of selecting it, and there is no checkbox next to it. Its name at the top of the picker tells you which folder **Open** will send.

=== "Mac"
    Select the folder in the dialog and click **Open**.

## Download a folder
1. Long press the folder in the browser (right click on the Mac) and choose **Download**
2. Choose a [sync mode](#sync-modes): the download starts
3. Once the download is over, choose where to save the folder: the Files app, iCloud Drive or any other location

## Sync modes
Before each folder transfer, WebSSH asks what to do with the files that already exist at the destination:

| Sync mode | What is transferred |
| --- | --- |
| **Intelligent Sync** (recommended) | New files, files whose size differs and newer files |
| **Sync All** | Every file, even if it already exists at the destination |
| **New Files Only** | Only the files that do not exist at the destination yet |
| **New & Updated** | New files, and the outdated ones are replaced |
| **Updated Only** | Outdated files are replaced, the files missing at the destination are skipped |
| **Size Differences** | New files and files whose size differs (uploads only) |

Closing the sync mode sheet cancels the transfer.

[^1]: Available since WebSSH 31.3 for SFTP and since WebSSH 32.9 for SCP
