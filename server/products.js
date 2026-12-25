import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(here, 'data');
const dataFile = path.join(dataDir, 'products.json');
let writeQueue = Promise.resolve();

export const PRODUCT_CATEGORIES = ['vehicles', 'books', 'electronics', 'study', 'dorm', 'personal'];

export async function initializeProducts() {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    await fs.access(dataFile);
  } catch {
    // Start empty by design: never invent listings for sellers.
    await fs.writeFile(dataFile, '[]', 'utf8');
  }
}

export async function getProducts() {
  await initializeProducts();
  const raw = await fs.readFile(dataFile, 'utf8');
  const products = JSON.parse(raw);
  return Array.isArray(products) ? products : [];
}

export async function createProduct(input) {
  const media = Array.isArray(input.media) ? input.media : [];
  const firstImage = media.find((item) => item.type === 'image');
  const product = {
    id: `product-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    category: input.category,
    categoryPath: input.categoryPath || '',
    title: input.title,
    price: input.price,
    description: input.description,
    condition: input.condition || '',
    shippingAddress: input.shippingAddress || '',
    contact: input.contact || '',
    media,
    imageUrl: firstImage?.url || input.imageUrl || '',
    sellerId: input.sellerId,
    sellerName: input.sellerName,
    createdAt: new Date().toISOString()
  };

  writeQueue = writeQueue.then(async () => {
    const products = await getProducts();
    products.unshift(product);
    const temporaryFile = dataFile + '.tmp';
    await fs.writeFile(temporaryFile, JSON.stringify(products, null, 2), 'utf8');
    await fs.rename(temporaryFile, dataFile);
  });
  await writeQueue;
  return product;
}
