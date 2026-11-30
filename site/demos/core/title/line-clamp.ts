import { Box, Title } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Box(h, { maw: 400 }).children(
      Title(h, { order: 2, ...props }).children(
        "Lorem ipsum dolor sit amet consectetur adipisicing elit. Iure doloremque quas dolorum. Quo amet earum alias consequuntur quam accusamus a quae beatae, odio, quod provident consectetur non repudiandae enim adipisci?"
      )
    ),
  code: `
import { Box, Title } from "mantine-effect"

const view = (h) =>
  Box(h, { maw: 400 }).children(
    Title(h, { order: 2{{, props}} }).children(
      "Lorem ipsum dolor sit amet consectetur adipisicing elit. Iure doloremque quas dolorum. Quo amet earum alias consequuntur quam accusamus a quae beatae, odio, quod provident consectetur non repudiandae enim adipisci?"
    )
  )
`,
  controls: [{ type: "number", prop: "lineClamp", initialValue: 2, libraryValue: null, min: 1, max: 8 }]
}

export const meta = { centered: true }
