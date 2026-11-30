import { ProgressLabel, ProgressRoot, ProgressSection } from "mantine-effect"
import type { StylesApiDemo } from "../../../src/doc/Demo.ts"

export const stylesApi: StylesApiDemo = {
  component: "Progress",
  render: (h, props) => {
    // The parts take the root's Styles API options as `root`, as Mantine's read them from context.
    const root = props
    return ProgressRoot(h, { size: "xl", ...root }).children(
      ProgressSection(h, { root, value: 35 }).children(ProgressLabel(h, { root }).children("Documents"))
    )
  },
  code: `
import { ProgressLabel, ProgressRoot, ProgressSection } from "mantine-effect"

const view = (h) =>
  ProgressRoot(h, { size: "xl"{{, props}} }).children(
    ProgressSection(h, { value: 35 }).children(ProgressLabel(h).children("Documents"))
  )
`
}

export const meta = { centered: true, maxWidth: 400 }
