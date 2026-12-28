import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "motion/react";
import BlurFade from "@/components/magicui/blur-fade";
import { siteContent } from "@/data/site-content";
import {
  Timeline,
  TimelineItem,
  TimelineConnectItem,
} from "@/components/timeline";
import { sectionIndex, sections } from "@/lib/sections";
import { NAVIGATE_EVENT, announceOpenSection } from "@/lib/navigate";
import { withBase } from "@/lib/base";
import { cn } from "@/lib/utils";
import { ArrowUpRight, ChevronDown, Expand, X } from "lucide-react";

const BLUR_FADE_DELAY = 0.05;

/**
 * Dwell before a hovered heading takes over as the open section. Collapsed
 * headings stack close together, so without it a pointer merely crossing the
 * page on its way somewhere flips several sections open in succession.
 */
const HOVER_OPEN_MS = 100;

/** Panel height transition; the scroll anchor below runs for as long. */
const COLLAPSE_MS = 450;

/**
 * Last pointer position seen by any section. Chromium re-dispatches pointer
 * events under a *stationary* cursor whenever the page scrolls or reflows
 * beneath it — which is exactly what happens when one section collapses and
 * another opens. Only a pointer that has actually moved counts as hovering.
 */
const pointer = { x: NaN, y: NaN };

function pointerMoved(event: React.PointerEvent): boolean {
  const moved = event.clientX !== pointer.x || event.clientY !== pointer.y;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  return moved;
}

/**
 * Keeps `el` at its current viewport position while the sections above it
 * change height, by scrolling the page in step with the transition. Without
 * this, opening a heading lower down collapses the one above it and yanks the
 * heading just hovered (or tapped) up the screen, out from under the pointer.
 * Returns a cancel function; the hold also gives up as soon as the reader
 * scrolls on their own.
 */
function holdInPlace(el: HTMLElement, ms: number): () => void {
  const top = el.getBoundingClientRect().top;
  const start = performance.now();
  let frame = 0;

  const stop = () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchmove", stop);
  };

  const step = () => {
    const delta = el.getBoundingClientRect().top - top;
    if (Math.abs(delta) > 0.5) {
      window.scrollBy({ top: delta, behavior: "instant" });
    }
    if (performance.now() - start < ms) {
      frame = requestAnimationFrame(step);
    } else {
      stop();
    }
  };

  window.addEventListener("wheel", stop, { passive: true });
  window.addEventListener("touchmove", stop, { passive: true });
  frame = requestAnimationFrame(step);
  return stop;
}

/**
 * Height collapse that measures its children. CSS `0fr`→`1fr` transitions and
 * Motion's `height: "auto"` both failed to open panels in Chromium here, so
 * we animate between `0` and the observed pixel height instead.
 */
function Collapsible({
  id,
  open,
  animate = true,
  className,
  children,
}: {
  id?: string;
  open: boolean;
  /** Off for one render to switch panels without the transition. */
  animate?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;

    // Rounded up: `scrollHeight` is an integer, so fractional content heights
    // lose their last sub-pixel row to the `overflow-hidden` above.
    const measure = () =>
      setHeight(Math.ceil(el.getBoundingClientRect().height));
    measure();

    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      id={id}
      // `inert` rather than `aria-hidden`: the collapsed copy is clipped but
      // still laid out, so without it the links and buttons inside stay in the
      // tab order and focus disappears into a section nobody can see.
      inert={!open}
      className={cn("overflow-hidden", className)}
      style={{
        height: open ? height : 0,
        transition:
          shouldReduceMotion || !animate
            ? undefined
            : `height ${COLLAPSE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
      }}
    >
      {/* `flow-root` establishes a block formatting context. Without it the
          child's top margin collapses straight through this wrapper, so it
          lands outside the box `scrollHeight` reports and the panel opens
          that many pixels short — clipping the end of every section. */}
      <div ref={contentRef} className="flow-root">
        {children}
      </div>
    </div>
  );
}

const {
  about,
  experience,
  projects,
  education,
  skills,
  awards,
  certifications,
} = siteContent;

type Metric = { value: string; label: string };

/** How many project cards show before the "View more" toggle. */
const VISIBLE_PROJECTS = 4;

/* -------------------------------------------------------------------------- */
/*  Shared editorial primitives                                               */
/* -------------------------------------------------------------------------- */

/**
 * Numbered eyebrow + serif title, doubling as the disclosure control for its
 * section.
 *
 * The button sits inside the `h2` rather than around it: a heading is flow
 * content and is not valid inside a button, and this is the shape assistive
 * tech expects of an accordion — the heading keeps the document outline while
 * the button carries the expanded state.
 */
function SectionHeading({
  id,
  title,
  open,
  onToggle,
}: {
  id: string;
  title: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <h2>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={onToggle}
        className="group flex w-full cursor-pointer items-baseline gap-4 py-6 text-left sm:py-7"
      >
        <span className="font-mono text-label tabular-nums tracking-[0.2em] text-brand">
          {sectionIndex(id)}
        </span>
        <span
          className={cn(
            "font-serif text-[1.85rem] leading-none tracking-tight transition-colors sm:text-[2.15rem]",
            open ? "text-foreground" : "text-foreground/70 group-hover:text-foreground",
          )}
        >
          {title}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "ml-auto size-4 shrink-0 self-center transition-transform duration-300 motion-reduce:transition-none",
            open ? "rotate-180 text-brand" : "text-muted-foreground/60",
          )}
        />
      </button>
    </h2>
  );
}

/**
 * One section is open at a time. Moving the pointer onto another heading hands
 * the open slot to it; clicking or tapping a heading toggles it. The open
 * state itself lives in `HomePage`, which is what makes it exclusive.
 *
 * Hovering is deliberately pointer-only. Opening on focus as well would mean
 * tabbing through the page inflates every section in turn, and keyboard users
 * already have Enter and Space on a real button.
 *
 * Panel height is measured and animated via `Collapsible` — see that helper
 * for why CSS `fr` tracks and Motion's `height: "auto"` were not enough.
 */
function Section({
  id,
  title,
  open,
  animate,
  onHover,
  onToggle,
  children,
  delay = 0,
}: {
  id: string;
  title: string;
  open: boolean;
  animate: boolean;
  onHover: (id: string, el: HTMLElement) => void;
  onToggle: (id: string, el: HTMLElement) => void;
  children: React.ReactNode;
  delay?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const hoverTimer = useRef<number | null>(null);
  // Set when a click puts the section away with the pointer still over it, so
  // the next nudge of the mouse does not hover it straight back open. Cleared
  // once the pointer leaves.
  const hoverSuppressed = useRef(false);

  const cancelHover = () => {
    if (hoverTimer.current !== null) {
      window.clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  };

  useEffect(() => cancelHover, []);

  return (
    <section
      id={id}
      ref={ref}
      className="scroll-mt-20 border-t border-border last:border-b"
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        if (!pointerMoved(event)) return;
        if (open || hoverSuppressed.current || hoverTimer.current !== null) {
          return;
        }
        hoverTimer.current = window.setTimeout(() => {
          hoverTimer.current = null;
          if (ref.current) onHover(id, ref.current);
        }, HOVER_OPEN_MS);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        cancelHover();
        hoverSuppressed.current = false;
      }}
    >
      <BlurFade inView delay={delay}>
        <SectionHeading
          id={id}
          title={title}
          open={open}
          onToggle={() => {
            cancelHover();
            if (open) hoverSuppressed.current = true;
            if (ref.current) onToggle(id, ref.current);
          }}
        />
      </BlurFade>

      <Collapsible id={`${id}-panel`} open={open} animate={animate}>
        <div className="pb-10 pt-1 sm:pb-12 sm:pt-2">{children}</div>
      </Collapsible>
    </section>
  );
}

/**
 * Owns which section is open. About starts open so a first visit lands on
 * something rather than a bare index; from there the pointer, a tap, or the
 * sidebar rail moves the open slot around.
 */
function useOpenSection() {
  const [openId, setOpenId] = useState<string | null>(
    sections[0]?.id ?? null,
  );
  // One render without the height transition, for rail navigation: the panels
  // swap in place and then the page scrolls to the target, rather than the two
  // motions fighting each other.
  const [animate, setAnimate] = useState(true);
  const [scrollTo, setScrollTo] = useState<{
    id: string;
    behavior: ScrollBehavior;
  } | null>(null);
  const hold = useRef<(() => void) | null>(null);

  const releaseHold = () => {
    hold.current?.();
    hold.current = null;
  };

  /** Open `id` (or close everything) while keeping `anchor` where it is. */
  const open = useCallback((id: string | null, anchor?: HTMLElement) => {
    releaseHold();
    if (anchor) hold.current = holdInPlace(anchor, COLLAPSE_MS + 100);
    setOpenId(id);
  }, []);

  const jumpTo = useCallback((id: string, behavior: ScrollBehavior) => {
    if (!sections.some((section) => section.id === id)) return;
    releaseHold();
    setAnimate(false);
    setOpenId(id);
    setScrollTo({ id, behavior });
  }, []);

  useEffect(() => {
    const onNavigate = (event: Event) => {
      jumpTo((event as CustomEvent<string>).detail, "smooth");
    };
    // A hash edited by hand still deep-links; the rail itself bypasses the
    // hash (see `navigateToSection`).
    const onHash = () => jumpTo(window.location.hash.slice(1), "instant");

    onHash();
    window.addEventListener(NAVIGATE_EVENT, onNavigate);
    window.addEventListener("hashchange", onHash);
    return () => {
      window.removeEventListener(NAVIGATE_EVENT, onNavigate);
      window.removeEventListener("hashchange", onHash);
      releaseHold();
    };
  }, [jumpTo]);

  // The rail highlights whatever is open (see `announceOpenSection`).
  useEffect(() => announceOpenSection(openId), [openId]);

  // Runs after the panels have swapped, so the target is at its final height.
  useEffect(() => {
    if (!scrollTo) return;
    document
      .getElementById(scrollTo.id)
      ?.scrollIntoView({ block: "start", behavior: scrollTo.behavior });
    if (window.location.hash !== `#${scrollTo.id}`) {
      history.replaceState(null, "", `#${scrollTo.id}`);
    }
    setScrollTo(null);
    setAnimate(true);
  }, [scrollTo]);

  return {
    openId,
    animate,
    onHover: (id: string, el: HTMLElement) => open(id, el),
    onToggle: (id: string, el: HTMLElement) =>
      open(openId === id ? null : id, el),
  };
}

/** Headline numbers set as display type, framed by hairlines. */
function Metrics({ metrics }: { metrics: Metric[] }) {
  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-4 border-y border-border py-4">
      {metrics.map((metric) => (
        <div key={metric.label} className="flex flex-col-reverse gap-1">
          <dt className="font-mono text-label uppercase tracking-[0.14em] text-muted-foreground">
            {metric.label}
          </dt>
          <dd className="font-serif text-2xl leading-none tracking-tight text-brand">
            {metric.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Bullets with a hairline dash marker instead of a disc. */
function Bullets({ items }: { items: readonly string[] }) {
  // Font-size lives on the list so `max-w-measure` (an em value) resolves
  // against the bullet copy rather than the inherited body size.
  return (
    <ul className="max-w-measure space-y-2.5 text-[0.95rem]">
      {items.map((item) => (
        <li
          key={item}
          className="relative pl-6 leading-relaxed text-muted-foreground"
        >
          <span
            aria-hidden="true"
            className="absolute left-0 top-[0.72em] h-px w-3.5 bg-border"
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-border px-2.5 py-1 font-mono text-label uppercase tracking-[0.12em] text-muted-foreground">
      {children}
    </span>
  );
}

/**
 * Chevron that opens a row's details. The header around it is the real click
 * target; this is the control assistive tech sees, so it carries the state.
 */
function RowToggle({
  open,
  panelId,
  label,
  onToggle,
}: {
  open: boolean;
  panelId: string;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={panelId}
      aria-label={open ? `Hide details for ${label}` : `Show details for ${label}`}
      onClick={(event) => {
        // The header already toggles; a second toggle from the bubbled click
        // would cancel it out.
        event.stopPropagation();
        onToggle();
      }}
      className="mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors group-hover/row:border-foreground/25 group-hover/row:text-foreground"
    >
      <ChevronDown
        aria-hidden="true"
        className={cn(
          "size-3.5 transition-transform duration-300 motion-reduce:transition-none",
          open && "rotate-180 text-brand",
        )}
      />
    </button>
  );
}

/** Stable DOM id for a row's panel, from its title. */
function panelIdFor(...parts: string[]) {
  return parts.join("-").replace(/\W+/g, "-").toLowerCase();
}

/* -------------------------------------------------------------------------- */
/*  Lightbox                                                                  */
/* -------------------------------------------------------------------------- */

type Shot = { src: string; alt: string; fit?: "cover" | "contain" };

/**
 * Cards crop their stills to keep the grid even, so the full frame needs
 * somewhere to go. Any thumbnail can hand an image to this overlay.
 */
const LightboxContext = createContext<(image: Shot) => void>(() => {});

function useLightbox() {
  return useContext(LightboxContext);
}

function Lightbox({ image, onClose }: { image: Shot; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);

    // The page behind must not scroll under the overlay.
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  // Cards carry a hover transform, which would make a `fixed` child position
  // against the card instead of the viewport — so this mounts on the body.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={image.alt}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-4 backdrop-blur-sm sm:p-10"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close image"
        className="absolute right-4 top-4 inline-flex size-10 items-center justify-center rounded-full border border-border bg-card/80 text-muted-foreground transition-colors hover:text-foreground"
      >
        <X className="size-4" />
      </button>

      <figure
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-full max-w-5xl flex-col items-center gap-4"
      >
        <img
          src={withBase(image.src)}
          alt={image.alt}
          className="min-h-0 max-w-full rounded-lg border border-border object-contain"
        />
        <figcaption className="max-w-measure text-center text-[0.9rem] leading-relaxed text-muted-foreground">
          {image.alt}
        </figcaption>
      </figure>
    </div>,
    document.body,
  );
}

/** Thumbnail that opens the full frame in the lightbox. */
function Thumbnail({
  image,
  className,
  imageClassName,
}: {
  image: Shot;
  className?: string;
  imageClassName?: string;
}) {
  const open = useLightbox();

  return (
    <button
      type="button"
      onClick={() => open(image)}
      aria-label={`View full image: ${image.alt}`}
      className={cn(
        "group/shot relative block overflow-hidden bg-muted/30",
        className,
      )}
    >
      <img
        src={withBase(image.src)}
        alt={image.alt}
        loading="lazy"
        className={cn(
          "size-full transition-transform duration-300 group-hover/shot:scale-[1.02]",
          image.fit === "contain" ? "object-contain" : "object-cover",
          imageClassName,
        )}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 right-2 inline-flex size-7 items-center justify-center rounded-full border border-border bg-card/85 text-muted-foreground opacity-0 transition-opacity duration-200 group-hover/shot:opacity-100"
      >
        <Expand className="size-3" />
      </span>
    </button>
  );
}

function ImageGallery({ images }: { images: Shot[] }) {
  return (
    <div
      className={cn(
        "grid gap-3",
        images.length > 1 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1",
      )}
    >
      {images.map((image) => (
        <Thumbnail
          key={image.src}
          image={image}
          className={cn(
            "w-full rounded-md border border-border",
            images.length > 1 ? "h-36" : "h-56 sm:h-72",
          )}
        />
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  About                                                                     */
/* -------------------------------------------------------------------------- */

/** Picks `emphasis` out of the lede without dangerous HTML injection. */
function Lede({ text, emphasis }: { text: string; emphasis?: string }) {
  const at = emphasis ? text.indexOf(emphasis) : -1;
  const className =
    "text-pretty font-serif text-[1.65rem] leading-[1.35] tracking-tight text-foreground sm:text-3xl sm:leading-[1.28]";

  const body =
    at === -1 ? (
      text
    ) : (
      <>
        {text.slice(0, at)}
        <em className="not-italic font-normal text-brand">{emphasis}</em>
        {text.slice(at + emphasis!.length)}
      </>
    );

  return (
    <p className={cn("relative max-w-[22em] pl-5 sm:pl-6", className)}>
      <span
        aria-hidden="true"
        className="absolute top-2 bottom-2 left-0 w-px bg-brand"
      />
      {body}
    </p>
  );
}

/** Lede, then current-work as ruled rows, then off-hours as a closing line. */
function About() {
  return (
    <div className="flex flex-col gap-10">
      <Lede text={about.lede} emphasis={about.ledeEmphasis} />

      {about.blocks.length > 0 && (
        <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-3">
          {about.blocks.map((block) => (
            <article
              key={block.label}
              className="flex flex-col gap-2 border-t border-border py-5"
            >
              <p className="font-mono text-label uppercase tracking-[0.16em] text-muted-foreground">
                {block.label}
              </p>
              {block.lead && (
                <h3 className="font-serif text-2xl leading-tight tracking-tight">
                  {block.lead}
                </h3>
              )}
              <p className="text-[0.95rem] leading-relaxed text-foreground/75">
                {block.text}
              </p>
            </article>
          ))}
        </div>
      )}

      {about.interests.length > 0 && (
        <div className="border-t border-border pt-5">
          <p className="font-mono text-label uppercase tracking-[0.16em] text-muted-foreground">
            {about.interestsLabel}
          </p>
          <p className="mt-3 font-serif text-xl leading-relaxed tracking-tight text-foreground/80">
            {about.interests.map((interest, index) => (
              <span key={interest}>
                {index > 0 && (
                  <span aria-hidden="true" className="mx-2.5 text-border">
                    &middot;
                  </span>
                )}
                {interest}
              </span>
            ))}
          </p>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Experience timeline                                                       */
/* -------------------------------------------------------------------------- */

type TimelineEntry = (typeof experience)[number];

function EntryTimeline({ entries }: { entries: readonly TimelineEntry[] }) {
  return (
    <Timeline className="p-0 [--timeline-gap:2rem]">
      {entries.map((entry, index) => (
        <EntryRow
          key={`${entry.org}-${entry.role}`}
          entry={entry}
          index={index}
        />
      ))}
    </Timeline>
  );
}

/**
 * Rows show only their header until clicked. Click, not hover: the section
 * around them already opens on hover, and a second hover layer inside it made
 * the timeline twitch as the pointer travelled down it.
 */
function EntryRow({ entry, index }: { entry: TimelineEntry; index: number }) {
  const isCurrent = /present/i.test(entry.end);
  const isIncoming = !entry.start;
  // A role that has not started has nothing to say yet, so its row is a plain
  // header rather than a disclosure that opens onto an empty panel.
  const hasDetails =
    entry.bullets.length > 0 ||
    (entry.metrics?.length ?? 0) > 0 ||
    (entry.images?.length ?? 0) > 0;
  const [open, setOpen] = useState(false);
  const panelId = panelIdFor(entry.org, entry.role);

  return (
    <TimelineItem className="flex w-full items-start gap-5">
      <TimelineConnectItem className="flex items-start justify-center">
        {"logo" in entry && entry.logo ? (
          <img
            src={withBase(entry.logo)}
            alt={entry.logoAlt ?? `${entry.org} logo`}
            className="z-10 size-11 shrink-0 flex-none overflow-hidden rounded-full border border-border bg-white object-contain p-1.5 ring-4 ring-background"
          />
        ) : (
          <div
            aria-hidden="true"
            className="z-10 flex size-11 shrink-0 flex-none items-center justify-center rounded-full border border-border bg-card font-serif text-lg leading-none text-muted-foreground ring-4 ring-background"
          >
            {entry.org.charAt(0)}
          </div>
        )}
      </TimelineConnectItem>

      <BlurFade
        inView
        delay={BLUR_FADE_DELAY * index}
        className="min-w-0 flex-1 pb-2"
      >
        <article className="flex flex-col">
          {/* The whole header is the click target; the chevron is the control
              assistive tech sees, and the org link stops the click so it
              still opens the site rather than the row. */}
          <header
            onClick={hasDetails ? () => setOpen((was) => !was) : undefined}
            className={cn(
              "group/row flex items-start gap-4",
              hasDetails && "cursor-pointer",
            )}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {entry.start && (
                <time className="font-mono text-label uppercase tracking-[0.14em] text-muted-foreground">
                  {entry.start} — {entry.end}
                </time>
              )}
              {(isCurrent || isIncoming) && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 px-2 py-0.5 font-mono text-label-sm uppercase tracking-[0.14em] text-brand">
                  <span className="size-1 rounded-full bg-brand" />
                  {isIncoming ? entry.end : "Current"}
                </span>
              )}
            </div>

            <div className="min-w-0">
              {entry.url ? (
                <a
                  href={entry.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(event) => event.stopPropagation()}
                  className="group inline-flex w-fit items-center gap-1.5 font-serif text-2xl leading-tight tracking-tight decoration-border underline-offset-[6px] hover:underline"
                >
                  {entry.org}
                  <ArrowUpRight className="size-3.5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </a>
              ) : (
                <h3 className="font-serif text-2xl leading-tight tracking-tight">
                  {entry.org}
                </h3>
              )}

              <p className="mt-1.5 text-[0.95rem] text-foreground/75">
                {entry.role}
                {"location" in entry && entry.location && (
                  <span className="text-muted-foreground">
                    {" · "}
                    {entry.location}
                  </span>
                )}
              </p>
            </div>
            </div>

            {hasDetails && (
              <RowToggle
                open={open}
                panelId={panelId}
                label={entry.org}
                onToggle={() => setOpen((was) => !was)}
              />
            )}
          </header>

          {hasDetails && (
            <Collapsible id={panelId} open={open}>
              <div className="flex flex-col gap-4 pt-5">
                {entry.metrics && entry.metrics.length > 0 && (
                  <Metrics metrics={entry.metrics} />
                )}
                <Bullets items={entry.bullets} />
                {entry.images && entry.images.length > 0 && (
                  <ImageGallery images={entry.images} />
                )}
              </div>
            </Collapsible>
          )}
        </article>
      </BlurFade>
    </TimelineItem>
  );
}

/* -------------------------------------------------------------------------- */
/*  Projects                                                                  */
/* -------------------------------------------------------------------------- */

function ProjectLinks({ project }: { project: (typeof projects)[number] }) {
  const links = [
    project.demo && { label: "Live", url: project.demo },
    project.repo && { label: "Source", url: project.repo },
  ].filter(Boolean) as { label: string; url: string }[];

  if (links.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-4">
      {links.map((link) => (
        <a
          key={link.url}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-1.5 font-mono text-label uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-foreground"
        >
          {link.label}
          <ArrowUpRight className="size-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </a>
      ))}
    </div>
  );
}

/** Demo clip first when there is one, then the stills. */
function ProjectMedia({ project }: { project: (typeof projects)[number] }) {
  const images = project.images ?? [];
  if (!project.video && images.length === 0) return null;

  return (
    <div className="flex flex-col gap-3">
      {project.video && (
        <video
          src={withBase(project.video.src)}
          poster={
            project.video.poster ? withBase(project.video.poster) : undefined
          }
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          // Phone clips are portrait; cropping from the top keeps the subject.
          className="h-72 w-full rounded-md border border-border bg-muted object-cover object-top"
        />
      )}
      {images.length > 0 && <ImageGallery images={images} />}
    </div>
  );
}

/**
 * Same shape as an experience row: index in the gutter, name and blurb in
 * the header, everything else behind a click.
 */
function ProjectRow({
  project,
  index,
}: {
  project: (typeof projects)[number];
  index: number;
}) {
  const [open, setOpen] = useState(false);
  const panelId = panelIdFor("project", project.name);

  return (
    <BlurFade inView delay={BLUR_FADE_DELAY * (index % 4)}>
      <article className="border-t border-border py-6 first:border-t-0 first:pt-0">
        <header
          onClick={() => setOpen((was) => !was)}
          className="group/row flex cursor-pointer items-start gap-5"
        >
          <span className="mt-2 w-6 shrink-0 font-mono text-label tabular-nums tracking-[0.16em] text-muted-foreground">
            {String(index + 1).padStart(2, "0")}
          </span>

          <div className="min-w-0 flex-1">
            <h3 className="font-serif text-2xl leading-tight tracking-tight">
              {project.name}
            </h3>
            <p className="mt-1.5 max-w-measure text-[0.95rem] leading-relaxed text-foreground/75">
              {project.blurb}
            </p>
          </div>

          <RowToggle
            open={open}
            panelId={panelId}
            label={project.name}
            onToggle={() => setOpen((was) => !was)}
          />
        </header>

        <Collapsible id={panelId} open={open}>
          {/* Indented to the header's text column: gutter width plus gap. */}
          <div className="flex flex-col gap-5 pt-5 sm:pl-11">
            <ProjectMedia project={project} />

            {project.metrics && project.metrics.length > 0 && (
              <Metrics metrics={project.metrics} />
            )}

            {project.highlights.length > 0 && (
              <Bullets items={project.highlights} />
            )}

            <div className="flex flex-wrap items-center gap-1.5">
              {project.stack.map((item) => (
                <Tag key={item}>{item}</Tag>
              ))}
            </div>

            <ProjectLinks project={project} />
          </div>
        </Collapsible>
      </article>
    </BlurFade>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export default function HomePage() {
  const skillGroups = [
    { label: "Languages", items: skills.languages },
    { label: "Frameworks", items: skills.frameworks },
    { label: "Tools", items: skills.tools },
  ].filter((group) => group.items.length > 0);

  const [showAllProjects, setShowAllProjects] = useState(false);
  const [lightbox, setLightbox] = useState<Shot | null>(null);
  const { openId, animate, onHover, onToggle } = useOpenSection();

  // Cards are in priority order, so the tail is what folds away.
  const shownProjects = showAllProjects
    ? projects
    : projects.slice(0, VISIBLE_PROJECTS);
  const foldedCount = projects.length - VISIBLE_PROJECTS;

  const sectionProps = (id: string) => ({
    id,
    open: openId === id,
    animate,
    onHover,
    onToggle,
  });

  return (
    <LightboxContext.Provider value={setLightbox}>
      {lightbox && (
        <Lightbox image={lightbox} onClose={() => setLightbox(null)} />
      )}
      <main className="flex flex-col">
        <Section {...sectionProps("about")} title="About" delay={BLUR_FADE_DELAY}>
          <About />
        </Section>

        {skillGroups.length > 0 && (
          <Section {...sectionProps("skills")} title="Skills">
            <dl className="flex flex-col">
              {skillGroups.map((group) => (
                <BlurFade inView key={group.label}>
                  <div className="grid grid-cols-1 gap-x-8 gap-y-3 border-t border-border py-6 sm:grid-cols-[9rem_1fr]">
                    <dt className="font-mono text-label uppercase tracking-[0.16em] text-muted-foreground">
                      {group.label}
                    </dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {group.items.map((item) => (
                        <Tag key={item}>{item}</Tag>
                      ))}
                    </dd>
                  </div>
                </BlurFade>
              ))}
            </dl>
          </Section>
        )}

        {experience.length > 0 && (
          <Section {...sectionProps("experience")} title="Experience">
            <EntryTimeline entries={experience} />
          </Section>
        )}

        {projects.length > 0 && (
          <Section {...sectionProps("projects")} title="Projects">
            <div className="flex flex-col">
              {shownProjects.map((project, i) => (
                <ProjectRow key={project.name} project={project} index={i} />
              ))}

              {foldedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAllProjects((open) => !open)}
                  aria-expanded={showAllProjects}
                  className="group mt-8 inline-flex items-center justify-center gap-2 self-center rounded-full border border-border px-5 py-2.5 font-mono text-label uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground"
                >
                  {showAllProjects
                    ? "Show fewer"
                    : `View ${foldedCount} more project${foldedCount === 1 ? "" : "s"}`}
                  <ChevronDown
                    className={cn(
                      "size-3.5 transition-transform duration-200",
                      showAllProjects && "rotate-180",
                    )}
                  />
                </button>
              )}
            </div>
          </Section>
        )}

        {education.length > 0 && (
          <Section {...sectionProps("education")} title="Education">
            <div className="flex flex-col gap-6">
              {education.map((entry) => (
                <BlurFade inView key={entry.school}>
                  <article className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-border p-6">
                    <div className="flex min-w-0 items-start gap-4">
                      {entry.logo && (
                        <img
                          src={withBase(entry.logo)}
                          alt={entry.logoAlt ?? `${entry.school} logo`}
                          className="size-11 shrink-0 rounded-full border border-border bg-white object-contain p-1.5"
                        />
                      )}
                      <div className="min-w-0">
                        {entry.url ? (
                          <a
                            href={entry.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-serif text-2xl leading-tight tracking-tight underline-offset-[6px] hover:underline"
                          >
                            {entry.school}
                          </a>
                        ) : (
                          <h3 className="font-serif text-2xl leading-tight tracking-tight">
                            {entry.school}
                          </h3>
                        )}
                        <p className="mt-1.5 text-[0.95rem] text-foreground/75">
                          {entry.degree}
                        </p>
                        {(entry.standing || entry.gpa) && (
                          <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-label uppercase tracking-[0.14em] text-muted-foreground">
                            {entry.standing && <span>{entry.standing}</span>}
                            {/* A dot, not a slash: the GPA already reads
                                "3.81 / 4.00" and a second slash blurs the two. */}
                            {entry.standing && entry.gpa && (
                              <span aria-hidden="true" className="text-border">
                                &middot;
                              </span>
                            )}
                            {entry.gpa && <span>GPA {entry.gpa}</span>}
                          </p>
                        )}
                        {entry.clubs.length > 0 && (
                          <p className="mt-3 text-[0.95rem] text-muted-foreground">
                            {entry.clubs.map((club, index) => (
                              <span key={club}>
                                {index > 0 && (
                                  <span aria-hidden="true" className="mx-2 text-border">
                                    &middot;
                                  </span>
                                )}
                                {club}
                              </span>
                            ))}
                          </p>
                        )}
                        {entry.coursework.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {entry.coursework.map((course) => (
                              <Tag key={course}>{course}</Tag>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <time className="shrink-0 font-mono text-label uppercase tracking-[0.14em] text-muted-foreground">
                      {entry.start ? `${entry.start} — ${entry.end}` : entry.end}
                    </time>
                  </article>
                </BlurFade>
              ))}
            </div>
          </Section>
        )}

        {awards.length + certifications.length > 0 && (
          <Section {...sectionProps("credentials")} title="Credentials">
            <div className="grid grid-cols-1 gap-x-12 gap-y-10 sm:grid-cols-2">
              {awards.length > 0 && (
                <BlurFade inView>
                  <h3 className="font-mono text-label uppercase tracking-[0.16em] text-muted-foreground">
                    Awards
                  </h3>
                  <ul className="mt-5 flex flex-col">
                    {awards.map((award) => (
                      <li
                        key={award.name}
                        className="border-t border-border py-4 last:border-b"
                      >
                        <p className="font-serif text-xl leading-tight tracking-tight">
                          {award.name}
                        </p>
                        <p className="mt-1.5 font-mono text-label uppercase tracking-[0.14em] text-muted-foreground">
                          {award.org}
                          {award.date && ` · ${award.date}`}
                        </p>
                      </li>
                    ))}
                  </ul>
                </BlurFade>
              )}

              {certifications.length > 0 && (
                <BlurFade inView delay={BLUR_FADE_DELAY}>
                  <h3 className="font-mono text-label uppercase tracking-[0.16em] text-muted-foreground">
                    Certifications
                  </h3>
                  <ul className="mt-5 flex flex-col">
                    {certifications.map((certification) => (
                      <li
                        key={certification.name}
                        className="border-t border-border py-4 last:border-b"
                      >
                        {certification.url ? (
                          <a
                            href={certification.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group inline-flex items-center gap-1.5 font-serif text-xl leading-tight tracking-tight underline-offset-[6px] hover:underline"
                          >
                            {certification.name}
                            <ArrowUpRight className="size-3.5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                          </a>
                        ) : (
                          <p className="font-serif text-xl leading-tight tracking-tight">
                            {certification.name}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </BlurFade>
              )}
            </div>
          </Section>
        )}
      </main>
    </LightboxContext.Provider>
  );
}
