import MediaImage from "@/components/ui/MediaImage";
import Link from "next/link";
import { ChevronRightIcon } from "@/components/ui/icons";
import { categoryHref } from "@/lib/category-menu";
import { resolveMediaUrl } from "@/lib/media";
import type { CategoryTreeNode } from "@/lib/api-types";

interface CategoryMenuRootListProps {
  roots: CategoryTreeNode[];
  activeIndex: number;
  onSelect: (index: number) => void;
  onNavigate: () => void;
}

export default function CategoryMenuRootList({
  roots,
  activeIndex,
  onSelect,
  onNavigate,
}: CategoryMenuRootListProps) {
  return (
    <ul className="w-55 shrink-0 border-r bg-neutral-50 p-1 lg:w-65">
      {roots.map((group, index) => (
        <li key={group.id}>
          <Link
            href={categoryHref(group.slug)}
            onClick={onNavigate}
            onMouseEnter={() => onSelect(index)}
            onFocus={() => onSelect(index)}
            className={`dropdown-item flex items-center gap-2 ${
              index === activeIndex ? "bg-alpha-1 text-neutral-1000" : ""
            }`.trim()}
          >
            {group.imageUrl ? (
              <MediaImage
                src={resolveMediaUrl(group.imageUrl)}
                alt=""
                width={20}
                height={20}
                className="rounded-sm object-cover"
              />
            ) : null}
            <span className="truncate">{group.name}</span>
            <ChevronRightIcon
              aria-hidden
              className="ml-auto h-4 w-4 shrink-0 text-muted"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
