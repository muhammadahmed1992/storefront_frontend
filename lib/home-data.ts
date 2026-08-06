export interface SidebarCategory {
  label: string;
  icon: string;
}

export interface DealProduct {
  name: string;
  image: string;
  discount: string;
}

export interface CategoryItem {
  name: string;
  price: string;
  image: string;
}

export interface Product {
  name: string;
  price: string;
  oldPrice?: string;
  rating?: string;
  image: string;
  /** Intrinsic image size; defaults to 500×500. */
  imageWidth?: number;
  imageHeight?: number;
  /** Small pill rendered over the image, e.g. "New". */
  badge?: string;
}

export interface Review {
  name: string;
  location: string;
  rating: number;
  text: string;
  accent: "primary" | "orange" | "green" | "blue";
}

export interface FooterColumn {
  title: string;
  links: string[];
}

export const sidebarCategories: SidebarCategory[] = [
  { label: "Electronics", icon: "/images/icons-product/laptop.svg" },
  { label: "Clothes and wear", icon: "/images/icons-product/tshirt.svg" },
  { label: "Home interiors", icon: "/images/icons-product/sofa.svg" },
  { label: "Books & magazines", icon: "/images/icons-product/book.svg" },
  { label: "Tools, equipments", icon: "/images/icons-product/painting.svg" },
  { label: "Sports and outdoor", icon: "/images/icons-product/ball.svg" },
  { label: "Animal and pets", icon: "/images/icons-product/fish.svg" },
  { label: "Toys for Kids", icon: "/images/icons-product/toy.svg" },
  { label: "More category", icon: "/images/icons-product/more.svg" },
];

export const mainNavLinks = [
  "Recommends",
  "New arrivals",
  "Bestsellers",
  "Gift boxes",
  "Articles",
];

export const dealProducts: DealProduct[] = [
  { name: "The Product name", image: "/images/product-tech/1.png", discount: "-20%" },
  { name: "The Product name", image: "/images/product-tech/2.png", discount: "-5%" },
  { name: "The Product name", image: "/images/product-tech/3.png", discount: "-7%" },
  { name: "The Product name", image: "/images/product-tech/4.png", discount: "-50%" },
  { name: "The Product name", image: "/images/product-tech/5.png", discount: "-20%" },
];

export const homeAndOutdoorItems: CategoryItem[] = [
  { name: "The Product name", price: "USD 25", image: "/images/category/1.jpg" },
  { name: "The Product name", price: "USD 25", image: "/images/category/2.jpg" },
  { name: "The Product name", price: "USD 25", image: "/images/category/3.jpg" },
  { name: "The Product name", price: "USD 980", image: "/images/category/4.jpg" },
  { name: "The Product name", price: "USD 25", image: "/images/category/5.jpg" },
  { name: "The Product name", price: "USD 25", image: "/images/category/6.jpg" },
  { name: "The Product name", price: "USD 125", image: "/images/category/7.jpg" },
  { name: "The Product name", price: "USD 99", image: "/images/category/8.jpg" },
];

export const electronicsItems: CategoryItem[] = [
  { name: "The Product name", price: "USD 25", image: "/images/category/10.jpg" },
  { name: "The Product name", price: "USD 25", image: "/images/category/9.jpg" },
  { name: "The Product name", price: "USD 25", image: "/images/category/8.jpg" },
  { name: "The Product name", price: "USD 980", image: "/images/category/7.jpg" },
  { name: "The Product name", price: "USD 25", image: "/images/category/6.jpg" },
  { name: "The Product name", price: "USD 25", image: "/images/category/5.jpg" },
  { name: "The Product name", price: "USD 125", image: "/images/category/4.jpg" },
  { name: "The Product name", price: "USD 99", image: "/images/category/3.jpg" },
];

export const recommendedProducts: Product[] = [
  { name: "Great product name goes here similar to this", price: "$76.00", rating: "4.5", image: "/images/product-basic/1.png" },
  { name: "Great product name goes here similar to this", price: "$1,970.00", rating: "4.5", image: "/images/product-basic/2.png" },
  { name: "Great product name goes here similar to this", price: "$176.00", rating: "4.5", image: "/images/product-basic/3.png" },
  { name: "Great product name goes here similar to this", price: "$76.00", oldPrice: "$1128.00", rating: "4.5", image: "/images/product-basic/4.png" },
  { name: "Great product name goes here similar to this", price: "$76.00", oldPrice: "$1128.00", rating: "4.5", image: "/images/product-basic/5.png" },
  { name: "Great product name goes here similar to this", price: "$76.00", oldPrice: "$1128.00", rating: "4.5", image: "/images/product-basic/6.png" },
  { name: "Great product name goes here similar to this", price: "$76.00", oldPrice: "$1128.00", rating: "4.5", image: "/images/product-basic/7.png" },
  { name: "Great product name goes here similar to this", price: "$76.00", oldPrice: "$1128.00", rating: "4.5", image: "/images/product-basic/8.png" },
  { name: "Great product name goes here similar to this", price: "$76.00", oldPrice: "$1128.00", rating: "4.5", image: "/images/product-cloth/1.png" },
  { name: "Great product name goes here similar to this", price: "$76.00", oldPrice: "$1128.00", rating: "4.5", image: "/images/product-cloth/2.png" },
];

export const newArrivals: Product[] = [
  { name: "Aluminium tablet with folio stand", price: "$339.00", image: "/images/product-tech/6.png", badge: "New" },
  { name: "Smart home speaker mini", price: "$79.00", image: "/images/product-tech/7.png", badge: "New" },
  { name: "Ruby red smartphone, 128 GB", price: "$629.00", image: "/images/product-tech/9.png", badge: "New" },
  { name: "Cloud white wireless headphones", price: "$119.00", image: "/images/product-tech/10.png" },
  { name: "Cat-ear gaming headset", price: "$59.00", image: "/images/product-tech/12.png", badge: "New" },
  { name: "Classic blue polo shirt", price: "$29.00", image: "/images/product-cloth/4.png" },
  { name: "Sunny knitted sweater", price: "$45.00", image: "/images/product-cloth/7.png", badge: "New" },
  { name: "Low-top court sneakers", price: "$89.00", image: "/images/product-cloth/style-2.png", imageWidth: 400, imageHeight: 300, badge: "New" },
];

export const featuredProducts: Product[] = [
  { name: "Studio wireless over-ear headphones", price: "$249.00", oldPrice: "$299.00", image: "/images/product-tech/11.png" },
  { name: "True wireless earbuds with case", price: "$99.00", image: "/images/product-tech/8.png" },
  { name: "Everyday grey polo", price: "$27.00", image: "/images/product-cloth/5.png" },
  { name: "Olive long-sleeve sweater", price: "$39.00", image: "/images/product-cloth/6.png" },
  { name: "Soft cotton towel set", price: "$24.00", image: "/images/product-cloth/8.png" },
];

export const reviews: Review[] = [
  { name: "Maren Schulz", location: "Berlin, Germany", rating: 5, accent: "primary", text: "Ordering was effortless and the parcel arrived two days early. The product matched the photos exactly — I will definitely shop here again." },
  { name: "Tomás Ferreira", location: "Porto, Portugal", rating: 5, accent: "orange", text: "Great prices and a huge selection. The order tracking kept me informed at every step, from the warehouse to my door." },
  { name: "Aiko Tanaka", location: "Osaka, Japan", rating: 4, accent: "green", text: "The quality of the clothing surprised me for the price. One size exchange was needed and support sorted it out within a day." },
  { name: "Lucas Meyer", location: "Vienna, Austria", rating: 5, accent: "blue", text: "Customer service replied within minutes and helped me pick the right headphones. Honest advice instead of an upsell — rare these days." },
  { name: "Priya Nair", location: "Kochi, India", rating: 5, accent: "primary", text: "Beautiful packaging and everything arrived intact. The refund on a duplicate item was processed faster than promised." },
  { name: "Emma Lindqvist", location: "Malmö, Sweden", rating: 4, accent: "orange", text: "The supplier quote feature saved our small café a lot of time. We ordered equipment from three brands in a single checkout." },
];

export const footerColumns: FooterColumn[] = [
  { title: "Company", links: ["About Us", "Investors", "Careers", "Blogs and news", "Example"] },
  { title: "Buyers", links: ["Find store", "Registration", "Partnerships", "Gift vouchers", "Example"] },
  { title: "Help", links: ["Contact us", "Live chat", "Documentation", "Download", "Versions"] },
  { title: "Service", links: ["Safe purchase", "Logistics service", "Refund", "Example link", "Something"] },
  { title: "Language", links: ["Español", "Português", "Deutsch", "日本語"] },
];
