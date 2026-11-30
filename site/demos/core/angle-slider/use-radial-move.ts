import { Mount, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { AngleSliderReport, Box, InlineStyles, TrackAngleSlider } from "mantine-effect"

// Demo.module.css
const css = `
.radial-root {
  position: relative;
  width: 160px;
  height: 160px;
  border-radius: 160px;
  display: flex;
  align-items: center;
  justify-content: center;
  --empty-color: light-dark(var(--mantine-color-gray-2), var(--mantine-color-dark-6));
  --filled-color: light-dark(var(--mantine-color-blue-6), var(--mantine-color-blue-8));
  background-image: conic-gradient(
    var(--filled-color) 0deg,
    var(--filled-color) var(--angle, 0deg),
    var(--empty-color) var(--angle, 0deg)
  );
}
.radial-value {
  background-color: var(--mantine-color-body);
  width: 132px;
  height: 132px;
  border-radius: 132px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.radial-thumb {
  position: absolute;
  width: 14px;
  height: 160px;
  transform: rotate(var(--angle, 0deg));
}
.radial-thumb::before {
  content: "";
  position: absolute;
  width: 14px;
  height: 14px;
  background-color: light-dark(var(--mantine-color-white), var(--filled-color));
  border: 2px solid light-dark(var(--filled-color), var(--mantine-color-white));
  border-radius: 50%;
  left: 50%;
  transform: translateX(-50%);
}
`

const Msg = UiSchema.TaggedEnum({ MovedPointer: { value: Schema.Number }, ChangedScrub: {} })

export const Demo = Html.component({
  name: "AngleSliderUseRadialMoveDemo",
  model: Schema.Struct({ value: Schema.Number }),
  message: Msg
}).make({
  init: () => ({ value: 115 }),
  update: {
    MovedPointer: ($, { value }) => $.evolve({ value }),
    ChangedScrub: ($) => $.model
  },
  view: (h, model) => {
    // Mantine's `useRadialMove`: the angle of the pointer around the element's centre.
    const useRadialMove = TrackAngleSlider({
      value: model.value,
      step: 1,
      marks: [],
      restrictToMarks: false,
      disabled: false
    }).pipe(
      Mount.map((report) =>
        AngleSliderReport.match(report, {
          Moved: ({ value }) => Msg.MovedPointer({ value }),
          Ended: ({ value }) => Msg.MovedPointer({ value }),
          StartedScrub: () => Msg.ChangedScrub(),
          EndedScrub: () => Msg.ChangedScrub()
        })
      )
    )
    return Box(h).children(
      InlineStyles(h, css),
      Box(h, { className: "radial-root", style: { "--angle": `${model.value}deg` } })
        .onMount(useRadialMove)
        .children(
          h.div.class("radial-value").children(`${model.value}°`),
          h.div.class("radial-thumb")
        )
    )
  }
})

export const meta = { centered: true }
