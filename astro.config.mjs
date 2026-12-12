import { defineConfig } from "astro/config";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { unified } from "@astrojs/markdown-remark";

const noteImageDimensions = {
  "/assets/notes/fastframes/fig2.png": [868, 648],
  "/assets/notes/fastframes/fig3.png": [984, 432],
  "/assets/notes/sdvg/fig2.png": [1412, 761],
  "/assets/notes/speculative-forcing/fig2.png": [2312, 709],
  "/assets/notes/speculative-forcing/fig3.png": [2139, 1043],
  "/assets/notes/speculative-sampling-interactive-video/fig1.png": [912, 427],
  "/assets/notes/speculative-sampling-interactive-video/fig3.png": [849, 585],
};

function rehypeNoteSemantics() {
  return (tree) => {
    const visit = (node) => {
      if (node.type === "element" && node.tagName === "h1") {
        node.tagName = "h2";
      }

      if (node.type === "element" && node.tagName === "img") {
        const dimensions = noteImageDimensions[node.properties.src];
        if (dimensions) {
          [node.properties.width, node.properties.height] = dimensions;
          node.properties.loading = "lazy";
          node.properties.decoding = "async";
        }
      }

      for (const child of node.children ?? []) {
        visit(child);
      }
    };

    visit(tree);
  };
}

export default defineConfig({
  site: "https://mrcstang.github.io",
  base: "/",
  trailingSlash: "always",
  output: "static",
  devToolbar: { enabled: false },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkGfm, remarkMath],
      rehypePlugins: [
        [rehypeKatex, { strict: (code) => (code === "unicodeTextInMathMode" ? "ignore" : "warn") }],
        rehypeNoteSemantics,
      ],
    }),
  },
});
