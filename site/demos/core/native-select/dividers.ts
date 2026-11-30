import type { Html } from "@effect/ui/html"
import { NativeSelect } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  NativeSelect(h, {
    label: "With dividers",
    children: [
      h.option.children("Select library"),
      h.hr,
      h.optgroup.attr("label", "Frontend libraries").children(
        h.option.attr("value", "react").children("React"),
        h.option.attr("value", "angular").children("Angular"),
        h.option.attr("value", "vue").children("Vue")
      ),
      h.hr,
      h.optgroup.attr("label", "Backend libraries").children(
        h.option.attr("value", "express").children("Express"),
        h.option.attr("value", "koa").children("Koa"),
        h.option.attr("value", "django").children("Django")
      )
    ]
  })

export const meta = { centered: true, maxWidth: 340 }
