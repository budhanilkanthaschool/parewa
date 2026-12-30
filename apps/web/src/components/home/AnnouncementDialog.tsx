"use client";

import { useEffect, useId, useRef } from "react";
import Image from "next/image";
import { Megaphone, X } from "lucide-react";

import { Button } from "@/components/ui/button";

interface AnnouncementDialogProps {
  announcementKey: string;
  title: string;
  message: string;
  imageUrl?: string;
  imageAlt: string;
}

export default function AnnouncementDialog({
  announcementKey,
  title,
  message,
  imageUrl,
  imageAlt,
}: AnnouncementDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const storageKey = `parewa:announcement:${announcementKey}`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    try {
      if (sessionStorage.getItem(storageKey)) return;
    } catch {
      // The announcement still works when storage is unavailable.
    }
    if (!dialog.open) dialog.showModal();
  }, [storageKey]);

  function rememberDismissal() {
    try {
      sessionStorage.setItem(storageKey, "dismissed");
    } catch {
      // Closing does not require storage.
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={rememberDismissal}
      className="fixed inset-0 m-auto max-h-[min(88dvh,48rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto overscroll-contain border border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-secondary-foreground/65 backdrop:backdrop-blur-sm motion-safe:open:animate-in motion-safe:open:fade-in motion-safe:open:zoom-in-95"
    >
      <div className="flex items-center justify-between gap-4 bg-primary py-2 pr-3 pl-5 text-primary-foreground sm:pl-7">
        <span className="flex items-center gap-2.5 font-heading text-lg uppercase tracking-wide">
          <Megaphone className="size-4" aria-hidden="true" />
          Announcement
        </span>
        <form method="dialog">
          <Button
            type="submit"
            variant="ghost"
            size="icon"
            aria-label="Close announcement"
            className="rounded-none text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground focus-visible:ring-primary-foreground"
          >
            <X aria-hidden="true" />
          </Button>
        </form>
      </div>
      <div className="border-t-2 border-secondary px-5 py-5 sm:px-7 sm:py-6">
        <h2 id={titleId} className="font-heading text-3xl leading-tight wrap-break-word sm:text-4xl">
          {title}
        </h2>
        <p className="mt-3 font-serif text-sm leading-relaxed wrap-break-word whitespace-pre-line sm:text-base">
          {message}
        </p>
        {imageUrl && (
          <Image
            src={imageUrl}
            alt={imageAlt}
            width={1280}
            height={960}
            sizes="(max-width: 640px) 90vw, 540px"
            loading="eager"
            className="mt-5 h-auto max-h-80 w-full border border-border bg-accent object-contain"
          />
        )}
      </div>
    </dialog>
  );
}
