import type { Html } from "@effect/ui/html"
import { Stepper } from "mantine-effect"
import { XCircleIcon } from "#icons"

export const view = <Msg>(h: Html.H<Msg>) =>
  Stepper(h, {
    active: 2,
    steps: [
      { label: "Step 1", description: "Create an account" },
      {
        label: "Step 2",
        description: "Verify email",
        color: "red",
        completedIcon: XCircleIcon(h, { size: 20 })
      },
      { label: "Step 3", description: "Get full access" }
    ]
  })
