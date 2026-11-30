import "mantine-effect/styles.css"
import "./site.css"
import { Router } from "@effect/ui"
import { BrowserHost, BrowserRouter } from "@effect/ui/html"
import { Effect, Layer } from "effect"
import { App } from "./App.ts"
import { DocsRoute } from "./routes.ts"

// A stale chunk after a deploy: reload to get the new one.
window.addEventListener("vite:preloadError", () => window.location.reload())

const Main = BrowserHost.mount(App, Router.props(DocsRoute), document.getElementById("app")!).pipe(
  Layer.provide(BrowserRouter.layer({ routes: DocsRoute, base: import.meta.env.BASE_URL }))
)

Layer.launch(Main).pipe(Effect.runFork)
