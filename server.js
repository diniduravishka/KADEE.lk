const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

const MONGO_URI = process.env.MONGO_URI;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash) return false;
  // Backward compatibility if old plain passwords exist in DB
  if (!storedHash.includes(':')) {
    return password === storedHash;
  }
  const [salt, originalHex] = storedHash.split(':');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHex, 'hex');
  if (derivedBuf.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, originalBuf);
}

// 1. User Schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, unique: true, required: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['buyer', 'seller', 'admin'], default: 'buyer' },
  date: { type: Date, default: Date.now }
});
const User = mongoose.model('User', userSchema);

// 2. Product Schema
const productSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: 'High quality genuine product with islandwide fast delivery.' },
  price: { type: Number, required: true, min: 0 },
  category: { type: String, required: true, trim: true },
  image: { type: String, default: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500' },
  sellerName: { type: String, default: 'KADEE Verified Seller' },
  sellerEmail: { type: String, required: true, lowercase: true, trim: true },
  rating: { type: Number, default: 4.8 },
  reviewsCount: { type: Number, default: 75 }
});
const Product = mongoose.model('Product', productSchema);

// 3. Order Schema (Includes Buyer Details + Seller Details per Item)
const orderSchema = new mongoose.Schema({
  orderCode: { type: String, unique: true },
  buyerName: { type: String, required: true, trim: true },
  buyerEmail: { type: String, required: true, lowercase: true, trim: true },
  buyerPhone: { type: String, required: true, trim: true },
  deliveryAddress: { type: String, required: true, trim: true },
  items: [{
    productId: String,
    title: String,
    price: Number,
    qty: Number,
    sellerName: String,
    sellerEmail: String
  }],
  totalAmount: { type: Number, required: true, min: 0 },
  paymentMethod: { type: String, default: 'Cash on Delivery' },
  status: { type: String, enum: ['Processing', 'Shipped', 'Delivered', 'Cancelled'], default: 'Processing' },
  date: { type: Date, default: Date.now }
});
const Order = mongoose.model('Order', orderSchema);

// 4. Site Views Schema (Daily Analytics)
const siteViewSchema = new mongoose.Schema({
  dateKey: { type: String, unique: true }, // YYYY-MM-DD
  views: { type: Number, default: 0 }
});
const SiteView = mongoose.model('SiteView', siteViewSchema);

function getTodayKey(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

async function seedDatabase() {
  try {
    const admins = [
      {
        name: 'Dinidu ravishka',
        email: 'diniduravishka649@gmail.com',
        password: process.env.ADMIN1_PASSWORD || 'ACD172aus@kc',
        role: 'admin'
      },
      {
        name: 'Maheshi herath',
        email: 'Maheshiiherath35@gmail.com',
        password: process.env.ADMIN2_PASSWORD || 'PMD1512hmp#@qc',
        role: 'admin'
      }
    ];

    for (const admin of admins) {
      const existing = await User.findOne({ email: admin.email.toLowerCase() });
      if (!existing) {
        await User.create({
          ...admin,
          email: admin.email.toLowerCase(),
          password: hashPassword(admin.password)
        });
      }
    }

    const count = await Product.countDocuments();
    if (count === 0) {
      await Product.insertMany([
        {
          title: 'AirPods Pro (2nd Gen)',
          description: 'Active Noise Cancellation, Transparency mode, MagSafe Charging Case with Spatial Audio.',
          price: 49990,
          category: 'Mobiles',
          image: 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=500',
          sellerName: 'Dinidu ravishka',
          sellerEmail: 'diniduravishka649@gmail.com',
          rating: 4.8,
          reviewsCount: 120
        },
        {
          title: 'Samsung Galaxy A56 5G',
          description: '6.6" Super AMOLED 120Hz Display, 50MP OIS Triple Camera, 5000mAh Fast Charging Battery.',
          price: 89990,
          category: 'Mobiles',
          image: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=500',
          sellerName: 'Dinidu ravishka',
          sellerEmail: 'diniduravishka649@gmail.com',
          rating: 4.7,
          reviewsCount: 98
        },
        {
          title: 'Nike Air Force 1 Low',
          description: 'Classic crisp leather upper with Nike Air cushioning for all-day comfort and street style.',
          price: 34990,
          category: 'Fashion',
          image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500',
          sellerName: 'Maheshi herath',
          sellerEmail: 'maheshi@example.com',
          rating: 4.6,
          reviewsCount: 77
        },
        {
          title: 'Waterproof Laptop Backpack',
          description: 'Fits up to 15.6-inch laptops, USB charging port, anti-theft back pocket and ergonomic straps.',
          price: 7990,
          category: 'Home & Living',
          image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500',
          sellerName: 'Dinidu ravishka',
          sellerEmail: 'diniduravishka649@gmail.com',
          rating: 4.5,
          reviewsCount: 60
        },
        {
          title: 'AMOLED Smart Watch Ultra',
          description: 'Bluetooth calling, heart rate & SpO2 monitoring, 100+ sports modes, 7-day battery life.',
          price: 19990,
          category: 'Electronics',
          image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500',
          sellerName: 'Maheshi herath',
          sellerEmail: 'maheshi@example.com',
          rating: 4.6,
          reviewsCount: 85
        },
        {
          title: 'Studio Wireless Headphones',
          description: 'Deep bass, 40-hour battery life, foldable cushioned earcups with built-in HD mic.',
          price: 12990,
          category: 'Electronics',
          image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500',
          sellerName: 'Dinidu ravishka',
          sellerEmail: 'diniduravishka649@gmail.com',
          rating: 4.5,
          reviewsCount: 72
        }
      ]);
      console.log('Luxury Gold theme products seeded successfully!');
    }

    // Seed initial 7-day site view history if empty so chart looks clean immediately
    const viewDocs = await SiteView.countDocuments();
    if (viewDocs === 0) {
      const sampleCounts = [42, 68, 55, 91, 114, 138, 165];
      for (let i = 6; i >= 0; i--) {
        await SiteView.create({
          dateKey: getTodayKey(-i),
          views: sampleCounts[6 - i]
        });
      }
    }
  } catch (err) {
    console.error('Error in database seeding:', err);
  }
}

if (MONGO_URI) {
  mongoose.connect(MONGO_URI)
    .then(() => {
      console.log('MongoDB Connected Successfully to KADEE.LK Marketplace!');
      seedDatabase();
    })
    .catch((err) => console.error('MongoDB Connection Error:', err));
} else {
  console.error('MONGO_URI is missing in environment variables!');
}

// --- API ROUTES ---

// Record a page view
app.post('/api/views/hit', async (req, res) => {
  try {
    const today = getTodayKey(0);
    const updated = await SiteView.findOneAndUpdate(
      { dateKey: today },
      { $inc: { views: 1 } },
      { upsert: true, new: true }
    );
    res.json({ success: true, todayViews: updated.views });
  } catch (err) {
    res.status(500).json({ error: 'Failed to record view' });
  }
});

app.post('/api/register', async (req, res) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    const role = req.body?.role === 'seller' ? 'seller' : 'buyer';

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'Email already registered!' });
    }

    const newUser = new User({
      name,
      email,
      password: hashPassword(password),
      role
    });
    await newUser.save();

    res.json({
      success: true,
      message: 'Registration successful!',
      user: { name: newUser.name, email: newUser.email, role: newUser.role }
    });
  } catch (err) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const loginInput = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const passwordInput = typeof req.body?.password === 'string' ? req.body.password.trim() : '';

    if (!loginInput || !passwordInput) {
      return res.status(400).json({ error: 'Email/username and password are required.' });
    }

    const user = await User.findOne({
      $or: [{ email: loginInput.toLowerCase() }, { name: loginInput }]
    });

    if (!user || !verifyPassword(passwordInput, user.password)) {
      return res.status(400).json({ error: 'Invalid username/email or password!' });
    }

    res.json({
      success: true,
      user: { name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find({}).sort({ _id: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const { title, description, price, category, image, sellerEmail } = req.body || {};
    const numericPrice = Number(price);

    if (!title || Number.isNaN(numericPrice) || numericPrice < 0 || !category || !sellerEmail) {
      return res.status(400).json({ error: 'Title, valid price, category, and sellerEmail are required.' });
    }

    const seller = await User.findOne({
      email: String(sellerEmail).trim().toLowerCase(),
      role: { $in: ['seller', 'admin'] }
    });
    if (!seller) {
      return res.status(403).json({ error: 'Only registered sellers or admins can add products.' });
    }

    const newProduct = new Product({
      title: String(title).trim(),
      description: description && String(description).trim()
        ? String(description).trim()
        : 'Genuine product with warranty and islandwide delivery.',
      price: numericPrice,
      category: String(category).trim(),
      image: image && String(image).trim()
        ? String(image).trim()
        : 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500',
      sellerName: seller.name,
      sellerEmail: seller.email
    });
    await newProduct.save();
    res.json({ success: true, message: 'Product added successfully!', product: newProduct });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add product' });
  }
});

app.put('/api/products/:id', async (req, res) => {
  try {
    const { title, description, price, category, image, sellerEmail } = req.body || {};
    const requester = await User.findOne({ email: String(sellerEmail || '').trim().toLowerCase() });
    if (!requester) return res.status(403).json({ error: 'Unauthorized' });

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    if (requester.role !== 'admin' && product.sellerEmail !== requester.email) {
      return res.status(403).json({ error: 'You can only edit your own products.' });
    }

    if (title) product.title = String(title).trim();
    if (description) product.description = String(description).trim();
    if (price !== undefined && !Number.isNaN(Number(price))) product.price = Number(price);
    if (category) product.category = String(category).trim();
    if (image) product.image = String(image).trim();

    await product.save();
    res.json({ success: true, product });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update product' });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    const sellerEmail = String(req.query?.email || '').trim().toLowerCase();
    const requester = await User.findOne({ email: sellerEmail });
    if (!requester) return res.status(403).json({ error: 'Unauthorized' });

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    if (requester.role !== 'admin' && product.sellerEmail !== requester.email) {
      return res.status(403).json({ error: 'You can only delete your own products.' });
    }

    await Product.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

app.post('/api/checkout', async (req, res) => {
  try {
    const { buyerName, buyerEmail, buyerPhone, deliveryAddress, items, paymentMethod } = req.body || {};
    if (!buyerName || !buyerEmail || !buyerPhone || !deliveryAddress || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Name, email, phone, address, and cart items are required.' });
    }

    const sanitizedItems = [];
    for (const item of items) {
      const dbProd = item.productId ? await Product.findById(item.productId).catch(() => null) : null;
      sanitizedItems.push({
        productId: String(item.productId || ''),
        title: dbProd ? dbProd.title : String(item.title || 'Item'),
        price: dbProd ? dbProd.price : Math.max(0, Number(item.price) || 0),
        qty: Math.max(1, parseInt(item.qty, 10) || 1),
        sellerName: dbProd ? dbProd.sellerName : (item.sellerName || 'KADEE Seller'),
        sellerEmail: dbProd ? dbProd.sellerEmail : (item.sellerEmail || 'diniduravishka649@gmail.com')
      });
    }

    const computedTotal = sanitizedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    const orderCode = 'KD-' + Math.floor(100000 + Math.random() * 900000);

    const newOrder = new Order({
      orderCode,
      buyerName: String(buyerName).trim(),
      buyerEmail: String(buyerEmail).trim().toLowerCase(),
      buyerPhone: String(buyerPhone).trim(),
      deliveryAddress: String(deliveryAddress).trim(),
      items: sanitizedItems,
      totalAmount: computedTotal,
      paymentMethod: paymentMethod || 'Cash on Delivery'
    });
    await newOrder.save();
    res.json({ success: true, message: 'Order placed successfully!', order: newOrder });
  } catch (err) {
    res.status(500).json({ error: 'Checkout failed' });
  }
});

// Get buyer's own orders
app.get('/api/orders/my', async (req, res) => {
  try {
    const email = String(req.query?.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ error: 'Email required' });
    const orders = await Order.find({ buyerEmail: email }).sort({ date: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Track single order by orderCode
app.get('/api/orders/track/:code', async (req, res) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    const order = await Order.findOne({ orderCode: code });
    if (!order) return res.status(404).json({ error: 'Order ID not found!' });
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: 'Failed to track order' });
  }
});

// Admin: Update Order Status
app.put('/api/admin/orders/:id/status', async (req, res) => {
  try {
    const { email, status } = req.body || {};
    const adminUser = await User.findOne({ email: String(email || '').trim().toLowerCase(), role: 'admin' });
    if (!adminUser) return res.status(403).json({ error: 'Admin access required.' });

    const allowed = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];
    if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });

    const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true });
    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status' });
  }
});

app.get('/api/admin/stats', async (req, res) => {
  try {
    const requesterEmail = String(req.query?.email || '').trim().toLowerCase();
    const adminUser = requesterEmail
      ? await User.findOne({ email: requesterEmail, role: 'admin' })
      : null;

    if (!adminUser) {
      return res.status(403).json({ error: 'Admin access required.' });
    }

    const totalUsers = await User.countDocuments();
    const buyerCount = await User.countDocuments({ role: 'buyer' });
    const sellerCount = await User.countDocuments({ role: 'seller' });
    const adminCount = await User.countDocuments({ role: 'admin' });
    const products = await Product.find({}).sort({ _id: -1 });
    const orders = await Order.find({}).sort({ date: -1 });
    const sellers = await User.find({ role: { $in: ['seller', 'admin'] } }).select('name email role date');

    // Last 7 days views
    const viewHistory = [];
    for (let i = 6; i >= 0; i--) {
      const key = getTodayKey(-i);
      const doc = await SiteView.findOne({ dateKey: key });
      viewHistory.push({ dateKey: key, views: doc ? doc.views : 0 });
    }
    const allViewsDocs = await SiteView.find({});
    const totalSiteViews = allViewsDocs.reduce((sum, v) => sum + (v.views || 0), 0);

    res.json({
      totalUsers,
      buyerCount,
      sellerCount,
      adminCount,
      productCount: products.length,
      products,
      orders,
      sellers,
      viewHistory,
      totalSiteViews
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// --- FRONTEND UI ---
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>KADEE.LK - Online Marketplace</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
        <style>
            @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap');
            body { font-family: 'Poppins', sans-serif; background-color: #0b0b0b; color: #fff; overflow-x: hidden; }
            .gold-text { color: #f3ba2f; }
            .gold-bg { background: linear-gradient(135deg, #f5d77f 0%, #d4af37 50%, #aa820a 100%); color: #000; }
            .gold-border { border-color: #f3ba2f; }

            .luxury-curved-bg {
                background-color: #050505;
                background-image:
                    radial-gradient(circle at 0% 0%, rgba(212, 175, 55, 0.25) 0%, transparent 40%),
                    radial-gradient(circle at 100% 90%, rgba(212, 175, 55, 0.2) 0%, transparent 45%),
                    linear-gradient(135deg, #111 0%, #050505 100%);
                position: relative;
            }
            .luxury-curved-bg::before {
                content: '';
                position: absolute;
                top: 0; left: 0; width: 45%; height: 250px;
                background: radial-gradient(ellipse at top left, rgba(243, 186, 47, 0.35) 0%, rgba(0,0,0,0) 70%);
                border-bottom-right-radius: 100% 80%;
                pointer-events: none;
                z-index: 1;
            }
            .luxury-curved-bg::after {
                content: '';
                position: absolute;
                bottom: 0; right: 0; width: 50%; height: 300px;
                background: radial-gradient(ellipse at bottom right, rgba(243, 186, 47, 0.25) 0%, rgba(0,0,0,0) 70%);
                border-top-left-radius: 100% 80%;
                pointer-events: none;
                z-index: 1;
            }
        </style>
    </head>
    <body class="luxury-curved-bg text-white">

        <!-- Top Header Bar -->
        <div class="bg-[#101010] text-xs py-2 px-6 flex flex-wrap justify-between items-center gap-2 border-b border-zinc-800 relative z-20">
            <div class="flex items-center space-x-6 text-zinc-300">
                <span><i class="fa-solid fa-phone gold-text mr-1"></i> +94 72 0483 805</span>
                <span class="hidden sm:inline"><i class="fa-solid fa-envelope gold-text mr-1"></i> diniduravishka649@gmail.com</span>
            </div>
            <div class="flex space-x-4 items-center font-medium">
                <span id="userDisplay" class="text-amber-200 font-bold"></span>
                <button onclick="openTrackModal()" class="hover:gold-text transition"><i class="fa-solid fa-truck-fast gold-text mr-1"></i>Track Order</button>
                <span class="text-zinc-600">|</span>
                <a href="#footer" class="hover:gold-text transition">Help</a>
                <span class="text-zinc-600">|</span>
                <a href="#heroBanner" class="hover:gold-text transition">About Us</a>
            </div>
        </div>

        <!-- Main Header -->
        <header id="mainHeader" class="bg-[#0b0b0b]/95 backdrop-blur-md py-4 shadow-xl sticky top-0 z-40 border-b border-zinc-800">
            <div class="container mx-auto px-6 flex items-center justify-between gap-4">
                <a href="/" class="text-2xl sm:text-3xl font-black tracking-wider flex items-center gap-2">
                    <div class="gold-bg p-2 rounded-xl shadow"><i class="fa-solid fa-store"></i></div>
                    KADEE<span class="gold-text">.LK</span>
                </a>

                <div class="flex-1 max-w-2xl relative hidden md:block" id="searchBarContainer">
                    <input type="search" id="searchInput" autocomplete="off" oninput="searchProducts()" placeholder="Search for products, brands, categories..." class="w-full py-3 px-5 rounded-l-xl text-gray-900 focus:outline-none shadow-inner font-medium">
                    <button onclick="searchProducts()" class="absolute right-0 top-0 gold-bg px-8 py-3 rounded-r-xl font-extrabold hover:opacity-90 transition shadow">
                        <i class="fa-solid fa-search"></i>
                    </button>
                </div>

                <div class="flex items-center space-x-2 sm:space-x-4">
                    <button id="myOrdersBtn" onclick="openMyOrdersModal()" class="hidden bg-zinc-900 hover:bg-zinc-800 text-white px-3 py-2 rounded-xl font-bold text-xs sm:text-sm border border-zinc-700 transition flex items-center gap-1.5">
                        <i class="fa-solid fa-box gold-text"></i> <span class="hidden sm:inline">My Orders</span>
                    </button>
                    <button id="adminDashboardBtn" onclick="toggleAdminDashboard()" class="hidden bg-zinc-900 hover:bg-zinc-800 text-white px-3 py-2 rounded-xl font-bold text-xs sm:text-sm shadow transition flex items-center gap-1.5 border gold-border">
                        <i class="fa-solid fa-gauge-high gold-text"></i> <span>Admin</span>
                    </button>
                    <button id="sellerDashboardBtn" onclick="openSellerModal()" class="hidden gold-bg text-black px-3 py-2 rounded-xl font-bold text-xs sm:text-sm shadow transition flex items-center gap-1.5">
                        <i class="fa-solid fa-box-archive"></i> <span>Seller Hub</span>
                    </button>
                    <button id="authBtn" onclick="openAuthModal('login')" class="flex items-center gap-2 hover:gold-text font-semibold text-xs sm:text-sm">
                        <i class="fa-solid fa-user text-lg gold-text"></i> Login / Register
                    </button>
                    <button id="logoutBtn" onclick="logout()" class="hidden bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-xl font-bold text-xs sm:text-sm">Logout</button>
                    <div id="cartIconWrapper" class="cursor-pointer flex items-center gap-2 gold-bg text-black px-3 sm:px-4 py-2 rounded-xl transition shadow font-bold" onclick="toggleCart()">
                        <i class="fa-solid fa-cart-shopping text-lg"></i>
                        <span id="cartCount" class="bg-black text-amber-300 rounded-full px-2 py-0.5 text-xs font-black">0</span>
                        <span id="cartTotalText" class="font-extrabold text-xs sm:text-sm hidden sm:inline">Rs. 0</span>
                    </div>
                </div>
            </div>
            <!-- Mobile Search -->
            <div class="container mx-auto px-6 mt-3 md:hidden">
                <input type="search" id="mobileSearchInput" oninput="searchProducts(this.value)" placeholder="Search products..." class="w-full py-2.5 px-4 rounded-xl text-gray-900 text-sm font-medium outline-none">
            </div>
        </header>

        <!-- Navigation Bar -->
        <nav id="categoriesNav" class="bg-[#121212] border-t border-zinc-800 shadow-sm sticky top-[76px] z-30">
            <div class="container mx-auto px-6 py-3 flex items-center justify-between overflow-x-auto text-sm font-bold text-zinc-300">
                <div class="flex space-x-6 items-center whitespace-nowrap">
                    <button onclick="filterCategory('All')" class="gold-bg text-black px-4 py-2 rounded-xl flex items-center gap-2 shadow font-extrabold"><i class="fa-solid fa-bars"></i> All Categories</button>
                    <button onclick="filterCategory('All')" class="hover:gold-text flex items-center gap-1"><i class="fa-solid fa-house gold-text"></i> Home</button>
                    <button onclick="filterCategory('Mobiles')" class="hover:gold-text">Mobiles</button>
                    <button onclick="filterCategory('Electronics')" class="hover:gold-text flex items-center gap-1"><i class="fa-solid fa-tag gold-text"></i> Electronics</button>
                    <button onclick="filterCategory('Fashion')" class="hover:gold-text flex items-center gap-1"><i class="fa-solid fa-shirt gold-text"></i> Fashion</button>
                    <button onclick="filterCategory('Home')" class="hover:gold-text flex items-center gap-1"><i class="fa-solid fa-box gold-text"></i> Home & Living</button>
                    <a href="#footer" class="hover:gold-text flex items-center gap-1"><i class="fa-solid fa-envelope gold-text"></i> Contact</a>
                </div>
            </div>
        </nav>

        <!-- ==================== ADMIN MASTER CONTROL CENTER ==================== -->
        <div id="adminDirectDashboard" class="hidden container mx-auto px-6 my-8 text-gray-900 relative z-20">
            <div class="bg-white p-6 sm:p-8 rounded-3xl shadow-2xl border-2 border-amber-500">
                <div class="flex flex-wrap justify-between items-center gap-4 mb-6 pb-4 border-b">
                    <div>
                        <h3 class="text-2xl sm:text-3xl font-black text-black flex items-center gap-3">
                            <i class="fa-solid fa-shield-halved gold-text"></i> KADEE.LK Master Admin Control Center
                        </h3>
                        <p class="text-xs text-gray-500 mt-1">Live Site Analytics, Seller Products, Buyer Orders & User Management</p>
                    </div>
                    <div class="flex items-center gap-3">
                        <button onclick="openAdminDashboard()" class="bg-amber-100 hover:bg-amber-200 text-amber-900 px-4 py-2 rounded-xl font-bold text-xs transition">
                            <i class="fa-solid fa-rotate mr-1"></i> Refresh Data
                        </button>
                        <button onclick="logout()" class="bg-red-600 text-white px-4 py-2 rounded-xl font-bold text-xs hover:bg-red-700 transition">Logout Admin</button>
                    </div>
                </div>

                <!-- Summary Stats Cards -->
                <div class="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-8">
                    <div class="bg-purple-50 p-5 rounded-2xl border border-purple-200 text-center shadow-sm">
                        <h4 class="text-gray-600 font-bold text-xs uppercase">Total Site Views</h4>
                        <p id="directAdminTotalViews" class="text-3xl font-black text-purple-700 mt-2">0</p>
                    </div>
                    <div class="bg-amber-50 p-5 rounded-2xl border border-amber-200 text-center shadow-sm">
                        <h4 class="text-gray-600 font-bold text-xs uppercase">Total Users</h4>
                        <p id="directAdminTotalUsers" class="text-3xl font-black text-black mt-2">0</p>
                    </div>
                    <div class="bg-blue-50 p-5 rounded-2xl border border-blue-200 text-center shadow-sm">
                        <h4 class="text-gray-600 font-bold text-xs uppercase">Total Buyers</h4>
                        <p id="directAdminBuyerCount" class="text-3xl font-black text-blue-700 mt-2">0</p>
                    </div>
                    <div class="bg-emerald-50 p-5 rounded-2xl border border-emerald-200 text-center shadow-sm">
                        <h4 class="text-gray-600 font-bold text-xs uppercase">Total Sellers</h4>
                        <p id="directAdminSellerCount" class="text-3xl font-black text-emerald-700 mt-2">0</p>
                    </div>
                    <div class="bg-orange-50 p-5 rounded-2xl border border-orange-200 text-center shadow-sm col-span-2 sm:col-span-1">
                        <h4 class="text-gray-600 font-bold text-xs uppercase">Total Products</h4>
                        <p id="directAdminProdCount" class="text-3xl font-black text-orange-600 mt-2">0</p>
                    </div>
                </div>

                <!-- Site Views Graph + User Ratio -->
                <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                    <div class="lg:col-span-2 bg-gray-50 p-6 rounded-2xl border border-gray-200 shadow-inner">
                        <h4 class="font-black text-base mb-4 text-gray-900 flex items-center gap-2">
                            <i class="fa-solid fa-chart-line text-purple-600"></i> Site Views Analytics (Last 7 Days)
                        </h4>
                        <div class="bg-white p-4 rounded-xl border h-64">
                            <canvas id="siteViewsChart"></canvas>
                        </div>
                    </div>

                    <div class="bg-gray-50 p-6 rounded-2xl border border-gray-200 shadow-inner flex flex-col justify-between">
                        <div>
                            <h4 class="font-black text-base mb-4 text-gray-900 flex items-center gap-2">
                                <i class="fa-solid fa-users gold-text"></i> Marketplace Ratio
                            </h4>
                            <div class="bg-white p-4 rounded-xl border shadow-sm mb-4">
                                <div class="flex justify-between font-bold text-xs text-gray-700 mb-2">
                                    <span>Buyers</span>
                                    <span id="directBuyerRatioText" class="text-blue-600 font-black">0%</span>
                                </div>
                                <div class="w-full bg-gray-100 rounded-full h-4 overflow-hidden">
                                    <div id="directBuyerBar" class="bg-blue-600 h-4 rounded-full transition-all duration-700" style="width: 0%"></div>
                                </div>
                            </div>
                            <div class="bg-white p-4 rounded-xl border shadow-sm">
                                <div class="flex justify-between font-bold text-xs text-gray-700 mb-2">
                                    <span>Sellers</span>
                                    <span id="directSellerRatioText" class="text-amber-600 font-black">0%</span>
                                </div>
                                <div class="w-full bg-gray-100 rounded-full h-4 overflow-hidden">
                                    <div id="directSellerBar" class="gold-bg h-4 rounded-full transition-all duration-700" style="width: 0%"></div>
                                </div>
                            </div>
                        </div>
                        <div class="bg-amber-50 border border-amber-200 rounded-xl p-4 mt-4 text-xs text-amber-900">
                            <p class="font-bold"><i class="fa-solid fa-circle-info mr-1"></i> Live Revenue Summary</p>
                            <p id="adminTotalRevenue" class="text-lg font-black text-black mt-1">Rs. 0</p>
                        </div>
                    </div>
                </div>

                <!-- Seller Products & Seller Names Table -->
                <div class="mb-8">
                    <h4 class="font-black text-lg mb-3 text-gray-900 flex items-center gap-2">
                        <i class="fa-solid fa-store text-amber-600"></i> Sellers & Listed Products (Baduwa & Sell Karana Kenage Nama)
                    </h4>
                    <div class="overflow-x-auto bg-gray-50 rounded-2xl border border-gray-200">
                        <table class="w-full text-left text-xs sm:text-sm">
                            <thead class="bg-gray-900 text-amber-300 uppercase text-xs">
                                <tr>
                                    <th class="p-3">Product (Baduwa)</th>
                                    <th class="p-3">Category</th>
                                    <th class="p-3">Price</th>
                                    <th class="p-3">Seller Name (Sell Karana Kena)</th>
                                    <th class="p-3">Seller Email</th>
                                    <th class="p-3 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody id="adminSellerProductsTable" class="divide-y divide-gray-200 bg-white">
                                <tr><td colspan="6" class="p-4 text-center text-gray-400">Loading products...</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Customer Orders with Full Buyer Details + Seller Details -->
                <div>
                    <h4 class="font-black text-lg mb-3 text-gray-900 flex items-center gap-2">
                        <i class="fa-solid fa-receipt text-green-600"></i> Orders, Buyer Details & Item Sellers (Baduwa Ganna Kenage Details)
                    </h4>
                    <div id="directAdminOrdersList" class="space-y-4 text-sm">
                        <p class="text-gray-400">Loading orders...</p>
                    </div>
                </div>
            </div>
        </div>

        <!-- Hero Section -->
        <div id="heroBanner" class="container mx-auto px-6 mt-8 relative z-10">
            <div class="flex flex-col md:flex-row justify-between items-center py-8">
                <div class="max-w-xl">
                    <h1 class="text-4xl md:text-5xl font-black mb-3">Welcome to <br><span class="gold-text">KADEE.LK</span></h1>
                    <p class="text-xl font-bold mb-2">Your One-Stop Online Marketplace</p>
                    <p class="text-zinc-400 text-sm mb-6">Shop from thousands of products with trust, islandwide fast delivery, and Cash on Delivery.</p>
                    <div class="flex flex-wrap gap-3">
                        <button onclick="document.getElementById('mainProductSection').scrollIntoView({ behavior: 'smooth' })" class="gold-bg font-extrabold px-8 py-3.5 rounded-2xl shadow-xl hover:opacity-90 transition flex items-center gap-2">
                            Shop Now <i class="fa-solid fa-arrow-right"></i>
                        </button>
                        <button onclick="openAuthModal('register')" class="bg-zinc-900 border border-amber-500/50 text-amber-300 font-bold px-6 py-3.5 rounded-2xl hover:bg-zinc-800 transition">
                            Become a Seller
                        </button>
                    </div>
                </div>
                <div class="mt-8 md:mt-0 flex flex-col items-center">
                    <div class="bg-[#121212]/95 backdrop-blur-md p-8 rounded-3xl border border-amber-500/50 shadow-2xl relative text-center">
                        <div class="absolute -top-3 -right-3 gold-bg text-xs font-black px-3 py-1 rounded-full shadow">EXPRESS CART</div>
                        <i class="fa-solid fa-cart-shopping text-7xl gold-text mb-4"></i>
                        <p class="text-xs font-bold text-zinc-300">Fast Islandwide Checkout</p>
                    </div>
                    <div class="flex flex-wrap justify-center gap-3 mt-6">
                        <div class="bg-[#121212] px-4 py-2 rounded-full flex items-center gap-2 border border-zinc-800 text-xs shadow">
                            <i class="fa-solid fa-check gold-text"></i> Secure Payment
                        </div>
                        <div class="bg-[#121212] px-4 py-2 rounded-full flex items-center gap-2 border border-zinc-800 text-xs shadow">
                            <i class="fa-solid fa-check gold-text"></i> Fast Delivery
                        </div>
                        <div class="bg-[#121212] px-4 py-2 rounded-full flex items-center gap-2 border border-zinc-800 text-xs shadow">
                            <i class="fa-solid fa-check gold-text"></i> Easy Returns
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Categories Icons Row -->
        <div id="categoryIconsRow" class="container mx-auto px-6 my-10 relative z-10">
            <div class="bg-[#121212] p-6 rounded-3xl grid grid-cols-3 sm:grid-cols-5 md:grid-cols-10 gap-4 text-center border border-zinc-800 shadow-2xl">
                <div onclick="filterCategory('Mobiles')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg p-4 rounded-2xl transition mx-auto w-14 h-14 flex items-center justify-center mb-2"><i class="fa-solid fa-mobile-screen text-xl gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Mobiles</span>
                </div>
                <div onclick="filterCategory('Laptops')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg p-4 rounded-2xl transition mx-auto w-14 h-14 flex items-center justify-center mb-2"><i class="fa-solid fa-laptop text-xl gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Laptops</span>
                </div>
                <div onclick="filterCategory('Electronics')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg p-4 rounded-2xl transition mx-auto w-14 h-14 flex items-center justify-center mb-2"><i class="fa-solid fa-plug text-xl gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Electronics</span>
                </div>
                <div onclick="filterCategory('Fashion')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg p-4 rounded-2xl transition mx-auto w-14 h-14 flex items-center justify-center mb-2"><i class="fa-solid fa-shirt text-xl gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Fashion</span>
                </div>
                <div onclick="filterCategory('Home')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg p-4 rounded-2xl transition mx-auto w-14 h-14 flex items-center justify-center mb-2"><i class="fa-solid fa-house text-xl gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Home & Living</span>
                </div>
                <div onclick="filterCategory('Beauty')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg p-4 rounded-2xl transition mx-auto w-14 h-14 flex items-center justify-center mb-2"><i class="fa-solid fa-spray-can-sparkles text-xl gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Beauty</span>
                </div>
                <div onclick="filterCategory('Sports')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg p-4 rounded-2xl transition mx-auto w-14 h-14 flex items-center justify-center mb-2"><i class="fa-solid fa-futbol text-xl gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Sports</span>
                </div>
                <div onclick="filterCategory('Toys')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg p-4 rounded-2xl transition mx-auto w-14 h-14 flex items-center justify-center mb-2"><i class="fa-solid fa-gamepad text-xl gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Toys</span>
                </div>
                <div onclick="filterCategory('Books')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg p-4 rounded-2xl transition mx-auto w-14 h-14 flex items-center justify-center mb-2"><i class="fa-solid fa-book text-xl gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Books</span>
                </div>
                <div onclick="filterCategory('All')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg p-4 rounded-2xl transition mx-auto w-14 h-14 flex items-center justify-center mb-2"><i class="fa-solid fa-ellipsis text-xl gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">More</span>
                </div>
            </div>
        </div>

        <!-- Main Product Section -->
        <main id="mainProductSection" class="container mx-auto px-6 my-10 relative z-10">
            <div class="flex justify-between items-center mb-6">
                <h2 id="sectionHeading" class="text-xl font-bold flex items-center gap-2"><i class="fa-solid fa-star gold-text"></i> Featured Products</h2>
                <button onclick="filterCategory('All')" class="text-sm font-semibold text-zinc-400 hover:gold-text flex items-center gap-1">View All <i class="fa-solid fa-arrow-right"></i></button>
            </div>

            <div id="productGrid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                <div class="text-center col-span-full py-16 text-zinc-400 font-medium">Loading products...</div>
            </div>
        </main>

        <!-- Footer -->
        <footer id="footer" class="bg-[#121212] pt-12 pb-6 border-t border-zinc-800 mt-16 text-sm relative z-10">
            <div class="container mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
                <div>
                    <a href="/" class="text-2xl font-black tracking-wider flex items-center gap-2 mb-4">
                        <div class="gold-bg p-1.5 rounded-lg shadow"><i class="fa-solid fa-store"></i></div>
                        KADEE<span class="gold-text">.LK</span>
                    </a>
                    <p class="text-zinc-400 text-xs leading-relaxed">Shop Smart... Live Better... Sri Lanka's Trusted Online Marketplace.</p>
                </div>
                <div>
                    <h4 class="font-bold mb-4 text-white">Quick Links</h4>
                    <ul class="space-y-2 text-zinc-400 text-xs">
                        <li><a href="#heroBanner" class="hover:gold-text"><i class="fa-solid fa-house gold-text mr-1"></i> Home</a></li>
                        <li><a href="#categoryIconsRow" class="hover:gold-text"><i class="fa-solid fa-bars gold-text mr-1"></i> Categories</a></li>
                        <li><button onclick="openTrackModal()" class="hover:gold-text"><i class="fa-solid fa-truck gold-text mr-1"></i> Track Order</button></li>
                        <li><a href="#footer" class="hover:gold-text"><i class="fa-solid fa-envelope gold-text mr-1"></i> Contact Us</a></li>
                    </ul>
                </div>
                <div>
                    <h4 class="font-bold mb-4 text-white">Customer Support</h4>
                    <ul class="space-y-2 text-zinc-400 text-xs">
                        <li><i class="fa-solid fa-phone gold-text mr-1"></i> +94 72 0483 805</li>
                        <li><i class="fa-solid fa-envelope gold-text mr-1"></i> diniduravishka649@gmail.com</li>
                        <li><i class="fa-solid fa-clock gold-text mr-1"></i> Mon - Sat: 8.00 AM - 8.00 PM</li>
                    </ul>
                </div>
                <div>
                    <h4 class="font-bold mb-4 text-white">Follow Us</h4>
                    <div class="flex space-x-3">
                        <a href="#" class="w-8 h-8 bg-zinc-900 border border-zinc-700 rounded-full flex items-center justify-center hover:gold-bg hover:text-black transition"><i class="fa-brands fa-facebook-f text-xs"></i></a>
                        <a href="#" class="w-8 h-8 bg-zinc-900 border border-zinc-700 rounded-full flex items-center justify-center hover:gold-bg hover:text-black transition"><i class="fa-brands fa-instagram text-xs"></i></a>
                        <a href="https://wa.me/94720483805" target="_blank" class="w-8 h-8 bg-zinc-900 border border-zinc-700 rounded-full flex items-center justify-center hover:gold-bg hover:text-black transition"><i class="fa-brands fa-whatsapp text-xs"></i></a>
                        <a href="#" class="w-8 h-8 bg-zinc-900 border border-zinc-700 rounded-full flex items-center justify-center hover:gold-bg hover:text-black transition"><i class="fa-brands fa-tiktok text-xs"></i></a>
                    </div>
                </div>
            </div>
            <div class="container mx-auto px-6 pt-6 border-t border-zinc-800 flex flex-col sm:flex-row justify-between items-center text-xs text-zinc-400">
                <p>&copy; 2026 KADEE.LK. All rights reserved.</p>
                <p class="mt-2 sm:mt-0 flex items-center gap-1">Powered by <i class="fa-solid fa-heart text-red-500"></i> KADEE.LK</p>
            </div>
        </footer>

        <!-- ==================== PRODUCT DETAIL POPUP MODAL ==================== -->
        <div id="productDetailModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl relative border border-amber-500">
                <button onclick="closeProductDetailModal()" class="absolute top-4 right-4 bg-black/70 text-white w-9 h-9 rounded-full font-bold text-xl flex items-center justify-center hover:bg-black">&times;</button>
                <div class="grid grid-cols-1 md:grid-cols-2">
                    <img id="detailImg" src="" alt="Product" class="w-full h-72 md:h-full object-cover bg-gray-100">
                    <div class="p-6 flex flex-col justify-between">
                        <div>
                            <span id="detailCategory" class="text-xs font-bold uppercase px-2.5 py-1 rounded-full bg-amber-100 text-amber-800"></span>
                            <h3 id="detailTitle" class="text-2xl font-black text-black mt-3"></h3>
                            <p id="detailRating" class="text-xs text-amber-600 font-bold mt-1"></p>
                            <p id="detailPrice" class="text-2xl font-black text-amber-700 mt-3"></p>
                            <p id="detailDesc" class="text-xs text-gray-600 mt-3 leading-relaxed"></p>
                            <div class="mt-4 p-3 bg-gray-50 rounded-xl border text-xs">
                                <p class="text-gray-500">Sold By:</p>
                                <p id="detailSeller" class="font-bold text-gray-900"></p>
                            </div>
                        </div>
                        <button id="detailAddBtn" class="mt-6 w-full gold-bg py-3 rounded-xl font-black shadow hover:opacity-90 transition">
                            <i class="fa-solid fa-cart-plus mr-1"></i> Add to Cart
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- ==================== AUTH MODAL ==================== -->
        <div id="authModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-8 rounded-3xl w-full max-w-md shadow-2xl relative border border-amber-500">
                <button onclick="closeAuthModal()" class="absolute top-4 right-4 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
                <h3 id="authTitle" class="text-2xl font-black mb-6 text-black">Login to KADEE.LK</h3>

                <form id="authForm" onsubmit="submitAuth(event)" class="space-y-4">
                    <div id="registerFields" class="hidden space-y-4">
                        <div>
                            <label class="block text-xs font-bold text-gray-600 mb-1">Full Name</label>
                            <input type="text" id="regName" autocomplete="off" placeholder="Dinidu ravishka" class="w-full p-3 border rounded-xl outline-none">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-gray-600 mb-1">Account Role</label>
                            <select id="regRole" class="w-full p-3 border rounded-xl outline-none">
                                <option value="buyer">Buyer (Customer)</option>
                                <option value="seller">Seller (Vendor Hub)</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-gray-600 mb-1">Email or Username</label>
                        <input type="text" id="authEmail" required autocomplete="off" placeholder="you@example.com" class="w-full p-3 border rounded-xl outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-600 mb-1">Password</label>
                        <input type="password" id="authPassword" required autocomplete="off" placeholder="••••••••" class="w-full p-3 border rounded-xl outline-none">
                    </div>

                    <p id="authError" class="text-red-600 text-xs font-semibold hidden"></p>

                    <button type="submit" id="authSubmitBtn" class="w-full gold-bg py-3 rounded-xl font-black shadow hover:opacity-90 transition">
                        Login
                    </button>
                </form>

                <div class="mt-4 text-center text-xs text-gray-600">
                    <button type="button" id="toggleAuthModeBtn" onclick="toggleAuthMode()" class="font-bold text-amber-700 hover:underline">
                        Need an account? Register here
                    </button>
                </div>
            </div>
        </div>

        <!-- ==================== SELLER HUB MODAL (ADD / EDIT / DELETE) ==================== -->
        <div id="sellerModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-6 sm:p-8 rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl relative border border-amber-500">
                <button onclick="closeSellerModal()" class="absolute top-4 right-4 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
                <h3 class="text-2xl font-black mb-4 text-black flex items-center gap-2"><i class="fa-solid fa-store gold-text"></i> Seller Hub - Manage Products</h3>

                <form onsubmit="saveSellerProduct(event)" class="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-gray-50 p-4 rounded-2xl border mb-6">
                    <input type="hidden" id="editProdId">
                    <input type="text" id="prodTitle" required placeholder="Product Title" class="p-3 border rounded-xl outline-none text-sm">
                    <input type="number" id="prodPrice" required min="1" placeholder="Price (Rs.)" class="p-3 border rounded-xl outline-none text-sm">
                    <select id="prodCategory" class="p-3 border rounded-xl outline-none text-sm">
                        <option value="Mobiles">Mobiles</option>
                        <option value="Laptops">Laptops</option>
                        <option value="Electronics">Electronics</option>
                        <option value="Fashion">Fashion</option>
                        <option value="Home & Living">Home & Living</option>
                        <option value="Beauty">Beauty</option>
                        <option value="Sports">Sports</option>
                    </select>
                    <input type="url" id="prodImage" placeholder="Image URL (https://...)" class="p-3 border rounded-xl outline-none text-sm">
                    <textarea id="prodDesc" rows="2" placeholder="Product Description..." class="sm:col-span-2 p-3 border rounded-xl outline-none text-sm"></textarea>
                    <div class="sm:col-span-2 flex gap-2">
                        <button type="submit" id="sellerFormBtn" class="flex-1 gold-bg py-3 rounded-xl font-black shadow text-sm">Publish Product</button>
                        <button type="button" id="cancelEditBtn" onclick="resetSellerForm()" class="hidden bg-gray-200 px-4 py-3 rounded-xl font-bold text-sm">Cancel Edit</button>
                    </div>
                </form>

                <h4 class="font-bold text-sm text-gray-700 mb-2">Your Listed Products</h4>
                <div id="sellerMyProductsList" class="space-y-2 text-xs"></div>
            </div>
        </div>

        <!-- ==================== CHECKOUT MODAL ==================== -->
        <div id="checkoutModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-6 sm:p-8 rounded-3xl w-full max-w-md shadow-2xl relative border border-amber-500">
                <button onclick="closeCheckoutModal()" class="absolute top-4 right-4 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
                <h3 class="text-2xl font-black mb-1 text-black">Delivery Details</h3>
                <p class="text-xs text-gray-500 mb-5">Complete your order details for islandwide delivery.</p>

                <form onsubmit="submitCheckout(event)" class="space-y-3">
                    <div>
                        <label class="block text-xs font-bold text-gray-600 mb-1">Full Name</label>
                        <input type="text" id="chkName" required placeholder="Kasun Perera" class="w-full p-3 border rounded-xl outline-none text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-600 mb-1">Email Address</label>
                        <input type="email" id="chkEmail" required placeholder="kasun@example.com" class="w-full p-3 border rounded-xl outline-none text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-600 mb-1">Mobile Number</label>
                        <input type="tel" id="chkPhone" required placeholder="07X XXXXXXX" class="w-full p-3 border rounded-xl outline-none text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-600 mb-1">Delivery Address</label>
                        <textarea id="chkAddress" required rows="2" placeholder="No. 45, Galle Road, Colombo 03" class="w-full p-3 border rounded-xl outline-none text-sm"></textarea>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-600 mb-1">Payment Method</label>
                        <select id="chkPayment" class="w-full p-3 border rounded-xl outline-none text-sm">
                            <option value="Cash on Delivery">Cash on Delivery (COD)</option>
                            <option value="Online Bank Transfer">Online Bank Transfer</option>
                            <option value="Card Payment">Visa / MasterCard</option>
                        </select>
                    </div>

                    <div class="bg-amber-50 p-3 rounded-xl border border-amber-200 flex justify-between items-center font-bold text-sm">
                        <span>Payable Total:</span>
                        <span id="chkTotalAmount" class="text-lg font-black text-amber-800">Rs. 0</span>
                    </div>

                    <button type="submit" class="w-full gold-bg py-3.5 rounded-xl font-black shadow hover:opacity-90 transition">
                        Confirm & Place Order
                    </button>
                </form>
            </div>
        </div>

        <!-- ==================== MY ORDERS MODAL ==================== -->
        <div id="myOrdersModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-6 sm:p-8 rounded-3xl w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-2xl relative border border-amber-500">
                <button onclick="closeMyOrdersModal()" class="absolute top-4 right-4 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
                <h3 class="text-2xl font-black mb-4 text-black"><i class="fa-solid fa-box-open gold-text mr-2"></i>My Orders</h3>
                <div id="myOrdersList" class="space-y-3 text-xs"></div>
            </div>
        </div>

        <!-- ==================== TRACK ORDER MODAL ==================== -->
        <div id="trackOrderModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-6 sm:p-8 rounded-3xl w-full max-w-md shadow-2xl relative border border-amber-500">
                <button onclick="closeTrackModal()" class="absolute top-4 right-4 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
                <h3 class="text-2xl font-black mb-2 text-black">Track Your Order</h3>
                <p class="text-xs text-gray-500 mb-4">Enter your Order ID (e.g. KD-123456) below.</p>
                <div class="flex gap-2">
                    <input type="text" id="trackCodeInput" placeholder="KD-XXXXXX" class="flex-1 p-3 border rounded-xl outline-none uppercase font-bold text-sm">
                    <button onclick="trackOrderNow()" class="gold-bg px-5 rounded-xl font-black text-sm">Track</button>
                </div>
                <div id="trackResult" class="mt-4"></div>
            </div>
        </div>

        <!-- ==================== CART DRAWER ==================== -->
        <div id="cartDrawer" class="fixed inset-y-0 right-0 w-full max-w-sm bg-[#121212] border-l border-zinc-800 shadow-2xl hidden z-50 flex flex-col justify-between p-6">
            <div>
                <div class="flex justify-between items-center pb-4 border-b border-zinc-800">
                    <h3 class="text-xl font-bold flex items-center gap-2"><i class="fa-solid fa-cart-shopping gold-text"></i> Your Cart</h3>
                    <button onclick="toggleCart()" class="text-zinc-400 hover:text-white text-2xl font-bold">&times;</button>
                </div>
                <div id="cartItemsContainer" class="mt-4 space-y-3 max-h-[65vh] overflow-y-auto text-sm"></div>
            </div>
            <div class="pt-4 border-t border-zinc-800 space-y-3">
                <div class="flex justify-between font-bold text-base">
                    <span>Total</span>
                    <span id="drawerTotal" class="gold-text">Rs. 0</span>
                </div>
                <button onclick="openCheckoutModal()" class="w-full gold-bg py-3 rounded-xl font-black shadow hover:opacity-90 transition">
                    Proceed to Checkout
                </button>
            </div>
        </div>

        <script>
            let allProducts = [];
            let cart = JSON.parse(localStorage.getItem('kadee_cart') || '[]');
            let currentUser = JSON.parse(localStorage.getItem('kadee_user') || 'null');
            let isRegisterMode = false;
            let viewsChartInstance = null;

            function formatRs(amount) {
                return 'Rs. ' + Number(amount || 0).toLocaleString('en-LK');
            }

            function saveCart() {
                localStorage.setItem('kadee_cart', JSON.stringify(cart));
            }

            // Record site visit once per session
            if (!sessionStorage.getItem('kadee_visited')) {
                sessionStorage.setItem('kadee_visited', '1');
                fetch('/api/views/hit', { method: 'POST' }).catch(() => {});
            }

            function updateAuthUI() {
                const userDisplay = document.getElementById('userDisplay');
                const authBtn = document.getElementById('authBtn');
                const logoutBtn = document.getElementById('logoutBtn');
                const adminBtn = document.getElementById('adminDashboardBtn');
                const sellerBtn = document.getElementById('sellerDashboardBtn');
                const myOrdersBtn = document.getElementById('myOrdersBtn');
                const adminDash = document.getElementById('adminDirectDashboard');

                if (currentUser) {
                    userDisplay.textContent = currentUser.name + ' (' + currentUser.role.toUpperCase() + ')';
                    authBtn.classList.add('hidden');
                    logoutBtn.classList.remove('hidden');
                    myOrdersBtn.classList.remove('hidden');
                    adminBtn.classList.toggle('hidden', currentUser.role !== 'admin');
                    sellerBtn.classList.toggle('hidden', !['seller', 'admin'].includes(currentUser.role));

                    if (currentUser.role === 'admin') {
                        openAdminDashboard();
                    } else {
                        adminDash.classList.add('hidden');
                    }
                } else {
                    userDisplay.textContent = '';
                    authBtn.classList.remove('hidden');
                    logoutBtn.classList.add('hidden');
                    myOrdersBtn.classList.add('hidden');
                    adminBtn.classList.add('hidden');
                    sellerBtn.classList.add('hidden');
                    adminDash.classList.add('hidden');
                }
            }

            function openAuthModal(mode = 'login') {
                isRegisterMode = mode === 'register';
                syncAuthModalMode();
                document.getElementById('authError').classList.add('hidden');
                document.getElementById('authModal').classList.remove('hidden');
            }

            function closeAuthModal() {
                document.getElementById('authModal').classList.add('hidden');
            }

            function syncAuthModalMode() {
                document.getElementById('authTitle').textContent = isRegisterMode ? 'Create KADEE.LK Account' : 'Login to KADEE.LK';
                document.getElementById('registerFields').classList.toggle('hidden', !isRegisterMode);
                document.getElementById('authSubmitBtn').textContent = isRegisterMode ? 'Register' : 'Login';
                document.getElementById('toggleAuthModeBtn').textContent = isRegisterMode
                    ? 'Already have an account? Login here'
                    : 'Need an account? Register here';
            }

            function toggleAuthMode() {
                isRegisterMode = !isRegisterMode;
                syncAuthModalMode();
            }

            async function submitAuth(e) {
                e.preventDefault();
                const errorEl = document.getElementById('authError');
                errorEl.classList.add('hidden');

                const email = document.getElementById('authEmail').value.trim();
                const password = document.getElementById('authPassword').value.trim();

                try {
                    if (isRegisterMode) {
                        const name = document.getElementById('regName').value.trim();
                        const role = document.getElementById('regRole').value;
                        const res = await fetch('/api/register', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ name, email, password, role })
                        });
                        const data = await res.json();
                        if (!res.ok) throw new Error(data.error || 'Registration failed');
                        isRegisterMode = false;
                        syncAuthModalMode();
                        alert('Registration successful! Please log in.');
                        return;
                    }

                    const res = await fetch('/api/login', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email, password })
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.error || 'Login failed');

                    currentUser = data.user;
                    localStorage.setItem('kadee_user', JSON.stringify(currentUser));
                    updateAuthUI();
                    closeAuthModal();
                } catch (err) {
                    errorEl.textContent = err.message;
                    errorEl.classList.remove('hidden');
                }
            }

            function logout() {
                currentUser = null;
                localStorage.removeItem('kadee_user');
                updateAuthUI();
            }

            // --- SELLER HUB ---
            function openSellerModal() {
                resetSellerForm();
                renderSellerProductsList();
                document.getElementById('sellerModal').classList.remove('hidden');
            }

            function closeSellerModal() {
                document.getElementById('sellerModal').classList.add('hidden');
            }

            function resetSellerForm() {
                document.getElementById('editProdId').value = '';
                document.getElementById('prodTitle').value = '';
                document.getElementById('prodPrice').value = '';
                document.getElementById('prodImage').value = '';
                document.getElementById('prodDesc').value = '';
                document.getElementById('sellerFormBtn').textContent = 'Publish Product';
                document.getElementById('cancelEditBtn').classList.add('hidden');
            }

            function startEditProduct(id) {
                const p = allProducts.find((item) => item._id === id);
                if (!p) return;
                document.getElementById('editProdId').value = p._id;
                document.getElementById('prodTitle').value = p.title;
                document.getElementById('prodPrice').value = p.price;
                document.getElementById('prodCategory').value = p.category;
                document.getElementById('prodImage').value = p.image || '';
                document.getElementById('prodDesc').value = p.description || '';
                document.getElementById('sellerFormBtn').textContent = 'Update Product';
                document.getElementById('cancelEditBtn').classList.remove('hidden');
            }

            async function saveSellerProduct(e) {
                e.preventDefault();
                if (!currentUser) return alert('Please log in first.');

                const editId = document.getElementById('editProdId').value;
                const payload = {
                    title: document.getElementById('prodTitle').value.trim(),
                    price: Number(document.getElementById('prodPrice').value),
                    category: document.getElementById('prodCategory').value,
                    image: document.getElementById('prodImage').value.trim(),
                    description: document.getElementById('prodDesc').value.trim(),
                    sellerEmail: currentUser.email
                };

                const url = editId ? '/api/products/' + editId : '/api/products';
                const method = editId ? 'PUT' : 'POST';

                const res = await fetch(url, {
                    method,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const data = await res.json();
                if (!res.ok) return alert(data.error || 'Failed to save product');

                resetSellerForm();
                await loadProducts();
                renderSellerProductsList();
                if (currentUser.role === 'admin') openAdminDashboard();
            }

            async function deleteSellerProduct(id) {
                if (!confirm('Are you sure you want to delete this product?')) return;
                const res = await fetch('/api/products/' + id + '?email=' + encodeURIComponent(currentUser.email), {
                    method: 'DELETE'
                });
                const data = await res.json();
                if (!res.ok) return alert(data.error || 'Failed to delete');

                await loadProducts();
                renderSellerProductsList();
                if (currentUser.role === 'admin') openAdminDashboard();
            }

            function renderSellerProductsList() {
                if (!currentUser) return;
                const mine = currentUser.role === 'admin'
                    ? allProducts
                    : allProducts.filter((p) => p.sellerEmail === currentUser.email);

                const listEl = document.getElementById('sellerMyProductsList');
                if (mine.length === 0) {
                    listEl.innerHTML = '<p class="text-gray-400">No products listed yet.</p>';
                    return;
                }
                listEl.innerHTML = mine.map((p) => \`
                    <div class="p-3 bg-gray-50 rounded-xl border flex justify-between items-center gap-2">
                        <div>
                            <p class="font-bold text-gray-900">\${p.title}</p>
                            <p class="text-gray-500">\${p.category} • \${formatRs(p.price)}</p>
                        </div>
                        <div class="flex gap-2">
                            <button onclick="startEditProduct('\${p._id}')" class="bg-blue-600 text-white px-2.5 py-1 rounded-lg font-bold">Edit</button>
                            <button onclick="deleteSellerProduct('\${p._id}')" class="bg-red-600 text-white px-2.5 py-1 rounded-lg font-bold">Delete</button>
                        </div>
                    </div>
                \`).join('');
            }

            // --- PRODUCTS & DETAILS POPUP ---
            async function loadProducts() {
                const res = await fetch('/api/products');
                allProducts = await res.json();
                renderProducts(allProducts);
            }

            function renderProducts(list) {
                const grid = document.getElementById('productGrid');
                if (!list || list.length === 0) {
                    grid.innerHTML = '<div class="text-center col-span-full py-12 text-zinc-400">No products found.</div>';
                    return;
                }

                grid.innerHTML = list.map((p) => \`
                    <div class="bg-[#121212] border border-zinc-800 rounded-2xl p-3 flex flex-col justify-between hover:border-amber-500/60 transition shadow-lg">
                        <div class="cursor-pointer" onclick="openProductDetail('\${p._id}')">
                            <img src="\${p.image}" alt="\${p.title}" class="w-full h-36 object-cover rounded-xl mb-3 bg-zinc-900">
                            <span class="text-[11px] text-amber-300 font-semibold">\${p.category}</span>
                            <h3 class="font-bold text-sm text-white line-clamp-1 mt-0.5">\${p.title}</h3>
                            <p class="text-[11px] text-zinc-400 mt-0.5"><i class="fa-solid fa-store text-amber-400 mr-1"></i>\${p.sellerName || 'KADEE Seller'}</p>
                            <p class="text-xs text-zinc-400 mt-1">★ \${p.rating || 4.8} (\${p.reviewsCount || 75})</p>
                        </div>
                        <div class="mt-3 pt-2 border-t border-zinc-800 flex items-center justify-between gap-2">
                            <span class="font-extrabold text-xs gold-text">\${formatRs(p.price)}</span>
                            <button onclick="addToCart('\${p._id}')" class="gold-bg px-2.5 py-1.5 rounded-lg text-xs font-black hover:opacity-90">
                                + Add
                            </button>
                        </div>
                    </div>
                \`).join('');
            }

            function openProductDetail(id) {
                const p = allProducts.find((item) => item._id === id);
                if (!p) return;
                document.getElementById('detailImg').src = p.image;
                document.getElementById('detailCategory').textContent = p.category;
                document.getElementById('detailTitle').textContent = p.title;
                document.getElementById('detailRating').textContent = '★ ' + (p.rating || 4.8) + ' (' + (p.reviewsCount || 75) + ' customer reviews)';
                document.getElementById('detailPrice').textContent = formatRs(p.price);
                document.getElementById('detailDesc').textContent = p.description || 'Genuine quality item with islandwide delivery.';
                document.getElementById('detailSeller').textContent = (p.sellerName || 'KADEE Seller') + ' (' + p.sellerEmail + ')';
                document.getElementById('detailAddBtn').onclick = () => {
                    addToCart(p._id);
                    closeProductDetailModal();
                    toggleCart();
                };
                document.getElementById('productDetailModal').classList.remove('hidden');
            }

            function closeProductDetailModal() {
                document.getElementById('productDetailModal').classList.add('hidden');
            }

            function filterCategory(category) {
                const heading = document.getElementById('sectionHeading');
                if (category === 'All') {
                    heading.innerHTML = '<i class="fa-solid fa-star gold-text"></i> Featured Products';
                    renderProducts(allProducts);
                    return;
                }
                const target = category.toLowerCase();
                const filtered = allProducts.filter((p) => (p.category || '').toLowerCase().includes(target));
                heading.innerHTML = '<i class="fa-solid fa-filter gold-text"></i> ' + category;
                renderProducts(filtered);
            }

            function searchProducts(overrideQuery) {
                const q = (overrideQuery !== undefined ? overrideQuery : document.getElementById('searchInput').value).trim().toLowerCase();
                if (!q) return renderProducts(allProducts);
                const matches = allProducts.filter((p) =>
                    (p.title || '').toLowerCase().includes(q) ||
                    (p.category || '').toLowerCase().includes(q) ||
                    (p.sellerName || '').toLowerCase().includes(q)
                );
                renderProducts(matches);
            }

            // --- CART & CHECKOUT ---
            function addToCart(productId) {
                const prod = allProducts.find((p) => p._id === productId);
                if (!prod) return;
                const existing = cart.find((item) => item.productId === prod._id);
                if (existing) {
                    existing.qty += 1;
                } else {
                    cart.push({
                        productId: prod._id,
                        title: prod.title,
                        price: prod.price,
                        qty: 1,
                        sellerName: prod.sellerName,
                        sellerEmail: prod.sellerEmail
                    });
                }
                saveCart();
                updateCartUI();
            }

            function changeCartQty(productId, delta) {
                const idx = cart.findIndex((i) => i.productId === productId);
                if (idx === -1) return;
                cart[idx].qty += delta;
                if (cart[idx].qty <= 0) {
                    cart.splice(idx, 1);
                }
                saveCart();
                updateCartUI();
            }

            function removeCartItem(productId) {
                cart = cart.filter((i) => i.productId !== productId);
                saveCart();
                updateCartUI();
            }

            function updateCartUI() {
                const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
                const totalAmount = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
                document.getElementById('cartCount').textContent = totalQty;
                document.getElementById('cartTotalText').textContent = formatRs(totalAmount);
                document.getElementById('drawerTotal').textContent = formatRs(totalAmount);

                const container = document.getElementById('cartItemsContainer');
                if (cart.length === 0) {
                    container.innerHTML = '<p class="text-zinc-400 text-center py-8">Your cart is empty.</p>';
                    return;
                }
                container.innerHTML = cart.map((item) => \`
                    <div class="bg-zinc-900 p-3 rounded-xl border border-zinc-800 flex justify-between items-center gap-2">
                        <div class="flex-1">
                            <p class="font-bold text-white text-xs">\${item.title}</p>
                            <p class="text-[11px] text-zinc-400">\${formatRs(item.price)} each</p>
                            <div class="flex items-center gap-2 mt-2">
                                <button onclick="changeCartQty('\${item.productId}', -1)" class="w-6 h-6 bg-zinc-800 rounded text-white font-bold">-</button>
                                <span class="text-xs font-bold">\${item.qty}</span>
                                <button onclick="changeCartQty('\${item.productId}', 1)" class="w-6 h-6 bg-zinc-800 rounded text-white font-bold">+</button>
                                <button onclick="removeCartItem('\${item.productId}')" class="ml-2 text-red-400 hover:text-red-300 text-xs"><i class="fa-solid fa-trash"></i></button>
                            </div>
                        </div>
                        <span class="font-bold gold-text text-xs">\${formatRs(item.price * item.qty)}</span>
                    </div>
                \`).join('');
            }

            function toggleCart() {
                document.getElementById('cartDrawer').classList.toggle('hidden');
            }

            function openCheckoutModal() {
                if (cart.length === 0) return alert('Your cart is empty.');
                const totalAmount = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
                document.getElementById('chkTotalAmount').textContent = formatRs(totalAmount);
                if (currentUser) {
                    document.getElementById('chkName').value = currentUser.name || '';
                    document.getElementById('chkEmail').value = currentUser.email || '';
                }
                document.getElementById('cartDrawer').classList.add('hidden');
                document.getElementById('checkoutModal').classList.remove('hidden');
            }

            function closeCheckoutModal() {
                document.getElementById('checkoutModal').classList.add('hidden');
            }

            async function submitCheckout(e) {
                e.preventDefault();
                const payload = {
                    buyerName: document.getElementById('chkName').value.trim(),
                    buyerEmail: document.getElementById('chkEmail').value.trim(),
                    buyerPhone: document.getElementById('chkPhone').value.trim(),
                    deliveryAddress: document.getElementById('chkAddress').value.trim(),
                    paymentMethod: document.getElementById('chkPayment').value,
                    items: cart
                };

                const res = await fetch('/api/checkout', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const data = await res.json();
                if (!res.ok) return alert(data.error || 'Checkout failed');

                cart = [];
                saveCart();
                updateCartUI();
                closeCheckoutModal();
                alert('Order placed successfully! Your Tracking ID is: ' + data.order.orderCode);
            }

            // --- MY ORDERS & TRACKING ---
            async function openMyOrdersModal() {
                if (!currentUser) return openAuthModal('login');
                document.getElementById('myOrdersModal').classList.remove('hidden');
                const listEl = document.getElementById('myOrdersList');
                listEl.innerHTML = '<p class="text-gray-400">Loading your orders...</p>';

                const res = await fetch('/api/orders/my?email=' + encodeURIComponent(currentUser.email));
                const orders = await res.json();
                if (!orders.length) {
                    listEl.innerHTML = '<p class="text-gray-500">You have not placed any orders yet.</p>';
                    return;
                }
                listEl.innerHTML = orders.map((o) => \`
                    <div class="p-4 bg-gray-50 rounded-2xl border">
                        <div class="flex justify-between items-center mb-2">
                            <span class="font-black text-amber-700">\${o.orderCode || o._id}</span>
                            <span class="px-2.5 py-0.5 rounded-full font-bold bg-amber-100 text-amber-900">\${o.status}</span>
                        </div>
                        <p class="text-gray-600 mb-2">\${o.items.map((i) => i.title + ' ×' + i.qty).join(', ')}</p>
                        <div class="flex justify-between font-bold text-gray-900">
                            <span>\${o.paymentMethod}</span>
                            <span>\${formatRs(o.totalAmount)}</span>
                        </div>
                    </div>
                \`).join('');
            }

            function closeMyOrdersModal() {
                document.getElementById('myOrdersModal').classList.add('hidden');
            }

            function openTrackModal() {
                document.getElementById('trackResult').innerHTML = '';
                document.getElementById('trackOrderModal').classList.remove('hidden');
            }

            function closeTrackModal() {
                document.getElementById('trackOrderModal').classList.add('hidden');
            }

            async function trackOrderNow() {
                const code = document.getElementById('trackCodeInput').value.trim();
                if (!code) return;
                const resultEl = document.getElementById('trackResult');
                resultEl.innerHTML = '<p class="text-xs text-gray-400">Searching...</p>';

                const res = await fetch('/api/orders/track/' + encodeURIComponent(code));
                const data = await res.json();
                if (!res.ok) {
                    resultEl.innerHTML = '<p class="text-xs text-red-600 font-bold">' + (data.error || 'Not found') + '</p>';
                    return;
                }
                resultEl.innerHTML = \`
                    <div class="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs space-y-1">
                        <p class="font-black text-sm text-black">Order: \${data.orderCode}</p>
                        <p>Status: <span class="font-black text-amber-800">\${data.status}</span></p>
                        <p>Buyer: \${data.buyerName} (\${data.buyerPhone})</p>
                        <p>Address: \${data.deliveryAddress}</p>
                        <p class="font-bold pt-1">Total: \${formatRs(data.totalAmount)}</p>
                    </div>
                \`;
            }

            // --- ADMIN MASTER PANEL ---
            function toggleAdminDashboard() {
                const dash = document.getElementById('adminDirectDashboard');
                if (dash.classList.contains('hidden')) {
                    openAdminDashboard();
                } else {
                    dash.classList.add('hidden');
                }
            }

            async function openAdminDashboard() {
                if (!currentUser || currentUser.role !== 'admin') return;
                document.getElementById('adminDirectDashboard').classList.remove('hidden');

                const res = await fetch('/api/admin/stats?email=' + encodeURIComponent(currentUser.email));
                if (!res.ok) return;
                const stats = await res.json();

                document.getElementById('directAdminTotalViews').textContent = stats.totalSiteViews.toLocaleString();
                document.getElementById('directAdminTotalUsers').textContent = stats.totalUsers;
                document.getElementById('directAdminBuyerCount').textContent = stats.buyerCount;
                document.getElementById('directAdminSellerCount').textContent = stats.sellerCount;
                document.getElementById('directAdminProdCount').textContent = stats.productCount;

                const totalRev = stats.orders.reduce((sum, o) => sum + (o.status !== 'Cancelled' ? (o.totalAmount || 0) : 0), 0);
                document.getElementById('adminTotalRevenue').textContent = formatRs(totalRev);

                const denom = (stats.buyerCount + stats.sellerCount) || 1;
                const buyerPct = Math.round((stats.buyerCount / denom) * 100);
                const sellerPct = Math.round((stats.sellerCount / denom) * 100);

                document.getElementById('directBuyerRatioText').textContent = buyerPct + '%';
                document.getElementById('directSellerRatioText').textContent = sellerPct + '%';
                document.getElementById('directBuyerBar').style.width = buyerPct + '%';
                document.getElementById('directSellerBar').style.width = sellerPct + '%';

                // Render Site Views Chart
                const ctx = document.getElementById('siteViewsChart').getContext('2d');
                if (viewsChartInstance) viewsChartInstance.destroy();
                viewsChartInstance = new Chart(ctx, {
                    type: 'line',
                    data: {
                        labels: stats.viewHistory.map((v) => v.dateKey),
                        datasets: [{
                            label: 'Daily Site Views',
                            data: stats.viewHistory.map((v) => v.views),
                            borderColor: '#d4af37',
                            backgroundColor: 'rgba(212, 175, 55, 0.2)',
                            borderWidth: 3,
                            tension: 0.35,
                            fill: true,
                            pointBackgroundColor: '#000',
                            pointRadius: 4
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } },
                        scales: { y: { beginAtZero: true } }
                    }
                });

                // Render Sellers & Products Table
                const prodTable = document.getElementById('adminSellerProductsTable');
                prodTable.innerHTML = stats.products.length
                    ? stats.products.map((p) => \`
                        <tr class="hover:bg-amber-50/50">
                            <td class="p-3 font-bold text-gray-900">\${p.title}</td>
                            <td class="p-3 text-gray-600">\${p.category}</td>
                            <td class="p-3 font-bold text-amber-700">\${formatRs(p.price)}</td>
                            <td class="p-3 font-bold text-gray-900"><i class="fa-solid fa-user-tag text-amber-600 mr-1"></i>\${p.sellerName || 'KADEE Seller'}</td>
                            <td class="p-3 text-gray-500">\${p.sellerEmail}</td>
                            <td class="p-3 text-right">
                                <button onclick="deleteSellerProduct('\${p._id}')" class="bg-red-100 hover:bg-red-600 hover:text-white text-red-700 px-2.5 py-1 rounded-lg font-bold transition">Remove</button>
                            </td>
                        </tr>
                    \`).join('')
                    : '<tr><td colspan="6" class="p-4 text-center text-gray-400">No products available.</td></tr>';

                // Render Full Orders with Buyer Details + Item Sellers
                const ordersEl = document.getElementById('directAdminOrdersList');
                ordersEl.innerHTML = stats.orders.length
                    ? stats.orders.map((o) => \`
                        <div class="p-4 bg-gray-50 rounded-2xl border border-gray-200 shadow-sm">
                            <div class="flex flex-wrap justify-between items-center gap-2 pb-3 border-b border-gray-200">
                                <div>
                                    <span class="font-black text-amber-700 text-base mr-2">\${o.orderCode || 'ORDER'}</span>
                                    <span class="text-xs text-gray-500">\${new Date(o.date).toLocaleString()}</span>
                                </div>
                                <div class="flex items-center gap-2">
                                    <select onchange="updateOrderStatus('\${o._id}', this.value)" class="p-1.5 rounded-lg border text-xs font-bold bg-white">
                                        <option value="Processing" \${o.status === 'Processing' ? 'selected' : ''}>Processing</option>
                                        <option value="Shipped" \${o.status === 'Shipped' ? 'selected' : ''}>Shipped</option>
                                        <option value="Delivered" \${o.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
                                        <option value="Cancelled" \${o.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
                                    </select>
                                    <span class="font-black text-base text-gray-900">\${formatRs(o.totalAmount)}</span>
                                </div>
                            </div>

                            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3 text-xs">
                                <div class="bg-white p-3 rounded-xl border">
                                    <p class="font-black text-gray-800 uppercase mb-1"><i class="fa-solid fa-user-check text-blue-600 mr-1"></i> Buyer Details (Ganna Kena)</p>
                                    <p><span class="text-gray-500">Name:</span> <strong>\${o.buyerName || 'N/A'}</strong></p>
                                    <p><span class="text-gray-500">Phone:</span> <strong>\${o.buyerPhone || 'N/A'}</strong></p>
                                    <p><span class="text-gray-500">Email:</span> \${o.buyerEmail}</p>
                                    <p><span class="text-gray-500">Address:</span> <strong>\${o.deliveryAddress || 'N/A'}</strong></p>
                                    <p><span class="text-gray-500">Payment:</span> \${o.paymentMethod}</p>
                                </div>

                                <div class="bg-white p-3 rounded-xl border">
                                    <p class="font-black text-gray-800 uppercase mb-1"><i class="fa-solid fa-boxes-stacked text-amber-600 mr-1"></i> Ordered Items & Sellers</p>
                                    <div class="space-y-1.5">
                                        \${(o.items || []).map((item) => \`
                                            <div class="p-2 bg-amber-50/60 rounded-lg border border-amber-100">
                                                <p class="font-bold text-gray-900">\${item.title} × \${item.qty} — \${formatRs(item.price * item.qty)}</p>
                                                <p class="text-gray-600">Seller: <strong>\${item.sellerName || 'KADEE Seller'}</strong> (\${item.sellerEmail || ''})</p>
                                            </div>
                                        \`).join('')}
                                    </div>
                                </div>
                            </div>
                        </div>
                    \`).join('')
                    : '<p class="text-gray-400">No orders placed yet.</p>';
            }

            async function updateOrderStatus(orderId, newStatus) {
                const res = await fetch('/api/admin/orders/' + orderId + '/status', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: currentUser.email, status: newStatus })
                });
                if (!res.ok) alert('Failed to update order status');
            }

            updateAuthUI();
            updateCartUI();
            loadProducts();
        </script>
    </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(\`KADEE.LK server running on port \${PORT}\`);
});
