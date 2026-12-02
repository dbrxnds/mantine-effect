/**
 * Overlay parity options for the combobox family: `test/overlayParity.ts`'
 * `comboboxParityOptions`, but Mantine's `ScrollArea.Autosize` is compared
 * (the ports render its markup) instead of unwrapped.
 */
import type { NormalNode } from "./parity.ts"
import { comboboxParityOptions, type ProjectOptions } from "./overlayParity.ts"

export const comboboxParity: ProjectOptions = {
  ...comboboxParityOptions,
  // Port: the `display: contents` wrappers and the kit's positioner, in the top
  // layer (`popover`) or drawn in place with `withinPortal: false`.
  unwrap: (node: NormalNode) =>
    node.tag === "div" && node.attrs.class === undefined &&
    (node.attrs.popover !== undefined || node.attrs["data-combobox-positioner"] !== undefined ||
      (node.attrs.style as any)?.display === "contents"),
  unwrapMantine: () => false,
  drop: () => false,
  // Mantine 9 writes `role="combobox"` on the target too.
  ignoreRoles: ["status"],
  // The kit's state attribute on its clear part.
  ignoreData: [...(comboboxParityOptions.ignoreData ?? []), "data-visible"]
}
