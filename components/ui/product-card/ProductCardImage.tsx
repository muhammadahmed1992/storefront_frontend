import MediaImage from "@/components/ui/MediaImage";
import IconButton from "@/components/ui/IconButton";
import { HeartIcon } from "@/components/ui/icons";
import ProductCardBadges from "@/components/ui/product-card/ProductCardBadges";
import type { ProductCardLayout } from "@/components/ui/product-card/product-card-config";

interface ProductCardImageProps {
  name: string;
  imageSrc: string;
  layout: ProductCardLayout;
  wishlisted: boolean;
  discountPercent: number | null;
  onWishlistClick: () => void;
}

export default function ProductCardImage({
  name,
  imageSrc,
  layout,
  wishlisted,
  discountPercent,
  onWishlistClick,
}: ProductCardImageProps) {
  return (
    <div
      className={`relative overflow-hidden border-b border-neutral-100 bg-neutral-50 ${layout.imageAspect}`.trim()}
    >
      <ProductCardBadges discountPercent={discountPercent} />

    <div className="w-full flex justify-end">
      <IconButton
        label={
          wishlisted
            ? `Remove ${name} from wishlist`
            : `Save ${name} for later`
        }
        aria-pressed={wishlisted}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onWishlistClick();
        }}
        className={`absolute right-1 top-2.5 z-20 ${layout.wishlistClass} rounded-full border border-neutral-200/90 bg-white/95 p-0 shadow-sm backdrop-blur-sm transition-[opacity,border-color,box-shadow] duration-150 hover:border-primary-300 hover:bg-white hover:shadow-card focus-visible:opacity-100 ${
          wishlisted
            ? "opacity-100"
            : "opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100"
        }`.trim()}
      >
        <HeartIcon
          className={`h-4 w-4 ${
            wishlisted ? "fill-red-500 text-red-500" : "text-neutral-600"
          }`.trim()}
        />
      </IconButton>
    </div>


      <div
        className={`flex h-full w-full items-center justify-center ${layout.imagePadding}`.trim()}
      >
        <MediaImage
          src={imageSrc}
          alt={name}
          width={480}
          height={480}
          className="h-full max-h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-[1.02]"
        />
      </div>
    </div>
  );
}
