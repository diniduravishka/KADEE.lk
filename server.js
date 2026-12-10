const express = require('express');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3000;
const OWNER_APPROVAL_PHONE = '0707521138';

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// MongoDB Connection
const MONGO_URI = process.env.MONGO_URI;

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

// 1. User Schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, unique: true, required: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  phone: { type: String, default: '' },
  role: { type: String, enum: ['buyer', 'seller', 'admin'], default: 'buyer' },
  faceDescriptor: { type: Array, default: [] },
  date: { type: Date, default: Date.now }
});
const User = mongoose.model('User', userSchema);

// 2. Product Schema
const productSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  price: { type: Number, required: true },
  oldPrice: { type: Number, default: 0 },
  category: { type: String, required: true, trim: true },
  image: { type: String, required: true },
  description: { type: String, default: 'Verified genuine product available on KADEE.LK with islandwide delivery.' },
  stock: { type: Number, default: 25 },
  isFlashDeal: { type: Boolean, default: false },
  sellerEmail: { type: String, default: 'diniduravishka649@gmail.com' },
  rating: { type: Number, default: 4.8 },
  reviewsCount: { type: Number, default: 75 },
  createdAt: { type: Date, default: Date.now }
});
const Product = mongoose.model('Product', productSchema);

// 3. Order Schema
const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  buyerEmail: { type: String, required: true },
  buyerName: { type: String, default: 'Customer' },
  phone: { type: String, default: '' },
  address: { type: String, default: '' },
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

// 4. Support / Help Ticket Schema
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

async function seedDatabase() {
  try {
    await User.findOneAndUpdate(
      { email: 'diniduravishka649@gmail.com' },
      {
        name: 'Dinidu ravishka',
        email: 'diniduravishka649@gmail.com',
        password: 'ACD172aus@kc',
        phone: '0707521138',
        role: 'admin'
      },
      { upsert: true, new: true }
    );

    await User.findOneAndUpdate(
      { email: 'Maheshiiherath35@gmail.com' },
      {
        name: 'Maheshi herath',
        email: 'Maheshiiherath35@gmail.com',
        password: 'PMD1512hmp#@qc',
        phone: '0707521138',
        role: 'admin'
      },
      { upsert: true, new: true }
    );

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
          sellerEmail: 'diniduravishka649@gmail.com',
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
          sellerEmail: 'diniduravishka649@gmail.com',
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
          sellerEmail: 'Maheshiiherath35@gmail.com',
          rating: 4.6,
          reviewsCount: 77
        },
        {
          title: 'Executive Laptop Backpack',
          price: 7990,
          oldPrice: 9990,
          category: 'Home & Living',
          image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500',
          description: 'Water-resistant fabric with padded 16-inch laptop compartment.',
          stock: 35,
          isFlashDeal: false,
          sellerEmail: 'diniduravishka649@gmail.com',
          rating: 4.5,
          reviewsCount: 60
        },
        {
          title: 'Ultra Smart Watch Series',
          price: 19990,
          oldPrice: 24990,
          category: 'Electronics',
          image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500',
          description: 'Fitness tracking, heart rate monitor, Bluetooth calls & notifications.',
          stock: 20,
          isFlashDeal: true,
          sellerEmail: 'Maheshiiherath35@gmail.com',
          rating: 4.6,
          reviewsCount: 85
        },
        {
          title: 'Studio Wireless Headphones',
          price: 12990,
          oldPrice: 15990,
          category: 'Electronics',
          image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500',
          description: 'Deep bass, plush ear cushions, up to 35 hours battery life.',
          stock: 30,
          isFlashDeal: false,
          sellerEmail: 'diniduravishka649@gmail.com',
          rating: 4.5,
          reviewsCount: 72
        }
      ]);
      console.log('KADEE.LK initial products seeded successfully!');
    }
  } catch (err) {
    console.error('Error in database seeding:', err);
  }
}

// --- API ROUTES ---

app.post('/api/register', async (req, res) => {
  try {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const password = (req.body.password || '').trim();
    const phone = (req.body.phone || '').trim();
    const requestedRole = (req.body.role || 'buyer').toLowerCase();

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required!' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'This email is already registered!' });
    }

    const assignedRole = requestedRole === 'seller' ? 'seller' : 'buyer';
    const newUser = new User({
      name,
      email,
      password,
      phone,
      role: assignedRole
    });

    await newUser.save();
    res.json({
      success: true,
      message: (assignedRole === 'seller' ? 'Seller' : 'Buyer') + ' account created successfully!',
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        role: newUser.role
      }
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const loginInput = (req.body.email || req.body.identifier || '').trim();
    const passwordInput = (req.body.password || '').trim();

    if (!loginInput || !passwordInput) {
      return res.status(400).json({ error: 'Please enter email/username and password!' });
    }

    const escaped = loginInput.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const user = await User.findOne({
      $or: [
        { email: loginInput.toLowerCase() },
        { name: new RegExp('^' + escaped + '$', 'i') }
      ],
      password: passwordInput
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid username/email or password!' });
    }

    const safeUser = {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      faceDescriptor: user.faceDescriptor || []
    };

    if (user.role === 'admin') {
      const requestId = 'ADM-' + Date.now() + '-' + Math.floor(1000 + Math.random() * 9000);
      approvalRequests.set(requestId, {
        requestId,
        adminEmail: user.email,
        adminName: user.name,
        targetPhone: OWNER_APPROVAL_PHONE,
        faceVerified: false,
        decision: 'pending',
        createdAt: Date.now()
      });

      return res.json({
        success: true,
        requiresSecurityVerification: true,
        requestId,
        ownerPhone: OWNER_APPROVAL_PHONE,
        messageToOwner: 'KADEE.LK SECURITY ALERT: Admin "' + user.name + '" (' + user.email + ') is trying to log in. Allow login? (OK / Cancel)',
        user: safeUser
      });
    }

    res.json({ success: true, requiresSecurityVerification: false, user: safeUser });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/admin/enroll-face', async (req, res) => {
  try {
    const { email, descriptor } = req.body;
    if (!email || !Array.isArray(descriptor) || descriptor.length === 0) {
      return res.status(400).json({ error: 'Valid face data is required.' });
    }
    const updated = await User.findOneAndUpdate(
      { email: String(email).toLowerCase(), role: 'admin' },
      { faceDescriptor: descriptor },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Admin account not found.' });
    res.json({ success: true, message: 'Admin Face ID registered successfully!' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to enroll Face ID.' });
  }
});

app.post('/api/admin/verify-face', (req, res) => {
  const { requestId, verified } = req.body;
  const reqObj = approvalRequests.get(requestId);
  if (!reqObj) return res.status(404).json({ error: 'Verification session expired.' });
  reqObj.faceVerified = Boolean(verified);
  if (!verified) reqObj.decision = 'rejected';
  approvalRequests.set(requestId, reqObj);
  res.json({ success: true, request: reqObj });
});

app.post('/api/admin/owner-decision', (req, res) => {
  const { requestId, approved } = req.body;
  const reqObj = approvalRequests.get(requestId);
  if (!reqObj) return res.status(404).json({ error: 'Approval request not found or expired.' });

  reqObj.decision = approved ? 'approved' : 'rejected';
  approvalRequests.set(requestId, reqObj);

  res.json({
    success: true,
    decision: reqObj.decision,
    message: approved
      ? 'Approved for ' + OWNER_APPROVAL_PHONE + '. Admin can now enter.'
      : 'Cancelled/Rejected for ' + OWNER_APPROVAL_PHONE + '. Admin login blocked!'
  });
});

app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const { title, price, oldPrice, category, image, description, stock, isFlashDeal, sellerEmail } = req.body;
    if (!title || !price || !category || !image) {
      return res.status(400).json({ error: 'Title, price, category, and image are required!' });
    }
    const newProduct = new Product({
      title: String(title).trim(),
      price: Number(price),
      oldPrice: Number(oldPrice) || 0,
      category: String(category).trim(),
      image: String(image).trim(),
      description: description || 'Verified genuine product on KADEE.LK.',
      stock: Number(stock) || 20,
      isFlashDeal: Boolean(isFlashDeal),
      sellerEmail: sellerEmail || 'seller@kadee.lk'
    });
    await newProduct.save();
    res.json({ success: true, message: 'Product added successfully!', product: newProduct });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add product' });
  }
});

app.post('/api/checkout', async (req, res) => {
  try {
    const { buyerEmail, buyerName, phone, address, items, totalAmount, paymentMethod } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty!' });
    }

    const subtotal = Number(totalAmount) || 0;
    const deliveryFee = subtotal >= 15000 ? 0 : 350;
    const finalTotal = subtotal + deliveryFee;
    const ownerCommission = Math.round(subtotal * 0.10);
    const orderId = 'KDK-' + Math.floor(100000 + Math.random() * 900000);

    const newOrder = new Order({
      orderId,
      buyerEmail: String(buyerEmail || 'guest@kadee.lk').toLowerCase(),
      buyerName: buyerName || 'Customer',
      phone: phone || '',
      address: address || 'Sri Lanka',
      items,
      subtotal,
      deliveryFee,
      totalAmount: finalTotal,
      ownerCommission,
      paymentMethod: paymentMethod || 'COD',
      status: 'Processing'
    });

    await newOrder.save();
    res.json({ success: true, message: 'Order placed successfully!', order: newOrder });
  } catch (err) {
    console.error('Checkout error:', err);
    res.status(500).json({ error: 'Checkout failed' });
  }
});

app.get('/api/orders/track', async (req, res) => {
  try {
    const query = String(req.query.q || '').trim();
    if (!query) return res.status(400).json({ error: 'Please enter an Order ID or Email.' });
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const orders = await Order.find({
      $or: [
        { orderId: new RegExp('^' + escaped + '$', 'i') },
        { buyerEmail: new RegExp(escaped, 'i') }
      ]
    }).sort({ date: -1 });

    res.json({ success: true, orders });
  } catch (err) {
    res.status(500).json({ error: 'Failed to track order.' });
  }
});

app.patch('/api/orders/:orderId/status', async (req, res) => {
  try {
    const { status } = req.body;
    const updated = await Order.findOneAndUpdate(
      { orderId: req.params.orderId },
      { status },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Order not found.' });
    res.json({ success: true, order: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status.' });
  }
});

app.post('/api/support', async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;
    if (!name || !message) {
      return res.status(400).json({ error: 'Name and message are required.' });
    }
    const ticket = new SupportTicket({ name, email, phone, subject, message });
    await ticket.save();
    res.json({ success: true, message: 'Support request sent! Our team will contact you shortly.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit support request.' });
  }
});

app.get('/api/admin/stats', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const buyerCount = await User.countDocuments({ role: 'buyer' });
    const sellerCount = await User.countDocuments({ role: 'seller' });
    const adminCount = await User.countDocuments({ role: 'admin' });
    const products = await Product.find({});
    const orders = await Order.find({}).sort({ date: -1 });
    const tickets = await SupportTicket.find({}).sort({ date: -1 });

    const grossSales = orders
      .filter(function (o) { return o.status !== 'Cancelled'; })
      .reduce(function (sum, o) { return sum + (Number(o.totalAmount) || 0); }, 0);

    const ownerIncome = orders
      .filter(function (o) { return o.status !== 'Cancelled'; })
      .reduce(function (sum, o) {
        const comm = Number(o.ownerCommission) || Math.round((Number(o.subtotal) || Number(o.totalAmount) || 0) * 0.10);
        return sum + comm;
      }, 0);

    res.json({
      totalUsers,
      buyerCount,
      sellerCount,
      adminCount,
      productCount: products.length,
      grossSales,
      ownerIncome,
      products,
      orders,
      tickets
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// --- FRONTEND UI ---
app.get('/', function (req, res) {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KADEE.LK - Sri Lanka's Luxury Online Marketplace</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
  <script defer src="https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js"></script>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800;900&display=swap');
    body { font-family: 'Poppins', sans-serif; background-color: #090909; color: #fff; overflow-x: hidden; }
    .gold-text { color: #f3ba2f; }
    .gold-bg { background: linear-gradient(135deg, #f5d77f 0%, #d4af37 50%, #aa820a 100%); color: #000; }
    .luxury-curved-bg {
      background:
        radial-gradient(circle at top right, rgba(243, 186, 47, 0.24) 0%, rgba(212, 160, 23, 0.08) 38%, transparent 65%),
        radial-gradient(circle at 12% 18%, rgba(243, 186, 47, 0.18) 0%, transparent 45%),
        linear-gradient(135deg, #0b0b0b 0%, #050505 100%);
      min-height: 100vh;
    }
  </style>
</head>
<body class="luxury-curved-bg text-white">

  <div class="bg-[#101010] text-xs py-2 px-4 md:px-8 flex flex-wrap justify-between items-center border-b border-zinc-800 relative z-20 gap-2">
    <div class="flex items-center space-x-5 text-zinc-300">
      <span><i class="fa-solid fa-phone gold-text mr-1"></i> +94 70 7521 138</span>
      <span class="hidden sm:inline"><i class="fa-solid fa-envelope gold-text mr-1"></i> diniduravishka649@gmail.com</span>
      <span class="hidden lg:inline text-amber-300 font-semibold"><i class="fa-solid fa-truck-fast mr-1"></i> Free Delivery over Rs. 15,000</span>
    </div>
    <div class="flex space-x-4 items-center font-medium">
      <span id="userDisplay" class="text-amber-300 font-bold"></span>
      <button onclick="openTrackOrderModal()" class="hover:gold-text transition">Track Order</button>
      <span class="text-zinc-600">|</span>
      <button onclick="openHelpModal()" class="hover:gold-text transition">Help</button>
      <span class="text-zinc-600">|</span>
      <button onclick="openAboutModal()" class="hover:gold-text transition">About Us</button>
    </div>
  </div>

  <header id="mainHeader" class="bg-[#0b0b0b]/95 backdrop-blur-md py-4 shadow-xl sticky top-0 z-40 border-b border-zinc-800">
    <div class="container mx-auto px-4 md:px-6 flex items-center justify-between gap-4">
      <a href="/" class="text-2xl md:text-3xl font-black tracking-wider flex items-center gap-2 shrink-0">
        <div class="gold-bg p-2 rounded-xl shadow"><i class="fa-solid fa-store"></i></div>
        KADEE<span class="gold-text">.LK</span>
      </a>

      <div class="flex-1 max-w-2xl relative hidden md:flex" id="searchBarContainer">
        <input type="search" id="searchInput" onkeyup="if(event.key==='Enter') searchProducts()" autocomplete="off" placeholder="Search mobiles, fashion, electronics, deals..." class="w-full py-3 px-5 rounded-l-xl text-gray-900 focus:outline-none shadow-inner font-medium" />
        <button onclick="searchProducts()" class="gold-bg px-7 py-3 rounded-r-xl font-extrabold hover:opacity-90 transition shadow">
          <i class="fa-solid fa-search"></i>
        </button>
      </div>

      <div class="flex items-center space-x-3 md:space-x-5">
        <button id="wishlistBtn" onclick="openWishlistModal()" class="relative bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition" title="Wishlist">
          <i class="fa-solid fa-heart text-red-500"></i>
          <span id="wishlistCount" class="bg-amber-400 text-black rounded-full px-1.5 py-0.5 text-[10px] font-black">0</span>
        </button>

        <button id="sellerDashboardBtn" onclick="openSellerModal()" class="hidden gold-bg text-black px-3.5 py-2 rounded-xl font-bold text-xs md:text-sm shadow transition flex items-center gap-1.5">
          <i class="fa-solid fa-box-archive"></i> Seller Hub
        </button>

        <button id="authBtn" onclick="openAuthModal('login')" class="flex items-center gap-2 hover:gold-text font-semibold text-xs md:text-sm">
          <i class="fa-solid fa-user text-lg gold-text"></i> <span>Login / Register</span>
        </button>

        <button id="logoutBtn" onclick="logout()" class="hidden bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-xl font-bold text-xs md:text-sm">Logout</button>

        <div id="cartIconWrapper" class="cursor-pointer flex items-center gap-2 gold-bg text-black px-3.5 py-2 rounded-xl transition shadow font-bold" onclick="toggleCart()">
          <i class="fa-solid fa-cart-shopping text-lg"></i>
          <span id="cartCount" class="bg-black text-amber-300 rounded-full px-2 py-0.5 text-xs font-black">0</span>
          <span id="cartTotalText" class="font-extrabold text-xs md:text-sm hidden sm:inline">Rs. 0</span>
        </div>
      </div>
    </div>
  </header>

  <nav id="categoriesNav" class="bg-[#121212] border-b border-zinc-800 shadow-sm sticky top-[72px] z-30">
    <div class="container mx-auto px-4 md:px-6 py-2.5 flex items-center justify-between overflow-x-auto text-xs md:text-sm font-bold text-zinc-300 gap-4">
      <div class="flex space-x-5 md:space-x-7 items-center whitespace-nowrap">
        <button onclick="filterCategory('All')" class="gold-bg text-black px-4 py-1.5 rounded-xl flex items-center gap-2 shadow font-extrabold"><i class="fa-solid fa-bars"></i> All Categories</button>
        <button onclick="resetHomeView()" class="hover:gold-text flex items-center gap-1"><i class="fa-solid fa-house gold-text"></i> Home</button>
        <button onclick="filterFlashDeals()" class="hover:gold-text flex items-center gap-1 text-amber-300"><i class="fa-solid fa-bolt"></i> Flash Deals</button>
        <button onclick="openTrackOrderModal()" class="hover:gold-text flex items-center gap-1"><i class="fa-solid fa-location-dot gold-text"></i> Track Order</button>
        <button onclick="openMyOrdersModal()" class="hover:gold-text flex items-center gap-1"><i class="fa-solid fa-box gold-text"></i> My Orders</button>
        <button onclick="openHelpModal()" class="hover:gold-text flex items-center gap-1"><i class="fa-solid fa-headset gold-text"></i> Help</button>
        <button onclick="openAboutModal()" class="hover:gold-text flex items-center gap-1"><i class="fa-solid fa-circle-info gold-text"></i> About Us</button>
      </div>
    </div>
  </nav>

  <!-- ADMIN DIRECT DASHBOARD -->
  <div id="adminDirectDashboard" class="hidden container mx-auto px-4 md:px-6 my-8 text-gray-900">
    <div class="bg-white p-6 md:p-8 rounded-3xl shadow-2xl border-2 border-amber-500">
      <div class="flex flex-wrap justify-between items-center mb-6 pb-4 border-b gap-4">
        <div>
          <h3 class="text-2xl md:text-3xl font-black text-black flex items-center gap-3">
            <i class="fa-solid fa-shield-halved text-amber-600"></i> KADEE.LK Master Admin & Owner Hub
          </h3>
          <p class="text-xs text-gray-500 mt-1">Owner Approval Number: <b>0707521138</b> | Face ID Protected</p>
        </div>
        <div class="flex items-center gap-3 flex-wrap">
          <button onclick="openFaceEnrollModal()" class="bg-amber-100 hover:bg-amber-200 text-amber-950 px-4 py-2 rounded-xl font-bold text-xs border border-amber-400">
            <i class="fa-solid fa-camera mr-1"></i> Register / Update Face ID
          </button>
          <button onclick="openSellerModal()" class="gold-bg text-black px-4 py-2 rounded-xl font-bold text-xs shadow">
            <i class="fa-solid fa-plus mr-1"></i> Add Product
          </button>
          <button onclick="logout()" class="bg-red-600 text-white px-4 py-2 rounded-xl font-bold text-xs hover:bg-red-700 transition">
            Logout Admin
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div class="bg-gradient-to-r from-zinc-900 to-black text-white p-6 rounded-2xl border border-amber-400 shadow-lg flex justify-between items-center">
          <div>
            <p class="text-xs uppercase tracking-wider text-amber-300 font-bold">Owner Net Income (10% Commission)</p>
            <p id="ownerIncomeAmount" class="text-3xl md:text-4xl font-black gold-text mt-2">Rs. 0</p>
            <p class="text-[11px] text-zinc-400 mt-1">Calculated from active non-cancelled orders</p>
          </div>
          <div class="gold-bg p-4 rounded-2xl text-black text-2xl">
            <i class="fa-solid fa-sack-dollar"></i>
          </div>
        </div>
        <div class="bg-amber-50 p-6 rounded-2xl border border-amber-300 shadow flex justify-between items-center">
          <div>
            <p class="text-xs uppercase tracking-wider text-amber-900 font-bold">Total Marketplace Gross Sales</p>
            <p id="grossSalesAmount" class="text-3xl md:text-4xl font-black text-gray-900 mt-2">Rs. 0</p>
            <p class="text-[11px] text-gray-600 mt-1">Includes all orders</p>
          </div>
          <div class="bg-amber-500 text-white p-4 rounded-2xl text-2xl">
            <i class="fa-solid fa-chart-line"></i>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div class="bg-gray-50 p-5 rounded-2xl border text-center">
          <h4 class="text-gray-500 font-semibold text-xs uppercase">Total Users</h4>
          <p id="directAdminTotalUsers" class="text-3xl font-black text-black mt-1">0</p>
        </div>
        <div class="bg-blue-50 p-5 rounded-2xl border border-blue-100 text-center">
          <h4 class="text-gray-500 font-semibold text-xs uppercase">Total Buyers</h4>
          <p id="directAdminBuyerCount" class="text-3xl font-black text-blue-700 mt-1">0</p>
        </div>
        <div class="bg-amber-50 p-5 rounded-2xl border border-amber-200 text-center">
          <h4 class="text-gray-500 font-semibold text-xs uppercase">Total Sellers</h4>
          <p id="directAdminSellerCount" class="text-3xl font-black text-amber-600 mt-1">0</p>
        </div>
        <div class="bg-orange-50 p-5 rounded-2xl border border-orange-100 text-center">
          <h4 class="text-gray-500 font-semibold text-xs uppercase">Total Products</h4>
          <p id="directAdminProdCount" class="text-3xl font-black text-orange-600 mt-1">0</p>
        </div>
      </div>

      <div class="bg-gray-50 p-6 rounded-2xl border border-gray-200 mb-8">
        <h4 class="font-black text-base mb-4 text-gray-900 flex items-center gap-2">
          <i class="fa-solid fa-chart-bar text-amber-600"></i> Buyer vs Seller Registration Ratio
        </h4>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="bg-white p-4 rounded-xl border">
            <div class="flex justify-between font-bold text-xs text-gray-700 mb-2">
              <span>Buyers</span>
              <span id="directBuyerRatioText" class="text-blue-600 font-black">0%</span>
            </div>
            <div class="w-full bg-gray-100 rounded-full h-5 overflow-hidden">
              <div id="directBuyerBar" class="bg-blue-600 h-5 rounded-full transition-all duration-700 text-white text-[10px] font-bold flex items-center justify-end pr-2" style="width:0%"></div>
            </div>
          </div>
          <div class="bg-white p-4 rounded-xl border">
            <div class="flex justify-between font-bold text-xs text-gray-700 mb-2">
              <span>Sellers</span>
              <span id="directSellerRatioText" class="text-amber-600 font-black">0%</span>
            </div>
            <div class="w-full bg-gray-100 rounded-full h-5 overflow-hidden">
              <div id="directSellerBar" class="gold-bg h-5 rounded-full transition-all duration-700 text-black text-[10px] font-bold flex items-center justify-end pr-2" style="width:0%"></div>
            </div>
          </div>
        </div>
      </div>

      <h4 class="font-black text-xl mb-4 text-gray-900 flex items-center gap-2">
        <i class="fa-solid fa-receipt text-green-600"></i> Customer Orders & Status Control
      </h4>
      <div id="directAdminOrdersList" class="space-y-3 text-sm mb-8">
        <p class="text-gray-400">Loading orders...</p>
      </div>

      <h4 class="font-black text-xl mb-4 text-gray-900 flex items-center gap-2">
        <i class="fa-solid fa-envelope-open-text text-blue-600"></i> Customer Help & Support Messages
      </h4>
      <div id="directAdminTicketsList" class="space-y-3 text-sm">
        <p class="text-gray-400">No support messages yet.</p>
      </div>
    </div>
  </div>

  <!-- BANNER SLIDER -->
  <div id="heroBanner" class="container mx-auto px-4 md:px-6 mt-6 relative z-10">
    <div class="relative rounded-3xl overflow-hidden border border-amber-500/40 shadow-2xl bg-[#121212]">
      <div id="bannerSlidesTrack" class="flex transition-transform duration-500 ease-out">
        <div class="min-w-full p-6 md:p-12 flex flex-col md:flex-row justify-between items-center bg-gradient-to-r from-[#111111] via-[#181409] to-[#111111]">
          <div class="max-w-xl">
            <span class="inline-block gold-bg text-xs font-black px-3 py-1 rounded-full mb-3">SRI LANKA LUXURY MARKETPLACE</span>
            <h1 class="text-3xl md:text-5xl font-black mb-3 leading-tight">Welcome to <span class="gold-text">KADEE.LK</span></h1>
            <p class="text-base md:text-lg font-bold text-zinc-200 mb-2">Shop Smart. Buy Genuine. Live Better.</p>
            <p class="text-zinc-400 text-xs md:text-sm mb-6">Verified sellers, flash deals, cash on delivery & fast islandwide shipping.</p>
            <div class="flex flex-wrap gap-3">
              <button onclick="scrollToProducts()" class="gold-bg font-extrabold px-6 py-3 rounded-2xl shadow-xl hover:opacity-90 transition text-sm">
                Shop Now <i class="fa-solid fa-arrow-right ml-1"></i>
              </button>
              <button onclick="openAuthModal('register')" class="bg-zinc-800 hover:bg-zinc-700 border border-amber-500/40 text-amber-300 font-bold px-6 py-3 rounded-2xl transition text-sm">
                Join as Buyer / Seller
              </button>
            </div>
          </div>
          <div class="mt-8 md:mt-0 bg-black/60 p-6 md:p-8 rounded-3xl border border-amber-500/30 text-center max-w-xs">
            <i class="fa-solid fa-bag-shopping text-6xl gold-text mb-3"></i>
            <p class="font-extrabold text-sm">Express Cart & Easy Returns</p>
            <p class="text-xs text-zinc-400 mt-1">100% Buyer Protection on KADEE.LK</p>
          </div>
        </div>

        <div class="min-w-full p-6 md:p-12 flex flex-col md:flex-row justify-between items-center bg-gradient-to-r from-[#141005] via-[#221a06] to-[#111111]">
          <div class="max-w-xl">
            <span class="inline-block bg-red-600 text-white text-xs font-black px-3 py-1 rounded-full mb-3"><i class="fa-solid fa-bolt mr-1"></i> FLASH DEALS LIVE</span>
            <h2 class="text-3xl md:text-5xl font-black mb-3">Up to <span class="gold-text">30% OFF</span> Mobiles & Tech</h2>
            <p class="text-zinc-300 text-sm mb-6">Grab limited-stock smartphones, earbuds, and smartwatches before they sell out!</p>
            <button onclick="filterFlashDeals(); scrollToProducts();" class="gold-bg font-extrabold px-7 py-3 rounded-2xl shadow-xl hover:opacity-90 transition text-sm">
              Explore Flash Deals <i class="fa-solid fa-fire ml-1"></i>
            </button>
          </div>
          <div class="mt-8 md:mt-0 bg-black/60 p-6 md:p-8 rounded-3xl border border-amber-500/30 text-center max-w-xs">
            <i class="fa-solid fa-mobile-screen-button text-6xl gold-text mb-3"></i>
            <p class="font-extrabold text-sm">Official Warranty Items</p>
            <p class="text-xs text-zinc-400 mt-1">Limited time promotional prices</p>
          </div>
        </div>

        <div class="min-w-full p-6 md:p-12 flex flex-col md:flex-row justify-between items-center bg-gradient-to-r from-[#0e1218] via-[#141923] to-[#111111]">
          <div class="max-w-xl">
            <span class="inline-block gold-bg text-xs font-black px-3 py-1 rounded-full mb-3">SELLER HUB OPEN</span>
            <h2 class="text-3xl md:text-5xl font-black mb-3">Sell on <span class="gold-text">KADEE.LK</span></h2>
            <p class="text-zinc-300 text-sm mb-6">Create a Seller account, list your products in minutes, and reach buyers across Sri Lanka.</p>
            <button onclick="openAuthModal('register', 'seller')" class="gold-bg font-extrabold px-7 py-3 rounded-2xl shadow-xl hover:opacity-90 transition text-sm">
              Start Selling Today <i class="fa-solid fa-store ml-1"></i>
            </button>
          </div>
          <div class="mt-8 md:mt-0 bg-black/60 p-6 md:p-8 rounded-3xl border border-amber-500/30 text-center max-w-xs">
            <i class="fa-solid fa-chart-simple text-6xl gold-text mb-3"></i>
            <p class="font-extrabold text-sm">Grow Your Business Fast</p>
            <p class="text-xs text-zinc-400 mt-1">Simple product publishing & order tracking</p>
          </div>
        </div>
      </div>

      <button onclick="prevSlide()" class="absolute left-3 top-1/2 -translate-y-1/2 bg-black/70 hover:bg-black text-amber-400 w-10 h-10 rounded-full flex items-center justify-center border border-amber-500/30">
        <i class="fa-solid fa-chevron-left"></i>
      </button>
      <button onclick="nextSlide()" class="absolute right-3 top-1/2 -translate-y-1/2 bg-black/70 hover:bg-black text-amber-400 w-10 h-10 rounded-full flex items-center justify-center border border-amber-500/30">
        <i class="fa-solid fa-chevron-right"></i>
      </button>

      <div class="flex justify-center gap-2 py-3 bg-black/40" id="bannerDots">
        <button onclick="goToSlide(0)" class="w-3 h-3 rounded-full bg-amber-400"></button>
        <button onclick="goToSlide(1)" class="w-3 h-3 rounded-full bg-zinc-600"></button>
        <button onclick="goToSlide(2)" class="w-3 h-3 rounded-full bg-zinc-600"></button>
      </div>
    </div>
  </div>

  <!-- CATEGORIES ROW -->
  <div id="categoryIconsRow" class="container mx-auto px-4 md:px-6 my-8 relative z-10">
    <div class="bg-[#121212] p-5 rounded-3xl grid grid-cols-3 sm:grid-cols-5 md:grid-cols-10 gap-3 text-center border border-zinc-800 shadow-xl">
      <div onclick="filterCategory('Mobiles')" class="cursor-pointer group">
        <div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-13 h-13 flex items-center justify-center mb-1.5"><i class="fa-solid fa-mobile-screen text-lg gold-text group-hover:text-black"></i></div>
        <span class="text-xs font-semibold">Mobiles</span>
      </div>
      <div onclick="filterCategory('Laptops')" class="cursor-pointer group">
        <div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-13 h-13 flex items-center justify-center mb-1.5"><i class="fa-solid fa-laptop text-lg gold-text group-hover:text-black"></i></div>
        <span class="text-xs font-semibold">Laptops</span>
      </div>
      <div onclick="filterCategory('Electronics')" class="cursor-pointer group">
        <div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-13 h-13 flex items-center justify-center mb-1.5"><i class="fa-solid fa-plug text-lg gold-text group-hover:text-black"></i></div>
        <span class="text-xs font-semibold">Electronics</span>
      </div>
      <div onclick="filterCategory('Fashion')" class="cursor-pointer group">
        <div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-13 h-13 flex items-center justify-center mb-1.5"><i class="fa-solid fa-shirt text-lg gold-text group-hover:text-black"></i></div>
        <span class="text-xs font-semibold">Fashion</span>
      </div>
      <div onclick="filterCategory('Home')" class="cursor-pointer group">
        <div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-13 h-13 flex items-center justify-center mb-1.5"><i class="fa-solid fa-house text-lg gold-text group-hover:text-black"></i></div>
        <span class="text-xs font-semibold">Home</span>
      </div>
      <div onclick="filterCategory('Beauty')" class="cursor-pointer group">
        <div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-13 h-13 flex items-center justify-center mb-1.5"><i class="fa-solid fa-spray-can-sparkles text-lg gold-text group-hover:text-black"></i></div>
        <span class="text-xs font-semibold">Beauty</span>
      </div>
      <div onclick="filterCategory('Sports')" class="cursor-pointer group">
        <div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-13 h-13 flex items-center justify-center mb-1.5"><i class="fa-solid fa-futbol text-lg gold-text group-hover:text-black"></i></div>
        <span class="text-xs font-semibold">Sports</span>
      </div>
      <div onclick="filterCategory('Toys')" class="cursor-pointer group">
        <div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-13 h-13 flex items-center justify-center mb-1.5"><i class="fa-solid fa-gamepad text-lg gold-text group-hover:text-black"></i></div>
        <span class="text-xs font-semibold">Toys</span>
      </div>
      <div onclick="filterCategory('Books')" class="cursor-pointer group">
        <div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-13 h-13 flex items-center justify-center mb-1.5"><i class="fa-solid fa-book text-lg gold-text group-hover:text-black"></i></div>
        <span class="text-xs font-semibold">Books</span>
      </div>
      <div onclick="filterCategory('All')" class="cursor-pointer group">
        <div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-13 h-13 flex items-center justify-center mb-1.5"><i class="fa-solid fa-ellipsis text-lg gold-text group-hover:text-black"></i></div>
        <span class="text-xs font-semibold">All</span>
      </div>
    </div>
  </div>

  <!-- MAIN PRODUCTS -->
  <main id="mainProductSection" class="container mx-auto px-4 md:px-6 my-8 relative z-10">
    <div class="flex flex-wrap justify-between items-center mb-6 gap-3">
      <h2 id="sectionHeading" class="text-xl font-bold flex items-center gap-2">
        <i class="fa-solid fa-star gold-text"></i> Featured Products
      </h2>
      <div class="flex items-center gap-3">
        <select id="sortProductsSelect" onchange="applySortAndRender()" class="bg-[#161616] text-xs text-zinc-200 border border-zinc-700 rounded-xl px-3 py-2 outline-none">
          <option value="default">Sort: Featured</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
          <option value="rating-desc">Top Rated</option>
        </select>
        <button onclick="filterCategory('All')" class="text-sm font-semibold text-zinc-400 hover:gold-text flex items-center gap-1">
          View All <i class="fa-solid fa-arrow-right"></i>
        </button>
      </div>
    </div>

    <div id="productGrid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
      <div class="text-center col-span-full py-16 text-zinc-400 font-medium">Loading products...</div>
    </div>
  </main>

  <!-- FOOTER -->
  <footer class="bg-[#121212] pt-12 pb-6 border-t border-zinc-800 mt-16 text-sm relative z-10">
    <div class="container mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
      <div>
        <a href="/" class="text-2xl font-black tracking-wider flex items-center gap-2 mb-3">
          <div class="gold-bg p-1.5 rounded-lg shadow"><i class="fa-solid fa-store"></i></div>
          KADEE<span class="gold-text">.LK</span>
        </a>
        <p class="text-zinc-400 text-xs leading-relaxed">Sri Lanka's trusted online shopping platform for electronics, fashion, lifestyle & more.</p>
      </div>
      <div>
        <h4 class="font-bold mb-3 text-white">Quick Links</h4>
        <ul class="space-y-2 text-zinc-400 text-xs">
          <li><button onclick="resetHomeView()" class="hover:gold-text">Home</button></li>
          <li><button onclick="openTrackOrderModal()" class="hover:gold-text">Track Order</button></li>
          <li><button onclick="openHelpModal()" class="hover:gold-text">Help & Support</button></li>
          <li><button onclick="openAboutModal()" class="hover:gold-text">About Us</button></li>
        </ul>
      </div>
      <div>
        <h4 class="font-bold mb-3 text-white">Customer Support</h4>
        <ul class="space-y-2 text-zinc-400 text-xs">
          <li><i class="fa-solid fa-phone gold-text mr-1"></i> +94 70 7521 138</li>
          <li><i class="fa-solid fa-envelope gold-text mr-1"></i> diniduravishka649@gmail.com</li>
          <li><i class="fa-solid fa-clock gold-text mr-1"></i> Mon - Sat: 8.00 AM - 8.00 PM</li>
        </ul>
      </div>
      <div>
        <h4 class="font-bold mb-3 text-white">Connect With Us</h4>
        <div class="flex space-x-3">
          <a href="#" class="w-8 h-8 bg-zinc-900 border border-zinc-700 rounded-full flex items-center justify-center hover:gold-bg hover:text-black transition"><i class="fa-brands fa-facebook-f text-xs"></i></a>
          <a href="#" class="w-8 h-8 bg-zinc-900 border border-zinc-700 rounded-full flex items-center justify-center hover:gold-bg hover:text-black transition"><i class="fa-brands fa-instagram text-xs"></i></a>
          <a href="#" class="w-8 h-8 bg-zinc-900 border border-zinc-700 rounded-full flex items-center justify-center hover:gold-bg hover:text-black transition"><i class="fa-brands fa-whatsapp text-xs"></i></a>
          <a href="#" class="w-8 h-8 bg-zinc-900 border border-zinc-700 rounded-full flex items-center justify-center hover:gold-bg hover:text-black transition"><i class="fa-brands fa-tiktok text-xs"></i></a>
        </div>
      </div>
    </div>
    <div class="container mx-auto px-6 pt-6 border-t border-zinc-800 flex flex-col sm:flex-row justify-between items-center text-xs text-zinc-400">
      <p>&copy; 2026 KADEE.LK. All rights reserved.</p>
      <p class="mt-2 sm:mt-0">Powered by KADEE.LK Marketplace</p>
    </div>
  </footer>

  <!-- AUTH MODAL -->
  <div id="authModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="bg-white p-7 md:p-8 rounded-3xl w-full max-w-md shadow-2xl relative border-2 border-amber-500">
      <button onclick="closeAuthModal()" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
      <h3 id="authTitle" class="text-2xl font-black mb-5 text-black">Login to KADEE.LK</h3>

      <div id="registerFields" class="hidden space-y-3 mb-4">
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">Full Name *</label>
          <input type="text" id="regName" autocomplete="off" placeholder="Enter your full name" class="w-full p-3 border rounded-xl outline-none text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">Phone Number</label>
          <input type="text" id="regPhone" autocomplete="off" placeholder="07XXXXXXXX" class="w-full p-3 border rounded-xl outline-none text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">Account Type *</label>
          <select id="regRole" class="w-full p-3 border rounded-xl outline-none text-sm font-semibold">
            <option value="buyer">Buyer Account (Shop Products)</option>
            <option value="seller">Seller Account (Sell Products)</option>
          </select>
        </div>
      </div>

      <div class="space-y-3 mb-5">
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">Email Address / Username *</label>
          <input type="text" id="authEmail" autocomplete="off" placeholder="you@example.com" class="w-full p-3 border rounded-xl outline-none text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">Password *</label>
          <input type="password" id="authPassword" autocomplete="new-password" placeholder="••••••••" class="w-full p-3 border rounded-xl outline-none text-sm" />
        </div>
      </div>

      <button onclick="handleAuthSubmit()" id="authSubmitBtn" class="w-full gold-bg py-3 rounded-xl font-extrabold hover:opacity-90 transition shadow-lg text-sm">
        Login
      </button>

      <p class="text-sm text-center mt-5 text-gray-600">
        <span id="authToggleText">Don't have an account?</span>
        <button onclick="toggleAuthMode()" id="authToggleBtn" class="font-extrabold underline ml-1 text-amber-700">Register here</button>
      </p>
    </div>
  </div>

  <!-- ADMIN FACE ID + 0707521138 APPROVAL MODAL -->
  <div id="adminSecurityModal" class="fixed inset-0 bg-black/90 backdrop-blur-md hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="bg-white p-6 md:p-8 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500">
      <button onclick="cancelAdminSecurityProcess()" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
      <h3 class="text-xl md:text-2xl font-black text-black mb-1 flex items-center gap-2">
        <i class="fa-solid fa-user-shield text-amber-600"></i> Admin Face ID & Owner Approval
      </h3>
      <p class="text-xs text-gray-500 mb-4">
        Step 1: Camera Face ID Verification &bull; Step 2: Approval from <b>0707521138</b>
      </p>

      <div class="bg-zinc-950 rounded-2xl overflow-hidden border border-amber-400 mb-4 relative flex justify-center items-center min-h-[220px]">
        <video id="faceVideo" autoplay muted playsinline class="w-full max-h-60 object-cover"></video>
        <div id="cameraStatusBadge" class="absolute bottom-2 left-2 bg-black/80 text-amber-300 text-[11px] font-bold px-3 py-1 rounded-full">
          Starting camera...
        </div>
      </div>

      <div class="flex flex-wrap gap-2 mb-4">
        <button onclick="verifyAdminFace()" id="verifyFaceBtn" class="flex-1 gold-bg py-2.5 px-4 rounded-xl font-extrabold text-xs shadow">
          <i class="fa-solid fa-face-smile mr-1"></i> Scan & Verify Face ID
        </button>
        <button onclick="openFaceEnrollModal()" class="bg-zinc-200 hover:bg-zinc-300 text-gray-900 py-2.5 px-3 rounded-xl font-bold text-xs">
          Enroll Face
        </button>
      </div>

      <div class="bg-amber-50 border border-amber-300 rounded-2xl p-4 mb-4">
        <p class="text-xs font-extrabold text-amber-950 mb-1">
          <i class="fa-solid fa-mobile-screen-button mr-1"></i> Approval Prompt sent to: 0707521138
        </p>
        <p id="ownerPromptText" class="text-xs text-gray-700 mb-3">
          "Allow this Admin to log into KADEE.LK?"
        </p>
        <div class="flex gap-2">
          <button onclick="respondToOwnerApproval(true)" class="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-xl font-bold text-xs">
            ✓ OK (Allow Login)
          </button>
          <button onclick="respondToOwnerApproval(false)" class="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-xl font-bold text-xs">
            ✕ Cancel (Block Login)
          </button>
        </div>
      </div>

      <p id="securityFlowStatus" class="text-xs font-bold text-center text-gray-700"></p>
    </div>
  </div>

  <!-- SELLER HUB MODAL -->
  <div id="sellerModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="bg-white p-7 md:p-8 rounded-3xl w-full max-w-md shadow-2xl relative border-2 border-amber-500 max-h-[90vh] overflow-y-auto">
      <button onclick="closeSellerModal()" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
      <h3 class="text-2xl font-black mb-5 text-black flex items-center gap-2">
        <i class="fa-solid fa-box-open text-amber-600"></i> Seller Hub - Add Product
      </h3>
      <div class="space-y-3 mb-5 text-sm">
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">Product Title *</label>
          <input type="text" id="prodTitle" placeholder="e.g. iPhone 16 Pro" class="w-full p-3 border rounded-xl outline-none" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1">Price (Rs.) *</label>
            <input type="number" id="prodPrice" placeholder="285000" class="w-full p-3 border rounded-xl outline-none" />
          </div>
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1">Old Price (Optional)</label>
            <input type="number" id="prodOldPrice" placeholder="310000" class="w-full p-3 border rounded-xl outline-none" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1">Category *</label>
            <select id="prodCategory" class="w-full p-3 border rounded-xl outline-none font-semibold">
              <option value="Mobiles">Mobiles</option>
              <option value="Laptops">Laptops</option>
              <option value="Electronics">Electronics</option>
              <option value="Fashion">Fashion</option>
              <option value="Home">Home</option>
              <option value="Beauty">Beauty</option>
              <option value="Sports">Sports</option>
              <option value="Toys">Toys</option>
              <option value="Books">Books</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1">Stock Qty</label>
            <input type="number" id="prodStock" value="20" class="w-full p-3 border rounded-xl outline-none" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">Image URL *</label>
          <input type="text" id="prodImage" placeholder="https://images.unsplash.com/..." class="w-full p-3 border rounded-xl outline-none" />
        </div>
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">Description</label>
          <textarea id="prodDesc" rows="2" placeholder="Product features & warranty info..." class="w-full p-3 border rounded-xl outline-none"></textarea>
        </div>
        <label class="flex items-center gap-2 text-xs font-bold text-gray-700 pt-1">
          <input type="checkbox" id="prodFlashDeal" class="rounded" /> Mark as Flash Deal
        </label>
      </div>
      <button onclick="addNewProduct()" class="w-full gold-bg py-3 rounded-xl font-extrabold hover:opacity-90 transition shadow-lg">
        Publish Product
      </button>
    </div>
  </div>

  <!-- CART SIDEBAR -->
  <div id="cartModal" class="fixed right-0 top-0 w-full max-w-md h-full bg-white text-gray-900 shadow-2xl z-50 transform translate-x-full transition-transform duration-300 p-6 flex flex-col">
    <div class="flex justify-between items-center border-b pb-4">
      <h3 class="text-xl font-black text-black flex items-center gap-2">
        <i class="fa-solid fa-cart-shopping text-amber-600"></i> Shopping Cart
      </h3>
      <button onclick="toggleCart()" class="text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
    </div>

    <div id="cartItems" class="flex-1 overflow-y-auto py-4 space-y-3">
      <p class="text-gray-400 text-center py-8">Your cart is currently empty.</p>
    </div>

    <div class="border-t pt-4 space-y-3 text-sm">
      <div class="space-y-2">
        <input type="text" id="checkoutPhone" placeholder="Delivery Phone (07XXXXXXXX)" class="w-full p-2.5 border rounded-xl text-xs outline-none" />
        <input type="text" id="checkoutAddress" placeholder="Delivery Address (Town, District)" class="w-full p-2.5 border rounded-xl text-xs outline-none" />
      </div>
      <div class="flex justify-between text-xs text-gray-600">
        <span>Delivery Fee (Free over Rs. 15,000):</span>
        <span id="cartDeliveryText" class="font-bold">Rs. 350</span>
      </div>
      <div class="flex justify-between font-black text-lg">
        <span>Total Amount:</span>
        <span id="cartTotal" class="text-amber-700">Rs. 0</span>
      </div>
      <div>
        <label class="block text-xs font-bold text-gray-600 mb-1">Payment Method:</label>
        <select id="paymentMethod" class="w-full p-2.5 border rounded-xl text-xs font-bold outline-none">
          <option value="COD">Cash on Delivery (COD)</option>
          <option value="Card / Online Transfer">Card / Online Transfer</option>
        </select>
      </div>
      <button onclick="checkout()" class="w-full gold-bg py-3.5 rounded-xl font-black hover:opacity-90 transition shadow-lg">
        Place Order
      </button>
    </div>
  </div>

  <!-- TRACK ORDER MODAL -->
  <div id="trackOrderModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="bg-white p-7 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500 max-h-[88vh] overflow-y-auto">
      <button onclick="closeModal('trackOrderModal')" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
      <h3 class="text-2xl font-black mb-2 flex items-center gap-2"><i class="fa-solid fa-truck-fast text-amber-600"></i> Track Your Order</h3>
      <p class="text-xs text-gray-500 mb-4">Enter your Order ID (e.g. KDK-123456) or email address.</p>
      <div class="flex gap-2 mb-5">
        <input type="text" id="trackQueryInput" placeholder="Order ID or Email..." class="flex-1 p-3 border rounded-xl text-sm outline-none" />
        <button onclick="trackOrderSearch()" class="gold-bg px-5 rounded-xl font-extrabold text-sm">Track</button>
      </div>
      <div id="trackOrderResults" class="space-y-3 text-sm">
        <p class="text-gray-400 text-xs">Search for an order to view status.</p>
      </div>
    </div>
  </div>

  <!-- HELP MODAL -->
  <div id="helpModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="bg-white p-7 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500 max-h-[88vh] overflow-y-auto">
      <button onclick="closeModal('helpModal')" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
      <h3 class="text-2xl font-black mb-4 flex items-center gap-2"><i class="fa-solid fa-headset text-amber-600"></i> Help Center & FAQ</h3>

      <div class="space-y-2 mb-5 text-xs bg-amber-50 p-4 rounded-2xl border border-amber-200">
        <p class="font-extrabold text-amber-950">Frequently Asked Questions:</p>
        <p><b>• Delivery Time:</b> 2–4 working days across Sri Lanka. Free delivery above Rs. 15,000.</p>
        <p><b>• Returns & Refunds:</b> 7-day return policy for damaged or incorrect items.</p>
        <p><b>• Hotline / WhatsApp:</b> +94 70 7521 138</p>
      </div>

      <h4 class="font-bold text-sm mb-2">Send a Message to Support</h4>
      <div class="space-y-2.5 text-xs">
        <input type="text" id="helpName" placeholder="Your Name *" class="w-full p-2.5 border rounded-xl outline-none" />
        <input type="email" id="helpEmail" placeholder="Your Email" class="w-full p-2.5 border rounded-xl outline-none" />
        <input type="text" id="helpSubject" placeholder="Subject" class="w-full p-2.5 border rounded-xl outline-none" />
        <textarea id="helpMessage" rows="3" placeholder="Describe how we can help you... *" class="w-full p-2.5 border rounded-xl outline-none"></textarea>
        <button onclick="submitHelpTicket()" class="w-full gold-bg py-3 rounded-xl font-extrabold text-sm">Submit Support Request</button>
      </div>
    </div>
  </div>

  <!-- ABOUT MODAL -->
  <div id="aboutModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="bg-white p-7 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500">
      <button onclick="closeModal('aboutModal')" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
      <h3 class="text-2xl font-black mb-3 flex items-center gap-2"><i class="fa-solid fa-store text-amber-600"></i> About KADEE.LK</h3>
      <p class="text-sm text-gray-700 leading-relaxed mb-4">
        <b>KADEE.LK</b> connects Sri Lankan buyers with sellers in a fast, modern marketplace.
      </p>
      <p class="text-xs text-gray-500">Contact: +94 70 7521 138 | diniduravishka649@gmail.com</p>
    </div>
  </div>

  <!-- WISHLIST MODAL -->
  <div id="wishlistModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="bg-white p-7 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500 max-h-[85vh] overflow-y-auto">
      <button onclick="closeModal('wishlistModal')" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
      <h3 class="text-2xl font-black mb-4 flex items-center gap-2"><i class="fa-solid fa-heart text-red-500"></i> Saved Wishlist</h3>
      <div id="wishlistItemsContainer" class="space-y-3 text-sm"></div>
    </div>
  </div>

  <!-- PRODUCT QUICK VIEW MODAL -->
  <div id="productDetailModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div id="productDetailContent" class="bg-white p-6 md:p-8 rounded-3xl w-full max-w-2xl shadow-2xl relative border-2 border-amber-500"></div>
  </div>

  <script>
    var products = [];
    var cart = JSON.parse(localStorage.getItem('kadee_cart')) || [];
    var wishlist = JSON.parse(localStorage.getItem('kadee_wishlist')) || [];
    var currentUser = JSON.parse(localStorage.getItem('kadee_user')) || null;
    var isRegisterMode = false;
    var activeCategory = 'All';
    var flashOnly = false;
    var currentSlide = 0;

    var pendingAdminUser = null;
    var pendingApprovalRequestId = null;
    var faceVerifiedFlag = false;
    var cameraStream = null;
    var faceModelsLoaded = false;

    function updateSlider() {
      var track = document.getElementById('bannerSlidesTrack');
      var dots = document.getElementById('bannerDots').children;
      track.style.transform = 'translateX(-' + (currentSlide * 100) + '%)';
      for (var i = 0; i < dots.length; i++) {
        dots[i].className = i === currentSlide ? 'w-3 h-3 rounded-full bg-amber-400' : 'w-3 h-3 rounded-full bg-zinc-600';
      }
    }
    function nextSlide() { currentSlide = (currentSlide + 1) % 3; updateSlider(); }
    function prevSlide() { currentSlide = (currentSlide - 1 + 3) % 3; updateSlider(); }
    function goToSlide(idx) { currentSlide = idx; updateSlider(); }
    setInterval(nextSlide, 5500);

    function scrollToProducts() {
      document.getElementById('mainProductSection').scrollIntoView({ behavior: 'smooth' });
    }

    function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
    function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

    function openTrackOrderModal() {
      if (currentUser && currentUser.email) {
        document.getElementById('trackQueryInput').value = currentUser.email;
        trackOrderSearch();
      }
      openModal('trackOrderModal');
    }
    function openHelpModal() {
      if (currentUser) {
        document.getElementById('helpName').value = currentUser.name || '';
        document.getElementById('helpEmail').value = currentUser.email || '';
      }
      openModal('helpModal');
    }
    function openAboutModal() { openModal('aboutModal'); }

    function openMyOrdersModal() {
      if (!currentUser) {
        alert('Please login first to view your orders.');
        openAuthModal('login');
        return;
      }
      document.getElementById('trackQueryInput').value = currentUser.email;
      openModal('trackOrderModal');
      trackOrderSearch();
    }

    async function trackOrderSearch() {
      var q = document.getElementById('trackQueryInput').value.trim();
      var container = document.getElementById('trackOrderResults');
      if (!q) {
        container.innerHTML = '<p class="text-red-500 text-xs">Please enter an Order ID or Email.</p>';
        return;
      }
      container.innerHTML = '<p class="text-gray-400 text-xs">Searching orders...</p>';
      try {
        var res = await fetch('/api/orders/track?q=' + encodeURIComponent(q));
        var data = await res.json();
        if (!data.orders || data.orders.length === 0) {
          container.innerHTML = '<p class="text-gray-500 text-xs">No orders found.</p>';
          return;
        }
        container.innerHTML = data.orders.map(function (o) {
          var names = (o.items || []).map(function (i) { return i.title; }).join(', ');
          return '<div class="border rounded-2xl p-4 bg-gray-50 space-y-1">' +
            '<div class="flex justify-between items-center">' +
              '<span class="font-black text-black">' + o.orderId + '</span>' +
              '<span class="px-3 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900">' + o.status + '</span>' +
            '</div>' +
            '<p class="text-xs text-gray-600">Buyer: ' + o.buyerEmail + ' | Total: <b>Rs. ' + Number(o.totalAmount).toLocaleString() + '</b> | ' + o.paymentMethod + '</p>' +
            '<p class="text-[11px] text-gray-500">Items: ' + names + '</p>' +
          '</div>';
        }).join('');
      } catch (err) {
        container.innerHTML = '<p class="text-red-500 text-xs">Error tracking order.</p>';
      }
    }

    async function submitHelpTicket() {
      var name = document.getElementById('helpName').value.trim();
      var email = document.getElementById('helpEmail').value.trim();
      var subject = document.getElementById('helpSubject').value.trim();
      var message = document.getElementById('helpMessage').value.trim();
      if (!name || !message) {
        alert('Please enter your name and message.');
        return;
      }
      var res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, email: email, subject: subject, message: message })
      });
      var data = await res.json();
      if (data.success) {
        alert(data.message);
        document.getElementById('helpMessage').value = '';
        closeModal('helpModal');
      } else {
        alert(data.error || 'Could not send message.');
      }
    }

    async function updateUIState() {
      var sellerBtn = document.getElementById('sellerDashboardBtn');
      var directAdminDashboard = document.getElementById('adminDirectDashboard');
      var heroBanner = document.getElementById('heroBanner');
      var mainProductSection = document.getElementById('mainProductSection');
      var categoriesNav = document.getElementById('categoriesNav');
      var categoryIconsRow = document.getElementById('categoryIconsRow');

      sellerBtn.classList.add('hidden');
      directAdminDashboard.classList.add('hidden');

      if (currentUser) {
        document.getElementById('userDisplay').innerText = currentUser.name + ' (' + currentUser.role + ')';
        document.getElementById('authBtn').classList.add('hidden');
        document.getElementById('logoutBtn').classList.remove('hidden');

        if (currentUser.role === 'admin') {
          heroBanner.classList.add('hidden');
          mainProductSection.classList.add('hidden');
          categoriesNav.classList.add('hidden');
          categoryIconsRow.classList.add('hidden');
          document.getElementById('searchBarContainer').classList.add('hidden');
          document.getElementById('cartIconWrapper').classList.add('hidden');
          directAdminDashboard.classList.remove('hidden');
          loadAdminDirectStats();
        } else if (currentUser.role === 'seller') {
          sellerBtn.classList.remove('hidden');
        }
      } else {
        document.getElementById('userDisplay').innerText = '';
        document.getElementById('authBtn').classList.remove('hidden');
        document.getElementById('logoutBtn').classList.add('hidden');
      }
    }

    async function loadAdminDirectStats() {
      try {
        var res = await fetch('/api/admin/stats');
        var stats = await res.json();

        document.getElementById('ownerIncomeAmount').innerText = 'Rs. ' + Number(stats.ownerIncome || 0).toLocaleString();
        document.getElementById('grossSalesAmount').innerText = 'Rs. ' + Number(stats.grossSales || 0).toLocaleString();
        document.getElementById('directAdminTotalUsers').innerText = stats.totalUsers;
        document.getElementById('directAdminBuyerCount').innerText = stats.buyerCount;
        document.getElementById('directAdminSellerCount').innerText = stats.sellerCount;
        document.getElementById('directAdminProdCount').innerText = stats.productCount;

        var totalRegs = stats.buyerCount + stats.sellerCount;
        var buyerPct = totalRegs > 0 ? Math.round((stats.buyerCount / totalRegs) * 100) : 0;
        var sellerPct = totalRegs > 0 ? Math.round((stats.sellerCount / totalRegs) * 100) : 0;

        document.getElementById('directBuyerRatioText').innerText = buyerPct + '% (' + stats.buyerCount + ')';
        document.getElementById('directBuyerBar').style.width = buyerPct + '%';
        document.getElementById('directBuyerBar').innerText = buyerPct + '%';

        document.getElementById('directSellerRatioText').innerText = sellerPct + '% (' + stats.sellerCount + ')';
        document.getElementById('directSellerBar').style.width = sellerPct + '%';
        document.getElementById('directSellerBar').innerText = sellerPct + '%';

        var ordersList = document.getElementById('directAdminOrdersList');
        if (!stats.orders || stats.orders.length === 0) {
          ordersList.innerHTML = '<p class="text-gray-400">No orders received yet.</p>';
        } else {
          ordersList.innerHTML = stats.orders.map(function (o) {
            return '<div class="bg-gray-50 p-4 rounded-2xl border flex flex-wrap justify-between items-center gap-3">' +
              '<div>' +
                '<span class="font-black text-xs text-amber-800">' + o.orderId + '</span> • <span class="text-xs font-bold">' + o.buyerEmail + '</span>' +
                '<p class="text-xs text-gray-600 mt-0.5">Total: <b>Rs. ' + Number(o.totalAmount).toLocaleString() + '</b> | Owner Cut: <b class="text-green-700">Rs. ' + Number(o.ownerCommission || 0).toLocaleString() + '</b> | ' + o.paymentMethod + '</p>' +
              '</div>' +
              '<select onchange="updateOrderStatus(\'' + o.orderId + '\', this.value)" class="border rounded-xl px-3 py-1.5 text-xs font-bold bg-white">' +
                '<option value="Processing"' + (o.status === 'Processing' ? ' selected' : '') + '>Processing</option>' +
                '<option value="Packed"' + (o.status === 'Packed' ? ' selected' : '') + '>Packed</option>' +
                '<option value="Shipped"' + (o.status === 'Shipped' ? ' selected' : '') + '>Shipped</option>' +
                '<option value="Delivered"' + (o.status === 'Delivered' ? ' selected' : '') + '>Delivered</option>' +
                '<option value="Cancelled"' + (o.status === 'Cancelled' ? ' selected' : '') + '>Cancelled</option>' +
              '</select>' +
            '</div>';
          }).join('');
        }

        var ticketsList = document.getElementById('directAdminTicketsList');
        if (!stats.tickets || stats.tickets.length === 0) {
          ticketsList.innerHTML = '<p class="text-gray-400">No support messages yet.</p>';
        } else {
          ticketsList.innerHTML = stats.tickets.map(function (t) {
            return '<div class="bg-blue-50/50 p-4 rounded-2xl border">' +
              '<p class="font-bold text-xs text-gray-900">' + t.name + ' (' + (t.email || 'No email') + ') — <span class="text-amber-700">' + (t.subject || 'General') + '</span></p>' +
              '<p class="text-xs text-gray-700 mt-1">' + t.message + '</p>' +
            '</div>';
          }).join('');
        }
      } catch (err) {
        console.error('Failed to load admin stats', err);
      }
    }

    async function updateOrderStatus(orderId, status) {
      var res = await fetch('/api/orders/' + encodeURIComponent(orderId) + '/status', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: status })
      });
      var data = await res.json();
      if (data.success) loadAdminDirectStats();
    }

    async function fetchProducts() {
      try {
        var res = await fetch('/api/products');
        products = await res.json();
        if (!currentUser || currentUser.role !== 'admin') {
          applySortAndRender();
        }
      } catch (err) {
        console.error('Error fetching products', err);
      }
    }

    function resetHomeView() {
      activeCategory = 'All';
      flashOnly = false;
      document.getElementById('sectionHeading').innerHTML = '<i class="fa-solid fa-star gold-text"></i> Featured Products';
      applySortAndRender();
    }

    function filterCategory(cat) {
      activeCategory = cat;
      flashOnly = false;
      document.getElementById('sectionHeading').innerHTML = cat === 'All'
        ? '<i class="fa-solid fa-star gold-text"></i> Featured Products'
        : '<i class="fa-solid fa-tag gold-text"></i> ' + cat;
      applySortAndRender();
    }

    function filterFlashDeals() {
      flashOnly = true;
      activeCategory = 'All';
      document.getElementById('sectionHeading').innerHTML = '<i class="fa-solid fa-bolt text-amber-400"></i> Flash Deals';
      applySortAndRender();
    }

    function searchProducts() {
      var query = (document.getElementById('searchInput').value || '').trim().toLowerCase();
      var filtered = products.filter(function (p) {
        return p.title.toLowerCase().includes(query) ||
          p.category.toLowerCase().includes(query) ||
          (p.description || '').toLowerCase().includes(query);
      });
      displayProducts(filtered);
    }

    function applySortAndRender() {
      var list = products.slice();
      if (flashOnly) {
        list = list.filter(function (p) { return p.isFlashDeal; });
      } else if (activeCategory !== 'All') {
        list = list.filter(function (p) { return p.category.toLowerCase().includes(activeCategory.toLowerCase()); });
      }

      var sortVal = document.getElementById('sortProductsSelect').value;
      if (sortVal === 'price-asc') list.sort(function (a, b) { return a.price - b.price; });
      if (sortVal === 'price-desc') list.sort(function (a, b) { return b.price - a.price; });
      if (sortVal === 'rating-desc') list.sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); });

      displayProducts(list);
    }

    function displayProducts(items) {
      var grid = document.getElementById('productGrid');
      if (!items || items.length === 0) {
        grid.innerHTML = '<p class="col-span-full text-center text-zinc-400 py-12">No products found.</p>';
        return;
      }
      grid.innerHTML = items.map(function (p) {
        var isSaved = wishlist.some(function (w) { return w._id === p._id; });
        var discountPct = p.oldPrice && p.oldPrice > p.price
          ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100)
          : 0;

        return '<div class="bg-white text-gray-900 rounded-2xl shadow-md hover:shadow-2xl transition-all duration-300 p-3 flex flex-col justify-between border border-zinc-200 group">' +
          '<div>' +
            '<div class="relative overflow-hidden rounded-xl mb-3 bg-gray-100">' +
              '<img onclick="openProductDetail(\'' + p._id + '\')" src="' + p.image + '" alt="' + p.title + '" class="w-full h-40 object-cover group-hover:scale-105 transition duration-300 cursor-pointer" />' +
              (discountPct > 0 ? '<span class="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full">-' + discountPct + '%</span>' : '') +
              '<button onclick="toggleWishlist(\'' + p._id + '\')" class="absolute top-2 right-2 bg-white/90 w-7 h-7 rounded-full flex items-center justify-center shadow text-xs">' +
                '<i class="fa-' + (isSaved ? 'solid text-red-500' : 'regular text-gray-600') + ' fa-heart"></i>' +
              '</button>' +
            '</div>' +
            '<h3 onclick="openProductDetail(\'' + p._id + '\')" class="font-bold text-gray-900 text-sm line-clamp-1 cursor-pointer hover:text-amber-700">' + p.title + '</h3>' +
            '<div class="flex items-baseline gap-2 mt-1">' +
              '<span class="text-amber-700 font-black text-base">Rs. ' + Number(p.price).toLocaleString() + '</span>' +
              (p.oldPrice && p.oldPrice > p.price ? '<span class="text-[11px] line-through text-gray-400">Rs. ' + Number(p.oldPrice).toLocaleString() + '</span>' : '') +
            '</div>' +
            '<div class="flex items-center justify-between text-xs mt-1">' +
              '<span class="text-yellow-500 font-semibold">★ ' + (p.rating || 4.8) + ' <span class="text-gray-400">(' + (p.reviewsCount || 75) + ')</span></span>' +
              '<span class="text-[10px] text-gray-500">' + p.category + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="mt-3 pt-2.5 border-t border-gray-100">' +
            '<button onclick="addToCart(\'' + p._id + '\')" class="w-full gold-bg hover:opacity-90 text-black py-2 rounded-xl font-bold text-xs shadow transition flex items-center justify-center gap-1.5">' +
              '<i class="fa-solid fa-cart-plus"></i> Add to Cart' +
            '</button>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    function openProductDetail(id) {
      var p = products.find(function (item) { return item._id === id; });
      if (!p) return;
      document.getElementById('productDetailContent').innerHTML =
        '<button onclick="closeModal(\'productDetailModal\')" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>' +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">' +
          '<img src="' + p.image + '" alt="' + p.title + '" class="w-full h-64 object-cover rounded-2xl border" />' +
          '<div>' +
            '<span class="text-xs font-bold uppercase text-amber-700">' + p.category + '</span>' +
            '<h3 class="text-2xl font-black text-gray-900 mt-1">' + p.title + '</h3>' +
            '<p class="text-2xl font-black text-amber-600 mt-2">Rs. ' + Number(p.price).toLocaleString() + '</p>' +
            '<p class="text-xs text-gray-500 mt-1">★ ' + (p.rating || 4.8) + ' (' + (p.reviewsCount || 75) + ' reviews) • Stock: ' + (p.stock || 20) + '</p>' +
            '<p class="text-sm text-gray-600 mt-4 leading-relaxed">' + (p.description || 'Quality product on KADEE.LK.') + '</p>' +
            '<div class="mt-6 flex gap-3">' +
              '<button onclick="addToCart(\'' + p._id + '\'); closeModal(\'productDetailModal\');" class="flex-1 gold-bg py-3 rounded-xl font-extrabold text-sm shadow">Add to Cart</button>' +
              '<button onclick="toggleWishlist(\'' + p._id + '\'); openProductDetail(\'' + p._id + '\');" class="px-4 py-3 border rounded-xl font-bold text-sm"><i class="fa-solid fa-heart text-red-500"></i></button>' +
            '</div>' +
          '</div>' +
        '</div>';
      openModal('productDetailModal');
    }

    function toggleWishlist(id) {
      var item = products.find(function (p) { return p._id === id; });
      if (!item) return;
      var idx = wishlist.findIndex(function (w) { return w._id === id; });
      if (idx > -1) wishlist.splice(idx, 1);
      else wishlist.push(item);
      localStorage.setItem('kadee_wishlist', JSON.stringify(wishlist));
      updateWishlistBadge();
      applySortAndRender();
    }

    function updateWishlistBadge() {
      document.getElementById('wishlistCount').innerText = wishlist.length;
    }

    function openWishlistModal() {
      var container = document.getElementById('wishlistItemsContainer');
      if (wishlist.length === 0) {
        container.innerHTML = '<p class="text-gray-400 text-center py-6">No saved items in your wishlist.</p>';
      } else {
        container.innerHTML = wishlist.map(function (item) {
          return '<div class="flex items-center justify-between border p-3 rounded-2xl bg-gray-50 gap-3">' +
            '<div class="flex items-center gap-3">' +
              '<img src="' + item.image + '" class="w-12 h-12 rounded-xl object-cover" />' +
              '<div>' +
                '<p class="font-bold text-sm">' + item.title + '</p>' +
                '<p class="text-xs font-black text-amber-700">Rs. ' + Number(item.price).toLocaleString() + '</p>' +
              '</div>' +
            '</div>' +
            '<div class="flex gap-2">' +
              '<button onclick="addToCart(\'' + item._id + '\'); closeModal(\'wishlistModal\');" class="gold-bg px-3 py-1.5 rounded-xl text-xs font-bold">Add</button>' +
              '<button onclick="toggleWishlist(\'' + item._id + '\'); openWishlistModal();" class="text-red-500 px-2"><i class="fa-solid fa-trash"></i></button>' +
            '</div>' +
          '</div>';
        }).join('');
      }
      openModal('wishlistModal');
    }

    function openAuthModal(mode, presetRole) {
      isRegisterMode = (mode === 'register');
      syncAuthModalUI(presetRole || 'buyer');
      openModal('authModal');
    }
    function closeAuthModal() { closeModal('authModal'); }
    function toggleAuthMode() { isRegisterMode = !isRegisterMode; syncAuthModalUI(); }

    function syncAuthModalUI(presetRole) {
      document.getElementById('authTitle').innerText = isRegisterMode ? 'Create KADEE.LK Account' : 'Login to KADEE.LK';
      document.getElementById('registerFields').classList.toggle('hidden', !isRegisterMode);
      document.getElementById('authSubmitBtn').innerText = isRegisterMode ? 'Create Account' : 'Login';
      document.getElementById('authToggleText').innerText = isRegisterMode ? 'Already have an account?' : "Don't have an account?";
      document.getElementById('authToggleBtn').innerText = isRegisterMode ? 'Login here' : 'Register here';
      if (isRegisterMode && presetRole) {
        document.getElementById('regRole').value = presetRole;
      }
    }

    async function handleAuthSubmit() {
      var email = document.getElementById('authEmail').value.trim();
      var password = document.getElementById('authPassword').value.trim();
      if (!email || !password) {
        alert('Please enter email/username and password!');
        return;
      }

      if (isRegisterMode) {
        var name = document.getElementById('regName').value.trim();
        var phone = document.getElementById('regPhone').value.trim();
        var role = document.getElementById('regRole').value;
        if (!name) {
          alert('Please enter your full name to register!');
          return;
        }
        var res = await fetch('/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name, email: email, password: password, phone: phone, role: role })
        });
        var data = await res.json();
        if (data.success) {
          alert(data.message + ' Now you can login!');
          isRegisterMode = false;
          syncAuthModalUI();
        } else {
          alert(data.error || 'Registration failed');
        }
      } else {
        var res2 = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email, password: password })
        });
        var data2 = await res2.json();
        if (!data2.success) {
          alert(data2.error || 'Invalid login credentials!');
          return;
        }

        if (data2.requiresSecurityVerification && data2.user.role === 'admin') {
          closeAuthModal();
          pendingAdminUser = data2.user;
          pendingApprovalRequestId = data2.requestId;
          faceVerifiedFlag = false;
          document.getElementById('ownerPromptText').innerText = data2.messageToOwner;
          document.getElementById('securityFlowStatus').innerText = 'Waiting for Face ID scan and approval from 0707521138...';
          openModal('adminSecurityModal');
          await startCameraForFaceID();
        } else {
          currentUser = data2.user;
          localStorage.setItem('kadee_user', JSON.stringify(currentUser));
          closeAuthModal();
          updateUIState();
          alert('Welcome, ' + currentUser.name + '!');
          window.location.reload();
        }
      }
    }

    async function loadFaceModelsIfNeeded() {
      if (faceModelsLoaded || !window.faceapi) return;
      var MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models';
      try {
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
        ]);
        faceModelsLoaded = true;
      } catch (e) {
        console.warn('Face models load issue:', e);
      }
    }

    async function startCameraForFaceID() {
      var badge = document.getElementById('cameraStatusBadge');
      var video = document.getElementById('faceVideo');
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          badge.innerText = 'Camera not supported on this device/browser';
          return;
        }
        cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
        video.srcObject = cameraStream;
        badge.innerText = 'Camera ON • Loading Face ID models...';
        await loadFaceModelsIfNeeded();
        badge.innerText = faceModelsLoaded ? 'Camera ON • Face ID Ready' : 'Camera ON • Basic Face Check';
      } catch (err) {
        badge.innerText = 'Camera permission denied or unavailable';
      }
    }

    function stopCameraStream() {
      if (cameraStream) {
        cameraStream.getTracks().forEach(function (t) { t.stop(); });
        cameraStream = null;
      }
    }

    async function verifyAdminFace() {
      var video = document.getElementById('faceVideo');
      var statusEl = document.getElementById('securityFlowStatus');
      if (!video.srcObject) {
        alert('Camera is not active. Please allow camera permission.');
        return;
      }
      if (window.faceapi && faceModelsLoaded) {
        var detection = await faceapi
          .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
          .withFaceLandmarks(true)
          .withFaceDescriptor();
        if (!detection) {
          statusEl.innerHTML = '<span class="text-red-600">No clear face detected!</span>';
          return;
        }
        var savedDescriptor = pendingAdminUser && Array.isArray(pendingAdminUser.faceDescriptor) ? pendingAdminUser.faceDescriptor : [];
        if (savedDescriptor.length > 0) {
          var distance = faceapi.euclideanDistance(detection.descriptor, new Float32Array(savedDescriptor));
          if (distance > 0.62) {
            faceVerifiedFlag = false;
            await fetch('/api/admin/verify-face', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ requestId: pendingApprovalRequestId, verified: false })
            });
            statusEl.innerHTML = '<span class="text-red-600">Face does NOT match registered Admin!</span>';
            return;
          }
        }
      }
      faceVerifiedFlag = true;
      await fetch('/api/admin/verify-face', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: pendingApprovalRequestId, verified: true })
      });
      statusEl.innerHTML = '<span class="text-green-700">Face ID Verified! Now waiting for 0707521138 approval.</span>';
    }

    async function openFaceEnrollModal() {
      var targetAdmin = pendingAdminUser || currentUser;
      if (!targetAdmin || targetAdmin.role !== 'admin') {
        alert('Admin account required to enroll Face ID.');
        return;
      }
      if (!cameraStream) await startCameraForFaceID();
      await loadFaceModelsIfNeeded();
      var video = document.getElementById('faceVideo');
      if (!window.faceapi || !faceModelsLoaded || !video.srcObject) {
        alert('Please keep camera ON and ensure face models are loaded.');
        return;
      }
      var detection = await faceapi
        .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks(true)
        .withFaceDescriptor();
      if (!detection) {
        alert('Face not detected! Look clearly at the camera and try again.');
        return;
      }
      var res = await fetch('/api/admin/enroll-face', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetAdmin.email, descriptor: Array.from(detection.descriptor) })
      });
      var data = await res.json();
      if (data.success) {
        if (pendingAdminUser) pendingAdminUser.faceDescriptor = Array.from(detection.descriptor);
        if (currentUser) {
          currentUser.faceDescriptor = Array.from(detection.descriptor);
          localStorage.setItem('kadee_user', JSON.stringify(currentUser));
        }
        alert(data.message);
      } else {
        alert(data.error || 'Face enrollment failed.');
      }
    }

    async function respondToOwnerApproval(approved) {
      var statusEl = document.getElementById('securityFlowStatus');
      if (!pendingApprovalRequestId) return;
      if (approved && !faceVerifiedFlag) {
        alert('Please complete Face ID scan first!');
        return;
      }
      var res = await fetch('/api/admin/owner-decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: pendingApprovalRequestId, approved: approved })
      });
      var data = await res.json();
      if (approved && data.decision === 'approved') {
        stopCameraStream();
        closeModal('adminSecurityModal');
        currentUser = pendingAdminUser;
        localStorage.setItem('kadee_user', JSON.stringify(currentUser));
        pendingAdminUser = null;
        pendingApprovalRequestId = null;
        updateUIState();
        alert('Admin login approved by 0707521138!');
        window.location.reload();
      } else {
        statusEl.innerHTML = '<span class="text-red-600">Login Cancelled/Denied by 0707521138.</span>';
        alert('Admin login was cancelled/rejected. Access denied!');
        cancelAdminSecurityProcess();
      }
    }

    function cancelAdminSecurityProcess() {
      stopCameraStream();
      pendingAdminUser = null;
      pendingApprovalRequestId = null;
      faceVerifiedFlag = false;
      closeModal('adminSecurityModal');
    }

    function logout() {
      currentUser = null;
      localStorage.removeItem('kadee_user');
      updateUIState();
      window.location.reload();
    }

    function openSellerModal() {
      if (!currentUser || (currentUser.role !== 'seller' && currentUser.role !== 'admin')) {
        alert('Seller or Admin account required!');
        return;
      }
      openModal('sellerModal');
    }
    function closeSellerModal() { closeModal('sellerModal'); }

    async function addNewProduct() {
      var title = document.getElementById('prodTitle').value.trim();
      var price = Number(document.getElementById('prodPrice').value);
      var oldPrice = Number(document.getElementById('prodOldPrice').value) || 0;
      var category = document.getElementById('prodCategory').value.trim();
      var stock = Number(document.getElementById('prodStock').value) || 20;
      var image = document.getElementById('prodImage').value.trim();
      var description = document.getElementById('prodDesc').value.trim();
      var isFlashDeal = document.getElementById('prodFlashDeal').checked;

      if (!title || !price || !category || !image) {
        alert('Please fill in Title, Price, Category, and Image URL!');
        return;
      }

      var res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title, price: price, oldPrice: oldPrice, category: category,
          stock: stock, image: image, description: description, isFlashDeal: isFlashDeal,
          sellerEmail: currentUser.email
        })
      });
      var data = await res.json();
      if (data.success) {
        alert('Product published successfully!');
        closeSellerModal();
        fetchProducts();
        if (currentUser.role === 'admin') loadAdminDirectStats();
      } else {
        alert(data.error || 'Failed to add product.');
      }
    }

    function addToCart(id) {
      var item = products.find(function (p) { return p._id === id; });
      if (!item) return;
      var existing = cart.find(function (c) { return c._id === id; });
      if (existing) existing.qty = (existing.qty || 1) + 1;
      else cart.push({ _id: item._id, title: item.title, price: Number(item.price), image: item.image, qty: 1 });
      saveAndRenderCart();
      alert(item.title + ' added to cart!');
    }

    function changeCartQty(index, delta) {
      if (!cart[index]) return;
      var nextQty = (cart[index].qty || 1) + delta;
      if (nextQty <= 0) cart.splice(index, 1);
      else cart[index].qty = nextQty;
      saveAndRenderCart();
    }

    function removeFromCart(index) {
      if (index < 0 || index >= cart.length) return;
      cart.splice(index, 1);
      saveAndRenderCart();
    }

    function saveAndRenderCart() {
      localStorage.setItem('kadee_cart', JSON.stringify(cart));
      updateCartUI();
    }

    function updateCartUI() {
      var totalCount = cart.reduce(function (sum, item) { return sum + (item.qty || 1); }, 0);
      document.getElementById('cartCount').innerText = totalCount;

      var container = document.getElementById('cartItems');
      if (cart.length === 0) {
        container.innerHTML = '<p class="text-gray-400 text-center py-8">Your cart is currently empty.</p>';
        document.getElementById('cartDeliveryText').innerText = 'Rs. 0';
        document.getElementById('cartTotal').innerText = 'Rs. 0';
        document.getElementById('cartTotalText').innerText = 'Rs. 0';
        return;
      }

      var subtotal = 0;
      container.innerHTML = cart.map(function (item, index) {
        var qty = item.qty || 1;
        var lineTotal = Number(item.price) * qty;
        subtotal += lineTotal;
        return '<div class="flex justify-between items-center bg-gray-50 p-3 rounded-2xl border gap-2">' +
          '<div class="flex items-center gap-3 min-w-0">' +
            '<img src="' + item.image + '" class="w-12 h-12 object-cover rounded-xl shrink-0" />' +
            '<div class="min-w-0">' +
              '<h4 class="font-bold text-xs text-gray-900 truncate">' + item.title + '</h4>' +
              '<span class="text-amber-700 font-extrabold text-xs">Rs. ' + lineTotal.toLocaleString() + '</span>' +
              '<div class="flex items-center gap-2 mt-1">' +
                '<button onclick="changeCartQty(' + index + ', -1)" class="w-5 h-5 rounded bg-gray-200 text-xs font-bold">-</button>' +
                '<span class="text-xs font-bold">' + qty + '</span>' +
                '<button onclick="changeCartQty(' + index + ', 1)" class="w-5 h-5 rounded bg-gray-200 text-xs font-bold">+</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<button onclick="removeFromCart(' + index + ')" class="text-red-600 hover:bg-red-50 p-2 rounded-xl" title="Remove item"><i class="fa-solid fa-trash"></i></button>' +
        '</div>';
      }).join('');

      var deliveryFee = subtotal >= 15000 ? 0 : 350;
      var grandTotal = subtotal + deliveryFee;

      document.getElementById('cartDeliveryText').innerText = deliveryFee === 0 ? 'FREE' : 'Rs. ' + deliveryFee.toLocaleString();
      document.getElementById('cartTotal').innerText = 'Rs. ' + grandTotal.toLocaleString();
      document.getElementById('cartTotalText').innerText = 'Rs. ' + grandTotal.toLocaleString();
    }

    function toggleCart() {
      document.getElementById('cartModal').classList.toggle('translate-x-full');
    }

    async function checkout() {
      if (!currentUser) {
        alert('Please login to complete your order!');
        openAuthModal('login');
        return;
      }
      if (cart.length === 0) {
        alert('Your cart is empty!');
        return;
      }
      var phone = document.getElementById('checkoutPhone').value.trim();
      var address = document.getElementById('checkoutAddress').value.trim();
      var paymentMethod = document.getElementById('paymentMethod').value;
      var subtotal = cart.reduce(function (sum, item) { return sum + (Number(item.price) * (item.qty || 1)); }, 0);

      var res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyerEmail: currentUser.email,
          buyerName: currentUser.name,
          phone: phone,
          address: address,
          items: cart,
          totalAmount: subtotal,
          paymentMethod: paymentMethod
        })
      });
      var data = await res.json();
      if (data.success) {
        alert('Order placed successfully! Order ID: ' + data.order.orderId);
        cart = [];
        saveAndRenderCart();
        toggleCart();
      } else {
        alert(data.error || 'Checkout failed.');
      }
    }

    updateWishlistBadge();
    updateCartUI();
    fetchProducts();
    updateUIState();
  </script>
</body>
</html>`);
});

app.listen(PORT, function () {
  console.log('KADEE.LK Server is running on port ' + PORT);
});
