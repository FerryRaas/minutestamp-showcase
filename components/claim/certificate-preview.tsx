"use client";

import { useEffect, useState } from "react";

import { useLanguage } from "@/components/language";
import { previewAlt } from "@/lib/claims/copy";
import { CLAIM } from "@/lib/i18n/copy/claim";

// The buyer's own certificate at Review, drawn by the server from
// exactly what the claim will send (`/api/certificate-preview`). The image arrives as a blob
// and is shown from memory: there is no address to it, so it cannot be shared or kept by a
// cache. If it cannot be drawn the Review step goes on without it; the preview is a courtesy,
// never a gate in front of the payment.

export type PreviewRequest = {
  readonly date: string;
  readonly minute_index: number;
  readonly display_name: string;
  readonly message: string;
  readonly name_public: boolean;
  readonly occasion: string | null;
  readonly certificate_language: string;
};

type Drawn = { readonly key: string; readonly url: string | null };

export function CertificatePreview({ request, notation, name }: { request: PreviewRequest; notation: string; name: string }) {
  // What is drawn is keyed by what was asked, so a changed claim never shows the last one's image.
  const key = JSON.stringify(request);
  const language = useLanguage();
  const words = CLAIM[language].review;
  const [drawn, setDrawn] = useState<Drawn | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let url: string | null = null;
    fetch("/api/certificate-preview", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: key,
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.blob() : null))
      .then((blob) => {
        if (blob !== null) url = URL.createObjectURL(blob);
        setDrawn({ key, url });
      })
      .catch(() => {
        if (!controller.signal.aborted) setDrawn({ key, url: null });
      });
    return () => {
      controller.abort();
      if (url !== null) URL.revokeObjectURL(url);
    };
  }, [key]);

  const current = drawn?.key === key ? drawn : null;
  if (current !== null && current.url === null) return null;

  return (
    <figure className="claim__preview">
      {current === null ? (
        <div className="claim__preview-frame" data-loading="" role="status" aria-label={words.drawing} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- a blob in memory, which next/image cannot load
        <img className="claim__preview-frame" src={current.url ?? undefined} alt={previewAlt(notation, name, language)} width={1200} height={1500} />
      )}
      <figcaption className="claim__note">{words.previewCaption}</figcaption>
    </figure>
  );
}
