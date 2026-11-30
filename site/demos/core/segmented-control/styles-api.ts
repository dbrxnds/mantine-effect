import { SegmentedControl } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "SegmentedControl",
  render: (h, props) => SegmentedControl(h, { data: ["React", "Angular", "Vue"], ...props }),
  code: `
import { SegmentedControl } from "mantine-effect"

const view = (h) => SegmentedControl(h, { data: ["React", "Angular", "Vue"]{{, props}} })
`
}

export const meta = { centered: true }
