const express = require('express');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3000;
const OWNER_APPROVAL_PHONE = process.env.OWNER_APPROVAL_PHONE || '0707521138';
const SUPPORT_EMAIL = 'kadeelk890@gmail.com';
const LOGO_IMAGE_URL = process.env.LOGO_IMAGE_URL || '';

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const MONGO_URI = process.env.MONGO_URI;

if (MONGO_URI) {
  mongoose.connect(MONGO_URI)
    .then(function () {
      console.log('MongoDB Connected Successfully to KADEE.LK Marketplace!');
      seedDatabase();
    })
    .catch(function (err) {
      console.error('MongoDB Connection Error:', err);
    });
} else {
  console.error('MONGO_URI is missing in environment variables!');
}

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, unique: true, required: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  phone: { type: String, default: '' },
  role: { type: String, enum: ['buyer', 'seller', 'admin'], default: 'buyer' },
  provider: { type: String, default: 'local' },
  phoneVerified: { type: Boolean, default: false },
  date: { type: Date, default: Date.now }
});
const User = mongoose.model('User', userSchema);

const productSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  price: { type: Number, required: true },
  oldPrice: { type: Number, default: 0 },
  category: { type: String, required: true, trim: true },
  image: { type: String, required: true },
  description: { type: String, default: 'Verified genuine product available on KADEE.LK with islandwide delivery.' },
  stock: { type: Number, default: 25 },
  isFlashDeal: { type: Boolean, default: false },
  sellerEmail: { type: String, default: 'seller@kadee.lk' },
  rating: { type: Number, default: 4.8 },
  reviewsCount: { type: Number, default: 75 },
  createdAt: { type: Date, default: Date.now }
});
const Product = mongoose.model('Product', productSchema);

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  buyerEmail: { type: String, required: true },
  buyerName: { type: String, default: 'Customer' },
  phone: { type: String, default: '' },
  address: { type: String, default: '' },
  locationLat: { type: Number, default: 5.9485 },
  locationLng: { type: Number, default: 80.5353 },
  items: { type: Array, required: true },
  subtotal: { type: Number, default: 0 },
  deliveryFee: { type: Number, default: 350 },
  totalAmount: { type: Number, required: true },
  ownerCommission: { type: Number, default: 0 },
  paymentMethod: { type: String, default: 'COD' },
  status: { type: String, enum: ['Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'], default: 'Processing' },
  date: { type: Date, default: Date.now }
});
const Order = mongoose.model('Order', orderSchema);

const supportSchema = new mongoose.Schema({
  name: String,
  email: String,
  phone: String,
  subject: String,
  message: String,
  status: { type: String, default: 'Open' },
  date: { type: Date, default: Date.now }
});
const SupportTicket = mongoose.model('SupportTicket', supportSchema);

const approvalRequests = new Map();
const otpStore = new Map();

async function seedDatabase() {
  try {
    const admin1Email = process.env.ADMIN_1_EMAIL;
    const admin1Pass = process.env.ADMIN_1_PASS;
    if (admin1Email && admin1Pass) {
      await User.findOneAndUpdate(
        { email: admin1Email.toLowerCase() },
        {
          name: 'Store Admin',
          email: admin1Email.toLowerCase(),
          password: admin1Pass,
          phone: OWNER_APPROVAL_PHONE,
          role: 'admin'
        },
        { upsert: true, new: true }
      );
    }

    const count = await Product.countDocuments();
    if (count === 0) {
      await Product.insertMany([
        {
          title: 'AirPods Pro (2nd Gen)',
          price: 49990,
          oldPrice: 58990,
          category: 'Mobiles',
          image: 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=500',
          description: 'Active Noise Cancellation, Spatial Audio, MagSafe Charging Case.',
          stock: 18,
          isFlashDeal: true,
          sellerEmail: 'official-store@kadee.lk',
          rating: 4.8,
          reviewsCount: 120
        },
        {
          title: 'Samsung Galaxy A56 5G',
          price: 89990,
          oldPrice: 104990,
          category: 'Mobiles',
          image: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=500',
          description: 'Super AMOLED display, multi-lens camera system, fast charging.',
          stock: 12,
          isFlashDeal: true,
          sellerEmail: 'official-store@kadee.lk',
          rating: 4.7,
          reviewsCount: 98
        },
        {
          title: 'Nike Air Force 1 Sneakers',
          price: 34990,
          oldPrice: 41000,
          category: 'Fashion',
          image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500',
          description: 'Classic street style comfort with durable cushioning.',
          stock: 22,
          isFlashDeal: false,
          sellerEmail: 'fashion-hub@kadee.lk',
          rating: 4.6,
          reviewsCount: 77
        },
        {
          title: 'Executive Laptop Backpack',
          price: 7990,
          oldPrice: 9990,
          category: 'Home',
          image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500',
          description: 'Water-resistant fabric with padded 16-inch laptop compartment.',
          stock: 35,
          isFlashDeal: false,
          sellerEmail: 'official-store@kadee.lk',
          rating: 4.5,
          reviewsCount: 60
        }
      ]);
    }
  } catch (err) {
    console.error('Error in database seeding:', err);
  }
}

async function dispatchOwnerApprovalSms(requestId) {
  const webhookUrl = process.env.SMS_WEBHOOK_URL;
  if (!webhookUrl) return;
  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: OWNER_APPROVAL_PHONE,
        requestId: requestId,
        message: 'KADEE.LK Admin login approval request: ' + requestId
      })
    });
  } catch (err) {
    console.error('SMS webhook error:', err);
  }
}

app.post('/api/otp/send', function (req, res) {
  const phone = String(req.body.phone || '').trim();
  if (!phone || phone.length < 9) {
    return res.status(400).json({ error: 'Valid phone number required.' });
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  otpStore.set(phone, { code: code, expiresAt: Date.now() + 5 * 60 * 1000 });
  res.json({ success: true, message: 'OTP sent to phone.', demoOtp: code });
});

app.post('/api/register', async function (req, res) {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '').trim();
    const phone = String(req.body.phone || '').trim();
    const otp = String(req.body.otp || '').trim();
    const requestedRole = String(req.body.role || 'buyer').toLowerCase();

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ error: 'Name, email, phone, and password are required!' });
    }

    const otpRecord = otpStore.get(phone);
    if (!otpRecord || otpRecord.expiresAt < Date.now() || otpRecord.code !== otp) {
      return res.status(400).json({ error: 'Invalid or expired OTP code!' });
    }
    otpStore.delete(phone);

    const existingUser = await User.findOne({ email: email });
    if (existingUser) {
      return res.status(400).json({ error: 'This email is already registered!' });
    }

    const assignedRole = requestedRole === 'seller' ? 'seller' : 'buyer';
    const newUser = new User({
      name: name,
      email: email,
      password: password,
      phone: phone,
      role: assignedRole,
      phoneVerified: true
    });

    await newUser.save();
    res.json({
      success: true,
      message: 'Account created & phone verified!',
      user: { _id: newUser._id, name: newUser.name, email: newUser.email, role: newUser.role }
    });
  } catch (err) {
    res.status(500).json({ error: 'Registration failed.' });
  }
});

app.post('/api/login', async function (req, res) {
  try {
    const loginInput = String(req.body.identifier || req.body.email || '').trim();
    const passwordInput = String(req.body.password || '').trim();

    if (!loginInput || !passwordInput) {
      return res.status(400).json({ error: 'Please enter phone/email and password!' });
    }

    const escaped = loginInput.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const user = await User.findOne({
      $or: [
        { email: loginInput.toLowerCase() },
        { phone: loginInput },
        { name: new RegExp('^' + escaped + '$', 'i') }
      ],
      password: passwordInput
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials!' });
    }

    const safeUser = { _id: user._id, name: user.name, email: user.email, role: user.role };

    if (user.role === 'admin') {
      const requestId = 'ADM-' + Date.now() + '-' + Math.floor(1000 + Math.random() * 9000);
      approvalRequests.set(requestId, {
        requestId: requestId,
        decision: 'pending',
        createdAt: Date.now()
      });
      await dispatchOwnerApprovalSms(requestId);

      return res.json({
        success: true,
        requiresSecurityVerification: true,
        requestId: requestId,
        messageToOwner: 'Owner approval dispatched via SMS gateway. Confirm approval code/status.',
        user: safeUser
      });
    }

    res.json({ success: true, requiresSecurityVerification: false, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/auth/social', async function (req, res) {
  try {
    const provider = String(req.body.provider || '').toLowerCase();
    if (provider !== 'google' && provider !== 'facebook') {
      return res.status(400).json({ error: 'Unsupported provider' });
    }
    const user = new User({
      name: provider === 'google' ? 'Google Member' : 'Facebook Member',
      email: provider + '_' + Date.now() + '@social.kadee.lk',
      password: 'social_' + Math.random().toString(36).slice(2),
      role: 'buyer',
      provider: provider
    });
    await user.save();
    res.json({ success: true, user: { _id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: 'Social login failed' });
  }
});

app.post('/api/admin/owner-decision', function (req, res) {
  const requestId = req.body.requestId;
  const approved = Boolean(req.body.approved);
  const reqObj = approvalRequests.get(requestId);
  if (!reqObj) return res.status(404).json({ error: 'Approval request expired.' });
  reqObj.decision = approved ? 'approved' : 'rejected';
  approvalRequests.set(requestId, reqObj);
  res.json({ success: true, decision: reqObj.decision });
});

app.get('/api/products', async function (req, res) {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

app.post('/api/products', async function (req, res) {
  try {
    const title = req.body.title;
    const price = req.body.price;
    const category = req.body.category;
    const image = req.body.image;
    if (!title || !price || !category || !image) {
      return res.status(400).json({ error: 'Title, price, category, and image are required!' });
    }
    const newProduct = new Product({
      title: String(title).trim(),
      price: Number(price),
      oldPrice: Number(req.body.oldPrice) || 0,
      category: String(category).trim(),
      image: String(image).trim(),
      description: req.body.description || 'Verified genuine product on KADEE.LK.',
      stock: Number(req.body.stock) || 20,
      isFlashDeal: Boolean(req.body.isFlashDeal),
      sellerEmail: String(req.body.sellerEmail || 'seller@kadee.lk').toLowerCase()
    });
    await newProduct.save();
    res.json({ success: true, message: 'Product added!', product: newProduct });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add product' });
  }
});

app.post('/api/checkout', async function (req, res) {
  try {
    const items = req.body.items;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty!' });
    }
    const subtotal = Number(req.body.totalAmount) || 0;
    const deliveryFee = subtotal >= 15000 ? 0 : 350;
    const finalTotal = subtotal + deliveryFee;
    const ownerCommission = Math.round(subtotal * 0.10);
    const orderId = 'KDK-' + Math.floor(100000 + Math.random() * 900000);

    const newOrder = new Order({
      orderId: orderId,
      buyerEmail: String(req.body.buyerEmail || 'guest@kadee.lk').toLowerCase(),
      buyerName: req.body.buyerName || 'Customer',
      phone: req.body.phone || '',
      address: req.body.address || 'Sri Lanka',
      items: items,
      subtotal: subtotal,
      deliveryFee: deliveryFee,
      totalAmount: finalTotal,
      ownerCommission: ownerCommission,
      paymentMethod: req.body.paymentMethod || 'COD',
      status: 'Processing'
    });
    await newOrder.save();
    res.json({ success: true, message: 'Order placed!', order: newOrder });
  } catch (err) {
    res.status(500).json({ error: 'Checkout failed' });
  }
});

app.get('/api/orders/track', async function (req, res) {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.status(400).json({ error: 'Enter Order ID or Email.' });
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const orders = await Order.find({
      $or: [{ orderId: new RegExp('^' + escaped + '$', 'i') }, { buyerEmail: new RegExp(escaped, 'i') }]
    }).sort({ date: -1 });
    res.json({ success: true, orders: orders });
  } catch (err) {
    res.status(500).json({ error: 'Failed to track order.' });
  }
});

app.post('/api/support', async function (req, res) {
  try {
    const ticket = new SupportTicket({
      name: req.body.name || 'Customer',
      email: req.body.email || SUPPORT_EMAIL,
      phone: req.body.phone || '',
      subject: req.body.subject || 'General',
      message: req.body.message || ''
    });
    await ticket.save();
    res.json({ success: true, message: 'Support request sent to ' + SUPPORT_EMAIL });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit support request.' });
  }
});

app.get('/api/admin/stats', async function (req, res) {
  try {
    const users = await User.find({}, { password: 0 }).sort({ date: -1 });
    const admins = users.filter(function (u) { return u.role === 'admin'; });
    const buyers = users.filter(function (u) { return u.role === 'buyer' && u.provider === 'local'; });
    const socialUsers = users.filter(function (u) { return u.provider && u.provider !== 'local'; });
    const sellers = users.filter(function (u) { return u.role === 'seller'; });
    const products = await Product.find({}).sort({ createdAt: -1 });
    const orders = await Order.find({}).sort({ date: -1 });

    const sellersWithItems = sellers.map(function (s) {
      const sEmail = String(s.email || '').toLowerCase();
      const sItems = products.filter(function (p) { return String(p.sellerEmail || '').toLowerCase() === sEmail; });
      return {
        _id: s._id,
        name: s.name,
        email: s.email,
        items: sItems.map(function (it) { return { title: it.title, price: Number(it.price) || 0 }; })
      };
    });

    const grossSales = orders
      .filter(function (o) { return o.status !== 'Cancelled'; })
      .reduce(function (sum, o) { return sum + (Number(o.totalAmount) || 0); }, 0);

    const ownerIncome = orders
      .filter(function (o) { return o.status !== 'Cancelled'; })
      .reduce(function (sum, o) {
        return sum + (Number(o.ownerCommission) || Math.round((Number(o.subtotal) || 0) * 0.10));
      }, 0);

    res.json({
      totalUsers: users.length,
      adminCount: admins.length,
      buyerCount: buyers.length,
      socialCount: socialUsers.length,
      sellerCount: sellers.length,
      productCount: products.length,
      grossSales: grossSales,
      ownerIncome: ownerIncome,
      buyers: buyers,
      sellers: sellersWithItems,
      orders: orders
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

app.get('/', function (req, res) {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KADEE.LK - Marketplace</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #0b0b0b; color: #fff; overflow-x: hidden; }
    .gold-text { color: #f3ba2f; }
    .gold-bg { background: linear-gradient(135deg, #f5d77f 0%, #d4af37 50%, #aa820a 100%); color: #000; }
    .luxury-auth-card { position: relative; overflow: hidden; background: linear-gradient(160deg, #fffdf7 0%, #f7f1e1 100%); border: 1px solid rgba(212, 175, 55, 0.55); }
    .hidden-logo-watermark { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 0; }
    .hidden-logo-watermark img { width: 220px; height: 220px; object-fit: contain; opacity: 0.12; filter: blur(2.5px) grayscale(20%); }
  </style>
</head>
<body>
  <div class="bg-[#121212] text-xs py-2 px-4 md:px-8 flex flex-wrap justify-between items-center border-b border-zinc-800 gap-2">
    <div class="text-zinc-300 font-semibold"><i class="fa-solid fa-truck-fast gold-text mr-1"></i> <span data-i18n="freeDelivery">Free Delivery over Rs. 15,000</span></div>
    <div class="flex items-center gap-3">
      <span id="userDisplay" class="text-amber-300 font-bold"></span>
      <button type="button" onclick="setLang('en')" class="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 cursor-pointer">EN</button>
      <button type="button" onclick="setLang('si')" class="px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 cursor-pointer">සිංහල</button>
    </div>
  </div>

  <header class="bg-[#0b0b0b] py-4 sticky top-0 z-40 border-b border-zinc-800">
    <div class="container mx-auto px-4 md:px-6 flex items-center justify-between gap-4">
      <button type="button" onclick="navigatePage('home')" class="text-2xl md:text-3xl font-black tracking-wider flex items-center gap-2 cursor-pointer">
        <div class="gold-bg p-2 rounded-xl"><i class="fa-solid fa-store"></i></div>
        KADEE<span class="gold-text">.LK</span>
      </button>
      <form onsubmit="event.preventDefault(); navigatePage('products'); searchProducts();" autocomplete="off" class="flex-1 max-w-2xl hidden md:flex">
        <input type="text" id="searchInput" name="kadee_q" autocomplete="off" placeholder="Search products..." class="w-full py-3 px-5 rounded-l-xl text-gray-900 focus:outline-none" />
        <button type="button" onclick="navigatePage('products'); searchProducts();" class="gold-bg px-7 py-3 rounded-r-xl font-extrabold cursor-pointer"><i class="fa-solid fa-search"></i></button>
      </form>
      <div class="flex items-center gap-3">
        <button type="button" id="authBtn" onclick="openAuthModal('login')" class="bg-zinc-900 border border-amber-500/40 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"><span data-i18n="loginRegister">Login / Sign up</span></button>
        <button type="button" id="logoutBtn" onclick="logout()" class="hidden bg-red-600 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer">Logout</button>
        <button type="button" onclick="toggleCart()" class="gold-bg px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer"><i class="fa-solid fa-cart-shopping"></i><span id="cartCount">0</span></button>
      </div>
    </div>
  </header>

  <nav class="bg-[#141414] border-b border-zinc-800 sticky top-[72px] z-30">
    <div class="container mx-auto px-4 md:px-6 py-2.5 flex gap-5 overflow-x-auto text-xs md:text-sm font-bold whitespace-nowrap">
      <button type="button" onclick="navigatePage('home')" class="hover:gold-text cursor-pointer" data-i18n="navHome">Home</button>
      <button type="button" onclick="navigatePage('flash')" class="text-amber-300 hover:underline cursor-pointer" data-i18n="navFlash">Flash Deals</button>
      <button type="button" onclick="navigatePage('products')" class="hover:gold-text cursor-pointer" data-i18n="navProducts">All Products</button>
      <button type="button" onclick="navigatePage('track')" class="hover:gold-text cursor-pointer" data-i18n="navTrack">Track Order</button>
      <button type="button" onclick="navigatePage('orders')" class="hover:gold-text cursor-pointer" data-i18n="navOrders">My Orders</button>
      <button type="button" onclick="navigatePage('help')" class="hover:gold-text cursor-pointer" data-i18n="navHelp">Help</button>
      <button type="button" onclick="navigatePage('about')" class="hover:gold-text cursor-pointer" data-i18n="navAbout">About Us</button>
      <button type="button" id="navSellerBtn" onclick="navigatePage('seller')" class="hidden text-amber-400 cursor-pointer">Seller Hub</button>
      <button type="button" id="navAdminBtn" onclick="navigatePage('admin')" class="hidden text-amber-400 cursor-pointer">Admin Hub</button>
    </div>
  </nav>

  <main class="container mx-auto px-4 md:px-6 my-8 min-h-[55vh]">
    <section id="page-home" class="page-view">
      <div class="rounded-3xl p-8 md:p-12 border border-amber-500/40 bg-gradient-to-r from-[#141414] via-[#1d1607] to-[#111111] flex flex-col md:flex-row justify-between items-center gap-6">
        <div>
          <span class="gold-bg text-xs font-black px-3 py-1 rounded-full">KADEE.LK</span>
          <h1 class="text-3xl md:text-5xl font-black mt-3" data-i18n="heroTitle">Shop Smart. Buy Genuine.</h1>
          <p class="text-zinc-300 text-sm mt-2" data-i18n="heroSub">Sri Lanka online marketplace with multi-page navigation.</p>
          <div class="flex gap-3 mt-6">
            <button type="button" onclick="navigatePage('products')" class="gold-bg px-6 py-3 rounded-xl font-black text-sm cursor-pointer" data-i18n="shopNow">Shop Now</button>
            <button type="button" onclick="navigatePage('flash')" class="bg-zinc-800 border border-amber-500/40 px-6 py-3 rounded-xl font-bold text-sm cursor-pointer" data-i18n="navFlash">Flash Deals</button>
          </div>
        </div>
        <div class="bg-black/60 p-6 rounded-2xl border border-amber-500/30 text-center">
          <canvas id="siteQrCanvas" width="128" height="128" class="mx-auto bg-white p-2 rounded-xl"></canvas>
          <p class="text-xs text-amber-300 font-bold mt-2">Scan KADEE.LK QR</p>
        </div>
      </div>
    </section>

    <section id="page-products" class="page-view hidden">
      <div class="flex flex-wrap justify-between items-center mb-6 gap-3">
        <h2 id="productsHeading" class="text-2xl font-black">Products</h2>
        <div class="flex gap-2 flex-wrap">
          <button type="button" onclick="filterCategory('All')" class="bg-zinc-800 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">All</button>
          <button type="button" onclick="filterCategory('Mobiles')" class="bg-zinc-800 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">Mobiles</button>
          <button type="button" onclick="filterCategory('Electronics')" class="bg-zinc-800 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">Electronics</button>
          <button type="button" onclick="filterCategory('Fashion')" class="bg-zinc-800 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">Fashion</button>
        </div>
      </div>
      <div id="productGrid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"></div>
    </section>

    <section id="page-track" class="page-view hidden max-w-2xl mx-auto bg-white text-gray-900 p-7 rounded-3xl">
      <h2 class="text-2xl font-black mb-4">Track Order</h2>
      <div class="flex gap-2 mb-4">
        <input type="text" id="trackInput" placeholder="Order ID or Email" class="flex-1 p-3 border rounded-xl text-sm" />
        <button type="button" onclick="trackOrder()" class="gold-bg px-5 rounded-xl font-bold cursor-pointer">Track</button>
      </div>
      <div id="trackResults" class="space-y-2 text-xs mb-4"></div>
      <div class="rounded-2xl overflow-hidden border">
        <iframe id="trackMapFrame" src="https://maps.google.com/maps?q=Sri%20Lanka&t=&z=7&ie=UTF8&iwloc=&output=embed" class="w-full h-64 border-0" loading="lazy"></iframe>
      </div>
    </section>

    <section id="page-orders" class="page-view hidden max-w-2xl mx-auto bg-white text-gray-900 p-7 rounded-3xl">
      <h2 class="text-2xl font-black mb-4">My Orders</h2>
      <div id="myOrdersList" class="space-y-2 text-xs text-gray-600">Login to view your orders.</div>
    </section>

    <section id="page-help" class="page-view hidden max-w-xl mx-auto bg-white text-gray-900 p-7 rounded-3xl">
      <h2 class="text-2xl font-black mb-2">Help & Support</h2>
      <p class="text-xs text-gray-600 mb-4">Email: <b>${SUPPORT_EMAIL}</b></p>
      <div class="space-y-3 text-sm">
        <input type="text" id="helpName" placeholder="Your name" class="w-full p-3 border rounded-xl" />
        <textarea id="helpMsg" rows="3" placeholder="How can we help?" class="w-full p-3 border rounded-xl"></textarea>
        <button type="button" onclick="sendSupport()" class="w-full gold-bg py-3 rounded-xl font-black cursor-pointer">Submit Ticket</button>
      </div>
    </section>

    <section id="page-about" class="page-view hidden max-w-2xl mx-auto bg-white text-gray-900 p-7 rounded-3xl">
      <h2 class="text-2xl font-black mb-3">About KADEE.LK</h2>
      <p class="text-sm text-gray-700">KADEE.LK connects buyers and sellers across Sri Lanka with fast delivery and buyer protection.</p>
    </section>

    <section id="page-seller" class="page-view hidden max-w-xl mx-auto bg-white text-gray-900 p-7 rounded-3xl">
      <h2 class="text-2xl font-black mb-4">Seller Hub - Add Product</h2>
      <div class="space-y-3 text-sm">
        <input type="text" id="pTitle" placeholder="Product Title" class="w-full p-3 border rounded-xl" />
        <input type="number" id="pPrice" placeholder="Price (Rs.)" class="w-full p-3 border rounded-xl" />
        <select id="pCat" class="w-full p-3 border rounded-xl"><option>Mobiles</option><option>Electronics</option><option>Fashion</option><option>Home</option></select>
        <input type="text" id="pImg" placeholder="Image URL" class="w-full p-3 border rounded-xl" />
        <label class="flex items-center gap-2 text-xs font-bold"><input type="checkbox" id="pFlash" /> Flash Deal</label>
        <button type="button" onclick="publishProduct()" class="w-full gold-bg py-3 rounded-xl font-black cursor-pointer">Publish</button>
      </div>
    </section>

    <section id="page-admin" class="page-view hidden bg-white text-gray-900 p-7 rounded-3xl">
      <h2 class="text-2xl font-black mb-4">Master Admin Hub</h2>
      <div class="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6 text-center">
        <div class="p-4 bg-zinc-900 text-amber-300 rounded-2xl"><div class="text-xs">Owner Net (10%)</div><div id="admIncome" class="text-xl font-black">Rs. 0</div></div>
        <div class="p-4 bg-amber-50 rounded-2xl border"><div class="text-xs">Gross Sales</div><div id="admGross" class="text-xl font-black">Rs. 0</div></div>
        <div class="p-4 bg-blue-50 rounded-2xl border"><div class="text-xs">Local Buyers</div><div id="admBuyersCount" class="text-xl font-black">0</div></div>
        <div class="p-4 bg-orange-50 rounded-2xl border"><div class="text-xs">Sellers</div><div id="admSellersCount" class="text-xl font-black">0</div></div>
        <div class="p-4 bg-purple-50 rounded-2xl border"><div class="text-xs">Total / Social</div><div id="admTotalSocial" class="text-xl font-black">0 / 0</div></div>
      </div>
      <h3 class="font-black text-lg mb-2">Sellers & Items</h3>
      <div id="admSellersList" class="space-y-2 mb-6 text-xs"></div>
      <h3 class="font-black text-lg mb-2">Buyers</h3>
      <div id="admBuyersList" class="space-y-2 text-xs"></div>
    </section>
  </main>

  <footer class="bg-[#141414] border-t border-zinc-800 py-10 text-xs text-zinc-400">
    <div class="container mx-auto px-4 md:px-6 grid grid-cols-2 md:grid-cols-4 gap-6">
      <div><h4 class="text-white font-bold mb-2">Customer Support</h4><p>${SUPPORT_EMAIL}</p></div>
      <div><h4 class="text-white font-bold mb-2">KADEE.LK</h4><p>About Us</p><p>Seller Hub</p></div>
      <div><h4 class="text-white font-bold mb-2">Categories</h4><p>Mobiles</p><p>Electronics</p><p>Fashion</p></div>
      <div><h4 class="text-white font-bold mb-2">Sri Lanka</h4><p>Islandwide Delivery</p><p>Cash on Delivery</p></div>
    </div>
    <div class="text-center mt-8 pt-6 border-t border-zinc-800">&copy; 2026 KADEE.LK</div>
  </footer>

  <div id="authModal" class="fixed inset-0 bg-black/85 hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="luxury-auth-card p-7 rounded-3xl w-full max-w-md shadow-2xl">
      <div class="hidden-logo-watermark">
        ${LOGO_IMAGE_URL ? '<img src="' + LOGO_IMAGE_URL + '" alt="KADEE.LK" />' : ''}
      </div>
      <div class="relative z-10">
        <button type="button" onclick="closeAuth()" class="absolute -top-2 right-0 text-2xl text-zinc-500 hover:text-black cursor-pointer">&times;</button>
        <div class="flex gap-6 border-b border-amber-500/30 pb-3 mb-4 font-black text-sm">
          <button type="button" id="tabLogin" onclick="switchAuthTab('login')" class="text-amber-700 cursor-pointer">Login</button>
          <button type="button" id="tabSignup" onclick="switchAuthTab('signup')" class="text-zinc-400 cursor-pointer">Register (OTP)</button>
        </div>

        <form id="loginBox" onsubmit="event.preventDefault(); submitLogin();" class="space-y-3">
          <input type="text" id="loginId" autocomplete="off" placeholder="_____@gmail.com or 07* *******" class="w-full p-3 border border-amber-500/30 rounded-xl text-sm bg-white/90" />
          <input type="password" id="loginPass" autocomplete="new-password" placeholder="Password" class="w-full p-3 border border-amber-500/30 rounded-xl text-sm bg-white/90" />
          <button type="submit" class="w-full gold-bg py-3 rounded-xl font-black cursor-pointer">LOGIN</button>
          <div class="text-center text-xs text-zinc-500 pt-1">Or continue with</div>
          <div class="grid grid-cols-2 gap-3">
            <button type="button" onclick="socialLogin('google')" class="border border-amber-500/30 bg-white/90 py-2.5 rounded-xl font-bold text-xs cursor-pointer"><i class="fa-brands fa-google text-red-500 mr-1"></i> Google</button>
            <button type="button" onclick="socialLogin('facebook')" class="border border-amber-500/30 bg-white/90 py-2.5 rounded-xl font-bold text-xs cursor-pointer"><i class="fa-brands fa-facebook text-blue-600 mr-1"></i> Facebook</button>
          </div>
        </form>

        <form id="signupBox" onsubmit="event.preventDefault(); submitSignup();" class="hidden space-y-3">
          <input type="text" id="regName" placeholder="Your name" class="w-full p-3 border border-amber-500/30 rounded-xl text-sm bg-white/90" />
          <input type="email" id="regEmail" placeholder="_____@gmail.com" class="w-full p-3 border border-amber-500/30 rounded-xl text-sm bg-white/90" />
          <div class="flex gap-2">
            <input type="text" id="regPhone" placeholder="07* *******" class="flex-1 p-3 border border-amber-500/30 rounded-xl text-sm bg-white/90" />
            <button type="button" onclick="sendOtp()" class="bg-zinc-900 text-amber-300 px-3 rounded-xl text-xs font-bold cursor-pointer">Send OTP</button>
          </div>
          <input type="text" id="regOtp" placeholder="Enter 6-digit OTP" class="w-full p-3 border border-amber-500/30 rounded-xl text-sm bg-white/90" />
          <input type="password" id="regPass" placeholder="Create Password" class="w-full p-3 border border-amber-500/30 rounded-xl text-sm bg-white/90" />
          <select id="regRole" class="w-full p-3 border border-amber-500/30 rounded-xl text-sm bg-white/90"><option value="buyer">Buyer</option><option value="seller">Seller</option></select>
          <button type="submit" class="w-full gold-bg py-3 rounded-xl font-black cursor-pointer">CREATE ACCOUNT</button>
        </form>
      </div>
    </div>
  </div>

  <div id="adminApproveModal" class="fixed inset-0 bg-black/85 hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="bg-white p-6 rounded-2xl max-w-sm w-full">
      <h3 class="font-black text-lg mb-2">Owner Approval</h3>
      <p id="approveText" class="text-xs text-gray-700 mb-4"></p>
      <div class="flex gap-2">
        <button type="button" onclick="decideAdmin(true)" class="flex-1 bg-green-600 text-white py-2 rounded-lg font-bold text-xs cursor-pointer">Approve</button>
        <button type="button" onclick="decideAdmin(false)" class="flex-1 bg-red-600 text-white py-2 rounded-lg font-bold text-xs cursor-pointer">Block</button>
      </div>
    </div>
  </div>

  <div id="cartDrawer" class="fixed right-0 top-0 w-full max-w-md h-full bg-white text-gray-900 shadow-2xl z-50 transform translate-x-full transition-transform p-6 flex flex-col">
    <div class="flex justify-between items-center border-b pb-3"><h3 class="font-black text-lg">Cart</h3><button type="button" onclick="toggleCart()" class="text-2xl cursor-pointer">&times;</button></div>
    <div id="cartItems" class="flex-1 overflow-y-auto py-4 space-y-2 text-xs"></div>
    <div class="border-t pt-3 space-y-2">
      <div class="flex justify-between font-black"><span>Total</span><span id="cartTotal">Rs. 0</span></div>
      <button type="button" onclick="checkout()" class="w-full gold-bg py-3 rounded-xl font-black cursor-pointer">Checkout (COD)</button>
    </div>
  </div>

  <script>
    const i18n = {
      en: { freeDelivery: 'Free Delivery over Rs. 15,000', loginRegister: 'Login / Sign up', navHome: 'Home', navFlash: 'Flash Deals', navProducts: 'All Products', navTrack: 'Track Order', navOrders: 'My Orders', navHelp: 'Help', navAbout: 'About Us', heroTitle: 'Shop Smart. Buy Genuine.', heroSub: 'Sri Lanka online marketplace with multi-page navigation.', shopNow: 'Shop Now' },
      si: { freeDelivery: 'රු. 15,000 ට වැඩි ඇණවුම් සඳහා නොමිලේ බෙදාහැරීම', loginRegister: 'පිවිසෙන්න / ලියාපදිංචි වන්න', navHome: 'මුල් පිටුව', navFlash: 'විශේෂ දීමනා', navProducts: 'සියලුම භාණ්ඩ', navTrack: 'ඇණවුම සොයන්න', navOrders: 'මගේ ඇණවුම්', navHelp: 'උදව්', navAbout: 'අප ගැන', heroTitle: 'වඩා හොඳින් මිලදී ගන්න.', heroSub: 'ශ්‍රී ලංකාවේ ඔන්ලයින් වෙළඳපොළ.', shopNow: 'දැන් මිලදී ගන්න' }
    };
    let products = [], cart = [], currentUser = null, activeCat = 'All', flashMode = false, pendingAdmin = null, pendingReqId = null;
    try { cart = JSON.parse(localStorage.getItem('kadee_cart') || '[]'); } catch (e) {}
    try { currentUser = JSON.parse(localStorage.getItem('kadee_user') || 'null'); } catch (e) {}

    function esc(v) {
      return String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function setLang(lang) {
      const dict = i18n[lang] || i18n.en;
      document.querySelectorAll('[data-i18n]').forEach(function (el) { const k = el.getAttribute('data-i18n'); if (dict[k]) el.textContent = dict[k]; });
    }
    function navigatePage(page) {
      document.querySelectorAll('.page-view').forEach(function (el) { el.classList.add('hidden'); });
      const target = document.getElementById('page-' + page);
      if (target) target.classList.remove('hidden');
      if (page === 'flash') { flashMode = true; activeCat = 'All'; document.getElementById('page-products').classList.remove('hidden'); document.getElementById('productsHeading').textContent = 'Flash Deals'; renderProducts(); }
      if (page === 'products') { flashMode = false; document.getElementById('productsHeading').textContent = 'All Products'; renderProducts(); }
      if (page === 'orders' && currentUser) { document.getElementById('trackInput').value = currentUser.email; trackOrder(); }
      if (page === 'admin') loadAdmin();
    }
    function drawQr() {
      const c = document.getElementById('siteQrCanvas'); if (!c) return;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 128, 128); ctx.fillStyle = '#000';
      const url = window.location.origin || 'https://kadee.lk';
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const code = url.charCodeAt((y * 16 + x) % url.length);
        if ((x < 4 && y < 4) || (x > 11 && y < 4) || (x < 4 && y > 11) || ((code + x * 3 + y * 5) % 2 === 0)) ctx.fillRect(x * 8, y * 8, 7, 7);
      }
    }
    function openAuthModal(tab) { document.getElementById('authModal').classList.remove('hidden'); switchAuthTab(tab || 'login'); }
    function closeAuth() { document.getElementById('authModal').classList.add('hidden'); }
    function switchAuthTab(tab) {
      document.getElementById('loginBox').classList.toggle('hidden', tab !== 'login');
      document.getElementById('signupBox').classList.toggle('hidden', tab !== 'signup');
    }
    function sendOtp() {
      const phone = document.getElementById('regPhone').value.trim();
      fetch('/api/otp/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: phone }) })
        .then(function (r) { return r.json(); }).then(function (d) { alert(d.demoOtp ? 'OTP sent (test): ' + d.demoOtp : (d.error || 'Failed')); });
    }
    function submitSignup() {
      fetch('/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: document.getElementById('regName').value, email: document.getElementById('regEmail').value, phone: document.getElementById('regPhone').value, otp: document.getElementById('regOtp').value, password: document.getElementById('regPass').value, role: document.getElementById('regRole').value }) })
        .then(function (r) { return r.json(); }).then(function (d) { alert(d.message || d.error); if (d.success) switchAuthTab('login'); });
    }
    function submitLogin() {
      fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ identifier: document.getElementById('loginId').value, password: document.getElementById('loginPass').value }) })
        .then(function (r) { return r.json(); }).then(function (d) {
          if (!d.success) return alert(d.error || 'Login failed');
          if (d.requiresSecurityVerification) { closeAuth(); pendingAdmin = d.user; pendingReqId = d.requestId; document.getElementById('approveText').textContent = d.messageToOwner; document.getElementById('adminApproveModal').classList.remove('hidden'); }
          else finishLogin(d.user);
        });
    }
    function socialLogin(provider) {
      fetch('/api/auth/social', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider: provider }) })
        .then(function (r) { return r.json(); }).then(function (d) { if (d.success) finishLogin(d.user); });
    }
    function decideAdmin(approved) {
      fetch('/api/admin/owner-decision', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requestId: pendingReqId, approved: approved }) })
        .then(function (r) { return r.json(); }).then(function (d) { document.getElementById('adminApproveModal').classList.add('hidden'); if (approved && d.decision === 'approved') finishLogin(pendingAdmin); else alert('Blocked'); });
    }
    function finishLogin(u) { currentUser = u; localStorage.setItem('kadee_user', JSON.stringify(u)); closeAuth(); applyUserUI(); }
    function logout() { currentUser = null; localStorage.removeItem('kadee_user'); location.reload(); }
    function applyUserUI() {
      if (!currentUser) return;
      document.getElementById('authBtn').classList.add('hidden');
      document.getElementById('logoutBtn').classList.remove('hidden');
      document.getElementById('userDisplay').textContent = currentUser.name;
      if (currentUser.role === 'seller' || currentUser.role === 'admin') document.getElementById('navSellerBtn').classList.remove('hidden');
      if (currentUser.role === 'admin') { document.getElementById('navAdminBtn').classList.remove('hidden'); navigatePage('admin'); }
    }
    function fetchProducts() { fetch('/api/products').then(function (r) { return r.json(); }).then(function (d) { products = Array.isArray(d) ? d : []; renderProducts(); }); }
    function filterCategory(c) { activeCat = c; flashMode = false; renderProducts(); }
    function searchProducts() { renderProducts(); }
    function renderProducts() {
      const q = (document.getElementById('searchInput').value || '').trim().toLowerCase();
      const list = products.filter(function (p) {
        if (flashMode && !p.isFlashDeal) return false;
        if (!flashMode && activeCat !== 'All' && p.category !== activeCat) return false;
        if (q && p.title.toLowerCase().indexOf(q) === -1) return false;
        return true;
      });
      document.getElementById('productGrid').innerHTML = list.map(function (p) {
        return '<div class="bg-white text-gray-900 p-3 rounded-2xl flex flex-col justify-between"><div><img src="' + esc(p.image) + '" class="w-full h-36 object-cover rounded-xl mb-2" /><div class="font-bold text-sm truncate">' + esc(p.title) + '</div><div class="text-amber-700 font-black mt-1">Rs. ' + Number(p.price).toLocaleString() + '</div></div><button type="button" onclick="addCart(\'' + esc(p._id) + '\')" class="mt-3 gold-bg py-2 rounded-xl font-bold text-xs cursor-pointer">Add to Cart</button></div>';
      }).join('');
    }
    function addCart(id) { const p = products.find(function (x) { return x._id === id; }); if (!p) return; const ex = cart.find(function (x) { return x._id === id; }); if (ex) ex.qty++; else cart.push({ _id: p._id, title: p.title, price: p.price, qty: 1 }); localStorage.setItem('kadee_cart', JSON.stringify(cart)); renderCart(); }
    function toggleCart() { document.getElementById('cartDrawer').classList.toggle('translate-x-full'); }
    function renderCart() {
      document.getElementById('cartCount').textContent = cart.reduce(function (s, i) { return s + i.qty; }, 0);
      const tot = cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
      document.getElementById('cartTotal').textContent = 'Rs. ' + tot.toLocaleString();
      document.getElementById('cartItems').innerHTML = cart.map(function (i) { return '<div class="border p-2 rounded-lg flex justify-between"><span>' + esc(i.title) + ' x' + i.qty + '</span><b>Rs. ' + (i.price * i.qty).toLocaleString() + '</b></div>'; }).join('');
    }
    function checkout() {
      if (!cart.length) return;
      const tot = cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
      fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ buyerEmail: currentUser ? currentUser.email : 'guest@kadee.lk', buyerName: currentUser ? currentUser.name : 'Guest', items: cart, totalAmount: tot }) })
        .then(function (r) { return r.json(); }).then(function (d) { if (d.success) { alert('Order: ' + d.order.orderId); cart = []; localStorage.setItem('kadee_cart', '[]'); renderCart(); toggleCart(); } });
    }
    function publishProduct() {
      fetch('/api/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: document.getElementById('pTitle').value, price: Number(document.getElementById('pPrice').value), category: document.getElementById('pCat').value, image: document.getElementById('pImg').value, isFlashDeal: document.getElementById('pFlash').checked, sellerEmail: currentUser ? currentUser.email : 'seller@kadee.lk' }) })
        .then(function (r) { return r.json(); }).then(function (d) { alert(d.message || d.error); fetchProducts(); });
    }
    function trackOrder() {
      const q = document.getElementById('trackInput').value.trim();
      fetch('/api/orders/track?q=' + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (d) {
        const orders = d.orders || [];
        const html = orders.map(function (o) { return '<div class="border p-2 rounded-lg">' + esc(o.orderId) + ' - ' + esc(o.status) + ' - Rs. ' + o.totalAmount + '</div>'; }).join('');
        document.getElementById('trackResults').innerHTML = html || 'No orders';
        document.getElementById('myOrdersList').innerHTML = html || 'No orders';
        const addr = orders[0] && orders[0].address ? orders[0].address : 'Sri Lanka';
        document.getElementById('trackMapFrame').src = 'https://maps.google.com/maps?q=' + encodeURIComponent(addr) + '&t=&z=12&ie=UTF8&iwloc=&output=embed';
      });
    }
    function sendSupport() {
      fetch('/api/support', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: document.getElementById('helpName').value, message: document.getElementById('helpMsg').value }) })
        .then(function (r) { return r.json(); }).then(function (d) { alert(d.message || d.error); });
    }
    function loadAdmin() {
      fetch('/api/admin/stats').then(function (r) { return r.json(); }).then(function (s) {
        document.getElementById('admIncome').textContent = 'Rs. ' + Number(s.ownerIncome || 0).toLocaleString();
        document.getElementById('admGross').textContent = 'Rs. ' + Number(s.grossSales || 0).toLocaleString();
        document.getElementById('admBuyersCount').textContent = s.buyerCount || 0;
        document.getElementById('admSellersCount').textContent = s.sellerCount || 0;
        document.getElementById('admTotalSocial').textContent = (s.totalUsers || 0) + ' / ' + (s.socialCount || 0);
        document.getElementById('admSellersList').innerHTML = (s.sellers || []).map(function (x) { return '<div class="border p-2 rounded-lg"><b>' + esc(x.name) + '</b> - ' + (x.items || []).map(function (it) { return esc(it.title) + ' Rs.' + it.price; }).join(', ') + '</div>'; }).join('');
        document.getElementById('admBuyersList').innerHTML = (s.buyers || []).map(function (x) { return '<div class="border p-2 rounded-lg"><b>' + esc(x.name) + '</b></div>'; }).join('');
      });
    }
    drawQr(); renderCart(); applyUserUI(); fetchProducts();
  </script>
</body>
</html>`);
});

app.listen(PORT, function () { console.log('KADEE.LK running on ' + PORT); }); 
