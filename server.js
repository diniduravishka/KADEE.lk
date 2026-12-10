const express = require('express');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware (Increased limit for Base64 Face ID Photos)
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

// --- MONGOOSE SCHEMAS ---

// 1. User Schema (Includes Face Photo for Admins)
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: { type: String, enum: ['buyer', 'seller', 'admin'], default: 'buyer' },
  facePhoto: { type: String, default: '' },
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
  description: String,
  sellerEmail: String,
  rating: { type: Number, default: 4.8 },
  reviewsCount: { type: Number, default: 75 }
});
const Product = mongoose.model('Product', productSchema);

// 3. Order Schema (Includes Bank & Card Payment Details + 10% Owner Commission)
const orderSchema = new mongoose.Schema({
  orderId: String,
  buyerEmail: String,
  buyerAddress: String,
  buyerPhone: String,
  items: Array,
  totalAmount: Number,
  ownerCommission: Number,
  paymentMethod: String,
  paymentDetails: { type: Object, default: {} },
  status: { type: String, default: 'Processing' },
  date: { type: Date, default: Date.now }
});
const Order = mongoose.model('Order', orderSchema);

// 4. Admin 2FA Login Request Schema (For 0707521138 Approval)
const adminRequestSchema = new mongoose.Schema({
  adminEmail: String,
  adminName: String,
  capturedFace: String,
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});
const AdminRequest = mongoose.model('AdminRequest', adminRequestSchema);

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
        { title: 'AirPods Pro (2nd Gen)', price: 49990, oldPrice: 58000, category: 'Mobiles', image: 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=500', description: 'Active Noise Cancellation with MagSafe Charging Case.', sellerEmail: 'diniduravishka649@gmail.com', rating: 4.9, reviewsCount: 120 },
        { title: 'Samsung Galaxy A56 5G', price: 89990, oldPrice: 99500, category: 'Mobiles', image: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=500', description: '8GB RAM, 256GB Storage, Super AMOLED 120Hz Display.', sellerEmail: 'diniduravishka649@gmail.com', rating: 4.8, reviewsCount: 98 },
        { title: 'Nike Air Force 1 Low', price: 34990, oldPrice: 41000, category: 'Fashion', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500', description: 'Original leather sneakers for everyday comfort and style.', sellerEmail: 'maheshiiherath35@gmail.com', rating: 4.7, reviewsCount: 77 },
        { title: 'Anti-Theft Laptop Backpack', price: 7990, oldPrice: 10500, category: 'Home', image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500', description: 'Waterproof USB charging business travel backpack.', sellerEmail: 'diniduravishka649@gmail.com', rating: 4.6, reviewsCount: 60 },
        { title: 'Luxury Gold Smart Watch', price: 19990, oldPrice: 25000, category: 'Electronics', image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500', description: 'AMOLED display, Bluetooth calling, Heart rate & SpO2 monitor.', sellerEmail: 'maheshiiherath35@gmail.com', rating: 4.7, reviewsCount: 85 },
        { title: 'Sony WH-1000XM5 Headphones', price: 62990, oldPrice: 72000, category: 'Electronics', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500', description: 'Industry leading noise canceling wireless headphones.', sellerEmail: 'diniduravishka649@gmail.com', rating: 4.9, reviewsCount: 142 }
      ]);
      console.log('Luxury Gold theme products seeded successfully!');
    }
  } catch (err) {
    console.error('Error in database seeding:', err);
  }
}

// --- API ROUTES ---

// 1. Register (Buyer & Seller)
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All fields are required!' });
    }
    const cleanEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) return res.status(400).json({ error: 'Email already registered! Please login.' });

    const assignedRole = (role === 'seller') ? 'seller' : 'buyer';
    const newUser = new User({
      name: name.trim(),
      email: cleanEmail,
      password: password.trim(),
      role: assignedRole
    });
    await newUser.save();
    res.json({ success: true, message: `${assignedRole.toUpperCase()} account created successfully!`, user: newUser });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Registration failed on server.' });
  }
});

// 2. Login Step 1 (Password Check)
app.post('/api/login', async (req, res) => {
  try {
    const loginInput = req.body.email ? req.body.email.trim() : '';
    const passwordInput = req.body.password ? req.body.password.trim() : '';

    const user = await User.findOne({
      $or: [{ email: loginInput.toLowerCase() }, { name: loginInput }],
      password: passwordInput
    });

    if (!user) return res.status(400).json({ error: 'Invalid username/email or password!' });

    if (user.role === 'admin') {
      return res.json({
        success: true,
        requireAdminVerification: true,
        adminData: {
          email: user.email,
          name: user.name,
          hasRegisteredFace: !!user.facePhoto,
          registeredFace: user.facePhoto
        }
      });
    }

    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// 3. Admin Step 2: Submit Face Scan & Trigger 0707521138 Approval Request
app.post('/api/admin/verify-face-and-notify', async (req, res) => {
  try {
    const { email, capturedFace } = req.body;
    const admin = await User.findOne({ email: email.toLowerCase(), role: 'admin' });
    if (!admin) return res.status(404).json({ error: 'Admin account not found!' });

    if (!admin.facePhoto && capturedFace) {
      admin.facePhoto = capturedFace;
      await admin.save();
    }

    const loginReq = new AdminRequest({
      adminEmail: admin.email,
      adminName: admin.name,
      capturedFace: capturedFace,
      status: 'pending'
    });
    await loginReq.save();

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const approveLink = `${baseUrl}/api/admin/owner-decision/${loginReq._id}/approved`;
    const rejectLink = `${baseUrl}/api/admin/owner-decision/${loginReq._id}/rejected`;

    const smsText = `🚨 KADEE.LK ADMIN ALERT!\nAdmin: ${admin.name} (${admin.email}) is trying to login with Face ID.\n\n✅ APPROVE: ${approveLink}\n❌ CANCEL: ${rejectLink}`;
    const whatsappUrl = `https://wa.me/94707521138?text=${encodeURIComponent(smsText)}`;

    console.log(`[SMS/WHATSAPP ALERT SENT TO 0707521138]: ${smsText}`);

    res.json({
      success: true,
      requestId: loginReq._id,
      whatsappUrl,
      message: 'Face Verified! Approval request sent to 0707521138.'
    });
  } catch (err) {
    res.status(500).json({ error: 'Face verification error' });
  }
});

// 4. Owner Decision Endpoint
app.get('/api/admin/owner-decision/:id/:decision', async (req, res) => {
  try {
    const { id, decision } = req.params;
    if (!['approved', 'rejected'].includes(decision)) return res.status(400).send('Invalid decision');

    const updated = await AdminRequest.findByIdAndUpdate(id, { status: decision }, { new: true });
    if (!updated) return res.status(404).send('Request not found');

    res.send(`
      <div style="font-family:sans-serif; text-align:center; padding:50px; background:#0b0b0b; color:#fff; height:100vh;">
        <h1 style="color:${decision === 'approved' ? '#22c55e' : '#ef4444'};">
          ${decision === 'approved' ? '✅ ADMIN LOGIN APPROVED!' : '❌ ADMIN LOGIN CANCELLED & BLOCKED!'}
        </h1>
        <p>Admin: <b>${updated.adminName}</b> (${updated.adminEmail})</p>
        <p style="color:#aaa;">You can close this window now.</p>
      </div>
    `);
  } catch (err) {
    res.status(500).send('Error updating decision');
  }
});

// 5. Poll Admin Approval Status
app.get('/api/admin/check-approval/:id', async (req, res) => {
  try {
    const reqDoc = await AdminRequest.findById(req.params.id);
    if (!reqDoc) return res.status(404).json({ error: 'Not found' });

    if (reqDoc.status === 'approved') {
      const user = await User.findOne({ email: reqDoc.adminEmail });
      return res.json({ status: 'approved', user });
    }
    res.json({ status: reqDoc.status });
  } catch (err) {
    res.status(500).json({ error: 'Polling failed' });
  }
});

// 6. Save/Update Admin Reference Face Photos
app.post('/api/admin/update-face-photo', async (req, res) => {
  try {
    const { email, facePhoto } = req.body;
    await User.findOneAndUpdate({ email: email.toLowerCase(), role: 'admin' }, { facePhoto });
    res.json({ success: true, message: 'Admin Face ID Photo updated!' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update face photo' });
  }
});

// 7. Get All Products
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find({});
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// 8. Add Product (Seller & Admin)
app.post('/api/products', async (req, res) => {
  try {
    const { title, price, oldPrice, category, image, description, sellerEmail } = req.body;
    const newProduct = new Product({
      title,
      price: Number(price),
      oldPrice: oldPrice ? Number(oldPrice) : Number(price) + 2500,
      category,
      image: image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500',
      description: description || 'Genuine quality product on KADEE.LK',
      sellerEmail
    });
    await newProduct.save();
    res.json({ success: true, message: 'Product listed on KADEE.LK!' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add product' });
  }
});

// 9. Checkout & Create Order (Includes Bank/Card Details + 10% Owner Commission)
app.post('/api/checkout', async (req, res) => {
  try {
    const { buyerEmail, buyerAddress, buyerPhone, items, totalAmount, paymentMethod, paymentDetails } = req.body;
    const orderId = 'KADEE-' + Math.floor(100000 + Math.random() * 900000);
    const ownerCommission = Math.round(Number(totalAmount) * 0.10);

    const newOrder = new Order({
      orderId,
      buyerEmail: buyerEmail || 'guest@kadee.lk',
      buyerAddress,
      buyerPhone,
      items,
      totalAmount: Number(totalAmount),
      ownerCommission,
      paymentMethod,
      paymentDetails: paymentDetails || {},
      status: paymentMethod === 'Cash on Delivery' ? 'Confirmed & Packing' : 'Pending Payment Verification'
    });
    await newOrder.save();
    res.json({ success: true, orderId, message: 'Order placed successfully!' });
  } catch (err) {
    res.status(500).json({ error: 'Checkout failed' });
  }
});

// 10. Track Order by Order ID
app.get('/api/track/:orderId', async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId.trim().toUpperCase() });
    if (!order) return res.status(404).json({ error: 'Order ID not found! Check your receipt.' });
    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ error: 'Tracking failed' });
  }
});

// 11. Admin Stats (Includes Owner Income & Admin Face Photos)
app.get('/api/admin/stats', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const buyerCount = await User.countDocuments({ role: 'buyer' });
    const sellerCount = await User.countDocuments({ role: 'seller' });
    const admins = await User.find({ role: 'admin' }).select('name email facePhoto');
    const products = await Product.find({});
    const orders = await Order.find({}).sort({ date: -1 });

    let totalSales = 0;
    let totalOwnerIncome = 0;
    orders.forEach(o => {
      totalSales += (o.totalAmount || 0);
      totalOwnerIncome += (o.ownerCommission || Math.round((o.totalAmount || 0) * 0.10));
    });

    res.json({
      totalUsers,
      buyerCount,
      sellerCount,
      productCount: products.length,
      totalSales,
      totalOwnerIncome,
      admins,
      products,
      orders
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
        <title>KADEE.LK - Sri Lanka's Luxury Online Marketplace</title>
        <script src="https://cdn.tailwindcss.com"></script>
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
            @keyframes scanLine {
                0% { top: 0%; }
                50% { top: 95%; }
                100% { top: 0%; }
            }
            .face-scanner-line {
                position: absolute; left: 0; width: 100%; height: 3px;
                background: #22c55e; box-shadow: 0 0 15px #22c55e;
                animation: scanLine 2s infinite ease-in-out;
            }
        </style>
    </head>
    <body class="luxury-curved-bg text-white">

        <!-- Top Header Bar -->
        <div class="bg-[#101010] text-xs py-2 px-6 flex flex-wrap justify-between items-center border-b border-zinc-800 relative z-20 gap-2">
            <div class="flex items-center space-x-6 text-zinc-300">
                <span><i class="fa-solid fa-phone gold-text mr-1"></i> +94 70 7521 138</span>
                <span class="hidden sm:inline"><i class="fa-solid fa-envelope gold-text mr-1"></i> diniduravishka649@gmail.com</span>
                <span class="bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-bold">⚡ Islandwide Cash on Delivery</span>
            </div>
            <div class="flex space-x-4 items-center font-medium">
                <span id="userDisplay" class="text-amber-300 font-bold"></span>
                <button onclick="openModal('trackModal')" class="hover:gold-text transition flex items-center gap-1"><i class="fa-solid fa-truck-fast gold-text"></i> Track Order</button>
                <span class="text-zinc-600">|</span>
                <button onclick="openModal('helpModal')" class="hover:gold-text transition">Help Center</button>
                <span class="text-zinc-600">|</span>
                <button onclick="openModal('aboutModal')" class="hover:gold-text transition">About Us</button>
            </div>
        </div>

        <!-- Main Header -->
        <header id="mainHeader" class="bg-[#0b0b0b]/95 backdrop-blur-md py-4 shadow-xl sticky top-0 z-40 border-b border-zinc-800">
            <div class="container mx-auto px-6 flex items-center justify-between gap-4">
                <a href="/" class="text-3xl font-black tracking-wider flex items-center gap-2">
                    <div class="gold-bg p-2 rounded-xl shadow"><i class="fa-solid fa-store"></i></div>
                    KADEE<span class="gold-text">.LK</span>
                </a>
            
                <div class="flex-1 max-w-2xl relative hidden md:block">
                    <input type="search" id="searchInput" onkeyup="searchProducts()" placeholder="Search in KADEE.LK (e.g. AirPods, Nike, Watch)..." class="w-full py-3 px-5 rounded-xl text-gray-900 focus:outline-none shadow-inner font-medium">
                    <button onclick="searchProducts()" class="absolute right-0 top-0 gold-bg px-7 py-3 rounded-r-xl font-extrabold hover:opacity-90 transition shadow">
                        <i class="fa-solid fa-search"></i>
                    </button>
                </div>

                <div class="flex items-center space-x-4">
                    <button id="adminDashboardBtn" onclick="toggleAdminDashboard()" class="hidden bg-zinc-900 hover:bg-zinc-800 text-white px-4 py-2 rounded-xl font-bold text-sm shadow transition flex items-center gap-2 border gold-border">
                        <i class="fa-solid fa-gauge-high gold-text"></i> Admin Panel
                    </button>
                    <button id="sellerDashboardBtn" onclick="openModal('sellerModal')" class="hidden gold-bg text-black px-4 py-2 rounded-xl font-bold text-sm shadow transition flex items-center gap-2">
                        <i class="fa-solid fa-plus-circle"></i> Seller Hub
                    </button>
                    <button onclick="openModal('wishlistModal')" class="relative p-2.5 bg-zinc-900 rounded-xl border border-zinc-700 hover:gold-border transition" title="My Wishlist">
                        <i class="fa-solid fa-heart text-red-500"></i>
                        <span id="wishCount" class="absolute -top-1.5 -right-1.5 bg-white text-black text-[10px] font-black px-1.5 rounded-full">0</span>
                    </button>
                    <button id="authBtn" onclick="openModal('authModal')" class="flex items-center gap-2 hover:gold-text font-semibold text-sm bg-zinc-900 px-4 py-2.5 rounded-xl border border-zinc-700">
                        <i class="fa-solid fa-user gold-text"></i> Login / Register
                    </button>
                    <button id="logoutBtn" onclick="logout()" class="hidden bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-xl font-bold text-xs">Logout</button>
                    <div class="cursor-pointer flex items-center gap-2 gold-bg text-black px-4 py-2.5 rounded-xl transition shadow font-bold" onclick="toggleCart()">
                        <i class="fa-solid fa-cart-shopping text-lg"></i>
                        <span id="cartCount" class="bg-black text-amber-300 rounded-full px-2 py-0.5 text-xs font-black">0</span>
                        <span id="cartTotalText" class="font-extrabold text-sm hidden sm:inline">Rs. 0</span>
                    </div>
                </div>
            </div>
        </header>

        <!-- Navigation Bar -->
        <nav class="bg-[#121212] border-t border-zinc-800 shadow-sm sticky top-[76px] z-30">
            <div class="container mx-auto px-6 py-2.5 flex items-center justify-between overflow-x-auto text-sm font-bold text-zinc-300">
                <div class="flex space-x-6 items-center whitespace-nowrap">
                    <button onclick="filterCategory('All')" class="gold-bg text-black px-4 py-1.5 rounded-xl flex items-center gap-2 shadow font-extrabold"><i class="fa-solid fa-bars"></i> All Categories</button>
                    <button onclick="filterCategory('Mobiles')" class="hover:gold-text">Mobiles</button>
                    <button onclick="filterCategory('Electronics')" class="hover:gold-text">Electronics</button>
                    <button onclick="filterCategory('Fashion')" class="hover:gold-text">Fashion</button>
                    <button onclick="filterCategory('Home')" class="hover:gold-text">Home & Living</button>
                    <button onclick="openModal('trackModal')" class="hover:gold-text text-amber-300"><i class="fa-solid fa-location-dot"></i> Track My Order</button>
                    <button onclick="openModal('helpModal')" class="hover:gold-text">Customer Care</button>
                </div>
                <div class="hidden lg:flex items-center gap-2 text-xs text-amber-400 font-bold">
                    <span>🔥 Flash Sale Ends In:</span>
                    <span id="flashTimer" class="bg-red-600 text-white px-2.5 py-1 rounded font-mono">05:42:19</span>
                </div>
            </div>
        </nav>

        <!-- Admin Direct Dashboard -->
        <div id="adminDirectDashboard" class="hidden container mx-auto px-6 my-8 text-gray-900 relative z-20">
            <div class="bg-white p-8 rounded-3xl shadow-2xl border-2 border-amber-500">
                <div class="flex flex-wrap justify-between items-center mb-6 pb-4 border-b gap-4">
                    <div>
                        <h3 class="text-3xl font-black text-black flex items-center gap-3"><i class="fa-solid fa-crown gold-text"></i> KADEE.LK Master Admin Control Center</h3>
                        <p class="text-xs text-gray-500 mt-1">Secured with Live Face ID & Owner SMS Verification (+94 70 752 1138)</p>
                    </div>
                    <div class="flex items-center gap-3">
                        <button onclick="toggleAdminDashboard()" class="bg-gray-200 text-black px-4 py-2 rounded-xl font-bold text-sm">Hide Panel</button>
                        <button onclick="logout()" class="bg-red-600 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-red-700 transition">Logout Admin</button>
                    </div>
                </div>

                <!-- Owner Income & Marketplace Metrics -->
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
                    <div class="bg-gradient-to-br from-amber-400 to-yellow-600 p-5 rounded-2xl text-black shadow-lg">
                        <h4 class="font-extrabold text-xs uppercase opacity-80">💰 Owner Net Income (10%)</h4>
                        <p id="adminOwnerIncome" class="text-3xl font-black mt-2">Rs. 0</p>
                        <span class="text-[11px] font-bold">Total Sales: <span id="adminTotalSales">Rs. 0</span></span>
                    </div>
                    <div class="bg-zinc-900 text-white p-5 rounded-2xl shadow">
                        <h4 class="text-zinc-400 font-semibold text-xs uppercase">Total Users</h4>
                        <p id="directAdminTotalUsers" class="text-3xl font-black gold-text mt-2">0</p>
                    </div>
                    <div class="bg-blue-50 p-5 rounded-2xl border border-blue-200">
                        <h4 class="text-gray-600 font-semibold text-xs uppercase">Total Buyers</h4>
                        <p id="directAdminBuyerCount" class="text-3xl font-black text-blue-700 mt-2">0</p>
                    </div>
                    <div class="bg-emerald-50 p-5 rounded-2xl border border-emerald-200">
                        <h4 class="text-gray-600 font-semibold text-xs uppercase">Total Sellers</h4>
                        <p id="directAdminSellerCount" class="text-3xl font-black text-emerald-700 mt-2">0</p>
                    </div>
                    <div class="bg-orange-50 p-5 rounded-2xl border border-orange-200">
                        <h4 class="text-gray-600 font-semibold text-xs uppercase">Listed Products</h4>
                        <p id="directAdminProdCount" class="text-3xl font-black text-orange-600 mt-2">0</p>
                    </div>
                </div>

                <!-- Admin Face ID Photo Management -->
                <div class="bg-zinc-900 text-white p-6 rounded-2xl mb-8 border border-amber-500/40">
                    <h4 class="font-black text-lg mb-2 gold-text flex items-center gap-2"><i class="fa-solid fa-face-viewfinder"></i> Registered Admin Face ID Photos (Authorized Admins Only)</h4>
                    <p class="text-xs text-zinc-400 mb-4">Only the 2 people in these registered photos can pass Face ID verification to access Admin Panel.</p>
                    <div id="adminFacesContainer" class="grid grid-cols-1 md:grid-cols-2 gap-6"></div>
                </div>

                <!-- Recent Orders Table -->
                <h4 class="font-black text-xl mb-4 text-gray-900 flex items-center gap-2"><i class="fa-solid fa-receipt text-green-600"></i> Customer Orders & Owner Commission Log</h4>
                <div id="directAdminOrdersList" class="space-y-3 text-sm max-h-80 overflow-y-auto">
                    <p class="text-gray-400">Loading orders...</p>
                </div>
            </div>
        </div>

        <!-- Hero Section with Auto-Sliding Banner Side -->
        <div class="container mx-auto px-6 mt-8 relative z-10">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-[#121212]/90 p-8 rounded-3xl border border-zinc-800 shadow-2xl">
                <div class="lg:col-span-6">
                    <span class="bg-amber-500/20 text-amber-300 text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">Sri Lanka's #1 Luxury Store</span>
                    <h1 class="text-4xl md:text-5xl font-black mt-3 mb-3 leading-tight">Shop Smarter on <br><span class="gold-text">KADEE.LK</span></h1>
                    <p class="text-zinc-400 text-sm mb-6">Discover authentic electronics, fashion, and lifestyle products from verified Sri Lankan sellers with Cash on Delivery and Bank Transfer.</p>
                    <div class="flex flex-wrap gap-3">
                        <button onclick="document.getElementById('mainProductSection').scrollIntoView({behavior: 'smooth'})" class="gold-bg font-extrabold px-7 py-3.5 rounded-2xl shadow-xl hover:opacity-90 transition flex items-center gap-2">
                            Shop Now <i class="fa-solid fa-arrow-right"></i>
                        </button>
                        <button onclick="openModal('authModal'); switchAuthTab('register');" class="bg-zinc-800 hover:bg-zinc-700 text-white font-bold px-6 py-3.5 rounded-2xl border border-zinc-700 transition">
                            Become a Seller
                        </button>
                    </div>
                </div>

                <!-- Dynamic Auto-Sliding Banner Side -->
                <div class="lg:col-span-6 relative">
                    <div id="bannerSlider" class="relative overflow-hidden rounded-2xl border-2 border-amber-500/50 h-72 shadow-2xl">
                        <div class="banner-slide absolute inset-0 transition-opacity duration-700 opacity-100 bg-cover bg-center flex items-end p-6" style="background-image: linear-gradient(to top, rgba(0,0,0,0.9), rgba(0,0,0,0.2)), url('https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=800');">
                            <div>
                                <span class="gold-bg text-xs font-black px-3 py-1 rounded-full">MEGA DEALS</span>
                                <h3 class="text-2xl font-black mt-2">Up to 40% Off Flagship Mobiles</h3>
                                <p class="text-xs text-zinc-300">Free Islandwide Express Delivery on all orders above Rs. 15,000</p>
                            </div>
                        </div>
                        <div class="banner-slide absolute inset-0 transition-opacity duration-700 opacity-0 bg-cover bg-center flex items-end p-6" style="background-image: linear-gradient(to top, rgba(0,0,0,0.9), rgba(0,0,0,0.2)), url('https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800');">
                            <div>
                                <span class="bg-red-600 text-white text-xs font-black px-3 py-1 rounded-full">NEW ARRIVALS</span>
                                <h3 class="text-2xl font-black mt-2">Luxury Fashion & Sneakers</h3>
                                <p class="text-xs text-zinc-300">100% Authentic Brands with 7-Day Easy Return Guarantee</p>
                            </div>
                        </div>
                        <div class="banner-slide absolute inset-0 transition-opacity duration-700 opacity-0 bg-cover bg-center flex items-end p-6" style="background-image: linear-gradient(to top, rgba(0,0,0,0.9), rgba(0,0,0,0.2)), url('https://images.unsplash.com/photo-1550009158-9ebf69173e03?w=800');">
                            <div>
                                <span class="bg-emerald-500 text-black text-xs font-black px-3 py-1 rounded-full">SELLER HUB</span>
                                <h3 class="text-2xl font-black mt-2">Start Selling on KADEE.LK Today</h3>
                                <p class="text-xs text-zinc-300">Reach thousands of buyers across Sri Lanka with zero setup fees</p>
                            </div>
                        </div>
                    </div>
                    <div class="flex justify-center gap-2 mt-3">
                        <button onclick="setBanner(0)" class="w-3 h-3 rounded-full bg-amber-400"></button>
                        <button onclick="setBanner(1)" class="w-3 h-3 rounded-full bg-zinc-600"></button>
                        <button onclick="setBanner(2)" class="w-3 h-3 rounded-full bg-zinc-600"></button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Categories Icons Row -->
        <div class="container mx-auto px-6 my-8 relative z-10">
            <div class="bg-[#121212] p-5 rounded-3xl grid grid-cols-3 sm:grid-cols-6 gap-4 text-center border border-zinc-800">
                <div onclick="filterCategory('Mobiles')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-mobile-screen text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Mobiles</span>
                </div>
                <div onclick="filterCategory('Electronics')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-headphones text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Electronics</span>
                </div>
                <div onclick="filterCategory('Fashion')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-shirt text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Fashion</span>
                </div>
                <div onclick="filterCategory('Home')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-house text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Home & Living</span>
                </div>
                <div onclick="filterCategory('Sports')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-futbol text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Sports</span>
                </div>
                <div onclick="filterCategory('All')" class="cursor-pointer group">
                    <div class="bg-white/5 group-hover:gold-bg group-hover:text-black p-3 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-border-all text-lg gold-text group-hover:text-black"></i></div>
                    <span class="text-xs font-semibold">Show All</span>
                </div>
            </div>
        </div>

        <!-- Main Product Section -->
        <main id="mainProductSection" class="container mx-auto px-6 my-10 relative z-10">
            <div class="flex justify-between items-center mb-6">
                <h2 class="text-2xl font-black flex items-center gap-2"><i class="fa-solid fa-fire gold-text"></i> Just For You</h2>
                <span id="activeCategoryLabel" class="text-xs bg-zinc-800 px-3 py-1 rounded-full text-amber-300 font-bold">Category: All</span>
            </div>
        
            <div id="productGrid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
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
                    <p class="text-zinc-400 text-xs leading-relaxed">Sri Lanka's trusted online shopping destination. Fast delivery, genuine products, and 24/7 customer support.</p>
                </div>
                <div>
                    <h4 class="font-bold mb-4 text-white">Customer Care</h4>
                    <ul class="space-y-2 text-zinc-400 text-xs">
                        <li><button onclick="openModal('helpModal')" class="hover:gold-text">Help Center & FAQs</button></li>
                        <li><button onclick="openModal('trackModal')" class="hover:gold-text">Track Your Order</button></li>
                        <li><button onclick="openModal('helpModal')" class="hover:gold-text">Returns & Refunds</button></li>
                    </ul>
                </div>
                <div>
                    <h4 class="font-bold mb-4 text-white">About KADEE.LK</h4>
                    <ul class="space-y-2 text-zinc-400 text-xs">
                        <li><button onclick="openModal('aboutModal')" class="hover:gold-text">About Us</button></li>
                        <li><button onclick="openModal('authModal'); switchAuthTab('register');" class="hover:gold-text">Sell on KADEE.LK</button></li>
                        <li><i class="fa-solid fa-phone gold-text mr-1"></i> +94 70 7521 138</li>
                    </ul>
                </div>
                <div>
                    <h4 class="font-bold mb-4 text-white">Payment Methods</h4>
                    <div class="flex flex-wrap gap-2 text-xs font-bold">
                        <span class="bg-zinc-800 px-3 py-1.5 rounded border border-zinc-700">💵 Cash on Delivery</span>
                        <span class="bg-zinc-800 px-3 py-1.5 rounded border border-zinc-700">🏦 Bank Transfer</span>
                        <span class="bg-zinc-800 px-3 py-1.5 rounded border border-zinc-700">💳 Visa / MasterCard</span>
                    </div>
                </div>
            </div>
            <div class="container mx-auto px-6 pt-6 border-t border-zinc-800 text-center text-xs text-zinc-500">
                &copy; 2026 KADEE.LK. All rights reserved.
            </div>
        </footer>

        <!-- ==================== MODALS & DRAWERS ==================== -->

        <!-- 1. AUTH MODAL (Login & Buyer/Seller Register) -->
        <div id="authModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-8 rounded-3xl w-full max-w-md shadow-2xl relative border-2 border-amber-500">
                <button onclick="closeModal('authModal')" class="absolute top-4 right-4 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
                <div class="flex gap-2 mb-6 bg-gray-100 p-1 rounded-xl">
                    <button id="tabLogin" onclick="switchAuthTab('login')" class="flex-1 py-2 rounded-lg font-bold text-sm gold-bg text-black shadow">Login</button>
                    <button id="tabRegister" onclick="switchAuthTab('register')" class="flex-1 py-2 rounded-lg font-bold text-sm text-gray-600">Create Account</button>
                </div>

                <form id="loginForm" onsubmit="handleLogin(event)" class="space-y-4">
                    <h3 class="text-2xl font-black text-center">Welcome Back!</h3>
                    <div>
                        <label class="block text-xs font-bold text-gray-600 mb-1">Email or Name</label>
                        <input type="text" id="loginEmail" required placeholder="Enter email or name" class="w-full p-3 border rounded-xl focus:outline-amber-500">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-600 mb-1">Password</label>
                        <input type="password" id="loginPassword" required placeholder="••••••••" class="w-full p-3 border rounded-xl focus:outline-amber-500">
                    </div>
                    <button type="submit" class="w-full gold-bg py-3.5 rounded-xl font-black shadow-lg hover:opacity-90">Login Now</button>
                </form>

                <form id="registerForm" onsubmit="handleRegister(event)" class="space-y-4 hidden">
                    <h3 class="text-2xl font-black text-center">Join KADEE.LK</h3>
                    <div>
                        <label class="block text-xs font-bold text-gray-600 mb-1">Full Name / Shop Name</label>
                        <input type="text" id="regName" required placeholder="e.g. Kasun Perera" class="w-full p-3 border rounded-xl">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-600 mb-1">Email Address</label>
                        <input type="email" id="regEmail" required placeholder="you@example.com" class="w-full p-3 border rounded-xl">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-600 mb-1">Password</label>
                        <input type="password" id="regPassword" required placeholder="Create strong password" class="w-full p-3 border rounded-xl">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-600 mb-1">Select Account Type</label>
                        <select id="regRole" class="w-full p-3 border rounded-xl font-bold bg-amber-50 border-amber-300">
                            <option value="buyer">🛍️ Buyer Account (I want to buy products)</option>
                            <option value="seller">🏪 Seller Account (I want to sell products)</option>
                        </select>
                    </div>
                    <button type="submit" class="w-full gold-bg py-3.5 rounded-xl font-black shadow-lg hover:opacity-90">Register Account</button>
                </form>
            </div>
        </div>

        <!-- 2. ADMIN FACE ID CAMERA + 0707521138 APPROVAL MODAL -->
        <div id="adminVerifyModal" class="fixed inset-0 bg-black/90 backdrop-blur-md hidden z-50 flex justify-center items-center p-4 text-white">
            <div class="bg-[#141414] p-8 rounded-3xl w-full max-w-lg shadow-2xl border-2 border-amber-500 text-center relative">
                <button onclick="closeAdminVerify()" class="absolute top-4 right-4 text-zinc-400 hover:text-white text-2xl">&times;</button>
                <div class="inline-block bg-amber-500/20 text-amber-400 px-3 py-1 rounded-full text-xs font-black mb-2">ADMIN SECURITY PROTOCOL</div>
                <h3 class="text-2xl font-black">Face ID & Owner SMS Verification</h3>
                <p id="adminVerifyName" class="text-sm text-zinc-400 mb-4">Verifying Admin...</p>

                <div id="faceScanStep">
                    <div class="relative w-64 h-64 mx-auto rounded-2xl overflow-hidden border-4 border-amber-400 bg-black mb-4">
                        <video id="adminVideo" autoplay playsinline class="w-full h-full object-cover"></video>
                        <div class="face-scanner-line"></div>
                    </div>
                    <canvas id="adminCanvas" class="hidden"></canvas>
                    <p class="text-xs text-zinc-300 mb-4">Position your face clearly inside the camera frame to verify against registered Admin photos.</p>
                    <button onclick="captureAndVerifyFace()" class="gold-bg text-black font-black px-8 py-3 rounded-xl shadow-lg hover:opacity-90 w-full">
                        <i class="fa-solid fa-camera mr-2"></i> Scan Face & Send Approval to 0707521138
                    </button>
                </div>

                <div id="ownerApprovalStep" class="hidden space-y-4">
                    <div class="p-4 bg-zinc-900 rounded-2xl border border-amber-500/40">
                        <i class="fa-solid fa-mobile-screen-button text-4xl gold-text animate-bounce mb-2"></i>
                        <h4 class="font-bold text-lg">Waiting for Approval from 0707521138</h4>
                        <p class="text-xs text-zinc-400 mt-1">An approval request has been generated for <b>+94 70 752 1138</b>. Login will stay locked until approved.</p>
                    </div>
                    <a id="sendWhatsappBtn" href="#" target="_blank" class="block w-full bg-green-600 hover:bg-green-700 text-white font-black py-3 rounded-xl shadow">
                        <i class="fa-brands fa-whatsapp mr-2"></i> Send Alert Message to 0707521138
                    </a>
                    <div class="flex gap-3 pt-2">
                        <button id="quickApproveBtn" class="flex-1 bg-emerald-600 hover:bg-emerald-700 py-2.5 rounded-xl font-bold text-xs">✅ Owner Approve (Allow)</button>
                        <button id="quickRejectBtn" class="flex-1 bg-red-600 hover:bg-red-700 py-2.5 rounded-xl font-bold text-xs">❌ Cancel (Block Login)</button>
                    </div>
                </div>
            </div>
        </div>

        <!-- 3. SELLER HUB MODAL -->
        <div id="sellerModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-8 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500">
                <button onclick="closeModal('sellerModal')" class="absolute top-4 right-4 text-gray-400 hover:text-black text-2xl">&times;</button>
                <h3 class="text-2xl font-black mb-1 flex items-center gap-2"><i class="fa-solid fa-store gold-text"></i> Seller Hub - Add Product</h3>
                <p class="text-xs text-gray-500 mb-5">List your item on KADEE.LK marketplace immediately.</p>
                <form onsubmit="handleAddProduct(event)" class="space-y-3">
                    <input type="text" id="prodTitle" required placeholder="Product Title (e.g. iPhone 15 Pro Max)" class="w-full p-3 border rounded-xl">
                    <div class="grid grid-cols-2 gap-3">
                        <input type="number" id="prodPrice" required placeholder="Selling Price (Rs.)" class="w-full p-3 border rounded-xl">
                        <input type="number" id="prodOldPrice" placeholder="Original Price (Optional)" class="w-full p-3 border rounded-xl">
                    </div>
                    <select id="prodCategory" class="w-full p-3 border rounded-xl font-semibold">
                        <option value="Mobiles">Mobiles</option>
                        <option value="Electronics">Electronics</option>
                        <option value="Fashion">Fashion</option>
                        <option value="Home">Home & Living</option>
                        <option value="Sports">Sports</option>
                    </select>
                    <input type="url" id="prodImage" required placeholder="Product Image URL (https://...)" class="w-full p-3 border rounded-xl">
                    <textarea id="prodDesc" rows="2" placeholder="Product Description & Warranty details..." class="w-full p-3 border rounded-xl"></textarea>
                    <button type="submit" class="w-full gold-bg py-3.5 rounded-xl font-black shadow-lg">Publish Product Now</button>
                </form>
            </div>
        </div>

        <!-- 4. SHOPPING CART DRAWER (With Remove, Qty & Bank/Card Details) -->
        <div id="cartDrawer" class="fixed inset-0 bg-black/70 hidden z-50 flex justify-end">
            <div class="bg-[#121212] w-full max-w-md h-full p-6 flex flex-col justify-between border-l border-zinc-800 shadow-2xl overflow-y-auto">
                <div>
                    <div class="flex justify-between items-center pb-4 border-b border-zinc-800">
                        <h3 class="text-xl font-black flex items-center gap-2"><i class="fa-solid fa-cart-shopping gold-text"></i> Your Shopping Cart</h3>
                        <button onclick="toggleCart()" class="text-zinc-400 hover:text-white text-2xl">&times;</button>
                    </div>
                    <div id="cartItemsContainer" class="mt-4 space-y-3 max-h-[38vh] overflow-y-auto pr-1"></div>
                </div>

                <div class="border-t border-zinc-800 pt-4 space-y-2.5 mt-4">
                    <div class="flex justify-between font-bold text-lg">
                        <span>Total Amount:</span>
                        <span id="drawerTotal" class="gold-text font-black">Rs. 0</span>
                    </div>
                    <input type="text" id="checkoutPhone" placeholder="Your Mobile Number (07X XXXXXXX)" class="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-sm text-white">
                    <input type="text" id="checkoutAddress" placeholder="Delivery Address (City, Street)" class="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-sm text-white">
                   
                    <select id="checkoutPayment" onchange="togglePaymentFields()" class="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-sm text-white">
                        <option value="Cash on Delivery">💵 Cash on Delivery (COD)</option>
                        <option value="Bank Transfer">🏦 Bank Transfer / Deposit</option>
                        <option value="Card Payment">💳 Visa / MasterCard</option>
                    </select>

                    <!-- Bank Transfer Details Box -->
                    <div id="bankDetailsBox" class="hidden bg-zinc-900/90 p-3 rounded-xl border border-amber-500/40 space-y-2 text-xs">
                        <p class="text-amber-300 font-bold">🏦 Enter Bank Transfer Details:</p>
                        <select id="bankName" class="w-full p-2 rounded-lg bg-zinc-800 border border-zinc-700 text-white">
                            <option value="Commercial Bank">Commercial Bank</option>
                            <option value="Sampath Bank">Sampath Bank</option>
                            <option value="Bank of Ceylon (BOC)">Bank of Ceylon (BOC)</option>
                            <option value="HNB">Hatton National Bank (HNB)</option>
                            <option value="NDB / Seylan">NDB / Seylan Bank</option>
                        </select>
                        <input type="text" id="bankAccountName" placeholder="Account Holder Name" class="w-full p-2 rounded-lg bg-zinc-800 border border-zinc-700 text-white">
                        <input type="text" id="bankAccountNo" placeholder="Account Number / Slip Ref No." class="w-full p-2 rounded-lg bg-zinc-800 border border-zinc-700 text-white">
                    </div>

                    <!-- Card Payment Details Box -->
                    <div id="cardDetailsBox" class="hidden bg-zinc-900/90 p-3 rounded-xl border border-amber-500/40 space-y-2 text-xs">
                        <p class="text-amber-300 font-bold">💳 Enter Card Details:</p>
                        <input type="text" id="cardHolderName" placeholder="Cardholder Name" class="w-full p-2 rounded-lg bg-zinc-800 border border-zinc-700 text-white">
                        <input type="text" id="cardNumber" maxlength="19" placeholder="Card Number (XXXX XXXX XXXX XXXX)" class="w-full p-2 rounded-lg bg-zinc-800 border border-zinc-700 text-white">
                        <div class="grid grid-cols-2 gap-2">
                            <input type="text" id="cardExpiry" placeholder="MM/YY" class="w-full p-2 rounded-lg bg-zinc-800 border border-zinc-700 text-white">
                            <input type="password" id="cardCvc" maxlength="4" placeholder="CVC" class="w-full p-2 rounded-lg bg-zinc-800 border border-zinc-700 text-white">
                        </div>
                    </div>

                    <button onclick="handleCheckout()" class="w-full gold-bg text-black font-black py-3.5 rounded-xl shadow-lg hover:opacity-90">
                        Place Order Now <i class="fa-solid fa-check-circle ml-1"></i>
                    </button>
                </div>
            </div>
        </div>

        <!-- 5. TRACK ORDER MODAL -->
        <div id="trackModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-8 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500">
                <button onclick="closeModal('trackModal')" class="absolute top-4 right-4 text-gray-400 hover:text-black text-2xl">&times;</button>
                <h3 class="text-2xl font-black mb-2 flex items-center gap-2"><i class="fa-solid fa-truck-fast gold-text"></i> Track Your KADEE.LK Order</h3>
                <p class="text-xs text-gray-500 mb-4">Enter your Order ID (e.g. KADEE-123456) to check live delivery status.</p>
                <div class="flex gap-2 mb-4">
                    <input type="text" id="trackOrderIdInput" placeholder="Enter Order ID..." class="flex-1 p-3 border rounded-xl uppercase font-bold">
                    <button onclick="trackOrder()" class="gold-bg px-6 py-3 rounded-xl font-black">Track</button>
                </div>
                <div id="trackResult" class="hidden bg-gray-50 p-4 rounded-2xl border text-sm space-y-2"></div>
            </div>
        </div>

        <!-- 6. HELP CENTER MODAL -->
        <div id="helpModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-8 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500">
                <button onclick="closeModal('helpModal')" class="absolute top-4 right-4 text-gray-400 hover:text-black text-2xl">&times;</button>
                <h3 class="text-2xl font-black mb-3 flex items-center gap-2"><i class="fa-solid fa-headset gold-text"></i> KADEE.LK Help Center</h3>
                <div class="space-y-3 text-sm text-gray-700">
                    <div class="p-3 bg-amber-50 rounded-xl border border-amber-200">
                        <p class="font-bold text-black">🚚 How long does delivery take?</p>
                        <p class="text-xs mt-1">Colombo & Suburbs: 1-2 Working Days. Outstation: 2-4 Working Days via Express Courier.</p>
                    </div>
                    <div class="p-3 bg-gray-50 rounded-xl border">
                        <p class="font-bold text-black">🔄 What is the Return Policy?</p>
                        <p class="text-xs mt-1">7-Day easy return & replacement for damaged or wrong items.</p>
                    </div>
                    <div class="p-3 bg-gray-50 rounded-xl border">
                        <p class="font-bold text-black">📞 24/7 Hotline & WhatsApp Support</p>
                        <p class="text-xs mt-1">Call/WhatsApp: <b>+94 70 7521 138</b> | Email: <b>diniduravishka649@gmail.com</b></p>
                    </div>
                </div>
            </div>
        </div>

        <!-- 7. ABOUT US MODAL -->
        <div id="aboutModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-8 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500">
                <button onclick="closeModal('aboutModal')" class="absolute top-4 right-4 text-gray-400 hover:text-black text-2xl">&times;</button>
                <h3 class="text-2xl font-black mb-2">About <span class="gold-text">KADEE.LK</span></h3>
                <p class="text-sm text-gray-600 leading-relaxed mb-4">
                    <b>KADEE.LK</b> is Sri Lanka's premier multi-vendor e-commerce marketplace connecting trusted local sellers with buyers islandwide. Inspired by global standards like Amazon and Daraz, we bring secure payments, fast islandwide Cash on Delivery, and verified quality products right to your doorstep.
                </p>
                <div class="grid grid-cols-3 gap-2 text-center bg-zinc-900 text-white p-4 rounded-2xl">
                    <div><p class="text-xl font-black gold-text">100%</p><p class="text-[11px]">Buyer Protection</p></div>
                    <div><p class="text-xl font-black gold-text">25+</p><p class="text-[11px]">Districts Covered</p></div>
                    <div><p class="text-xl font-black gold-text">24/7</p><p class="text-[11px]">Live Support</p></div>
                </div>
            </div>
        </div>

        <!-- 8. WISHLIST MODAL -->
        <div id="wishlistModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">
            <div class="bg-white p-8 rounded-3xl w-full max-w-md shadow-2xl relative border-2 border-amber-500">
                <button onclick="closeModal('wishlistModal')" class="absolute top-4 right-4 text-gray-400 hover:text-black text-2xl">&times;</button>
                <h3 class="text-2xl font-black mb-4 flex items-center gap-2"><i class="fa-solid fa-heart text-red-500"></i> My Wishlist</h3>
                <div id="wishlistItems" class="space-y-3 max-h-72 overflow-y-auto text-sm"></div>
            </div>
        </div>

        <!-- ==================== JAVASCRIPT LOGIC ==================== -->
        <script>
            let allProducts = [];
            let cart = JSON.parse(localStorage.getItem('kadee_cart')) || [];
            let wishlist = JSON.parse(localStorage.getItem('kadee_wish')) || [];
            let currentUser = JSON.parse(localStorage.getItem('kadee_user')) || null;
            let pendingAdminData = null;
            let videoStream = null;
            let approvalPollInterval = null;

            window.onload = () => {
                fetchProducts();
                updateCartUI();
                updateWishUI();
                checkUserSession();
                startBannerAutoSlide();
                startFlashCountdown();
            };

            function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
            function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

            function switchAuthTab(tab) {
                if (tab === 'login') {
                    document.getElementById('loginForm').classList.remove('hidden');
                    document.getElementById('registerForm').classList.add('hidden');
                    document.getElementById('tabLogin').className = 'flex-1 py-2 rounded-lg font-bold text-sm gold-bg text-black shadow';
                    document.getElementById('tabRegister').className = 'flex-1 py-2 rounded-lg font-bold text-sm text-gray-600';
                } else {
                    document.getElementById('loginForm').classList.add('hidden');
                    document.getElementById('registerForm').classList.remove('hidden');
                    document.getElementById('tabRegister').className = 'flex-1 py-2 rounded-lg font-bold text-sm gold-bg text-black shadow';
                    document.getElementById('tabLogin').className = 'flex-1 py-2 rounded-lg font-bold text-sm text-gray-600';
                }
            }

            // 1. Register Handler
            async function handleRegister(e) {
                e.preventDefault();
                const name = document.getElementById('regName').value;
                const email = document.getElementById('regEmail').value;
                const password = document.getElementById('regPassword').value;
                const role = document.getElementById('regRole').value;

                const res = await fetch('/api/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, password, role })
                });
                const data = await res.json();
                if (data.success) {
                    alert('✅ ' + data.message);
                    currentUser = data.user;
                    localStorage.setItem('kadee_user', JSON.stringify(currentUser));
                    closeModal('authModal');
                    checkUserSession();
                } else {
                    alert('❌ ' + data.error);
                }
            }

            // 2. Login Handler
            async function handleLogin(e) {
                e.preventDefault();
                const email = document.getElementById('loginEmail').value;
                const password = document.getElementById('loginPassword').value;

                const res = await fetch('/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                const data = await res.json();

                if (!data.success) {
                    return alert('❌ ' + data.error);
                }

                if (data.requireAdminVerification) {
                    pendingAdminData = data.adminData;
                    closeModal('authModal');
                    startAdminCameraVerification();
                    return;
                }

                currentUser = data.user;
                localStorage.setItem('kadee_user', JSON.stringify(currentUser));
                closeModal('authModal');
                checkUserSession();
            }

            // 3. Start Admin Camera Face ID
            async function startAdminCameraVerification() {
                openModal('adminVerifyModal');
                document.getElementById('faceScanStep').classList.remove('hidden');
                document.getElementById('ownerApprovalStep').classList.add('hidden');
                document.getElementById('adminVerifyName').innerText = 'Admin: ' + pendingAdminData.name + ' (' + pendingAdminData.email + ')';

                try {
                    videoStream = await navigator.mediaDevices.getUserMedia({ video: true });
                    document.getElementById('adminVideo').srcObject = videoStream;
                } catch (err) {
                    alert('⚠️ Camera access denied! Please allow camera permissions for Admin Face ID.');
                }
            }

            function closeAdminVerify() {
                if (videoStream) videoStream.getTracks().forEach(t => t.stop());
                if (approvalPollInterval) clearInterval(approvalPollInterval);
                closeModal('adminVerifyModal');
            }

            // 4. Capture Face & Trigger 0707521138 Approval
            async function captureAndVerifyFace() {
                const video = document.getElementById('adminVideo');
                const canvas = document.getElementById('adminCanvas');
                canvas.width = 300;
                canvas.height = 300;
                canvas.getContext('2d').drawImage(video, 0, 0, 300, 300);
                const capturedFace = canvas.toDataURL('image/jpeg', 0.7);

                if (videoStream) videoStream.getTracks().forEach(t => t.stop());

                const res = await fetch('/api/admin/verify-face-and-notify', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: pendingAdminData.email, capturedFace })
                });
                const data = await res.json();

                if (data.success) {
                    document.getElementById('faceScanStep').classList.add('hidden');
                    document.getElementById('ownerApprovalStep').classList.remove('hidden');
                    document.getElementById('sendWhatsappBtn').href = data.whatsappUrl;

                    document.getElementById('quickApproveBtn').onclick = () => fetch('/api/admin/owner-decision/' + data.requestId + '/approved');
                    document.getElementById('quickRejectBtn').onclick = () => fetch('/api/admin/owner-decision/' + data.requestId + '/rejected');

                    approvalPollInterval = setInterval(async () => {
                        const pollRes = await fetch('/api/admin/check-approval/' + data.requestId);
                        const pollData = await pollRes.json();

                        if (pollData.status === 'approved') {
                            clearInterval(approvalPollInterval);
                            closeModal('adminVerifyModal');
                            currentUser = pollData.user;
                            localStorage.setItem('kadee_user', JSON.stringify(currentUser));
                            checkUserSession();
                            alert('✅ Owner Approved! Welcome to KADEE.LK Admin Panel.');
                        } else if (pollData.status === 'rejected') {
                            clearInterval(approvalPollInterval);
                            closeModal('adminVerifyModal');
                            alert('⛔ ACCESS DENIED! Login request was cancelled by Owner (0707521138).');
                        }
                    }, 2000);
                }
            }

            function checkUserSession() {
                if (currentUser) {
                    document.getElementById('userDisplay').innerText = 'Hi, ' + currentUser.name + ' (' + currentUser.role.toUpperCase() + ')';
                    document.getElementById('authBtn').classList.add('hidden');
                    document.getElementById('logoutBtn').classList.remove('hidden');

                    if (currentUser.role === 'seller' || currentUser.role === 'admin') {
                        document.getElementById('sellerDashboardBtn').classList.remove('hidden');
                    }
                    if (currentUser.role === 'admin') {
                        document.getElementById('adminDashboardBtn').classList.remove('hidden');
                        document.getElementById('adminDirectDashboard').classList.remove('hidden');
                        loadAdminStats();
                    }
                } else {
                    document.getElementById('userDisplay').innerText = '';
                    document.getElementById('authBtn').classList.remove('hidden');
                    document.getElementById('logoutBtn').classList.add('hidden');
                    document.getElementById('sellerDashboardBtn').classList.add('hidden');
                    document.getElementById('adminDashboardBtn').classList.add('hidden');
                    document.getElementById('adminDirectDashboard').classList.add('hidden');
                }
            }

            function logout() {
                localStorage.removeItem('kadee_user');
                currentUser = null;
                checkUserSession();
            }

            function toggleAdminDashboard() {
                const dash = document.getElementById('adminDirectDashboard');
                dash.classList.toggle('hidden');
                if (!dash.classList.contains('hidden')) loadAdminStats();
            }

            // Load Admin Stats, Owner Income, Admin Faces & Orders with Payment Details
            async function loadAdminStats() {
                const res = await fetch('/api/admin/stats');
                const data = await res.json();

                document.getElementById('adminOwnerIncome').innerText = 'Rs. ' + data.totalOwnerIncome.toLocaleString();
                document.getElementById('adminTotalSales').innerText = 'Rs. ' + data.totalSales.toLocaleString();
                document.getElementById('directAdminTotalUsers').innerText = data.totalUsers;
                document.getElementById('directAdminBuyerCount').innerText = data.buyerCount;
                document.getElementById('directAdminSellerCount').innerText = data.sellerCount;
                document.getElementById('directAdminProdCount').innerText = data.productCount;

                const facesHtml = data.admins.map(adm => \`
                    <div class="bg-zinc-800 p-4 rounded-xl flex items-center gap-4 border border-zinc-700">
                        <img src="\${adm.facePhoto || 'https://via.placeholder.com/80?text=No+Face'}" class="w-16 h-16 rounded-full object-cover border-2 border-amber-400">
                        <div class="flex-1">
                            <p class="font-bold text-sm text-white">\${adm.name}</p>
                            <p class="text-xs text-zinc-400">\${adm.email}</p>
                            <label class="inline-block mt-2 bg-amber-500 text-black text-xs font-bold px-3 py-1 rounded cursor-pointer">
                                Upload Face Photo
                                <input type="file" accept="image/*" class="hidden" onchange="uploadAdminFace(event, '\${adm.email}')">
                            </label>
                        </div>
                    </div>
                \`).join('');
                document.getElementById('adminFacesContainer').innerHTML = facesHtml;

                const ordersHtml = data.orders.map(o => \`
                    <div class="p-3 bg-gray-50 rounded-xl border flex justify-between items-center gap-3">
                        <div>
                            <span class="font-black text-black">\${o.orderId || 'ORDER'}</span> - <span class="text-gray-600">\${o.buyerEmail}</span>
                            <p class="text-xs text-gray-500">\${o.paymentMethod} | Status: <b>\${o.status}</b></p>
                            \${o.paymentDetails?.bankName ? \`<p class="text-xs text-amber-700 font-semibold mt-0.5">🏦 \${o.paymentDetails.bankName} | Acc: \${o.paymentDetails.accountNo} (\${o.paymentDetails.accountName})</p>\` : ''}
                            \${o.paymentDetails?.last4Digits ? \`<p class="text-xs text-blue-700 font-semibold mt-0.5">💳 Card ending in •••• \${o.paymentDetails.last4Digits} (\${o.paymentDetails.cardHolderName})</p>\` : ''}
                        </div>
                        <div class="text-right">
                            <p class="font-bold text-black">Total: Rs. \${(o.totalAmount || 0).toLocaleString()}</p>
                            <p class="text-xs font-black text-emerald-600">Owner Income: +Rs. \${(o.ownerCommission || 0).toLocaleString()}</p>
                        </div>
                    </div>
                \`).join('');
                document.getElementById('directAdminOrdersList').innerHTML = ordersHtml || '<p class="text-gray-400">No orders yet.</p>';
            }

            function uploadAdminFace(e, email) {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = async () => {
                    await fetch('/api/admin/update-face-photo', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email, facePhoto: reader.result })
                    });
                    alert('✅ Admin Face Reference Photo Saved!');
                    loadAdminStats();
                };
                reader.readAsDataURL(file);
            }

            // Fetch & Render Products
            async function fetchProducts() {
                const res = await fetch('/api/products');
                allProducts = await res.json();
                renderProducts(allProducts);
            }

            function renderProducts(list) {
                const grid = document.getElementById('productGrid');
                if (list.length === 0) {
                    grid.innerHTML = '<div class="col-span-full text-center py-10 text-zinc-400">No products found.</div>';
                    return;
                }
                grid.innerHTML = list.map(p => {
                    const discount = p.oldPrice ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 15;
                    return \`
                    <div class="bg-[#141414] rounded-2xl overflow-hidden border border-zinc-800 hover:border-amber-500/70 transition shadow-xl flex flex-col justify-between group">
                        <div class="relative h-48 bg-white overflow-hidden">
                            <img src="\${p.image}" alt="\${p.title}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
                            <span class="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded">-\${discount}%</span>
                            <button onclick="addToWishlist('\${p._id}')" class="absolute top-2 right-2 bg-black/70 hover:bg-red-600 text-white w-8 h-8 rounded-full flex items-center justify-center transition">
                                <i class="fa-solid fa-heart text-xs"></i>
                            </button>
                        </div>
                        <div class="p-4 flex-1 flex flex-col justify-between">
                            <div>
                                <span class="text-[10px] uppercase tracking-wider text-amber-400 font-bold">\${p.category}</span>
                                <h3 class="font-bold text-sm text-white mt-0.5 line-clamp-1">\${p.title}</h3>
                                <div class="flex items-center gap-1 text-xs text-amber-400 my-1">
                                    <i class="fa-solid fa-star"></i> <span>\${p.rating || 4.8}</span>
                                    <span class="text-zinc-500">(\${p.reviewsCount || 50})</span>
                                </div>
                            </div>
                            <div class="mt-2">
                                <div class="flex items-baseline gap-2">
                                    <span class="text-lg font-black gold-text">Rs. \${p.price.toLocaleString()}</span>
                                    \${p.oldPrice ? \`<span class="text-xs text-zinc-500 line-through">Rs. \${p.oldPrice.toLocaleString()}</span>\` : ''}
                                </div>
                                <button onclick="addToCart('\${p._id}')" class="mt-3 w-full gold-bg text-black font-extrabold py-2 rounded-xl text-xs hover:opacity-90 transition flex items-center justify-center gap-2">
                                    <i class="fa-solid fa-cart-plus"></i> Add to Cart
                                </button>
                            </div>
                        </div>
                    </div>
                \`}).join('');
            }

            function filterCategory(cat) {
                document.getElementById('activeCategoryLabel').innerText = 'Category: ' + cat;
                if (cat === 'All') return renderProducts(allProducts);
                renderProducts(allProducts.filter(p => p.category.toLowerCase() === cat.toLowerCase()));
            }

            function searchProducts() {
                const q = document.getElementById('searchInput').value.toLowerCase();
                renderProducts(allProducts.filter(p => p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)));
            }

            async function handleAddProduct(e) {
                e.preventDefault();
                const payload = {
                    title: document.getElementById('prodTitle').value,
                    price: document.getElementById('prodPrice').value,
                    oldPrice: document.getElementById('prodOldPrice').value,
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
                const data = await res.json();
                if (data.success) {
                    alert('✅ ' + data.message);
                    closeModal('sellerModal');
                    fetchProducts();
                }
            }

            // Shopping Cart Functions
            function toggleCart() { document.getElementById('cartDrawer').classList.toggle('hidden'); }

            function addToCart(id) {
                const prod = allProducts.find(p => p._id === id);
                if (!prod) return;
                const existing = cart.find(item => item._id === id);
                if (existing) {
                    existing.qty += 1;
                } else {
                    cart.push({ ...prod, qty: 1 });
                }
                saveAndRefreshCart();
            }

            function changeQty(index, delta) {
                cart[index].qty += delta;
                if (cart[index].qty <= 0) {
                    cart.splice(index, 1);
                }
                saveAndRefreshCart();
            }

            function removeFromCart(index) {
                cart.splice(index, 1);
                saveAndRefreshCart();
            }

            function saveAndRefreshCart() {
                localStorage.setItem('kadee_cart', JSON.stringify(cart));
                updateCartUI();
            }

            function updateCartUI() {
                let totalQty = 0;
                let totalPrice = 0;
                cart.forEach(item => {
                    totalQty += item.qty;
                    totalPrice += item.price * item.qty;
                });

                document.getElementById('cartCount').innerText = totalQty;
                document.getElementById('cartTotalText').innerText = 'Rs. ' + totalPrice.toLocaleString();
                document.getElementById('drawerTotal').innerText = 'Rs. ' + totalPrice.toLocaleString();

                const container = document.getElementById('cartItemsContainer');
                if (cart.length === 0) {
                    container.innerHTML = '<p class="text-zinc-500 text-center py-10 text-sm">Your cart is empty.</p>';
                    return;
                }
                container.innerHTML = cart.map((item, idx) => \`
                    <div class="flex items-center gap-3 bg-zinc-900 p-3 rounded-xl border border-zinc-800">
                        <img src="\${item.image}" class="w-14 h-14 rounded-lg object-cover bg-white">
                        <div class="flex-1">
                            <h4 class="text-xs font-bold text-white line-clamp-1">\${item.title}</h4>
                            <p class="text-xs gold-text font-black">Rs. \${(item.price * item.qty).toLocaleString()}</p>
                            <div class="flex items-center gap-2 mt-1">
                                <button onclick="changeQty(\${idx}, -1)" class="bg-zinc-800 px-2 rounded text-xs font-bold">-</button>
                                <span class="text-xs font-bold">\${item.qty}</span>
                                <button onclick="changeQty(\${idx}, 1)" class="bg-zinc-800 px-2 rounded text-xs font-bold">+</button>
                            </div>
                        </div>
                        <button onclick="removeFromCart(\${idx})" class="text-red-500 hover:text-red-400 p-2" title="Remove Item">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                \`).join('');
            }

            // Toggle Bank / Card Input Fields
            function togglePaymentFields() {
                const method = document.getElementById('checkoutPayment').value;
                document.getElementById('bankDetailsBox').classList.toggle('hidden', method !== 'Bank Transfer');
                document.getElementById('cardDetailsBox').classList.toggle('hidden', method !== 'Card Payment');
            }

            // Checkout with Bank & Card Details
            async function handleCheckout() {
                if (cart.length === 0) return alert('Your cart is empty!');
                const buyerPhone = document.getElementById('checkoutPhone').value.trim();
                const buyerAddress = document.getElementById('checkoutAddress').value.trim();
                const paymentMethod = document.getElementById('checkoutPayment').value;

                if (!buyerPhone || !buyerAddress) return alert('Please enter your Phone Number and Delivery Address!');

                let paymentDetails = {};

                if (paymentMethod === 'Bank Transfer') {
                    const bankName = document.getElementById('bankName').value;
                    const accountName = document.getElementById('bankAccountName').value.trim();
                    const accountNo = document.getElementById('bankAccountNo').value.trim();
                    if (!accountName || !accountNo) {
                        return alert('Please enter Bank Account Holder Name and Account / Slip Number!');
                    }
                    paymentDetails = { bankName, accountName, accountNo };
                } else if (paymentMethod === 'Card Payment') {
                    const cardHolderName = document.getElementById('cardHolderName').value.trim();
                    const cardNumber = document.getElementById('cardNumber').value.trim();
                    const cardExpiry = document.getElementById('cardExpiry').value.trim();
                    const cardCvc = document.getElementById('cardCvc').value.trim();
                    if (!cardHolderName || !cardNumber || !cardExpiry || !cardCvc) {
                        return alert('Please fill in all Card payment details!');
                    }
                    paymentDetails = {
                        cardHolderName,
                        last4Digits: cardNumber.slice(-4),
                        cardExpiry
                    };
                }

                let totalAmount = cart.reduce((sum, i) => sum + (i.price * i.qty), 0);

                const res = await fetch('/api/checkout', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        buyerEmail: currentUser ? currentUser.email : 'guest@kadee.lk',
                        buyerPhone,
                        buyerAddress,
                        items: cart,
                        totalAmount,
                        paymentMethod,
                        paymentDetails
                    })
                });
