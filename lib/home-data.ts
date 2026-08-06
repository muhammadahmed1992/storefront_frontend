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
  rating: string;
  image: string;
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

export const footerColumns: FooterColumn[] = [
  { title: "Company", links: ["About Us", "Investors", "Careers", "Blogs and news", "Example"] },
  { title: "Buyers", links: ["Find store", "Registration", "Partnerships", "Gift vouchers", "Example"] },
  { title: "Help", links: ["Contact us", "Live chat", "Documentation", "Download", "Versions"] },
  { title: "Service", links: ["Safe purchase", "Logistics service", "Refund", "Example link", "Something"] },
  { title: "Language", links: ["Español", "Português", "Deutsch", "日本語"] },
];
