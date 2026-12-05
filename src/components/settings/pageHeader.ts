import type { ReactNode } from 'react';

/** What a page of You sets in its bar: a title of its own, and the right side. */
export interface PageHeader {
  /** Left as the layout set it when absent. */
  title?: string;
  /** Edit or Done, Add; nothing when absent. */
  right?: ReactNode;
}

/**
 * How a page hands its bar to the route, which owns the navigator: the route
 * turns it into the screen's options (`pageHeaderOptions`), so the pages
 * themselves never touch the router and render in a test as they are.
 */
export type HeaderSlot = (header: PageHeader) => ReactNode;

/**
 * The option You's header reads for its right side. Not native-stack's own
 * `headerRight`: with a custom header, native-stack still mounts that one in
 * the hidden native bar, so every Edit and Add was drawn twice.
 */
const RIGHT_KEY = 'youHeaderRight';

/** A page's bar as stack screen options, for `<Stack.Screen options>`. */
export function pageHeaderOptions(header: PageHeader): { title?: string; [RIGHT_KEY]: ReactNode } {
  return {
    ...(header.title !== undefined ? { title: header.title } : {}),
    [RIGHT_KEY]: header.right ?? null,
  };
}

/** The right side a page set through `pageHeaderOptions`, for You's header. */
export function pageHeaderRight(options: object): ReactNode {
  return (options as { [RIGHT_KEY]?: ReactNode })[RIGHT_KEY] ?? null;
}
