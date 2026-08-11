import MediaImage from "@/components/ui/MediaImage";
import { resolveMediaUrl } from "@/lib/media";

interface CategoryMenuImageProps {
  imageUrl: string;
  alt: string;
}

export default function CategoryMenuImage({
  imageUrl,
  alt,
}: CategoryMenuImageProps) {
  return (
    <div className="hidden w-44 shrink-0 border-l bg-neutral-50 p-3 sm:block lg:w-52">
      <MediaImage
        src={resolveMediaUrl(imageUrl)}
        alt={alt}
        width={208}
        height={260}
        className="h-full max-h-56 w-full rounded-base object-cover"
      />
    </div>
  );
}
