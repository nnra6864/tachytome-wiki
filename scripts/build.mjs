import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root  = path.resolve(import.meta.dirname, "..");
const work  = path.join(root, ".work");
const dist  = path.join(root, "dist");
const docs  = path.join(root, "src/content/docs");
const repo  = path.resolve(process.argv[2] ?? process.env.TT_REPO ?? "../tachytome");
const only  = process.argv[3];
const forge = process.env.TT_FORGE ?? "https://github.com/nnra6864/tachytome";
const font  = process.env.TT_FONT ?? "https://github.com/nnra6864/maple-font";
const range = "U+0000-017F,U+0300-03FF,U+0400-045F,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2500-257F,U+2626";
const names = { en: "English", sr: "Srpski", ru: "Русский" };
const langs = { en: "en", sr: "sr-Latn", ru: "ru" };

function git(...args) {
    return execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).trim();
}

function refs() {
    const tags = git("tag", "--sort=-v:refname").split("\n").filter(t => /^\d+\.\d+\.\d+$/.test(t));
    return ["master", ...tags];
}

function resolve(ref) {
    for (const name of [ref, `origin/${ref}`]) {
        try {
            git("rev-parse", "--verify", "--quiet", name);
            return name;
        } catch {}
    }
    throw new Error(`no ref ${ref}`);
}

function extract(ref) {
    const dir = path.join(work, "src", ref);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const tar = execFileSync("git", ["-C", repo, "archive", resolve(ref)], { maxBuffer: 1 << 30 });
    execFileSync("tar", ["-x", "-C", dir], { input: tar });
    return dir;
}

function maple() {
    const fonts = path.join(work, "fonts");
    const head  = execFileSync("git", ["ls-remote", font, "HEAD"], { encoding: "utf8" }).split("\t")[0].slice(0, 12);
    if (fs.existsSync(path.join(fonts, head))) return head;
    const src = path.join(work, "maple");
    fs.rmSync(src, { recursive: true, force: true });
    execFileSync("git", ["clone", "-q", "--depth", "1", font, src], { stdio: "inherit" });
    const hash = execFileSync("git", ["-C", src, "rev-parse", "--short=12", "HEAD"], { encoding: "utf8" }).trim();
    const venv = path.join(src, ".venv");
    const py   = path.join(venv, "bin", "python");
    const run  = (cmd, ...args) => execFileSync(cmd, args, { cwd: src, stdio: "inherit" });
    run("python3", "-m", "venv", venv);
    run(py, "-m", "pip", "install", "-q", "--disable-pip-version-check", "-r", "requirements.txt");
    run(py, "build.py", "--no-nf", "--no-cn", "--least-styles", "--format", "ttf");
    const tmp = path.join(fonts, `${hash}.tmp`);
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    for (const [from, to] of [["MapleMono[wght].ttf", "MapleMono.woff2"], ["MapleMono-Italic[wght].ttf", "MapleMono-Italic.woff2"]]) {
        run(py, "-m", "fontTools.subset", path.join(src, "fonts", "Variable", from), `--unicodes=${range}`, "--flavor=woff2", `--output-file=${path.join(tmp, to)}`);
    }
    fs.rmSync(path.join(fonts, hash), { recursive: true, force: true });
    fs.renameSync(tmp, path.join(fonts, hash));
    fs.rmSync(src, { recursive: true, force: true });
    return hash;
}

const asides = { NOTE: "note", TIP: "tip", IMPORTANT: "note", WARNING: "caution", CAUTION: "danger" };

function alerts(text) {
    return text.replace(/^> \[!(\w+)\]\n((?:>.*\n?)*)/gm, (all, kind, body) => {
        if (!asides[kind]) return all;
        const inner = body.replace(/^> ?/gm, "").trimEnd();
        return `:::${asides[kind]}\n${inner}\n:::\n`;
    });
}

function page(src, dest) {
    const text  = fs.readFileSync(src, "utf8");
    const match = text.match(/^# (.+)\n/);
    const title = match ? match[1].trim() : path.basename(src, ".md");
    const body  = match ? text.slice(match[0].length) : text;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, `---\ntitle: ${JSON.stringify(title)}\n---\n${alerts(body)}`);
}

function groups(index) {
    const out = [];
    for (const line of fs.readFileSync(index, "utf8").split("\n")) {
        const head = line.match(/^## (.+)$/);
        if (head) out.push({ label: head[1].replace(/<a id="[^"]*"><\/a>/, "").trim(), items: [] });
        const link = line.match(/^\|\s*\[[^\]]+\]\(([\w-]+)\.md\)/);
        if (link && out.length) out.at(-1).items.push(link[1]);
    }
    return out;
}

function sidebar(wiki, locales) {
    const base = groups(path.join(wiki, "en", "index.md"));
    return base.map((group, i) => {
        const translations = {};
        for (const code of locales) {
            const index = path.join(wiki, code, "index.md");
            const label = code !== "en" && fs.existsSync(index) && groups(index)[i]?.label;
            if (label) translations[langs[code]] = label;
        }
        return { label: group.label, translations, items: group.items.map(slug => ({ slug })) };
    });
}

function prepare(ref, dir) {
    fs.rmSync(docs, { recursive: true, force: true });
    const wiki = path.join(dir, "wiki");
    if (!fs.existsSync(wiki)) {
        page(path.join(dir, "README.md"), path.join(docs, "en", "index.md"));
        return { mode: "readme", locales: ["en"], sidebar: [] };
    }
    const locales = fs.readdirSync(wiki).filter(c => fs.existsSync(path.join(wiki, c, "index.md")));
    locales.sort((a, b) => (a === "en" ? -1 : b === "en" ? 1 : a.localeCompare(b)));
    for (const code of locales) {
        for (const file of fs.readdirSync(path.join(wiki, code)).filter(f => f.endsWith(".md"))) {
            page(path.join(wiki, code, file), path.join(docs, code, file));
        }
    }
    return { mode: "wiki", locales, sidebar: sidebar(wiki, locales) };
}

function redirect(file, to) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=${to}"><link rel="canonical" href="${to}"><a href="${to}">${to}</a>\n`);
}

function untheme(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true, recursive: true })) {
        if (!entry.isFile() || !entry.name.endsWith(".html")) continue;
        const file = path.join(entry.parentPath, entry.name);
        const html = fs.readFileSync(file, "utf8");
        const next = html.replace(/(<html[^>]*?) data-theme="dark"/, "$1");
        if (next !== html) fs.writeFileSync(file, next);
    }
}

function build(ref, dir, all, hash) {
    const info = prepare(ref, dir);
    const out  = path.join(dist, ref);
    const conf = {
        ...info,
        ref,
        dir,
        forge,
        base:     `/${ref}`,
        out,
        tag:      ref !== "master",
        font:     `/fonts/${hash}`,
        range,
        names:    Object.fromEntries(info.locales.map(c => [c, { label: names[c] ?? c, lang: langs[c] ?? c }])),
        versions: all
    };
    fs.writeFileSync(path.join(work, "build.json"), JSON.stringify(conf, null, 4));
    fs.rmSync(out, { recursive: true, force: true });
    for (const cache of [".astro", "node_modules/.astro"]) fs.rmSync(path.join(root, cache), { recursive: true, force: true });
    const astro = path.join(root, "node_modules/astro/bin/astro.mjs");
    const env   = { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" };
    const res   = spawnSync(process.execPath, [astro, "build"], { cwd: root, stdio: "inherit", env });
    if (res.status !== 0) throw new Error(`build of ${ref} failed`);
    untheme(out);
    const assets = path.join(dir, "assets");
    if (fs.existsSync(assets)) fs.cpSync(assets, path.join(out, "assets"), { recursive: true });
    redirect(path.join(out, "index.html"), `/${ref}/en/`);
    return info.locales;
}

function main() {
    fs.mkdirSync(work, { recursive: true });
    const list = refs();
    const done = [];
    for (const ref of list) {
        const dir     = extract(ref);
        const wiki    = path.join(dir, "wiki");
        const locales = fs.existsSync(wiki) ? fs.readdirSync(wiki).filter(c => fs.existsSync(path.join(wiki, c, "index.md"))) : ["en"];
        const pages   = Object.fromEntries(locales.map(c => [c, fs.existsSync(wiki) ? fs.readdirSync(path.join(wiki, c)).filter(f => f.endsWith(".md")).map(f => f.slice(0, -3)) : ["index"]]));
        done.push({ name: ref, dir, locales, pages });
    }
    const versions = done.map(({ name, locales, pages }) => ({ name, locales, pages }));
    const hash     = maple();
    for (const v of done) if (!only || v.name === only) build(v.name, v.dir, versions, hash);
    const newest = list.find(r => r !== "master") ?? "master";
    const latest = !only || fs.existsSync(path.join(dist, newest)) ? newest : only;
    fs.cpSync(path.join(root, "media"), path.join(dist, "media"), { recursive: true });
    fs.rmSync(path.join(dist, "fonts"), { recursive: true, force: true });
    fs.cpSync(path.join(work, "fonts", hash), path.join(dist, "fonts", hash), { recursive: true });
    fs.writeFileSync(path.join(dist, "versions.json"), JSON.stringify({ latest, versions }, null, 4));
    redirect(path.join(dist, "index.html"), `/latest/en/`);
    const link = path.join(dist, "latest");
    fs.rmSync(link, { force: true, recursive: true });
    fs.symlinkSync(latest, link);
}

main();
