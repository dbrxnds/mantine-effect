/**
 * Accordion — Mantine `Accordion` (with `Accordion.Item`, `Accordion.Control`,
 * `Accordion.Panel`, `Accordion.Chevron`) on Effect UI.
 *
 * Upstream: `@mantine/core/components/Accordion`. Same DOM
 * (`root > item > [itemTitle >] control > chevron label [icon]`,
 * `item > panel(Collapse) > content`), classes, data attributes, ids, ARIA and
 * CSS variables, so Mantine's CSS styles it unchanged. Like Mantine's, the
 * Accordion itself keeps no state: the caller owns the open items, single or
 * multiple, and each panel is a `Collapse` (its own height transition, see
 * Collapse.ts). The arrow keys, Home and End move focus between the controls
 * (`loop`), through Mantine's scoped keydown handler on the root
 * (`HandleScopedKeys`, from Tabs.ts).
 *
 *   Accordion(h, {
 *     value: model.open,                         // string | null
 *     onChange: (value) => Msg.ToggledFaq({ value }),
 *     variant: "separated",
 *     view: (accordion) => [
 *       accordion.item({ value: "shipping" }, (item) => [
 *         item.control({ icon }).children("Shipping"),
 *         item.panel().children("3 to 5 days.")
 *       ])
 *     ]
 *   })
 *
 *   // multiple: true takes and gives a ReadonlyArray<string>
 *
 * `item.control(…)` returns the label (`.children(…)` lands in
 * `mantine-Accordion-label`); `item.panel(…)` returns the content element.
 * Each panel's Collapse is a child component keyed by the Accordion's id and
 * the item's value, so two Accordions under one parent need a `key` or `id`.
 *
 * Declared divergences:
 * - Composition (rule 2): `Accordion.Item`/`Control`/`Panel` are the parts
 *   `accordion.item` and `item.control`/`item.panel`; a control's chained
 *   handlers land on its label, which is what `item.control` returns.
 * - Panels are Collapses: see Collapse.ts for `keepMountedMode: "activity"`.
 */
import { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { AccordionClasses, UnstyledButtonClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type GetStyles,
  type Mod,
  styled,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import type { MantineTheme } from "../core/theme.ts"
import { getRadius, type MantineRadius, rem } from "../core/units.ts"
import { Collapse } from "./Collapse.ts"
import { HandleScopedKeys } from "./Tabs.ts"

export type AccordionVariant = "default" | "contained" | "filled" | "separated" | (string & {})

export type AccordionSelector =
  | "root"
  | "content"
  | "item"
  | "panel"
  | "icon"
  | "chevron"
  | "label"
  | "itemTitle"
  | "control"

export type AccordionValue<Multiple extends boolean> = Multiple extends true ? ReadonlyArray<string>
  : string | null

export type AccordionHeadingOrder = 2 | 3 | 4 | 5 | 6

export type AccordionKeepMountedMode = "activity" | "display-none"

export interface AccordionItemOptions {
  readonly value: string
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly mod?: Mod | undefined
}

export interface AccordionControlOptions<Msg> {
  /** Replaces the accordion's chevron for this control. */
  readonly chevron?: View.Input<Msg> | undefined
  /** Shown on the side opposite the chevron. */
  readonly icon?: View.Input<Msg> | undefined
  /** Disables the control (natively). */
  readonly disabled?: boolean | undefined
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  readonly mod?: Mod | undefined
}

export interface AccordionPanelOptions {
  readonly className?: string | undefined
  readonly style?: Html.Style | undefined
  /** Overrides the accordion's `keepMounted` for this panel. */
  readonly keepMounted?: boolean | undefined
  readonly keepMountedMode?: AccordionKeepMountedMode | undefined
}

export interface AccordionOptions<Msg, Multiple extends boolean = false>
  extends BoxProps, StylesApiProps<AccordionSelector>, ThemeProps
{
  /** Several items can be open at once: `value` is then an array. */
  readonly multiple?: Multiple | undefined
  /** The open item(s). The caller owns it. */
  readonly value: AccordionValue<Multiple>
  /** Maps the value the user asked for to the caller's message. */
  readonly onChange?: ((value: AccordionValue<Multiple>) => NoInfer<Msg> | undefined) | undefined
  /** The items, drawn with `accordion.item`. */
  readonly view: (accordion: AccordionParts<Msg>) => View.Input<Msg>
  /** Names this Accordion's panels among its parent's children (and its id). */
  readonly key?: string | undefined
  readonly id?: string | undefined
  readonly variant?: AccordionVariant | undefined
  /** The arrow keys wrap from the last control to the first. Default `true`. */
  readonly loop?: boolean | undefined
  /** In ms. Default 200. */
  readonly transitionDuration?: number | undefined
  /** With a single value, clicking the open item doesn't close it. */
  readonly disableCollapse?: boolean | undefined
  readonly disableChevronRotation?: boolean | undefined
  readonly chevronPosition?: "left" | "right" | undefined
  readonly chevronSize?: number | string | undefined
  /** Size of the default chevron icon. Default 16. */
  readonly chevronIconSize?: number | string | undefined
  /** Replaces the default chevron; `null` for none. */
  readonly chevron?: View.Input<Msg> | undefined
  /** Wraps each control in an `h{order}` heading. */
  readonly order?: AccordionHeadingOrder | undefined
  readonly radius?: MantineRadius | undefined
  /** Keeps closed panels' content in the page. Default `true` (Collapse's). */
  readonly keepMounted?: boolean | undefined
  readonly keepMountedMode?: AccordionKeepMountedMode | undefined
}

const defaultProps: Partial<AccordionOptions<unknown, boolean>> = {
  multiple: false,
  loop: true,
  disableChevronRotation: false,
  disableCollapse: false,
  chevronPosition: "right",
  variant: "default",
  chevronSize: "auto",
  chevronIconSize: 16,
  keepMountedMode: "activity"
}

type Resolved<Msg, Multiple extends boolean> = AccordionOptions<Msg, Multiple> & {
  readonly theme: MantineTheme
  readonly variant: AccordionVariant
  readonly chevronPosition: "left" | "right"
}

export const accordionVars = (
  _theme: MantineTheme,
  props: Pick<AccordionOptions<unknown>, "transitionDuration" | "chevronSize" | "radius">
) => ({
  root: {
    "--accordion-transition-duration": props.transitionDuration === undefined
      ? undefined
      : `${props.transitionDuration}ms`,
    "--accordion-chevron-size": props.chevronSize === undefined ? undefined : rem(props.chevronSize),
    "--accordion-radius": props.radius === undefined ? undefined : getRadius(props.radius)
  }
})

/** Mantine's `Accordion.Chevron`. */
export const AccordionChevron = <Msg>(
  h: Html.H<Msg>,
  options: { readonly size?: number | string | undefined; readonly style?: Html.Style | undefined } = {}
) =>
  h.svg
    .attrs({ viewBox: "0 0 15 15", fill: "none", xmlns: "http://www.w3.org/2000/svg" })
    .style({ ...options.style, width: rem(options.size ?? 16), height: rem(options.size ?? 16), display: "block" })
    .children(
      h.path.attrs({
        d: "M3.13523 6.15803C3.3241 5.95657 3.64052 5.94637 3.84197 6.13523L7.5 9.56464L11.158 6.13523C11.3595 5.94637 11.6759 5.95657 11.8648 6.15803C12.0536 6.35949 12.0434 6.67591 11.842 6.86477L7.84197 10.6148C7.64964 10.7951 7.35036 10.7951 7.15803 10.6148L3.15803 6.86477C2.95657 6.67591 2.94637 6.35949 3.13523 6.15803Z",
        fill: "currentColor",
        "fill-rule": "evenodd",
        "clip-rule": "evenodd"
      })
    )

const PANEL_MARK = "data-mantine-accordion-panel"

const present = (input: unknown): boolean => input !== undefined && input !== null && input !== false && input !== ""

interface Context<Msg> {
  readonly h: Html.H<Msg>
  readonly props: Resolved<Msg, boolean>
  readonly getStyles: GetStyles<AccordionSelector>
  readonly uid: string
  readonly isActive: (value: string) => boolean
  readonly toggle: (value: string) => NoInfer<Msg> | undefined
}

const makeItemParts = <Msg>(ctx: Context<Msg>, value: string) => {
  const { h, props, getStyles, uid } = ctx
  const { theme, variant, chevronPosition } = props
  const active = ctx.isActive(value)
  const controlId = `${uid}-control-${value}`
  const regionId = `${uid}-panel-${value}`
  const panels: Array<AccordionPanelOptions> = []

  const control = (options: AccordionControlOptions<Msg> = {}) => {
    const controlStyles = getStyles("control", { variant, className: options.className, style: options.style })
    // Accordion.Control renders UnstyledButton with the control's classes.
    const unstyled = createStyles<"root", ThemeProps & StylesApiProps<"root"> & BoxProps>({
      name: "UnstyledButton",
      classes: UnstyledButtonClasses,
      props: { theme, unstyled: props.unstyled, className: controlStyles.className }
    })("root", { focusable: true })
    const disabled = options.disabled === true
    let button = applyBox(h.button, { ...controlStyles, className: unstyled.className }, {
      mod: ["accordion-control", { active, "chevron-position": chevronPosition, disabled }, options.mod],
      theme,
      attrs: {
        type: "button",
        "aria-expanded": active ? "true" : "false",
        "aria-controls": regionId,
        id: controlId
      }
    }).disabled(disabled)
    const message = disabled ? undefined : ctx.toggle(value)
    if (message !== undefined) button = button.on("click", message)
    const defaultChevron = props.chevron === null
      ? null
      : present(props.chevron)
      ? props.chevron
      : AccordionChevron(h, { size: props.chevronIconSize })
    const chevron = present(options.chevron) ? options.chevron : defaultChevron
    const label = styled(h.span, getStyles, "label")
    return label.forward((labelNode) => {
      const content = button.children(
        styled(h.span, getStyles, "chevron", {
          mod: { rotate: !props.disableChevronRotation && active, position: chevronPosition }
        }).children(chevron),
        labelNode,
        present(options.icon) &&
          styled(h.span, getStyles, "icon", { mod: { "chevron-position": chevronPosition } }).children(options.icon)
      )
      if (typeof props.order !== "number") return content
      const heading = h[`h${props.order}`] as typeof h.h2
      return styled(heading, getStyles, "itemTitle").children(content)
    })
  }

  // `item.panel` returns the content element, marked; `accordion.item` puts
  // each marked element into its Collapse once the item is built, since the
  // Collapse is a child component and `forward` only wraps elements.
  const panel = (options: AccordionPanelOptions = {}) => {
    const mark = String(panels.length)
    panels.push(options)
    return styled(h.div, getStyles, "content").attr(PANEL_MARK, mark)
  }

  const wrapPanel = (content: View.Element<Msg, never>, options: AccordionPanelOptions) => {
    const panelStyles = getStyles("panel", { className: options.className, style: options.style })
    const { [PANEL_MARK]: _mark, ...attrs } = content.attrs
    return Collapse(h, {
      key: `${uid}-${value}`,
      expanded: active,
      transitionDuration: props.transitionDuration ?? 200,
      className: panelStyles.className,
      style: panelStyles.style as Html.Style,
      id: regionId,
      attrs: { role: "region", "aria-labelledby": controlId, ...panelStyles.attributes },
      keepMounted: options.keepMounted ?? props.keepMounted,
      keepMountedMode: options.keepMountedMode ?? props.keepMountedMode,
      theme,
      children: { ...content, attrs } as unknown as View.Input<Msg>
    })
  }

  /** Replaces the marked content elements below `node` with their panels. */
  const placePanels = (node: View.Node<Msg, never>): View.Node<Msg, never> => {
    if (node._tag !== "Element") return node
    const mark = node.attrs[PANEL_MARK]
    if (mark !== undefined) return wrapPanel(node, panels[Number(mark)] ?? {}) as unknown as View.Node<Msg, never>
    let changed = false
    const children = node.children.map((child) => {
      const next = placePanels(child)
      changed ||= next !== child
      return next
    })
    return changed ? { ...node, children } : node
  }

  return { value, active, control, panel, placePanels }
}

/** What `accordion.item`'s view gets: Mantine's `Accordion.Control` and `Accordion.Panel`. */
export type AccordionItemParts<Msg> = ReturnType<typeof makeItemParts<Msg>>

const makeParts = <Msg>(ctx: Context<Msg>) => {
  const item = (options: AccordionItemOptions, view: (item: AccordionItemParts<Msg>) => View.Input<Msg>) => {
    const parts = makeItemParts(ctx, options.value)
    return applyBox(
      ctx.h.div,
      ctx.getStyles("item", { variant: ctx.props.variant, className: options.className, style: options.style }),
      { mod: [{ active: ctx.isActive(options.value) }, options.mod], theme: ctx.props.theme }
    )
      .forward((node) => parts.placePanels(View.build(node, [])) as View.Element<Msg, never>)
      .children(view(parts))
  }
  return { item, isItemActive: ctx.isActive }
}

/** What `view` gets: `item(options, view)`, Mantine's `Accordion.Item`. */
export type AccordionParts<Msg> = ReturnType<typeof makeParts<Msg>>

export const Accordion = <Msg, Multiple extends boolean = false>(
  h: Html.H<Msg>,
  options: AccordionOptions<Msg, Multiple>
) => {
  const props = useProps(
    "Accordion",
    defaultProps as Partial<AccordionOptions<Msg, Multiple>>,
    options
  ) as Resolved<Msg, Multiple>
  const getStyles = createStyles<AccordionSelector, typeof props>({
    name: "Accordion",
    classes: AccordionClasses,
    props,
    varsResolver: accordionVars
  })
  const raw = props.value as string | null | ReadonlyArray<string>
  const uid = props.id ?? h.id("mantine-Accordion", props.key)
  const onChange = props.onChange as ((value: string | null | ReadonlyArray<string>) => NoInfer<Msg> | undefined) | undefined
  const isActive = (item: string) => Array.isArray(raw) ? raw.includes(item) : item === raw
  // Mantine's handleItemChange.
  const toggle = (item: string): Msg | undefined => {
    if (!Array.isArray(raw) && props.disableCollapse === true && item === raw) return undefined
    const next = Array.isArray(raw)
      ? raw.includes(item) ? raw.filter((selected) => selected !== item) : [...raw, item]
      : item === raw
      ? null
      : item
    return onChange?.(next)
  }
  const ctx: Context<Msg> = { h, props: props as Resolved<Msg, boolean>, getStyles, uid, isActive, toggle }
  return applyBox(h.div, getStyles("root"), {
    variant: props.variant,
    mod: props.mod,
    box: props,
    theme: props.theme,
    attrs: { id: uid, "data-accordion": "true" }
  })
    .onMount(HandleScopedKeys({
      siblingSelector: "[data-accordion-control]",
      parentSelector: "[data-accordion]",
      activateOnFocus: false,
      loop: props.loop !== false,
      orientation: "vertical",
      dir: "rtl"
    }))
    .children(props.view(makeParts(ctx)))
}
