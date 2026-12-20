import { defineConfig } from "astro/config";
import tailwind from "@astrojs/tailwind";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import icon from "astro-icon";

// https://astro.build/config
export default defineConfig({
  site: "https://astroship.web3templates.com",
  vite: { server: { proxy: { "/api": "http://127.0.0.1:8083" } } },
  integrations: [tailwind(), mdx(), sitemap(), icon()],
});
