import type { Html } from "@effect/ui/html"
import { Group, RadioIndicator } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    RadioIndicator(h),
    RadioIndicator(h, { checked: true }),
    RadioIndicator(h, { disabled: true }),
    RadioIndicator(h, { disabled: true, checked: true })
  )
