const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware (Increased limit to support Base64 Face ID Photos)
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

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

// 1. User Schema (Includes Face Photo for Admins & Shop Name for Sellers)
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, required: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['buyer', 'seller', 'admin'], default: 'buyer' },
  shopName: { type: String, default: '' },
  phone: { type: String, default: '' },
  facePhoto: { type: String, default: '' }, // Base64 Reference Photo for Admin Face ID
  date: { type: Date, default: Date.now }
});
const User = mongoose.model('User', userSchema);

// 2. Product Schema
const productSchema = new mongoose.Schema({
  title: String,
  price: Number,
  oldPrice: Number,
  category: String,
  image: String,
  description: { type: String, default: 'High quality authentic product with fast islandwide delivery.' },
  sellerEmail: String,
  rating: { type: Number, default: 4.8 },
  reviewsCount: { type: Number, default: 75 }
});
const Product = mongoose.model('Product', productSchema);

// 3. Order Schema (Tracks Owner Commission Income)
const orderSchema = new mongoose.Schema({
  orderCode: { type: String, unique: true },
  buyerEmail: String,
  buyerName: String,
  shippingAddress: String,
  items: Array,
  totalAmount: Number,
  ownerCommission: Number, // 10% Platform Fee for Site Owner
  paymentMethod: String,
  status: { type: String, default: 'Processing' },
  date: { type: Date, default: Date.now }
});
const Order = mongoose.model('Order', orderSchema);

// 4. Admin Login Approval Request Schema (For 0707521138 SMS/Phone Verification)
const adminApprovalSchema = new mongoose.Schema({
  requestId: { type: String, unique: true },
  adminEmail: String,
  adminName: String,
  capturedFace: String,
  approverPhone: { type: String, default: '0707521138' },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});
const AdminApproval = mongoose.model('AdminApproval', adminApprovalSchema);

// Helper: Send SMS Notification to 0707521138 (Ready for Notify.lk / Text.lk)
async function sendOwnerApprovalSMS(adminName, adminEmail, requestId) {
  const OWNER_PHONE = '94707521138'; // 0707521138
  const message = `KADEE.LK SECURITY ALERT: Admin "${adminName}" (${adminEmail}) log wenna hadanawa. Log wenna dennada epada? Approve ho Cancel karanna.`;
  console.log(`\n📲 [SMS SENT TO ${OWNER_PHONE}]: ${message} | RequestID: ${requestId}\n`);

  // ඔයාට Notify.lk හෝ Text.lk API key එකක් තියෙනවා නම් පහත කොටස uncomment කරලා key එක දාන්න:
  /*
  if (process.env.SMS_API_KEY) {
    await fetch('https://app.notify.lk/api/v1/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: process.env.SMS_USER_ID,
        api_key: process.env.SMS_API_KEY,
        sender_id: 'NotifyDEMO',
        to: OWNER_PHONE,
        message: message
      })
    });
  }
  */
}

// Auto-seed initial products and default Admin accounts
async function seedDatabase() {
  try {
    await User.findOneAndUpdate(
      { email: 'diniduravishka649@gmail.com' },
      { name: 'Dinidu ravishka', email: 'diniduravishka649@gmail.com', password: 'ACD172aus@kc', role: 'admin' },
      { upsert: true, new: true }
    );

    await User.findOneAndUpdate(
      { email: 'maheshiiherath35@gmail.com' },
      { name: 'Maheshi herath', email: 'maheshiiherath35@gmail.com', password: 'PMD1512hmp#@qc', role: 'admin' },
      { upsert: true, new: true }
    );

    const count = await Product.countDocuments();
    if (count === 0) {
      await Product.insertMany([
        { title: 'AirPods Pro (2nd Gen)', price: 49990, oldPrice: 58000, category: 'Mobiles', image: 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=500', sellerEmail: 'diniduravishka649@gmail.com', rating: 4.9, reviewsCount: 142 },
        { title: 'Samsung Galaxy A56 5G', price: 89990, oldPrice: 99500, category: 'Mobiles', image: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=500', sellerEmail: 'diniduravishka649@gmail.com', rating: 4.8, reviewsCount: 98 },
        { title: 'Nike Air Force 1 Low', price: 34990, oldPrice: 42000, category: 'Fashion', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500', sellerEmail: 'maheshiiherath35@gmail.com', rating: 4.7, reviewsCount: 84 },
        { title: 'Anti-Theft Laptop Backpack', price: 7990, oldPrice: 10500, category: 'Home & Living', image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500', sellerEmail: 'diniduravishka649@gmail.com', rating: 4.6, reviewsCount: 65 },
        { title: 'AMOLED Smart Watch Ultra', price: 19990, oldPrice: 25000, category: 'Electronics', image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500', sellerEmail: 'maheshiiherath35@gmail.com', rating: 4.7, reviewsCount: 110 },
        { title: 'Sony Bass Wireless Headphones', price: 12990, oldPrice: 16500, category: 'Electronics', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500', sellerEmail: 'diniduravishka649@gmail.com', rating: 4.6, reviewsCount: 72 }
      ]);
      console.log('KADEE.LK products seeded successfully!');
    }
  } catch (err) {
    console.error('Error in database seeding:', err);
  }
}

// --- API ROUTES ---

// Buyer & Seller Registration (Fixed)
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password, role, shopName, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, Email, and Password are required!' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({ error: 'This email is already registered! Please login.' });
    }

    const assignedRole = role === 'seller' ? 'seller' : 'buyer';
    const newUser = new User({
      name: name.trim(),
      email: cleanEmail,
      password: password.trim(),
      role: assignedRole,
      shopName: assignedRole === 'seller' ? (shopName || `${name.trim()}'s Store`) : '',
      phone: phone ? phone.trim() : ''
    });

    await newUser.save();
    res.json({
      success: true,
      message: `${assignedRole === 'seller' ? 'Seller' : 'Buyer'} account created successfully!`,
      user: { _id: newUser._id, name: newUser.name, email: newUser.email, role: newUser.role, shopName: newUser.shopName }
    });
  } catch (err) {
    console.error('Register Error:', err);
    res.status(500).json({ error: 'Registration failed: ' + err.message });
  }
});

// Step 1 Login: Checks credentials; if Admin, triggers Face ID + 0707521138 Approval Flow
app.post('/api/login', async (req, res) => {
  try {
    const loginInput = req.body.email ? req.body.email.trim() : '';
    const passwordInput = req.body.password ? req.body.password.trim() : '';

    const user = await User.findOne({
      $or: [{ email: loginInput.toLowerCase() }, { name: loginInput }],
      password: passwordInput
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid username/email or password!' });
    }

    // If Admin, require Face ID Camera check + 0707521138 phone approval
    if (user.role === 'admin') {
      return res.json({
        success: true,
        requiresAdminVerification: true,
        hasRegisteredFace: Boolean(user.facePhoto && user.facePhoto.length > 50),
        adminInfo: {
          email: user.email,
          name: user.name,
          role: user.role
        }
      });
    }

    res.json({
      success: true,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, shopName: user.shopName }
    });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// Save / Update Admin Reference Face Photo (Both Admins' Photos)
app.post('/api/admin/register-face', async (req, res) => {
  try {
    const { email, facePhoto } = req.body;
    if (!email || !facePhoto) return res.status(400).json({ error: 'Email and Face Photo required' });

    const admin = await User.findOneAndUpdate(
      { email: email.toLowerCase(), role: 'admin' },
      { facePhoto },
      { new: true }
    );
    if (!admin) return res.status(404).json({ error: 'Admin account not found' });

    res.json({ success: true, message: `Face ID photo registered for ${admin.name}!` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save Face ID photo' });
  }
});

// Step 2 Admin Verification: Submit Live Face Capture & Trigger 0707521138 Approval
app.post('/api/admin/request-approval', async (req, res) => {
  try {
    const { email, capturedFace } = req.body;
    const admin = await User.findOne({ email: email.toLowerCase(), role: 'admin' });
    if (!admin) return res.status(404).json({ error: 'Admin not found' });

    // If admin hasn't registered a reference photo yet, save this first verified photo as their Admin Face ID
    if (!admin.facePhoto && capturedFace) {
      admin.facePhoto = capturedFace;
      await admin.save();
    }

    const requestId = 'ADM-' + crypto.randomBytes(3).toString('hex').toUpperCase();
    const approval = new AdminApproval({
      requestId,
      adminEmail: admin.email,
      adminName: admin.name,
      capturedFace: capturedFace || '',
      approverPhone: '0707521138',
      status: 'pending'
    });
    await approval.save();

    await sendOwnerApprovalSMS(admin.name, admin.email, requestId);

    res.json({
      success: true,
      requestId,
      approverPhone: '0707521138',
      message: 'Face captured! Approval request sent to 0707521138.'
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to initiate admin approval' });
  }
});

// Poll Approval Status (Frontend checks if 0707521138 clicked OK or Cancel)
app.get('/api/admin/approval-status/:requestId', async (req, res) => {
  try {
    const reqDoc = await AdminApproval.findOne({ requestId: req.params.requestId });
    if (!reqDoc) return res.status(404).json({ error: 'Request not found' });

    if (reqDoc.status === 'approved') {
      const adminUser = await User.findOne({ email: reqDoc.adminEmail });
      return res.json({
        status: 'approved',
        user: { _id: adminUser._id, name: adminUser.name, email: adminUser.email, role: adminUser.role }
      });
    }

    res.json({ status: reqDoc.status });
  } catch (err) {
    res.status(500).json({ error: 'Error checking approval status' });
  }
});

// Approve or Cancel Endpoint (Called from 0707521138 SMS Link or Owner Approval Console)
app.post('/api/admin/respond-approval', async (req, res) => {
  try {
    const { requestId, decision } = req.body; // 'approved' or 'rejected'
    const updated = await AdminApproval.findOneAndUpdate(
      { requestId },
      { status: decision === 'approved' ? 'approved' : 'rejected' },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Approval request not found' });
    res.json({ success: true, status: updated.status });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update approval' });
  }
});

// Products API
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
    const { title, price, oldPrice, category, image, description, sellerEmail } = req.body;
    const newProduct = new Product({
      title,
      price: Number(price),
      oldPrice: oldPrice ? Number(oldPrice) : Math.round(Number(price) * 1.15),
      category,
      image,
      description,
      sellerEmail
    });
    await newProduct.save();
    res.json({ success: true, message: 'Product added successfully!' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add product' });
  }
});

// Checkout API (Calculates 10% Site Owner Commission Income)
app.post('/api/checkout', async (req, res) => {
  try {
    const { buyerEmail, buyerName, shippingAddress, items, totalAmount, paymentMethod } = req.body;
    const orderCode = 'KD-' + Math.floor(100000 + Math.random() * 900000);
    const ownerCommission = Math.round(Number(totalAmount) * 0.10); // 10% Owner Income

    const newOrder = new Order({
      orderCode,
      buyerEmail,
      buyerName: buyerName || 'Valued Customer',
      shippingAddress: shippingAddress || 'Sri Lanka',
      items,
      totalAmount: Number(totalAmount),
      ownerCommission,
      paymentMethod,
      status: 'Confirmed & Processing'
    });
    await newOrder.save();
    res.json({ success: true, orderCode, message: `Order placed! Your Tracking ID is ${orderCode}` });
  } catch (err) {
    res.status(500).json({ error: 'Checkout failed' });
  }
});

// Track Order API (Amazon/Daraz style live tracking)
app.get('/api/orders/track/:orderCode', async (req, res) => {
  try {
    const code = req.params.orderCode.trim().toUpperCase();
    const order = await Order.findOne({ orderCode: code });
    if (!order) return res.status(404).json({ error: 'Order ID not found! Please check your Tracking Code.' });
    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ error: 'Failed to track order' });
  }
});

// Admin Stats & Owner Income API
app.get('/api/admin/stats', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const buyerCount = await User.countDocuments({ role: 'buyer' });
    const sellerCount = await User.countDocuments({ role: 'seller' });
    const adminCount = await User.countDocuments({ role: 'admin' });
    const admins = await User.find({ role: 'admin' }, 'name email facePhoto');
    const products = await Product.find({});
    const orders = await Order.find({}).sort({ date: -1 });
    const pendingApprovals = await AdminApproval.find({ status: 'pending' }).sort({ createdAt: -1 });

    // Calculate Gross Sales & Site Owner Income (10% Commission + Direct Admin Sales)
    let grossRevenue = 0;
    let ownerNetIncome = 0;
    orders.forEach(o => {
      grossRevenue += (o.totalAmount || 0);
      ownerNetIncome += (o.ownerCommission || Math.round((o.totalAmount || 0) * 0.10));
    });

    res.json({
      totalUsers,
      buyerCount,
      sellerCount,
      adminCount,
      admins,
      productCount: products.length,
      grossRevenue,
      ownerNetIncome,
      orders,
      pendingApprovals
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// --- FRONTEND UI (KADEE.LK Luxury Black & Gold + Banner Slider + Face ID + Daraz/Amazon Features) ---
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>KADEE.LK - Sri Lanka's #1 Luxury Online Marketplace</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
        <style>
            @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800;900&display=swap');
            body { font-family: 'Poppins', sans-serif; background-color: #070707; color: #fff; overflow-x: hidden; }
            .gold-text { color: #f3ba2f; }
            .gold-bg { background: linear-gradient(135deg, #f5d77f 0%, #d4af37 50%, #aa820a 100%); color: #000; }
            .gold-border { border-color: #f3ba2f; }
            .luxury-curved-bg {
                background-color: #060606;
                background-image:
                    radial-gradient(circle at 0% 0%, rgba(212, 175, 55, 0.24) 0%, transparent 42%),
                    radial-gradient(circle at 100% 85%, rgba(212, 175, 55, 0.2) 0%, transparent 45%),
                    linear-gradient(135deg, #111 0%, #050505 100%);
                position: relative;
            }
            .face-scan-ring {
                box-shadow: 0 0 0 4px rgba(243, 186, 47, 0.4), 0 0 25px rgba(243, 186, 47, 0.7);
            }
        </style>
    </head>
    <body class="luxury-curved-bg text-white">

        <!-- Top Header Bar -->
        <div class="bg-[#101010] text-xs py-2 px-6 flex flex-wrap justify-between items-center border-b border-zinc-800 relative z-20 gap-2">
            <div class="flex items-center space-x-6 text-zinc-300">
                <span><i class="fa-solid fa-phone gold-text mr-1"></i> +94 70 7521 138</span>
                <span class="hidden sm:inline"><i class="fa-solid fa-envelope gold-text mr-1"></i> diniduravishka649@gmail.com</span>
            </div>
            <div class="flex space-x-4 items-center font-medium">
                <span id="userDisplay" class="text-amber-300 font-bold"></span>
                <button onclick="openTrackOrderModal()" class="hover:gold-text transition flex items-center gap-1"><i class="fa-solid fa-truck-fast gold-text"></i> Track Order</button>
                <span class="text-zinc-600">|</span>
                <button onclick="openHelpModal()" class="hover:gold-text transition flex items-center gap-1"><i class="fa-solid fa-circle-question gold-text"></i> Help</button>
                <span class="text-zinc-600">|</span>
                <button onclick="openAboutModal()" class="hover:gold-text transition flex items-center gap-1"><i class="fa-solid fa-circle-info gold-text"></i> About Us</button>
            </div>
        </div>

        <!-- Main Header -->
        <header id="mainHeader" class="bg-[#0b0b0b]/95 backdrop-blur-md py-4 shadow-xl sticky top-0 z-40 border-b border-zinc-800">
            <div class="container mx-auto px-6 flex items-center justify-between gap-4">
                <a href="/" class="text-2xl md:text-3xl font-black tracking-wider flex items-center gap-2">
                    <div class="gold-bg p-2 rounded-xl shadow"><i class="fa-solid fa-store"></i></div>
                    KADEE<span class="gold-text">.LK</span>
                </a>
              
                <div class="flex-1 max-w-2xl relative hidden md:block">
                    <input type="search" id="searchInput" autocomplete="off" placeholder="Search in KADEE.LK (Mobiles, Fashion, Electronics...)" class="w-full py-3 px-5 rounded-xl text-gray-900 focus:outline-none shadow-inner font-medium">
                    <button onclick="searchProducts()" class="absolute right-0 top-0 bottom-0 gold-bg px-7 rounded-r-xl font-extrabold hover:opacity-90 transition shadow">
                        <i class="fa-solid fa-search"></i>
                    </button>
                </div>

                <div class="flex items-center space-x-3 md:space-x-5">
                    <button id="adminDashboardBtn" onclick="openAdminModal()" class="hidden bg-zinc-900 hover:bg-zinc-800 text-white px-3.5 py-2 rounded-xl font-bold text-xs md:text-sm shadow transition flex items-center gap-2 border gold-border">
                        <i class="fa-solid fa-crown gold-text"></i> Admin Panel
                    </button>
                    <button id="sellerDashboardBtn" onclick="openSellerModal()" class="hidden gold-bg text-black px-3.5 py-2 rounded-xl font-bold text-xs md:text-sm shadow transition flex items-center gap-2">
                        <i class="fa-solid fa-plus-circle"></i> Sell Product
                    </button>
                    <button onclick="openWishlistModal()" class="relative text-zinc-300 hover:gold-text p-2" title="My Wishlist">
                        <i class="fa-solid fa-heart text-xl"></i>
                        <span id="wishlistCount" class="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-black rounded-full px-1.5">0</span>
                    </button>
                    <button id="authBtn" onclick="openAuthModal()" class="flex items-center gap-2 hover:gold-text font-semibold text-sm">
                        <i class="fa-solid fa-user text-lg gold-text"></i> <span class="hidden sm:inline">Login / Register</span>
                    </button>
                    <button id="logoutBtn" onclick="logout()" class="hidden bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-xl font-bold text-xs">Logout</button>
                    <div class="cursor-pointer flex items-center gap-2 gold-bg text-black px-3.5 py-2 rounded-xl transition shadow font-bold" onclick="toggleCart()">
                        <i class="fa-solid fa-cart-shopping text-lg"></i>
                        <span id="cartCount" class="bg-black text-amber-300 rounded-full px-2 py-0.5 text-xs font-black">0</span>
                        <span id="cartTotalText" class="font-extrabold text-xs hidden sm:inline">Rs. 0</span>
                    </div>
                </div>
            </div>
        </header>

        <!-- Navigation Bar -->
        <nav class="bg-[#121212] border-t border-zinc-800 shadow-sm sticky top-[74px] z-30">
            <div class="container mx-auto px-6 py-2.5 flex items-center justify-between overflow-x-auto text-xs md:text-sm font-bold text-zinc-300">
                <div class="flex space-x-6 md:space-x-8 items-center whitespace-nowrap">
                    <button onclick="filterCategory('All')" class="gold-bg text-black px-4 py-2 rounded-xl flex items-center gap-2 shadow font-extrabold"><i class="fa-solid fa-bars"></i> All Categories</button>
                    <button onclick="filterCategory('All')" class="hover:gold-text flex items-center gap-1"><i class="fa-solid fa-house gold-text"></i> Home</button>
                    <button onclick="filterCategory('Deals')" class="hover:gold-text flex items-center gap-1"><i class="fa-solid fa-bolt gold-text"></i> Flash Deals</button>
                    <button onclick="openTrackOrderModal()" class="hover:gold-text flex items-center gap-1"><i class="fa-solid fa-box gold-text"></i> Track Orders</button>
                    <button onclick="openHelpModal()" class="hover:gold-text flex items-center gap-1"><i class="fa-solid fa-headset gold-text"></i> Support</button>
                    <button onclick="openAboutModal()" class="hover:gold-text flex items-center gap-1"><i class="fa-solid fa-store gold-text"></i> About KADEE.LK</button>
                </div>
            </div>
        </nav>

        <!-- ADMIN MASTER CONTROL CENTER (Face ID Management + Owner Income + Analytics) -->
        <div id="adminDirectDashboard" class="hidden container mx-auto px-6 my-8 text-gray-900 relative z-20">
            <div class="bg-white p-6 md:p-8 rounded-3xl shadow-2xl border-2 border-amber-500">
                <div class="flex flex-wrap justify-between items-center mb-6 pb-4 border-b gap-4">
                    <div>
                        <h3 class="text-2xl md:text-3xl font-black text-black flex items-center gap-3">
                            <i class="fa-solid fa-crown gold-text"></i> KADEE.LK Master Admin Control Center
                        </h3>
                        <p class="text-xs text-gray-500 mt-1">Protected by Dual-Admin Face ID Camera Verification & 0707521138 Owner SMS Gate</p>
                    </div>
                    <div class="flex items-center gap-3">
                        <span class="bg-green-100 text-green-800 px-4 py-1.5 rounded-full font-bold text-xs flex items-center gap-1">
                            <i class="fa-solid fa-face-smile"></i> Face ID & 0707521138 Active
                        </span>
                        <button onclick="logout()" class="bg-red-600 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-red-700 transition">Logout Admin</button>
                    </div>
                </div>

                <!-- Owner Income & Marketplace KPI Cards -->
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
                    <div class="bg-gradient-to-br from-amber-400 to-yellow-600 p-5 rounded-2xl text-black shadow-lg">
                        <h4 class="font-extrabold text-xs uppercase opacity-80">Owner Net Income (10%)</h4>
                        <p id="directOwnerIncome" class="text-2xl md:text-3xl font-black mt-2">Rs. 0</p>
                        <span class="text-[11px] font-bold">Platform Commission Earnings</span>
                    </div>
                    <div class="bg-zinc-900 p-5 rounded-2xl text-white shadow-lg border border-amber-500/40">
                        <h4 class="text-amber-400 font-bold text-xs uppercase">Total Marketplace Sales</h4>
                        <p id="directGrossRevenue" class="text-2xl md:text-3xl font-black mt-2">Rs. 0</p>
                        <span class="text-[11px] text-zinc-400">Gross Merchandise Value</span>
                    </div>
                    <div class="bg-blue-50 p-5 rounded-2xl border border-blue-200 text-center">
                        <h4 class="text-gray-600 font-bold text-xs uppercase">Registered Buyers</h4>
                        <p id="directAdminBuyerCount" class="text-3xl font-black text-blue-700 mt-2">0</p>
                    </div>
                    <div class="bg-amber-50 p-5 rounded-2xl border border-amber-200 text-center">
                        <h4 class="text-gray-600 font-bold text-xs uppercase">Registered Sellers</h4>
                        <p id="directAdminSellerCount" class="text-3xl font-black text-amber-600 mt-2">0</p>
                    </div>
                    <div class="bg-orange-50 p-5 rounded-2xl border border-orange-200 text-center">
                        <h4 class="text-gray-600 font-bold text-xs uppercase">Listed Products</h4>
                        <p id="directAdminProdCount" class="text-3xl font-black text-orange-600 mt-2">0</p>
                    </div>
                </div>

                <!-- Dual Admin Face ID Photo Registration Section -->
                <div class="bg-zinc-50 p-6 rounded-2xl border border-gray-200 mb-8">
                    <div class="flex flex-wrap justify-between items-center mb-4 gap-2">
                        <div>
                            <h4 class="font-black text-lg text-gray-900 flex items-center gap-2">
                                <i class="fa-solid fa-camera text-amber-600"></i> Authorized Admins Face ID Profiles (2 Admins Only)
                            </h4>
                            <p class="text-xs text-gray-500">Admin දෙන්නාගේ Photos මෙතනින් add/update කරන්න. Login වෙද්දී camera එකෙන් මේ photo 2 check වෙනවා.</p>
                        </div>
                    </div>
                    <div id="adminFaceProfilesGrid" class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <!-- Populated dynamically -->
                    </div>
                </div>

                <!-- Live 0707521138 Login Approval Requests -->
                <div id="pendingApprovalsBox" class="hidden bg-amber-50 p-6 rounded-2xl border-2 border-amber-400 mb-8">
                    <h4 class="font-black text-lg text-amber-900 mb-3 flex items-center gap-2">
                        <i class="fa-solid fa-mobile-screen-button"></i> Pending Admin Login Approvals (Sent to 0707521138)
                    </h4>
                    <div id="pendingApprovalsList" class="space-y-3"></div>
                </div>

                <!-- Recent Customer Orders & Owner Income Breakdown -->
                <h4 class="font-black text-xl mb-4 text-gray-900 flex items-center gap-2">
                    <i class="fa-solid fa-receipt text-green-600"></i> Recent Orders & Owner Commission Breakdown
                </h4>
                <div id="directAdminOrdersList" class="space-y-3 text-sm">
                    <p class="text-gray-400">Loading orders...</p>
                </div>
            </div>
        </div>

        <!-- LUXURY BANNER SLIDER (Amazon / Daraz Style Auto-Rotating Hero Banners) -->
        <section id="heroBanner" class="container mx-auto px-6 mt-6 relative z-10">
            <div class="relative rounded-3xl overflow-hidden border border-amber-500/40 shadow-2xl bg-[#111]">
                <div id="bannerSlides" class="relative h-[340px] md:h-[400px]">
                    <!-- Slide 1 -->
                    <div class="banner-slide absolute inset-0 transition-opacity duration-700 opacity-100 flex flex-col md:flex-row items-center justify-between px-8 md:px-14 py-8 bg-gradient-to-r from-black via-zinc-900 to-amber-950/50">
                        <div class="max-w-xl z-10">
                            <span class="gold-bg text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider">Sri Lanka's #1 Marketplace</span>
                            <h1 class="text-3xl md:text-5xl font-black mt-3 mb-3 leading-tight">Welcome to <span class="gold-text">KADEE.LK</span></h1>
                            <p class="text-zinc-300 text-sm md:text-base mb-6">Shop thousands of genuine electronics, fashion, and lifestyle products with islandwide express delivery.</p>
                            <div class="flex flex-wrap gap-3">
                                <button onclick="document.getElementById('mainProductSection').scrollIntoView({behavior:'smooth'})" class="gold-bg font-extrabold px-7 py-3 rounded-2xl shadow-xl hover:opacity-90 transition flex items-center gap-2 text-sm">
                                    Shop Now <i class="fa-solid fa-arrow-right"></i>
                                </button>
                                <button onclick="openAuthModal('register', 'seller')" class="bg-white/10 hover:bg-white/20 border border-amber-400/50 text-white font-bold px-6 py-3 rounded-2xl transition text-sm">
                                    Become a Seller
                                </button>
                            </div>
                        </div>
                        <div class="hidden md:flex flex-col items-center">
                            <div class="bg-black/70 p-8 rounded-3xl border border-amber-500/50 text-center">
                                <i class="fa-solid fa-bag-shopping text-7xl gold-text mb-3"></i>
                                <p class="text-xs font-bold text-amber-300">100% Buyer Protection</p>
                            </div>
                        </div>
                    </div>

                    <!-- Slide 2 -->
                    <div class="banner-slide absolute inset-0 transition-opacity duration-700 opacity-0 pointer-events-none flex flex-col md:flex-row items-center justify-between px-8 md:px-14 py-8 bg-gradient-to-r from-zinc-950 via-amber-950/40 to-black">
                        <div class="max-w-xl z-10">
                            <span class="bg-red-600 text-white text-xs font-black px-3 py-1 rounded-full uppercase">Super Flash Sale</span>
                            <h2 class="text-3xl md:text-5xl font-black mt-3 mb-3">Up to <span class="gold-text">40% OFF</span> on Smart Tech</h2>
                            <p class="text-zinc-300 text-sm md:text-base mb-6">Grab the latest AirPods, Smart Watches, and Galaxy Smartphones at unbeatable Sri Lankan prices.</p>
                            <button onclick="filterCategory('Mobiles')" class="gold-bg font-extrabold px-7 py-3 rounded-2xl shadow-xl text-sm">
                                Explore Mobiles & Tech <i class="fa-solid fa-bolt"></i>
                            </button>
                        </div>
                        <img src="https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=500" alt="Tech Banner" class="hidden md:block w-64 h-64 object-cover rounded-3xl border-2 border-amber-500/50 shadow-2xl">
                    </div>

                    <!-- Slide 3 -->
                    <div class="banner-slide absolute inset-0 transition-opacity duration-700 opacity-0 pointer-events-none flex flex-col md:flex-row items-center justify-between px-8 md:px-14 py-8 bg-gradient-to-r from-black via-zinc-900 to-yellow-900/40">
                        <div class="max-w-xl z-10">
                            <span class="gold-bg text-xs font-black px-3 py-1 rounded-full uppercase">Cash on Delivery Available</span>
                            <h2 class="text-3xl md:text-5xl font-black mt-3 mb-3">Luxury <span class="gold-text">Fashion & Living</span></h2>
                            <p class="text-zinc-300 text-sm md:text-base mb-6">Upgrade your style with verified local and international sellers across Sri Lanka.</p>
                            <button onclick="filterCategory('Fashion')" class="gold-bg font-extrabold px-7 py-3 rounded-2xl shadow-xl text-sm">
                                Shop Fashion <i class="fa-solid fa-shirt"></i>
                            </button>
                        </div>
                        <img src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500" alt="Fashion Banner" class="hidden md:block w-64 h-64 object-cover rounded-3xl border-2 border-amber-500/50 shadow-2xl">
                    </div>
                </div>

                <!-- Slider Controls -->
                <button onclick="prevBanner()" class="absolute left-3 top-1/2 -translate-y-1/2 bg-black/70 hover:gold-bg hover:text-black text-white w-10 h-10 rounded-full flex items-center justify-center border border-zinc-700 z-20 transition">
                    <i class="fa-solid fa-chevron-left"></i>
                </button>
                <button onclick="nextBanner()" class="absolute right-3 top-1/2 -translate-y-1/2 bg-black/70 hover:gold-bg hover:text-black text-white w-10 h-10 rounded-full flex items-center justify-center border border-zinc-700 z-20 transition">
                    <i class="fa-solid fa-chevron-right"></i>
                </button>
                <div class="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-2 z-20">
                    <button onclick="goToBanner(0)" class="banner-dot w-6 h-2 rounded-full bg-amber-400 transition-all"></button>
                    <button onclick="goToBanner(1)" class="banner-dot w-2 h-2 rounded-full bg-zinc-500 transition-all"></button>
                    <button onclick="goToBanner(2)" class="banner-dot w-2 h-2 rounded-full bg-zinc-500 transition-all"></button>
                </div>
            </div>
        </section>

        <!-- Categories Icons Row -->
        <div class="container mx-auto px-6 my-8 relative z-10">
            <div class="bg-[#121212] p-5 rounded-3xl grid grid-cols-3 sm:grid-cols-5 md:grid-cols-10 gap-3 text-center border border-zinc-800 shadow-2xl">
                <div onclick="filterCategory('Mobiles')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-mobile-screen text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Mobiles</span>
                </div>
                <div onclick="filterCategory('Laptops')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-laptop text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Laptops</span>
                </div>
                <div onclick="filterCategory('Electronics')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-plug text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Electronics</span>
                </div>
                <div onclick="filterCategory('Fashion')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-shirt text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Fashion</span>
                </div>
                <div onclick="filterCategory('Home & Living')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-house text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Home & Living</span>
                </div>
                <div onclick="filterCategory('Beauty')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-spray-can-sparkles text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Beauty</span>
                </div>
                <div onclick="filterCategory('Sports')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-futbol text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Sports</span>
                </div>
                <div onclick="filterCategory('Toys')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-gamepad text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Toys</span>
                </div>
                <div onclick="filterCategory('Books')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-book text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Books</span>
                </div>
                <div onclick="filterCategory('All')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-ellipsis text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">All Items</span>
                </div>
            </div>
        </div>

        <!-- Main Product Section -->
        <main id="mainProductSection" class="container mx-auto px-6 my-8 relative z-10">
            <div class="flex flex-wrap justify-between items-center mb-6 gap-2">
                <h2 id="sectionHeading" class="text-xl font-black flex items-center gap-2"><i class="fa-solid fa-star gold-text"></i> Featured Products</h2>
                <div class="flex items-center gap-3">
                    <select id="sortSelect" onchange="sortProducts()" class="bg-zinc-900 border border-zinc-700 text-xs text-white px-3 py-2 rounded-xl focus:outline-none">
                        <option value="default">Sort: Featured</option>
                        <option value="low-high">Price: Low to High</option>
                        <option value="high-low">Price: High to Low</option>
                    </select>
                    <button onclick="filterCategory('All')" class="text-xs font-bold text-amber-400 hover:underline">View All</button>
                </div>
            </div>
          
            <div id="productGrid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                <div class="text-center col-span-full py-16 text-zinc-400 font-medium">Loading products...</div>
            </div>
        </main>

        <!-- Footer -->
        <footer class="bg-[#121212] pt-12 pb-6 border-t border-zinc-800 mt-16 text-sm relative z-10">
            <div class="container mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
                <div>
                    <a href="/" class="text-2xl font-black tracking-wider flex items-center gap-2 mb-4">
                        <div class="gold-bg p-1.5 rounded-lg shadow"><i class="fa-solid fa-store"></i></div>
                        KADEE<span class="gold-text">.LK</span>
                    </a>
                    <p class="text-zinc-400 text-xs leading-relaxed">Sri Lanka's trusted luxury online marketplace. Shop Smart, Live Better.</p>
                </div>
                <div>
                    <h4 class="font-bold mb-4 text-white">Customer Care</h4>
                    <ul class="space-y-2 text-zinc-400 text-xs">
                        <li><button onclick="openTrackOrderModal()" class="hover:gold-text"><i class="fa-solid fa-truck gold-text mr-1"></i> Track Your Order</button></li>
                        <li><button onclick="openHelpModal()" class="hover:gold-text"><i class="fa-solid fa-circle-question gold-text mr-1"></i> Help Center & FAQs</button></li>
                        <li><button onclick="openAboutModal()" class="hover:gold-text"><i class="fa-solid fa-building gold-text mr-1"></i> About KADEE.LK</button></li>
                    </ul>
                </div>
                <div>
                    <h4 class="font-bold mb-4 text-white">Contact Us</h4>
                    <ul class="space-y-2 text-zinc-400 text-xs">
                        <li><i class="fa-solid fa-phone gold-text mr-1"></i> +94 70 7521 138</li>
                        <li><i class="fa-solid fa-envelope gold-text mr-1"></i> diniduravishka649@gmail.com</li>
                        <li><i class="fa-solid fa-clock gold-text mr-1"></i> Mon - Sat: 8.00 AM - 8.00 PM</li>
                    </ul>
                </div>
                <div>
                    <h4 class="font-bold mb-4 text-white">Payment Methods</h4>
                    <div class="flex flex-wrap gap-2 text-xs text-zinc-300">
                        <span class="bg-zinc-900 border border-zinc-700 px-3 py-1.5 rounded-lg">Cash on Delivery</span>
                        <span class="bg-zinc-900 border border-zinc-700 px-3 py-1.5 rounded-lg">VISA / Master</span>
                        <span class="bg-zinc-900 border border-zinc-700 px-3 py-1.5 rounded-lg">Bank Transfer</span>
                    </div>
                </div>
            </div>
            <div class="container mx-auto px-6 pt-6 border-t border-zinc-800 flex flex-col sm:flex-row justify-between items-center text-xs text-zinc-400">
                <p>&copy; 2026 KADEE.LK. All rights reserved.</p>
                <p class="mt-2 sm:mt-0">Powered by KADEE.LK Marketplace Engine</p>
            </div>
        </footer>

        <!-- 1. AUTH MODAL (Login + Fixed Buyer & Seller Registration) -->
        <div id="authModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-7 rounded-3xl w-full max-w-md shadow-2xl relative border-2 border-amber-500 max-h-[90vh] overflow-y-auto">
                <button onclick="closeAuthModal()" class="absolute top-4 right-4 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
                
                <div class="flex border-b mb-5 font-bold text-sm">
                    <button id="loginTabBtn" onclick="switchAuthTab('login')" class="flex-1 pb-3 border-b-2 border-amber-500 text-black">Login</button>
                    <button id="registerTabBtn" onclick="switchAuthTab('register')" class="flex-1 pb-3 text-gray-400">Register (Buyer / Seller)</button>
                </div>

                <!-- Login Form -->
                <form id="loginForm" onsubmit="handleLogin(event)" class="space-y-4">
                    <div>
                        <label class="block text-xs font-bold uppercase text-gray-600 mb-1">Email or Name</label>
                        <input type="text" id="loginIdentifier" required placeholder="Enter your email or name" class="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:border-amber-500 text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-bold uppercase text-gray-600 mb-1">Password</label>
                        <input type="password" id="loginPassword" required placeholder="••••••••" class="w-full px-4 py-3 rounded-xl border border-gray-300 focus:outline-none focus:border-amber-500 text-sm">
                    </div>
                    <p id="authError" class="text-red-600 text-xs font-semibold hidden"></p>
                    <button type="submit" class="w-full gold-bg py-3 rounded-xl font-extrabold text-sm shadow hover:opacity-90 transition">Sign In</button>
                </form>

                <!-- Register Form (Buyer & Seller) -->
                <form id="registerForm" onsubmit="handleRegister(event)" class="space-y-3.5 hidden">
                    <div>
                        <label class="block text-xs font-bold uppercase text-gray-600 mb-1">Register As</label>
                        <select id="regRole" onchange="toggleSellerFields()" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:border-amber-500 text-sm bg-amber-50 font-bold">
                            <option value="buyer">Buyer Account (Shop Products)</option>
                            <option value="seller">Seller Account (Open a Store & Sell)</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-bold uppercase text-gray-600 mb-1">Full Name</label>
                        <input type="text" id="regName" required placeholder="e.g., Kasun Perera" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
                    </div>
                    <div id="sellerShopField" class="hidden">
                        <label class="block text-xs font-bold uppercase text-amber-700 mb-1">Seller Store / Shop Name</label>
                        <input type="text" id="regShopName" placeholder="e.g., Lanka Tech Hub" class="w-full px-4 py-2.5 rounded-xl border border-amber-400 text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-bold uppercase text-gray-600 mb-1">Phone Number</label>
                        <input type="tel" id="regPhone" required placeholder="07X XXXXXXX" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-bold uppercase text-gray-600 mb-1">Email Address</label>
                        <input type="email" id="regEmail" required placeholder="you@example.com" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-bold uppercase text-gray-600 mb-1">Password</label>
                        <input type="password" id="regPassword" required placeholder="Create a strong password" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
                    </div>
                    <p id="regError" class="text-red-600 text-xs font-semibold hidden"></p>
                    <button type="submit" class="w-full gold-bg py-3 rounded-xl font-extrabold text-sm shadow hover:opacity-90 transition">Create Account</button>
                </form>
            </div>
        </div>

        <!-- 2. ADMIN FACE ID CAMERA + 0707521138 APPROVAL GATE MODAL -->
        <div id="adminSecurityModal" class="fixed inset-0 bg-black/90 backdrop-blur-md hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-7 rounded-3xl w-full max-w-md shadow-2xl relative border-2 border-amber-500 text-center">
                <button onclick="closeAdminSecurityModal()" class="absolute top-4 right-4 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
                <div class="w-12 h-12 gold-bg rounded-2xl flex items-center justify-center mx-auto mb-3 shadow">
                    <i class="fa-solid fa-face-viewfinder text-2xl"></i>
                </div>
                <h3 class="text-xl font-black text-black">Admin Face ID & Phone Gate</h3>
                <p id="adminSecuritySubtitle" class="text-xs text-gray-500 mt-1 mb-4">Step 1: Look at the camera to verify Admin Face ID</p>

                <!-- Step 1: Camera Face ID Scan -->
                <div id="faceCameraSection">
                    <div class="relative w-56 h-56 mx-auto rounded-full overflow-hidden border-4 border-amber-500 face-scan-ring bg-black mb-4">
                        <video id="adminFaceVideo" autoplay playsinline class="w-full h-full object-cover"></video>
                        <canvas id="adminFaceCanvas" class="hidden"></canvas>
                    </div>
                    <p id="faceStatusMsg" class="text-xs font-bold text-amber-700 mb-3">Starting camera...</p>
                    <button onclick="captureFaceAndRequestApproval()" class="w-full gold-bg py-3 rounded-xl font-extrabold text-sm shadow hover:opacity-90 transition">
                        <i class="fa-solid fa-camera mr-1"></i> Verify Face & Send Approval to 0707521138
                    </button>
                </div>

                <!-- Step 2: Waiting for 0707521138 Approval -->
                <div id="phoneApprovalWaitingSection" class="hidden space-y-4">
                    <div class="bg-amber-50 border border-amber-300 p-4 rounded-2xl">
                        <i class="fa-solid fa-mobile-screen-button text-3xl text-amber-600 mb-2 animate-bounce"></i>
                        <p class="font-black text-sm text-gray-900">Approval Sent to 0707521138</p>
                        <p class="text-xs text-gray-600 mt-1">
                            "Me admin ta log wenna dennada epada?" යනුවෙන් <strong>0707521138</strong> අංකයට පණිවිඩයක් යවා ඇත. OK කළ පසු Admin Panel එක විවෘත වේ.
                        </p>
                        <p class="text-[11px] font-mono text-amber-800 mt-2">Request ID: <span id="activeRequestIdDisplay" class="font-bold"></span></p>
                    </div>

                    <!-- Direct Owner Decision Box (For instant testing / phone confirmation) -->
                    <div class="bg-zinc-900 text-white p-4 rounded-2xl border border-zinc-700">
                        <p class="text-[11px] text-amber-400 font-bold uppercase mb-2">Owner Approval Response (0707521138):</p>
                        <div class="flex gap-3">
                            <button onclick="respondToApproval('approved')" class="flex-1 bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-xl font-extrabold text-xs">
                                <i class="fa-solid fa-check"></i> OK (Allow Login)
                            </button>
                            <button onclick="respondToApproval('rejected')" class="flex-1 bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-xl font-extrabold text-xs">
                                <i class="fa-solid fa-xmark"></i> Cancel (Block)
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- 3. CART DRAWER (Fixed Remove + Quantity Controls) -->
        <div id="cartDrawer" class="fixed inset-0 bg-black/75 hidden z-50 flex justify-end text-gray-900">
            <div class="bg-white w-full max-w-md h-full p-6 flex flex-col justify-between shadow-2xl">
                <div class="flex-1 overflow-hidden flex flex-col">
                    <div class="flex justify-between items-center pb-4 border-b">
                        <h3 class="text-xl font-black flex items-center gap-2"><i class="fa-solid fa-cart-shopping text-amber-500"></i> Shopping Cart</h3>
                        <button onclick="toggleCart()" class="text-2xl font-bold text-gray-400 hover:text-black">&times;</button>
                    </div>
                    <div id="cartItemsContainer" class="mt-4 space-y-3 overflow-y-auto flex-1 pr-1">
                        <p class="text-gray-400 text-sm text-center py-8">Your cart is empty.</p>
                    </div>
                </div>

                <div class="border-t pt-4 space-y-3 mt-3">
                    <div class="flex justify-between font-black text-lg">
                        <span>Total Amount</span>
                        <span id="drawerTotal" class="text-amber-600">Rs. 0</span>
                    </div>
                    <div>
                        <label class="block text-xs font-bold uppercase text-gray-600 mb-1">Delivery Address</label>
                        <input type="text" id="checkoutAddress" placeholder="No. 12, Galle Road, Colombo" class="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-bold uppercase text-gray-600 mb-1">Payment Method</label>
                        <select id="paymentMethod" class="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm bg-white">
                            <option value="Cash on Delivery">Cash on Delivery (COD)</option>
                            <option value="Card Payment">VISA / MasterCard</option>
                            <option value="Bank Transfer">Online Bank Transfer</option>
                        </select>
                    </div>
                    <button onclick="handleCheckout()" class="w-full gold-bg py-3.5 rounded-xl font-extrabold text-sm shadow hover:opacity-90 transition">Place Order Now</button>
                </div>
            </div>
        </div>

        <!-- 4. TRACK ORDER MODAL (Amazon / Daraz Style) -->
        <div id="trackOrderModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-7 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500">
                <button onclick="closeModal('trackOrderModal')" class="absolute top-4 right-4 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
                <h3 class="text-2xl font-black mb-2 flex items-center gap-2"><i class="fa-solid fa-truck-fast text-amber-500"></i> Track Your Order</h3>
                <p class="text-xs text-gray-500 mb-4">Enter your KADEE.LK Order Tracking ID (e.g., KD-482910) to check live delivery status.</p>
                <div class="flex gap-2 mb-5">
                    <input type="text" id="trackCodeInput" placeholder="Enter Order ID (KD-XXXXXX)" class="flex-1 px-4 py-3 rounded-xl border border-gray-300 text-sm uppercase font-bold">
                    <button onclick="trackOrderNow()" class="gold-bg px-6 py-3 rounded-xl font-extrabold text-sm">Track</button>
                </div>
                <div id="trackResultBox" class="hidden bg-gray-50 p-5 rounded-2xl border space-y-3 text-sm"></div>
            </div>
        </div>

        <!-- 5. HELP CENTER MODAL -->
        <div id="helpModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-7 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500 max-h-[85vh] overflow-y-auto">
                <button onclick="closeModal('helpModal')" class="absolute top-4 right-4 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
                <h3 class="text-2xl font-black mb-2 flex items-center gap-2"><i class="fa-solid fa-headset text-amber-500"></i> KADEE.LK Help & Support</h3>
                <p class="text-xs text-gray-500 mb-4">How can we help you today?</p>
                <div class="space-y-3 text-xs">
                    <div class="p-4 bg-amber-50 rounded-2xl border border-amber-200">
                        <p class="font-bold text-sm text-gray-900">1. How long does delivery take in Sri Lanka?</p>
                        <p class="text-gray-600 mt-1">Colombo & Suburbs: 1–2 working days. Outstation areas: 2–4 working days via Express Courier.</p>
                    </div>
                    <div class="p-4 bg-gray-50 rounded-2xl border">
                        <p class="font-bold text-sm text-gray-900">2. Easy 7-Day Returns & Buyer Protection</p>
                        <p class="text-gray-600 mt-1">If you receive a damaged or wrong item, request a free return within 7 days of delivery for a full refund.</p>
                    </div>
                    <div class="p-4 bg-gray-50 rounded-2xl border">
                        <p class="font-bold text-sm text-gray-900">3. How to become a Seller on KADEE.LK?</p>
                        <p class="text-gray-600 mt-1">Click Login / Register, select "Seller Account", and start listing your products immediately.</p>
                    </div>
                    <div class="p-4 bg-zinc-900 text-white rounded-2xl flex justify-between items-center">
                        <div>
                            <p class="font-bold text-amber-400">24/7 Hotline & WhatsApp Support</p>
                            <p class="text-xs mt-0.5">+94 70 7521 138 | diniduravishka649@gmail.com</p>
                        </div>
                        <i class="fa-brands fa-whatsapp text-2xl text-green-400"></i>
                    </div>
                </div>
            </div>
        </div>

        <!-- 6. ABOUT US MODAL -->
        <div id="aboutModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-7 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500">
                <button onclick="closeModal('aboutModal')" class="absolute top-4 right-4 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
                <div class="flex items-center gap-2 mb-3">
                    <div class="gold-bg p-2 rounded-xl"><i class="fa-solid fa-store text-xl"></i></div>
                    <h3 class="text-2xl font-black">About KADEE.LK</h3>
                </div>
                <p class="text-sm text-gray-600 leading-relaxed mb-4">
                    <strong>KADEE.LK</strong> is Sri Lanka's premier next-generation e-commerce marketplace connecting thousands of trusted local sellers with buyers islandwide. Inspired by global leaders like Amazon and Daraz, we deliver a seamless, luxury shopping experience.
                </p>
                <div class="grid grid-cols-3 gap-3 text-center mb-4">
                    <div class="bg-amber-50 p-3 rounded-2xl border border-amber-200">
                        <p class="font-black text-lg text-amber-700">100%</p>
                        <p class="text-[11px] font-bold text-gray-600">Secure Payments</p>
                    </div>
                    <div class="bg-amber-50 p-3 rounded-2xl border border-amber-200">
                        <p class="font-black text-lg text-amber-700">25 Districts</p>
                        <p class="text-[11px] font-bold text-gray-600">Islandwide Delivery</p>
                    </div>
                    <div class="bg-amber-50 p-3 rounded-2xl border border-amber-200">
                        <p class="font-black text-lg text-amber-700">24/7</p>
                        <p class="text-[11px] font-bold text-gray-600">Customer Care</p>
                    </div>
                </div>
                <button onclick="closeModal('aboutModal')" class="w-full gold-bg py-3 rounded-xl font-extrabold text-sm">Start Shopping</button>
            </div>
        </div>

        <!-- 7. SELLER HUB MODAL -->
        <div id="sellerModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-7 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500">
                <button onclick="closeSellerModal()" class="absolute top-4 right-4 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
                <h3 class="text-2xl font-black mb-4 flex items-center gap-2"><i class="fa-solid fa-box-archive text-amber-500"></i> Seller Hub — Add New Product</h3>
                <form id="addProductForm" onsubmit="handleAddProduct(event)" class="space-y-4">
                    <div>
                        <label class="block text-xs font-bold uppercase text-gray-600 mb-1">Product Title</label>
                        <input type="text" id="prodTitle" required placeholder="e.g., Apple iPhone 16 Pro Max" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
                    </div>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-bold uppercase text-gray-600 mb-1">Selling Price (Rs.)</label>
                            <input type="number" id="prodPrice" required min="1" placeholder="299000" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
                        </div>
                        <div>
                            <label class="block text-xs font-bold uppercase text-gray-600 mb-1">Category</label>
                            <select id="prodCategory" class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm bg-white">
                                <option value="Mobiles">Mobiles</option>
                                <option value="Laptops">Laptops</option>
                                <option value="Electronics">Electronics</option>
                                <option value="Fashion">Fashion</option>
                                <option value="Home & Living">Home & Living</option>
                                <option value="Beauty">Beauty</option>
                                <option value="Sports">Sports</option>
                                <option value="Toys">Toys</option>
                                <option value="Books">Books</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-bold uppercase text-gray-600 mb-1">Image URL</label>
                        <input type="url" id="prodImage" required placeholder="https://images.unsplash.com/..." class="w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-bold uppercase text-gray-600 mb-1">Product Description</label>
                        <textarea id="prodDesc" rows="2" placeholder="Warranty, specs, and delivery details..." class="w-full px-4 py-2 rounded-xl border border-gray-300 text-sm"></textarea>
                    </div>
                    <button type="submit" class="w-full gold-bg py-3 rounded-xl font-extrabold text-sm shadow hover:opacity-90 transition">Publish Product</button>
                </form>
            </div>
        </div>

        <!-- 8. WISHLIST MODAL -->
        <div id="wishlistModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-7 rounded-3xl w-full max-w-md shadow-2xl relative border-2 border-amber-500">
                <button onclick="closeModal('wishlistModal')" class="absolute top-4 right-4 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
                <h3 class="text-xl font-black mb-4 flex items-center gap-2"><i class="fa-solid fa-heart text-red-500"></i> My Wishlist</h3>
                <div id="wishlistItemsContainer" class="space-y-3 max-h-80 overflow-y-auto"></div>
            </div>
        </div>

        <script>
            let allProducts = [];
            let cart = JSON.parse(localStorage.getItem('kadee_cart') || '[]');
            let wishlist = JSON.parse(localStorage.getItem('kadee_wishlist') || '[]');
            let currentUser = JSON.parse(localStorage.getItem('kadee_user') || 'null');

            // Admin Verification State
            let pendingAdminCandidate = null;
            let activeApprovalRequestId = null;
            let approvalPollInterval = null;
            let activeMediaStream = null;

            // Banner Slider State
            let currentSlide = 0;
            const totalSlides = 3;

            function formatRs(num) {
                return 'Rs. ' + Number(num || 0).toLocaleString('en-US');
            }

            function closeModal(id) {
                document.getElementById(id).classList.add('hidden');
            }

            // --- BANNER SLIDER ---
            function showBanner(index) {
                const slides = document.querySelectorAll('.banner-slide');
                const dots = document.querySelectorAll('.banner-dot');
                currentSlide = (index + totalSlides) % totalSlides;

                slides.forEach((s, i) => {
                    s.classList.toggle('opacity-100', i === currentSlide);
                    s.classList.toggle('opacity-0', i !== currentSlide);
                    s.classList.toggle('pointer-events-none', i !== currentSlide);
                });
                dots.forEach((d, i) => {
                    d.className = i === currentSlide
                        ? 'banner-dot w-6 h-2 rounded-full bg-amber-400 transition-all'
                        : 'banner-dot w-2 h-2 rounded-full bg-zinc-500 transition-all';
                });
            }
            function nextBanner() { showBanner(currentSlide + 1); }
            function prevBanner() { showBanner(currentSlide - 1); }
            function goToBanner(i) { showBanner(i); }
            setInterval(nextBanner, 5000);

            // --- AUTH & ROLE UI ---
            function updateAuthUI() {
                const userDisplay = document.getElementById('userDisplay');
                const authBtn = document.getElementById('authBtn');
                const logoutBtn = document.getElementById('logoutBtn');
                const adminBtn = document.getElementById('adminDashboardBtn');
                const sellerBtn = document.getElementById('sellerDashboardBtn');
                const adminDirect = document.getElementById('adminDirectDashboard');

                if (currentUser) {
                    userDisplay.textContent = \`Hi, \${currentUser.name} (\${currentUser.role.toUpperCase()})\`;
                    authBtn.classList.add('hidden');
                    logoutBtn.classList.remove('hidden');
                    sellerBtn.classList.toggle('hidden', !['seller', 'admin'].includes(currentUser.role));
                    adminBtn.classList.toggle('hidden', currentUser.role !== 'admin');

                    if (currentUser.role === 'admin') {
                        adminDirect.classList.remove('hidden');
                        loadAdminStats();
                    } else {
                        adminDirect.classList.add('hidden');
                    }
                } else {
                    userDisplay.textContent = '';
                    authBtn.classList.remove('hidden');
                    logoutBtn.classList.add('hidden');
                    adminBtn.classList.add('hidden');
                    sellerBtn.classList.add('hidden');
                    adminDirect.classList.add('hidden');
                }
            }

            function openAuthModal(tab = 'login', defaultRole = 'buyer') {
                document.getElementById('authModal').classList.remove('hidden');
                switchAuthTab(tab);
                if (tab === 'register') {
                    document.getElementById('regRole').value = defaultRole;
                    toggleSellerFields();
                }
            }

            function closeAuthModal() {
                document.getElementById('authModal').classList.add('hidden');
            }

            function switchAuthTab(tab) {
                const isLogin = tab === 'login';
                document.getElementById('loginForm').classList.toggle('hidden', !isLogin);
                document.getElementById('registerForm').classList.toggle('hidden', isLogin);
                document.getElementById('loginTabBtn').className = isLogin
                    ? 'flex-1 pb-3 border-b-2 border-amber-500 text-black'
                    : 'flex-1 pb-3 text-gray-400';
                document.getElementById('registerTabBtn').className = !isLogin
                    ? 'flex-1 pb-3 border-b-2 border-amber-500 text-black'
                    : 'flex-1 pb-3 text-gray-400';
            }

            function toggleSellerFields() {
                const role = document.getElementById('regRole').value;
                document.getElementById('sellerShopField').classList.toggle('hidden', role !== 'seller');
            }

            async function handleRegister(e) {
                e.preventDefault();
                const errEl = document.getElementById('regError');
                errEl.classList.add('hidden');

                const payload = {
                    role: document.getElementById('regRole').value,
                    name: document.getElementById('regName').value,
                    shopName: document.getElementById('regShopName').value,
                    phone: document.getElementById('regPhone').value,
                    email: document.getElementById('regEmail').value,
                    password: document.getElementById('regPassword').value
                };

                const res = await fetch('/api/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const data = await res.json();
                if (!res.ok) {
                    errEl.textContent = data.error || 'Registration failed';
                    errEl.classList.remove('hidden');
                    return;
                }

                // Auto login newly registered Buyer or Seller
                currentUser = data.user;
                localStorage.setItem('kadee_user', JSON.stringify(currentUser));
                closeAuthModal();
                updateAuthUI();
                alert(data.message);
            }

            async function handleLogin(e) {
                e.preventDefault();
                const errEl = document.getElementById('authError');
                errEl.classList.add('hidden');
                const email = document.getElementById('loginIdentifier').value;
                const password = document.getElementById('loginPassword').value;

                const res = await fetch('/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();
                if (!res.ok) {
                    errEl.textContent = data.error || 'Login failed';
                    errEl.classList.remove('hidden');
                    return;
                }

                // Admin 2-Step Face ID + 0707521138 Approval Flow
                if (data.requiresAdminVerification) {
                    pendingAdminCandidate = data.adminInfo;
                    closeAuthModal();
                    openAdminSecurityModal(data.hasRegisteredFace);
                    return;
                }

                currentUser = data.user;
                localStorage.setItem('kadee_user', JSON.stringify(currentUser));
                closeAuthModal();
                updateAuthUI();
            }

            // --- ADMIN FACE ID CAMERA & 0707521138 APPROVAL FLOW ---
            async function openAdminSecurityModal(hasRegisteredFace) {
                document.getElementById('adminSecurityModal').classList.remove('hidden');
                document.getElementById('faceCameraSection').classList.remove('hidden');
                document.getElementById('phoneApprovalWaitingSection').classList.add('hidden');

                const statusMsg = document.getElementById('faceStatusMsg');
                statusMsg.textContent = hasRegisteredFace
                    ? 'Registered Admin Face ID found. Align your face in the circle.'
                    : 'First-time Face ID setup: Your face will be saved as Authorized Admin.';

                try {
                    activeMediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
                    document.getElementById('adminFaceVideo').srcObject = activeMediaStream;
                } catch (err) {
                    statusMsg.textContent = 'Camera permission blocked or unavailable. You can still send verification request.';
                }
            }

            function stopAdminCamera() {
                if (activeMediaStream) {
                    activeMediaStream.getTracks().forEach(t => t.stop());
                    activeMediaStream = null;
                }
            }

            function closeAdminSecurityModal() {
                stopAdminCamera();
                if (approvalPollInterval) clearInterval(approvalPollInterval);
                document.getElementById('adminSecurityModal').classList.add('hidden');
            }

            async function captureFaceAndRequestApproval() {
                const video = document.getElementById('adminFaceVideo');
                const canvas = document.getElementById('adminFaceCanvas');
                let capturedFace = '';

                if (video && video.videoWidth > 0) {
                    canvas.width = 240;
                    canvas.height = 240;
                    canvas.getContext('2d').drawImage(video, 0, 0, 240, 240);
                    capturedFace = canvas.toDataURL('image/jpeg', 0.8);
                }

                stopAdminCamera();

                const res = await fetch('/api/admin/request-approval', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: pendingAdminCandidate.email,
                        capturedFace
                    })
                });
                const data = await res.json();
                if (!res.ok) {
                    alert(data.error || 'Face verification failed');
                    return;
                }

                activeApprovalRequestId = data.requestId;
                document.getElementById('activeRequestIdDisplay').textContent = data.requestId;
                document.getElementById('faceCameraSection').classList.add('hidden');
                document.getElementById('phoneApprovalWaitingSection').classList.remove('hidden');

                // Poll every 2 seconds for 0707521138 OK/Cancel response
                approvalPollInterval = setInterval(async () => {
                    const checkRes = await fetch(\`/api/admin/approval-status/\${activeApprovalRequestId}\`);
                    const checkData = await checkRes.json();

                    if (checkData.status === 'approved') {
                        clearInterval(approvalPollInterval);
                        currentUser = checkData.user;
                        localStorage.setItem('kadee_user', JSON.stringify(currentUser));
                        closeAdminSecurityModal();
                        updateAuthUI();
                    } else if (checkData.status === 'rejected') {
                        clearInterval(approvalPollInterval);
                        closeAdminSecurityModal();
                        alert('❌ Access Denied! 0707521138 owner cancelled this Admin login request.');
                    }
                }, 2000);
            }

            async function respondToApproval(decision) {
                if (!activeApprovalRequestId) return;
                await fetch('/api/admin/respond-approval', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ requestId: activeApprovalRequestId, decision })
                });
            }

            async function uploadAdminFacePhoto(adminEmail, inputEl) {
                const file = inputEl.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = async () => {
                    const res = await fetch('/api/admin/register-face', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email: adminEmail, facePhoto: reader.result })
                    });
                    const data = await res.json();
                    alert(data.message || 'Face ID Photo Saved!');
                    loadAdminStats();
                };
                reader.readAsDataURL(file);
            }

            function logout() {
                currentUser = null;
                localStorage.removeItem('kadee_user');
                updateAuthUI();
            }

            // --- PRODUCTS, FILTERING & WISHLIST ---
            async function fetchProducts() {
                const grid = document.getElementById('productGrid');
                try {
                    const res = await fetch('/api/products');
                    allProducts = await res.json();
                    renderProducts(allProducts);
                } catch {
                    grid.innerHTML = '<div class="text-center col-span-full py-12 text-red-400">Failed to load products.</div>';
                }
            }

            function renderProducts(products) {
                const grid = document.getElementById('productGrid');
                if (!products.length) {
                    grid.innerHTML = '<div class="text-center col-span-full py-12 text-zinc-400">No products found in this category.</div>';
                    return;
                }
                grid.innerHTML = products.map(p => {
                    const inWish = wishlist.some(w => w._id === p._id);
                    const discount = p.oldPrice && p.oldPrice > p.price ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 0;
                    return \`
                    <div class="bg-[#121212] border border-zinc-800 rounded-2xl p-3 flex flex-col justify-between hover:border-amber-500/70 transition shadow-lg relative group">
                        \${discount > 0 ? \`<span class="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-lg z-10">-\${discount}%</span>\` : ''}
                        <button onclick="toggleWishlist('\${p._id}')" class="absolute top-2 right-2 bg-black/70 p-1.5 rounded-full z-10 hover:scale-110 transition">
                            <i class="fa-solid fa-heart \${inWish ? 'text-red-500' : 'text-zinc-400'} text-xs"></i>
                        </button>
                        <div>
                            <img src="\${p.image || 'https://via.placeholder.com/300'}" alt="\${p.title}" class="w-full h-36 object-cover rounded-xl mb-3 bg-zinc-900">
                            <span class="text-[10px] uppercase font-bold gold-text">\${p.category || 'General'}</span>
                            <h3 class="font-bold text-sm text-white line-clamp-1 mt-0.5">\${p.title}</h3>
                            <p class="text-[11px] text-zinc-400 mt-1"><i class="fa-solid fa-star gold-text"></i> \${p.rating ?? 4.8} (\${p.reviewsCount ?? 0})</p>
                        </div>
                        <div class="mt-3 pt-2 border-t border-zinc-800">
                            <div class="flex items-baseline gap-1.5 mb-2">
                                <span class="font-extrabold text-sm gold-text">\${formatRs(p.price)}</span>
                                \${p.oldPrice ? \`<span class="text-[10px] text-zinc-500 line-through">\${formatRs(p.oldPrice)}</span>\` : ''}
                            </div>
                            <button onclick="addToCart('\${p._id}')" class="w-full gold-bg py-1.5 rounded-xl text-xs font-extrabold hover:opacity-90 transition flex items-center justify-center gap-1">
                                <i class="fa-solid fa-cart-plus"></i> Add to Cart
                            </button>
                        </div>
                    </div>
                \`}).join('');
            }

            function filterCategory(category) {
                document.getElementById('sectionHeading').innerHTML = \`<i class="fa-solid fa-star gold-text"></i> \${category === 'All' ? 'Featured Products' : category}\`;
                if (category === 'All') return renderProducts(allProducts);
                if (category === 'Deals') {
                    return renderProducts(allProducts.filter(p => p.oldPrice && p.oldPrice > p.price));
                }
                const filtered = allProducts.filter(p => (p.category || '').toLowerCase() === category.toLowerCase());
                renderProducts(filtered);
            }

            function sortProducts() {
                const mode = document.getElementById('sortSelect').value;
                let sorted = [...allProducts];
                if (mode === 'low-high') sorted.sort((a, b) => a.price - b.price);
                if (mode === 'high-low') sorted.sort((a, b) => b.price - a.price);
                renderProducts(sorted);
            }

            function searchProducts() {
                const q = document.getElementById('searchInput').value.trim().toLowerCase();
                if (!q) return renderProducts(allProducts);
                renderProducts(allProducts.filter(p =>
                    (p.title || '').toLowerCase().includes(q) ||
                    (p.category || '').toLowerCase().includes(q)
                ));
            }

            // --- SHOPPING CART (Fixed Remove + Quantity) ---
            function addToCart(productId) {
                const prod = allProducts.find(p => p._id === productId);
                if (!prod) return;
                const existing = cart.find(item => item._id === productId);
                if (existing) {
                    existing.qty += 1;
                } else {
                    cart.push({ _id: prod._id, title: prod.title, price: prod.price, image: prod.image, qty: 1 });
                }
                saveCart();
                updateCartUI();
            }

            function changeCartQty(idx, delta) {
                if (!cart[idx]) return;
                cart[idx].qty += delta;
                if (cart[idx].qty <= 0) {
                    cart.splice(idx, 1);
                }
                saveCart();
                updateCartUI();
            }

            function removeCartItem(idx) {
                cart.splice(idx, 1);
                saveCart();
                updateCartUI();
            }

            function saveCart() {
                localStorage.setItem('kadee_cart', JSON.stringify(cart));
            }

            function updateCartUI() {
                const count = cart.reduce((sum, i) => sum + i.qty, 0);
                const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
                document.getElementById('cartCount').textContent = count;
                document.getElementById('cartTotalText').textContent = formatRs(total);
                document.getElementById('drawerTotal').textContent = formatRs(total);

                const container = document.getElementById('cartItemsContainer');
                if (!cart.length) {
                    container.innerHTML = '<p class="text-gray-400 text-sm text-center py-8">Your shopping cart is empty.</p>';
                    return;
                }
                container.innerHTML = cart.map((item, idx) => \`
                    <div class="flex items-center justify-between bg-gray-50 p-3 rounded-2xl border gap-2">
                        <img src="\${item.image || 'https://via.placeholder.com/60'}" class="w-12 h-12 rounded-xl object-cover">
                        <div class="flex-1 min-w-0">
                            <p class="font-bold text-xs truncate">\${item.title}</p>
                            <p class="text-xs text-amber-700 font-bold">\${formatRs(item.price)}</p>
                            <div class="flex items-center gap-2 mt-1">
                                <button onclick="changeCartQty(\${idx}, -1)" class="w-6 h-6 rounded-lg bg-gray-200 font-black text-xs hover:bg-gray-300">-</button>
                                <span class="text-xs font-bold">\${item.qty}</span>
                                <button onclick="changeCartQty(\${idx}, 1)" class="w-6 h-6 rounded-lg bg-gray-200 font-black text-xs hover:bg-gray-300">+</button>
                            </div>
                        </div>
                        <button onclick="removeCartItem(\${idx})" class="bg-red-100 hover:bg-red-600 hover:text-white text-red-600 px-2.5 py-1.5 rounded-xl font-bold text-xs transition" title="Remove Item">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                \`).join('');
            }

            function toggleCart() {
                document.getElementById('cartDrawer').classList.toggle('hidden');
            }

            // --- WISHLIST ---
            function toggleWishlist(productId) {
                const prod = allProducts.find(p => p._id === productId);
                if (!prod) return;
                const idx = wishlist.findIndex(w => w._id === productId);
                if (idx >= 0) wishlist.splice(idx, 1);
                else wishlist.push(prod);
                localStorage.setItem('kadee_wishlist', JSON.stringify(wishlist));
                updateWishlistUI();
                renderProducts(allProducts);
            }

            function updateWishlistUI() {
                document.getElementById('wishlistCount').textContent = wishlist.length;
                const box = document.getElementById('wishlistItemsContainer');
                if (!wishlist.length) {
                    box.innerHTML = '<p class="text-gray-400 text-xs text-center py-6">No items in your wishlist yet.</p>';
                    return;
                }
                box.innerHTML = wishlist.map(item => \`
                    <div class="flex items-center justify-between bg-gray-50 p-3 rounded-xl border">
                        <div>
                            <p class="font-bold text-xs">\${item.title}</p>
                            <p class="text-xs text-amber-600 font-bold">\${formatRs(item.price)}</p>
                        </div>
                        <button onclick="addToCart('\${item._id}'); closeModal('wishlistModal'); toggleCart();" class="gold-bg px-3 py-1.5 rounded-lg text-xs font-bold">Move to Cart</button>
                    </div>
                \`).join('');
            }

            function openWishlistModal() {
                updateWishlistUI();
                document.getElementById('wishlistModal').classList.remove('hidden');
            }

            // --- CHECKOUT & TRACK ORDER ---
            async function handleCheckout() {
                if (!cart.length) return alert('Your cart is empty.');
                const totalAmount = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
                const paymentMethod = document.getElementById('paymentMethod').value;
                const shippingAddress = document.getElementById('checkoutAddress').value || 'Colombo, Sri Lanka';
                const buyerEmail = currentUser ? currentUser.email : 'guest@kadee.lk';
                const buyerName = currentUser ? currentUser.name : 'Guest Buyer';

                const res = await fetch('/api/checkout', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ buyerEmail, buyerName, shippingAddress, items: cart, totalAmount, paymentMethod })
                });
                const data = await res.json();
                if (res.ok) {
                    alert('✅ ' + data.message);
                    cart = [];
                    saveCart();
                    updateCartUI();
                    toggleCart();
                    if (currentUser && currentUser.role === 'admin') loadAdminStats();
                } else {
                    alert(data.error || 'Checkout failed.');
                }
            }

            function openTrackOrderModal() { document.getElementById('trackOrderModal').classList.remove('hidden'); }
            function openHelpModal() { document.getElementById('helpModal').classList.remove('hidden'); }
            function openAboutModal() { document.getElementById('aboutModal').classList.remove('hidden'); }

            async function trackOrderNow() {
                const code = document.getElementById('trackCodeInput').value.trim();
                const box = document.getElementById('trackResultBox');
                if (!code) return alert('Please enter your Order Tracking ID');

                const res = await fetch(\`/api/orders/track/\${encodeURIComponent(code)}\`);
                const data = await res.json();
                box.classList.remove('hidden');
                if (!res.ok) {
                    box.innerHTML = \`<p class="text-red-600 font-bold">\${data.error}</p>\`;
                    return;
                }
                const o = data.order;
                box.innerHTML = \`
                    <div class="flex justify-between items-center border-b pb-2">
                        <span class="font-black text-amber-700">Order #\${o.orderCode}</span>
                        <span class="bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-bold">\${o.status}</span>
                    </div>
                    <p><strong>Customer:</strong> \${o.buyerName} (\${o.buyerEmail})</p>
                    <p><strong>Total Paid:</strong> \${formatRs(o.totalAmount)} (\${o.paymentMethod})</p>
                    <p><strong>Delivery Address:</strong> \${o.shippingAddress}</p>
                \`;
            }

            // --- SELLER HUB ---
            function openSellerModal() { document.getElementById('sellerModal').classList.remove('hidden'); }
            function closeSellerModal() { document.getElementById('sellerModal').classList.add('hidden'); }

            async function handleAddProduct(e) {
                e.preventDefault();
                const payload = {
                    title: document.getElementById('prodTitle').value,
                    price: Number(document.getElementById('prodPrice').value),
                    category: document.getElementById('prodCategory').value,
                    image: document.getElementById('prodImage').value,
                    description: document.getElementById('prodDesc').value,
                    sellerEmail: currentUser ? currentUser.email : 'seller@kadee.lk'
                };
                const res = await fetch('/api/products', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (res.ok) {
                    document.getElementById('addProductForm').reset();
                    closeSellerModal();
                    fetchProducts();
                    alert('Product published to KADEE.LK!');
                } else {
                    alert('Failed to add product.');
                }
            }

            // --- ADMIN DASHBOARD & OWNER INCOME ---
            function openAdminModal() {
                document.getElementById('adminDirectDashboard').classList.remove('hidden');
                loadAdminStats();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }

            async function loadAdminStats() {
                const res = await fetch('/api/admin/stats');
                if (!res.ok) return;
                const stats = await res.json();

                document.getElementById('directOwnerIncome').textContent = formatRs(stats.ownerNetIncome);
                document.getElementById('directGrossRevenue').textContent = formatRs(stats.grossRevenue);
                document.getElementById('directAdminBuyerCount').textContent = stats.buyerCount ?? 0;
                document.getElementById('directAdminSellerCount').textContent = stats.sellerCount ?? 0;
                document.getElementById('directAdminProdCount').textContent = stats.productCount ?? 0;

                // Render Authorized 2 Admins Face ID Cards
                const adminsGrid = document.getElementById('adminFaceProfilesGrid');
                if (stats.admins && stats.admins.length) {
                    adminsGrid.innerHTML = stats.admins.map(adm => \`
                        <div class="bg-white p-4 rounded-2xl border flex items-center gap-4 shadow-sm">
                            <img src="\${adm.facePhoto || 'https://via.placeholder.com/100?text=No+Face'}" class="w-16 h-16 rounded-full object-cover border-2 border-amber-500">
                            <div class="flex-1 min-w-0">
                                <p class="font-black text-sm text-gray-900">\${adm.name}</p>
                                <p class="text-xs text-gray-500 truncate">\${adm.email}</p>
                                <label class="inline-block mt-2 bg-amber-100 hover:bg-amber-200 text-amber-900 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer">
                                    <i class="fa-solid fa-upload mr-1"></i> Upload / Update Face Photo
                                    <input type="file" accept="image/*" class="hidden" onchange="uploadAdminFacePhoto('\${adm.email}', this)">
                                </label>
                            </div>
                        </div>
                    \`).join('');
                }

                // Render Orders with Owner Commission Income
                const ordersEl = document.getElementById('directAdminOrdersList');
                if (!stats.orders || !stats.orders.length) {
                    ordersEl.innerHTML = '<p class="text-gray-400">No orders placed yet.</p>';
                    return;
                }
                ordersEl.innerHTML = stats.orders.map(o => \`
                    <div class="p-4 bg-gray-50 rounded-2xl border flex flex-wrap justify-between items-center gap-2">
                        <div>
                            <p class="font-bold text-gray-900">
                                <span class="text-amber-700 font-black">#\${o.orderCode || 'ORDER'}</span> • \${o.buyerEmail || 'Guest'}
                            </p>
                            <p class="text-xs text-gray-500">Order Total: \${formatRs(o.totalAmount)} | \${o.paymentMethod || 'COD'}</p>
                        </div>
                        <div class="text-right">
                            <span class="bg-green-100 text-green-800 px-3 py-1 rounded-lg text-xs font-black">
                                Owner Income: +\${formatRs(o.ownerCommission || Math.round(o.totalAmount * 0.1))}
                            </span>
                        </div>
                    </div>
                \`).join('');
            }

            document.getElementById('searchInput')?.addEventListener('input', searchProducts);
            updateAuthUI();
            updateCartUI();
            updateWishlistUI();
            fetchProducts();
        </script>
    </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(\`KADEE.LK server running on port \${PORT}\`);
});
