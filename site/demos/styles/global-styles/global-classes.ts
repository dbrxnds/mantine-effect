import type { Html } from "@effect/ui/html"
import { Group } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    h.button.attr("type", "button").class("mantine-focus-auto").children("Focus auto"),
    h.button.attr("type", "button").class("mantine-focus-always").children("Focus always"),
    h.button.attr("type", "button").class("mantine-focus-never").children("Focus never"),
    h.button.attr("type", "button").class("mantine-active").children("Active")
  )
