import { Box, Text } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    Box(h, { w: 300 }).children(
      Text(h, props).children(
        "Lorem ipsum dolor sit amet consectetur adipisicing elit. Unde provident eos fugiat id necessitatibus magni ducimus molestias. Placeat, consequatur. Quisquam, quae magnam perspiciatis excepturi iste sint itaque sunt laborum. Nihil?"
      )
    ),
  code: `
import { Box, Text } from "mantine-effect"

const view = (h) =>
  Box(h, { w: 300 }).children(
    Text(h, {{props}}).children(
      "Lorem ipsum dolor sit amet consectetur adipisicing elit. Unde provident eos fugiat id necessitatibus magni ducimus molestias. Placeat, consequatur. Quisquam, quae magnam perspiciatis excepturi iste sint itaque sunt laborum. Nihil?"
    )
  )
`,
  controls: [{ type: "segmented", prop: "truncate", data: ["start", "end"], initialValue: "end", libraryValue: null }]
}

export const meta = { centered: true }
