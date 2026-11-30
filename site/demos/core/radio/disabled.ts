import type { Html } from "@effect/ui/html"
import { Group, Radio } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    Radio(h, { checked: true, disabled: true, label: "React", value: "react" }),
    Radio(h, { disabled: true, label: "Angular", value: "nu" }),
    Radio(h, { disabled: true, label: "Svelte", value: "sv" })
  )

export const meta = { centered: true }
