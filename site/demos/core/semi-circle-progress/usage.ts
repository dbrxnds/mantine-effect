import { SemiCircleProgress } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) => SemiCircleProgress(h, { value: 40, ...props, label: "Label" }),
  code: `
import { SemiCircleProgress } from "mantine-effect"

const view = (h) => SemiCircleProgress(h, { label: "Label"{{, props}} })
`,
  controls: [
    {
      type: "segmented",
      prop: "fillDirection",
      initialValue: "left-to-right",
      data: [
        { label: "Right to left", value: "right-to-left" },
        { label: "Left to right", value: "left-to-right" }
      ],
      libraryValue: null
    },
    {
      type: "segmented",
      prop: "orientation",
      initialValue: "up",
      data: [
        { label: "Up", value: "up" },
        { label: "Down", value: "down" }
      ],
      libraryValue: null
    },
    { type: "color", prop: "filledSegmentColor", initialValue: "blue", libraryValue: null },
    { type: "number", prop: "size", min: 120, max: 450, initialValue: 200, libraryValue: null },
    { type: "number", prop: "thickness", min: 1, max: 20, initialValue: 12, libraryValue: null },
    { type: "number", prop: "value", min: 0, max: 100, initialValue: 40, libraryValue: null }
  ]
}

export const meta = { centered: true }
