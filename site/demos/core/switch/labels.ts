import type { Html } from "@effect/ui/html"
import { Group, Switch } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h, { justify: "center" }).children(
    Switch(h, { size: "xs", onLabel: "ON", offLabel: "OFF" }),
    Switch(h, { size: "sm", onLabel: "ON", offLabel: "OFF" }),
    Switch(h, { size: "md", onLabel: "ON", offLabel: "OFF" }),
    Switch(h, { size: "lg", onLabel: "ON", offLabel: "OFF" }),
    Switch(h, { size: "xl", onLabel: "ON", offLabel: "OFF" })
  )
