import { ActionIcon, ActionIconGroup } from "mantine-effect"
import { GearSixIcon, HeartIcon, ImageIcon } from "#icons"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    ActionIconGroup(h, props).children(
      ActionIcon(h, { variant: "default", size: "lg", "aria-label": "Gallery" }).children(ImageIcon(h, { size: 20 })),
      ActionIcon(h, { variant: "default", size: "lg", "aria-label": "Settings" }).children(GearSixIcon(h, { size: 20 })),
      ActionIcon(h, { variant: "default", size: "lg", "aria-label": "Likes" }).children(HeartIcon(h, { size: 20 }))
    ),
  code: `
import { ActionIcon, ActionIconGroup } from "mantine-effect"
import { GearSixIcon, HeartIcon, ImageIcon } from "#icons"

const view = (h) =>
  ActionIconGroup(h, {{props}}).children(
    ActionIcon(h, { variant: "default", size: "lg", "aria-label": "Gallery" }).children(ImageIcon(h, { size: 20 })),
    ActionIcon(h, { variant: "default", size: "lg", "aria-label": "Settings" }).children(GearSixIcon(h, { size: 20 })),
    ActionIcon(h, { variant: "default", size: "lg", "aria-label": "Likes" }).children(HeartIcon(h, { size: 20 }))
  )
`,
  controls: [
    {
      type: "segmented",
      prop: "orientation",
      data: ["horizontal", "vertical"],
      initialValue: "horizontal",
      libraryValue: "horizontal"
    }
  ]
}

export const meta = { centered: true }
