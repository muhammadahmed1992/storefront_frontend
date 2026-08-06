export interface Brand {
  name: string;
  slug: string;
  logo: string;
  category: string;
  productCount: number;
}

export const brands: Brand[] = [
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
