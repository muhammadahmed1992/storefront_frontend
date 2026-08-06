export interface Brand {
  name: string;
  slug: string;
  logo: string;
  category: string;
  productCount: number;
}

/** Famous brands highlighted in the home page "Popular brands" section. */
export const popularBrands: Brand[] = [
  { name: "Apple", slug: "apple", logo: "/images/brands/apple.svg", category: "Electronics", productCount: 421 },
  { name: "Samsung", slug: "samsung", logo: "/images/brands/samsung.svg", category: "Electronics", productCount: 512 },
  { name: "Sony", slug: "sony", logo: "/images/brands/sony.svg", category: "Electronics", productCount: 348 },
  { name: "Nike", slug: "nike", logo: "/images/brands/nike.svg", category: "Sports and outdoor", productCount: 289 },
  { name: "Adidas", slug: "adidas", logo: "/images/brands/adidas.svg", category: "Clothes and wear", productCount: 264 },
  { name: "Philips", slug: "philips", logo: "/images/brands/philips.svg", category: "Home interiors", productCount: 197 },
  { name: "Canon", slug: "canon", logo: "/images/brands/canon.svg", category: "Electronics", productCount: 142 },
  { name: "Lenovo", slug: "lenovo", logo: "/images/brands/lenovo.svg", category: "Electronics", productCount: 231 },
  { name: "LG", slug: "lg", logo: "/images/brands/lg.svg", category: "Electronics", productCount: 205 },
  { name: "Xiaomi", slug: "xiaomi", logo: "/images/brands/xiaomi.svg", category: "Gadgets", productCount: 318 },
  { name: "Bosch", slug: "bosch", logo: "/images/brands/bosch.svg", category: "Tools, equipments", productCount: 176 },
  { name: "IKEA", slug: "ikea", logo: "/images/brands/ikea.svg", category: "Home interiors", productCount: 402 },
];

/** Marketplace's own storefront brands. */
export const marketplaceBrands: Brand[] = [
  { name: "Novatek", slug: "novatek", logo: "/images/brands/novatek.svg", category: "Electronics", productCount: 312 },
  { name: "Luxora", slug: "luxora", logo: "/images/brands/luxora.svg", category: "Home interiors", productCount: 148 },
  { name: "Zenvia", slug: "zenvia", logo: "/images/brands/zenvia.svg", category: "Sports and outdoor", productCount: 96 },
  { name: "Vertex", slug: "vertex", logo: "/images/brands/vertex.svg", category: "Electronics", productCount: 240 },
  { name: "Orbita", slug: "orbita", logo: "/images/brands/orbita.svg", category: "Gadgets", productCount: 187 },
  { name: "Casaro", slug: "casaro", logo: "/images/brands/casaro.svg", category: "Home interiors", productCount: 74 },
  { name: "Elementa", slug: "elementa", logo: "/images/brands/elementa.svg", category: "Tools, equipments", productCount: 129 },
  { name: "Nordika", slug: "nordika", logo: "/images/brands/nordika.svg", category: "Clothes and wear", productCount: 203 },
  { name: "Pulsewear", slug: "pulsewear", logo: "/images/brands/pulsewear.svg", category: "Clothes and wear", productCount: 158 },
  { name: "Astraline", slug: "astraline", logo: "/images/brands/astraline.svg", category: "Gadgets", productCount: 88 },
  { name: "Kivotech", slug: "kivotech", logo: "/images/brands/kivotech.svg", category: "Electronics", productCount: 266 },
  { name: "Bravado", slug: "bravado", logo: "/images/brands/bravado.svg", category: "Sports and outdoor", productCount: 61 },
];

/** Every brand on the marketplace — drives the /brands directory. */
export const brands: Brand[] = [...popularBrands, ...marketplaceBrands];
