import { ThemeIcon } from "mantine-effect"
import { HeartIcon } from "#icons"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    ThemeIcon(h, {
      variant: "gradient",
      size: "xl",
      gradient: { from: props.gradientFrom, to: props.gradientTo, deg: props.gradientDegree }
    })
      .attr("aria-label", "Gradient action icon")
      .children(HeartIcon(h)),
  code: (props) => `
import { ThemeIcon } from "mantine-effect"
import { HeartIcon } from "#icons"

const view = (h) =>
  ThemeIcon(h, {
    variant: "gradient",
    size: "xl",
    gradient: { from: "${props.gradientFrom}", to: "${props.gradientTo}", deg: ${props.gradientDegree} }
  })
    .attr("aria-label", "Gradient action icon")
    .children(HeartIcon(h))
`,
  controls: [
    { prop: "gradientFrom", type: "color", initialValue: "blue", libraryValue: null },
    { prop: "gradientTo", type: "color", initialValue: "cyan", libraryValue: null },
    { prop: "gradientDegree", type: "number", initialValue: 90, libraryValue: null, min: 0, max: 360, step: 15 }
  ]
}

export const meta = { centered: true }
