import { Badge } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Badge(h, {
      size: "xl",
      variant: "gradient",
      gradient: { from: props.gradientFrom, to: props.gradientTo, deg: props.gradientDegree }
    }).children("Gradient badge"),
  code: (props) => `
import { Badge } from "mantine-effect"

const view = (h) =>
  Badge(h, {
    size: "xl",
    variant: "gradient",
    gradient: { from: "${props.gradientFrom}", to: "${props.gradientTo}", deg: ${props.gradientDegree} }
  }).children("Gradient badge")
`,
  controls: [
    { prop: "gradientFrom", type: "color", initialValue: "blue", libraryValue: null },
    { prop: "gradientTo", type: "color", initialValue: "cyan", libraryValue: null },
    { prop: "gradientDegree", type: "number", initialValue: 90, libraryValue: null, min: 0, max: 360, step: 15 }
  ]
}

export const meta = { centered: true }
