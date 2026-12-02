import { Button, ComboboxPopover, ComboboxPopoverTarget } from "mantine-effect"
import type { ConfiguratorDemo } from "../../../src/doc/Demo.ts"

export const configurator: ConfiguratorDemo = {
  render: (h, props) =>
    ComboboxPopover(h, {
      ...props,
      data: ["React", "Angular", "Svelte", "Vue"],
      dropdownOpened: true,
      // Always open: drawn in place, so it doesn't hide the docs page from screen readers.
      comboboxProps: { withinPortal: false },
      value: "React",
      children: (combobox) =>
        Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200, mb: 150 })
          .children("Select framework")
    }),
  code: `
import { Button, ComboboxPopover, ComboboxPopoverTarget } from "mantine-effect"

const view = (h) =>
  ComboboxPopover(h, {
    data: ["React", "Angular", "Svelte", "Vue"],
    dropdownOpened: true,
    value: "React"{{, props}},
    children: (combobox) =>
      Button(h, { component: ComboboxPopoverTarget(combobox, h.button), variant: "default", miw: 200, mb: 150 })
        .children("Select framework")
  })
`,
  controls: [
    { type: "boolean", prop: "withCheckIcon", initialValue: true, libraryValue: true },
    { type: "boolean", prop: "withAlignedLabels", initialValue: false, libraryValue: false },
    { type: "segmented", prop: "checkIconPosition", initialValue: "left", libraryValue: null, data: ["left", "right"] }
  ]
}

export const meta = { centered: true, maxWidth: 340 }
