import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const products = [
  { name: "سیب قرمز دماوند", description: "سیب تازه و آبدار", price: 65000, category: "میوه", image: "/images/apple.jpg", stock: 120 },
  { name: "موز وارداتی", description: "موز رسیده با کیفیت عالی", price: 90000, category: "میوه", image: "/images/banana.jpg", stock: 80 },
  { name: "پرتقال جنوب", description: "پرتقال آبدار و شیرین", price: 55000, category: "میوه", image: "/images/orange.jpg", stock: 150 },
  { name: "انگور بیدانه", description: "انگور تازه و شیرین", price: 120000, category: "میوه", image: "/images/grape.jpg", stock: 60 },
  { name: "گوشت گوسفندی", description: "گوشت تازه، مناسب کباب", price: 850000, category: "گوشت", image: "/images/lamb.jpg", stock: 30 },
  { name: "گوشت گاوی", description: "گوشت گاو تازه و کم‌چرب", price: 650000, category: "گوشت", image: "/images/beef.jpg", stock: 35 },
  { name: "مرغ تازه", description: "مرغ کامل تازه", price: 120000, category: "گوشت", image: "/images/chicken.jpg", stock: 60 },
];

async function main() {
  console.log("🌱 Seeding database...");
  await prisma.product.deleteMany();
  await prisma.product.createMany({ data: products });
  console.log(`✅ Seeded ${products.length} products`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
