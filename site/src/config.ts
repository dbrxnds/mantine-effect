declare const __MANTINE_VERSION__: string
declare const __PORT_VERSION__: string

/** The Mantine version the port follows: the installed `@mantine/core`, injected by the Vite config. */
export const MANTINE_VERSION: string = __MANTINE_VERSION__
/** This package's version, which follows Mantine's release for release. */
export const PORT_VERSION: string = __PORT_VERSION__

export const REPOSITORY = "https://github.com/dbrxnds/mantine-effect"
export const DOCS_URL = "https://dbrxnds.github.io/mantine-effect"
export const sourceHref = (file: string) => `${REPOSITORY}/blob/main/${file}`
export const mantineHref = (path: string) => `https://mantine.dev/${path.replace(/^\/+/, "")}`
/** GitHub's editor for a docs page: mantine.dev's "Edit this page". */
export const editHref = (path: string) => `${REPOSITORY}/edit/main/site/content/${path}.md`
