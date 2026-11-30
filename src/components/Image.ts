/**
 * Image — Mantine `Image` on Effect UI: an `<img>` with radius, object-fit and
 * a fallback source.
 *
 * Upstream: `@mantine/core/components/Image`. Same DOM, classes, data
 * attributes and CSS variables. Image takes no children.
 *
 *   Image(h, { src: url, alt: "Norway", radius: "md", h: 200, fallbackSrc: placeholder })
 *
 * Mantine keeps whether the image failed to load in React state: it starts
 * failed when `src` is missing, resets when `src` changes, and once failed
 * renders `fallbackSrc` with `data-fallback`. That's interaction state the
 * caller would never store, so with both `src` and `fallbackSrc` the image
 * is a small component, `ImageFrame`, whose Model remembers the `src` that
 * failed. Without `fallbackSrc` a failure changes nothing Mantine renders, so
 * the image stays a plain `<img>` builder; without `src` the fallback shows
 * at once. `onError` sends the caller's message on every load error, as
 * Mantine's.
 *
 * `Image` returns the `<img>` builder, or the frame's node when it is
 * stateful (`src` and `fallbackSrc`). Two stateful images under one parent
 * need different `key`s; the key defaults to `src`.
 *
 * Declared divergences: none.
 */
import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { ImageClasses } from "../core/classes.ts"
import {
  applyBox,
  type ApplyBoxOptions,
  type BoxProps,
  createStyles,
  type ResolvedStyles,
  type StylesApiProps,
  type ThemeProps,
  useProps
} from "../core/styles.ts"
import { getRadius, type MantineRadius } from "../core/units.ts"

export type ImageSelector = "root"

export interface ImageOptions<Msg> extends BoxProps, StylesApiProps<ImageSelector>, ThemeProps {
  readonly src?: string | undefined
  readonly alt?: string | undefined
  /** Shown when `src` is missing or fails to load. */
  readonly fallbackSrc?: string | undefined
  readonly radius?: MantineRadius | undefined
  /** `object-fit`. Mantine's CSS defaults to `cover`. */
  readonly fit?: "contain" | "cover" | "fill" | "none" | "scale-down" | (string & {}) | undefined
  /** The message sent when the image fails to load. */
  readonly onError?: NoInfer<Msg> | undefined
  /** Names a stateful image (`src` and `fallbackSrc`) among its parent's images. Defaults to `src`. */
  readonly key?: string | undefined
  readonly variant?: string | undefined
}

export const imageVars = (_theme: unknown, { radius, fit }: ImageOptions<unknown>) => ({
  root: {
    "--image-radius": radius === undefined ? undefined : getRadius(radius),
    "--image-object-fit": fit
  }
})

const ElementData = Schema.Struct({
  className: Schema.String,
  style: Schema.Record(Schema.String, Schema.String),
  attributes: Schema.Record(Schema.String, Schema.String)
})
type ElementData = typeof ElementData.Type

const defined = (record: Readonly<Record<string, unknown>>): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(record)) {
    if (value !== undefined && value !== null && value !== false) out[key] = String(value)
  }
  return out
}

/** What `applyBox` writes on an element, as data a component's props can carry. */
const elementData = (styles: ResolvedStyles, options: ApplyBoxOptions): ElementData => {
  const out = { className: "", style: {} as Record<string, string>, attributes: {} as Record<string, string> }
  const recorder = {
    class: (className: string) => ((out.className = className), recorder),
    style: (style: Html.Style) => ((out.style = defined(style as Record<string, unknown>)), recorder),
    attrs: (attributes: Record<string, unknown>) => ((out.attributes = defined(attributes)), recorder)
  }
  applyBox(recorder, styles, options)
  return out
}

export const ImageFrameProps = Schema.Struct({
  src: Schema.String,
  fallbackSrc: Schema.String,
  /** The `<img>` with `src`, as `applyBox` writes it. */
  image: ElementData,
  /** The `<img>` with `fallbackSrc` (`data-fallback`). */
  fallback: ElementData
})

export const ImageFrameModel = Schema.Struct({
  /** The `src` that failed to load, if the current one did. */
  failedSrc: Schema.NullOr(Schema.String)
})

export const ImageFrameMessage = UiSchema.TaggedEnum({
  FailedLoadingImage: { src: Schema.String },
  FailedLoadingFallback: {}
})

export const ImageFrameEvents = UiSchema.TaggedEnum({
  /** The image or its fallback failed to load (Mantine's `onError`). */
  FailedLoading: {}
})

/** The stateful `<img>`: renders `fallbackSrc` once `src` failed. Use `Image`. */
export const ImageFrame = Html.component({
  name: "Image",
  props: ImageFrameProps,
  model: ImageFrameModel,
  message: ImageFrameMessage,
  events: ImageFrameEvents,
  restore: false
}).make({
  init: () => ({ failedSrc: null }),
  update: {
    FailedLoadingImage: ($, { src }) => $.evolve({ failedSrc: src }).emit(ImageFrameEvents.FailedLoading()),
    FailedLoadingFallback: ($) => $.emit(ImageFrameEvents.FailedLoading())
  },
  view: (h, model) => {
    const props = h.props
    // Mantine resets its error state when `src` changes.
    const failed = model.failedSrc === props.src
    const element = failed ? props.fallback : props.image
    return h.img
      .class(element.className)
      .style(element.style as Html.Style)
      .attrs({ ...element.attributes, src: failed ? props.fallbackSrc : props.src })
      .on(
        "error",
        failed ? ImageFrameMessage.FailedLoadingFallback() : ImageFrameMessage.FailedLoadingImage({ src: props.src })
      )
  }
})

export const Image = <Msg>(h: Html.H<Msg>, options: ImageOptions<Msg> = {}) => {
  const props = useProps("Image", null, options)
  const getStyles = createStyles<ImageSelector, typeof props>({
    name: "Image",
    classes: ImageClasses,
    props,
    varsResolver: imageVars
  })
  const withSrc = props.src !== undefined && props.src !== ""
  const withFallback = props.fallbackSrc !== undefined && props.fallbackSrc !== ""
  const box = (fallback: boolean): ApplyBoxOptions => ({
    variant: props.variant,
    mod: fallback ? ["fallback", props.mod] : props.mod,
    box: props,
    theme: props.theme,
    attrs: { alt: props.alt }
  })
  if (withSrc && withFallback) {
    return ImageFrame(h, {
      key: props.key ?? props.src!,
      props: {
        src: props.src!,
        fallbackSrc: props.fallbackSrc!,
        image: elementData(getStyles("root"), box(false)),
        fallback: elementData(getStyles("root"), box(true))
      },
      onEmit: { FailedLoading: () => props.onError }
    })
  }
  // Without `src` Mantine starts failed: the fallback shows at once.
  const fallback = !withSrc && withFallback
  const root = applyBox(h.img, getStyles("root"), box(fallback)).attr(
    "src",
    fallback ? props.fallbackSrc : props.src
  )
  return props.onError === undefined ? root : root.on("error", props.onError)
}
