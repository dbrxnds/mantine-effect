import type { Html } from "@effect/ui/html"
import { createMantine, defaultLoaders, type MantineLoader } from "mantine-effect"

// The loader's stylesheet, which would usually live in a .css file of the app.
// `size` and `color` work through `--loader-size` and `--loader-color`.
const css = `
@keyframes loader-animation {
  0% {
    transform: rotateY(0deg);
    animation-timing-function: cubic-bezier(0.5, 0, 1, 0.5);
  }

  50% {
    transform: rotateY(1800deg);
    animation-timing-function: cubic-bezier(0, 0.5, 0.5, 1);
  }

  100% {
    transform: rotateY(3600deg);
    animation-timing-function: cubic-bezier(0.5, 0, 1, 0.5);
  }
}

.css-loader {
  display: inline-block;
  width: var(--loader-size);
  height: var(--loader-size);
  border-radius: var(--loader-size);
  background: var(--loader-color);
  animation: loader-animation 2.4s cubic-bezier(0, 0.2, 0.8, 1) infinite;
}
`

// A loader is the element it draws: Loader adds the root's classes, style and data attributes to it.
const CssLoader: MantineLoader = (h) => h.span.class("css-loader")

const { Loader } = createMantine({
  components: {
    Loader: { defaultProps: { loaders: { ...defaultLoaders, custom: CssLoader }, type: "custom" } }
  }
})

export const view = <Msg>(h: Html.H<Msg>) => h.div.children(h.el("style").children(css), Loader(h))

export const meta = { centered: true }
