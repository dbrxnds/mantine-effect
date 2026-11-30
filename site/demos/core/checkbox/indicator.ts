import type { Html } from "@effect/ui/html"
import { CheckboxIndicator, Group } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  Group(h).children(
    CheckboxIndicator(h),
    CheckboxIndicator(h, { checked: true }),
    CheckboxIndicator(h, { indeterminate: true }),
    CheckboxIndicator(h, { disabled: true }),
    CheckboxIndicator(h, { disabled: true, checked: true }),
    CheckboxIndicator(h, { disabled: true, indeterminate: true })
  )
