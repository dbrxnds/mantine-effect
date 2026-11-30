import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { InlineStyles, Stepper } from "mantine-effect"

// Demo.module.css
const css = `
.demo-stepper-separator {
  height: 2px;
  border-top: 2px solid light-dark(var(--mantine-color-gray-4), var(--mantine-color-dark-3));
  border-radius: var(--mantine-radius-xl);
  background-color: transparent;

  &[data-active] {
    border-width: 0;
    background-image: linear-gradient(
      45deg,
      var(--mantine-color-blue-6),
      var(--mantine-color-cyan-6)
    );
  }
}

.demo-stepper-step-icon {
  border-color: transparent;
  background-color: light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-4));
  border-width: 0;

  &[data-completed] {
    border-width: 0;
    background-color: transparent;
    background-image: linear-gradient(
      45deg,
      var(--mantine-color-blue-6),
      var(--mantine-color-cyan-6)
    );
  }
}

.demo-stepper-step {
  transition: transform 150ms ease;

  &[data-progress] {
    transform: scale(1.05);
  }
}
`

const classes = {
  separator: "demo-stepper-separator",
  stepIcon: "demo-stepper-step-icon",
  step: "demo-stepper-step"
}

const Msg = UiSchema.TaggedEnum({ ClickedStep: { step: Schema.Number } })

export const Demo = Html.component({
  name: "StepperStylesApi3Demo",
  model: Schema.Struct({ active: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ active: 1 }),
  update: ($, { step }) => $.evolve({ active: step }),
  view: (h, model) =>
    h.div.children(
      InlineStyles(h, css),
      Stepper(h, {
        active: model.active,
        onStepClick: (step) => Msg.ClickedStep({ step }),
        classNames: classes,
        steps: [
          { label: "Step 1", description: "Create an account" },
          { label: "Step 2", description: "Verify email" },
          { label: "Step 3", description: "Get full access" }
        ]
      })
    )
})
