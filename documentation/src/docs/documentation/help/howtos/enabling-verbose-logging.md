---
title: Enabling Verbose Logging
---

# How to enable verbose logging?
Verbose logging is disabled by default but could be useful to debug some issues you may encounter.
There are two ways to access the logs:

1. Inside WebSSH
2. In the file system (useful for crashes)

## Inside WebSSH
1. Launch WebSSH and reproduce your action
2. Go to Settings menu (gear icon top left)
3. Choose Maintenance, then Log Reports
4. Open the ••• menu (top right), choose Level, then VERBOSE
5. To send the logs, choose Copy All in the same menu and paste them in your message

The screen shows the last 1,000 log lines since WebSSH was launched, as they were when you opened it: reproduce your action first, or leave the screen and open it again.

## File System (useful for crashes)
### iOS
1. iOS Settings
2. WebSSH
3. Settings
4. WebSSH > File Logger Level > Verbose
5. Restart WebSSH
6. Reproduce your action
7. Find the log files inside iOS > Files > WebSSH

### macOS
1. Launch WebSSH
2. WebSSH menu (top bar)
3. Settings
4. Advanced Settings
5. WebSSH > File Logger Level > Verbose
6. Restart WebSSH
7. Reproduce your action
8. Launch mashREPL (inside WebSSH)
9. Type `pwd`
10. Go to the folder printed
11. Find WebSSH logs there