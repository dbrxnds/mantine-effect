import type { Html } from "@effect/ui/html"
import { NativeSelect } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  NativeSelect(h, {
    data: [
      {
        group: "Frontend libraries",
        items: [
          { label: "React", value: "react" },
          { label: "Angular", value: "angular" },
          { label: "Vue", value: "vue", disabled: true }
        ]
      },
      {
        group: "Backend libraries",
        items: [
          { label: "Express", value: "express" },
          { label: "Koa", value: "koa" },
          { label: "Django", value: "django" }
        ]
      }
    ]
  })

export const meta = { centered: true, maxWidth: 340 }
