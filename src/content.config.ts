import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { docsLoader, i18nLoader } from "@astrojs/starlight/loaders";
import { docsSchema, i18nSchema } from "@astrojs/starlight/schema";

const extend = z.object({
    "tt.version":   z.string(),
    "tt.donations": z.string()
}).partial();

const generateId = ({ entry }) => entry.replace(/\.md$/, "").replace(/\/index$/, "");

export const collections = {
    docs: defineCollection({ loader: docsLoader({ generateId }), schema: docsSchema() }),
    i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema({ extend }) })
};
