import { Text } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

const text =
  "Paras is an orange, insectoid Pokémon that resembles the nymph stage of a cicada. Its ovoid body is segmented, and it has three pairs of legs. The foremost pair of legs is the largest and has sharp claws at the tips. There are five specks on its forehead and three teeth on either side of its mouth. It has circular eyes with large pseudopupils."

export const configurator: ConfiguratorDemo = {
  render: (h, props) => Text(h, { fz: props.fontSize, lh: props.lineHeight }).children(text),
  code: (props) => `
import { Text } from "mantine-effect"

const view = (h) =>
  Text(h, { fz: "${props.fontSize}", lh: "${props.lineHeight}" }).children(
    "Paras is an orange, insectoid Pokémon that resembles the nymph stage of a cicada. Its ovoid body is segmented, and it has three pairs of legs. The foremost pair of legs is the largest and has sharp claws at the tips. There are five specks on its forehead and three teeth on either side of its mouth. It has circular eyes with large pseudopupils."
  )
`,
  controls: [
    { type: "size", prop: "fontSize", initialValue: "md", libraryValue: null },
    { type: "size", prop: "lineHeight", initialValue: "md", libraryValue: null }
  ]
}
