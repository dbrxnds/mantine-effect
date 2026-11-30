/**
 * NavLink — Mantine `NavLink` on Effect UI.
 *
 * Upstream: `@mantine/core/components/NavLink`. Same DOM
 * (`a.root > [section] body(label description) [section]`, then for nested
 * links `Collapse > div.children`), classes, data attributes and CSS
 * variables, so Mantine's CSS styles it unchanged. The root is an `<a>`
 * (Mantine's `component="a"`), with `href` when given.
 *
 * A NavLink with `children` is a parent: the caller owns `opened`, and a click
 * (or Space) sends `onChange(!opened)`, as Mantine's `useUncontrolled` with
 * `opened`/`onChange`. The nested links sit in the Collapse port (the kit
 * Collapsible), so the height animates. A leaf sends `onClick`.
 *
 *   NavLink(h, {
 *     label: "Settings",
 *     leftSection: icon,
 *     opened: model.settingsOpen,
 *     onChange: (opened) => Msg.ToggledSettings({ opened }),
 *     children: [
 *       NavLink(h, { label: "Security", href: "/security", active: model.page === "security" }),
 *       NavLink(h, { label: "Billing", onClick: Msg.ClickedBilling() })
 *     ]
 *   })
 *
 * Without `children` it returns the root `<a>` builder; with them, the root
 * and the Collapse, as Mantine's fragment. `label`, `description` and the
 * sections are options (Mantine's `ReactNode` props).
 *
 * Declared divergences:
 * - The nested links' container is the Collapse port: see `Collapse.ts` for
 *   what the kit Collapsible adds (`id`, `data-open`/`data-closed`, `hidden`,
 *   `--collapsible-panel-*`, and while open `height`/`overflow`/`transition`).
 *   Each parent NavLink's Collapsible is a child component, so two parents
 *   under one component need distinct keys: `key`, or a string `label`.
 * - A parent's click sends only `onChange`, not `onClick` too.
 * - A disabled NavLink has no handlers (Mantine still runs them; its CSS
 *   turns pointer events off).
 * - Mantine leaks `color` onto the DOM as an attribute; the port doesn't.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { NavLinkClasses, UnstyledButtonClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getSpacing, type MantineSpacing, rem } from "../core/units.ts"
import { Collapse } from "./Collapse.ts"

export type NavLinkVariant = "filled" | "light" | "subtle" | (string & {})

export type NavLinkSelector =
  | "root"
  | "section"
  | "body"
  | "label"
  | "description"
  | "chevron"
  | "collapse"
  | "children"

export interface NavLinkOptions<Msg> extends BoxProps, StylesApiProps<NavLinkSelector>, ThemeProps {
  readonly label?: View.Input<Msg> | undefined
  readonly description?: View.Input<Msg> | undefined
  readonly leftSection?: View.Input<Msg> | undefined
  /** Replaces the chevron of a parent. */
  readonly rightSection?: View.Input<Msg> | undefined
  readonly active?: boolean | undefined
  readonly variant?: NavLinkVariant | undefined
  /** Theme color key or any CSS color of the active link. */
  readonly color?: string | undefined
  readonly autoContrast?: boolean | undefined
  /** Keeps the label and description on one line. */
  readonly noWrap?: boolean | undefined
  readonly disableRightSectionRotation?: boolean | undefined
  /** `--nl-offset` of the nested links. */
  readonly childrenOffset?: MantineSpacing | undefined
  readonly disabled?: boolean | undefined
  readonly href?: string | undefined
  /**
   * Nested links: makes this NavLink a parent. A list may hold what NavLink
   * returns for a nested parent (its root and Collapse), unspread.
   */
  readonly children?: View.Input<Msg> | ReadonlyArray<View.Input<Msg>> | undefined
  /** Whether the nested links show. The caller owns it. */
  readonly opened?: boolean | undefined
  /** Maps the requested `opened` to the caller's message. */
  readonly onChange?: ((opened: boolean) => Msg | undefined) | undefined
  /** Sent by a click on a leaf. */
  readonly onClick?: NoInfer<Msg> | undefined
  /** Names the nested links' Collapse among its parent's (defaults to a string `label`). */
  readonly key?: string | undefined
}

export const navLinkVars = (
  theme: MantineTheme,
  props: Pick<NavLinkOptions<unknown>, "variant" | "color" | "childrenOffset" | "autoContrast">
) => {
  const { variant, color, childrenOffset, autoContrast } = props
  const colors = theme.variantColorResolver({
    color: color || theme.primaryColor,
    theme,
    variant: variant || "light",
    autoContrast
  })
  return {
    root: {
      "--nl-bg": color || variant ? colors.background : undefined,
      "--nl-hover": color || variant ? colors.hover : undefined,
      "--nl-color": color || variant ? colors.color : undefined
    },
    children: {
      "--nl-offset": getSpacing(childrenOffset)
    }
  }
}

// A nested parent NavLink is an array (root, Collapse): children take one level of arrays only.
const flatten = <Msg>(input: unknown): Array<View.Input<Msg>> =>
  Array.isArray(input) ? input.flatMap((item) => flatten<Msg>(item)) : [input as View.Input<Msg>]

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false

/** Mantine's `AccordionChevron`, which NavLink uses as its chevron. */
const Chevron = <Msg>(h: Html.H<Msg>, styles: { readonly className: string; readonly style: Readonly<Record<string, string>> }) =>
  h.svg
    .attrs({ viewBox: "0 0 15 15", fill: "none", xmlns: "http://www.w3.org/2000/svg" })
    .class(...(styles.className ? [styles.className] : []))
    .style({ ...styles.style, width: rem(16), height: rem(16), display: "block" } as Html.Style)
    .children(
      h.path.attrs({
        d: "M3.13523 6.15803C3.3241 5.95657 3.64052 5.94637 3.84197 6.13523L7.5 9.56464L11.158 6.13523C11.3595 5.94637 11.6759 5.95657 11.8648 6.15803C12.0536 6.35949 12.0434 6.67591 11.842 6.86477L7.84197 10.6148C7.64964 10.7951 7.35036 10.7951 7.15803 10.6148L3.15803 6.86477C2.95657 6.67591 2.94637 6.35949 3.13523 6.15803Z",
        fill: "currentColor",
        "fill-rule": "evenodd",
        "clip-rule": "evenodd"
      })
    )

export const NavLink = <Msg>(h: Html.H<Msg>, options: NavLinkOptions<Msg> = {}) => {
  const props = useProps("NavLink", null, options)
  const { theme, disabled, active } = props
  const getStyles = createStyles<NavLinkSelector, typeof props>({
    name: "NavLink",
    classes: NavLinkClasses,
    props,
    varsResolver: navLinkVars
  })
  const withChildren = present(props.children) && !(Array.isArray(props.children) && props.children.length === 0)
  const opened = props.opened === true
  const rootStyles = getStyles("root")
  // NavLink renders UnstyledButton (component "a") with its root class.
  const unstyled = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
    name: "UnstyledButton",
    classes: UnstyledButtonClasses,
    props: { theme, unstyled: props.unstyled, className: rootStyles.className }
  })("root", { focusable: true })

  let root = applyBox(h.a, { ...rootStyles, className: unstyled.className }, {
    variant: props.variant,
    mod: [{ disabled, active, expanded: opened }, props.mod],
    box: props,
    theme
  })
    .attr("href", props.href)
    .children(
      present(props.leftSection) &&
        styled(h.span, getStyles, "section", { mod: { position: "left" } }).children(props.leftSection),
      styled(h.div, getStyles, "body", { mod: { "no-wrap": props.noWrap } }).children(
        styled(h.span, getStyles, "label").children(props.label),
        styled(h.span, getStyles, "description", { mod: { active } }).children(props.description)
      ),
      (withChildren || props.rightSection !== undefined) &&
        styled(h.span, getStyles, "section", {
          mod: { rotate: opened && !props.disableRightSectionRotation, position: "right" }
        }).children(
          withChildren && props.rightSection === undefined ? Chevron(h, getStyles("chevron")) : props.rightSection
        )
    )

  if (disabled !== true) {
    if (withChildren) {
      const toggle = props.onChange?.(!opened)
      root = root
        .on("click", () => toggle, { preventDefault: "always" })
        .on("keydown", ({ code }: Html.KeyPayload) => code === "Space" ? toggle : undefined, { preventDefault: true })
    } else if (props.onClick !== undefined) {
      root = root.on("click", props.onClick)
    }
  }
  if (!withChildren) return root

  const collapse = getStyles("collapse")
  const key = props.key ?? (typeof props.label === "string" ? props.label : undefined)
  return [
    root,
    Collapse(h, {
      in: opened,
      ...(key === undefined ? {} : { key }),
      className: collapse.className,
      style: collapse.style as Html.Style,
      theme,
      children: styled(h.div, getStyles, "children").children(...flatten<Msg>(props.children))
    })
  ] as const
}
