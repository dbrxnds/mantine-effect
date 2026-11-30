/**
 * NavLink — Mantine `NavLink` on Effect UI.
 *
 * Upstream: `@mantine/core/components/NavLink`. Same DOM
 * (`a.root > [section] body(label description) [section]`, then for nested
 * links `Collapse > div.children`), classes, data attributes, ARIA and CSS
 * variables, so Mantine's CSS styles it unchanged. The root is an `<a>`
 * (Mantine's `component="a"`), with `href` and the other `attrs` given;
 * `component` and `renderRoot` make it another element or a builder (a
 * router link), as UnstyledButton's.
 *
 * A NavLink with `children` is a parent: the caller owns `opened`, and a
 * click (or Space) sends `onClick` and then `onChange(!opened)`, as Mantine's
 * `handleClick` and `useUncontrolled`. A leaf sends `onClick`. One DOM event
 * sending two messages goes through `NavLinkTrigger`, a small headless
 * component around a parent's root, whose events map to the two messages.
 * The nested links sit in the Collapse port, so the height animates as
 * Mantine's (see Collapse.ts).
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
 * and the Collapse, as Mantine's fragment. A parent's trigger and Collapse
 * are child components, so two parents under one component need distinct
 * keys: `key`, or a string `label`.
 *
 * Declared divergences:
 * - Mantine leaks `color` onto the root as an attribute; the port doesn't (rule 4).
 * - `ref` isn't ported (rule 1).
 * - The Collapse's `keepMountedMode: "activity"`: see Collapse.ts.
 */
import { UiSchema, type View } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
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
import { getSpacing, type MantineSpacing } from "../core/units.ts"
import { AccordionChevron } from "./Accordion.ts"
import { Collapse } from "./Collapse.ts"
import { type PolymorphicProps, renderRootWith, unstyledButtonRoot } from "./UnstyledButton.ts"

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

export interface NavLinkOptions<Msg>
  extends BoxProps, StylesApiProps<NavLinkSelector>, ThemeProps, PolymorphicProps<Msg>
{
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
  /** More attributes on the root `<a>` (`target`, `rel`, `aria-*`…), as Mantine's `...others`. */
  readonly attrs?: Readonly<Record<string, string | undefined>> | undefined
  readonly id?: string | undefined
  /**
   * Nested links: makes this NavLink a parent. A list may hold what NavLink
   * returns for a nested parent (its root and Collapse), unspread.
   */
  readonly children?: View.Input<Msg> | ReadonlyArray<View.Input<Msg>> | undefined
  /** Whether the nested links show. The caller owns it. */
  readonly opened?: boolean | undefined
  /** Maps the requested `opened` to the caller's message. */
  readonly onChange?: ((opened: boolean) => NoInfer<Msg> | undefined) | undefined
  /** Sent by a click, on a parent before `onChange`. */
  readonly onClick?: NoInfer<Msg> | undefined
  /** Keeps the closed nested links in the page (the Collapse's). Default `true`. */
  readonly keepMounted?: boolean | undefined
  /** Names the parent's trigger and Collapse among its parent's (defaults to a string `label`). */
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

export const NavLinkTriggerMessage = UiSchema.TaggedEnum({ ClickedRoot: {}, PressedSpace: {} })

export const NavLinkTriggerEvents = UiSchema.TaggedEnum({
  Clicked: {},
  Toggled: { opened: Schema.Boolean }
})

/**
 * A parent NavLink's root: a click is Mantine's `onClick` and then the
 * toggle; Space only toggles.
 */
export const NavLinkTrigger = Html.component({
  name: "NavLinkTrigger",
  props: Schema.Struct({ opened: Schema.Boolean }),
  model: Schema.Struct({}),
  message: NavLinkTriggerMessage,
  events: NavLinkTriggerEvents,
  restore: false
}).make({
  init: () => ({}),
  update: ($, message) =>
    NavLinkTriggerMessage.match(message, {
      ClickedRoot: () =>
        $.emit(NavLinkTriggerEvents.Clicked()).emit(NavLinkTriggerEvents.Toggled({ opened: !$.props.opened })),
      PressedSpace: () => $.emit(NavLinkTriggerEvents.Toggled({ opened: !$.props.opened }))
    }),
  parts: (p) => ({
    root: p.part((b) =>
      b.on("click", NavLinkTriggerMessage.ClickedRoot(), { preventDefault: "always" })
        .on(
          "keydown",
          (payload) =>
            (payload as Html.KeyPayload).code === "Space" ? NavLinkTriggerMessage.PressedSpace() : undefined,
          { preventDefault: true }
        )
    )
  })
})

// A nested parent NavLink is an array (root, Collapse): children take one level of arrays only.
const flatten = <Msg>(input: unknown): Array<View.Input<Msg>> =>
  Array.isArray(input) ? input.flatMap((item) => flatten<Msg>(item)) : [input as View.Input<Msg>]

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false && input !== ""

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
  const key = props.key ?? (typeof props.label === "string" ? props.label : undefined)
  const collapseId = h.id("mantine-NavLink-collapse", key)
  const rootStyles = getStyles("root")
  // NavLink renders UnstyledButton (component "a") with its root class.
  const unstyled = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
    name: "UnstyledButton",
    classes: UnstyledButtonClasses,
    props: { theme, unstyled: props.unstyled, className: rootStyles.className }
  })("root", { focusable: true })

  const chevron = getStyles("chevron")
  const root = applyBox(unstyledButtonRoot(h, { component: props.component ?? "a" }), {
    ...rootStyles,
    className: unstyled.className
  }, {
    variant: props.variant,
    mod: [{ disabled, active, expanded: opened }, props.mod],
    box: props,
    theme,
    attrs: {
      "aria-expanded": withChildren ? String(opened) : undefined,
      "aria-controls": withChildren ? collapseId : undefined,
      href: props.href,
      id: props.id,
      ...props.attrs
    }
  })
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
          withChildren && props.rightSection === undefined
            ? AccordionChevron(h, { style: chevron.style as Html.Style }).class(chevron.className).attrs(chevron.attributes)
            : props.rightSection
        )
    )

  if (!withChildren) {
    return renderRootWith(props.onClick === undefined ? root : root.on("click", props.onClick), props.renderRoot)
  }

  const collapse = getStyles("collapse")
  return [
    NavLinkTrigger(h, {
      ...(key === undefined ? {} : { key }),
      props: { opened },
      onEmit: {
        Clicked: () => props.onClick,
        Toggled: ({ opened: next }) => props.onChange?.(next)
      },
      view: (trigger) => renderRootWith(trigger.root(root), props.renderRoot)
    }),
    Collapse(h, {
      ...(key === undefined ? {} : { key }),
      id: collapseId,
      expanded: opened,
      keepMounted: props.keepMounted,
      className: collapse.className,
      style: collapse.style as Html.Style,
      attrs: collapse.attributes,
      theme,
      children: styled(h.div, getStyles, "children").children(...flatten<Msg>(props.children))
    })
  ] as const
}
