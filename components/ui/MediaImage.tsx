import Image, { type ImageProps } from "next/image";
import { isThirdPartyMediaUrl } from "@/lib/media";

/** next/image wrapper — bypasses optimizer for third-party CDN URLs. */
export default function MediaImage({
  src,
  unoptimized,
  ...props
}: ImageProps) {
  const srcString = typeof src === "string" ? src : "";
  const useUnoptimized =
    unoptimized ?? (srcString ? isThirdPartyMediaUrl(srcString) : false);

  return <Image src={src} unoptimized={useUnoptimized} {...props} />;
}
