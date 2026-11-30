import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { Box, PasswordInput, Popover, PopoverDropdown, PopoverTarget, Progress, Text } from "mantine-effect"
import { CheckIcon, XIcon } from "#icons"

const PasswordRequirement = <Msg>(h: Html.H<Msg>, { meets, label }: { meets: boolean; label: string }) =>
  Text(h, { c: meets ? "teal" : "red", style: { display: "flex", alignItems: "center" }, mt: 7, size: "sm" }).children(
    meets ? CheckIcon(h, { size: 14 }) : XIcon(h, { size: 14 }),
    Box(h, { ml: 10 }).children(label)
  )

const requirements = [
  { re: /[0-9]/, label: "Includes number" },
  { re: /[a-z]/, label: "Includes lowercase letter" },
  { re: /[A-Z]/, label: "Includes uppercase letter" },
  { re: /[$&+,:;=?@#|'<>.^*()%!-]/, label: "Includes special symbol" }
]

const getStrength = (password: string) => {
  let multiplier = password.length > 5 ? 0 : 1

  requirements.forEach((requirement) => {
    if (!requirement.re.test(password)) {
      multiplier += 1
    }
  })

  return Math.max(100 - (100 / (requirements.length + 1)) * multiplier, 10)
}

const Msg = UiSchema.TaggedEnum({
  UpdatedPassword: { value: Schema.String },
  ToggledVisibility: { visible: Schema.Boolean },
  FocusedPassword: {},
  BlurredPassword: {}
})

export const Demo = Html.component({
  name: "PasswordInputStrengthMeterDemo",
  model: Schema.Struct({ popoverOpened: Schema.Boolean, value: Schema.String, visible: Schema.Boolean }),
  message: Msg
}).make({
  init: () => ({ popoverOpened: false, value: "", visible: false }),
  update: ($, message) =>
    Msg.match(message, {
      UpdatedPassword: ({ value }) => $.evolve({ value }),
      ToggledVisibility: ({ visible }) => $.evolve({ visible }),
      FocusedPassword: () => $.evolve({ popoverOpened: true }),
      BlurredPassword: () => $.evolve({ popoverOpened: false })
    }),
  view: (h, model) => {
    const checks = requirements.map((requirement) =>
      PasswordRequirement(h, { label: requirement.label, meets: requirement.re.test(model.value) })
    )
    const strength = getStrength(model.value)
    const color = strength === 100 ? "teal" : strength > 50 ? "yellow" : "red"

    return Popover(h, {
      opened: model.popoverOpened,
      position: "bottom",
      width: "target",
      transitionProps: { transition: "pop" },
      children: (popover) => [
        PopoverTarget(
          popover,
          h.div
            .on("focusin", Msg.FocusedPassword())
            .on("focusout", ({ within }) => (within ? undefined : Msg.BlurredPassword()))
            .children(
              PasswordInput(h, {
                withAsterisk: true,
                label: "Your password",
                placeholder: "Your password",
                value: model.value,
                onChange: (value) => Msg.UpdatedPassword({ value }),
                visible: model.visible,
                onVisibilityChange: (visible) => Msg.ToggledVisibility({ visible })
              })
            )
        ),
        PopoverDropdown(popover).children(
          Progress(h, { color, value: strength, size: 5, mb: "xs" }),
          PasswordRequirement(h, { label: "Includes at least 6 characters", meets: model.value.length > 5 }),
          ...checks
        )
      ]
    })
  }
})

export const meta = { centered: true, maxWidth: 340 }
