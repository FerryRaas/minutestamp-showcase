import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { galleryItems, galleryPath } from "@/lib/certificate/gallery";
import { CERTIFICATE_SIZES } from "@/lib/certificate/model";
import { devSurfacesAllowed } from "@/lib/dev";

// /dev/certificates: every certificate theme, in every language and format, on sample
// entries. Development and Preview only; production answers 404.

export const metadata: Metadata = {
  title: "Certificate gallery",
  robots: { index: false, follow: false },
};

export default function CertificateGalleryPage() {
  // The environment is fixed per deployment, so this is decided when the page is built.
  if (!devSurfacesAllowed(process.env)) notFound();

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl">Certificate gallery</h1>
        <p className="text-sm text-fg-dim">
          Development and Preview only. Every theme in every language and format, on sample entries.
        </p>
      </header>
      <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {galleryItems().map((item) => {
          const size = CERTIFICATE_SIZES[item.format];
          const caption = `${item.theme} · ${item.language} · ${item.format} · ${item.sample}`;
          return (
            <li key={galleryPath(item)} className="flex flex-col gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- already rendered at its final size */}
              <img src={galleryPath(item)} alt={caption} width={size.width} height={size.height} loading="lazy" className="h-auto w-full rounded-md" />
              <p className="tabular text-xs text-fg-dim">{caption}</p>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
