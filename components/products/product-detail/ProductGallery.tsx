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
      <div className="relative flex h-75 items-center justify-center overflow-hidden rounded-base bg-neutral-200 sm:h-90 lg:h-112">
        {discountPercent != null && (
          <span className="absolute top-3 left-3 z-10 rounded-full bg-red-500 px-2 py-1 text-xs font-semibold text-white">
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
            className="h-full w-full object-contain p-4"
          />
        ) : (
          <div className="text-secondary">No image available</div>
        )}
      </div>

      {gallery.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {gallery.map((url) => {
            const selected = url === mainImage;
            return (
              <button
                key={url}
                type="button"
                aria-label={`Show image of ${productName}`}
                aria-pressed={selected}
                onClick={() => onSelectImage(url)}
                className={`h-16 w-16 shrink-0 overflow-hidden rounded-base border-2 bg-neutral-100 ${
                  selected ? "border-primary" : "border-transparent"
                }`}
              >
                <MediaImage
                  src={url}
                  alt=""
                  width={64}
                  height={64}
                  className="h-full w-full object-contain p-1"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
