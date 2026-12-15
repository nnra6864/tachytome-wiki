import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const docs  = path.resolve(import.meta.dirname, "../content/docs");
const video = /\.webm(\?.*)?$/i;
const anchor = /^<a id="([^"]+)">(<\/a>)?$/;
const langs = new Set(["sh", "bash", "fish", "powershell", "lua", "ini", "json", "yaml", "diff", "txt"]);

function source(conf, url) {
    if (conf.mode === "readme" || !url) return "";
    const code = path.relative(docs, fileURLToPath(url)).split(path.sep)[0];
    return `wiki/${code}/`;
}

export function fix(conf, from, url) {
    if (url.startsWith(conf.site + "/")) return url.slice(conf.site.length);
    if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(url)) return url;
    const at     = url.indexOf("#");
    const hash   = at < 0 ? "" : url.slice(at);
    const target = path.posix.normalize(path.posix.join(from, at < 0 ? url : url.slice(0, at)));
    const page   = target.match(/^wiki\/([\w-]+)\/([\w-]+)\.md$/);
    if (page) {
        const code = conf.locales.includes(page[1]) ? page[1] : "en";
        const slug = page[2] === "index" ? "" : `${page[2]}/`;
        return `${conf.base}/${code}/${slug}${hash}`;
    }
    if (target.startsWith("assets/")) return `${conf.base}/${target}`;
    const dir = target.endsWith("/") || (conf.dir && fs.existsSync(path.join(conf.dir, target)) && fs.statSync(path.join(conf.dir, target)).isDirectory());
    return `${conf.forge}/${dir ? "tree" : "blob"}/${conf.ref}/${target}${hash}`;
}

export function mdastLinks(conf) {
    return ({ fileURL }) => {
        const from = source(conf, fileURL);
        const set  = (node, ctx) => ctx.setProperty(node, "url", fix(conf, from, node.url));
        return {
            name:       "tachytome-links",
            link:       set,
            image:      set,
            definition: set,
            heading(node, ctx) {
                const at = node.children.findIndex(c => c.type === "html" && anchor.test(c.value.trim()));
                if (at < 0) return;
                const child    = node.children[at];
                const close    = node.children[at + 1]?.type === "html" && node.children[at + 1].value.trim() === "</a>";
                const children = node.children.filter((_, i) => i !== at && !(close && i === at + 1));
                const last     = children.at(-1);
                if (last?.type === "text") children[children.length - 1] = { type: "text", value: last.value.trimEnd() };
                const id = child.value.trim().match(anchor)[1];
                return { ...node, children, data: { ...node.data, hProperties: { ...node.data?.hProperties, id } } };
            },
            code(node, ctx) {
                if (node.lang && !langs.has(node.lang)) ctx.setProperty(node, "lang", "txt");
            },
            html(node, ctx) {
                const value = node.value.replace(/\b(href|src)="([^"]*)"/g, (_, attr, url) => `${attr}="${fix(conf, from, url)}"`);
                if (value !== node.value) ctx.setProperty(node, "value", value);
            }
        };
    };
}

export function hastVideo() {
    return {
        name:    "tachytome-media",
        element: {
            filter: ["img"],
            visit(node, ctx) {
                const { src, alt, title } = node.properties;
                if (typeof src !== "string" || !video.test(src)) return;
                const properties = { src, controls: true, preload: "metadata", playsInline: true };
                if (alt) properties.ariaLabel = alt;
                if (title) properties.title = title;
                ctx.replaceNode(node, { type: "element", tagName: "video", properties, children: [] });
            }
        }
    };
}
