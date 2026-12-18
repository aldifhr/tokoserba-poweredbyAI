export interface ProductVariant {
  id: string;
  name: string;
  price: number;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  rating: number;
  description: string;
  emoji: string;
  imageUrl: string;
  variants?: ProductVariant[];
}

export const CATEGORIES = ["All", "Electronics", "Household", "Sports", "Beauty"];

export const PRODUCTS: Product[] = [
  { id: "p01", name: "Bluetooth Noise-Cancelling Headphones", category: "Electronics", price: 899000, stock: 14, rating: 4.8, description: "Wireless headphones with active noise cancellation, up to 40 hours of battery life, and comfortable ear cushions for extended wear.", emoji: "🎧", imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80&auto=format&fit=crop", variants: [{ id: "hitam", name: "Black", price: 899000, stock: 6 }, { id: "putih", name: "White", price: 899000, stock: 5 }, { id: "biru", name: "Blue", price: 929000, stock: 3 }] },
  { id: "p02", name: "Smartwatch Fit Series 5", category: "Electronics", price: 1499000, stock: 8, rating: 4.7, description: "A smartwatch with heart-rate monitoring, sleep tracking, and water resistance for everyday activities.", emoji: "⌚", imageUrl: "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=800&q=80&auto=format&fit=crop" },
  { id: "p03", name: "RGB Mechanical Keyboard 75%", category: "Electronics", price: 649000, stock: 20, rating: 4.6, description: "A compact mechanical keyboard with responsive switches and customizable RGB backlighting.", emoji: "⌨️", imageUrl: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&q=80&auto=format&fit=crop", variants: [{ id: "linear", name: "Switch Linear", price: 649000, stock: 8 }, { id: "tactile", name: "Switch Tactile", price: 679000, stock: 7 }, { id: "clicky", name: "Switch Clicky", price: 649000, stock: 5 }] },
  { id: "p04", name: "Ergonomic Wireless Mouse", category: "Electronics", price: 249000, stock: 35, rating: 4.5, description: "A wireless mouse with an ergonomic shape and a precision sensor for work and play.", emoji: "🖱️", imageUrl: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&q=80&auto=format&fit=crop" },
  { id: "p05", name: "4-Liter Digital Air Fryer", category: "Household", price: 749000, stock: 11, rating: 4.7, description: "A digital air fryer with a touch panel and eight cooking programs for crispy results with less oil.", emoji: "🍟", imageUrl: "https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?w=800&q=80&auto=format&fit=crop" },
  { id: "p06", name: "1.5-Liter Glass Blender", category: "Household", price: 429000, stock: 17, rating: 4.4, description: "A blender with a thick glass jar and stainless-steel blades for juices and kitchen spices.", emoji: "🥤", imageUrl: "https://images.unsplash.com/photo-1585515320310-259814833e62?w=800&q=80&auto=format&fit=crop" },
  { id: "p07", name: "Foldable LED Desk Lamp", category: "Household", price: 159000, stock: 42, rating: 4.3, description: "A foldable LED desk lamp with three brightness levels and USB charging.", emoji: "💡", imageUrl: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&q=80&auto=format&fit=crop" },
  { id: "p08", name: "6-in-1 Kitchen Knife Set", category: "Household", price: 289000, stock: 0, rating: 4.6, description: "A kitchen knife set with a wooden block and sharp blades for everyday cooking.", emoji: "🔪", imageUrl: "https://images.unsplash.com/photo-1593618998160-e34014e67546?w=800&q=80&auto=format&fit=crop" },
  { id: "p09", name: "Non-Slip Yoga Mat 6 mm", category: "Sports", price: 189000, stock: 28, rating: 4.5, description: "A yoga mat with a non-slip surface and 6 mm thickness for joint comfort during practice.", emoji: "🧘", imageUrl: "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=800&q=80&auto=format&fit=crop", variants: [{ id: "ungu", name: "Purple", price: 189000, stock: 10 }, { id: "biru", name: "Blue", price: 189000, stock: 10 }, { id: "hitam", name: "Black", price: 189000, stock: 8 }] },
  { id: "p10", name: "Adjustable Dumbbell 10 kg", category: "Sports", price: 559000, stock: 9, rating: 4.8, description: "A dumbbell with adjustable weight for progressive strength training at home.", emoji: "🏋️", imageUrl: "https://images.unsplash.com/photo-1638536532686-d610adfc8e5c?w=800&q=80&auto=format&fit=crop" },
  { id: "p11", name: "Vitamin C Face Serum 30 ml", category: "Beauty", price: 129000, stock: 50, rating: 4.4, description: "A face serum with vitamin C to help skin look brighter and more even-toned.", emoji: "🧴", imageUrl: "https://images.unsplash.com/photo-1617897903246-719242758050?w=800&q=80&auto=format&fit=crop" },
  { id: "p12", name: "Sunscreen Gel SPF 50 PA++++", category: "Beauty", price: 99000, stock: 63, rating: 4.6, description: "A lightweight, non-sticky gel sunscreen suitable for daily use.", emoji: "☀️", imageUrl: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800&q=80&auto=format&fit=crop" },
  { id: "p13", name: "10-Inch Graphics Tablet", category: "Electronics", price: 1199000, stock: 6, rating: 4.7, description: "A graphics tablet with a pressure-sensitive pen for drawing and digital note-taking.", emoji: "✏️", imageUrl: "https://images.unsplash.com/photo-1586717791821-3f44a563fa4c?w=800&q=80&auto=format&fit=crop" },
  { id: "p14", name: "1.8-Liter Digital Rice Cooker", category: "Household", price: 549000, stock: 15, rating: 4.6, description: "A digital rice cooker with automatic cook, keep-warm, and porridge programs.", emoji: "🍚", imageUrl: "https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?w=800&q=80&auto=format&fit=crop" },
  { id: "p15", name: "Lightweight Running Shoes", category: "Sports", price: 799000, stock: 12, rating: 4.5, description: "Running shoes with cushioned soles and breathable material for comfortable long-distance training.", emoji: "👟", imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80&auto=format&fit=crop", variants: [{ id: "40", name: "Size 40", price: 799000, stock: 3 }, { id: "41", name: "Size 41", price: 799000, stock: 4 }, { id: "42", name: "Size 42", price: 829000, stock: 5 }, { id: "43", name: "Size 43", price: 849000, stock: 0 }] },
  { id: "p16", name: "Eau de Parfum 50 ml", category: "Beauty", price: 349000, stock: 25, rating: 4.8, description: "A long-lasting fragrance with a fresh scent for everyday activities and special occasions.", emoji: "🌸", imageUrl: "https://images.unsplash.com/photo-1541643600914-78b084683601?w=800&q=80&auto=format&fit=crop", variants: [{ id: "30ml", name: "Size 30 ml", price: 249000, stock: 10 }, { id: "50ml", name: "Size 50 ml", price: 349000, stock: 15 }] },
];
