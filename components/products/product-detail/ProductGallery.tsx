import MediaImage from "@/components/ui/MediaImage";

interface ProductGalleryProps {
  productName: string;
  gallery: string[];
  mainImage: string | null;
  onSelectImage: (url: string) => void;
  discountPercent: number | null;
}

export default function ProductGallery({
  productName,
  gallery,
  mainImage,
  onSelectImage,
  discountPercent,
}: ProductGalleryProps) {
  return (
    <div className="grid content-start gap-3">
      <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-neutral-100 shadow-sm sm:aspect-[4/3] lg:aspect-square">
        {discountPercent != null && (
          <span className="absolute top-3 left-3 z-10 rounded-lg bg-red-500 px-2.5 py-1 text-xs font-bold text-white shadow-md">
            −{discountPercent}%
          </span>
        )}
        {mainImage ? (
          <MediaImage
            src={mainImage}
            alt={productName}
            width={720}
            height={720}
            priority
            className="h-full w-full object-contain p-6 lg:p-8"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-neutral-400">
            <svg
              className="h-16 w-16"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span className="text-sm">No image available</span>
          </div>
        )}
      </div>

      {gallery.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {gallery.map((url) => {
            const selected = url === mainImage;
            return (
              <button
                key={url}
                type="button"
                aria-label={`Show image of ${productName}`}
                aria-pressed={selected}
                onClick={() => onSelectImage(url)}
                className={`h-18 w-18 shrink-0 overflow-hidden rounded-lg border-2 bg-neutral-50 transition-all hover:border-primary/50 ${
                  selected ? "border-primary shadow-md" : "border-neutral-200"
                }`}
              >
                <MediaImage
                  src={url}
                  alt=""
                  width={72}
                  height={72}
                  className="h-full w-full object-contain p-1.5"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
