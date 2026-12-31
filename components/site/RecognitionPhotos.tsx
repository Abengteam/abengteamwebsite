"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Award, BarChart3, ChevronLeft, ChevronRight, Expand, HandHeart, Network, X, type LucideIcon } from "lucide-react";
import type { Recognition, RecognitionKind, RecognitionPhoto } from "@/lib/recognitions";

type Labels = { enlarge: string; close: string; previous: string; next: string };

/** Full-size viewer for a list of award photos; `open(i)` shows photo i. */
function usePhotoViewer(photos: RecognitionPhoto[], labels: Labels) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  // The viewer's content is rendered only while it is open, so its caption is not part of the page text.
  const [isOpen, setIsOpen] = useState(false);
  const current = isOpen ? photos[index] : undefined;
  const step = (delta: number) => setIndex((i) => (i + delta + photos.length) % photos.length);

  const open = (i: number) => {
    setIndex(i);
    setIsOpen(true);
    dialog.current?.showModal();
  };

  const viewer = (
    <dialog
      ref={dialog}
      aria-label={current?.label}
      onClose={() => setIsOpen(false)}
      onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
      className="m-auto h-[min(94dvh,56rem)] w-[min(64rem,calc(100vw-1.5rem))] overflow-hidden rounded-[1.25rem] bg-charcoal p-0 text-white backdrop:bg-black/80"
    >
      {current && (
        <div className="flex h-full flex-col">
          <div className="flex items-start justify-between gap-4 px-5 pt-4">
            <p className="min-w-0 pt-1.5 text-[0.9375rem]">
              <span className="font-display font-semibold">{current.label}</span>
              {current.recipient && <span className="ml-2 text-gold">{current.recipient}</span>}
            </p>
            <button type="button" onClick={() => dialog.current?.close()} aria-label={labels.close} className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20">
              <X aria-hidden className="h-5 w-5" />
            </button>
          </div>
          <div className="relative mx-5 my-4 min-h-0 flex-1">
            <Image key={current.src} src={current.src} alt={current.label} fill sizes="(min-width: 1024px) 64rem, 100vw" quality={90} className="object-contain" />
          </div>
          {photos.length > 1 && (
            <div className="flex items-center justify-between gap-4 border-t border-white/10 px-5 py-4">
              <button type="button" onClick={() => step(-1)} aria-label={labels.previous} className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-gold text-ink">
                <ChevronLeft aria-hidden className="h-5 w-5" />
              </button>
              <p className="text-[0.875rem] text-white/75">
                {index + 1} / {photos.length}
              </p>
              <button type="button" onClick={() => step(1)} aria-label={labels.next} className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-gold text-ink">
                <ChevronRight aria-hidden className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>
      )}
    </dialog>
  );

  return { open, viewer };
}

/** Award photo, shown whole on a stone ground; opens the viewer. */
function PhotoButton({ photo, label, onOpen, sizes, className }: { photo: RecognitionPhoto; label: string; onOpen: () => void; sizes: string; className: string }) {
  return (
    <button type="button" onClick={onOpen} aria-label={`${label}: ${photo.label}`} className={`group relative block overflow-hidden bg-stone-deep ${className}`}>
      <Image src={photo.src} alt={photo.label} fill sizes={sizes} className="object-contain p-1.5 transition-transform duration-500 group-hover:scale-[1.04]" />
      <span aria-hidden className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-ink opacity-0 shadow transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        <Expand className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}

/**
 * Home page opening section: the awards cut out of their backgrounds, standing on one line in a
 * well-spaced row that scrolls sideways, five at a time from 768px (three and a bit on phones,
 * where it is swiped). Each opens the viewer.
 */
export function RecognitionStrip({ photos, label, labels }: { photos: RecognitionPhoto[]; label: string; labels: Labels }) {
  const row = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const { open, viewer } = usePhotoViewer(photos, labels);

  const onScroll = () => {
    const el = row.current;
    if (el) setEdges({ start: el.scrollLeft <= 1, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 });
  };
  const move = (direction: number) => {
    const el = row.current;
    const item = el?.firstElementChild;
    if (el && item) el.scrollBy({ left: direction * (item.clientWidth + parseFloat(getComputedStyle(el).columnGap)), behavior: "smooth" });
  };
  const arrow = "hidden h-10 w-10 flex-none items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-gold hover:text-ink disabled:pointer-events-none disabled:opacity-30 md:flex";

  return (
    <div role="group" aria-label={label} className="flex items-center justify-center gap-4 lg:gap-6">
      <button type="button" onClick={() => move(-1)} disabled={edges.start} aria-label={labels.previous} className={arrow}>
        <ChevronLeft aria-hidden className="h-5 w-5" />
      </button>
      <ul ref={row} onScroll={onScroll} className="flex min-w-0 max-w-[62rem] flex-1 snap-x snap-mandatory items-end gap-[var(--gap)] overflow-x-auto pb-3 [--gap:1.25rem] [scrollbar-width:none] md:[--gap:2.5rem] lg:[--gap:4rem] [&::-webkit-scrollbar]:hidden">
        {photos.map((p, i) => (
          <li key={p.src} className="w-[24%] flex-none snap-start md:w-[calc((100%-4*var(--gap))/5)]">
            <button type="button" onClick={() => open(i)} aria-label={`${labels.enlarge}: ${p.label}`} className="group relative block aspect-square w-full">
              <Image src={p.cutout ?? p.src} alt={p.label} fill sizes="(min-width: 768px) 10rem, 30vw" className="object-contain object-bottom drop-shadow-[0_8px_12px_rgba(0,0,0,0.5)] transition-transform duration-500 group-hover:scale-105" />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => move(1)} disabled={edges.end} aria-label={labels.next} className={arrow}>
        <ChevronRight aria-hidden className="h-5 w-5" />
      </button>
      {viewer}
    </div>
  );
}

type Group = { kind: RecognitionKind; title: string; items: Recognition[] };

/**
 * Home page: one switchable tab per kind of recognition (rankings, awards,
 * memberships, contributions), so the kinds are never mixed. Items without a
 * photo (e.g. a network membership) show as a name card.
 */
export function RecognitionTabs({ groups, labels }: { groups: Group[]; labels: Labels }) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const group = groups[active];
  const GroupIcon = kindIcons[group.kind];
  const photos = group.items.flatMap((r) => r.photos);
  const { open, viewer } = usePhotoViewer(photos, labels);

  // Arrow keys move between tabs, as in any tab list.
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (active + step + groups.length) % groups.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <>
      <div role="tablist" aria-label={groups.map((g) => g.title).join(", ")} onKeyDown={onKeyDown} className="flex flex-wrap justify-center gap-2">
        {groups.map((g, i) => {
          const Icon = kindIcons[g.kind];
          const selected = i === active;
          return (
            <button
              key={g.kind}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`rtab-${g.kind}`}
              aria-selected={selected}
              aria-controls={`rpanel-${g.kind}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(i)}
              className="inline-flex items-center gap-2 rounded-full border border-rule bg-white px-5 py-2.5 font-display text-[0.9375rem] font-medium text-ink-soft transition-colors hover:border-gold aria-selected:border-gold aria-selected:bg-gold aria-selected:text-ink"
            >
              <Icon aria-hidden className="h-4 w-4" strokeWidth={1.75} />
              {g.title}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={`rpanel-${group.kind}`} aria-labelledby={`rtab-${group.kind}`} className="mt-10">
        <ul className="flex flex-wrap justify-center gap-4 sm:gap-5">
          {group.items.flatMap((r) =>
            r.photos.length
              ? r.photos.map((p) => (
                  <li key={p.src} className="w-[calc(50%-0.5rem)] sm:w-48 lg:w-52">
                    <PhotoButton photo={p} label={labels.enlarge} onOpen={() => open(photos.indexOf(p))} sizes="(min-width: 640px) 13rem, 45vw" className="aspect-[4/5] w-full rounded-xl" />
                    <p className="mt-2 text-center text-[0.8125rem] font-medium leading-snug text-ink">{p.caption ?? p.label}</p>
                    {r.recipient && <p className="text-center text-[0.75rem] text-slate">{r.recipient}</p>}
                  </li>
                ))
              : [
                  <li key={r.id} className="w-[calc(50%-0.5rem)] sm:w-48 lg:w-52">
                    <div className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-4 rounded-xl bg-stone-deep px-4 text-center">
                      <span className="icon-tile">
                        <GroupIcon aria-hidden className="h-6 w-6" strokeWidth={1.75} />
                      </span>
                      <span className="font-display text-[1.125rem] font-semibold text-ink">{r.name}</span>
                    </div>
                    {r.recipient && <p className="mt-2 text-center text-[0.75rem] text-slate">{r.recipient}</p>}
                  </li>,
                ],
          )}
        </ul>
      </div>
      {viewer}
    </>
  );
}

const kindIcons: Record<RecognitionKind, LucideIcon> = { ranking: BarChart3, award: Award, membership: Network, contribution: HandHeart };

/** A description as written in the dashboard: line breaks kept, web addresses made into links. */
function DetailText({ text }: { text: string }) {
  // Keep existing bare links and support descriptive Markdown-style links.
  const parts = text.split(/(\[[^\]\r\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s]+)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part;
        const named = part.match(/^\[([^\]\r\n]+)\]\((https?:\/\/[^\s)]+)\)$/);
        // A full stop that ends the sentence is not part of a bare address.
        const url = named?.[2] ?? part.replace(/[.,;:]+$/, "");
        return (
          <span key={i}>
            <a href={url} target="_blank" rel="noopener noreferrer" className="break-all text-gold-dark underline underline-offset-2 hover:text-ink">
              {named?.[1] ?? url}
            </a>
            {named ? null : part.slice(url.length)}
          </span>
        );
      })}
    </>
  );
}

/** Compact card preview; full description and live links remain available in a modal. */
function RecognitionDetail({ name, text, labels }: { name: string; text: string; labels: Labels }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const readMore = labels.close === "Fermer" ? "Lire la suite" : "Read more";
  const preview = text.replace(/\[([^\]\r\n]+)\]\(https?:\/\/[^\s)]+\)/g, "$1");
  return (
    <>
      <p className="mt-2 line-clamp-4 break-words text-[0.8125rem] leading-relaxed text-ink-soft sm:text-[0.875rem]">{preview}</p>
      <button type="button" aria-label={readMore + ": " + name} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()} className="mt-3 self-start text-[0.8125rem] font-semibold text-gold-dark underline underline-offset-4 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">
        {readMore} <span aria-hidden>→</span>
      </button>
      <dialog ref={dialog} aria-label={name} onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }} className="m-auto max-h-[85dvh] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto rounded-xl bg-white p-0 text-ink shadow-xl backdrop:bg-black/60">
        <div className="p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4 border-b border-rule pb-3">
            <h3 className="font-display text-lg font-semibold">{name}</h3>
            <button type="button" onClick={() => dialog.current?.close()} aria-label={labels.close} className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-stone hover:bg-stone-deep"><X aria-hidden className="h-5 w-5" /></button>
          </div>
          <p className="mt-4 whitespace-pre-line break-words text-sm leading-relaxed text-ink-soft"><DetailText text={text} /></p>
        </div>
      </dialog>
    </>
  );
}

/**
 * Recognition by kind (firm page): one section per kind (rankings, awards,
 * memberships, contributions), each with its own grid of cards, one per item:
 * its first photo (the viewer shows them all), its name, the line under it and
 * its description. Items without a photo (e.g. a network membership) show an icon.
 */
export function RecognitionList({ groups, labels }: { groups: { kind: RecognitionKind; title: string; items: Recognition[] }[]; labels: Labels }) {
  const photos = groups.flatMap((g) => g.items.flatMap((r) => r.photos));
  const { open, viewer } = usePhotoViewer(photos, labels);

  return (
    <>
      <div className="space-y-14">
        {groups.map(({ kind, title, items }) => {
          const Icon = kindIcons[kind];
          return (
            <section key={kind} aria-labelledby={`rk-${kind}`}>
              <h3 id={`rk-${kind}`} className="flex items-center gap-4 border-b border-rule pb-4 font-display text-[1.375rem] font-semibold text-ink">
                <span className="icon-tile">
                  <Icon aria-hidden className="h-6 w-6" strokeWidth={1.75} />
                </span>
                {title}
              </h3>
              <ul className="mt-6 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
                {items.map((r) => {
                  const photo = r.photos[0];
                  return (
                  <li key={r.id} className="card flex flex-col overflow-hidden">
                    {photo ? (
                      <PhotoButton photo={photo} label={labels.enlarge} onOpen={() => open(photos.indexOf(photo))} sizes="(min-width: 1024px) 22vw, 45vw" className="aspect-[4/5] w-full" />
                    ) : (
                      <span aria-hidden className="flex aspect-[4/5] w-full items-center justify-center bg-stone">
                        <span className="icon-tile">
                          <Icon className="h-6 w-6" strokeWidth={1.75} />
                        </span>
                      </span>
                    )}
                    <div className="flex-1 p-4 sm:p-5">
                      <p className="font-display text-[0.9375rem] font-semibold leading-snug text-ink">{r.name}</p>
                      {r.subtitle && <p className="mt-0.5 text-[0.8125rem] text-slate">{r.subtitle}</p>}
                      {r.detail && <RecognitionDetail name={r.name} text={r.detail} labels={labels} />}
                    </div>
                  </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      {viewer}
    </>
  );
}
