import { AspectRatio, Overlay } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    AspectRatio(h, { ratio: 16 / 9, maw: 400, mx: "auto", pos: "relative" }).children(
      h.img
        .attr("src", "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-3.png")
        .attr("alt", "Demo"),
      Overlay(h, { color: "#000", backgroundOpacity: 0.35, ...props })
    ),
  code: `
import { AspectRatio, Overlay } from "mantine-effect"

const view = (h) =>
  AspectRatio(h, { ratio: 16 / 9, maw: 400, mx: "auto", pos: "relative" }).children(
    h.img
      .attr("src", "https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-3.png")
      .attr("alt", "Demo"),
    Overlay(h, { color: "#000", backgroundOpacity: 0.35{{, props}} })
  )
`,
  controls: [{ type: "number", prop: "blur", initialValue: 15, libraryValue: null, min: 0, max: 30 }]
}
