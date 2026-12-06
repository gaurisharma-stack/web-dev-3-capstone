// Demo data. Run:  npm run seed          (adds data if the DB is empty)
//                  npm run seed:reset    (wipes everything first)
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Category from './models/Category.js';
import Product from './models/Product.js';
import Address from './models/Address.js';
import Order from './models/Order.js';
import { slugify } from './utils/helpers.js';
import { computeTotals } from './utils/pricing.js';

// Keywords per product, used to fetch matching photos (change any of these to improve a result)
// Photos live in client/public/images/<product-slug>.jpg
const imgs = (slug) => [`/images/${slug}.jpg`];

const categories = [
  ['Home Decor', 'Pottery, brass and textiles for the home'],
  ['Kitchen', 'Everyday kitchenware made to last'],
  ['Apparel', 'Block-printed and handwoven clothing'],
  ['Stationery', 'Notebooks, paper and desk goods'],
];

// [name, category, price, mrp, stock, featured, description, variants]
const products = [
  ['Blue Pottery Vase', 'Home Decor', 1499, 1899, 14, true, 'Hand-painted blue pottery vase from Jaipur, fired at low temperature and glazed by hand. No two are identical.', []],
  ['Brass Diya Set of 4', 'Home Decor', 799, 999, 40, true, 'Four hand-cast brass diyas with a warm antique finish. Safe for daily use and festivals.', []],
  ['Terracotta Planter', 'Home Decor', 549, null, 25, false, 'Unglazed terracotta planter with drainage hole. Keeps roots cool in Rajasthan summers.', [{ name: 'Size', options: ['Small', 'Medium', 'Large'] }]],
  ['Jute Floor Runner', 'Home Decor', 1299, 1599, 9, false, 'Handwoven jute runner in a natural herringbone weave. 2 x 6 feet.', []],
  ['Block-Print Table Cloth', 'Home Decor', 1099, null, 18, false, 'Cotton table cloth hand block-printed with natural dyes in Sanganer.', []],
  ['Cast Iron Tawa', 'Kitchen', 1199, 1499, 30, true, 'Pre-seasoned 10 inch cast iron tawa for rotis and dosas. Gets better with use.', []],
  ['Copper Water Bottle', 'Kitchen', 899, null, 50, false, 'Pure copper bottle with a leak-proof cap. 1 litre.', []],
  ['Wooden Spice Box', 'Kitchen', 1349, 1699, 12, true, 'Sheesham wood masala dabba with seven steel bowls and a spoon.', []],
  ['Stoneware Mug Pair', 'Kitchen', 699, null, 3, false, 'Two hand-thrown stoneware mugs in speckled glaze. Dishwasher safe.', []],
  ['Block-Print Cotton Kurta', 'Apparel', 1799, 2299, 35, true, 'Soft cotton kurta with an indigo block print. Relaxed fit, side pockets.', [{ name: 'Size', options: ['S', 'M', 'L', 'XL'] }]],
  ['Handloom Cotton Stole', 'Apparel', 649, null, 60, false, 'Lightweight handloom stole in an undyed cotton and indigo check.', []],
  ['Bandhani Dupatta', 'Apparel', 1399, 1799, 0, false, 'Silk-blend bandhani dupatta tied and dyed by hand in Kutch.', []],
  ['Hand-Bound Notebook', 'Stationery', 349, null, 80, true, 'A5 notebook with 120 pages of handmade cotton rag paper and a stitched spine.', [{ name: 'Cover', options: ['Indigo', 'Ochre', 'Sage'] }]],
  ['Handmade Paper Card Set', 'Stationery', 299, null, 70, false, 'Set of 10 greeting cards on seed paper that can be planted after use.', []],
  ['Wooden Pen Stand', 'Stationery', 449, 549, 22, false, 'Mango wood desk organiser with three compartments.', []],
  ['Leather Bound Journal', 'Stationery', 999, 1299, 16, false, 'Refillable vegetable-tanned leather journal with brass clasp.', []],
];

async function run() {
  await connectDB();
  if (process.argv.includes('--reset')) {
    await mongoose.connection.dropDatabase();
    console.log('Database cleared');
  } else if (await User.exists({})) {
    console.log('Database already has data. Use "npm run seed:reset" to start over.');
    return mongoose.disconnect();
  }

  const mk = async (name, email, password, role) => {
    const u = new User({ name, email, role });
    await u.setPassword(password);
    return u.save();
  };
  const admin = await mk('Store Admin', 'admin@kaarigar.test', 'Admin@123', 'admin');
  const customer = await mk('Asha Sharma', 'customer@kaarigar.test', 'Customer@123', 'customer');
  await mk('Rahul Verma', 'rahul@kaarigar.test', 'Customer@123', 'customer');

  const cats = {};
  for (const [name, description] of categories) cats[name] = await Category.create({ name, slug: slugify(name), description });

  const created = [];
  for (const [name, cat, price, mrp, stock, featured, description, variants] of products) {
    created.push(
      await Product.create({
        name, slug: slugify(name), description, price, ...(mrp && { mrp }), stock, featured, variants,
        images: imgs(slugify(name)), category: cats[cat]._id,
      })
    );
  }

  const address = await Address.create({
    user: customer._id, fullName: 'Asha Sharma', phone: '9876543210', line1: '12 Gandhi Nagar',
    line2: 'Near City Park', city: 'Jaipur', state: 'Rajasthan', pincode: '302015', isDefault: true,
  });

  // One delivered order so the customer can leave a review, and one fresh order for the admin to process.
  const mkOrder = async (picks, orderStatus, paymentMethod, daysAgo) => {
    const items = picks.map(([p, quantity]) => ({
      product: p._id, name: p.name, image: p.images[0], price: p.price, quantity, variant: p.variants[0] ? `${p.variants[0].name}: ${p.variants[0].options[0]}` : '',
    }));
    const totals = computeTotals(items.reduce((s, i) => s + i.price * i.quantity, 0));
    const at = new Date(Date.now() - daysAgo * 864e5);
    const { fullName, phone, line1, line2, city, state, pincode } = address;
    return Order.create({
      orderNumber: `KG-SEED${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      user: customer._id, items, addressSnapshot: { fullName, phone, line1, line2, city, state, pincode }, ...totals,
      paymentMethod, paymentStatus: orderStatus === 'Delivered' || paymentMethod === 'MOCK_CARD' ? 'paid' : 'pending',
      orderStatus, statusHistory: [{ status: 'Placed', at }, ...(orderStatus !== 'Placed' ? [{ status: orderStatus, at }] : [])],
      createdAt: at, updatedAt: at,
    });
  };
  await mkOrder([[created[0], 1], [created[12], 2]], 'Delivered', 'MOCK_CARD', 6);
  await mkOrder([[created[5], 1]], 'Placed', 'COD', 0);

  console.log('\nSeeded.\n  Admin:    admin@kaarigar.test / Admin@123\n  Customer: customer@kaarigar.test / Customer@123\n');
  await mongoose.disconnect();
}

run().catch((e) => { console.error(e); process.exit(1); });
