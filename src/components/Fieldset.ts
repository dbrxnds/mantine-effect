/**
 * Fieldset — Mantine `Fieldset` on Effect UI.
 *
 * Upstream: `@mantine/core/components/Fieldset`. Same DOM
 * (`fieldset > [legend] children`), classes, data attributes and CSS
 * variables. Stateless: `.children(...)` lands after the legend, where
 * Mantine puts `children`. `disabled` is the native `fieldset` attribute,
 * which disables every control inside it.
 *
 *   Fieldset(h, { legend: "Personal information", variant: "filled" }).children(TextInput(h, { label: "Name" }))
 *
 * Declared divergences: Mantine's own bugs (4): Mantine leaks `radius` onto
 * the `<fieldset>` as a DOM attribute; the port only writes
 * `--fieldset-radius`.
 */
import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { FieldsetClasses } from "../core/classes.ts"
import {
  applyBox,
  type BoxProps,
  createStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, type MantineRadius } from "../core/units.ts"

export type FieldsetSelector = "root" | "legend"
export type FieldsetVariant = "default" | "filled" | "unstyled" | (string & {})

export interface FieldsetOptions<Msg> extends BoxProps, StylesApiProps<FieldsetSelector>, ThemeProps {
  readonly legend?: View.Input<Msg> | undefined
  readonly variant?: FieldsetVariant | undefined
  readonly radius?: MantineRadius | undefined
  readonly disabled?: boolean | undefined
  readonly name?: string | undefined
  readonly id?: string | undefined
}

export const fieldsetVars = (_: unknown, { radius }: { readonly radius?: MantineRadius | undefined }) => ({
  root: { "--fieldset-radius": radius === undefined ? undefined : getRadius(radius) }
})

export const Fieldset = <Msg>(h: Html.H<Msg>, options: FieldsetOptions<Msg> = {}) => {
  const props = useProps("Fieldset", { variant: "default" } as Partial<FieldsetOptions<Msg>>, options)
  const variant = props.variant ?? "default"
  const getStyles = createStyles<FieldsetSelector, typeof props>({
    name: "Fieldset",
    classes: FieldsetClasses,
    props,
    varsResolver: fieldsetVars
  })
  const legend = props.legend
  return applyBox(h.fieldset, getStyles("root", { variant }), {
    variant,
    mod: props.mod,
    box: props,
    theme: props.theme,
    attrs: { disabled: props.disabled ? "" : undefined, name: props.name, id: props.id }
  }).children(
    legend !== undefined && legend !== null && legend !== false && legend !== "" &&
      applyBox(h.legend, getStyles("legend", { variant })).children(legend)
  )
}
