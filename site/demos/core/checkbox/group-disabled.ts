import type { Html } from "@effect/ui/html"
import { Checkbox, CheckboxGroup, Stack } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  CheckboxGroup(h, {
    disabled: true,
    label: "Select your favorite frameworks/libraries",
    description: "This is anonymous",
    children: (group) =>
      Stack(h, { mt: "xs" }).children(
        Checkbox(h, { label: "React", ...group.item("react") }),
        Checkbox(h, { label: "Svelte", ...group.item("svelte") }),
        Checkbox(h, { label: "Angular", ...group.item("angular") }),
        Checkbox(h, { label: "Vue", ...group.item("vue") })
      )
  })

export const meta = { centered: true }
