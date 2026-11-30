import type { Html } from "@effect/ui/html"
import { Group, Switch, SwitchGroup } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  SwitchGroup(h, {
    disabled: true,
    label: "Select your favorite framework/library",
    description: "This is anonymous",
    children: (group) =>
      Group(h, { mt: "xs" }).children(
        Switch(h, { label: "React", ...group.item("react") }),
        Switch(h, { label: "Svelte", ...group.item("svelte") }),
        Switch(h, { label: "Angular", ...group.item("ng") }),
        Switch(h, { label: "Vue", ...group.item("vue") })
      )
  })

export const meta = { centered: true }
