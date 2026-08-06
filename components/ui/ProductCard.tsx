import Image from "next/image";
import type { Product } from "@/lib/home-data";

export default function ProductCard({ product }: { product: Product }) {
  return (
    <a
      href="#"
      className="card group overflow-hidden transition-[border-color,box-shadow,transform] duration-200 hover:border-primary-300 hover:shadow-card hover:-translate-y-1"
    >
      <div className="bg-neutral-200 overflow-hidden">
        <Image
          src={product.image}
          alt={product.name}
          width={500}
          height={500}
          className="w-full h-55 transition-transform duration-300 ease-out group-hover:scale-105"
        />
      </div>
      <div className="p-4 grid gap-2">
        <div>
          <strong>{product.price}</strong>{" "}
          {product.oldPrice && (
            <del className="text-secondary">{product.oldPrice}</del>
          )}
        </div>
        <span className="text-orange-400">⭐⭐⭐⭐⭐ {product.rating}</span>
        <p className="text-secondary">{product.name}</p>
      </div>
    </a>
  );
}
