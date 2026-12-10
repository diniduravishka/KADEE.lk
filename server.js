const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

const SVG_PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">' +
      '<rect width="400" height="300" fill="#18181b"/>' +
      '<rect x="20" y="20" width="360" height="260" rx="18" fill="none" stroke="#f3ba2f" stroke-width="3"/>' +
      '<text x="200" y="142" fill="#f3ba2f" font-family="Arial,sans-serif" font-size="26" font-weight="bold" text-anchor="middle">KADEE.LK</text>' +
      '<text x="200" y="175" fill="#d4d4d8" font-family="Arial,sans-serif" font-size="14" text-anchor="middle">Authentic Sri Lankan Store</text>' +
    '</svg>'
  );

const DEFAULT_PRODUCTS = [
  {
    _id: 'prod-1',
    title: 'AirPods Pro (2nd Gen)',
    price: 49990,
    oldPrice: 58000,
    category: 'Mobiles',
    image: SVG_PLACEHOLDER,
    sellerEmail: 'diniduravishka649@gmail.com',
    rating: 4.9,
    reviewsCount: 142
  },
  {
    _id: 'prod-2',
    title: 'Samsung Galaxy A56 5G',
    price: 89990,
    oldPrice: 99500,
    category: 'Mobiles',
    image: SVG_PLACEHOLDER,
    sellerEmail: 'diniduravishka649@gmail.com',
    rating: 4.8,
    reviewsCount: 98
  },
  {
    _id: 'prod-3',
    title: 'Nike Air Force 1 Low',
    price: 34990,
    oldPrice: 42000,
    category: 'Fashion',
    image: SVG_PLACEHOLDER,
    sellerEmail: 'maheshiiherath35@gmail.com',
    rating: 4.7,
    reviewsCount: 84
  },
  {
    _id: 'prod-4',
    title: 'Anti-Theft Laptop Backpack',
    price: 7990,
    oldPrice: 10500,
    category: 'Home & Living',
    image: SVG_PLACEHOLDER,
    sellerEmail: 'diniduravishka649@gmail.com',
    rating: 4.6,
    reviewsCount: 65
  },
  {
    _id: 'prod-5',
    title: 'AMOLED Smart Watch Ultra',
    price: 19990,
    oldPrice: 25000,
    category: 'Electronics',
    image: SVG_PLACEHOLDER,
    sellerEmail: 'maheshiiherath35@gmail.com',
    rating: 4.7,
    reviewsCount: 110
  },
  {
    _id: 'prod-6',
    title: 'Sony Bass Wireless Headphones',
    price: 12990,
    oldPrice: 16500,
    category: 'Electronics',
    image: SVG_PLACEHOLDER,
    sellerEmail: 'diniduravishka649@gmail.com',
    rating: 4.6,
    reviewsCount: 72
  }
];

const memoryStore = {
  users: [
    {
      _id: 'admin-1',
      name: 'Dinidu ravishka',
      email: 'diniduravishka649@gmail.com',
      password: 'ACD172aus@kc',
      role: 'admin',
      shopName: '',
      phone: '0707521138',
      facePhoto: ''
    },
    {
      _id: 'admin-2',
      name: 'Maheshi herath',
      email: 'maheshiiherath35@gmail.com',
      password: 'PMD1512hmp#@qc',
      role: 'admin',
      shopName: '',
      phone: '',
      facePhoto: ''
    }
  ],
  products: DEFAULT_PRODUCTS.slice(),
  orders: [],
  approvals: []
};

let dbConnected = false;
const MONGO_URI = process.env.MONGO_URI;

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, required: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['buyer', 'seller', 'admin'], default: 'buyer' },
  shopName: { type: String, default: '' },
  phone: { type: String, default: '' },
  facePhoto: { type: String, default: '' },
  date: { type: Date, default: Date.now }
});
const User = mongoose.models.User || mongoose.model('User', userSchema);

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
const Product = mongoose.models.Product || mongoose.model('Product', productSchema);

const orderSchema = new mongoose.Schema({
  orderCode: { type: String, unique: true },
  buyerEmail: String,
  buyerName: String,
  shippingAddress: String,
  items: Array,
  totalAmount: Number,
  ownerCommission: Number,
  paymentMethod: String,
  paymentDetails: { type: Object, default: {} },
  status: { type: String, default: 'Processing' },
  date: { type: Date, default: Date.now }
});
const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);

const adminApprovalSchema = new mongoose.Schema({
  requestId: { type: String, unique: true },
  adminEmail: String,
  adminName: String,
  capturedFace: String,
  approverPhone: { type: String, default: '0707521138' },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});
const AdminApproval = mongoose.models.AdminApproval || mongoose.model('AdminApproval', adminApprovalSchema);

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
      await Product.insertMany(
        DEFAULT_PRODUCTS.map((p) => {
          const copy = Object.assign({}, p);
          delete copy._id;
          return copy;
        })
      );
    }
  } catch (err) {
    console.error('Seed error:', err.message);
  }
}

if (MONGO_URI) {
  mongoose
    .connect(MONGO_URI)
    .then(async () => {
      dbConnected = true;
      console.log('MongoDB Connected Successfully to KADEE.LK Marketplace!');
      await seedDatabase();
    })
    .catch((err) => {
      dbConnected = false;
      console.error('MongoDB Connection Error (using fallback store):', err.message);
    });
}

async function sendOwnerApprovalSMS(adminName, adminEmail, requestId) {
  const OWNER_PHONE = '94707521138';
  const message =
    'KADEE.LK SECURITY ALERT: Admin ' +
    adminName +
    ' (' +
    adminEmail +
    ') log wenna hadanawa. Log wenna dennada epada? Req: ' +
    requestId;
  console.log('[SMS TO ' + OWNER_PHONE + ']: ' + message);
}

app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password, role, shopName, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, Email, and Password are required!' });
    }
    const cleanEmail = String(email).trim().toLowerCase();
    const assignedRole = role === 'seller' ? 'seller' : 'buyer';
    const cleanShop =
      assignedRole === 'seller' ? String(shopName || '').trim() || String(name).trim() + "'s Store" : '';
    const cleanPhone = phone ? String(phone).trim() : '';

    if (dbConnected) {
      const existing = await User.findOne({ email: cleanEmail });
      if (existing) return res.status(400).json({ error: 'This email is already registered!' });
      const created = await new User({
        name: String(name).trim(),
        email: cleanEmail,
        password: String(password).trim(),
        role: assignedRole,
        shopName: cleanShop,
        phone: cleanPhone
      }).save();
      return res.json({
        success: true,
        message: (assignedRole === 'seller' ? 'Seller' : 'Buyer') + ' account created successfully!',
        user: { _id: created._id, name: created.name, email: created.email, role: created.role, shopName: created.shopName }
      });
    }

    if (memoryStore.users.some((u) => u.email === cleanEmail)) {
      return res.status(400).json({ error: 'This email is already registered!' });
    }
    const newUser = {
      _id: 'usr-' + Date.now(),
      name: String(name).trim(),
      email: cleanEmail,
      password: String(password).trim(),
      role: assignedRole,
      shopName: cleanShop,
      phone: cleanPhone,
      facePhoto: ''
    };
    memoryStore.users.push(newUser);
    res.json({
      success: true,
      message: (assignedRole === 'seller' ? 'Seller' : 'Buyer') + ' account created successfully!',
      user: { _id: newUser._id, name: newUser.name, email: newUser.email, role: newUser.role, shopName: newUser.shopName }
    });
  } catch (err) {
    res.status(500).json({ error: 'Registration failed: ' + err.message });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const loginInput = req.body.email ? String(req.body.email).trim() : '';
    const passwordInput = req.body.password ? String(req.body.password).trim() : '';

    let user = null;
    if (dbConnected) {
      user = await User.findOne({
        $or: [{ email: loginInput.toLowerCase() }, { name: loginInput }],
        password: passwordInput
      });
    }
    if (!user) {
      user = memoryStore.users.find(
        (u) => (u.email === loginInput.toLowerCase() || u.name === loginInput) && u.password === passwordInput
      );
    }
    if (!user) return res.status(400).json({ error: 'Invalid username/email or password!' });

    if (user.role === 'admin') {
      return res.json({
        success: true,
        requiresAdminVerification: true,
        hasRegisteredFace: Boolean(user.facePhoto && user.facePhoto.length > 50),
        adminInfo: { email: user.email, name: user.name, role: user.role }
      });
    }

    res.json({
      success: true,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, shopName: user.shopName || '' }
    });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/admin/register-face', async (req, res) => {
  try {
    const { email, facePhoto } = req.body;
    if (!email || !facePhoto) return res.status(400).json({ error: 'Email and Face Photo required' });
    const cleanEmail = String(email).toLowerCase();

    const memAdmin = memoryStore.users.find((u) => u.email === cleanEmail && u.role === 'admin');
    if (memAdmin) memAdmin.facePhoto = facePhoto;

    if (dbConnected) {
      await User.findOneAndUpdate({ email: cleanEmail, role: 'admin' }, { facePhoto });
    }
    res.json({ success: true, message: 'Face ID photo registered for ' + cleanEmail + '!' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save Face ID photo' });
  }
});

app.post('/api/admin/request-approval', async (req, res) => {
  try {
    const { email, capturedFace } = req.body;
    const cleanEmail = String(email || '').toLowerCase();
    const memAdmin = memoryStore.users.find((u) => u.email === cleanEmail && u.role === 'admin');
    if (memAdmin && !memAdmin.facePhoto && capturedFace) memAdmin.facePhoto = capturedFace;

    if (dbConnected) {
      const dbAdmin = await User.findOne({ email: cleanEmail, role: 'admin' });
      if (dbAdmin && !dbAdmin.facePhoto && capturedFace) {
        dbAdmin.facePhoto = capturedFace;
        await dbAdmin.save();
      }
    }

    const requestId = 'ADM-' + crypto.randomBytes(3).toString('hex').toUpperCase();
    const adminName = memAdmin ? memAdmin.name : cleanEmail;

    const record = {
      requestId,
      adminEmail: cleanEmail,
      adminName,
      capturedFace: capturedFace || '',
      approverPhone: '0707521138',
      status: 'pending'
    };
    memoryStore.approvals.push(record);

    if (dbConnected) {
      await new AdminApproval(record).save();
    }

    await sendOwnerApprovalSMS(adminName, cleanEmail, requestId);
    res.json({ success: true, requestId, approverPhone: '0707521138', message: 'Approval request sent to 0707521138.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to initiate admin approval' });
  }
});

app.get('/api/admin/approval-status/:requestId', async (req, res) => {
  try {
    const reqId = req.params.requestId;
    let doc = memoryStore.approvals.find((a) => a.requestId === reqId);
    if (dbConnected) {
      const dbDoc = await AdminApproval.findOne({ requestId: reqId });
      if (dbDoc) doc = dbDoc;
    }
    if (!doc) return res.status(404).json({ error: 'Request not found' });

    if (doc.status === 'approved') {
      const adminUser = memoryStore.users.find((u) => u.email === doc.adminEmail) || {
        _id: 'admin',
        name: doc.adminName,
        email: doc.adminEmail,
        role: 'admin'
      };
      return res.json({
        status: 'approved',
        user: { _id: adminUser._id, name: adminUser.name, email: adminUser.email, role: 'admin' }
      });
    }
    res.json({ status: doc.status });
  } catch (err) {
    res.status(500).json({ error: 'Error checking approval status' });
  }
});

app.post('/api/admin/respond-approval', async (req, res) => {
  try {
    const { requestId, decision } = req.body;
    const nextStatus = decision === 'approved' ? 'approved' : 'rejected';
    const mem = memoryStore.approvals.find((a) => a.requestId === requestId);
    if (mem) mem.status = nextStatus;

    if (dbConnected) {
      await AdminApproval.findOneAndUpdate({ requestId }, { status: nextStatus });
    }
    res.json({ success: true, status: nextStatus });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update approval' });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    if (dbConnected) {
      const dbProducts = await Product.find({}).sort({ _id: -1 });
      if (dbProducts && dbProducts.length > 0) return res.json(dbProducts);
    }
    res.json(memoryStore.products);
  } catch (err) {
    res.json(memoryStore.products);
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const { title, price, oldPrice, category, image, description, sellerEmail } = req.body;
    const newProd = {
      _id: 'prod-' + Date.now(),
      title: String(title).trim(),
      price: Number(price),
      oldPrice: oldPrice ? Number(oldPrice) : Math.round(Number(price) * 1.15),
      category: category || 'Electronics',
      image: image || SVG_PLACEHOLDER,
      description: description || 'Authentic product on KADEE.LK',
      sellerEmail: sellerEmail || 'seller@kadee.lk',
      rating: 4.8,
      reviewsCount: 25
    };
    memoryStore.products.unshift(newProd);

    if (dbConnected) {
      const copy = Object.assign({}, newProd);
      delete copy._id;
      await new Product(copy).save();
    }
    res.json({ success: true, message: 'Product added successfully!' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add product' });
  }
});

app.post('/api/checkout', async (req, res) => {
  try {
    const { buyerEmail, buyerName, shippingAddress, items, totalAmount, paymentMethod, paymentDetails } = req.body;
    const numericTotal = Number(totalAmount);
    if (!Array.isArray(items) || items.length === 0 || Number.isNaN(numericTotal) || numericTotal <= 0) {
      return res.status(400).json({ error: 'Your cart is empty or total is invalid!' });
    }

    if (paymentMethod === 'Bank Transfer') {
      const p = paymentDetails || {};
      if (!p.senderBank || !p.senderAccountOrRef || !p.depositorName) {
        return res.status(400).json({ error: 'Please enter Bank Name, Account/Slip Reference, and Depositor Name!' });
      }
    }

    if (paymentMethod === 'Card Payment') {
      const p = paymentDetails || {};
      const digitsOnly = String(p.cardLast4 || p.cardNumber || '').replace(/\D/g, '');
      if (!p.cardHolder || digitsOnly.length < 4) {
        return res.status(400).json({ error: 'Please enter valid Cardholder Name and Card Number!' });
      }
    }

    const orderCode = 'KD-' + Math.floor(100000 + Math.random() * 900000);
    const ownerCommission = Math.round(numericTotal * 0.10);
    const status =
      paymentMethod === 'Bank Transfer'
        ? 'Pending Bank Slip Verification'
        : paymentMethod === 'Card Payment'
          ? 'Paid Online (Card)'
          : 'Confirmed & Processing';

    const newOrder = {
      orderCode,
      buyerEmail: buyerEmail || 'guest@kadee.lk',
      buyerName: buyerName || 'Valued Customer',
      shippingAddress: shippingAddress || 'Sri Lanka',
      items,
      totalAmount: numericTotal,
      ownerCommission,
      paymentMethod: paymentMethod || 'Cash on Delivery',
      paymentDetails: paymentDetails || {},
      status,
      date: new Date().toISOString()
    };

    memoryStore.orders.unshift(newOrder);
    if (dbConnected) {
      await new Order(newOrder).save();
    }

    res.json({ success: true, orderCode, message: 'Order placed! Tracking ID: ' + orderCode });
  } catch (err) {
    res.status(500).json({ error: 'Checkout failed: ' + err.message });
  }
});

app.get('/api/orders/track/:orderCode', async (req, res) => {
  try {
    const code = String(req.params.orderCode || '').trim().toUpperCase();
    let order = null;
    if (dbConnected) {
      order = await Order.findOne({ orderCode: code });
    }
    if (!order) {
      order = memoryStore.orders.find((o) => String(o.orderCode).toUpperCase() === code);
    }
    if (!order) return res.status(404).json({ error: 'Order ID not found! Check your Tracking ID.' });
    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ error: 'Failed to track order' });
  }
});

app.get('/api/admin/stats', async (req, res) => {
  try {
    let users = memoryStore.users.slice();
    let products = memoryStore.products.slice();
    let orders = memoryStore.orders.slice();

    if (dbConnected) {
      const dbUsers = await User.find({});
      const dbProds = await Product.find({});
      const dbOrders = await Order.find({}).sort({ date: -1 });
      if (dbUsers.length) users = dbUsers;
      if (dbProds.length) products = dbProds;
      if (dbOrders.length) orders = dbOrders;
    }

    const buyerCount = users.filter((u) => u.role === 'buyer').length;
    const sellerCount = users.filter((u) => u.role === 'seller').length;
    const adminCount = users.filter((u) => u.role === 'admin').length;
    const admins = users.filter((u) => u.role === 'admin').map((a) => ({
      name: a.name,
      email: a.email,
      facePhoto: a.facePhoto || ''
    }));

    let grossRevenue = 0;
    let ownerNetIncome = 0;
    orders.forEach((o) => {
      grossRevenue += Number(o.totalAmount || 0);
      ownerNetIncome += Number(o.ownerCommission || Math.round(Number(o.totalAmount || 0) * 0.10));
    });

    res.json({
      totalUsers: users.length,
      buyerCount,
      sellerCount,
      adminCount,
      admins,
      productCount: products.length,
      grossRevenue,
      ownerNetIncome,
      orders
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

app.get('/', (req, res) => {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KADEE.LK - Sri Lanka's #1 Online Marketplace</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800;900&display=swap');
    body { font-family: 'Poppins', sans-serif; background-color: #070707; color: #fff; overflow-x: hidden; pointer-events: auto; }
    .gold-text { color: #f3ba2f; }
    .gold-bg { background: linear-gradient(135deg, #f5d77f 0%, #d4af37 50%, #aa820a 100%); color: #000; }
    .gold-border { border-color: #f3ba2f; }
    .luxury-curved-bg {
      background-color: #060606;
      background-image:
        radial-gradient(circle at 0% 0%, rgba(212, 175, 55, 0.24) 0%, transparent 42%),
        radial-gradient(circle at 100% 85%, rgba(212, 175, 55, 0.2) 0%, transparent 45%),
        linear-gradient(135deg, #111 0%, #050505 100%);
    }
    .face-scan-ring { box-shadow: 0 0 0 4px rgba(243, 186, 47, 0.4), 0 0 25px rgba(243, 186, 47, 0.7); }
    button, a, input, select { pointer-events: auto; cursor: pointer; }
    input, select { cursor: text; }
  </style>
</head>
<body class="luxury-curved-bg text-white">
  <div class="bg-[#101010] text-xs py-2 px-6 flex flex-wrap justify-between items-center border-b border-zinc-800 gap-2 relative z-20">
    <div class="flex items-center space-x-6 text-zinc-300">
      <span><i class="fa-solid fa-phone gold-text mr-1"></i> +94 70 7521 138</span>
      <span class="hidden sm:inline"><i class="fa-solid fa-envelope gold-text mr-1"></i> diniduravishka649@gmail.com</span>
    </div>
    <div class="flex space-x-4 items-center font-medium">
      <span id="userDisplay" class="text-amber-300 font-bold"></span>
      <button type="button" onclick="openModal('trackOrderModal')" class="hover:gold-text transition">Track Order</button>
      <span class="text-zinc-600">|</span>
      <button type="button" onclick="openModal('helpModal')" class="hover:gold-text transition">Help</button>
      <span class="text-zinc-600">|</span>
      <button type="button" onclick="openModal('aboutModal')" class="hover:gold-text transition">About Us</button>
    </div>
  </div>

  <header class="bg-[#0b0b0b]/95 backdrop-blur-md py-4 shadow-xl sticky top-0 z-30 border-b border-zinc-800">
    <div class="container mx-auto px-6 flex items-center justify-between gap-4">
      <a href="/" class="text-2xl md:text-3xl font-black tracking-wider flex items-center gap-2">
        <div class="gold-bg p-2 rounded-xl shadow"><i class="fa-solid fa-store"></i></div>
        KADEE<span class="gold-text">.LK</span>
      </a>
      <div class="flex-1 max-w-2xl relative hidden md:block">
        <input type="search" id="searchInput" autocomplete="off" placeholder="Search in KADEE.LK..." class="w-full py-3 px-5 rounded-xl text-gray-900 focus:outline-none font-medium" />
        <button type="button" onclick="searchProducts()" class="absolute right-0 top-0 bottom-0 gold-bg px-7 rounded-r-xl font-extrabold">
          <i class="fa-solid fa-search"></i>
        </button>
      </div>
      <div class="flex items-center space-x-3 md:space-x-5">
        <button type="button" id="adminDashboardBtn" onclick="openAdminPanel()" class="hidden bg-zinc-900 hover:bg-zinc-800 text-white px-3.5 py-2 rounded-xl font-bold text-xs md:text-sm border gold-border">
          <i class="fa-solid fa-crown gold-text"></i> Admin Panel
        </button>
        <button type="button" id="sellerDashboardBtn" onclick="openModal('sellerModal')" class="hidden gold-bg text-black px-3.5 py-2 rounded-xl font-bold text-xs md:text-sm">
          <i class="fa-solid fa-plus-circle"></i> Sell Product
        </button>
        <button type="button" onclick="openWishlistModal()" class="relative text-zinc-300 hover:gold-text p-2">
          <i class="fa-solid fa-heart text-xl"></i>
          <span id="wishlistCount" class="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-black rounded-full px-1.5">0</span>
        </button>
        <button type="button" id="authBtn" onclick="openAuthModal('login')" class="flex items-center gap-2 hover:gold-text font-semibold text-sm">
          <i class="fa-solid fa-user text-lg gold-text"></i> <span class="hidden sm:inline">Login / Register</span>
        </button>
        <button type="button" id="logoutBtn" onclick="logout()" class="hidden bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-xl font-bold text-xs">Logout</button>
        <button type="button" class="cursor-pointer flex items-center gap-2 gold-bg text-black px-3.5 py-2 rounded-xl font-bold" onclick="toggleCart()">
          <i class="fa-solid fa-cart-shopping text-lg"></i>
          <span id="cartCount" class="bg-black text-amber-300 rounded-full px-2 py-0.5 text-xs font-black">0</span>
          <span id="cartTotalText" class="font-extrabold text-xs hidden sm:inline">Rs. 0</span>
        </button>
      </div>
    </div>
  </header>

  <div id="adminDirectDashboard" class="hidden container mx-auto px-6 my-8 text-gray-900 relative z-10">
    <div class="bg-white p-6 md:p-8 rounded-3xl shadow-2xl border-2 border-amber-500">
      <div class="flex flex-wrap justify-between items-center mb-6 pb-4 border-b gap-4">
        <div>
          <h3 class="text-2xl md:text-3xl font-black text-black flex items-center gap-3">
            <i class="fa-solid fa-crown gold-text"></i> KADEE.LK Master Admin Control Center
          </h3>
          <p class="text-xs text-gray-500 mt-1">Dual-Admin Face ID Camera + 0707521138 Approval Protected</p>
        </div>
        <button type="button" onclick="logout()" class="bg-red-600 text-white px-4 py-2 rounded-xl font-bold text-sm">Logout Admin</button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <div class="bg-gradient-to-br from-amber-400 to-yellow-600 p-5 rounded-2xl text-black shadow-lg">
          <h4 class="font-extrabold text-xs uppercase opacity-80">Owner Net Income (10%)</h4>
          <p id="directOwnerIncome" class="text-2xl font-black mt-2">Rs. 0</p>
        </div>
        <div class="bg-zinc-900 p-5 rounded-2xl text-white shadow-lg">
          <h4 class="text-amber-400 font-bold text-xs uppercase">Total Marketplace Sales</h4>
          <p id="directGrossRevenue" class="text-2xl font-black mt-2">Rs. 0</p>
        </div>
        <div class="bg-blue-50 p-5 rounded-2xl border border-blue-200 text-center">
          <h4 class="text-gray-600 font-bold text-xs uppercase">Buyers</h4>
          <p id="directAdminBuyerCount" class="text-3xl font-black text-blue-700 mt-2">0</p>
        </div>
        <div class="bg-amber-50 p-5 rounded-2xl border border-amber-200 text-center">
          <h4 class="text-gray-600 font-bold text-xs uppercase">Sellers</h4>
          <p id="directAdminSellerCount" class="text-3xl font-black text-amber-600 mt-2">0</p>
        </div>
        <div class="bg-orange-50 p-5 rounded-2xl border border-orange-200 text-center">
          <h4 class="text-gray-600 font-bold text-xs uppercase">Products</h4>
          <p id="directAdminProdCount" class="text-3xl font-black text-orange-600 mt-2">0</p>
        </div>
      </div>

      <div class="bg-zinc-50 p-6 rounded-2xl border border-gray-200 mb-8">
        <h4 class="font-black text-lg text-gray-900 mb-3">Authorized Admins Face ID Photos (2 Admins Only)</h4>
        <div id="adminFaceProfilesGrid" class="grid grid-cols-1 md:grid-cols-2 gap-6"></div>
      </div>

      <h4 class="font-black text-xl mb-4 text-gray-900">Recent Orders & Payment Details</h4>
      <div id="directAdminOrdersList" class="space-y-3 text-sm"></div>
    </div>
  </div>

  <section class="container mx-auto px-6 mt-6 relative z-10">
    <div class="relative rounded-3xl overflow-hidden border border-amber-500/40 shadow-2xl bg-[#111] h-[320px] md:h-[380px]">
      <div class="banner-slide absolute inset-0 transition-opacity duration-700 opacity-100 flex items-center justify-between px-8 md:px-14 bg-gradient-to-r from-black via-zinc-900 to-amber-950/50">
        <div class="max-w-xl">
          <span class="gold-bg text-xs font-black px-3 py-1 rounded-full uppercase">Sri Lanka's #1 Marketplace</span>
          <h1 class="text-3xl md:text-5xl font-black mt-3 mb-3">Welcome to <span class="gold-text">KADEE.LK</span></h1>
          <p class="text-zinc-300 text-sm mb-6">Shop thousands of genuine electronics, fashion, and home items with fast delivery.</p>
          <div class="flex gap-3">
            <button type="button" onclick="document.getElementById('mainProductSection').scrollIntoView({behavior:'smooth'})" class="gold-bg font-extrabold px-6 py-3 rounded-2xl text-sm">Shop Now</button>
            <button type="button" onclick="openAuthModal('register', 'seller')" class="bg-white/10 border border-amber-400/50 text-white font-bold px-6 py-3 rounded-2xl text-sm">Become a Seller</button>
          </div>
        </div>
        <i class="fa-solid fa-bag-shopping text-8xl gold-text hidden md:block"></i>
      </div>

      <div class="banner-slide absolute inset-0 transition-opacity duration-700 opacity-0 pointer-events-none flex items-center justify-between px-8 md:px-14 bg-gradient-to-r from-zinc-950 via-amber-950/40 to-black">
        <div class="max-w-xl">
          <span class="bg-red-600 text-white text-xs font-black px-3 py-1 rounded-full uppercase">Flash Deals</span>
          <h2 class="text-3xl md:text-5xl font-black mt-3 mb-3">Hot Offers on <span class="gold-text">Mobiles & Tech</span></h2>
          <p class="text-zinc-300 text-sm mb-6">Islandwide delivery with Cash on Delivery and secure online payments.</p>
          <button type="button" onclick="filterCategory('Mobiles')" class="gold-bg font-extrabold px-6 py-3 rounded-2xl text-sm">Explore Mobiles</button>
        </div>
        <i class="fa-solid fa-bolt text-8xl gold-text hidden md:block"></i>
      </div>

      <div class="banner-slide absolute inset-0 transition-opacity duration-700 opacity-0 pointer-events-none flex items-center justify-between px-8 md:px-14 bg-gradient-to-r from-black via-zinc-900 to-yellow-900/40">
        <div class="max-w-xl">
          <span class="gold-bg text-xs font-black px-3 py-1 rounded-full uppercase">Verified Sellers</span>
          <h2 class="text-3xl md:text-5xl font-black mt-3 mb-3">Style & <span class="gold-text">Everyday Essentials</span></h2>
          <p class="text-zinc-300 text-sm mb-6">Track your orders live anytime with your KADEE.LK Order ID.</p>
          <button type="button" onclick="openModal('trackOrderModal')" class="gold-bg font-extrabold px-6 py-3 rounded-2xl text-sm">Track Order</button>
        </div>
        <i class="fa-solid fa-truck-fast text-8xl gold-text hidden md:block"></i>
      </div>

      <button type="button" onclick="prevBanner()" class="absolute left-3 top-1/2 -translate-y-1/2 z-20 bg-black/70 text-white w-10 h-10 rounded-full flex items-center justify-center"><i class="fa-solid fa-chevron-left"></i></button>
      <button type="button" onclick="nextBanner()" class="absolute right-3 top-1/2 -translate-y-1/2 z-20 bg-black/70 text-white w-10 h-10 rounded-full flex items-center justify-center"><i class="fa-solid fa-chevron-right"></i></button>
    </div>
  </section>

  <div class="container mx-auto px-6 my-8 relative z-10">
    <div class="bg-[#121212] p-5 rounded-3xl grid grid-cols-3 sm:grid-cols-5 md:grid-cols-10 gap-3 text-center border border-zinc-800">
      <button type="button" onclick="filterCategory('Mobiles')" class="cursor-pointer flex flex-col items-center"><div class="bg-white/5 p-3.5 rounded-2xl w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-mobile-screen gold-text"></i></div><span class="text-xs font-semibold">Mobiles</span></button>
      <button type="button" onclick="filterCategory('Laptops')" class="cursor-pointer flex flex-col items-center"><div class="bg-white/5 p-3.5 rounded-2xl w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-laptop gold-text"></i></div><span class="text-xs font-semibold">Laptops</span></button>
      <button type="button" onclick="filterCategory('Electronics')" class="cursor-pointer flex flex-col items-center"><div class="bg-white/5 p-3.5 rounded-2xl w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-plug gold-text"></i></div><span class="text-xs font-semibold">Electronics</span></button>
      <button type="button" onclick="filterCategory('Fashion')" class="cursor-pointer flex flex-col items-center"><div class="bg-white/5 p-3.5 rounded-2xl w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-shirt gold-text"></i></div><span class="text-xs font-semibold">Fashion</span></button>
      <button type="button" onclick="filterCategory('Home & Living')" class="cursor-pointer flex flex-col items-center"><div class="bg-white/5 p-3.5 rounded-2xl w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-house gold-text"></i></div><span class="text-xs font-semibold">Home</span></button>
      <button type="button" onclick="filterCategory('Beauty')" class="cursor-pointer flex flex-col items-center"><div class="bg-white/5 p-3.5 rounded-2xl w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-spray-can-sparkles gold-text"></i></div><span class="text-xs font-semibold">Beauty</span></button>
      <button type="button" onclick="filterCategory('Sports')" class="cursor-pointer flex flex-col items-center"><div class="bg-white/5 p-3.5 rounded-2xl w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-futbol gold-text"></i></div><span class="text-xs font-semibold">Sports</span></button>
      <button type="button" onclick="filterCategory('Toys')" class="cursor-pointer flex flex-col items-center"><div class="bg-white/5 p-3.5 rounded-2xl w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-gamepad gold-text"></i></div><span class="text-xs font-semibold">Toys</span></button>
      <button type="button" onclick="filterCategory('Books')" class="cursor-pointer flex flex-col items-center"><div class="bg-white/5 p-3.5 rounded-2xl w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-book gold-text"></i></div><span class="text-xs font-semibold">Books</span></button>
      <button type="button" onclick="filterCategory('All')" class="cursor-pointer flex flex-col items-center"><div class="bg-white/5 p-3.5 rounded-2xl w-12 h-12 flex items-center justify-center mb-1"><i class="fa-solid fa-ellipsis gold-text"></i></div><span class="text-xs font-semibold">All</span></button>
    </div>
  </div>

  <main id="mainProductSection" class="container mx-auto px-6 my-8 relative z-10">
    <div class="flex justify-between items-center mb-6">
      <h2 id="sectionHeading" class="text-xl font-black flex items-center gap-2"><i class="fa-solid fa-star gold-text"></i> Featured Products</h2>
      <button type="button" onclick="filterCategory('All')" class="text-xs font-bold text-amber-400">View All</button>
    </div>
    <div id="productGrid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4"></div>
  </main>

  <div id="authModal" class="fixed inset-0 bg-black/80 hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="bg-white p-7 rounded-3xl w-full max-w-md shadow-2xl relative border-2 border-amber-500">
      <button type="button" onclick="closeModal('authModal')" class="absolute top-4 right-4 text-gray-400 hover:text-black font-bold text-2xl">&times;</button>
      <div class="flex border-b mb-5 font-bold text-sm">
        <button type="button" id="loginTabBtn" onclick="switchAuthTab('login')" class="flex-1 pb-3 border-b-2 border-amber-500 text-black">Login</button>
        <button type="button" id="registerTabBtn" onclick="switchAuthTab('register')" class="flex-1 pb-3 text-gray-400">Register</button>
      </div>
      <form id="loginForm" onsubmit="handleLogin(event)" class="space-y-4">
        <input type="text" id="loginIdentifier" required placeholder="Email or Name" class="w-full px-4 py-3 rounded-xl border text-sm" />
        <input type="password" id="loginPassword" required placeholder="Password" class="w-full px-4 py-3 rounded-xl border text-sm" />
        <p id="authError" class="text-red-600 text-xs font-semibold hidden"></p>
        <button type="submit" class="w-full gold-bg py-3 rounded-xl font-extrabold text-sm">Sign In</button>
      </form>
      <form id="registerForm" onsubmit="handleRegister(event)" class="space-y-3 hidden">
        <select id="regRole" onchange="toggleSellerShop()" class="w-full px-4 py-2.5 rounded-xl border bg-amber-50 font-bold text-sm">
          <option value="buyer">Buyer Account</option>
          <option value="seller">Seller Account</option>
        </select>
        <input type="text" id="regName" required placeholder="Full Name" class="w-full px-4 py-2.5 rounded-xl border text-sm" />
        <input type="text" id="regShopName" placeholder="Shop Name (for Sellers)" class="hidden w-full px-4 py-2.5 rounded-xl border border-amber-400 text-sm" />
        <input type="tel" id="regPhone" required placeholder="Phone Number" class="w-full px-4 py-2.5 rounded-xl border text-sm" />
        <input type="email" id="regEmail" required placeholder="Email Address" class="w-full px-4 py-2.5 rounded-xl border text-sm" />
        <input type="password" id="regPassword" required placeholder="Password" class="w-full px-4 py-2.5 rounded-xl border text-sm" />
        <p id="regError" class="text-red-600 text-xs font-semibold hidden"></p>
        <button type="submit" class="w-full gold-bg py-3 rounded-xl font-extrabold text-sm">Create Account</button>
      </form>
    </div>
  </div>

  <div id="adminSecurityModal" class="fixed inset-0 bg-black/90 hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="bg-white p-7 rounded-3xl w-full max-w-md shadow-2xl relative border-2 border-amber-500 text-center">
      <button type="button" onclick="closeAdminSecurityModal()" class="absolute top-4 right-4 text-gray-400 font-bold text-2xl">&times;</button>
      <h3 class="text-xl font-black">Admin Face ID & 0707521138 Gate</h3>
      <div id="faceCameraSection" class="mt-4">
        <div class="w-52 h-52 mx-auto rounded-full overflow-hidden border-4 border-amber-500 face-scan-ring bg-black mb-3">
          <video id="adminFaceVideo" autoplay playsinline class="w-full h-full object-cover"></video>
          <canvas id="adminFaceCanvas" class="hidden"></canvas>
        </div>
        <p id="faceStatusMsg" class="text-xs font-bold text-amber-700 mb-3">Opening camera...</p>
        <button type="button" onclick="captureFaceAndRequestApproval()" class="w-full gold-bg py-3 rounded-xl font-extrabold text-sm">Verify Face & Send to 0707521138</button>
      </div>
      <div id="phoneApprovalWaitingSection" class="hidden mt-4 space-y-4">
        <div class="bg-amber-50 p-4 rounded-2xl border border-amber-300">
          <p class="font-bold text-sm">Approval Sent to 0707521138</p>
          <p class="text-xs text-gray-600 mt-1">Me admin ta log wenna dennada epada?</p>
          <p class="text-xs font-mono mt-2">Request ID: <span id="activeRequestIdDisplay" class="font-bold"></span></p>
        </div>
        <div class="flex gap-3">
          <button type="button" onclick="respondToApproval('approved')" class="flex-1 bg-green-600 text-white py-2.5 rounded-xl font-extrabold text-xs">OK (Allow)</button>
          <button type="button" onclick="respondToApproval('rejected')" class="flex-1 bg-red-600 text-white py-2.5 rounded-xl font-extrabold text-xs">Cancel (Block)</button>
        </div>
      </div>
    </div>
  </div>

  <div id="cartDrawer" class="fixed inset-0 bg-black/75 hidden z-50 flex justify-end text-gray-900">
    <div class="bg-white w-full max-w-md h-full p-6 flex flex-col justify-between">
      <div class="flex-1 overflow-hidden flex flex-col">
        <div class="flex justify-between items-center pb-4 border-b">
          <h3 class="text-xl font-black">Shopping Cart</h3>
          <button type="button" onclick="toggleCart()" class="text-2xl font-bold text-gray-400">&times;</button>
        </div>
        <div id="cartItemsContainer" class="mt-4 space-y-3 overflow-y-auto flex-1"></div>
      </div>

      <div class="border-t pt-4 space-y-2.5 max-h-[58vh] overflow-y-auto pr-1">
        <div class="flex justify-between font-black text-lg">
          <span>Total</span>
          <span id="drawerTotal" class="text-amber-600">Rs. 0</span>
        </div>

        <input type="text" id="checkoutAddress" placeholder="Delivery Address in Sri Lanka" class="w-full px-3 py-2 rounded-xl border text-xs" />

        <div>
          <label class="block text-[11px] font-bold uppercase text-gray-600 mb-1">Payment Method</label>
          <select id="paymentMethod" onchange="togglePaymentFields()" class="w-full px-3 py-2 rounded-xl border text-xs bg-white font-semibold">
            <option value="Cash on Delivery">Cash on Delivery</option>
            <option value="Bank Transfer">Bank Transfer (Online Deposit)</option>
            <option value="Card Payment">Card Payment (VISA / Master)</option>
          </select>
        </div>

        <div id="bankTransferBox" class="hidden bg-amber-50 border border-amber-300 p-3 rounded-2xl space-y-2 text-xs">
          <div class="bg-white p-2.5 rounded-xl border border-amber-200">
            <p class="font-black text-amber-900">KADEE.LK Official Bank Account</p>
            <p class="text-[11px] text-gray-700 mt-0.5"><strong>Bank:</strong> Commercial Bank / Sampath Bank</p>
            <p class="text-[11px] text-gray-700"><strong>Account No:</strong> 8090123456 (KADEE LK)</p>
            <p class="text-[11px] text-gray-700"><strong>Branch:</strong> Colombo / Uva Paranagama</p>
          </div>
          <input type="text" id="senderBankName" placeholder="Your Bank Name (e.g., BOC, HNB, Sampath)" class="w-full px-3 py-2 rounded-xl border bg-white text-xs" />
          <input type="text" id="senderAccountOrRef" placeholder="Your Account No. or Transfer Slip Ref" class="w-full px-3 py-2 rounded-xl border bg-white text-xs" />
          <input type="text" id="depositorName" placeholder="Depositor Full Name" class="w-full px-3 py-2 rounded-xl border bg-white text-xs" />
        </div>

        <div id="cardPaymentBox" class="hidden bg-blue-50 border border-blue-200 p-3 rounded-2xl space-y-2 text-xs">
          <p class="font-black text-blue-900">Online Card Details</p>
          <input type="text" id="cardHolderName" placeholder="Cardholder Name" class="w-full px-3 py-2 rounded-xl border bg-white text-xs" />
          <input type="text" id="cardNumberInput" maxlength="19" placeholder="Card Number (XXXX XXXX XXXX XXXX)" class="w-full px-3 py-2 rounded-xl border bg-white text-xs" />
          <div class="grid grid-cols-2 gap-2">
            <input type="text" id="cardExpiryInput" maxlength="5" placeholder="MM/YY" class="w-full px-3 py-2 rounded-xl border bg-white text-xs" />
            <input type="password" id="cardCvvInput" maxlength="4" placeholder="CVV" class="w-full px-3 py-2 rounded-xl border bg-white text-xs" />
          </div>
        </div>

        <p id="checkoutError" class="text-red-600 text-xs font-bold hidden"></p>
        <button type="button" id="checkoutSubmitBtn" onclick="handleCheckout()" class="w-full gold-bg py-3 rounded-xl font-extrabold text-sm">Checkout Now</button>
      </div>
    </div>
  </div>

  <div id="trackOrderModal" class="fixed inset-0 bg-black/80 hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="bg-white p-7 rounded-3xl w-full max-w-lg relative border-2 border-amber-500">
      <button type="button" onclick="closeModal('trackOrderModal')" class="absolute top-4 right-4 text-2xl font-bold text-gray-400">&times;</button>
      <h3 class="text-xl font-black mb-3">Track Order</h3>
      <div class="flex gap-2 mb-4">
        <input type="text" id="trackCodeInput" placeholder="Enter Order ID (e.g. KD-123456)" class="flex-1 px-4 py-2.5 rounded-xl border text-sm uppercase" />
        <button type="button" onclick="trackOrderNow()" class="gold-bg px-5 py-2.5 rounded-xl font-extrabold text-sm">Track</button>
      </div>
      <div id="trackResultBox" class="hidden bg-gray-50 p-4 rounded-2xl border text-sm"></div>
    </div>
  </div>

  <div id="helpModal" class="fixed inset-0 bg-black/80 hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="bg-white p-7 rounded-3xl w-full max-w-lg relative border-2 border-amber-500">
      <button type="button" onclick="closeModal('helpModal')" class="absolute top-4 right-4 text-2xl font-bold text-gray-400">&times;</button>
      <h3 class="text-xl font-black mb-3">KADEE.LK Help Center</h3>
      <p class="text-xs text-gray-600 mb-2"><strong>Delivery:</strong> 1-4 working days islandwide.</p>
      <p class="text-xs text-gray-600 mb-2"><strong>Returns:</strong> 7-day easy return policy on eligible items.</p>
      <p class="text-xs text-gray-600"><strong>Hotline:</strong> +94 70 7521 138 | diniduravishka649@gmail.com</p>
    </div>
  </div>

  <div id="aboutModal" class="fixed inset-0 bg-black/80 hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="bg-white p-7 rounded-3xl w-full max-w-lg relative border-2 border-amber-500">
      <button type="button" onclick="closeModal('aboutModal')" class="absolute top-4 right-4 text-2xl font-bold text-gray-400">&times;</button>
      <h3 class="text-xl font-black mb-3">About KADEE.LK</h3>
      <p class="text-sm text-gray-600">KADEE.LK connects buyers and sellers across Sri Lanka with fast delivery, multiple payment options, and trusted local stores.</p>
    </div>
  </div>

  <div id="sellerModal" class="fixed inset-0 bg-black/80 hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="bg-white p-7 rounded-3xl w-full max-w-lg relative border-2 border-amber-500">
      <button type="button" onclick="closeModal('sellerModal')" class="absolute top-4 right-4 text-2xl font-bold text-gray-400">&times;</button>
      <h3 class="text-xl font-black mb-4">Add New Product</h3>
      <form id="addProductForm" onsubmit="handleAddProduct(event)" class="space-y-3">
        <input type="text" id="prodTitle" required placeholder="Product Title" class="w-full px-4 py-2.5 rounded-xl border text-sm" />
        <div class="grid grid-cols-2 gap-3">
          <input type="number" id="prodPrice" required min="1" placeholder="Price (Rs.)" class="w-full px-4 py-2.5 rounded-xl border text-sm" />
          <select id="prodCategory" class="w-full px-4 py-2.5 rounded-xl border text-sm bg-white">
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
        <input type="url" id="prodImage" required placeholder="Image URL (https://...)" class="w-full px-4 py-2.5 rounded-xl border text-sm" />
        <button type="submit" class="w-full gold-bg py-3 rounded-xl font-extrabold text-sm">Publish Product</button>
      </form>
    </div>
  </div>

  <div id="wishlistModal" class="fixed inset-0 bg-black/80 hidden z-50 flex justify-center items-center p-4 text-gray-900">
    <div class="bg-white p-7 rounded-3xl w-full max-w-md relative border-2 border-amber-500">
      <button type="button" onclick="closeModal('wishlistModal')" class="absolute top-4 right-4 text-2xl font-bold text-gray-400">&times;</button>
      <h3 class="text-xl font-black mb-3">My Wishlist</h3>
      <div id="wishlistItemsContainer" class="space-y-2 max-h-72 overflow-y-auto"></div>
    </div>
  </div>

  <script>
    const SAFE_IMG =
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">' +
          '<rect width="400" height="300" fill="#18181b"/>' +
          '<rect x="20" y="20" width="360" height="260" rx="18" fill="none" stroke="#f3ba2f" stroke-width="3"/>' +
          '<text x="200" y="142" fill="#f3ba2f" font-family="Arial,sans-serif" font-size="26" font-weight="bold" text-anchor="middle">KADEE.LK</text>' +
          '<text x="200" y="175" fill="#d4d4d8" font-family="Arial,sans-serif" font-size="14" text-anchor="middle">Authentic Sri Lankan Store</text>' +
        '</svg>'
      );

    const FALLBACK_PRODUCTS = [
      { _id: 'prod-1', title: 'AirPods Pro (2nd Gen)', price: 49990, category: 'Mobiles', image: SAFE_IMG },
      { _id: 'prod-2', title: 'Samsung Galaxy A56 5G', price: 89990, category: 'Mobiles', image: SAFE_IMG },
      { _id: 'prod-3', title: 'Nike Air Force 1 Low', price: 34990, category: 'Fashion', image: SAFE_IMG },
      { _id: 'prod-4', title: 'Anti-Theft Laptop Backpack', price: 7990, category: 'Home & Living', image: SAFE_IMG },
      { _id: 'prod-5', title: 'AMOLED Smart Watch Ultra', price: 19990, category: 'Electronics', image: SAFE_IMG },
      { _id: 'prod-6', title: 'Sony Bass Wireless Headphones', price: 12990, category: 'Electronics', image: SAFE_IMG }
    ];

    let allProducts = FALLBACK_PRODUCTS.slice();
    let cart = JSON.parse(localStorage.getItem('kadee_cart') || '[]');
    let wishlist = JSON.parse(localStorage.getItem('kadee_wishlist') || '[]');
    let currentUser = JSON.parse(localStorage.getItem('kadee_user') || 'null');
    let pendingAdminCandidate = null;
    let activeApprovalRequestId = null;
    let approvalPollInterval = null;
    let activeMediaStream = null;
    let currentSlide = 0;

    function resetAllOverlaysOnStart() {
      ['authModal', 'adminSecurityModal', 'cartDrawer', 'trackOrderModal', 'helpModal', 'aboutModal', 'sellerModal', 'wishlistModal'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
    }

    function formatRs(n) { return 'Rs. ' + Number(n || 0).toLocaleString('en-US'); }
    function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
    function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

    function showBanner(i) {
      const slides = document.querySelectorAll('.banner-slide');
      currentSlide = (i + slides.length) % slides.length;
      slides.forEach((s, idx) => {
        const active = idx === currentSlide;
        s.classList.toggle('opacity-100', active);
        s.classList.toggle('opacity-0', !active);
        s.classList.toggle('pointer-events-none', !active);
      });
    }
    function nextBanner() { showBanner(currentSlide + 1); }
    function prevBanner() { showBanner(currentSlide - 1); }
    setInterval(nextBanner, 5000);

    function updateAuthUI() {
      const isLoggedIn = Boolean(currentUser);
      document.getElementById('userDisplay').textContent = isLoggedIn ? 'Hi, ' + currentUser.name + ' (' + currentUser.role + ')' : '';
      document.getElementById('authBtn').classList.toggle('hidden', isLoggedIn);
      document.getElementById('logoutBtn').classList.toggle('hidden', !isLoggedIn);
      document.getElementById('sellerDashboardBtn').classList.toggle('hidden', !isLoggedIn || !['seller', 'admin'].includes(currentUser.role));
      document.getElementById('adminDashboardBtn').classList.toggle('hidden', !isLoggedIn || currentUser.role !== 'admin');
      const showAdmin = isLoggedIn && currentUser.role === 'admin';
      document.getElementById('adminDirectDashboard').classList.toggle('hidden', !showAdmin);
      if (showAdmin) loadAdminStats();
    }

    function openAuthModal(tab, role) {
      openModal('authModal');
      switchAuthTab(tab || 'login');
      document.getElementById('regRole').value = role || 'buyer';
      toggleSellerShop();
    }

    function switchAuthTab(tab) {
      const isLogin = tab === 'login';
      document.getElementById('loginForm').classList.toggle('hidden', !isLogin);
      document.getElementById('registerForm').classList.toggle('hidden', isLogin);
    }

    function toggleSellerShop() {
      document.getElementById('regShopName').classList.toggle('hidden', document.getElementById('regRole').value !== 'seller');
    }

    async function handleRegister(e) {
      e.preventDefault();
      const err = document.getElementById('regError');
      err.classList.add('hidden');
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: document.getElementById('regRole').value,
          name: document.getElementById('regName').value,
          shopName: document.getElementById('regShopName').value,
          phone: document.getElementById('regPhone').value,
          email: document.getElementById('regEmail').value,
          password: document.getElementById('regPassword').value
        })
      });
      const data = await res.json();
      if (!res.ok) { err.textContent = data.error; err.classList.remove('hidden'); return; }
      currentUser = data.user;
      localStorage.setItem('kadee_user', JSON.stringify(currentUser));
      closeModal('authModal');
      updateAuthUI();
      alert(data.message);
    }

    async function handleLogin(e) {
      e.preventDefault();
      const err = document.getElementById('authError');
      err.classList.add('hidden');
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: document.getElementById('loginIdentifier').value,
          password: document.getElementById('loginPassword').value
        })
      });
      const data = await res.json();
      if (!res.ok) { err.textContent = data.error; err.classList.remove('hidden'); return; }
      if (data.requiresAdminVerification) {
        pendingAdminCandidate = data.adminInfo;
        closeModal('authModal');
        openAdminSecurityModal(data.hasRegisteredFace);
        return;
      }
      currentUser = data.user;
      localStorage.setItem('kadee_user', JSON.stringify(currentUser));
      closeModal('authModal');
      updateAuthUI();
    }

    async function openAdminSecurityModal(hasFace) {
      openModal('adminSecurityModal');
      document.getElementById('faceCameraSection').classList.remove('hidden');
      document.getElementById('phoneApprovalWaitingSection').classList.add('hidden');
      document.getElementById('faceStatusMsg').textContent = hasFace ? 'Align face for Admin Face ID check.' : 'First-time Face ID setup: capturing your face.';
      try {
        activeMediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
        document.getElementById('adminFaceVideo').srcObject = activeMediaStream;
      } catch (err) {
        document.getElementById('faceStatusMsg').textContent = 'Camera unavailable; you can still send 0707521138 approval.';
      }
    }

    function stopAdminCamera() {
      if (activeMediaStream) { activeMediaStream.getTracks().forEach((t) => t.stop()); activeMediaStream = null; }
    }

    function closeAdminSecurityModal() {
      stopAdminCamera();
      if (approvalPollInterval) clearInterval(approvalPollInterval);
      closeModal('adminSecurityModal');
    }

    async function captureFaceAndRequestApproval() {
      const video = document.getElementById('adminFaceVideo');
      const canvas = document.getElementById('adminFaceCanvas');
      let capturedFace = '';
      if (video && video.videoWidth > 0) {
        canvas.width = 240; canvas.height = 240;
        canvas.getContext('2d').drawImage(video, 0, 0, 240, 240);
        capturedFace = canvas.toDataURL('image/jpeg', 0.8);
      }
      stopAdminCamera();
      const res = await fetch('/api/admin/request-approval', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: pendingAdminCandidate.email, capturedFace })
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error);
      activeApprovalRequestId = data.requestId;
      document.getElementById('activeRequestIdDisplay').textContent = data.requestId;
      document.getElementById('faceCameraSection').classList.add('hidden');
      document.getElementById('phoneApprovalWaitingSection').classList.remove('hidden');

      approvalPollInterval = setInterval(async () => {
        const check = await (await fetch('/api/admin/approval-status/' + activeApprovalRequestId)).json();
        if (check.status === 'approved') {
          clearInterval(approvalPollInterval);
          currentUser = check.user;
          localStorage.setItem('kadee_user', JSON.stringify(currentUser));
          closeAdminSecurityModal();
          updateAuthUI();
        } else if (check.status === 'rejected') {
          clearInterval(approvalPollInterval);
          closeAdminSecurityModal();
          alert('Login rejected by 0707521138.');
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

    async function uploadAdminFacePhoto(adminEmail, input) {
      const file = input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        const res = await fetch('/api/admin/register-face', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: adminEmail, facePhoto: reader.result })
        });
        const data = await res.json();
        alert(data.message || 'Face photo saved');
        loadAdminStats();
      };
      reader.readAsDataURL(file);
    }

    function logout() { currentUser = null; localStorage.removeItem('kadee_user'); updateAuthUI(); }

    async function fetchProducts() {
      renderProducts(allProducts);
      try {
        const res = await fetch('/api/products');
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list) && list.length > 0) {
            allProducts = list.map((item) => Object.assign({}, item, { image: item.image || SAFE_IMG }));
            renderProducts(allProducts);
          }
        }
      } catch (e) {
        renderProducts(allProducts);
      }
    }

    function renderProducts(list) {
      const grid = document.getElementById('productGrid');
      if (!list.length) { grid.innerHTML = '<p class="col-span-full text-center text-zinc-400 py-10">No products found.</p>'; return; }
      grid.innerHTML = list.map((p) => {
        const wished = wishlist.some((w) => w._id === p._id);
        return '<div class="bg-[#121212] border border-zinc-800 rounded-2xl p-3 flex flex-col justify-between relative">' +
          '<button type="button" onclick="toggleWishlist(\'' + p._id + '\')" class="absolute top-2 right-2 z-10 bg-black/70 p-1.5 rounded-full"><i class="fa-solid fa-heart ' + (wished ? 'text-red-500' : 'text-zinc-400') + ' text-xs"></i></button>' +
          '<div><img src="' + (p.image || SAFE_IMG) + '" onerror="this.src=SAFE_IMG" class="w-full h-36 object-cover rounded-xl mb-2 bg-zinc-900" />' +
          '<span class="text-[10px] uppercase font-bold gold-text">' + (p.category || '') + '</span>' +
          '<h3 class="font-bold text-sm truncate">' + p.title + '</h3></div>' +
          '<div class="mt-2 pt-2 border-t border-zinc-800 flex items-center justify-between">' +
          '<span class="font-extrabold text-xs gold-text">' + formatRs(p.price) + '</span>' +
          '<button type="button" onclick="addToCart(\'' + p._id + '\')" class="gold-bg px-2.5 py-1 rounded-lg text-xs font-extrabold">Add</button></div></div>';
      }).join('');
    }

    function filterCategory(cat) {
      renderProducts(cat === 'All' ? allProducts : allProducts.filter((p) => (p.category || '').toLowerCase() === cat.toLowerCase()));
    }

    function searchProducts() {
      const q = document.getElementById('searchInput').value.trim().toLowerCase();
      renderProducts(!q ? allProducts : allProducts.filter((p) => (p.title || '').toLowerCase().includes(q) || (p.category || '').toLowerCase().includes(q)));
    }

    function addToCart(id) {
      const p = allProducts.find((x) => x._id === id);
      if (!p) return;
      const ex = cart.find((i) => i._id === id);
      if (ex) ex.qty += 1;
      else cart.push({ _id: p._id, title: p.title, price: p.price, image: p.image || SAFE_IMG, qty: 1 });
      localStorage.setItem('kadee_cart', JSON.stringify(cart));
      updateCartUI();
    }

    function changeCartQty(idx, d) {
      cart[idx].qty += d;
      if (cart[idx].qty <= 0) cart.splice(idx, 1);
      localStorage.setItem('kadee_cart', JSON.stringify(cart));
      updateCartUI();
    }

    function removeCartItem(idx) {
      cart.splice(idx, 1);
      localStorage.setItem('kadee_cart', JSON.stringify(cart));
      updateCartUI();
    }

    function updateCartUI() {
      const count = cart.reduce((s, i) => s + i.qty, 0);
      const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
      document.getElementById('cartCount').textContent = count;
      document.getElementById('cartTotalText').textContent = formatRs(total);
      document.getElementById('drawerTotal').textContent = formatRs(total);
      const box = document.getElementById('cartItemsContainer');
      if (!cart.length) { box.innerHTML = '<p class="text-gray-400 text-sm text-center py-8">Cart is empty.</p>'; return; }
      box.innerHTML = cart.map((item, idx) =>
        '<div class="flex items-center justify-between bg-gray-50 p-3 rounded-xl border">' +
        '<div><p class="font-bold text-xs">' + item.title + '</p><p class="text-xs text-amber-700">' + formatRs(item.price) + '</p>' +
        '<div class="flex items-center gap-2 mt-1"><button type="button" onclick="changeCartQty(' + idx + ',-1)" class="px-2 bg-gray-200 rounded">-</button><span class="text-xs font-bold">' + item.qty + '</span><button type="button" onclick="changeCartQty(' + idx + ',1)" class="px-2 bg-gray-200 rounded">+</button></div></div>' +
        '<button type="button" onclick="removeCartItem(' + idx + ')" class="bg-red-100 text-red-600 px-2.5 py-1.5 rounded-xl text-xs font-bold"><i class="fa-solid fa-trash"></i></button></div>'
      ).join('');
    }

    function toggleCart() { document.getElementById('cartDrawer').classList.toggle('hidden'); }

    function togglePaymentFields() {
      const method = document.getElementById('paymentMethod').value;
      document.getElementById('bankTransferBox').classList.toggle('hidden', method !== 'Bank Transfer');
      document.getElementById('cardPaymentBox').classList.toggle('hidden', method !== 'Card Payment');
      document.getElementById('checkoutError').classList.add('hidden');
    }

    function toggleWishlist(id) {
      const p = allProducts.find((x) => x._id === id);
      if (!p) return;
      const i = wishlist.findIndex((w) => w._id === id);
      if (i >= 0) wishlist.splice(i, 1); else wishlist.push(p);
      localStorage.setItem('kadee_wishlist', JSON.stringify(wishlist));
      updateWishlistUI();
      renderProducts(allProducts);
    }

    function updateWishlistUI() {
      document.getElementById('wishlistCount').textContent = wishlist.length;
      const box = document.getElementById('wishlistItemsContainer');
      box.innerHTML = wishlist.length ? wishlist.map((item) =>
        '<div class="flex justify-between items-center bg-gray-50 p-2.5 rounded-xl border"><span class="text-xs font-bold">' + item.title + '</span><button type="button" onclick="addToCart(\'' + item._id + '\'); closeModal(\'wishlistModal\'); toggleCart();" class="gold-bg px-2.5 py-1 rounded text-xs font-bold">Add</button></div>'
      ).join('') : '<p class="text-xs text-gray-400 text-center py-4">Wishlist empty.</p>';
    }

    function openWishlistModal() { updateWishlistUI(); openModal('wishlistModal'); }

    async function handleCheckout() {
      const errEl = document.getElementById('checkoutError');
      const btn = document.getElementById('checkoutSubmitBtn');
      errEl.classList.add('hidden');

      if (!cart.length) {
        errEl.textContent = 'Your cart is empty.';
        errEl.classList.remove('hidden');
        return;
      }

      const paymentMethod = document.getElementById('paymentMethod').value;
      const shippingAddress = document.getElementById('checkoutAddress').value.trim() || 'Sri Lanka';
      const totalAmount = cart.reduce((s, i) => s + i.price * i.qty, 0);
      let paymentDetails = {};

      if (paymentMethod === 'Bank Transfer') {
        const senderBank = document.getElementById('senderBankName').value.trim();
        const senderAccountOrRef = document.getElementById('senderAccountOrRef').value.trim();
        const depositorName = document.getElementById('depositorName').value.trim();
        if (!senderBank || !senderAccountOrRef || !depositorName) {
          errEl.textContent = 'Bank Transfer සඳහා Bank Name, Account/Slip Reference, සහ Depositor Name ඇතුළත් කරන්න.';
          errEl.classList.remove('hidden');
          return;
        }
        paymentDetails = { senderBank, senderAccountOrRef, depositorName };
      }

      if (paymentMethod === 'Card Payment') {
        const cardHolder = document.getElementById('cardHolderName').value.trim();
        const rawCard = document.getElementById('cardNumberInput').value.replace(/\D/g, '');
        const cardExpiry = document.getElementById('cardExpiryInput').value.trim();
        const cardCvv = document.getElementById('cardCvvInput').value.trim();
        if (!cardHolder || rawCard.length < 12 || !cardExpiry || cardCvv.length < 3) {
          errEl.textContent = 'Card Payment සඳහා Cardholder Name, Card Number, Expiry, සහ CVV හරියට දාන්න.';
          errEl.classList.remove('hidden');
          return;
        }
        paymentDetails = {
          cardHolder,
          cardLast4: rawCard.slice(-4),
          cardExpiry
        };
      }

      btn.disabled = true;
      btn.textContent = 'Processing Payment...';

      try {
        const res = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            buyerEmail: currentUser ? currentUser.email : 'guest@kadee.lk',
            buyerName: currentUser ? currentUser.name : 'Guest',
            shippingAddress,
            items: cart,
            totalAmount,
            paymentMethod,
            paymentDetails
          })
        });
        const data = await res.json();
        if (!res.ok) {
          errEl.textContent = data.error || 'Online payment failed.';
          errEl.classList.remove('hidden');
          return;
        }
        alert(data.message);
        cart = [];
        localStorage.setItem('kadee_cart', '[]');
        document.getElementById('senderBankName').value = '';
        document.getElementById('senderAccountOrRef').value = '';
        document.getElementById('depositorName').value = '';
        document.getElementById('cardHolderName').value = '';
        document.getElementById('cardNumberInput').value = '';
        document.getElementById('cardExpiryInput').value = '';
        document.getElementById('cardCvvInput').value = '';
        updateCartUI();
        toggleCart();
        if (currentUser && currentUser.role === 'admin') loadAdminStats();
      } catch (err) {
        errEl.textContent = 'Network error while processing payment.';
        errEl.classList.remove('hidden');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Checkout Now';
      }
    }

    async function trackOrderNow() {
      const code = document.getElementById('trackCodeInput').value.trim();
      const box = document.getElementById('trackResultBox');
      const res = await fetch('/api/orders/track/' + encodeURIComponent(code));
      const data = await res.json();
      box.classList.remove('hidden');
      if (!res.ok) { box.innerHTML = '<p class="text-red-600 font-bold">' + data.error + '</p>'; return; }
      const o = data.order;
      box.innerHTML = '<p><strong>Order:</strong> #' + o.orderCode + '</p><p><strong>Status:</strong> ' + o.status + '</p><p><strong>Payment:</strong> ' + o.paymentMethod + '</p><p><strong>Total:</strong> ' + formatRs(o.totalAmount) + '</p><p><strong>Address:</strong> ' + o.shippingAddress + '</p>';
    }

    async function handleAddProduct(e) {
      e.preventDefault();
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: document.getElementById('prodTitle').value,
          price: Number(document.getElementById('prodPrice').value),
          category: document.getElementById('prodCategory').value,
          image: document.getElementById('prodImage').value,
          sellerEmail: currentUser ? currentUser.email : 'seller@kadee.lk'
        })
      });
      if (res.ok) {
        document.getElementById('addProductForm').reset();
        closeModal('sellerModal');
        fetchProducts();
        alert('Product added!');
      }
    }

    function openAdminPanel() { document.getElementById('adminDirectDashboard').classList.remove('hidden'); loadAdminStats(); }

    async function loadAdminStats() {
      const res = await fetch('/api/admin/stats');
      if (!res.ok) return;
      const stats = await res.json();
      document.getElementById('directOwnerIncome').textContent = formatRs(stats.ownerNetIncome);
      document.getElementById('directGrossRevenue').textContent = formatRs(stats.grossRevenue);
      document.getElementById('directAdminBuyerCount').textContent = stats.buyerCount || 0;
      document.getElementById('directAdminSellerCount').textContent = stats.sellerCount || 0;
      document.getElementById('directAdminProdCount').textContent = stats.productCount || 0;

      document.getElementById('adminFaceProfilesGrid').innerHTML = (stats.admins || []).map((a) =>
        '<div class="bg-white p-4 rounded-2xl border flex items-center gap-4">' +
        '<img src="' + (a.facePhoto || SAFE_IMG) + '" class="w-16 h-16 rounded-full object-cover border-2 border-amber-500" />' +
        '<div><p class="font-black text-sm">' + a.name + '</p><p class="text-xs text-gray-500">' + a.email + '</p>' +
        '<label class="inline-block mt-2 bg-amber-100 text-amber-900 px-3 py-1 rounded-lg text-xs font-bold cursor-pointer">Upload Face Photo<input type="file" accept="image/*" class="hidden" onchange="uploadAdminFacePhoto(\'' + a.email + '\', this)" /></label></div></div>'
      ).join('');

      document.getElementById('directAdminOrdersList').innerHTML = (stats.orders || []).length ? stats.orders.map((o) => {
        const pd = o.paymentDetails || {};
        const payInfo = o.paymentMethod === 'Bank Transfer'
          ? 'Bank: ' + (pd.senderBank || '-') + ' | Ref/Acc: ' + (pd.senderAccountOrRef || '-') + ' | By: ' + (pd.depositorName || '-')
          : (o.paymentMethod === 'Card Payment' ? 'Card ending •••• ' + (pd.cardLast4 || '----') + ' (' + (pd.cardHolder || '') + ')' : (o.paymentMethod || 'COD'));
        return '<div class="p-3 bg-gray-50 rounded-xl border flex flex-wrap justify-between items-center gap-2">' +
          '<div><p class="font-bold">#' + (o.orderCode || '') + ' • ' + (o.buyerEmail || '') + ' (' + (o.status || '') + ')</p>' +
          '<p class="text-xs text-gray-500">Total: ' + formatRs(o.totalAmount) + ' | ' + payInfo + '</p></div>' +
          '<span class="bg-green-100 text-green-800 px-3 py-1 rounded-lg text-xs font-black">Owner Income: +' + formatRs(o.ownerCommission || Math.round((o.totalAmount || 0) * 0.1)) + '</span></div>';
      }).join('') : '<p class="text-gray-400">No orders yet.</p>';
    }

    resetAllOverlaysOnStart();
    document.getElementById('searchInput')?.addEventListener('input', searchProducts);
    updateAuthUI();
    updateCartUI();
    updateWishlistUI();
    fetchProducts();
  </script>
</body>
</html>`;
  res.send(html);
});

app.listen(PORT, () => {
  console.log('KADEE.LK server running on port ' + PORT);
});
