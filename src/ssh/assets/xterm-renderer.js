/**
 * Copyright (c) 2022-2026, Arnaud MENGUS (MIT License)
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

// Choice of the terminal renderer (#1842, after #1295).
//
// The app asks for a renderer ("webgl" or "canvas") but only the page knows
// what the web view really allows : Lockdown Mode refuses WebGL, and the app
// does not always see that Lockdown Mode is on (macOS). The WebGL addon then
// throws, either when it is created or when the terminal opens, and the
// terminal never starts.
//
// RendererHelper.load() therefore never throws : WebGL is tried only when
// WebGL2 answers, any failure falls back to Canvas, and a Canvas failure
// leaves the built-in DOM renderer of xterm.js. The renderer must never
// prevent terminal.open().
//
// This file touches neither `window` nor `document` by itself : the page
// passes what it needs in `options`, which is also how the unit tests of the
// app run it (WebSSHTests, TerminalRendererFallbackTests).
const RendererHelper = {
    // True when the web view gives a WebGL2 context. The probe context is
    // released at once : a web view only keeps a few of them alive.
    hasWebGL2: function (doc) {
        try {
            const gl = doc.createElement('canvas').getContext('webgl2');
            if (!gl) {
                return false;
            }

            const loseContext = gl.getExtension('WEBGL_lose_context');
            if (loseContext) {
                loseContext.loseContext();
            }

            return true;
        } catch (e) {
            return false;
        }
    },

    // Loads the renderer addon into `terminal`, before terminal.open().
    //
    // options :
    //   createWebgl()   returns a new WebglAddon
    //   createCanvas()  returns a new CanvasAddon
    //   hasWebGL2()     true when WebGL2 can be used
    //   log(message, error)  reports a fallback (optional)
    //   setTimeout(callback, delay)  timer of the context loss (optional)
    //
    // Returns { type, addon, fallbackReason } : type is "webgl", "canvas" or
    // "dom", fallbackReason is null when the requested renderer was loaded.
    load: function (terminal, requestedMode, options) {
        const log = options.log || function () { };
        let fallbackReason = null;

        // Anything but "webgl" means Canvas, as before :
        if (requestedMode === 'webgl') {
            const webgl = RendererHelper._loadWebgl(terminal, options);

            if (webgl.addon) {
                return { type: 'webgl', addon: webgl.addon, fallbackReason: null };
            }

            fallbackReason = webgl.reason;
            log('WebGL renderer unavailable (' + webgl.reason + ', Lockdown Mode ?) : using the Canvas renderer', webgl.error);
        }

        try {
            const canvasAddon = options.createCanvas();
            canvasAddon._addonType = 'CanvasAddon';
            terminal.loadAddon(canvasAddon);

            return { type: 'canvas', addon: canvasAddon, fallbackReason: fallbackReason };
        } catch (e) {
            fallbackReason = 'Canvas renderer failed to start';
            log('Canvas renderer unavailable : using the DOM renderer', e);

            return { type: 'dom', addon: null, fallbackReason: fallbackReason };
        }
    },

    // Returns { addon } when the WebGL addon is loaded, { addon: null, reason,
    // error } otherwise.
    _loadWebgl: function (terminal, options) {
        let hasWebGL2 = false;
        try {
            hasWebGL2 = options.hasWebGL2() === true;
        } catch (e) {
            hasWebGL2 = false;
        }

        if (!hasWebGL2) {
            return { addon: null, reason: 'WebGL2 is not available', error: null };
        }

        let webglAddon = null;

        try {
            webglAddon = options.createWebgl();
            webglAddon._addonType = 'WebglAddon';

            // Context lost (memory pressure, GPU reset) : the addon is loaded
            // again a moment later.
            webglAddon.onContextLoss(function () {
                webglAddon.dispose();

                const timer = options.setTimeout || setTimeout;
                timer(function () {
                    terminal.loadAddon(webglAddon);
                }, 500);
            });

            terminal.loadAddon(webglAddon);
        } catch (e) {
            // A half loaded addon must not stay registered : the page reads
            // the list of addons to know which renderer draws the terminal.
            if (webglAddon) {
                try {
                    webglAddon.dispose();
                } catch (disposeError) {
                    // Nothing more to do : Canvas takes over.
                }
            }

            return { addon: null, reason: 'WebGL renderer failed to start', error: e };
        }

        return { addon: webglAddon, reason: null, error: null };
    },
};
