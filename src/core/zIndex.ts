/** Mantine's `getDefaultZIndex`: the z-index of each layer, matching the `--mantine-z-index-*` variables. */
export const getDefaultZIndex = (level: "app" | "modal" | "popover" | "overlay" | "max"): number =>
  ({ app: 100, modal: 200, popover: 300, overlay: 400, max: 9999 })[level]
