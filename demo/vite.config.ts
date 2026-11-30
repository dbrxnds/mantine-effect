import { DevToolsVite } from "@effect/ui-devtools/node"
import { defineConfig } from "vite"

export default defineConfig({
  root: new URL(".", import.meta.url).pathname,
  server: { port: 5199 },
  // Effect UI DevTools: the inspector overlay (timeline, instance tree, Pick,
  // time travel), in-place hot reload, and the MCP server agents connect to
  // at http://127.0.0.1:4774/mcp. Dev server only.
  plugins: [DevToolsVite.plugin({ dispatch: true, overlay: { position: "BottomRight" } })]
})
