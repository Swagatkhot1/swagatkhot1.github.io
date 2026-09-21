import { useEffect, useState } from "react";
import { ModeToggle } from "@/components/mode-toggle";
import { siteContent } from "@/data/site-content";
import { Icons, type IconProps } from "@/components/icons";
import { sections } from "@/lib/sections";
import { OPEN_EVENT, navigateToSection } from "@/lib/navigate";
import { cn } from "@/lib/utils";
import { ArrowUpRight, Mail } from "lucide-react";

const linkIcons: Record<string, (props: IconProps) => React.ReactNode> = {
  github: Icons.github,
  linkedin: Icons.linkedin,
};

/**
 * Mirrors the open section of the accordion in `HomePage`. Starts on the first
 * section to match what the page renders on the server, then follows the
 * page's announcements.
 */
function useOpenSection() {
  const [open, setOpen] = useState<string | null>(sections[0]?.id ?? null);

  useEffect(() => {
    // The two islands hydrate independently, so the page's first announcement
    // can land before this listener exists. A deep link is the one case where
    // the first open section is not the first section, and the hash says
    // which it is.
    const target = window.location.hash.slice(1);
    if (sections.some((section) => section.id === target)) setOpen(target);

    const onOpen = (event: Event) => {
      setOpen((event as CustomEvent<string | null>).detail);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, []);

  return open;
}

export default function Sidebar() {
  const { basics } = siteContent;
  const active = useOpenSection();
  const [firstName, ...rest] = basics.name.split(" ");
  const lastName = rest.join(" ");

  return (
    <>
      {/* Sticky rather than fixed: the rail travels with the centred shell in
          Layout.astro instead of anchoring itself to the viewport's left edge,
          while still holding position for the length of the page. */}
      <aside
        className={cn(
          "z-40 flex flex-col border-b border-border bg-background",
          "lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r",
        )}
      >
        <div className="flex flex-col gap-6 px-6 pt-10 pb-6 sm:px-8 lg:pt-12">
          <div>
            <a
              href="#top"
              className="font-serif text-3xl leading-[1.05] tracking-tight transition-opacity hover:opacity-75"
            >
              {firstName}
              {lastName && (
                <>
                  <br />
                  <span className="text-brand">{lastName}</span>
                </>
              )}
            </a>
          </div>

          {/* Stacked rather than inline: at rail width the two clauses always
              wrapped, leaving a hairline separator dangling at the line end. */}
          <div className="flex flex-col gap-1.5 font-mono text-label uppercase tracking-[0.16em] text-muted-foreground">
            <p className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="inline-flex size-1.5 rounded-full bg-brand"
              />
              Open to opportunities
            </p>
            <p className="pl-4">{basics.location}</p>
          </div>
        </div>

        <nav
          aria-label="Sections"
          className={cn(
            // Horizontal scrolling rail below `lg`, vertical index at and above.
            "scrollbar-none flex gap-x-5 overflow-x-auto px-6 pb-5 sm:px-8",
            "lg:min-h-0 lg:flex-1 lg:flex-col lg:gap-x-0 lg:overflow-y-auto lg:pb-2",
            // Centred in the space between the header and the social row.
            // `safe` matters because this scrolls: on a short viewport plain
            // centring would push the first sections above the scroll origin,
            // out of reach. Safe centring falls back to top-aligned instead.
            "lg:justify-center-safe",
          )}
        >
          {sections.map((section) => {
            const isActive = active === section.id;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                aria-current={isActive ? "true" : undefined}
                onClick={(event) => {
                  // The accordion opens the target and scrolls once it has
                  // swapped panels; a plain hash jump would land early.
                  event.preventDefault();
                  navigateToSection(section.id);
                }}
                className={cn(
                  "group flex shrink-0 items-center gap-3.5 rounded-md py-2.5 transition-colors lg:px-0",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "hidden font-mono text-label-sm tabular-nums transition-colors lg:inline",
                    isActive ? "text-brand" : "text-muted-foreground/70",
                  )}
                >
                  {section.index}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "hidden h-px transition-all duration-300 lg:block",
                    isActive
                      ? "w-9 bg-brand"
                      : "w-5 bg-border group-hover:w-9 group-hover:bg-muted-foreground",
                  )}
                />
                <span
                  className={cn(
                    "font-mono text-label-lg uppercase tracking-[0.14em] transition-colors",
                    isActive && "text-foreground",
                  )}
                >
                  {section.label}
                </span>
              </a>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-1 border-border px-6 pb-8 sm:px-8 lg:border-t lg:pt-5">
          {basics.links.map((link) => {
            const LinkIcon = linkIcons[link.label.toLowerCase()] ?? Icons.globe;
            return (
              <a
                key={link.url}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={link.label}
                className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <LinkIcon className="size-4" />
              </a>
            );
          })}
          <a
            href={`mailto:${basics.email}`}
            aria-label="Email"
            className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Mail className="size-4" />
          </a>
          <ModeToggle />
          {/* There is no Contact section any more, so this goes straight to mail. */}
          <a
            href={`mailto:${basics.email}`}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 font-mono text-label uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
          >
            Get in touch
            <ArrowUpRight className="size-3" />
          </a>
        </div>
      </aside>
    </>
  );
}
