import type { Html } from "@effect/ui/html"
import { Box, Chip, ChipGroup, Group } from "mantine-effect"

const variants = [
  { variant: "outline", label: "Outline" },
  { variant: "light", label: "Light" },
  { variant: "filled", label: "Filled" }
]

export const view = <Msg>(h: Html.H<Msg>) =>
  Box(h).children(
    ...variants.map(({ variant, label }, index) =>
      ChipGroup(h, {
        multiple: true,
        value: ["checked", "checked-disabled"],
        children: (group) =>
          Group(h, { justify: "center", mt: index === 0 ? undefined : "md" }).children(
            Chip(h, { ...group.item("default"), variant }).children(`${label} default`),
            Chip(h, { ...group.item("checked"), variant }).children(`${label} checked`),
            Chip(h, { ...group.item("checked-disabled"), disabled: true, variant }).children(
              `${label} checked disabled`
            )
          )
      })
    )
  )
