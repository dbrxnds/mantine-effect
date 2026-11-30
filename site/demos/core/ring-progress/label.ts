import type { Html } from "@effect/ui/html"
import { ActionIcon, Center, Group, RingProgress, Text } from "mantine-effect"
import { CheckIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    RingProgress(h, {
      sections: [{ value: 40, color: "blue" }],
      label: Text(h, { c: "blue", fw: 700, ta: "center", size: "xl" }).children("40%")
    }),
    RingProgress(h, {
      sections: [{ value: 100, color: "teal" }],
      label: Center(h).children(
        ActionIcon(h, { color: "teal", variant: "light", radius: "xl", size: "xl" }).children(CheckIcon(h, { size: 22 }))
      )
    })
  )
