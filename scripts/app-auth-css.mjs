// Regenerates src/login/gardsign/app-auth.css from app.gardsign.com, so the gardsign theme wears the
// editor's own sign-in CSS byte for byte instead of a copy made by eye.
//
//   node scripts/app-auth-css.mjs [https://app.gardsign.com]
//
// Needs Playwright (a global `npm i -g playwright` is enough) and Google Chrome. Takes, from the app's compiled frontend.css:
//  1. every rule Chrome reports as matching an element of the sign-in and forgot-password screens
//     (also hovered, focused and pressed, at 1440, 1000 and 390 px wide): the Tailwind/Bootstrap base
//     those screens stand on;
//  2. every rule of the auth screens themselves (selectors in .au-*, .aunav*, .auf*) and of the
//     message banner above their card (.fl*), so states that are not on screen while the rules are
//     collected (a wrong password, a ticked box, a "check your e-mail") come too.
// Dark mode (html.gs-dark) stays out: the theme has no dark mode toggle.
import fs from "node:fs";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";
import postcss from "postcss";

const require = createRequire(import.meta.url);
const { chromium } = require(require.resolve("playwright", { paths: [process.cwd(), execSync("npm root -g").toString().trim()] }));

const origin = process.argv[2] ?? "https://app.gardsign.com";
const paths = ["/nl/inloggen?sso=0", "/nl/reset/request"];
const out = new URL("../src/login/gardsign/app-auth.css", import.meta.url);

const browser = await chromium.launch({ channel: "chrome" });
const matched = new Set(); // "line:col" of each matched rule's selector
let css = null;
for (const viewport of [{ width: 1440, height: 900 }, { width: 1000, height: 900 }, { width: 390, height: 844 }]) {
    for (const path of paths) {
        const page = await browser.newPage({ viewport });
        const cdp = await page.context().newCDPSession(page);
        const sheets = {};
        cdp.on("CSS.styleSheetAdded", e => (sheets[e.header.styleSheetId] = e.header.sourceURL));
        await cdp.send("DOM.enable");
        await cdp.send("CSS.enable");
        await page.goto(origin + path, { waitUntil: "networkidle" });
        await page.evaluate(() => {
            const pop = document.getElementById("aunav-pop");
            if (pop) pop.hidden = false;
            document.querySelectorAll("[data-gs-consent-banner], .cc-window").forEach(e => e.remove());
        });
        const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
        const nodes = [];
        (function walk(n) {
            if (n.nodeType === 1 && !["SCRIPT", "STYLE", "LINK", "META", "HEAD", "TITLE", "NOSCRIPT"].includes(n.nodeName)) nodes.push(n);
            (n.children ?? []).forEach(walk);
        })(root);
        for (const n of nodes) {
            const states = [[]];
            if (["A", "BUTTON", "INPUT", "LABEL"].includes(n.nodeName)) states.push(["hover"], ["focus"], ["focus", "focus-visible"], ["active"]);
            for (const forcedPseudoClasses of states) {
                await cdp.send("CSS.forcePseudoState", { nodeId: n.nodeId, forcedPseudoClasses });
                const r = await cdp.send("CSS.getMatchedStylesForNode", { nodeId: n.nodeId }).catch(() => null);
                if (!r) continue;
                const rules = [...(r.matchedCSSRules ?? []), ...(r.pseudoElements ?? []).flatMap(p => p.matches), ...(r.inherited ?? []).flatMap(i => i.matchedCSSRules ?? [])];
                for (const { rule } of rules) {
                    if (rule.origin !== "regular" || !sheets[rule.styleSheetId]?.includes("frontend.css")) continue;
                    css ??= (await cdp.send("CSS.getStyleSheetText", { styleSheetId: rule.styleSheetId })).text;
                    const s = rule.selectorList.selectors[0].range;
                    matched.add(`${s.startLine}:${s.startColumn}`);
                }
            }
        }
        await page.close();
    }
}
await browser.close();

const own = sel => sel.split(",").every(s => /^\s*(body)?\.(au|aunav|auf|fl)([-_][\w-]*)?(?![\w-])/.test(s)) && !/gs-dark|pw-|of-|oo-/.test(sel);
const root = postcss.parse(css);
root.walkRules(rule => {
    const at = `${rule.source.start.line - 1}:${rule.source.start.column - 1}`;
    if (!matched.has(at) && !own(rule.selector)) rule.remove();
});
// Drop what is left empty, and the @font-face/@keyframes/@property nobody uses.
let changed = true;
while (changed) {
    changed = false;
    root.walkAtRules(a => {
        if (["media", "supports", "layer", "container"].includes(a.name) && a.nodes && a.nodes.length === 0) (a.remove(), (changed = true));
    });
}
const kept = root.toString();
root.walkAtRules(a => {
    if (a.name === "font-face") a.remove();
    if (a.name === "keyframes" && !kept.includes(a.params + ";") && !new RegExp(`animation(-name)?:[^;}]*\\b${a.params}\\b`).test(kept)) a.remove();
    if (a.name === "property" && !kept.includes(`var(${a.params}`)) a.remove();
});
// The app's own files: the wordmark is in this repo already (src/login/assets/img/gs-logo.png, the same bytes).
let result = root.toString().replace(/url\(\/static\/gardsign-logo-new\.[\w-]+\.png\)/g, "url(../assets/img/gs-logo.png)");
// Tailwind 3 (this repo's PostCSS, for the yourgrow theme) rejects "@layer base" without its own
// "@tailwind base". Renaming the cascade layers keeps their order and their meaning, here where they are
// the only ones on the page.
result = result.replace(/@layer (properties|theme|base|components|utilities)\b/g, "@layer app-$1");
const stray = result.match(/url\(\/static\/[^)]*\)/g);
if (stray) throw new Error(`app files this theme does not carry yet: ${stray.join(", ")}`);
const header = `/* Generated by scripts/app-auth-css.mjs from ${origin}/static/frontend.css on ${new Date().toISOString().slice(0, 10)}. Do not edit: regenerate. */\n`;
fs.writeFileSync(out, header + result.replace(/\n{2,}/g, "\n"));
console.log(`${matched.size} matched rules, ${fs.statSync(out).size} bytes -> ${out.pathname}`);
