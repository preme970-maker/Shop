import "./utils/env.js";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { Product } from "./models/Product.js";
import { Category } from "./models/Category.js";
import { Settings } from "./models/Settings.js";
import { Admin } from "./models/Admin.js";
import { slugify } from "./utils/slug.js";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/local_clothing_shop";

const CATEGORY_IMAGES = {
  Men: "/assets/brand/category-men.png",
  Women: "/assets/brand/category-women.png",
  Kids: "/assets/brand/category-kids.png",
  Shoes: "/assets/brand/category-fashion.png",
  Accessories: "/assets/brand/category-accessories.png",
};

const categories = [
  { name: "Men", image: CATEGORY_IMAGES.Men },
  { name: "Women", image: CATEGORY_IMAGES.Women },
  { name: "Kids", image: CATEGORY_IMAGES.Kids },
  { name: "Shoes", image: CATEGORY_IMAGES.Shoes },
  { name: "Accessories", image: CATEGORY_IMAGES.Accessories },
];

const products = [
  {
    name: "Classic White T-Shirt",
    categoryName: "Men",
    price: 29,
    oldPrice: 39,
    sizes: ["S", "M", "L", "XL"],
    colors: ["White", "Black"],
    stock: 25,
    isFeatured: true,
    isNew: true,
    description: "Soft cotton t-shirt, everyday classic fit.",
  },
  {
    name: "Slim Fit Denim Jeans",
    categoryName: "Men",
    price: 79,
    sizes: ["30", "32", "34", "36"],
    colors: ["Blue", "Black"],
    stock: 12,
    isFeatured: true,
    description: "Stretch denim with a modern slim fit.",
  },
  {
    name: "Summer Floral Dress",
    categoryName: "Women",
    price: 89,
    oldPrice: 109,
    sizes: ["S", "M", "L"],
    colors: ["Red", "Yellow"],
    stock: 8,
    isFeatured: true,
    isNew: true,
    description: "Lightweight floral dress, perfect for summer.",
  },
  {
    name: "Oversized Hoodie",
    categoryName: "Women",
    price: 69,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Beige", "Black", "Pink"],
    stock: 18,
    description: "Cozy oversized fleece hoodie.",
  },
  {
    name: "Kids Cartoon Sweatshirt",
    categoryName: "Kids",
    price: 35,
    sizes: ["4Y", "6Y", "8Y", "10Y"],
    colors: ["Blue", "Green"],
    stock: 15,
    isNew: true,
    description: "Soft sweatshirt with fun cartoon print.",
  },
  {
    name: "Running Sneakers",
    categoryName: "Shoes",
    price: 129,
    oldPrice: 149,
    sizes: ["40", "41", "42", "43", "44"],
    colors: ["White", "Black"],
    stock: 10,
    isFeatured: true,
    description: "Lightweight cushioned sneakers for daily wear.",
  },
  {
    name: "Leather Belt",
    categoryName: "Accessories",
    price: 25,
    sizes: ["M", "L"],
    colors: ["Brown", "Black"],
    stock: 30,
    description: "Genuine leather belt with classic buckle.",
  },
  {
    name: "Canvas Tote Bag",
    categoryName: "Accessories",
    price: 19,
    colors: ["Beige", "Black"],
    stock: 0,
    isAvailable: false,
    description: "Sturdy canvas tote, currently out of stock.",
  },
];

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log(`[seed] Connected to ${MONGODB_URI}`);

  await Promise.all([
    Product.deleteMany({}),
    Category.deleteMany({}),
  ]);

  const categoryDocs = await Category.insertMany(
    categories.map((c) => ({ ...c, slug: slugify(c.name) })),
  );
  const byName = new Map(categoryDocs.map((c) => [c.name, c]));

  await Product.insertMany(
    products.map((p, i) => {
      const cat = byName.get(p.categoryName);
      return {
        name: p.name,
        slug: slugify(`${p.name}-${i + 1}`),
        description: p.description || "",
        price: p.price,
        oldPrice: p.oldPrice ?? null,
        category: cat ? cat._id : null,
        images: [CATEGORY_IMAGES[p.categoryName] || CATEGORY_IMAGES.Accessories],
        sizes: p.sizes || [],
        colors: p.colors || [],
        stock: p.stock ?? 10,
        isAvailable: p.isAvailable ?? true,
        isFeatured: p.isFeatured ?? false,
        isNew: p.isNew ?? false,
      };
    }),
  );

  const settings = await Settings.getSingleton();
  Object.assign(settings, {
    businessName: "Boutique Tunisienne",
    phone: "+216 00 000 000",
    whatsapp: "+21600000000",
    address: "123 Avenue Habib Bourguiba, Tunis",
    heroTitle: "Mode locale livrée partout en Tunisie",
    heroSubtitle: "Choisissez vos pièces, votre ville, puis payez à la livraison ou au retrait.",
    deliveryAreas: ["Tunis", "Ariana", "Manouba", "Ben Arous"],
    deliveryFee: 7,
    deliveryEnabled: true,
    pickupEnabled: true,
  });
  settings.heroTitle = "Mode locale livree partout en Tunisie";
  settings.heroSubtitle = "Choisissez vos pieces, votre ville, puis payez a la livraison ou au retrait.";
  await settings.save();

  const username = (process.env.ADMIN_USERNAME || "admin").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "admin123";
  const existing = await Admin.findOne({ username });
  if (!existing) {
    await Admin.create({
      username,
      passwordHash: await bcrypt.hash(password, 12),
      role: "owner",
    });
    console.log(`[seed] Created owner "${username}"`);
  } else {
    if (!existing.role) {
      existing.role = "owner";
      await existing.save();
    }
    console.log(`[seed] Owner "${username}" already exists`);
  }

  console.log(`[seed] Inserted ${categoryDocs.length} categories and ${products.length} products`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
