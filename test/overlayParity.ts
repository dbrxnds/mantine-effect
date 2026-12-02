/**
 * Structural parity for the overlay ports (Modal, Drawer, Popover, Tooltip,
 * HoverCard, Menu, Select, Autocomplete, Notifications).
 *
 * The kit owns ids, ARIA and its own state attributes, and puts popups in
 * the top layer with wrapper elements Mantine doesn't have (a positioner, a
 * blocker layer). So this compares a projection of both trees, after
 * `test/parity.ts`' normalization:
 *
 * - tag names and text;
 * - class sets;
 * - CSS custom properties (`--*`) of inline styles: Mantine's other inline
 *   declarations are Floating UI's `top`/`left`/`z-index` and transition
 *   styles, the kit's are its box resets;
 * - `data-*` attributes, except the kit's own state attributes (`KIT_DATA`);
 * - `role` (but the kit's `role="presentation"` on wrappers), `type`,
 *   `disabled`, `value`, `tabindex` unless `ignore`d.
 *
 * Ids, `aria-*`, `popover` and `inert` are left out: the kit writes its own.
 * Kit-only nodes are dropped (`data-dialog-blocker`, hidden form inputs) and
 * kit wrappers can be unwrapped with `unwrap`.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { assert } from "@effect/vitest"
import { Effect } from "effect"
import type { ReactElement } from "react"
import { type NormalNode, normalizeEffect, normalizeMantine, renderEffect, renderMantine } from "./parity.ts"

export const KIT_DATA = new Set([
  "data-dialog-portal",
  "data-dialog-backdrop",
  "data-dialog-blocker",
  "data-dialog-trigger",
  "data-menu-trigger",
  "data-menu-active",
  "data-open",
  "data-closed",
  "data-starting-style",
  "data-ending-style",
  "data-nested",
  "data-nested-dialog-open",
  "data-side",
  "data-align",
  "data-instant",
  "data-anchor-hidden",
  "data-popup-open",
  "data-pressed",
  "data-highlighted",
  "data-uncentered",
  "data-menu-popup",
  "data-orientation",
  "data-trigger-disabled",
  "data-popup-side",
  "data-list-empty",
  "data-empty",
  "data-current"
])

/** CSS variables the kit writes for its own layout. */
export const KIT_VARS = new Set([
  "--nested-dialogs",
  "--anchor-width",
  "--anchor-height",
  "--available-width",
  "--available-height",
  "--transform-origin",
  "--positioner-width",
  "--positioner-height",
  "--popup-width",
  "--popup-height"
])

const KEPT = new Set(["role", "type", "disabled", "value", "tabindex"])

export interface ProjectOptions {
  /** Port nodes to replace by their children (kit wrappers). */
  readonly unwrap?: ((node: NormalNode) => boolean) | undefined
  /** Mantine nodes to replace by their children (RemoveScroll's bare `<div>`). */
  readonly unwrapMantine?: ((node: NormalNode) => boolean) | undefined
  /** Mantine tags the port renders as another tag (a declared divergence). */
  readonly tags?: Readonly<Record<string, string>> | ((node: NormalNode) => string | undefined) | undefined
  /** Nodes to drop on either side. */
  readonly drop?: ((node: NormalNode) => boolean) | undefined
  /** Extra attributes to leave out, on both sides. */
  readonly ignore?: ReadonlyArray<string> | undefined
  /** Roles only the kit writes (`combobox`, `status`…), left out of the port's side. */
  readonly ignoreRoles?: ReadonlyArray<string> | undefined
  /** Attributes to leave out on some nodes only (port side). */
  readonly ignoreWhere?: ((node: NormalNode, attr: string) => boolean) | undefined
  /** Extra kit data attributes to leave out, on both sides. */
  readonly ignoreData?: ReadonlyArray<string> | undefined
  /** Extra attributes to compare, such as the `aria-*` states a behavior test checks. */
  readonly keep?: ReadonlyArray<string> | undefined
}

const kitNode = (node: NormalNode) =>
  node.attrs["data-dialog-blocker"] !== undefined || node.attrs["data-base-ui-inert"] !== undefined ||
  // The kit's visually hidden dismiss button inside a combobox positioner.
  (node.tag === "span" && node.attrs.role === "button" && node.attrs["data-combobox-inside"] !== undefined)

export const project = (
  nodes: ReadonlyArray<NormalNode | string>,
  options: ProjectOptions,
  side: "port" | "mantine"
): ReadonlyArray<unknown> => {
  const ignore = new Set(options.ignore ?? [])
  const ignoreData = new Set(options.ignoreData ?? [])
  const keep = new Set(options.keep ?? [])
  const out: Array<unknown> = []
  for (const node of nodes) {
    if (typeof node === "string") {
      if (typeof out[out.length - 1] === "string") out[out.length - 1] += node
      else out.push(node)
      continue
    }
    if (kitNode(node) || options.drop?.(node)) continue
    if (side === "port" ? options.unwrap?.(node) : options.unwrapMantine?.(node)) {
      out.push(...project(node.children, options, side))
      continue
    }
    const attrs: Record<string, unknown> = {}
    for (const [name, value] of Object.entries(node.attrs)) {
      if (ignore.has(name)) continue
      if (side === "port" && options.ignoreWhere?.(node, name)) continue
      if (name === "class") {
        if ((value as ReadonlyArray<string>).length > 0) attrs.class = value
      }
      else if (name === "style") {
        const vars: Record<string, string> = {}
        for (const [key, v] of Object.entries(value as Record<string, string>)) if (key.startsWith("--") && !KIT_VARS.has(key)) vars[key] = v
        if (Object.keys(vars).length > 0) attrs.style = vars
      } else if (name.startsWith("data-")) {
        if (!KIT_DATA.has(name) && !ignoreData.has(name)) attrs[name] = value
      } else if (name === "role" && (value === "presentation" || (side === "port" && options.ignoreRoles?.includes(value as string)))) continue
      else if (KEPT.has(name) || keep.has(name)) attrs[name] = value
    }
    const tags = options.tags
    const tag = side === "mantine"
      ? (typeof tags === "function" ? tags(node) : tags?.[node.tag]) ?? node.tag
      : node.tag
    out.push({ tag, attrs, children: project(node.children, options, side) })
  }
  return out
}

export const firstDifference = (a: unknown, b: unknown, path: string): string | undefined => {
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) {
    return a === b ? undefined : `${path}: port ${JSON.stringify(a)} ≠ mantine ${JSON.stringify(b)}`
  }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  for (const key of keys) {
    const found = firstDifference((a as any)[key], (b as any)[key], `${path}.${key}`)
    if (found !== undefined) return found
  }
  return undefined
}

/** Renders both sides and compares their projections; fails with both HTML strings. */
export const expectOverlayParity = (
  port: (h: Html.H<never>) => View.Input<never, never>,
  mantine: ReactElement,
  options: ProjectOptions = {}
): Effect.Effect<void> =>
  Effect.map(renderEffect(port), (portHtml) => {
    const mantineHtml = renderMantine(mantine)
    const portTree = project(normalizeEffect(portHtml), options, "port")
    const mantineTree = project(normalizeMantine(mantineHtml), options, "mantine")
    try {
      assert.deepStrictEqual(portTree, mantineTree)
    } catch (error) {
      ;(error as Error).message += `\n\nfirst difference: ${firstDifference(portTree, mantineTree, "$")}` +
        `\n\nport:    ${portHtml}\nmantine: ${mantineHtml}`
      throw error
    }
  })

const classes = (node: NormalNode) => (node.attrs.class as ReadonlyArray<string> | undefined) ?? []

// Port: the `display: contents` wrapper and the kit's positioner.
// Mantine: ScrollArea.Autosize's wrappers (the port scrolls natively).
export const comboboxParityOptions: ProjectOptions = {
  unwrap: (node: NormalNode) =>
    node.tag === "div" && node.attrs.class === undefined &&
    (node.attrs.popover !== undefined || node.attrs.style !== undefined),
  unwrapMantine: (node: NormalNode) =>
    node.tag === "div" &&
    (classes(node).length === 0 && node.attrs.style !== undefined ||
      classes(node).some((c) => /mantine-ScrollArea-(root|viewport|content)/.test(c))),
  drop: (node: NormalNode) => node.attrs["data-mantine-scrollbar"] !== undefined,
  // The kit owns the combobox's ARIA/ids, the input's tabindex and the
  // options' highlight; `readonly` is compared by the field's own test.
  ignore: ["tabindex", "readonly", "readOnly", "autocomplete", "autoComplete", "spellcheck", "autocorrect", "autocapitalize"],
  ignoreRoles: ["combobox", "status"],
  // The kit marks a disabled option `data-disabled` (Mantine: `data-combobox-disabled` only).
  ignoreWhere: (node: NormalNode, attr: string) => attr === "data-disabled" && node.attrs.role === "option",
  ignoreData: ["data-combobox-inside", "data-combobox-input", "data-combobox-positioner", "data-selected", "data-required", "data-readonly"]
}

