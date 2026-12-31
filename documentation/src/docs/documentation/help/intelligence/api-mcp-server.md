---
title: API / MCP Server
seo_title: "SSH MCP Server & API for macOS - WebSSH"
description: "WebSSH for macOS includes a built-in API / MCP (Model Context Protocol) server: AI applications like Claude Desktop and your own scripts can drive SSH sessions."
---

# API / MCP Server

Since version `30.7`, WebSSH introduces a built-in **API / MCP (Model Context Protocol) server**, enabling external applications to interact with WebSSH programmatically.

This opens up a range of possibilities for integration—including with AI applications such as Claude Desktop. By using the API, these tools can automate tasks, retrieve data, or incorporate WebSSH’s capabilities into more complex workflows.

This feature is only available on macOS.

## Example Use Cases

- **AI Applications (e.g., Claude Desktop):**  
  Automate SSH sessions, manage terminals, or extract data for analysis within the app.

- **Custom Integrations:**  
  Connect your own scripts or automation tools directly to WebSSH’s functionality.

- **Data Retrieval and Management:**  
  Programmatically fetch server status, logs, or outputs for use in dashboards or other applications.

## Available Features
* ✅ Retrieve Terminal Content
* ✅ Send Commands to Terminal
* ✅ Run a command in the background on an open SSH session (output and exit status, nothing typed in the terminal)
* ✅ Capture the terminal as an image (PNG or JPEG)
* ✅ List directories, read text files and download files or whole folders on the server of an open SSH session (SCP over the existing connection)
* ✅ Write, upload (files or whole folders, from ~/Downloads and from the [local folders](#local-folders) you choose), create, move, chmod and delete files on that server, each with your approval
* ✅ Retrieve your IP Addresses
* ✅ Make DNS Lookup
* ✅ Make Whois Requests
* ✅ Subnet calculator (IPv4 / IPv6)
* ✅ Cron expression explainer with the next run dates
* ✅ TLS certificate check (trust, expiry, chain)
* ✅ Read your [Workflows](/documentation/workflows/): the list, one workflow with its nodes and settings (never a secret), the catalogue of nodes
* ✅ List the saved hosts a workflow can run on (names, addresses, groups and tags, never a password or a key)
* ✅ Change a workflow (nodes, links, settings, name), with your approval on what changes; never create or delete one
* ✅ Run a workflow with your agreement, and read how its last runs went, node by node
* 🚧 Make Ping Requests
* 🚧 Launch Traceroute

## Usage Instructions
### Enabling the API / MCP Server
1. Open WebSSH on your Mac
2. Navigate to **WebSSH** menu > **Settings**
3. Locate the **API / MCP** settings panel
4. Toggle "Feature Availability" to **Enabled**
5. Close the settings window
6. Go to **Inventory** > **Tools**
7. Toggle the **API / MCP Server** switch to **ON**

### Using Claude Desktop as a MCP Client
Claude Desktop only talks to local MCP servers through **stdio**: it refuses `localhost` URLs in its Connectors settings, whatever the scheme, because custom connectors are reached from Anthropic's servers. Since version `33.3`, WebSSH therefore ships a tiny bridge inside the app bundle, `WebSSH.app/Contents/MacOS/webssh-mcp`, which relays Claude's requests to the API / MCP server running in WebSSH. WebSSH writes the port and the token for it: nothing to install, nothing to copy by hand.

**One-click setup**

1. In WebSSH, go to **Inventory** > **Tools**, right-click (or long-press) **API / MCP** and choose **Claude** > **Install into Claude Desktop…**
2. A file panel opens on Claude's folder (`~/Library/Application Support/Claude`): click **Open**. WebSSH adds its `webssh` entry (bridge path, port and token) to `claude_desktop_config.json`, keeping everything else in the file and a copy of the previous version next to it (`claude_desktop_config.json.webssh-backup`). Run it again whenever you change the port or the token
3. Quit and relaunch Claude Desktop

**Manual setup**

1. In WebSSH, right-click **API / MCP** and choose **Claude** > **Copy Claude Desktop Configuration**
2. In Claude Desktop, open **Settings** > **Developer** > **Edit Config** (this opens `claude_desktop_config.json`)
3. Paste the copied fragment, merging the `webssh` entry into an existing `mcpServers` object if you already have one:

```json
{
  "mcpServers": {
    "webssh": {
      "command": "/Applications/WebSSH.app/Contents/MacOS/webssh-mcp",
      "env": {
        "WEBSSH_MCP_TOKEN": "YOUR_BEARER_TOKEN_HERE",
        "WEBSSH_MCP_PORT": "1985"
      }
    }
  }
}
```

4. Quit and relaunch Claude Desktop
5. Make sure the **API / MCP** switch is **ON** in WebSSH, then ask Claude to use WebSSH!

You do not even need WebSSH to be running when Claude starts: the tools are listed right away, and the first time Claude uses one, WebSSH is launched in the background and its server started (the installer also sets **Start Strategy** to *Launch when WebSSH starts*). If WebSSH cannot start, Claude receives a clear message telling you what to check.

The **Claude** submenu only appears when a Claude application is detected on your Mac (Claude Desktop or Claude Code).

> The former **WebSSH MCPB extension** (`webssh-mcpb-dxt-extension`, which required Docker Desktop) is deprecated: the built-in bridge replaces it. You can remove the extension from Claude Desktop.

### Permissions
Every action an assistant takes on your sessions belongs to a family, and each family has one answer: **Allow**, **Ask** (the default for all of them) or **Deny**. Ask shows a sheet in WebSSH with who is asking, which session and what is about to happen, where you can also allow the rest of that session. The two answers that allow respond one second after the sheet appears, so that a key pressed while you were typing does not let a request through unread; **Deny** always responds at once. Defaults live in **Settings** > **API / MCP** and on the **AI Assistants** screen, under **Permissions**, next to the open sessions where you answered "Always for this session" (forget one from its context menu, or reset them all).

- **Terminal commands**: typed into the visible terminal, as if you had typed them.
- **Background commands**: run on a separate channel of the session you already opened, nothing appears in the terminal, and the assistant gets the output and the exit status. WebSSH never opens a connection for it, and refuses it on mosh and Telnet sessions. With the Legacy SSH engine it is also refused on a session that goes through a jump host, and on a session that other open sessions use as their jump host; the **Next** SSH engine, which is the default one, has no such limit. The same holds for the file families below. Outputs above 16 KB are written to `~/Downloads/WebSSH/<session>/` and the assistant receives the path and a preview.
- **Reading the terminal**: the screen as text, or as a screenshot. **Once you let a command through in a tab, reading that tab is allowed for the rest of the session**, since seeing the result is the natural next step; a read with no command before it still asks. When you deny a read, the assistant still gets the session's name and state, with a note saying the screen was not shared. Listing your open sessions (names and identifiers only) never asks.
- **Reading files**: listing a directory, reading a text file or downloading a file or a whole folder on the server of an open SSH session, over that session (SCP on the existing connection, nothing new is opened). Small text files come back to the assistant directly; larger ones and downloads land in `~/Downloads/WebSSH/<session>/`, never overwriting an existing file, unless the assistant names a destination inside one of your [local folders](#local-folders).
- **Writing files**: write a text file the assistant composed, upload a file or a whole folder from `~/Downloads` or from one of your [local folders](#local-folders), create a folder, rename or move, chmod.
- **Deleting files**: files and folders; a non-empty folder needs an explicit recursive request, and the sheet shows the command in red. WebSSH refuses to delete `/` or your home itself.
- **Reading workflows**: the nodes of one [workflow](/documentation/workflows/) with their settings: commands, targets, references. **Secrets are never included**: the assistant only learns that one is set. The sheet names the workflow and lists its nodes, and "Always for this workflow" stops asking for that workflow until WebSSH quits. Listing your workflows (names and sizes only) and reading the catalogue of nodes never ask.
- **Changing workflows**: the assistant sends a workflow back with its changes: nodes added, removed or edited, links, settings, the name. The sheet lists what changes, node by node, and **Show on the canvas** opens the workflow as it would become. An assistant can neither set nor read a secret, and can neither create nor delete a workflow. After a change, the workflow asks you to check it before its next run, and its previous state stays in its [versions](/documentation/workflows/#versions), where the new one reads "Edited by" the assistant. With the editor open on that workflow the change shows at once, and Undo takes it back. Checking a change without storing it never asks. Along with what keeps a workflow from running, the assistant is told what will run but probably not as meant: a command on "the host of each item" with nothing before it that runs on a host, a reference to a node that comes later, a value no trigger asks for.
- **Reading the runs of workflows**: the last runs of one workflow, as its [run history](/documentation/workflows/#run-history) shows them: how each ended, then, node by node, what came in and what went out. Secrets stay masked, long texts are cut, and nothing is there for a workflow set not to keep the data of its runs. This is what lets an assistant tell you why a workflow failed.
- **Running workflows**: the sheet shows what starts the run and its values, then what the workflow does outside its own data: commands, files, hosts. The run then shows in WebSSH, where you can stop it, and the assistant gets its outcome. **A workflow that is to be checked (one an assistant just changed, for instance) always asks, even on Allow.** An assistant can only start what you start by hand: a manual trigger, or a terminal-selection trigger with a text it gives.
- **Reading the inventory**: the names, addresses, groups and tags of the saved hosts a workflow can run on. Never a password, a key nor a user name.

Every one of these actions is listed in the session's journal (**History** > **Assistants**), and commands leave a marker in the session recording.

### Local folders
WebSSH is a sandboxed application: on your Mac it can only read your Downloads folder and the folders you choose yourself in the macOS folder picker. The **Local Folders** card of the **AI Assistants** screen, under **Permissions**, is the list of the folders you gave to assistants. It is kept on this Mac only.

- `~/Downloads` is always there, for uploads and for downloads.
- **Give Access to a Folder…** adds one or several folders. A folder you add is **Upload only**: an assistant can send its files to your servers, and nothing is written into it. Set it to **Upload and download** to let an assistant save downloads there.
- A folder you renamed or moved is followed. One that cannot be reached any more shows **Locate…**. **Remove from List**, in the context menu of a row, forgets the folder and deletes nothing.

When an assistant asks for a file in a folder that is not in the list, WebSSH shows a sheet with the path and **Give Access to a Folder…**: the folder picker opens at that place, the folder you choose joins the list, and the assistant is told to ask again. **Deny** refuses, and the assistant is told which folders it can use.

A whole folder can be sent or received, with everything below it. By default only what is missing or newer on the other side is transferred, so sending the same folder again only sends what changed; an assistant can ask for another mode (everything, missing files only, newer files only). Before a folder is sent, the approval sheet shows how many files it holds and their total size. A download without a destination still goes to `~/Downloads/WebSSH/<session>/`; with a destination inside an **Upload and download** folder, a file that is already there is replaced, and the sheet says so. While a transfer runs, the session shows a progress indicator in the sidebar.

### Ask an assistant from a session
On the Mac, when an assistant app is installed, a ✦ button sits in the terminal bar next to Snippets. It asks what you want (explain the screen, summarize the last output, why the last command failed, suggest a command…), lets you pick the app (Claude chat, Claude Code, Codex, OpenCode or Cursor; the ones connected right now are marked), and opens it with your question and the session's identity in the composer. Nothing is sent until you press Enter there, and the assistant reads the session through WebSSH.

??? note "OpenCode in Ask an assistant"
    OpenCode is offered here only with an OpenCode Desktop release **newer than 2.3.2**: up to that version the app receives the link and opens nothing (fixed on OpenCode's side in [pull request 65332](https://github.com/anomalyco/opencode/pull/65332)). OpenCode opens a new session in the `/tmp` folder, a neutral place: the assistant reads your session through WebSSH, not from files. Connecting OpenCode to WebSSH (below) works with any version.

### Ask an assistant about a workflow
The same ✦ button sits in the bar of the [workflow](/documentation/workflows/) editor, beside the add button. It suggests questions about the workflow on screen (explain it step by step, why its last run failed, what could go wrong, "change this workflow so that…") and opens the assistant you pick with your question and the workflow's name and id. Nothing of the workflow itself travels in the link: the assistant reads it through WebSSH, under the **Reading workflows** permission, and asks before it changes or runs it.

### The AI Assistants screen
Open **Inventory** > **Tools** > **AI Assistants** (or tap the **API / MCP** card). The screen shows whether the server runs and which assistant is connected, lets you connect each client, and lists prompts to try: tap one to copy it, or open it straight in Claude Desktop (chat or Claude Code), Codex or Cursor, where it lands in the composer for you to send. Every client goes through the `webssh-mcp` bridge: it starts WebSSH when needed and carries the token for you.

- **Claude Desktop**: one click, as above.
- **Claude Code**: copy the command and run it in a terminal, e.g. `claude mcp add --transport stdio webssh --env WEBSSH_MCP_TOKEN=… --env WEBSSH_MCP_PORT=1985 -- /Applications/WebSSH.app/Contents/MacOS/webssh-mcp`.
- **Codex** (CLI, IDE extension and the Codex app share the configuration): `codex mcp add webssh --env WEBSSH_MCP_TOKEN=… --env WEBSSH_MCP_PORT=1985 -- /Applications/WebSSH.app/Contents/MacOS/webssh-mcp`. The Codex app bundled in ChatGPT does not put `codex` on your PATH: the command WebSSH copies then points at the bundled CLI, or use **Copy configuration** and paste the block into `~/.codex/config.toml`.
- **OpenCode** (CLI and desktop app share the configuration): **Install** asks for the `~/.config/opencode` folder once, then writes the `webssh` server into `opencode.json` next to your other settings, keeping a backup. If that file holds comments (JSONC), WebSSH leaves it untouched: use **Copy command** from the **…** menu instead, e.g. `opencode mcp add --global --env WEBSSH_MCP_TOKEN=… --env WEBSSH_MCP_PORT=1985 webssh -- /Applications/WebSSH.app/Contents/MacOS/webssh-mcp` (when OpenCode Desktop does not put `opencode` on your PATH, the copied command points at its bundled CLI), or **Copy configuration** and paste the block into `~/.config/opencode/opencode.json`.
- **Cursor** and **VS Code**: an **Install** link, or **Copy configuration** to paste into the editor's MCP settings.

Scripts and clients without stdio can still use the HTTP endpoint directly, see below.

### Seeing what the assistant does
- The **API / MCP** card shows the connected assistant and the last command it sent.
- Each connected assistant has its own tile in the sidebar, with its last action. The badge tells its state: a moon on grey while it has asked nothing yet, or nothing for about 15 seconds, sparkles on green when it is active, an orange question mark while a request waits for your approval, a red hand when its last request was refused, an orange triangle when it failed.
- Click the tile, or the assistant's row in **AI Assistants**, to list everything that connection did, newest first; an action made in a terminal opens that session's journal. Right-click the tile to open **AI Assistants**.
- In the terminal, the **Assistant** item of the state bar lights up for a few seconds with the command.
- The terminal's **…** menu (and a tap on the ✦ witness) opens the **Session journal**: the recording of that session when there is one, then everything the assistants did in it.
- **Inventory** > **History** > **Assistants** keeps one card per terminal session touched by an assistant (commands, screens read, lookups), with the History retention. These events never sync to iCloud, like the recordings. A card opens its Session journal.
- When a session is being recorded, each assistant command leaves a marker in the recording: for a full audit, turn recording on (**AI Assistants** > bottom of the screen > **Recording settings**).
- **Settings** > **API / MCP** > **Assistant commands**: choose **Ask before running a command** to approve each command in a sheet (Deny, Allow, Always for this session). Off by default.

### Network access
By default the server listens on `127.0.0.1` only: it can be reached from this Mac and nothing else. To let another device on your local network connect (with the Bearer token), set **Listen on** to **Any device on the local network** in **WebSSH** > **Settings** > **API / MCP**, then switch the server off and on again.

### WebSSH OpenAPI Specification
Once the API / MCP server is enabled, you can access the OpenAPI specification by navigating to:
`http://localhost:1985/openapi.json`

This JSON file describes all available endpoints, request/response formats, and authentication methods for interacting with the WebSSH API. You can use this specification to generate client libraries or documentation for your specific use case.

### WebSSH MCP Server
With the API / MCP server enabled, you can access the MCP endpoints at:
`http://localhost:1985/mcp`

You can use any external application which supports MCP protocol to connect to WebSSH and interact with its features programmatically.

To play and debug MCP requests, you can use the awesome Context app : https://github.com/indragiek/Context

### Authentication
Authentication is handled via a Bearer Token, which can be found in the **API / MCP** settings panel within WebSSH.

When making requests to the API, include the following HTTP header:

```Authorization: Bearer YOUR_BEARER_TOKEN_HERE```