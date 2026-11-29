export const dynamic = 'force-dynamic';
import { prisma } from "../lib/prisma";
import AddToCartButton from "./components/AddToCartButton";

export default async function Home() {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <main style={{ padding: '20px' }}>
      <h1>فروشگاه هایپر پدیده</h1>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px' }}>
        {products.map((product) => (
          <div key={product.id} style={{ border: '1px solid #ccc', padding: '15px', width: '250px' }}>
            <h2>{product.name}</h2>
            <p>{product.description}</p>
            <p><strong>قیمت: {product.price.toLocaleString("fa-IR")} تومان</strong></p>
            <AddToCartButton product={product} />
          </div>
        ))}
      </div>
    </main>
  );
}
