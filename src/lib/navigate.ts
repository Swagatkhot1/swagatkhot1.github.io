/**
 * The sidebar rail and the home page are separate React islands, so they talk
 * through window events rather than a shared parent.
 *
 * Rail → page: a rail click asks the accordion to open that section. Plain
 * `#hash` navigation would not do: the browser jumps to the target before the
 * open section above it has collapsed, so it lands the reader in the wrong
 * place.
 *
 * Page → rail: the accordion reports which section is open, so the rail can
 * highlight it. Scroll position would be the wrong signal here — with one
 * section open at a time, "where the reader is" is simply that section.
 */
export const NAVIGATE_EVENT = "portfolio:navigate";
export const OPEN_EVENT = "portfolio:open";

export function navigateToSection(id: string) {
  window.dispatchEvent(new CustomEvent<string>(NAVIGATE_EVENT, { detail: id }));
}

export function announceOpenSection(id: string | null) {
  window.dispatchEvent(
    new CustomEvent<string | null>(OPEN_EVENT, { detail: id }),
  );
}
