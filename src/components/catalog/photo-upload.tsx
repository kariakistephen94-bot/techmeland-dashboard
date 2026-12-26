"use client";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ImagePlus, Star, Trash2 } from "lucide-react";
import { Button, useToast } from "@/components/ui";
import { arrangePhoto } from "@/modules/catalog/bulk-actions";
import { isSample, MAX_PHOTOS, ownPhotos, photosOf } from "@/modules/catalog/photo-list";
import { cn } from "@/lib/utils";
import { ProductImage } from "./product-image";

const LONGEST_SIDE = 1600;
export type Picked = { blob: Blob; name: string };

/** Shrinks the photo and re-saves it as a JPG: quick to upload on mobile data, and without the location phones add. */
async function prepare(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, LONGEST_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // behind see-through pictures
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    if (!blob) throw new Error("no picture");
    return blob;
  } catch {
    throw new Error("This browser can't open that file. Choose a JPG or PNG photo.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Returns the reason when it fails, otherwise null. */
export async function uploadPhoto(productId: string, photo: Blob): Promise<string | null> {
  try {
    const res = await fetch(`/api/products/${encodeURIComponent(productId)}/photo`, { method: "POST", headers: { "content-type": photo.type }, body: photo });
    const out = (await res.json().catch(() => null)) as { ok: boolean; error?: string } | null;
    return out?.ok ? null : out?.error ?? "The photo couldn't be uploaded. Try again.";
  } catch {
    return "The connection dropped. Check your internet and try again.";
  }
}

/** Opens the photo chooser. Several photos can be picked at once; unreadable ones are skipped and named. */
export function PickButton({ label, busy, max, onPick, onReading, size = "sm", variant, className, iconOnly }: {
  label: string; busy?: boolean; max: number; onPick: (photos: Picked[]) => void; onReading?: (reading: boolean) => void;
  size?: "sm" | "md" | "icon-sm"; variant?: "primary" | "secondary" | "ghost"; className?: string; iconOnly?: boolean;
}) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const pick = async (files: File[]) => {
    if (!files.length) return;
    setReading(true); onReading?.(true);
    const photos: Picked[] = [], bad: string[] = [];
    // One at a time: phones run out of memory opening many large photos together.
    for (const file of files.slice(0, max)) {
      try { photos.push({ blob: await prepare(file), name: file.name }); } catch { bad.push(file.name); }
    }
    if (bad.length) toast({ tone: "danger", title: bad.length === 1 ? "Couldn't use that photo" : `Couldn't use ${bad.length} photos`, description: `Choose JPG or PNG pictures. Skipped: ${bad.slice(0, 3).join(", ")}${bad.length > 3 ? "…" : ""}` });
    if (files.length > max) toast({ tone: "info", title: `Only the first ${max} were added`, description: "That is the most that fits here." });
    if (photos.length) onPick(photos);
    setReading(false); onReading?.(false);
  };
  return (
    <>
      <input ref={input} type="file" accept="image/*" multiple className="hidden" aria-label={label} tabIndex={-1} onChange={(e) => { void pick([...(e.target.files ?? [])]); e.target.value = ""; }} />
      <Button type="button" size={size} variant={variant} className={className} loading={busy || reading} disabled={max < 1} aria-label={iconOnly ? label : undefined} title={iconOnly ? label : undefined} onClick={() => input.current?.click()}>
        {iconOnly && (busy || reading) ? null : <ImagePlus />}{!iconOnly && label}
      </Button>
    </>
  );
}

/** On the product page: all of its photos. Every change is saved straight away. */
export function ProductPhotos({ productId, name, image, photos }: { productId: string; name: string; image: string; photos?: string[] }) {
  const toast = useToast();
  const router = useRouter();
  const all = photosOf({ image, photos }), own = ownPhotos({ image, photos });
  const [chosen, setChosen] = useState(image);
  const [progress, setProgress] = useState("");
  const [pending, start] = useTransition();
  const url = all.includes(chosen) ? chosen : all[0] ?? "";
  const at = own.indexOf(url);

  const add = async (picked: Picked[]) => {
    let error: string | null = null, done = 0;
    for (const p of picked) {
      setProgress(`Uploading ${done + 1} of ${picked.length}`);
      error = await uploadPhoto(productId, p.blob);
      if (error) break;
      done++;
    }
    setProgress("");
    if (error) toast({ tone: "danger", title: done ? `${done} of ${picked.length} photos saved` : "Photo not saved", description: error });
    else toast({ tone: "success", title: done === 1 ? "Photo saved" : `${done} photos saved`, description: "The website shows them within about 5 minutes." });
    router.refresh();
  };
  const arrange = (move: Parameters<typeof arrangePhoto>[2]) => start(async () => {
    const res = await arrangePhoto(productId, url, move);
    if (!res.ok) toast({ tone: "danger", title: "Photo not changed", description: res.error });
    router.refresh();
  });

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <ProductImage src={url} alt={name} priority className="aspect-[4/3] w-full rounded-lg border border-border" sizes="(max-width: 1024px) 100vw, 480px" />
      {own.length > 1 && (
        <ul className="flex flex-wrap gap-2">
          {own.map((u, i) => (
            <li key={u}>
              <button type="button" onClick={() => setChosen(u)} aria-pressed={u === url} aria-label={`Photo ${i + 1}${i === 0 ? ", main" : ""}`}
                className={cn("relative block overflow-hidden rounded-md border-2", u === url ? "border-primary" : "border-border hover:border-border-strong")}>
                <ProductImage src={u} alt="" className="size-14" sizes="56px" />
                {i === 0 && <span className="absolute inset-x-0 bottom-0 bg-surface/90 text-center text-2xs font-medium text-ink">Main</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <PickButton label={progress || "Add photos"} busy={Boolean(progress)} max={MAX_PHOTOS - own.length} onPick={(p) => void add(p)} />
        {at > 0 && <Button size="sm" disabled={pending} onClick={() => arrange("main")}><Star />Make main</Button>}
        {own.length > 1 && (
          <>
            <Button size="icon-sm" variant="ghost" aria-label="Move photo earlier" title="Move earlier" disabled={pending || at < 1} onClick={() => arrange("earlier")}><ArrowLeft /></Button>
            <Button size="icon-sm" variant="ghost" aria-label="Move photo later" title="Move later" disabled={pending || at === own.length - 1} onClick={() => arrange("later")}><ArrowRight /></Button>
          </>
        )}
        {at >= 0 && <Button size="sm" variant="ghost" disabled={pending} onClick={() => arrange("remove")}><Trash2 />Remove</Button>}
      </div>
      <p className="text-xs text-muted">{url && isSample(url) ? "This is a sample picture. Your first photo replaces it." : `${own.length} of ${MAX_PHOTOS} photos. The main one shows in lists.`}</p>
    </div>
  );
}

/** Small previews of photos that aren't uploaded yet. The addresses are released when the photos change. */
export function usePreviews(photos: Picked[]): string[] {
  const urls = useMemo(() => (typeof window === "undefined" ? [] : photos.map((p) => URL.createObjectURL(p.blob))), [photos]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  return urls;
}

/** In the "Add product" form: kept until the product is saved. */
export function PhotoField({ photos, onChange, onReading }: { photos: Picked[]; onChange: (photos: Picked[]) => void; onReading: (reading: boolean) => void }) {
  const previews = usePreviews(photos);
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-ink">Photos</p>
      <div className="flex flex-wrap items-center gap-2">
        {previews.map((src, i) => (
          <button key={src} type="button" onClick={() => onChange(photos.filter((_, j) => j !== i))} aria-label={`Remove photo ${i + 1}`} title="Remove" className="group relative overflow-hidden rounded-md border border-border">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local preview, not a hosted picture */}
            <img src={src} alt="" className="size-16 object-cover" />
            <span className="absolute right-0.5 top-0.5 rounded-xs bg-surface/90 p-0.5 text-ink"><Trash2 className="size-3" /></span>
          </button>
        ))}
        <PickButton label={photos.length ? "Add more" : "Choose photos"} max={MAX_PHOTOS - photos.length} onPick={(p) => onChange([...photos, ...p])} onReading={onReading} />
      </div>
      <p className="mt-1.5 text-xs text-muted">Up to {MAX_PHOTOS}. The first one is the main photo.</p>
    </div>
  );
}
