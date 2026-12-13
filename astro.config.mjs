import fs from "node:fs";
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import { ExpressiveCodeTheme } from "@astrojs/starlight/expressive-code";
import { satteri } from "@astrojs/markdown-satteri";
import { mdastLinks, hastVideo } from "./src/plugins/links.mjs";

const site   = "https://wiki.tachytome.nnstdios.com";
const conf   = { ...JSON.parse(fs.readFileSync(new URL("./.work/build.json", import.meta.url), "utf8")), site };
const kosm   = new URL("./src/styles/kosm/", import.meta.url);
const styles = ["kosm.css", "dark.css", "light.css"].filter(name => fs.existsSync(new URL(name, kosm)));
const code   = mode => fs.existsSync(new URL(`${mode}.json`, kosm))
    ? ExpressiveCodeTheme.fromJSONString(fs.readFileSync(new URL(`${mode}.json`, kosm), "utf8"))
    : `starlight-${mode}`;
const face = (file, style) => `@font-face { font-family: "Maple Mono"; src: url("${conf.font}/${file}") format("woff2"); font-weight: 100 800; font-style: ${style}; font-display: swap; unicode-range: ${conf.range}; }`;

export default defineConfig({
    site,
    base:          conf.base,
    outDir:        conf.out,
    trailingSlash: "always",
    markdown:      {
        processor: satteri({ mdastPlugins: [mdastLinks(conf)], hastPlugins: [hastVideo()] })
    },
    integrations: [
        starlight({
            title:         "Tachytome",
            favicon:       "/favicon.png",
            defaultLocale: "en",
            locales:       conf.names,
            sidebar:       conf.sidebar,
            customCss:     [...styles.map(name => `./src/styles/kosm/${name}`), "./src/styles/custom.css"],
            credits:       false,
            social:        [
                { icon: "heart",   label: "Donate", href: "#donate" },
                { icon: "forgejo", label: "Source", href: conf.forge }
            ],
            expressiveCode: { themes: [code("dark"), code("light")], useStarlightUiThemeColors: true, useDarkModeMediaQuery: true },
            head:          [
                { tag: "link", attrs: { rel: "preload", href: `${conf.font}/MapleMono.woff2`, as: "font", type: "font/woff2", crossorigin: "" } },
                { tag: "style", content: face("MapleMono.woff2", "normal") + face("MapleMono-Italic.woff2", "italic") },
                { tag: "noscript", content: "<style>site-search, starlight-theme-select { display: none !important; }</style>" }
            ],
            components:    {
                LanguageSelect: "./src/components/LanguageSelect.astro",
                Footer:         "./src/components/Footer.astro"
            }
        })
    ]
});
