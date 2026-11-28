
import 'dotenv/config';
import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
 
const categories = [
  { name: 'Mobiles', description: 'Smartphones and mobile accessories' },
  { name: 'Laptops', description: 'Laptops for work, study and gaming' },
  { name: 'Electronics', description: 'Electronic gadgets and accessories' },
  { name: 'Fashion', description: 'Clothing, footwear and fashion essentials' },
  { name: 'Men', description: 'Men clothing, shoes and accessories' },
  { name: 'Women', description: 'Women clothing, footwear and accessories' },
  { name: 'Home & Kitchen', description: 'Home appliances and kitchen essentials' },
  { name: 'Beauty', description: 'Beauty, skincare and personal care products' },
  { name: 'Books', description: 'Books, educational and learning materials' },
  { name: 'Sports', description: 'Sports, fitness and outdoor equipment' },
  { name: 'Grocery', description: 'Daily essentials and grocery products' },
  { name: 'Accessories', description: 'Everyday accessories and lifestyle products' }
];
const products = [
  // MOBILES
  {
    name: 'Google Pixel 8',
    category: 'Mobiles',
    brand: 'Google',
    price: 54999,
    stock: 16,
    description: 'Smartphone with intelligent photography and a clean Android experience.',
    imageUrl: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=800'
  },
  {
    name: 'Samsung Galaxy A55',
    category: 'Mobiles',
    brand: 'Samsung',
    price: 36999,
    stock: 24,
    description: 'Stylish smartphone with a vivid display and dependable performance.',
    imageUrl: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800'
  },
  {
    name: 'Nothing Phone 2a',
    category: 'Mobiles',
    brand: 'Nothing',
    price: 23999,
    stock: 21,
    description: 'Distinctive smartphone design with a smooth display and capable cameras.',
    imageUrl: 'https://images.unsplash.com/photo-1592899677977-9c10ca588bbd?w=800'
  },

  // LAPTOPS
  {
    name: 'Lenovo IdeaPad Slim 5',
    category: 'Laptops',
    brand: 'Lenovo',
    price: 69990,
    stock: 11,
    description: 'Slim laptop for productivity, learning and entertainment.',
    imageUrl: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800'
  },
  {
    name: 'Acer Aspire 7',
    category: 'Laptops',
    brand: 'Acer',
    price: 57990,
    stock: 13,
    description: 'Versatile laptop for work, creative tasks and everyday computing.',
    imageUrl: 'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=800'
  },
  {
    name: 'ASUS Zenbook 14 OLED',
    category: 'Laptops',
    brand: 'ASUS',
    price: 89990,
    stock: 8,
    description: 'Premium lightweight laptop with a vivid OLED display.',
    imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800'
  },

  // ELECTRONICS
  {
    name: 'Apple AirPods Pro',
    category: 'Electronics',
    brand: 'Apple',
    price: 24900,
    stock: 17,
    description: 'Wireless earbuds with active noise cancellation and immersive audio.',
    imageUrl: 'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=800'
  },
  {
    name: 'Logitech MX Master 3S Mouse',
    category: 'Electronics',
    brand: 'Logitech',
    price: 8995,
    stock: 19,
    description: 'Ergonomic wireless mouse designed for precise and comfortable work.',
    imageUrl: 'https://images.unsplash.com/photo-1527814050087-3793815479db?w=800'
  },
  {
    name: 'Samsung Monitor 27 Inch',
    category: 'Electronics',
    brand: 'Samsung',
    price: 15999,
    stock: 9,
    description: 'Large desktop monitor for productivity, study and entertainment.',
    imageUrl: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800'
  },

  // FASHION
  {
    name: 'Cotton Polo T-Shirt',
    category: 'Fashion',
    brand: 'U.S. Polo Assn.',
    price: 1199,
    stock: 42,
    description: 'Classic cotton polo shirt for a smart casual look.',
    imageUrl: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800'
  },
  {
    name: 'Canvas Everyday Shoes',
    category: 'Fashion',
    brand: 'Converse',
    price: 2499,
    stock: 26,
    description: 'Versatile canvas shoes for relaxed everyday outfits.',
    imageUrl: 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=800'
  },
  {
    name: 'Travel Duffel Bag',
    category: 'Fashion',
    brand: 'Puma',
    price: 1899,
    stock: 23,
    description: 'Spacious duffel bag for gym sessions and short trips.',
    imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800'
  },

  // MEN
  {
    name: 'Men Denim Jacket',
    category: 'Men',
    brand: 'Levis',
    price: 2999,
    stock: 18,
    description: 'Classic denim jacket that pairs easily with casual outfits.',
    imageUrl: 'https://images.unsplash.com/photo-1516257984-b1b4d707412e?w=800'
  },
  {
    name: 'Men Chino Trousers',
    category: 'Men',
    brand: 'Van Heusen',
    price: 1799,
    stock: 27,
    description: 'Comfortable chino trousers for office and weekend styling.',
    imageUrl: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=800'
  },
  {
    name: 'Men Running Track Pants',
    category: 'Men',
    brand: 'Adidas',
    price: 1499,
    stock: 31,
    description: 'Lightweight track pants for workouts and casual comfort.',
    imageUrl: 'https://images.unsplash.com/photo-1552902865-b72c031ac5ea?w=800'
  },

  // WOMEN
  {
    name: 'Women Crossbody Bag',
    category: 'Women',
    brand: 'Lavie',
    price: 1599,
    stock: 22,
    description: 'Compact crossbody bag for daily essentials and outings.',
    imageUrl: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800'
  },
  {
    name: 'Women Running Jacket',
    category: 'Women',
    brand: 'Nike',
    price: 2799,
    stock: 14,
    description: 'Lightweight active jacket for outdoor training and running.',
    imageUrl: 'https://images.unsplash.com/photo-1548624149-f0f1cce8e8c5?w=800'
  },
  {
    name: 'Women Classic Sandals',
    category: 'Women',
    brand: 'Bata',
    price: 1299,
    stock: 29,
    description: 'Easy-to-wear sandals for everyday comfort.',
    imageUrl: 'https://images.unsplash.com/photo-1562273138-f46be4ebdf33?w=800'
  },

  // HOME & KITCHEN
  {
    name: 'Stainless Steel Water Bottle',
    category: 'Home & Kitchen',
    brand: 'Milton',
    price: 699,
    stock: 38,
    description: 'Reusable stainless steel bottle for home, office and travel.',
    imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800'
  },
  {
    name: 'Ceramic Dinner Set',
    category: 'Home & Kitchen',
    brand: 'Corelle',
    price: 2999,
    stock: 10,
    description: 'Elegant dinnerware set for everyday meals and gatherings.',
    imageUrl: 'https://images.unsplash.com/photo-1603199506016-b9a594b593c0?w=800'
  },
  {
    name: 'Digital Air Fryer',
    category: 'Home & Kitchen',
    brand: 'Philips',
    price: 7999,
    stock: 7,
    description: 'Convenient air fryer for preparing crispy meals with less oil.',
    imageUrl: 'https://images.unsplash.com/photo-1585515320310-259814833e62?w=800'
  },

  // BEAUTY
  {
    name: 'Vitamin C Face Serum',
    category: 'Beauty',
    brand: 'Minimalist',
    price: 699,
    stock: 33,
    description: 'Daily facial serum for a simple skincare routine.',
    imageUrl: 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=800'
  },
  {
    name: 'Body Lotion',
    category: 'Beauty',
    brand: 'Nivea',
    price: 349,
    stock: 45,
    description: 'Moisturizing body lotion for everyday skin care.',
    imageUrl: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=800'
  },
  {
    name: 'Hair Care Shampoo',
    category: 'Beauty',
    brand: "L'Oreal",
    price: 499,
    stock: 28,
    description: 'Everyday shampoo for a refreshed hair-care routine.',
    imageUrl: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=800'
  },

  // BOOKS
  {
    name: 'The Alchemist',
    category: 'Books',
    brand: 'HarperCollins',
    price: 299,
    stock: 34,
    description: 'An inspirational novel about following your dreams.',
    imageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=800'
  },
  {
    name: 'Rich Dad Poor Dad',
    category: 'Books',
    brand: 'Plata Publishing',
    price: 399,
    stock: 29,
    description: 'A popular introduction to personal finance and money habits.',
    imageUrl: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=800'
  },

  // SPORTS
  {
    name: 'Resistance Bands Set',
    category: 'Sports',
    brand: 'Boldfit',
    price: 599,
    stock: 36,
    description: 'Versatile resistance bands for strength and mobility workouts.',
    imageUrl: 'https://images.unsplash.com/photo-1599058917212-d750089e4a0e?w=800'
  },
  {
    name: 'Cricket Bat',
    category: 'Sports',
    brand: 'SG',
    price: 2499,
    stock: 12,
    description: 'Quality cricket bat for practice sessions and recreational play.',
    imageUrl: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=800'
  },

  // GROCERY
  {
    name: 'Extra Virgin Olive Oil 1L',
    category: 'Grocery',
    brand: 'Figaro',
    price: 899,
    stock: 20,
    description: 'Versatile olive oil for cooking and salad preparation.',
    imageUrl: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=800'
  },

  // ACCESSORIES
  {
    name: 'Wireless Charging Pad',
    category: 'Accessories',
    brand: 'Anker',
    price: 1499,
    stock: 18,
    description: 'Compact wireless charging pad for compatible smartphones and earbuds.',
    imageUrl: 'https://images.unsplash.com/photo-1591290619762-c5885f3c6f4b?w=800'
  }
];
async function seedCatalog() {
  try {
    const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;

if (!mongoUri) {
  throw new Error('MONGODB_URI is missing from the backend environment');
}
    await mongoose.connect(mongoUri);
    console.log('MongoDB connected');

    const categoryIds = new Map();

    for (const categoryData of categories) {
      const category = await Category.findOneAndUpdate(
        { name: categoryData.name },
        { $set: { ...categoryData, active: true } },
        { upsert: true, new: true, runValidators: true }
      );

      categoryIds.set(categoryData.name, category._id);
    }

    console.log(`Categories seeded: ${categoryIds.size}`);

    let productCount = 0;

    for (const productData of products) {
      const categoryId = categoryIds.get(productData.category);

      if (!categoryId) {
        throw new Error(`Category not found: ${productData.category}`);
      }

      const { category, ...productFields } = productData;

      await Product.findOneAndUpdate(
        { name: productData.name },
        { $set: { ...productFields, category: categoryId, active: true } },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
      );

      productCount++;
    }

    console.log(`Products seeded: ${productCount}`);
    console.log('ShopSphere catalog seeding completed successfully.');
  } catch (error) {
    console.error('Catalog seeding failed:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedCatalog();
