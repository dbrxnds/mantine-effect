import type { Html } from "@effect/ui/html"
import { createMantine, defaultLoaders, type MantineLoader } from "mantine-effect"

// Effect UI's SVG vocabulary has no `<animate>`, so the rings are animated
// with CSS keyframes on `r`, `stroke-opacity` and `stroke-width`.
const css = `
@keyframes ring-loader-wave {
  0% { r: 6px; stroke-opacity: 1; stroke-width: 2px; }
  100% { r: 22px; stroke-opacity: 0; stroke-width: 0; }
}

@keyframes ring-loader-pulse {
  0%, 100% { r: 6px; }
  16.7% { r: 1px; }
  33.3% { r: 2px; }
  50% { r: 3px; }
  66.7% { r: 4px; }
  83.3% { r: 5px; }
}

.ring-loader-wave {
  r: 6px;
  stroke-opacity: 0;
  animation: ring-loader-wave 3s linear infinite;
}

.ring-loader-pulse {
  animation: ring-loader-pulse 1.5s linear infinite;
}
`

// A loader returns an HTML element builder, so the svg is drawn in a span,
// which takes the root's classes and the `--loader-*` variables.
const RingLoader: MantineLoader = (h) =>
  h.span.children(
    h.svg
      .attrs({ viewBox: "0 0 45 45", xmlns: "http://www.w3.org/2000/svg", stroke: "#fff" })
      .style({ width: "var(--loader-size)", height: "var(--loader-size)", stroke: "var(--loader-color)" })
      .children(
        h.g.attrs({ fill: "none", "fill-rule": "evenodd", transform: "translate(1 1)", "stroke-width": "2" }).children(
          h.circle.class("ring-loader-wave").attrs({ cx: "22", cy: "22", r: "6" }).style({ animationDelay: "1.5s" }),
          h.circle.class("ring-loader-wave").attrs({ cx: "22", cy: "22", r: "6" }).style({ animationDelay: "3s" }),
          h.circle.class("ring-loader-pulse").attrs({ cx: "22", cy: "22", r: "8" })
        )
      )
  )

const { Loader } = createMantine({
  components: {
    Loader: { defaultProps: { loaders: { ...defaultLoaders, ring: RingLoader }, type: "ring" } }
  }
})

export const view = <Msg>(h: Html.H<Msg>) => h.div.children(h.el("style").children(css), Loader(h))

export const meta = { centered: true }
