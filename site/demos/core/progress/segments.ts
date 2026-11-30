import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Group, PasswordInput, Progress } from "mantine-effect"

const requirements = [
  { re: /[0-9]/, label: "Includes number" },
  { re: /[a-z]/, label: "Includes lowercase letter" },
  { re: /[A-Z]/, label: "Includes uppercase letter" },
  { re: /[$&+,:;=?@#|'<>.^*()%!-]/, label: "Includes special symbol" }
]

const getStrength = (password: string) => {
  if (password.length < 5) {
    return 10
  }

  let multiplier = password.length > 5 ? 0 : 1

  requirements.forEach((requirement) => {
    if (!requirement.re.test(password)) {
      multiplier += 1
    }
  })

  return Math.max(100 - (100 / (requirements.length + 1)) * multiplier, 10)
}

const getStrengthColor = (strength: number) => {
  switch (true) {
    case strength < 30:
      return "red"
    case strength < 50:
      return "orange"
    case strength < 70:
      return "yellow"
    default:
      return "teal"
  }
}

const Msg = UiSchema.TaggedEnum({ UpdatedPassword: { value: Schema.String } })

export const Demo = Html.component({
  name: "ProgressSegmentsDemo",
  model: Schema.Struct({ value: Schema.String }),
  message: Msg
}).make({
  init: () => ({ value: "" }),
  update: ($, message) => Msg.match(message, { UpdatedPassword: ({ value }) => $.evolve({ value }) }),
  view: (h, { value }) => {
    const strength = getStrength(value)
    const color = getStrengthColor(strength)

    return h.div.children(
      PasswordInput(h, {
        value,
        onChange: (value) => Msg.UpdatedPassword({ value }),
        placeholder: "Enter password",
        label: "Enter password"
      }),
      Group(h, { grow: true, gap: 5, mt: "xs" }).children(
        Progress(h, { size: "xs", color, value: value.length > 0 ? 100 : 0, transitionDuration: 0 }),
        Progress(h, { size: "xs", color, transitionDuration: 0, value: strength < 30 ? 0 : 100 }),
        Progress(h, { size: "xs", color, transitionDuration: 0, value: strength < 50 ? 0 : 100 }),
        Progress(h, { size: "xs", color, transitionDuration: 0, value: strength < 70 ? 0 : 100 })
      )
    )
  }
})

export const meta = { centered: true, maxWidth: 340, defaultExpanded: false }
