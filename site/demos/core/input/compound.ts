import type { Html } from "@effect/ui/html"
import { InputDescription, InputError, InputLabel } from "mantine-effect"

export const view = <Msg>(h: Html.H<Msg>) =>
  h.div.children(
    InputLabel(h, { required: true }).children("Input label"),
    InputDescription(h).children("Input description"),
    InputError(h).children("Input error")
  )
