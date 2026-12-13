import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { guides } from "./src/guides.ts";

function page(html: string, path: string) {
  const guide = guides.find((g) => path === "/" + g.slug + "/");
  const links = guides
    .map((g) => `<a href="/${g.slug}/">${g.title}</a>`)
    .join("");
  const content = guide
    ? `<article><h2>Как оценить производство ${guide.topic}</h2><p>${guide.example}</p><p>${guide.check}</p></article>`
    : "";
  if (guide)
    html = html
      .replace(/<title>.*?<\/title>/, `<title>${guide.title} — Логист</title>`)
      .replace(
        /name="description"\s+content="[^"]*"/,
        `name="description" content="${guide.description}"`,
      );
  return html.replace(
    "</body>",
    `<section class="guides wrap">${content}<div>${links}</div></section></body>`,
  );
}
export default defineConfig({
  plugins: [
    react(),
    {
      name: "calculator-pages",
      transformIndexHtml(html, ctx) {
        return page(html, ctx.originalUrl ?? ctx.path);
      },
      enforce: "post",
      async writeBundle(options) {
        const { readFile, writeFile, mkdir } = await import("node:fs/promises");
        const dir = options.dir ?? "dist";
        const html = (await readFile(dir + "/index.html", "utf8")).replace(
          /<section class="guides wrap">.*?<\/section>/s,
          "",
        );
        for (const g of guides) {
          await mkdir(dir + "/" + g.slug, { recursive: true });
          await writeFile(
            dir + "/" + g.slug + "/index.html",
            page(html, "/" + g.slug + "/"),
          );
        }
      },
    },
  ],
});
