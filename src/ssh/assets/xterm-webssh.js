/**
 * Copyright (c) 2022-2025, Arnaud MENGUS (MIT License)
 * https://github.com/isontheline/pro.webssh.net
 * @license MIT
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */

// https://www.joshwcomeau.com/snippets/javascript/debounce/
const debounce = (callback, wait) => {
    let timeoutId = null;
    return (...args) => {
        window.clearTimeout(timeoutId);
        timeoutId = window.setTimeout(() => {
            callback.apply(null, args);
        }, wait);
    };
};

const JS2IOS = {
    calliOSFunction: function (functionName, args) {
        let url = "js2ios://";
        let callInfo = {};
        callInfo.functionname = functionName;

        if (args) {
            callInfo.args = args;
        }

        url += JSON.stringify(callInfo)

        if (window.webkit &&
            window.webkit.messageHandlers &&
            window.webkit.messageHandlers.JS2IOS) {
            window.webkit.messageHandlers.JS2IOS.postMessage(url);
        } else {
            console.log(url);
        }
    }
};

// OSC 9;4 progress bar #1706 (ConEmu / Windows Terminal / Ghostty) :
// ESC ] 9 ; 4 ; state ; value BEL — state 0 remove, 1 set, 2 error,
// 3 indeterminate, 4 pause ; value 0-100. Parsing semantics replicate
// @xterm/addon-progress (strict decimal, clamp, last-value reuse) without
// vendoring the addon (it relies on a private xterm.js emitter constructor).
const ProgressHelper = {
    state: 0,
    value: 0,

    // Strict integer parsing : '' -> 0, any non-digit -> -1 (faulty).
    toInt: function (s) {
        let v = 0;
        for (let i = 0; i < s.length; ++i) {
            const c = s.charCodeAt(i);
            if (c < 0x30 || c > 0x39) {
                return -1;
            }
            v = v * 10 + c - 48;
        }
        return v;
    },

    clamp: function (v) {
        return Math.min(100, Math.max(0, v));
    },

    // OSC 9 handler : returns false for anything but '4;…' so other OSC 9
    // usages (ConEmu notifications) fall through to the next handler.
    handle: function (data) {
        if (!data.startsWith('4;')) {
            return false;
        }

        const parts = data.split(';');

        if (parts.length > 3) {
            return true; // faulty sequence : swallow
        }

        if (parts.length === 2) {
            parts.push('');
        }

        const st = ProgressHelper.toInt(parts[1]);
        const pr = ProgressHelper.toInt(parts[2]);
        let state = ProgressHelper.state;
        let value = ProgressHelper.value;

        switch (st) {
            case 0:
                state = 0;
                value = 0;
                break;
            case 1:
                if (pr < 0) return true;
                state = 1;
                value = ProgressHelper.clamp(pr);
                break;
            case 2:
            case 4:
                if (pr < 0) return true;
                state = st;
                if (pr) value = ProgressHelper.clamp(pr); // 0 / omitted : keep last value
                break;
            case 3:
                state = 3; // keeps last value
                break;
            default:
                return true; // unknown state : swallow
        }

        // Coalesce : tools emit every percent, native only needs changes.
        if (state !== ProgressHelper.state || value !== ProgressHelper.value) {
            ProgressHelper.state = state;
            ProgressHelper.value = value;
            JS2IOS.calliOSFunction('notifyProgress', [state, value]);
        }

        return true;
    },

    // Called by native on reconnect / manual clear : the WebView is not
    // reloaded, a job restarting at the same state/value must not be
    // coalesced away.
    reset: function () {
        ProgressHelper.state = 0;
        ProgressHelper.value = 0;
    }
};

// OSC 7501 Program Status Protocol (WebSSH_Native specs/program-status) :
// ESC ] 7501 ; key=value(:key=value)* ST — a program reports that it is idle,
// working, blocked on the user, done or failed. The page does three things
// and nothing else : it answers the feature-detection query, it hands the raw
// body of each report to the native side (where the specification is
// enforced and unit-tested : limits, grammar, base64, records), and it tells
// native about a full reset (RIS), which removes every record.
const ProgramStatusHelper = {
    // Native setting (WEBSSH_SETTING_PROGRAM_STATUS_STRATEGY), pushed at
    // notifyTerminalReady. Disabled : reports are dropped and the query is
    // left unanswered, so a program that probes sees an unsupporting terminal.
    enabled: true,

    // "Whole sequence, OSC through ST : 4096 bytes". The handler receives the
    // body only : ESC ] 7 5 0 1 ; is 7 bytes and the terminator at least 1.
    // A longer body can never be a legal report ; it is not even bridged.
    MAX_BODY_LENGTH: 4088,

    // Minimal reply : no "states" / "kinds" lists means the five states and
    // the three kinds of the specification, which is what WebSSH handles.
    // Always terminated by ESC \ (the parser does not tell which terminator
    // the query used).
    DETECTION_REPLY: '\x1b]7501;?\x1b\\',

    configure: function (config) {
        if (typeof config.enabled !== 'undefined') {
            ProgramStatusHelper.enabled = !!config.enabled;
        }
    },

    // OSC 7501 handler : always consumes the sequence.
    handle: function (data) {
        if (!ProgramStatusHelper.enabled) {
            return true;
        }

        if (data.trim() === '?') {
            // Synchronous on purpose : programs send "CSI c" right after the
            // query and treat a DA1 answer arriving first as "unsupported".
            // The parser reaches that CSI only after this handler returns,
            // so this reply is always queued before DA1_REPLY. Like DA1 it
            // goes back through onData -> dataPushBack, never as user input.
            terminal.input(ProgramStatusHelper.DETECTION_REPLY, false);
            return true;
        }

        if (data.length > ProgramStatusHelper.MAX_BODY_LENGTH) {
            return true;
        }

        // Not coalesced : a report restated after the user dismissed a
        // "done" must show again. utoa : the body should be ASCII, but
        // nothing guarantees it and btoa throws above U+00FF (#1752).
        JS2IOS.calliOSFunction('notifyProgramStatus', Base64.utoa(data));
        return true;
    },

    // ESC c (RIS) : "A full reset removes every record". Returns false so
    // xterm.js still performs its own reset.
    handleFullReset: function () {
        if (ProgramStatusHelper.enabled) {
            JS2IOS.calliOSFunction('notifyProgramStatusReset');
        }
        return false;
    }
};

// iTerm2 inline images #1708 : @xterm/addon-image 0.9.0 only understands the
// single-shot "OSC 1337 ; File=<args>:<base64> ST" form. The stock imgcat
// script (iTerm2 >= 3.5) sends "MultipartFile=<args>", then many 200-byte
// "FilePart=<base64>" and a final "FileEnd" (tmux-friendly chunks). We
// reassemble the parts here and replay a synthetic "File=" sequence through
// terminal.write() : the write queue is FIFO, the image lands exactly where
// the FileEnd was received. Nothing is decoded here, the addon does it.
const InlineImageHelper = {
    // Same cap as the xterm.js OSC/DCS payload limit (PAYLOAD_LIMIT = 10 MB) :
    // a bigger replay would be dropped by the parser anyway.
    MAX_BYTES: 10 * 1024 * 1024,

    // { args: string, parts: string[], size: number } while a multipart
    // transfer is in progress, null otherwise.
    pending: null,

    // Called by the OSC 1337 handler. Returns true when the command was
    // consumed (the addon must not see it), false to let the addon handle it.
    handle: function (command, value) {
        switch (command) {
            case 'MultipartFile':
                // A new transfer always replaces an unfinished one :
                InlineImageHelper.pending = { args: value.trim(), parts: [], size: 0 };
                return true;

            case 'FilePart':
                if (InlineImageHelper.pending === null) {
                    // Orphan part (transfer aborted or started before we were
                    // listening) : swallow it silently.
                    return true;
                }
                InlineImageHelper.pending.size += value.length;
                if (InlineImageHelper.pending.size > InlineImageHelper.MAX_BYTES) {
                    console.warn('InlineImageHelper : multipart image dropped, over ' + InlineImageHelper.MAX_BYTES + ' bytes');
                    InlineImageHelper.pending = null;
                    return true;
                }
                InlineImageHelper.pending.parts.push(value);
                return true;

            case 'FileEnd':
                const transfer = InlineImageHelper.pending;
                InlineImageHelper.pending = null;
                if (transfer !== null && transfer.parts.length > 0 && typeof imageAddon !== 'undefined' && imageAddon !== null) {
                    return InlineImageHelper.replay('File=' + transfer.args + ':' + transfer.parts.join(''));
                }
                return true;

            case 'File':
                // Single-shot form (imgcat -l, raw printf) : the addon renders it.
                return false;
        }

        return false;
    },

    // Feeds a reassembled "File=<args>:<base64>" payload to the addon.
    // Preferred path : the addon's own OSC 1337 handler (start / put / end),
    // called synchronously from inside the parser so the image lands exactly
    // where the FileEnd was received, before any text that follows it in the
    // same chunk. end() returns a Promise while the image is decoded : it is
    // returned to xterm.js, which pauses the input flow until it resolves.
    // Fallback (private API gone after an upgrade) : replay through
    // terminal.write(), which only guarantees ordering across chunks.
    //!\\ Private API : re-check after any @xterm/addon-image upgrade //!\\
    replay: function (payload) {
        let iipHandler = null;
        try {
            iipHandler = imageAddon._handlers && imageAddon._handlers.get('iip');
        } catch (e) {
            iipHandler = null;
        }

        if (!iipHandler || typeof iipHandler.start !== 'function' || typeof iipHandler.put !== 'function' || typeof iipHandler.end !== 'function') {
            terminal.write('\x1b]1337;' + payload + '\x07');
            return true;
        }

        try {
            // put() expects UTF-32 code points : the payload is pure ASCII,
            // fed by 64 K slices to keep the transient buffer small.
            const SLICE = 65536;
            const buffer = new Uint32Array(SLICE);
            iipHandler.start();
            for (let offset = 0; offset < payload.length; offset += SLICE) {
                const length = Math.min(SLICE, payload.length - offset);
                for (let i = 0; i < length; i++) {
                    buffer[i] = payload.charCodeAt(offset + i);
                }
                iipHandler.put(buffer, 0, length);
            }
            const result = iipHandler.end(true);
            return result instanceof Promise ? result.then(() => true) : true;
        } catch (e) {
            console.warn('InlineImageHelper : direct replay failed, falling back to terminal.write : ' + e);
            terminal.write('\x1b]1337;' + payload + '\x07');
            return true;
        }
    },

    // Called by the native side on reconnect / restore : an unfinished
    // transfer must never leak into the next session.
    reset: function () {
        InlineImageHelper.pending = null;
    }
};

// Search in terminal buffer #539 : thin state machine over @xterm/addon-search
// (searchAddon is instantiated in xterm.html). The find bar itself is native
// (the xterm textarea is removed, no text input exists in this page) : native
// pushes the term + options here, the addon reports {resultIndex, resultCount}
// back through onDidChangeResults -> notifySearchResults. The addon re-runs
// the search by itself on every write / resize (200 ms debounce, noScroll)
// as long as decorations are passed, so live buffer growth needs no help.
const SearchHelper = {
    active: false,          // a find session is open on the native side
    lastTerm: '',
    lastOptions: null,      // {caseSensitive, regex, wholeWord}
    decorations: null,      // built by configure(theme)
    foregrounds: null,      // {match, active} text colours forced on the decorations
    originalRegisterDecoration: null,
    lastNotified: null,     // 'index:count:status' coalescing key
    notifyTimer: null,
    pendingNotify: null,

    // Decoration colours derived from the theme (called from buildTheme, so a
    // theme switch re-derives them). The addon only passes backgroundColor to
    // registerDecoration ; the text colour is forced through the wrapper
    // installed by begin() (xterm.js decorations do support foregroundColor,
    // the addon just never sets it). Backgrounds are therefore opaque theme
    // ANSI colours picked for visibility against the background, the two roles
    // on clearly different hues, and the text is black or white, whichever
    // contrasts best with each background. Never derive from cursorColor :
    // white cursor + white text made the active match an invisible block.
    configure: function (theme) {
        const bg = ColorHelper.parseColor(theme.background || '#000000');
        const candidateKeys = ['brightYellow', 'yellow', 'brightCyan', 'cyan', 'brightMagenta', 'magenta',
                               'brightGreen', 'green', 'brightBlue', 'blue', 'brightRed', 'red'];
        const candidates = candidateKeys
            .map(function (key) { return theme[key] ? ColorHelper.parseColor(theme[key]) : null; })
            .filter(function (c) { return c !== null; });
        if (candidates.length === 0) {
            candidates.push(ColorHelper.parseColor('#FFD866'), ColorHelper.parseColor('#FF5FAF'));
        }

        const MIN_HUE_DISTANCE = 60; // degrees between the two roles' hues

        // Most visible candidate against the background ; `avoid` excludes
        // hues close to a colour. Ties keep the first (yellow family first).
        const pick = function (avoid) {
            let pool = avoid
                ? candidates.filter(function (c) { return ColorHelper.hueDistance(c, avoid) >= MIN_HUE_DISTANCE; })
                : candidates;
            if (pool.length === 0) {
                pool = candidates;
            }
            let best = null, bestScore = -1;
            pool.forEach(function (c) {
                const score = ColorHelper.contrast(c, bg);
                if (score > bestScore) {
                    bestScore = score;
                    best = c;
                }
            });
            return best;
        };

        const match = pick(null);
        const active = pick(match);

        const toHex = function (c) { return ColorHelper.rgbToHex(c.red, c.green, c.blue); };
        const black = { red: 0, green: 0, blue: 0 }, white = { red: 255, green: 255, blue: 255 };
        const textOn = function (c) {
            return ColorHelper.contrast(c, black) >= ColorHelper.contrast(c, white) ? '#000000' : '#FFFFFF';
        };

        // Active outline : drawn outside the cell, over the terminal background,
        // so it takes whichever of black / white contrasts with that background ;
        // a thin halo of the opposite colour keeps it visible over the match
        // itself (2 px ring, see .xterm-find-active-result-decoration in
        // xterm-webssh.css — the addon's inline 1 px outline is overridden there).
        const border = textOn(bg);
        const halo = border === '#000000' ? '#FFFFFF' : '#000000';

        SearchHelper.decorations = {
            matchBackground: toHex(match),
            matchOverviewRuler: toHex(match),
            activeMatchBackground: toHex(active),
            activeMatchBorder: border,
            activeMatchColorOverviewRuler: toHex(active)
        };
        SearchHelper.foregrounds = {
            match: textOn(match),
            active: textOn(active)
        };

        if (typeof document !== 'undefined' && document.documentElement) {
            document.documentElement.style.setProperty('--webssh-search-active-border', border);
            document.documentElement.style.setProperty('--webssh-search-active-halo', halo);
        }
    },

    // Forces the text colour of the addon's decorations : registerDecoration
    // is wrapped once, calls carrying one of our two backgrounds get the
    // matching foregroundColor, every other call (image addon…) is untouched.
    installDecorationForeground: function () {
        if (SearchHelper.originalRegisterDecoration) {
            return;
        }
        const original = terminal.registerDecoration;
        SearchHelper.originalRegisterDecoration = original;
        terminal.registerDecoration = function (options) {
            if (options && SearchHelper.decorations && SearchHelper.foregrounds) {
                if (options.backgroundColor === SearchHelper.decorations.activeMatchBackground) {
                    options = Object.assign({}, options, { foregroundColor: SearchHelper.foregrounds.active });
                } else if (options.backgroundColor === SearchHelper.decorations.matchBackground) {
                    options = Object.assign({}, options, { foregroundColor: SearchHelper.foregrounds.match });
                }
            }
            return original.call(terminal, options);
        };
    },

    // A find session starts : the addon selects the active match through
    // terminal.select(), which must neither pop the iOS selection menu nor
    // feed copy-on-select (see onSelectionChangeIOS / MacOS).
    begin: function () {
        SearchHelper.installDecorationForeground();
        SearchHelper.active = true;
        TerminalHelper.canNotifySelectionChange = false;
    },

    // termB64 : Base64 UTF-8 (Base64.atou), regex metacharacters and quotes
    // never travel as a JS literal. options : {caseSensitive, regex, wholeWord,
    // incremental}. direction : 'next' | 'previous'.
    find: function (termB64, options, direction) {
        let term = '';
        try {
            term = termB64 ? Base64.atou(termB64) : '';
        } catch (e) {
            console.error('SearchHelper : invalid Base64 term : ' + e);
        }

        SearchHelper._run(term, options || {}, direction);
    },

    next: function () {
        SearchHelper._run(SearchHelper.lastTerm, Object.assign({}, SearchHelper.lastOptions, { incremental: false }), 'next');
    },

    previous: function () {
        SearchHelper._run(SearchHelper.lastTerm, Object.assign({}, SearchHelper.lastOptions, { incremental: false }), 'previous');
    },

    clear: function () {
        if (typeof searchAddon !== 'undefined') {
            searchAddon.clearDecorations();
        }
        terminal.clearSelection();
        SearchHelper.lastTerm = '';
        SearchHelper.notify(-1, 0, 'idle');
    },

    end: function () {
        SearchHelper.clear();
        SearchHelper.active = false;
        TerminalHelper.canNotifySelectionChange = true;
    },

    // Called by native on reload / reconnect / close : same as end() but
    // never talks back (native already reset its own state).
    reset: function () {
        if (typeof searchAddon !== 'undefined') {
            searchAddon.clearDecorations();
        }
        if (typeof terminal !== 'undefined') {
            terminal.clearSelection();
        }
        SearchHelper.lastTerm = '';
        SearchHelper.lastOptions = null;
        SearchHelper.lastNotified = null;
        SearchHelper.active = false;
        TerminalHelper.canNotifySelectionChange = true;
    },

    _run: function (term, options, direction) {
        if (!term) {
            SearchHelper.clear();
            return;
        }

        const opts = {
            caseSensitive: !!options.caseSensitive,
            regex: !!options.regex,
            wholeWord: !!options.wholeWord,
            incremental: !!options.incremental,
            decorations: SearchHelper.decorations
        };

        try {
            if (direction === 'previous') {
                searchAddon.findPrevious(term, opts);
            } else {
                searchAddon.findNext(term, opts);
            }
            SearchHelper.lastTerm = term;
            SearchHelper.lastOptions = { caseSensitive: opts.caseSensitive, regex: opts.regex, wholeWord: opts.wholeWord };
        } catch (e) {
            // Invalid regex : the addon throws a SyntaxError from new RegExp(term).
            // A bare clearDecorations() also wipes its cached term, so the 200 ms
            // onWriteParsed refresh never re-throws inside a timer. Anything else
            // is a real bug (e.g. a proposed-API gate) : logged, reported as error.
            const invalidRegex = opts.regex && e instanceof SyntaxError;
            if (!invalidRegex) {
                console.error('SearchHelper : search failed : ' + e);
            }
            searchAddon.clearDecorations();
            terminal.clearSelection();
            SearchHelper.notify(-1, 0, invalidRegex ? 'invalid' : 'error');
        }
    },

    // Wired in xterm.html : searchAddon.onDidChangeResults(SearchHelper.onDidChangeResults)
    onDidChangeResults: function (e) {
        SearchHelper.notify(e.resultIndex, e.resultCount, e.resultCount === 0 ? 'none' : 'ok');
    },

    // Coalesced (ProgressHelper style) : identical triples are dropped and the
    // addon's live-refresh bursts are throttled to one call per 50 ms.
    notify: function (index, count, status) {
        SearchHelper.pendingNotify = [index, count, status];

        if (SearchHelper.notifyTimer) {
            return;
        }

        SearchHelper.notifyTimer = setTimeout(function () {
            SearchHelper.notifyTimer = null;
            const pending = SearchHelper.pendingNotify;
            SearchHelper.pendingNotify = null;
            if (!pending) {
                return;
            }
            const key = pending.join(':');
            if (key === SearchHelper.lastNotified) {
                return;
            }
            SearchHelper.lastNotified = key;
            JS2IOS.calliOSFunction('notifySearchResults', pending);
        }, 50);
    }
};

const HandlerHelper = {
    // https://xtermjs.org/docs/guides/hooks/
    registerAll: function (terminal) {
        // DCS ->
        // Wikipedia : https://en.wikipedia.org/wiki/ANSI_escape_code
        // * Terminated by ST.[5]: 5.6  Xterm's uses of this sequence include defining User-Defined Keys, and requesting or setting Termcap/Terminfo data.

        terminal.parser.registerDcsHandler({ prefix: '?', final: 'w' }, (data, params) => {
            // POC : console.log(params, data);
        });
        // <- DCS

        // OSC ->
        // Wikipedia : https://en.wikipedia.org/wiki/ANSI_escape_code
        // * Terminated by BEL or ST.

        // TODO : Replace with -> https://github.com/xtermjs/xterm.js/tree/master/addons/addon-clipboard
        // OSC52 is a terminal escape sequence that allows copying text to the clipboard from the terminal. It is supported by many terminal emulators, including xterm, gnome-terminal, and iTerm2.
        terminal.parser.registerOscHandler(52, (data, params) => {
            // Documentation :
            // * https://github.com/xtermjs/xterm.js/issues/3260
            // * https://golangexample.com/copy-text-to-the-system-clipboard-from-anywhere-using-the-ansi-osc52-sequence/
            // * https://github.com/ojroques/vim-oscyank/blob/main/README.md
            // * https://chromium.googlesource.com/apps/libapps/+/a5fb83c190aa9d74f4a9bca233dac6be2664e9e9/hterm/doc/ControlSequences.md#osc
            // * https://github.com/aymanbagabas/shcopy/blob/master/main.go
            // * https://github.com/aymanbagabas/go-osc52/blob/master/osc52.go
            // * https://invisible-island.net/xterm/ctlseqs/ctlseqs.html#h3-Operating-System-Commands
            // * https://github.com/tmux/tmux/wiki/Clipboard
            // * https://www.freecodecamp.org/news/tmux-in-practice-integration-with-system-clipboard-bcd72c62ff7b/

            // The sequence consists of the following:
            // OSC 52 ; Pc ; Pd BEL
            // Pc is the clipboard choice:
            //	c: clipboard
            //	p: primary (not supported)
            //	q: secondary (not supported)
            //	s: select (not supported)
            //	0-7: cut-buffers (not supported)
            // Pd is the data to copy to the clipboard. This string should be encoded in base64 (RFC-4648).
            // If Pd is "?", the terminal replies to the host with the current contents of the clipboard.
            // If Pd is neither a base64 string nor "?", the terminal clears the clipboard.
            // See https://invisible-island.net/xterm/ctlseqs/ctlseqs.html#h3-Operating-System-Commands (where Ps = 52 => Manipulate Selection Data)
            const dataParts = data.split(';');

            if (dataParts.length != 2) {
                return;
            }

            const pc = dataParts[0];
            const pd = dataParts[1];

            switch (pc) {
                // Empty Pc : xterm treats it as "s 0" (selection + cut buffer 0)
                // and it is what tmux emits for its own buffers (copy mode with
                // set-clipboard, set-buffer -w, load-buffer -w : tty_set_selection
                // is called with an empty clip string). Map it to the clipboard
                // like every other emulator does, otherwise tmux history never
                // reaches the device clipboard (discussion #1736).
                case '':
                case 'c':
                    if (pd == '?') {
                        // TODO : Ask user if we can access (read) the clipboard :
                        // TODO JS2IOS.calliOSFunction('askAndSendClipboardToServer', TerminalHelper.getClipboard());
                    }
                    else {
                        TerminalHelper.setClipboardFromOSC52(pd);
                    }
                    break;
                default:
                    break;
            }
        });

        // iTerm OSC 1337 : https://iterm2.com/documentation-escape-codes.html
        // Handler chain : xterm.js calls the OSC 1337 handlers last-registered-
        // first and stops at the first one returning true. @xterm/addon-image
        // (registered earlier, at loadAddon) returns true for anything it
        // cannot parse, so this handler MUST return true for what it consumes
        // (badge, multipart parts) and false for "File=" (rendered by the addon).
        terminal.parser.registerOscHandler(1337, (data, params) => {
            // Split on the first equals sign only ("FileEnd" has none, base64
            // payloads may contain '=' padding) :
            const eq = data.indexOf('=');
            const command = (eq === -1 ? data : data.substring(0, eq)).trim();
            const value = eq === -1 ? '' : data.substring(eq + 1);

            switch (command) {
                case 'SetBadgeFormat':
                    // Decode base64 value and set the badge content :
                    TerminalHelper.setBadgeContent(decodeURIComponent(atob(value.trim())));
                    return true;

                // Inline images #1708 (multipart reassembly, see InlineImageHelper) :
                case 'MultipartFile':
                case 'FilePart':
                case 'FileEnd':
                case 'File':
                    return InlineImageHelper.handle(command, value);

                default:
                    // Unknown iTerm2 command : let the next handler decide.
                    return false;
            }
        });

        // OSC 9;4 progress bar #1706 (ConEmu) :
        terminal.parser.registerOscHandler(9, (data, params) => ProgressHelper.handle(data));

        // OSC 7501 Program Status Protocol :
        terminal.parser.registerOscHandler(7501, (data, params) => ProgramStatusHelper.handle(data));
        // <- OSC

        // ESC ->
        // RIS (ESC c) clears the program status records ; xterm.js then resets.
        terminal.parser.registerEscHandler({ final: 'c' }, () => ProgramStatusHelper.handleFullReset());
        // <- ESC

        // CSI ->
        // Primary Device Attributes (DA1, "CSI c" / "CSI 0 c") : WebSSH answers
        // exactly what xterm.js does on its own (InputHandler.sendDeviceAttributesPrimary,
        // termName "xterm"), i.e. what every release before 32.10 answered.
        // @xterm/addon-image registers its own DA1 handler at loadAddon() and
        // replies "CSI ? 62 ; 4 ; 9 ; 22 c" (VT200 series + SIXEL) : OpenVMS runs
        // SET TERMINAL/INQUIRE at login and reconfigures the terminal line from
        // that answer, which broke Return and the cursor keys in EDT / EVE over
        // both Telnet and SSH (32.10 beta report). The host-side terminal setup
        // matters more than SIXEL auto-detection : tools are told the format
        // explicitly (chafa -f sixel, timg -p sixel, img2sixel does not probe).
        // Handlers run last-registered-first and this one is registered after
        // every loadAddon(), so it always wins over the addon.
        terminal.parser.registerCsiHandler({ final: 'c' }, (params) => HandlerHelper.handleDeviceAttributesPrimary(params));
        // <- CSI
    },

    // Stock xterm.js DA1 answer : VT100 with Advanced Video Option.
    DA1_REPLY: '\x1b[?1;2c',

    // Returns true in every case : the request is consumed here, neither the
    // addon nor xterm.js core may answer a second time.
    handleDeviceAttributesPrimary: function (params) {
        const first = Array.isArray(params[0]) ? params[0][0] : params[0];
        // "CSI Ps c" with Ps > 0 is not a request (same as xterm.js core) :
        if (first > 0) {
            return true;
        }
        terminal.input(HandlerHelper.DA1_REPLY, false);
        return true;
    }
};

const ResizeHelper = {
    init: function () {
        // Resize terminal on init :
        ResizeHelper.onWindowResize();

        // Resize terminal on startup :
        [100, 500, 1000, 2000].forEach(function (timeout) {
            setTimeout(ResizeHelper.onWindowResize, timeout);
        });

        // Resize terminal when resizing window :
        window.addEventListener('resize', ResizeHelper.onWindowResize, false);
    },

    onWindowResize: debounce(() => {
        ResizeHelper.notifyTerminalSize();
    }, 250),

    notifyTerminalSize: function () {
        // Hack -> Don't use scrollbar width in order to use all columns on screen :
        terminal._core.viewport.scrollBarWidth = 0;

        if (!terminalSettings.fixedSize) {
            fitAddon.fit();
        }

        // Pixel size of the text area (#1457) : forwarded to the SSH PTY as
        // ws_xpixel / ws_ypixel so img2sixel, chafa, timg... can size images
        // to the screen. 0 = unknown (the addon still answers CSI 14/16 t).
        //!\\ Private API : re-check after any xterm.js upgrade //!\\
        let pixWidth = 0;
        let pixHeight = 0;
        try {
            const dimensions = terminal._core._renderService.dimensions;
            if (dimensions && dimensions.css && dimensions.css.canvas) {
                pixWidth = Math.round(dimensions.css.canvas.width) || 0;
                pixHeight = Math.round(dimensions.css.canvas.height) || 0;
            }
        } catch (e) {
            // Renderer not ready yet : keep 0.
        }

        JS2IOS.calliOSFunction('notifyTerminalSize', [terminal.cols, terminal.rows, pixWidth, pixHeight]);
    }
};

const ColorHelper = {
    // https://stackoverflow.com/q/35239990
    parseColor: function (color) {
        let x = document.createElement('div');
        document.body.appendChild(x);
        let red = 0, green = 0, blue = 0, alpha = 0;
        try {
            x.style = 'color: ' + color + '!important';
            color = window.getComputedStyle(x).color
            let rgba = color.match(/rgba?\((.*)\)/)[1].split(',').map(Number);
            red = rgba[0];
            green = rgba[1];
            blue = rgba[2];
            alpha = '3' in rgba ? rgba[3] : 1;
        } catch (e) {
        }

        x.parentNode.removeChild(x);

        return { 'red': red, 'green': green, 'blue': blue, 'alpha': alpha };
    },

    // https://stackoverflow.com/q/35239990
    rgbToHex: function (r, g, b) {
        return "#" + (1 << 24 | r << 16 | g << 8 | b).toString(16).slice(1);
    },

    invertColor: function (hex) {
        let color = ColorHelper.parseColor(hex);
        let r = 255 - color.red;
        let g = 255 - color.green;
        let b = 255 - color.blue;

        return ColorHelper.rgbToHex(r, g, b);
    },

    // WCAG relative luminance of a {red, green, blue} 0-255 colour.
    luminance: function (c) {
        const channel = function (v) {
            v = v / 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * channel(c.red) + 0.7152 * channel(c.green) + 0.0722 * channel(c.blue);
    },

    // WCAG contrast ratio (1 = identical, 21 = black on white).
    contrast: function (a, b) {
        const la = ColorHelper.luminance(a);
        const lb = ColorHelper.luminance(b);
        return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    },

    // Colour `c` at `alpha` over the opaque colour `over`.
    composite: function (c, alpha, over) {
        const mix = function (x, y) { return Math.round(alpha * x + (1 - alpha) * y); };
        return { red: mix(c.red, over.red), green: mix(c.green, over.green), blue: mix(c.blue, over.blue), alpha: 1 };
    },

    // Hue in degrees (0-360) of a {red, green, blue} colour ; 0 for greys.
    hue: function (c) {
        const r = c.red / 255, g = c.green / 255, b = c.blue / 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const delta = max - min;
        if (delta === 0) {
            return 0;
        }
        let h;
        if (max === r) {
            h = ((g - b) / delta) % 6;
        } else if (max === g) {
            h = (b - r) / delta + 2;
        } else {
            h = (r - g) / delta + 4;
        }
        h = h * 60;
        return h < 0 ? h + 360 : h;
    },

    // Shortest angular distance between two hues (0-180).
    hueDistance: function (a, b) {
        const d = Math.abs(ColorHelper.hue(a) - ColorHelper.hue(b)) % 360;
        return d > 180 ? 360 - d : d;
    },
};

// Issue #1660 : Tabby-style "Press Enter to paste saved password" hint on password prompts.
// Detection + hint rendering happen here because only xterm.js sees the parsed buffer
// (SSH chunks reach the native side arbitrarily split). Arming and Enter interception
// are native : keystrokes never originate in this WebView (the xterm textarea is removed)
// and the saved password never reaches this context.
const PasswordPromptHelper = {
    enabled: false,
    hasPassword: false,
    hintText: 'Press Enter to paste saved password',
    submitHintText: 'Press Enter to submit',
    // After the paste nothing echoes (sudo hides input) : the chip swaps to
    // submitHintText so the user knows a second Enter submits :
    _submitPhase: false,
    patterns: [
        // sudo prompt, any locale ("[sudo] password for user:", "[sudo] Mot de passe de user :", ...) :
        /^\[sudo\].*[:：]\s*$/,
        // generic password prompts (su, doas, nested ssh, passphrases, ...) :
        /(password|passphrase|passwort|mot de passe|contraseña|senha|wachtwoord|hasło|lösenord|adgangskode|parola|пароль|암호|비밀번호|パスワード|密码|密碼)[^:：]*[:：]\s*$/i
    ],
    // Alternate buffer (a shell inside screen/tmux also lives there) : only
    // unambiguous prompts — a text editor can legitimately show a line ending
    // with "Password:" and Enter would paste the password into the file :
    alternatePatterns: [
        /^\[sudo\].*[:：]\s*$/,
        /^doas \([^)]*\)[^:：]*[:：]\s*$/i
    ],
    detectionScope: 'enabled', // enabled | standard_buffer ("off" is the Hint strategy's job)
    armed: false,
    hintEl: null,
    _promptRow: -1,
    _promptCol: -1,
    // Last announced prompt (row + text). Kept after hideHint() so a prompt the user
    // chose to answer manually never re-arms (a stray Enter must stay a plain Enter) :
    _lastSignature: null,

    init: function (terminal) {
        PasswordPromptHelper.enabled = terminalSettings.passwordPromptHintEnabled;
        PasswordPromptHelper.detectionScope = terminalSettings.passwordPromptDetectionScope;

        // Disabled for this terminal's lifetime (the settings are read again on
        // the next terminal load, and native never re-enables through
        // configure()) : don't build the overlay nor subscribe — zero work per
        // write :
        if (!PasswordPromptHelper.enabled) {
            return;
        }

        const hintEl = document.createElement('div');
        hintEl.id = 'password-prompt-hint';
        // Tooltip-like : opaque background + border, so the chip stays readable
        // when it has to overlap existing text (narrow screens move it to the
        // row above/below the prompt) :
        const foreground = ColorHelper.parseColor(terminalSettings.theme.foreground || '#ffffff');
        hintEl.style.color = `rgba(${foreground.red}, ${foreground.green}, ${foreground.blue}, 0.9)`;
        hintEl.style.backgroundColor = terminalSettings.theme.background || '#000000';
        hintEl.style.border = `1px solid rgba(${foreground.red}, ${foreground.green}, ${foreground.blue}, 0.35)`;
        hintEl.style.boxShadow = '0 1px 4px rgba(0, 0, 0, 0.35)';
        hintEl.style.fontFamily = terminalSettings.fontFamily;
        hintEl.style.fontSize = terminalSettings.fontSize + 'px';
        terminal.element.parentElement.appendChild(hintEl);
        PasswordPromptHelper.hintEl = hintEl;

        terminal.onWriteParsed(debounce(PasswordPromptHelper.check, 150));
        terminal.onResize(debounce(PasswordPromptHelper.check, 150));

        // terminal.onScroll only covers programmatic scrolls : xterm.js
        // deliberately suppresses it when the user scrolls the DOM viewport
        // (feedback-loop protection), so listen to both :
        terminal.onScroll(PasswordPromptHelper.reposition);
        // (rAF : xterm updates viewportY in its own requestAnimationFrame, queued
        // before ours — repositioning after it avoids a one-frame-stale offset)
        terminal.element.querySelector('.xterm-viewport').addEventListener('scroll', () => {
            window.requestAnimationFrame(PasswordPromptHelper.reposition);
        }, { passive: true });
    },

    // Called by native : hasPassword is runtime state (not known at page load) and
    // hintText arrives Base64.atou-decoded because the settings fragment is not UTF-8 safe.
    configure: function (config) {
        if (typeof config.enabled !== 'undefined') {
            PasswordPromptHelper.enabled = config.enabled;
        }
        if (typeof config.hasPassword !== 'undefined') {
            PasswordPromptHelper.hasPassword = config.hasPassword;
        }
        if (config.hintText) {
            PasswordPromptHelper.hintText = config.hintText;
        }
        if (config.submitHintText) {
            PasswordPromptHelper.submitHintText = config.submitHintText;
        }
        if (!PasswordPromptHelper.enabled || !PasswordPromptHelper.hasPassword) {
            PasswordPromptHelper.hide(true);
        }
    },

    check: function () {
        if (!PasswordPromptHelper.enabled || !PasswordPromptHelper.hasPassword) {
            PasswordPromptHelper.hide(true);
            return;
        }

        const buffer = terminal.buffer.active;
        const isAlternate = buffer.type === 'alternate';

        if (isAlternate) {
            // A shell inside screen/tmux lives in the alternate buffer too —
            // don't write it off wholesale, but be strict (#1660 follow-up) :
            if (PasswordPromptHelper.detectionScope !== 'enabled') {
                PasswordPromptHelper.hide(true);
                return;
            }

            // A real TUI (vim mouse=a, htop...) is not a shell — stand down.
            // screen/tmux hosting a plain shell don't enable mouse tracking :
            let mouseTracking = false;
            try { mouseTracking = terminal._core.coreMouseService.areMouseEventsActive; } catch (e) { }
            if (mouseTracking) {
                PasswordPromptHelper.hide(true);
                return;
            }
        }

        const row = buffer.baseY + buffer.cursorY;
        const line = buffer.getLine(row);
        const lineText = line ? line.translateToString(true) : '';

        // Alternate buffer : unambiguous prompts only (see alternatePatterns) :
        const activePatterns = isAlternate ? PasswordPromptHelper.alternatePatterns : PasswordPromptHelper.patterns;

        // The cursor must sit right after the prompt text : a shorter cursorX means
        // the match comes from older content, not from a prompt awaiting input.
        const matched = lineText !== '' &&
            buffer.cursorX >= lineText.length &&
            activePatterns.some((pattern) => pattern.test(lineText));

        if (!matched) {
            PasswordPromptHelper._lastSignature = null;
            PasswordPromptHelper.hide(true);
            return;
        }

        PasswordPromptHelper._promptRow = row;
        PasswordPromptHelper._promptCol = buffer.cursorX;

        const signature = row + '|' + lineText;
        if (signature !== PasswordPromptHelper._lastSignature) {
            PasswordPromptHelper._lastSignature = signature;
            PasswordPromptHelper._submitPhase = false;
            PasswordPromptHelper.armed = true;
            JS2IOS.calliOSFunction('notifyPasswordPromptDetected');
        }

        if (PasswordPromptHelper.armed) {
            PasswordPromptHelper.reposition();
        }
    },

    reposition: function () {
        const hintEl = PasswordPromptHelper.hintEl;
        if (!PasswordPromptHelper.armed || !hintEl) {
            return;
        }

        const buffer = terminal.buffer.active;
        const viewportRow = PasswordPromptHelper._promptRow - buffer.viewportY;
        if (viewportRow < 0 || viewportRow >= terminal.rows) {
            // Prompt scrolled out of the viewport : hide visually but stay armed,
            // onScroll re-shows the chip when the prompt comes back :
            hintEl.style.display = 'none';
            return;
        }

        const renderer = terminal._core?._renderService?.dimensions;
        const cellWidth = renderer?.css?.cell?.width ?? 9;
        const cellHeight = renderer?.css?.cell?.height ?? 18;
        const terminalRect = terminal.element.getBoundingClientRect();
        const containerRect = terminal.element.parentElement.getBoundingClientRect();

        hintEl.textContent = '⏎ ' + (PasswordPromptHelper._submitPhase ? PasswordPromptHelper.submitHintText : PasswordPromptHelper.hintText);
        hintEl.style.lineHeight = cellHeight + 'px';
        hintEl.style.display = 'block';

        let x = terminalRect.left - containerRect.left + (PasswordPromptHelper._promptCol + 1.5) * cellWidth;
        let y = terminalRect.top - containerRect.top + viewportRow * cellHeight;

        // Keep the chip inside the container; move it below (or above on the last
        // row) the prompt line when the right edge would clip it, so it never
        // covers the cursor cell :
        const maxX = containerRect.width - hintEl.offsetWidth - 2;
        if (x > maxX) {
            x = Math.max(0, maxX);
            y += (viewportRow + 1 < terminal.rows) ? cellHeight : -cellHeight;
        }

        hintEl.style.left = x + 'px';
        hintEl.style.top = y + 'px';
    },

    // Called by native right after the password has been pasted : swap the chip
    // to "Press Enter to submit". The server's next output hides it (check()) :
    showSubmitHint: function () {
        if (!PasswordPromptHelper.hintEl) {
            return;
        }
        PasswordPromptHelper._submitPhase = true;
        PasswordPromptHelper.armed = true;
        PasswordPromptHelper.reposition();
    },

    hide: function (notifyNative) {
        PasswordPromptHelper._submitPhase = false;
        if (PasswordPromptHelper.hintEl) {
            PasswordPromptHelper.hintEl.style.display = 'none';
        }
        if (PasswordPromptHelper.armed) {
            PasswordPromptHelper.armed = false;
            if (notifyNative) {
                JS2IOS.calliOSFunction('notifyPasswordPromptDismissed');
            }
        }
    },

    // The line of the prompt changed row without any output (⌘K). The signature
    // follows it : a prompt the user chose to answer manually must not look like a
    // new one at the next write, it would arm Enter again.
    rowMoved: function (fromRow, toRow) {
        const prefix = fromRow + '|';
        if (PasswordPromptHelper._lastSignature === null || !PasswordPromptHelper._lastSignature.startsWith(prefix)) {
            return;
        }

        PasswordPromptHelper._lastSignature = toRow + '|' + PasswordPromptHelper._lastSignature.substring(prefix.length);
        PasswordPromptHelper._promptRow = toRow;
        PasswordPromptHelper.reposition();
    },

    // Called by native after the password has been pasted, on any other user
    // keystroke while armed, or when arming is vetoed. _lastSignature is kept on
    // purpose : the current prompt must not re-arm (see its declaration above).
    hideHint: function () {
        PasswordPromptHelper.hide(false);
    }
};

const TerminalHelper = {
    scrolly: null,
    lastSelectedText: null,
    cursorBlinkInterval: null,
    selectionManager: null,
    canNotifySelectionChange: true,
    endCopySelectedTextCallback: null,

    ready: function () {
        // Applying a border to the terminal screen if fixedSize enabled :
        if (terminalSettings.fixedSize) {
            let xtermScreenStyle = document.querySelector('div.xterm-screen').style;
            xtermScreenStyle.border = '1px solid rgba(127,127,127,0.2)';
            xtermScreenStyle.borderStyle = 'none solid solid none';

            setTimeout(function () {
                TerminalHelper.changeFontSize(TerminalHelper.retriveFontSize());
            }, 500);
        }

        terminal.onData(function (data) {
            JS2IOS.calliOSFunction('dataPushBack', data);
        });

        terminal.onBinary(function (data) {
            console.log('On Binary Called');
        });

        // #994 : Enable touch -> wheel forwarding (finger scroll in neovim/vim/less...).
        // The scroll-mode handler self-gates (it only acts when the app uses mouse
        // tracking or the alternate buffer), so this is inert for normal scrollback.
        TerminalHelper.changeTouchMode('scroll');

        // #1726 : direction of that forwarding, chosen in the app settings :
        TouchHelper.naturalScrolling = terminalSettings.naturalTouchScrolling === true;

        // Notify that all components are now ready :
        JS2IOS.calliOSFunction('notifyTerminalReady');
    },

    setWebViewTitle: function (title) {
        document.title = title;
    },

    saveState: debounce(() => {
        const encodedContent = Base64.btoa(encodeURIComponent(serializeAddon.serialize({
            scrollback: 1000,
            excludeModes: false,
            excludeAltBuffer: false
        })));
        JS2IOS.calliOSFunction('saveState', encodedContent);
    }, 1000),

    restoreState: function (encodedContent) {
        // A serialized buffer never carries image bytes : drop any unfinished
        // multipart transfer before replaying the text (#1708).
        InlineImageHelper.reset();
        terminal.write(decodeURIComponent(atob(encodedContent)));
    },

    exportBuffer: function (exportType) {
        let exportResult = '';
        switch (exportType) {
            case 'html':
                let htmlOutput = serializeAddon.serializeAsHTML({
                    includeGlobalBackground: true
                });
                let styles = `
                    html, body, pre { 
                        margin: 0; 
                    } 
                    pre>div { 
                        padding:5px;
                    } 
                    * { 
                        font-family: monospace !important
                    }
                `;
                exportResult = htmlOutput.replace(
                    '<html>',
                    `<html><head><style>${styles}</style></head>`
                );
                break;
            case 'txt':
                exportResult = TerminalHelper.exportScrollback();
                break;
            default:
                exportResult = exportResult = serializeAddon.serialize();
        }
        JS2IOS.calliOSFunction('exportBuffer', {
            exportContent: Base64.utoa(exportResult),
            exportType: exportType
        });
    },

    focus: function (enable) {
        const focusEvent = new CustomEvent(enable ? "focus" : "blur", {});
        terminal.textarea.dispatchEvent(focusEvent);
    },

    enableCursorBlink: function (enable) {
        const renderType = TerminalHelper.getRenderType();
        if ('disabled' == terminalSettings.cursorBlink) {
            enable = false;
        }

        if (TerminalHelper.cursorBlinkInterval) {
            clearInterval(TerminalHelper.cursorBlinkInterval);
        }
        const applyBlink = function () {
            terminal._core.optionsService.options.cursorBlink = enable;

            // #974 : Upgrade xterm.js to 5.3.0 ->
            if (terminal._core._coreBrowserService) {
                terminal._core._coreBrowserService.isFocused = enable;
                terminal._core._coreBrowserService._cachedIsFocused = true;
            }
            if ('DOM' === renderType) {
                const cursorEl = document.querySelector('span.xterm-cursor');
                const rowsEl = document.querySelector('div.xterm-rows');
                if (cursorEl) cursorEl.classList.add('xterm-cursor-blink');
                if (rowsEl) rowsEl.classList.add('xterm-focus');
            }
            // <- #974 : Upgrade xterm.js to 5.3.0

            if (terminal.textarea) {
                TerminalHelper.focus(enable);
            }
        };
        applyBlink();
        TerminalHelper.cursorBlinkInterval = setInterval(applyBlink, 1500);
    },

    scrollToBottom: function () {
        terminal.scrollToBottom();
    },

    copySelectedText: debounce(() => {
        // An empty selection must never reach the clipboard : entering an alternate
        // screen app (vi, ...) clears the selection and would flush the copy buffer.
        if (TerminalHelper.lastSelectedText == null || TerminalHelper.lastSelectedText === '') {
            return;
        }

        JS2IOS.calliOSFunction('notifyCopyTextSelection', [Base64.utoa(TerminalHelper.lastSelectedText)]);

        if (TerminalHelper.endCopySelectedTextCallback) {
            TerminalHelper.endCopySelectedTextCallback();
            TerminalHelper.endCopySelectedTextCallback = null;
        }
    }, navigator.platform.startsWith('Mac') ? 1 : 250),

    copyScreenContent: function () {
        TerminalHelper.canNotifySelectionChange = false;
        TerminalHelper.selectScreen();
        TerminalHelper.endCopySelectedTextCallback = function () {
            TerminalHelper.clearSelection();
            TerminalHelper.canNotifySelectionChange = true;
        };
        TerminalHelper.lastSelectedText = TerminalHelper.exportSelectedText();
        TerminalHelper.copySelectedText();
    },

    copyAllContent: function () {
        TerminalHelper.canNotifySelectionChange = false;
        TerminalHelper.selectAll();
        TerminalHelper.endCopySelectedTextCallback = function () {
            TerminalHelper.clearSelection();
            TerminalHelper.canNotifySelectionChange = true;
        }
        TerminalHelper.lastSelectedText = TerminalHelper.exportSelectedText();
        TerminalHelper.copySelectedText();
    },

    // ⌘A / Edit ▸ Select All (native : WKTermView.selectAll) : scrollback included,
    // up to the last row that holds text. terminal.selectAll() would also take
    // the blank rows below the prompt : ⌘C then ⌘V would paste them as line feeds.
    selectAll: function () {
        const buffer = terminal.buffer.active;
        let lastRow = buffer.length - 1;
        while (lastRow >= 0 && buffer.getLine(lastRow).translateToString(true).trim() === '') {
            lastRow--;
        }

        if (lastRow < 0) {
            TerminalHelper.clearSelection();
            return;
        }

        // iOS : the handles keep the points of the last touch selection, they would
        // come back there instead of framing this one :
        if (!terminalSettings.isMacOS) {
            selectionHandlesAddon.selectionStart = { row: 0, column: 0 };
            selectionHandlesAddon.selectionEnd = { row: lastRow, column: terminal.cols - 1 };
        }

        terminal.selectLines(0, lastRow);

        // Not left to onSelectionChange : it is muted while a find session is open
        // (#539) and debounced by 500 ms on iOS, ⌘C would copy an older selection :
        TerminalHelper.lastSelectedText = TerminalHelper.exportSelectedText();
    },

    // ⌘K / Edit ▸ Clear Terminal (native : WKTermView.clearTerminal) : screen and
    // scrollback, the line of the cursor moves to the top. Display only, nothing is
    // sent to the remote program : vim or tmux do not know that their screen is gone.
    clearTerminal: function () {
        const buffer = terminal.buffer.active;
        const cursorRow = buffer.baseY + buffer.cursorY;

        TerminalHelper.clearSelection();
        terminal.clear();
        PasswordPromptHelper.rowMoved(cursorRow, buffer.baseY + buffer.cursorY);
    },

    selectScreen: function () {
        const startRow = terminal._core._bufferService.buffer.ydisp;
        const endRow = startRow + terminal.rows;
        terminal.selectLines(startRow, endRow);
    },

    clearSelection: function () {
        terminal.clearSelection();
        TerminalHelper.lastSelectedText = null;
    },

    exportSelectedText: function () {
        return terminal.getSelection();
    },

    exportScrollback: function () {
        terminal.selectAll();
        const textSelection = TerminalHelper.exportSelectedText();
        terminal.clearSelection();

        return textSelection;
    },

    exportScreenText: function () {
        TerminalHelper.selectScreen();
        const textSelection = TerminalHelper.exportSelectedText();
        terminal.clearSelection();

        return textSelection;
    },

    serializeScreen: function () {
        return serializeAddon.serialize({ scrollback: 0 });
    },

    // Used for VoiceOver support :
    exportRawScreenRows: function () {
        const renderType = TerminalHelper.getRenderType();
        if ('DOM' === renderType) {
            return {
                rows: Array.from(document.querySelectorAll('div.xterm-rows div')).map((element, index) => {
                    return element.textContent.trim();
                }),
                lineHeight: parseInt(document.querySelector('div.xterm-rows div').style.lineHeight, 10)
            };
        } else {
            const startRow = terminal._core._bufferService.buffer.ydisp;
            const endRow = startRow + terminal.rows;
            let rows = [];
            for (let rowIndex = startRow; rowIndex < endRow; rowIndex++) {
                let rawRow = terminal._core._bufferService.buffer.translateBufferLineToString(rowIndex).trim();
                rows.push(rawRow);
            }
            return {
                rows,
                lineHeight: parseInt(document.querySelector('div.xterm-screen').style.height, 10) / rows.length
            };
        }
    },

    getRenderType: function () {
        const hasWebGLAddon = terminal._addonManager._addons.some(
            addon => addon.instance && addon.instance._addonType === "WebglAddon"
        );
        if (hasWebGLAddon) return "WEBGL";
        const hasCanvasAddon = terminal._addonManager._addons.some(
            addon => addon.instance && addon.instance._addonType === "CanvasAddon"
        );
        return hasCanvasAddon ? "canvas" : "DOM";
    },

    // Picture in Picture of a terminal (WebSSH_Native specs/terminal-pip, D-014) ->
    // Returns the terminal screen as a JPEG data URL, read from the renderer
    // canvases instead of the web view. WebKit stops painting the page of a
    // window that is not on screen (an unselected Mac tab) and the native
    // capture then returns the same image for ever. xterm.js stops too
    // (requestAnimationFrame, paused render service), so the rows are rendered
    // here first, synchronously, through the render service.
    // Returns "" when there is nothing reliable to read : DOM renderer (no
    // canvas), lost WebGL context, renderer not ready. The caller then shows
    // its "not displayed" notice.
    // Relies on WebglAddon(true) (preserveDrawingBuffer), like the magnifier.
    pipFrame: function (maxWidth) {
        try {
            if (TerminalHelper.getRenderType() === "DOM") return "";
            const screen = document.querySelector('div.xterm-screen');
            if (!screen) return "";

            const renderService = terminal._core._renderService;
            if (!renderService || typeof renderService._renderRows !== "function") return "";
            renderService._renderRows(0, terminal.rows - 1);

            const canvases = Array.from(screen.querySelectorAll('canvas'))
                .filter(canvas => canvas.width > 0 && canvas.height > 0);
            if (canvases.length === 0) return "";
            for (const canvas of canvases) {
                // On a 2D canvas both calls return null : nothing is created.
                const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
                if (gl && gl.isContextLost()) return "";
            }

            const width = Math.max(...canvases.map(canvas => canvas.width));
            const height = Math.max(...canvases.map(canvas => canvas.height));
            const scale = (maxWidth > 0 && width > maxWidth) ? maxWidth / width : 1;

            const frame = TerminalHelper._pipCanvas || (TerminalHelper._pipCanvas = document.createElement('canvas'));
            frame.width = Math.max(2, Math.round(width * scale));
            frame.height = Math.max(2, Math.round(height * scale));
            const context = frame.getContext('2d');
            const theme = terminal.options.theme || {};
            context.fillStyle = theme.background || '#000000';
            context.fillRect(0, 0, frame.width, frame.height);
            // Document order is the stacking order : text, then links, images…
            for (const canvas of canvases) {
                context.drawImage(canvas, 0, 0, canvas.width * scale, canvas.height * scale);
            }
            return frame.toDataURL('image/jpeg', 0.85);
        } catch (error) {
            return "";
        }
    },
    // <- Picture in Picture of a terminal

    getBracketedPasteMode: function () {
        // Support of "Bracketed Paste" mode #1356 ->
        return terminal._core.coreService.decPrivateModes.bracketedPasteMode;
        // <- Support of "Bracketed Paste" mode #1356
    },

    onBell: debounce(() => {
        JS2IOS.calliOSFunction('notifyTerminalBell');
    }, 250),

    getCursorPosition: function () {
        return [terminal.buffer.active.cursorX, terminal.buffer.active.cursorY];
    },

    onTitleChange: debounce((title) => {
        // #1752 : btoa throws InvalidCharacterError above U+00FF, so a title
        // such as "✳ session" never reached the native side (which decodes
        // the payload as UTF-8, hence utoa) :
        JS2IOS.calliOSFunction('notifyTerminalTitle', Base64.utoa(title));
    }, 250),

    onSelectionChangeMacOS: function () {
        // Search in terminal buffer #539 : the active match is a selection, it
        // must not feed copy-on-select :
        if (SearchHelper.active) {
            return;
        }

        TerminalHelper.lastSelectedText = TerminalHelper.exportSelectedText();

        if (terminalSettings.copyOnSelect) {
            TerminalHelper.copySelectedText();
        }
    },

    // On iOS we need to debounce selection changes because selected value is not immediately available after selection change event.
    onSelectionChangeIOS: debounce(() => {
        // Search in terminal buffer #539 : the active match is a selection, it
        // must neither feed copy-on-select nor pop the selection menu :
        if (SearchHelper.active) {
            return;
        }

        TerminalHelper.lastSelectedText = TerminalHelper.exportSelectedText();

        if (terminalSettings.copyOnSelect) {
            TerminalHelper.copySelectedText();
        }

        // Notify iOS / iPadOS of selection changes in order to show the popup menu :
        if (TerminalHelper.lastSelectedText != "" && TerminalHelper.canNotifySelectionChange) {
            JS2IOS.calliOSFunction('notifyTextSelectionChange', [Base64.utoa(TerminalHelper.lastSelectedText)]);
        }
    }, 500),

    documentFragmentToText: function (documentFragment) {
        let text = '';

        documentFragment.childNodes.forEach(function (parentChild) {
            if (parentChild.tagName == 'SPAN') {
                text += parentChild.innerText;
            } else if (parentChild.tagName == 'DIV') {
                text += TerminalHelper.documentFragmentToText(parentChild) + '\n';
            }
        });

        return text;
    },

    logError: function (event) {
        const errorLoggingStrategy = 'REPORT'; // REPORT or ALERT

        let msg = event.message;
        let source = event.filename;
        let lineno = event.lineno;
        let colno = event.colno;
        let error = event.error;
        let time = event.time;

        let errorLog = msg + ' : ' + error + ' : ' + lineno;

        if ('ALERT' == errorLoggingStrategy) {
            alert(errorLog);
        }

        JS2IOS.calliOSFunction('logError', errorLog);
    },

    retriveFontSize: function () {
        return parseInt(terminal.options.fontSize, 10);
    },

    changeFontSize: function (size) {
        terminal.options.fontSize = size;

        setTimeout(function () {
            ResizeHelper.onWindowResize();

            setTimeout(function () {
                TerminalHelper.scrollToBottom();
            }, 100);
        }, 100);
    },

    extractTerminalSettings: function (hashString) {
        let fragmentJson = atob(hashString.replace('#', ''));
        let fragment = {};

        if (fragmentJson) {
            try {
                fragment = JSON.parse(fragmentJson);
            } catch (e) {
                alert(e);
            }
        }

        let terminalSettings = {
            badgeContent: '',
            badgeColor: '#ff0000',
            badgeFontSize: 40,
            badgePosition: 'top-right',
            cols: 80,
            copyOnSelect: false,
            cursorBlink: 'normal',
            cursorInactiveStyle: 'outline',
            cursorStyle: 'block',
            fixedSize: false,
            fontFamily: '"Cascadia Code", Menlo, monospace',
            fontSize: 9,
            handedness: 'right',
            inlineImagesStrategy: 'enabled',
            isMacOS: false,
            naturalTouchScrolling: false,
            openLinksStrategy: 'disabled',
            passwordPromptHintEnabled: false,
            passwordPromptDetectionScope: 'enabled',
            remoteCharacterSet: 'UTF-8',
            reverseWraparound: true,
            rows: 25,
            runMode: 'normal',
            rendererMode: 'canvas',
            scrollback: 1000,
            theme: {}
        }

        if (fragment.badgeContent) {
            terminalSettings.badgeContent = fragment.badgeContent;
        }

        if (fragment.badgeColor) {
            terminalSettings.badgeColor = fragment.badgeColor;
        }

        if (fragment.badgeFontSize) {
            terminalSettings.badgeFontSize = fragment.badgeFontSize;
        }

        if (fragment.badgePosition) {
            terminalSettings.badgePosition = fragment.badgePosition;
        }

        if (fragment.fontSize) {
            terminalSettings.fontSize = fragment.fontSize;
        }

        if (fragment.reverseWraparound) {
            terminalSettings.reverseWraparound = fragment.reverseWraparound;
        }

        // #1726 : finger scroll direction of the touch -> wheel forwarder :
        if (fragment.naturalTouchScrolling === true || fragment.naturalTouchScrolling === 'true') {
            terminalSettings.naturalTouchScrolling = true;
        }

        if (fragment.operatingSystem && fragment.operatingSystem == 'macOS') {
            terminalSettings.isMacOS = true;
        }

        if (fragment.remoteCharacterSet) {
            terminalSettings.remoteCharacterSet = fragment.remoteCharacterSet;
        }

        if (fragment.scrollback) {
            terminalSettings.scrollback = fragment.scrollback;
        }

        if (fragment.fontFamily) {
            terminalSettings.fontFamily = fragment.fontFamily;
            TerminalHelper.loadFont(terminalSettings.fontFamily);
        }

        if (fragment.runMode) {
            terminalSettings.runMode = fragment.runMode;
        }

        if (fragment.rendererMode) {
            terminalSettings.rendererMode = fragment.rendererMode;
        }

        if (fragment.textSelectionStrategy && fragment.textSelectionStrategy == 'clipboard') {
            terminalSettings.copyOnSelect = true;
        }

        if (fragment.cursorStyle) {
            terminalSettings.cursorStyle = fragment.cursorStyle;
            terminalSettings.cursorInactiveStyle = fragment.cursorStyle;
        }

        if (fragment.cursorBlink) {
            terminalSettings.cursorBlink = fragment.cursorBlink;
        }

        if (fragment.handedness) {
            terminalSettings.handedness = fragment.handedness;
        }

        if (fragment.openLinksStrategy) {
            terminalSettings.openLinksStrategy = fragment.openLinksStrategy;
        }

        if (fragment.passwordPromptHintStrategy && fragment.passwordPromptHintStrategy != 'disabled') {
            terminalSettings.passwordPromptHintEnabled = true;
        }

        if (fragment.passwordPromptDetectionScope) {
            terminalSettings.passwordPromptDetectionScope = fragment.passwordPromptDetectionScope;
        }

        if (fragment.terminalSize) {
            let regex = /(?<cols>[0-9]+)x(?<rows>[0-9]+)/g;
            let match = regex.exec(fragment.terminalSize);

            if (match) {
                let cols = parseInt(match.groups['cols'], 10);
                let rows = parseInt(match.groups['rows'], 10);

                terminalSettings.cols = cols;
                terminalSettings.rows = rows;
                terminalSettings.fixedSize = true;
            }
        }

        // Inline images (SIXEL / iTerm2) #1457 #1708 :
        if (fragment.inlineImagesStrategy) {
            terminalSettings.inlineImagesStrategy = fragment.inlineImagesStrategy;
        }

        if (fragment.theme) {
            terminalSettings.theme = JSON.parse(fragment.theme);
        }

        return terminalSettings;
    },

    applyTheme: function (theme) {
        terminal._publicOptions.theme = theme;

        if (theme.background) {
            document.querySelector('body').style.backgroundColor = theme.background;
        }
    },

    buildTheme: function (terminalSettings) {
        let theme = terminalSettings.theme;
        theme.cursor = theme.cursorColor;
        theme.cursorAccent = theme.background;
        //theme.selectionForeground = ColorHelper.invertColor(theme.foreground);
        theme.selectionInactiveBackground = ColorHelper.invertColor(theme.background);

        // #1173 Theme : Purple color should be named Magenta (ANSI) ->
        theme.magenta = theme.purple;
        theme.brightMagenta = theme.brightPurple;
        // <- #1173 Theme : Purple color should be named Magenta (ANSI)

        // Custom Terminal Selection Handles Styles ->
        let style = document.getElementById('terminal-selection-handles-style');
        if (!style) {
            style = document.createElement('style');
            style.id = 'terminal-selection-handles-style';
            document.head.appendChild(style);
        }
        // box-shadow instead of border : the handles' border is a transparent
        // 12px hit-zone extension (44px Apple HIG target), it must stay intact.
        // INSET so the ring hugs the visible 20px dot — an outer shadow would
        // outline the invisible 44px hit zone (giant teardrop) instead :
        style.textContent = `
        .terminal-selection-handle.start-handle,
        .terminal-selection-handle.end-handle {
            background-color: ${theme.cursor} !important;
            box-shadow: inset 0 0 0 1px ${theme.background};
        }`;
        // <- Custom Terminal Selection Handles Styles

        // Search in terminal buffer #539 : match colours follow the theme :
        SearchHelper.configure(theme);

        return theme;
    },

    applyRawTheme: function (themeObj) {
        let builtTheme = TerminalHelper.buildTheme({ theme: themeObj });
        TerminalHelper.applyTheme(builtTheme);
    },

    buildTerminalSettings: function (terminalSettings) {
        return {
            fontFamily: terminalSettings.fontFamily,
            allowTransparency: false,
            bellStyle: 'none',
            theme: TerminalHelper.buildTheme(terminalSettings),
            fontSize: terminalSettings.fontSize,
            fontWeight: 'normal',
            fontWeightBold: 'normal',
            cursorStyle: terminalSettings.cursorStyle,
            cursorInactiveStyle: terminalSettings.cursorStyle,
            customGlyphs: true,
            scrollback: terminalSettings.scrollback,
            rows: terminalSettings.rows,
            cols: terminalSettings.cols,
            macOptionClickForcesSelection: true,
            // Search in terminal buffer #539 : the search addon highlights
            // matches through registerDecoration(), a proposed API in 5.5 ;
            // overviewRulerWidth draws the match marks along the scrollbar
            // (.xterm-decoration-overview-ruler is offset in xterm-webssh.css).
            allowProposedApi: true,
            overviewRulerWidth: 14,
            // OSC 8 hyperlinks #1768 : the core OscLinkProvider is always
            // registered (not an addon) and, without a linkHandler, falls back
            // to confirm() + window.open(), which returns null inside WKWebView :
            // the link never opens and the Open Links Strategy is ignored. Route
            // the activation to the native bridge instead ; the native side
            // confirms the real destination (the label can hide it) and applies
            // the strategy, "disabled" included. Non-http(s) schemes stay
            // inactive (allowNonHttpProtocols left to its default).
            linkHandler: {
                activate: TerminalHelper.onHyperlinkClick,
            },
        };
    },

    // Column (rectangular) selection with ⌥⌘+drag, like VS Code on macOS (#1679) ->
    // xterm.js only triggers column mode on ⌥+drag when macOptionClickForcesSelection
    // is off — but that option must stay on so ⌥+click keeps selecting text while
    // mouse reporting is active (vim, tmux...). WKWebView identifies as "Macintosh"
    // on iPadOS too, so column mode is unreachable on every platform : rebind the
    // trigger to ⌥⌘, which conflicts with neither.
    //!\\ Patches a private service : re-check after any xterm.js upgrade //!\\
    enableColumnSelection: function (terminal) {
        const selectionService = terminal._core?._selectionService;

        if (!selectionService) {
            console.error('Column selection: _selectionService not found, skipping');
            return;
        }

        selectionService.shouldColumnSelect = (event) => event.altKey && event.metaKey;
    },
    // <- Column (rectangular) selection

    loadFont: function (fontFamily, callback) {
        var fontStyle = document.createElement('style');
        fontStyle.appendChild(document.createTextNode("\
        @font-face {\
            font-family: " + fontFamily + ";\
            src: url('font://webssh/" + fontFamily + ".woff2') format('woff2');\
            font-weight: normal;\
            font-style: normal;\
            font-display: swap;\
        }\
        "));
        document.head.appendChild(fontStyle);

        // Use the FontFaceSet API to check when the font is loaded :
        document.fonts.load(`16px "${fontFamily}"`).then(() => {
            console.log(`Font ${fontFamily} loaded successfully`);
            if (callback) {
                callback();
            }
        }).catch((error) => {
            console.error(`Failed to load font ${fontFamily}:`, error);
        });
    },

    onBufferChange: function (buffer) {
        // Hide Scrolly when alternate buffer is active :
        buffer.type === 'alternate' ? TerminalHelper.scrolly.hide() : TerminalHelper.scrolly.show();

        // A full-screen app (vim, less...) took over : any pending password prompt is stale :
        if (buffer.type === 'alternate') {
            PasswordPromptHelper.hide(true);
        }

        // Search in terminal buffer #539 : decorations are marker-bound to the
        // buffer that was active, re-run on normal <-> alternate switch (the
        // search only ever covers buffer.active) :
        if (SearchHelper.active && SearchHelper.lastTerm) {
            SearchHelper.next();
        }

        // Inform WebSSH that the buffer has changed :
        JS2IOS.calliOSFunction('notifyBufferChange', buffer.type);
    },

    changeTouchMode: function (touchMode) {
        const xtermScreen = document.querySelector('.xterm-screen');

        switch (touchMode) {
            case 'select':
                // #994 : Stop forwarding finger scroll while selecting text ->
                xtermScreen.removeEventListener("touchstart", TouchHelper.scrollForwardHandler, { capture: true, passive: false });
                xtermScreen.removeEventListener("touchmove", TouchHelper.scrollForwardHandler, { capture: true, passive: false });
                xtermScreen.removeEventListener("touchend", TouchHelper.scrollForwardHandler, { capture: true, passive: false });
                xtermScreen.removeEventListener("touchcancel", TouchHelper.scrollForwardHandler, { capture: true, passive: false });
                // <- #994

                xtermScreen.addEventListener("touchstart", TouchHelper.touchHandler, true);
                xtermScreen.addEventListener("touchmove", TouchHelper.touchHandler, true);
                xtermScreen.addEventListener("touchend", TouchHelper.touchHandler, true);
                xtermScreen.addEventListener("touchcancel", TouchHelper.touchHandler, true);
                break;

            case 'scroll':
                xtermScreen.removeEventListener("touchstart", TouchHelper.touchHandler, true);
                xtermScreen.removeEventListener("touchmove", TouchHelper.touchHandler, true);
                xtermScreen.removeEventListener("touchend", TouchHelper.touchHandler, true);
                xtermScreen.removeEventListener("touchcancel", TouchHelper.touchHandler, true);

                // #994 : Forward finger scroll to the server (neovim/vim/less...) ->
                // When an application is in mouse-tracking or alternate-buffer mode,
                // native viewport scrolling does nothing useful, so we translate the
                // swipe into synthetic wheel events that xterm.js forwards to the host.
                xtermScreen.addEventListener("touchstart", TouchHelper.scrollForwardHandler, { capture: true, passive: false });
                xtermScreen.addEventListener("touchmove", TouchHelper.scrollForwardHandler, { capture: true, passive: false });
                xtermScreen.addEventListener("touchend", TouchHelper.scrollForwardHandler, { capture: true, passive: false });
                xtermScreen.addEventListener("touchcancel", TouchHelper.scrollForwardHandler, { capture: true, passive: false });
                // <- #994
                break;

            default:
                return;
        }
    },

    // ⌘+click paste must not fire on the click that ends a selection drag —
    // ⌥⌘+drag column selection (#1679) or ⌘+drag — so remember where the
    // press started to tell a click from a drag release :
    _pasteGestureOrigin: null,

    mouseDownListener: function (event) {
        TerminalHelper._pasteGestureOrigin = { x: event.clientX, y: event.clientY };
    },

    clickListener: function (event) {
        const origin = TerminalHelper._pasteGestureOrigin;
        const dragged = origin !== null
            && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 5;

        if (event.button == 0 && event.metaKey && !event.altKey && !dragged) { // Cmd + Left Click => Want to paste content from clipboard
            JS2IOS.calliOSFunction('pasteClipboardContent');

        } else {
            // Only if alternate buffer is active :
            if (terminal.buffer.active.type == 'alternate') {
            }
        }
    },

    registerHandlers: function () {
        HandlerHelper.registerAll(terminal);
    },

    setClipboardFromOSC52: debounce((pd) => {
        JS2IOS.calliOSFunction('setClipboardFromOSC52', pd);
    }, 250),

    setBadgeContent: function (badgeContent) {
        const badge = document.getElementById('badge');
        badge.textContent = badgeContent;
    },

    onLinkClick: function (event, uri) {
        JS2IOS.calliOSFunction('openLink', uri);
    },

    // OSC 8 hyperlinks #1768 : separate bridge function so the native side can
    // ask for confirmation before applying the Open Links Strategy.
    onHyperlinkClick: function (event, uri) {
        JS2IOS.calliOSFunction('openHyperlink', uri);
    }
};

const TouchHelper = {
    // Based on : https://stackoverflow.com/a/1781750
    touchHandler: function (event) {
        var touches = event.changedTouches,
            first = touches[0],
            type = "";
        switch (event.type) {
            case "touchstart": type = "mousedown"; break;
            case "touchmove": type = "mousemove"; break;
            case "touchend": type = "mouseup"; break;
            default: return;
        }

        // initMouseEvent(type, canBubble, cancelable, view, clickCount, 
        //                screenX, screenY, clientX, clientY, ctrlKey, 
        //                altKey, shiftKey, metaKey, button, relatedTarget);

        var simulatedEvent = document.createEvent("MouseEvent");
        simulatedEvent.initMouseEvent(type, true, true, window, 1,
            first.screenX, first.screenY,
            first.clientX, first.clientY, false,
            false, false, false, 0/*left*/, null);

        first.target.dispatchEvent(simulatedEvent);

        // We don't want to prevent default behaviour (OS handling, long press...)
        // So this line is commented :
        //event.preventDefault();

        // We don't want to propagate the event to the terminal :
        event.stopPropagation();
    },

    // #994 : Forward finger scroll to the server ->
    // Per-gesture state for the touch -> wheel forwarder :
    _scrollActive: false,   // gesture is armed (forwarding may apply)
    _scrollEmitted: false,  // we have started forwarding (>= 1 line scrolled)
    _scrollLastY: 0,
    _scrollAccum: 0,
    // #1726 : set from the `naturalTouchScrolling` terminal setting (off by default).
    naturalScrolling: false,

    // Decide whether the current gesture should be forwarded to the host.
    // We only forward when native viewport scrolling wouldn't reach the server :
    //   - the application enabled mouse tracking (e.g. neovim `:set mouse=a`), or
    //   - the alternate buffer is active (full-screen apps : vim, less, man...).
    // In every other case we leave the native scrollback scrolling untouched.
    shouldForwardScroll: function () {
        // #1636 : while a local text-selection drag is in progress, the
        // selection wins over mouse-tracking scroll forwarding :
        if (typeof selectionHandlesAddon !== 'undefined' && selectionHandlesAddon &&
            (selectionHandlesAddon.isSelecting || selectionHandlesAddon._activeHandle)) {
            return false;
        }

        try {
            if (terminal._core.coreMouseService.areMouseEventsActive) {
                return true;
            }
        } catch (e) { }

        return terminal.buffer.active.type === 'alternate';
    },

    // One terminal line in CSS pixels, used to size each synthetic wheel event :
    scrollLineHeight: function () {
        try {
            const height = terminal._core._renderService.dimensions.css.cell.height;
            if (height > 0) {
                return height;
            }
        } catch (e) { }

        return 17;
    },

    scrollForwardHandler: function (event) {
        switch (event.type) {
            case 'touchstart':
                // Ignore multi-touch (pinch/zoom...) and only arm when forwarding applies :
                if (event.touches.length !== 1) {
                    TouchHelper._scrollActive = false;
                    return;
                }

                // Arm tracking, but DON'T swallow the touch here. A tap (no movement)
                // must still reach xterm.js as a synthesized mouse click so TUI buttons
                // and mouse-mode apps keep working. We only take over the gesture once a
                // real scroll of at least one line happens (see 'touchmove').
                TouchHelper._scrollActive = TouchHelper.shouldForwardScroll();
                TouchHelper._scrollEmitted = false;
                TouchHelper._scrollLastY = event.touches[0].clientY;
                TouchHelper._scrollAccum = 0;
                break;

            case 'touchmove':
                if (!TouchHelper._scrollActive || event.touches.length !== 1) {
                    return;
                }

                // #1636 : a selection drag started mid-gesture (long-press) — stand down :
                if (typeof selectionHandlesAddon !== 'undefined' && selectionHandlesAddon &&
                    (selectionHandlesAddon.isSelecting || selectionHandlesAddon._activeHandle)) {
                    TouchHelper._scrollActive = false;
                    return;
                }

                const touch = event.touches[0];

                // dy > 0 : the finger moves down.
                const dy = touch.clientY - TouchHelper._scrollLastY;
                TouchHelper._scrollLastY = touch.clientY;
                TouchHelper._scrollAccum += dy;

                const step = TouchHelper.scrollLineHeight();
                let emitted = false;

                while (Math.abs(TouchHelper._scrollAccum) >= step) {
                    const dir = TouchHelper._scrollAccum > 0 ? 1 : -1;
                    // #1726 : historical direction = finger down sends wheel down
                    // (later content). Natural = the content follows the finger,
                    // as everywhere else in iOS : finger down sends wheel up.
                    const wheelDir = TouchHelper.naturalScrolling ? -dir : dir;
                    const wheel = new WheelEvent('wheel', {
                        deltaY: wheelDir * step, // pixel mode (deltaMode 0) : WebKit ignores deltaMode in ctor
                        deltaX: 0,
                        bubbles: true,
                        cancelable: true,
                        clientX: touch.clientX,
                        clientY: touch.clientY,
                    });
                    (event.target || document.querySelector('.xterm-screen')).dispatchEvent(wheel);

                    TouchHelper._scrollAccum -= dir * step;
                    emitted = true;
                }

                // Take over the gesture (suppress native scroll / click synthesis) only
                // once we've actually scrolled. A pure tap never reaches this branch, so
                // its synthesized click is preserved.
                if (emitted || TouchHelper._scrollEmitted) {
                    TouchHelper._scrollEmitted = true;
                    event.preventDefault();
                    event.stopPropagation();
                }
                break;

            case 'touchend':
            case 'touchcancel':
                TouchHelper._scrollActive = false;
                TouchHelper._scrollEmitted = false;
                TouchHelper._scrollAccum = 0;
                break;

            default:
                return;
        }
    }
    // <- #994
};
