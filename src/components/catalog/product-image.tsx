import Image from "next/image";
import { Package } from "lucide-react";
import { cn } from "@/lib/utils";

/** Product photo on a soft stage; falls back to an icon for products without a photo. */
export function ProductImage({ src, alt, className, sizes = "(max-width: 640px) 50vw, 300px", priority }: { src: string; alt: string; className?: string; sizes?: string; priority?: boolean }) {
  return (
    <div className={cn("relative overflow-hidden bg-subtle", className)}>
      {src ? <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" /> : (
        <div className="flex size-full items-center justify-center text-faint"><Package className="size-8" aria-hidden /></div>
      )}
    </div>
  );
}
