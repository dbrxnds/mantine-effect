import type { Html } from "@effect/ui/html"
import { InputBase, Pill, PillGroup } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) => {
  const pills = Array.from({ length: 10 }, (_, index) => Pill(h, { withRemoveButton: true }).children(`Item ${index}`))

  return InputBase(h, { component: "div", multiline: true, children: PillGroup(h).children(...pills) })
}

export const meta = { centered: true, maxWidth: 340 }
