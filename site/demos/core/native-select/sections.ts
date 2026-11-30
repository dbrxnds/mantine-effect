import type { Html } from "@effect/ui/html"
import { NativeSelect } from "mantine-effect"
import { CaretDownIcon, HashIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    NativeSelect(h, {
      leftSection: HashIcon(h, { size: 16 }),
      leftSectionPointerEvents: "none",
      label: "Left section",
      data: ["React", "Angular"]
    }),
    NativeSelect(h, {
      rightSection: CaretDownIcon(h, { size: 16 }),
      label: "Right section",
      data: ["React", "Angular"],
      mt: "md"
    })
  )

export const meta = { centered: true, maxWidth: 340 }
