import type { Html } from "@effect/ui/html"
import { Box, Checkbox, type CheckboxIconProps } from "mantine-effect"
import { BiohazardIcon, RadioactiveIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) => {
  // Mantine's icon component: it gets `indeterminate`, `className` and `style`.
  const icon = ({ indeterminate, className }: CheckboxIconProps) =>
    indeterminate ? RadioactiveIcon(h, { className }) : BiohazardIcon(h, { className })
  return Box(h).children(
    Checkbox(h, { icon, label: "Custom icon", checked: true }),
    Checkbox(h, { icon, label: "Custom icon: indeterminate", indeterminate: true, mt: "sm" })
  )
}
