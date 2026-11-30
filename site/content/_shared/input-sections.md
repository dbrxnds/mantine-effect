## Left and right sections

`{{component}}` supports the `leftSection` and `rightSection` options. These sections are rendered with absolute positioning inside the input wrapper. You can use them to display icons, input controls, or any other elements.

You can use the following options to control the sections' styles and content:

- `rightSection` / `leftSection` – the view to render on the corresponding side of the input
- `rightSectionWidth` / `leftSectionWidth` – controls the width of the section and the padding on the corresponding side of the input. By default, it is controlled by the component's `size` option.
- `rightSectionPointerEvents` / `leftSectionPointerEvents` – controls the `pointer-events` property of the section. If you want to render a non-interactive element, set it to `none` to pass clicks through to the input.
