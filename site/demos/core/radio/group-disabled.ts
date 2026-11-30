import type { Html } from "@effect/ui/html"
import { Group, Radio, RadioGroup } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  RadioGroup(h, {
    disabled: true,
    name: "favoriteFramework",
    label: "Select your favorite framework/library",
    description: "This is anonymous",
    children: (group) =>
      Group(h, { mt: "xs" }).children(
        Radio(h, { label: "React", ...group.item("react") }),
        Radio(h, { label: "Angular", ...group.item("nu") }),
        Radio(h, { label: "Svelte", ...group.item("sv") })
      )
  })

export const meta = { centered: true }
