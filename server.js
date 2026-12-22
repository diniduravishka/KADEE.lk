const express = require('express');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3000;
const OWNER_APPROVAL_PHONE = process.env.OWNER_APPROVAL_PHONE || '0707521138';
const SUPPORT_EMAIL = 'kadeelk890@gmail.com';
const LOGO_WATERMARK_URL = process.env.LOGO_WATERMARK_URL || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400';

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
  authProvider: { type: String, enum: ['local', 'google', 'facebook'], default: 'local' },
  phoneVerified: { type: Boolean, default: false },
  faceDescriptor: { type: Array, default: [] },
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
  sellerEmail: { type: String, default: 'kadeelk890@gmail.com' },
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

function normalizePhone(raw) {
  return String(raw || '').replace(/\D/g, '');
}

async function seedDatabase() {
  try {
    await User.findOneAndUpdate(
      { email: 'diniduravishka649@gmail.com' },
      {
        name: 'Dinidu ravishka',
        email: 'diniduravishka649@gmail.com',
        password: 'ACD172aus@kc',
        phone: OWNER_APPROVAL_PHONE,
        role: 'admin',
        authProvider: 'local',
        phoneVerified: true
      },
      { upsert: true, new: true }
    );

    await User.findOneAndUpdate(
      { email: 'maheshiiherath35@gmail.com' },
      {
        name: 'Maheshi herath',
        email: 'maheshiiherath35@gmail.com',
        password: 'PMD1512hmp#@qc',
        phone: OWNER_APPROVAL_PHONE,
        role: 'admin',
        authProvider: 'local',
        phoneVerified: true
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
          sellerEmail: SUPPORT_EMAIL,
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
          sellerEmail: SUPPORT_EMAIL,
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
          sellerEmail: SUPPORT_EMAIL,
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
          sellerEmail: SUPPORT_EMAIL,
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
          sellerEmail: SUPPORT_EMAIL,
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
          sellerEmail: SUPPORT_EMAIL,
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

app.post('/api/otp/send', function (req, res) {
  const phone = normalizePhone(req.body.phone);
  if (phone.length < 9) {
    return res.status(400).json({ error: 'Valid phone number is required for OTP verification.' });
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  otpStore.set(phone, { code: code, expiresAt: Date.now() + 5 * 60 * 1000 });
  console.log('[OTP] Sent to ' + phone + ' (webhook/SMS ready)');
  return res.json({ success: true, message: 'OTP sent to your phone number.', devOtp: code });
});

app.post('/api/register', async function (req, res) {
  try {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const password = (req.body.password || '').trim();
    const phone = normalizePhone(req.body.phone);
    const otp = String(req.body.otp || '').trim();
    const requestedRole = (req.body.role || 'buyer').toLowerCase();

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ error: 'Name, email, phone, and password are required!' });
    }

    const otpRecord = otpStore.get(phone);
    if (!otpRecord || otpRecord.expiresAt < Date.now() || otpRecord.code !== otp) {
      return res.status(400).json({ error: 'Invalid or expired Phone OTP!' });
    }

    const existingUser = await User.findOne({ email: email });
    if (existingUser) {
      return res.status(400).json({ error: 'This email is already registered!' });
    }

    otpStore.delete(phone);
    const assignedRole = requestedRole === 'seller' ? 'seller' : 'buyer';
    const newUser = new User({
      name: name,
      email: email,
      password: password,
      phone: phone,
      role: assignedRole,
      authProvider: 'local',
      phoneVerified: true
    });

    await newUser.save();
    res.json({
      success: true,
      message: (assignedRole === 'seller' ? 'Seller' : 'Buyer') + ' account verified and created!',
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        role: newUser.role,
        authProvider: newUser.authProvider
      }
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

app.post('/api/auth/social', async function (req, res) {
  try {
    const provider = req.body.provider === 'facebook' ? 'facebook' : 'google';
    const email = (req.body.email || '').trim().toLowerCase();
    const name = (req.body.name || (provider === 'google' ? 'Google User' : 'Facebook User')).trim();
    const requestedRole = req.body.role === 'seller' ? 'seller' : 'buyer';

    if (!email) {
      return res.status(400).json({ error: 'Email is required for social login.' });
    }

    let user = await User.findOne({ email: email });
    if (!user) {
      user = new User({
        name: name,
        email: email,
        password: 'SOCIAL_' + Date.now() + '_' + Math.random().toString(36).slice(2),
        role: requestedRole,
        authProvider: provider,
        phoneVerified: false
      });
      await user.save();
    }

    res.json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        authProvider: user.authProvider
      }
    });
  } catch (err) {
    console.error('Social login error:', err);
    res.status(500).json({ error: 'Social login failed.' });
  }
});

app.post('/api/login', async function (req, res) {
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
      authProvider: user.authProvider || 'local',
      faceDescriptor: user.faceDescriptor || []
    };

    if (user.role === 'admin') {
      const requestId = 'ADM-' + Date.now() + '-' + Math.floor(1000 + Math.random() * 9000);
      approvalRequests.set(requestId, {
        requestId: requestId,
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
        requestId: requestId,
        messageToOwner: 'Approval requested for admin "' + user.name + '" (' + user.email + ') on KADEE.LK. Allow login? (OK / Cancel)',
        user: safeUser
      });
    }

    res.json({ success: true, requiresSecurityVerification: false, user: safeUser });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/admin/owner-decision', function (req, res) {
  const requestId = req.body.requestId;
  const approved = Boolean(req.body.approved);
  const reqObj = approvalRequests.get(requestId);
  if (!reqObj) return res.status(404).json({ error: 'Approval request not found or expired.' });

  reqObj.decision = approved ? 'approved' : 'rejected';
  approvalRequests.set(requestId, reqObj);

  res.json({
    success: true,
    decision: reqObj.decision,
    message: approved
      ? 'Approval granted. Admin can now enter.'
      : 'Approval cancelled. Admin login blocked!'
  });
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
    const oldPrice = req.body.oldPrice;
    const category = req.body.category;
    const image = req.body.image;
    const description = req.body.description;
    const stock = req.body.stock;
    const isFlashDeal = req.body.isFlashDeal;
    const sellerEmail = req.body.sellerEmail;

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
      sellerEmail: String(sellerEmail || SUPPORT_EMAIL).toLowerCase()
    });
    await newProduct.save();
    res.json({ success: true, message: 'Product added successfully!', product: newProduct });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add product' });
  }
});

app.post('/api/checkout', async function (req, res) {
  try {
    const buyerEmail = req.body.buyerEmail;
    const buyerName = req.body.buyerName;
    const phone = req.body.phone;
    const address = req.body.address;
    const items = req.body.items;
    const totalAmount = req.body.totalAmount;
    const paymentMethod = req.body.paymentMethod;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty!' });
    }

    const subtotal = Number(totalAmount) || 0;
    const deliveryFee = subtotal >= 15000 ? 0 : 350;
    const finalTotal = subtotal + deliveryFee;
    const ownerCommission = Math.round(subtotal * 0.10);
    const orderId = 'KDK-' + Math.floor(100000 + Math.random() * 900000);

    const newOrder = new Order({
      orderId: orderId,
      buyerEmail: String(buyerEmail || 'guest@kadee.lk').toLowerCase(),
      buyerName: buyerName || 'Customer',
      phone: phone || '',
      address: address || 'Sri Lanka',
      items: items,
      subtotal: subtotal,
      deliveryFee: deliveryFee,
      totalAmount: finalTotal,
      ownerCommission: ownerCommission,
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

app.get('/api/orders/track', async function (req, res) {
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

    res.json({ success: true, orders: orders });
  } catch (err) {
    res.status(500).json({ error: 'Failed to track order.' });
  }
});

app.patch('/api/orders/:orderId/status', async function (req, res) {
  try {
    const status = req.body.status;
    const updated = await Order.findOneAndUpdate(
      { orderId: req.params.orderId },
      { status: status },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Order not found.' });
    res.json({ success: true, order: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status.' });
  }
});

app.post('/api/support', async function (req, res) {
  try {
    const name = req.body.name;
    const email = req.body.email;
    const phone = req.body.phone;
    const subject = req.body.subject;
    const message = req.body.message;

    if (!name || !message) {
      return res.status(400).json({ error: 'Name and message are required.' });
    }
    const ticket = new SupportTicket({ name: name, email: email, phone: phone, subject: subject, message: message });
    await ticket.save();
    res.json({ success: true, message: 'Support request sent! Our team will contact you shortly.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit support request.' });
  }
});

app.get('/api/admin/stats', async function (req, res) {
  try {
    const users = await User.find({}, { password: 0, faceDescriptor: 0 }).sort({ date: -1 });
    const buyers = users.filter(function (u) { return u.role === 'buyer'; });
    const localBuyers = buyers.filter(function (u) { return (u.authProvider || 'local') === 'local'; });
    const sellers = users.filter(function (u) { return u.role === 'seller'; });
    const admins = users.filter(function (u) { return u.role === 'admin'; });
    const socialAccounts = users.filter(function (u) {
      return u.authProvider === 'google' || u.authProvider === 'facebook';
    });

    const products = await Product.find({}).sort({ createdAt: -1 });
    const orders = await Order.find({}).sort({ date: -1 });
    const tickets = await SupportTicket.find({}).sort({ date: -1 });

    const sellersWithItems = sellers.map(function (s) {
      const sEmail = String(s.email || '').toLowerCase();
      const sItems = products.filter(function (p) {
        return String(p.sellerEmail || '').toLowerCase() === sEmail;
      });
      return {
        _id: s._id,
        name: s.name,
        email: s.email,
        phone: s.phone ? '07* *******' : 'Not provided',
        items: sItems.map(function (item) {
          return {
            _id: item._id,
            title: item.title,
            price: Number(item.price) || 0,
            category: item.category,
            stock: item.stock
          };
        })
      };
    });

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
      totalUsers: users.length,
      buyerCount: buyers.length,
      localBuyerCount: localBuyers.length,
      sellerCount: sellers.length,
      adminCount: admins.length,
      socialAccountCount: socialAccounts.length,
      buyers: buyers,
      sellers: sellersWithItems,
      productCount: products.length,
      grossSales: grossSales,
      ownerIncome: ownerIncome,
      products: products,
      orders: orders,
      tickets: tickets
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

app.get('/', function (req, res) {
  res.send('<!DOCTYPE html>' +
    '<html lang="en">' +
    '<head>' +
    '<meta charset="UTF-8" />' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />' +
    '<title>KADEE.LK Sri Lanka Luxury Online Marketplace</title>' +
    '<script src="https://cdn.tailwindcss.com"></script>' +
    '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />' +
    '<style>' +
    'body { font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background-color: #090909; color: #fff; overflow-x: hidden; }' +
    '.gold-text { color: #f3ba2f; }' +
    '.gold-bg { background: linear-gradient(135deg, #f5d77f 0%, #d4af37 50%, #aa820a 100%); color: #000; }' +
    '.luxury-curved-bg { background: radial-gradient(circle at top right, rgba(243, 186, 47, 0.24) 0%, rgba(212, 160, 23, 0.08) 38%, transparent 65%), radial-gradient(circle at 12% 18%, rgba(243, 186, 47, 0.18) 0%, transparent 45%), linear-gradient(135deg, #0b0b0b 0%, #050505 100%); min-height: 100vh; }' +
    '.auth-watermark { position: absolute; inset: 0; background-image: url("' + LOGO_WATERMARK_URL + '"); background-size: 220px; background-repeat: no-repeat; background-position: center 20px; filter: blur(6px); opacity: 0.12; pointer-events: none; }' +
    '</style>' +
    '</head>' +
    '<body class="luxury-curved-bg text-white">' +
    '<div class="bg-[#101010] text-xs py-2 px-4 md:px-8 flex flex-wrap justify-between items-center border-b border-zinc-800 relative z-20 gap-2">' +
    '<div class="flex items-center space-x-5 text-zinc-300">' +
    '<span class="hidden sm:inline"><i class="fa-solid fa-envelope gold-text mr-1"></i> ' + SUPPORT_EMAIL + '</span>' +
    '<span class="hidden lg:inline text-amber-300 font-semibold"><i class="fa-solid fa-truck-fast mr-1"></i> Free Delivery over Rs. 15,000</span>' +
    '</div>' +
    '<div class="flex space-x-4 items-center font-medium">' +
    '<span id="userDisplay" class="text-amber-300 font-bold"></span>' +
    '<button type="button" onclick="openTrackOrderModal()" class="hover:gold-text transition cursor-pointer">Track Order</button>' +
    '<span class="text-zinc-600">|</span>' +
    '<button type="button" onclick="openHelpModal()" class="hover:gold-text transition cursor-pointer">Help</button>' +
    '<span class="text-zinc-600">|</span>' +
    '<button type="button" onclick="openAboutModal()" class="hover:gold-text transition cursor-pointer">About Us</button>' +
    '</div>' +
    '</div>' +
    '<header id="mainHeader" class="bg-[#0b0b0b]/95 backdrop-blur-md py-4 shadow-xl sticky top-0 z-40 border-b border-zinc-800">' +
    '<div class="container mx-auto px-4 md:px-6 flex items-center justify-between gap-4">' +
    '<a href="/" class="text-2xl md:text-3xl font-black tracking-wider flex items-center gap-2 shrink-0">' +
    '<div class="gold-bg p-2 rounded-xl shadow"><i class="fa-solid fa-store"></i></div>' +
    'KADEE<span class="gold-text">.LK</span>' +
    '</a>' +
    '<form onsubmit="event.preventDefault(); searchProducts();" autocomplete="off" class="flex-1 max-w-2xl relative hidden md:flex" id="searchBarContainer">' +
    '<input type="text" id="searchInput" name="kadee_product_search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Search mobiles, fashion, electronics, deals..." class="w-full py-3 px-5 rounded-l-xl text-gray-900 focus:outline-none shadow-inner font-medium" />' +
    '<button type="button" onclick="searchProducts()" class="gold-bg px-7 py-3 rounded-r-xl font-extrabold hover:opacity-90 transition shadow cursor-pointer"><i class="fa-solid fa-search"></i></button>' +
    '</form>' +
    '<div class="flex items-center space-x-3 md:space-x-5">' +
    '<button type="button" id="wishlistBtn" onclick="openWishlistModal()" class="relative bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer" title="Wishlist">' +
    '<i class="fa-solid fa-heart text-red-500"></i>' +
    '<span id="wishlistCount" class="bg-amber-400 text-black rounded-full px-1.5 py-0.5 text-[10px] font-black">0</span>' +
    '</button>' +
    '<button type="button" id="sellerDashboardBtn" onclick="openSellerModal()" class="hidden gold-bg text-black px-3.5 py-2 rounded-xl font-bold text-xs md:text-sm shadow transition flex items-center gap-1.5 cursor-pointer">' +
    '<i class="fa-solid fa-box-archive"></i> Seller Hub' +
    '</button>' +
    '<button type="button" id="authBtn" onclick="openAuthModal(\'login\')" class="flex items-center gap-2 hover:gold-text font-semibold text-xs md:text-sm cursor-pointer">' +
    '<i class="fa-solid fa-user text-lg gold-text"></i> <span>Login / Register</span>' +
    '</button>' +
    '<button type="button" id="logoutBtn" onclick="logout()" class="hidden bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-xl font-bold text-xs md:text-sm cursor-pointer">Logout</button>' +
    '<div id="cartIconWrapper" class="cursor-pointer flex items-center gap-2 gold-bg text-black px-3.5 py-2 rounded-xl transition shadow font-bold" onclick="toggleCart()">' +
    '<i class="fa-solid fa-cart-shopping text-lg"></i>' +
    '<span id="cartCount" class="bg-black text-amber-300 rounded-full px-2 py-0.5 text-xs font-black">0</span>' +
    '<span id="cartTotalText" class="font-extrabold text-xs md:text-sm hidden sm:inline">Rs. 0</span>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '</header>' +
    '<nav id="categoriesNav" class="bg-[#121212] border-b border-zinc-800 shadow-sm sticky top-[72px] z-30">' +
    '<div class="container mx-auto px-4 md:px-6 py-2.5 flex items-center justify-between overflow-x-auto text-xs md:text-sm font-bold text-zinc-300 gap-4">' +
    '<div class="flex space-x-5 md:space-x-7 items-center whitespace-nowrap">' +
    '<button type="button" onclick="filterCategory(\'All\')" class="gold-bg text-black px-4 py-1.5 rounded-xl flex items-center gap-2 shadow font-extrabold cursor-pointer"><i class="fa-solid fa-bars"></i> All Categories</button>' +
    '<button type="button" onclick="resetHomeView()" class="hover:gold-text flex items-center gap-1 cursor-pointer"><i class="fa-solid fa-house gold-text"></i> Home</button>' +
    '<button type="button" onclick="filterFlashDeals()" class="hover:gold-text flex items-center gap-1 text-amber-300 cursor-pointer"><i class="fa-solid fa-bolt"></i> Flash Deals</button>' +
    '<button type="button" onclick="openTrackOrderModal()" class="hover:gold-text flex items-center gap-1 cursor-pointer"><i class="fa-solid fa-location-dot gold-text"></i> Track Order</button>' +
    '<button type="button" onclick="openMyOrdersModal()" class="hover:gold-text flex items-center gap-1 cursor-pointer"><i class="fa-solid fa-box gold-text"></i> My Orders</button>' +
    '<button type="button" onclick="openHelpModal()" class="hover:gold-text flex items-center gap-1 cursor-pointer"><i class="fa-solid fa-headset gold-text"></i> Help</button>' +
    '<button type="button" onclick="openAboutModal()" class="hover:gold-text flex items-center gap-1 cursor-pointer"><i class="fa-solid fa-circle-info gold-text"></i> About Us</button>' +
    '</div>' +
    '</div>' +
    '</nav>' +
    '<!-- ADMIN PANEL -->' +
    '<div id="adminDirectDashboard" class="hidden container mx-auto px-4 md:px-6 my-8 text-gray-900">' +
    '<div class="bg-white p-6 md:p-8 rounded-3xl shadow-2xl border-2 border-amber-500">' +
    '<div class="flex flex-wrap justify-between items-center mb-6 pb-4 border-b gap-4">' +
    '<div>' +
    '<h3 class="text-2xl md:text-3xl font-black text-black flex items-center gap-3">' +
    '<i class="fa-solid fa-shield-halved text-amber-600"></i> KADEE.LK Master Admin & Owner Hub' +
    '</h3>' +
    '<p class="text-xs text-gray-500 mt-1">Security Approval: <b>Protected Owner Flow</b></p>' +
    '</div>' +
    '<div class="flex items-center gap-3 flex-wrap">' +
    '<button type="button" onclick="logout()" class="bg-red-600 text-white px-4 py-2 rounded-xl font-bold text-xs hover:bg-red-700 transition cursor-pointer">Logout Admin</button>' +
    '</div>' +
    '</div>' +
    '<div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">' +
    '<div class="bg-gradient-to-r from-zinc-900 to-black text-white p-6 rounded-2xl border border-amber-400 shadow-lg flex justify-between items-center">' +
    '<div>' +
    '<p class="text-xs uppercase tracking-wider text-amber-300 font-bold">Owner Net Income (10% Commission)</p>' +
    '<p id="ownerIncomeAmount" class="text-3xl md:text-4xl font-black gold-text mt-2">Rs. 0</p>' +
    '</div>' +
    '<div class="gold-bg p-4 rounded-2xl text-black text-2xl"><i class="fa-solid fa-sack-dollar"></i></div>' +
    '</div>' +
    '<div class="bg-amber-50 p-6 rounded-2xl border border-amber-300 shadow flex justify-between items-center">' +
    '<div>' +
    '<p class="text-xs uppercase tracking-wider text-amber-900 font-bold">Total Marketplace Gross Sales</p>' +
    '<p id="grossSalesAmount" class="text-3xl md:text-4xl font-black text-gray-900 mt-2">Rs. 0</p>' +
    '</div>' +
    '<div class="bg-amber-500 text-white p-4 rounded-2xl text-2xl"><i class="fa-solid fa-chart-line"></i></div>' +
    '</div>' +
    '</div>' +
    '<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">' +
    '<div class="bg-gray-50 p-4 rounded-2xl border text-center"><h4 class="text-gray-500 font-semibold text-xs uppercase">Total Users</h4><p id="directAdminTotalUsers" class="text-2xl font-black text-black mt-1">0</p></div>' +
    '<div class="bg-purple-50 p-4 rounded-2xl border border-purple-100 text-center"><h4 class="text-gray-500 font-semibold text-xs uppercase">Admins</h4><p id="directAdminCount" class="text-2xl font-black text-purple-700 mt-1">0</p></div>' +
    '<div class="bg-blue-50 p-4 rounded-2xl border border-blue-100 text-center"><h4 class="text-gray-500 font-semibold text-xs uppercase">Local Buyers</h4><p id="directAdminBuyerCount" class="text-2xl font-black text-blue-700 mt-1">0</p></div>' +
    '<div class="bg-amber-50 p-4 rounded-2xl border border-amber-200 text-center"><h4 class="text-gray-500 font-semibold text-xs uppercase">Sellers</h4><p id="directAdminSellerCount" class="text-2xl font-black text-amber-600 mt-1">0</p></div>' +
    '<div class="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 text-center"><h4 class="text-gray-500 font-semibold text-xs uppercase">Social Accounts</h4><p id="directAdminSocialCount" class="text-2xl font-black text-emerald-700 mt-1">0</p></div>' +
    '<div class="bg-orange-50 p-4 rounded-2xl border border-orange-100 text-center"><h4 class="text-gray-500 font-semibold text-xs uppercase">Products</h4><p id="directAdminProdCount" class="text-2xl font-black text-orange-600 mt-1">0</p></div>' +
    '</div>' +
    '<h4 class="font-black text-xl mb-3 text-gray-900 flex items-center gap-2"><i class="fa-solid fa-store text-amber-600"></i> Sellers Details & Items Sold</h4>' +
    '<div id="adminSellersList" class="space-y-4 text-sm mb-8"><p class="text-gray-400">Loading sellers...</p></div>' +
    '<h4 class="font-black text-xl mb-3 text-gray-900 flex items-center gap-2"><i class="fa-solid fa-users text-blue-600"></i> Buyers Details</h4>' +
    '<div id="adminBuyersList" class="space-y-3 text-sm mb-8"><p class="text-gray-400">Loading buyers...</p></div>' +
    '<h4 class="font-black text-xl mb-3 text-gray-900 flex items-center gap-2"><i class="fa-solid fa-receipt text-green-600"></i> Customer Orders</h4>' +
    '<div id="directAdminOrdersList" class="space-y-3 text-sm mb-8"><p class="text-gray-400">Loading orders...</p></div>' +
    '<h4 class="font-black text-xl mb-3 text-gray-900 flex items-center gap-2"><i class="fa-solid fa-headset text-purple-600"></i> Support Messages</h4>' +
    '<div id="directAdminTicketsList" class="space-y-3 text-sm"><p class="text-gray-400">No support messages yet.</p></div>' +
    '</div>' +
    '</div>' +
    '<div id="heroBanner" class="container mx-auto px-4 md:px-6 mt-6 relative z-10">' +
    '<div class="relative rounded-3xl overflow-hidden border border-amber-500/40 shadow-2xl bg-[#121212]">' +
    '<div id="bannerSlidesTrack" class="flex transition-transform duration-500 ease-out">' +
    '<div class="min-w-full p-6 md:p-12 flex flex-col md:flex-row justify-between items-center bg-gradient-to-r from-[#111111] via-[#181409] to-[#111111]">' +
    '<div class="max-w-xl">' +
    '<span class="inline-block gold-bg text-xs font-black px-3 py-1 rounded-full mb-3">SRI LANKA LUXURY MARKETPLACE</span>' +
    '<h1 class="text-3xl md:text-5xl font-black mb-3 leading-tight">Welcome to <span class="gold-text">KADEE.LK</span></h1>' +
    '<p class="text-base md:text-lg font-bold text-zinc-200 mb-2">Shop Smart. Buy Genuine. Live Better.</p>' +
    '<p class="text-zinc-400 text-xs md:text-sm mb-6">Verified sellers, flash deals, cash on delivery & fast islandwide shipping.</p>' +
    '<div class="flex flex-wrap gap-3">' +
    '<button type="button" onclick="scrollToProducts()" class="gold-bg font-extrabold px-6 py-3 rounded-2xl shadow-xl hover:opacity-90 transition text-sm cursor-pointer">Shop Now</button>' +
    '<button type="button" onclick="openAuthModal(\'register\')" class="bg-zinc-800 hover:bg-zinc-700 border border-amber-500/40 text-amber-300 font-bold px-6 py-3 rounded-2xl transition text-sm cursor-pointer">Join as Buyer / Seller</button>' +
    '</div>' +
    '</div>' +
    '<div class="mt-8 md:mt-0 bg-black/60 p-6 md:p-8 rounded-3xl border border-amber-500/30 text-center max-w-xs">' +
    '<i class="fa-solid fa-bag-shopping text-6xl gold-text mb-3"></i>' +
    '<p class="font-extrabold text-sm">Express Cart & Easy Returns</p>' +
    '<p class="text-xs text-zinc-400 mt-1">100% Buyer Protection on KADEE.LK</p>' +
    '</div>' +
    '</div>' +
    '<div class="min-w-full p-6 md:p-12 flex flex-col md:flex-row justify-between items-center bg-gradient-to-r from-[#141005] via-[#221206] to-[#111111]">' +
    '<div class="max-w-xl">' +
    '<span class="inline-block bg-red-600 text-white text-xs font-black px-3 py-1 rounded-full mb-3">FLASH DEALS LIVE</span>' +
    '<h2 class="text-3xl md:text-5xl font-black mb-3">Up to <span class="gold-text">30% OFF</span> Mobiles & Tech</h2>' +
    '<p class="text-zinc-300 text-sm mb-6">Grab limited-stock smartphones, earbuds, and smartwatches before they sell out!</p>' +
    '<button type="button" onclick="filterFlashDeals(); scrollToProducts();" class="gold-bg font-extrabold px-7 py-3 rounded-2xl shadow-xl hover:opacity-90 transition text-sm cursor-pointer">Explore Flash Deals</button>' +
    '</div>' +
    '<div class="mt-8 md:mt-0 bg-black/60 p-6 md:p-8 rounded-3xl border border-amber-500/30 text-center max-w-xs">' +
    '<i class="fa-solid fa-mobile-screen-button text-6xl gold-text mb-3"></i>' +
    '<p class="font-extrabold text-sm">Official Warranty Items</p>' +
    '<p class="text-xs text-zinc-400 mt-1">Limited time promotional prices</p>' +
    '</div>' +
    '</div>' +
    '<div class="min-w-full p-6 md:p-12 flex flex-col md:flex-row justify-between items-center bg-gradient-to-r from-[#0e1218] via-[#141923] to-[#111111]">' +
    '<div class="max-w-xl">' +
    '<span class="inline-block gold-bg text-xs font-black px-3 py-1 rounded-full mb-3">SELLER HUB OPEN</span>' +
    '<h2 class="text-3xl md:text-5xl font-black mb-3">Sell on <span class="gold-text">KADEE.LK</span></h2>' +
    '<p class="text-zinc-300 text-sm mb-6">Create a Seller account, list your products in minutes, and reach buyers across Sri Lanka.</p>' +
    '<button type="button" onclick="openAuthModal(\'register\', \'seller\')" class="gold-bg font-extrabold px-7 py-3 rounded-2xl shadow-xl hover:opacity-90 transition text-sm cursor-pointer">Start Selling Today</button>' +
    '</div>' +
    '<div class="mt-8 md:mt-0 bg-black/60 p-6 md:p-8 rounded-3xl border border-amber-500/30 text-center max-w-xs">' +
    '<i class="fa-solid fa-chart-simple text-6xl gold-text mb-3"></i>' +
    '<p class="font-extrabold text-sm">Grow Your Business Fast</p>' +
    '<p class="text-xs text-zinc-400 mt-1">Simple product publishing & order tracking</p>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<button type="button" onclick="prevSlide()" class="absolute left-3 top-1/2 -translate-y-1/2 bg-black/70 hover:bg-black text-amber-400 w-10 h-10 rounded-full flex items-center justify-center border border-amber-500/30 cursor-pointer"><i class="fa-solid fa-chevron-left"></i></button>' +
    '<button type="button" onclick="nextSlide()" class="absolute right-3 top-1/2 -translate-y-1/2 bg-black/70 hover:bg-black text-amber-400 w-10 h-10 rounded-full flex items-center justify-center border border-amber-500/30 cursor-pointer"><i class="fa-solid fa-chevron-right"></i></button>' +
    '<div class="flex justify-center gap-2 py-3 bg-black/40" id="bannerDots">' +
    '<button type="button" onclick="goToSlide(0)" class="w-3 h-3 rounded-full bg-amber-400 cursor-pointer"></button>' +
    '<button type="button" onclick="goToSlide(1)" class="w-3 h-3 rounded-full bg-zinc-600 cursor-pointer"></button>' +
    '<button type="button" onclick="goToSlide(2)" class="w-3 h-3 rounded-full bg-zinc-600 cursor-pointer"></button>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<div id="categoryIconsRow" class="container mx-auto px-4 md:px-6 my-8 relative z-10">' +
    '<div class="bg-[#121212] p-5 rounded-3xl grid grid-cols-3 sm:grid-cols-5 md:grid-cols-10 gap-3 text-center border border-zinc-800 shadow-xl">' +
    '<div onclick="filterCategory(\'Mobiles\')" class="cursor-pointer group"><div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-mobile-screen text-lg gold-text group-hover:text-black"></i></div><span class="text-xs font-semibold">Mobiles</span></div>' +
    '<div onclick="filterCategory(\'Laptops\')" class="cursor-pointer group"><div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-laptop text-lg gold-text group-hover:text-black"></i></div><span class="text-xs font-semibold">Laptops</span></div>' +
    '<div onclick="filterCategory(\'Electronics\')" class="cursor-pointer group"><div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-plug text-lg gold-text group-hover:text-black"></i></div><span class="text-xs font-semibold">Electronics</span></div>' +
    '<div onclick="filterCategory(\'Fashion\')" class="cursor-pointer group"><div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-shirt text-lg gold-text group-hover:text-black"></i></div><span class="text-xs font-semibold">Fashion</span></div>' +
    '<div onclick="filterCategory(\'Home\')" class="cursor-pointer group"><div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-house text-lg gold-text group-hover:text-black"></i></div><span class="text-xs font-semibold">Home</span></div>' +
    '<div onclick="filterCategory(\'Beauty\')" class="cursor-pointer group"><div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-spray-can-sparkles text-lg gold-text group-hover:text-black"></i></div><span class="text-xs font-semibold">Beauty</span></div>' +
    '<div onclick="filterCategory(\'Sports\')" class="cursor-pointer group"><div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-futbol text-lg gold-text group-hover:text-black"></i></div><span class="text-xs font-semibold">Sports</span></div>' +
    '<div onclick="filterCategory(\'Toys\')" class="cursor-pointer group"><div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-gamepad text-lg gold-text group-hover:text-black"></i></div><span class="text-xs font-semibold">Toys</span></div>' +
    '<div onclick="filterCategory(\'Books\')" class="cursor-pointer group"><div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-book text-lg gold-text group-hover:text-black"></i></div><span class="text-xs font-semibold">Books</span></div>' +
    '<div onclick="filterCategory(\'All\')" class="cursor-pointer group"><div class="bg-white/5 group-hover:gold-bg p-3.5 rounded-2xl transition mx-auto w-12 h-12 flex items-center justify-center mb-1.5"><i class="fa-solid fa-ellipsis text-lg gold-text group-hover:text-black"></i></div><span class="text-xs font-semibold">All</span></div>' +
    '</div>' +
    '</div>' +
    '<main id="mainProductSection" class="container mx-auto px-4 md:px-6 my-8 relative z-10">' +
    '<div class="flex flex-wrap justify-between items-center mb-6 gap-3">' +
    '<h2 id="sectionHeading" class="text-xl font-bold flex items-center gap-2"><i class="fa-solid fa-star gold-text"></i> Featured Products</h2>' +
    '<div class="flex items-center gap-3">' +
    '<select id="sortProductsSelect" onchange="applySortAndRender()" class="bg-[#161616] text-xs text-zinc-200 border border-zinc-700 rounded-xl px-3 py-2 outline-none">' +
    '<option value="default">Sort: Featured</option>' +
    '<option value="price-asc">Price: Low to High</option>' +
    '<option value="price-desc">Price: High to Low</option>' +
    '</select>' +
    '<button type="button" onclick="filterCategory(\'All\')" class="text-sm font-semibold text-zinc-400 hover:gold-text flex items-center gap-1 cursor-pointer">View All</button>' +
    '</div>' +
    '</div>' +
    '<div id="productGrid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">' +
    '<div class="text-center col-span-full py-16 text-zinc-400 font-medium">Loading products...</div>' +
    '</div>' +
    '</main>' +
    '<footer class="bg-[#121212] pt-12 pb-6 border-t border-zinc-800 mt-16 text-sm relative z-10">' +
    '<div class="container mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">' +
    '<div>' +
    '<a href="/" class="text-2xl font-black tracking-wider flex items-center gap-2 mb-3"><div class="gold-bg p-1.5 rounded-lg shadow"><i class="fa-solid fa-store"></i></div>KADEE<span class="gold-text">.LK</span></a>' +
    '<p class="text-zinc-400 text-xs">Sri Lanka online shopping platform for electronics, fashion & lifestyle.</p>' +
    '</div>' +
    '<div>' +
    '<h4 class="font-bold mb-3 text-white">Quick Links</h4>' +
    '<ul class="space-y-2 text-zinc-400 text-xs">' +
    '<li><button type="button" onclick="resetHomeView()" class="hover:gold-text cursor-pointer">Home</button></li>' +
    '<li><button type="button" onclick="openTrackOrderModal()" class="hover:gold-text cursor-pointer">Track Order</button></li>' +
    '<li><button type="button" onclick="openHelpModal()" class="hover:gold-text cursor-pointer">Help & Support</button></li>' +
    '<li><button type="button" onclick="openAboutModal()" class="hover:gold-text cursor-pointer">About Us</button></li>' +
    '</ul>' +
    '</div>' +
    '<div>' +
    '<h4 class="font-bold mb-3 text-white">Customer Support</h4>' +
    '<ul class="space-y-2 text-zinc-400 text-xs">' +
    '<li>' + SUPPORT_EMAIL + '</li>' +
    '</ul>' +
    '</div>' +
    '<div>' +
    '<h4 class="font-bold mb-3 text-white">KADEE.LK</h4>' +
    '<p class="text-zinc-400 text-xs">Fast islandwide delivery across Sri Lanka.</p>' +
    '</div>' +
    '</div>' +
    '<div class="container mx-auto px-6 pt-6 border-t border-zinc-800 text-center text-xs text-zinc-400">&copy; 2026 KADEE.LK. All rights reserved.</div>' +
    '</footer>' +
    '<!-- AUTH MODAL -->' +
    '<div id="authModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">' +
    '<div class="bg-white p-7 md:p-8 rounded-3xl w-full max-w-md shadow-2xl relative border-2 border-amber-500 overflow-hidden">' +
    '<div class="auth-watermark"></div>' +
    '<div class="relative z-10">' +
    '<button type="button" onclick="closeAuthModal()" class="absolute top-0 right-0 text-gray-400 hover:text-black font-bold text-2xl cursor-pointer">&times;</button>' +
    '<h3 id="authTitle" class="text-2xl font-black mb-5 text-black">Login to KADEE.LK</h3>' +
    '<div id="registerFields" class="hidden space-y-3 mb-4">' +
    '<div><label class="block text-xs font-bold text-gray-600 mb-1">Full Name *</label><input type="text" id="regName" autocomplete="off" placeholder="Your name" class="w-full p-3 border rounded-xl outline-none text-sm bg-white/90" /></div>' +
    '<div><label class="block text-xs font-bold text-gray-600 mb-1">Phone Number *</label><div class="flex gap-2"><input type="text" id="regPhone" autocomplete="off" placeholder="07* *******" class="flex-1 p-3 border rounded-xl outline-none text-sm bg-white/90" /><button type="button" onclick="sendRegisterOtp()" class="bg-zinc-900 text-amber-300 px-3 rounded-xl text-xs font-bold cursor-pointer">Send OTP</button></div></div>' +
    '<div><label class="block text-xs font-bold text-gray-600 mb-1">Phone OTP *</label><input type="text" id="regOtp" autocomplete="off" placeholder="6-digit OTP" class="w-full p-3 border rounded-xl outline-none text-sm bg-white/90" /></div>' +
    '<div><label class="block text-xs font-bold text-gray-600 mb-1">Account Type *</label><select id="regRole" class="w-full p-3 border rounded-xl outline-none text-sm font-semibold bg-white/90"><option value="buyer">Buyer Account</option><option value="seller">Seller Account</option></select></div>' +
    '</div>' +
    '<div class="space-y-3 mb-5">' +
    '<div><label id="authEmailLabel" class="block text-xs font-bold text-gray-600 mb-1">Username / Email *</label><input type="text" id="authEmail" autocomplete="off" placeholder="_____@gmail.com" class="w-full p-3 border rounded-xl outline-none text-sm bg-white/90" /></div>' +
    '<div><label class="block text-xs font-bold text-gray-600 mb-1">Password *</label><input type="password" id="authPassword" autocomplete="new-password" placeholder="••••••••" class="w-full p-3 border rounded-xl outline-none text-sm bg-white/90" /></div>' +
    '</div>' +
    '<button type="button" onclick="handleAuthSubmit()" id="authSubmitBtn" class="w-full gold-bg py-3 rounded-xl font-extrabold hover:opacity-90 transition shadow-lg text-sm cursor-pointer">Login</button>' +
    '<div class="grid grid-cols-2 gap-2 mt-3">' +
    '<button type="button" onclick="socialLogin(\'google\')" class="border border-gray-300 bg-white/90 hover:bg-gray-50 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"><i class="fa-brands fa-google text-red-500"></i> Google</button>' +
    '<button type="button" onclick="socialLogin(\'facebook\')" class="border border-gray-300 bg-white/90 hover:bg-gray-50 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"><i class="fa-brands fa-facebook text-blue-600"></i> Facebook</button>' +
    '</div>' +
    '<p class="text-sm text-center mt-5 text-gray-600"><span id="authToggleText">Don\'t have an account?</span><button type="button" onclick="toggleAuthMode()" id="authToggleBtn" class="font-extrabold underline ml-1 text-amber-700 cursor-pointer">Register here</button></p>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<!-- ADMIN APPROVAL MODAL -->' +
    '<div id="adminSecurityModal" class="fixed inset-0 bg-black/90 backdrop-blur-md hidden z-50 flex justify-center items-center p-4 text-gray-900">' +
    '<div class="bg-white p-6 md:p-8 rounded-3xl w-full max-w-md shadow-2xl relative border-2 border-amber-500">' +
    '<button type="button" onclick="cancelAdminSecurityProcess()" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl cursor-pointer">&times;</button>' +
    '<h3 class="text-xl font-black text-black mb-2">Owner Approval Required</h3>' +
    '<p id="ownerPromptText" class="text-xs text-gray-800 bg-amber-50 p-4 rounded-xl border border-amber-300 mb-4 font-semibold"></p>' +
    '<div class="flex gap-2">' +
    '<button type="button" onclick="respondToOwnerApproval(true)" class="flex-1 bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-xl font-bold text-xs cursor-pointer">OK (Allow Login)</button>' +
    '<button type="button" onclick="respondToOwnerApproval(false)" class="flex-1 bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-xl font-bold text-xs cursor-pointer">Cancel (Block Login)</button>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<div id="sellerModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">' +
    '<div class="bg-white p-7 rounded-3xl w-full max-w-md shadow-2xl relative border-2 border-amber-500">' +
    '<button type="button" onclick="closeSellerModal()" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl cursor-pointer">&times;</button>' +
    '<h3 class="text-2xl font-black mb-5 text-black">Add Product</h3>' +
    '<div class="space-y-3 mb-5 text-sm">' +
    '<input type="text" id="prodTitle" placeholder="Product Title *" class="w-full p-3 border rounded-xl outline-none" />' +
    '<input type="number" id="prodPrice" placeholder="Price (Rs.) *" class="w-full p-3 border rounded-xl outline-none" />' +
    '<select id="prodCategory" class="w-full p-3 border rounded-xl outline-none"><option value="Mobiles">Mobiles</option><option value="Laptops">Laptops</option><option value="Electronics">Electronics</option><option value="Fashion">Fashion</option><option value="Home">Home</option></select>' +
    '<input type="text" id="prodImage" placeholder="Image URL *" class="w-full p-3 border rounded-xl outline-none" />' +
    '<input type="text" id="prodDesc" placeholder="Description" class="w-full p-3 border rounded-xl outline-none" />' +
    '<label class="flex items-center gap-2 text-xs font-bold"><input type="checkbox" id="prodFlashDeal" /> Flash Deal</label>' +
    '</div>' +
    '<button type="button" onclick="addNewProduct()" class="w-full gold-bg py-3 rounded-xl font-extrabold cursor-pointer">Publish Product</button>' +
    '</div>' +
    '</div>' +
    '<div id="cartModal" class="fixed right-0 top-0 w-full max-w-md h-full bg-white text-gray-900 shadow-2xl z-50 transform translate-x-full transition-transform duration-300 p-6 flex flex-col">' +
    '<div class="flex justify-between items-center border-b pb-4"><h3 class="text-xl font-black text-black">Shopping Cart</h3><button type="button" onclick="toggleCart()" class="text-gray-400 hover:text-black font-bold text-2xl cursor-pointer">&times;</button></div>' +
    '<div id="cartItems" class="flex-1 overflow-y-auto py-4 space-y-3"><p class="text-gray-400 text-center py-8">Your cart is empty.</p></div>' +
    '<div class="border-t pt-4 space-y-3 text-sm">' +
    '<input type="text" id="checkoutPhone" placeholder="Delivery Phone (07* *******)" class="w-full p-2.5 border rounded-xl text-xs" />' +
    '<input type="text" id="checkoutAddress" placeholder="Delivery Address" class="w-full p-2.5 border rounded-xl text-xs" />' +
    '<div class="flex justify-between font-black text-lg"><span>Total:</span><span id="cartTotal" class="text-amber-700">Rs. 0</span></div>' +
    '<button type="button" onclick="checkout()" class="w-full gold-bg py-3.5 rounded-xl font-black cursor-pointer">Place Order</button>' +
    '</div>' +
    '</div>' +
    '<div id="trackOrderModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">' +
    '<div class="bg-white p-7 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500">' +
    '<button type="button" onclick="closeModal(\'trackOrderModal\')" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl cursor-pointer">&times;</button>' +
    '<h3 class="text-2xl font-black mb-3">Track Order</h3>' +
    '<div class="flex gap-2 mb-4"><input type="text" id="trackQueryInput" placeholder="Order ID or Email..." class="flex-1 p-3 border rounded-xl text-sm" /><button type="button" onclick="trackOrderSearch()" class="gold-bg px-5 rounded-xl font-extrabold text-sm cursor-pointer">Track</button></div>' +
    '<div id="trackOrderResults" class="space-y-2 text-xs"></div>' +
    '</div>' +
    '</div>' +
    '<div id="helpModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">' +
    '<div class="bg-white p-7 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500">' +
    '<button type="button" onclick="closeModal(\'helpModal\')" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl cursor-pointer">&times;</button>' +
    '<h3 class="text-2xl font-black mb-3">Help & Support</h3>' +
    '<p class="text-xs text-gray-600 mb-3">Email: ' + SUPPORT_EMAIL + '</p>' +
    '<div class="space-y-2.5 text-xs">' +
    '<input type="text" id="helpName" placeholder="Your name" class="w-full p-2.5 border rounded-xl" />' +
    '<input type="email" id="helpEmail" placeholder="_____@gmail.com" class="w-full p-2.5 border rounded-xl" />' +
    '<textarea id="helpMessage" rows="3" placeholder="Message *" class="w-full p-2.5 border rounded-xl"></textarea>' +
    '<button type="button" onclick="submitHelpTicket()" class="w-full gold-bg py-3 rounded-xl font-extrabold text-sm cursor-pointer">Send Message</button>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<div id="aboutModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">' +
    '<div class="bg-white p-7 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500">' +
    '<button type="button" onclick="closeModal(\'aboutModal\')" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl cursor-pointer">&times;</button>' +
    '<h3 class="text-2xl font-black mb-3">About KADEE.LK</h3>' +
    '<p class="text-sm text-gray-700">KADEE.LK is a Sri Lankan online marketplace for electronics, fashion, and everyday essentials.</p>' +
    '</div>' +
    '</div>' +
    '<div id="wishlistModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">' +
    '<div class="bg-white p-7 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500">' +
    '<button type="button" onclick="closeModal(\'wishlistModal\')" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl cursor-pointer">&times;</button>' +
    '<h3 class="text-2xl font-black mb-3">Wishlist</h3>' +
    '<div id="wishlistItemsContainer" class="space-y-2 text-xs"></div>' +
    '</div>' +
    '</div>' +
    '<script>' +
    'var products = [];' +
    'var cart = [];' +
    'var wishlist = [];' +
    'var currentUser = null;' +
    'var isRegisterMode = false;' +
    'var activeCategory = "All";' +
    'var flashOnly = false;' +
    'var currentSlide = 0;' +
    'var pendingAdminUser = null;' +
    'var pendingApprovalRequestId = null;' +
    'try { cart = JSON.parse(localStorage.getItem("kadee_cart") || "[]"); } catch (e) { cart = []; }' +
    'try { wishlist = JSON.parse(localStorage.getItem("kadee_wishlist") || "[]"); } catch (e) { wishlist = []; }' +
    'try { currentUser = JSON.parse(localStorage.getItem("kadee_user") || "null"); } catch (e) { currentUser = null; }' +
    'function clearSearchAutofill() {' +
    '  var s = document.getElementById("searchInput");' +
    '  if (!s) return;' +
    '  s.value = "";' +
    '  setTimeout(function () { if (s.value && s.value.indexOf("@") !== -1) s.value = ""; }, 120);' +
    '}' +
    'function updateSlider() {' +
    '  var track = document.getElementById("bannerSlidesTrack");' +
    '  var dots = document.getElementById("bannerDots");' +
    '  if (!track || !dots) return;' +
    '  track.style.transform = "translateX(-" + (currentSlide * 100) + "%)";' +
    '  for (var i = 0; i < dots.children.length; i++) {' +
    '    dots.children[i].className = i === currentSlide ? "w-3 h-3 rounded-full bg-amber-400 cursor-pointer" : "w-3 h-3 rounded-full bg-zinc-600 cursor-pointer";' +
    '  }' +
    '}' +
    'function nextSlide() { currentSlide = (currentSlide + 1) % 3; updateSlider(); }' +
    'function prevSlide() { currentSlide = (currentSlide - 1 + 3) % 3; updateSlider(); }' +
    'function goToSlide(idx) { currentSlide = idx; updateSlider(); }' +
    'setInterval(nextSlide, 5500);' +
    'function scrollToProducts() { var el = document.getElementById("mainProductSection"); if (el) el.scrollIntoView({ behavior: "smooth" }); }' +
    'function openModal(id) { var el = document.getElementById(id); if (el) el.classList.remove("hidden"); }' +
    'function closeModal(id) { var el = document.getElementById(id); if (el) el.classList.add("hidden"); }' +
    'function openTrackOrderModal() { openModal("trackOrderModal"); }' +
    'function openHelpModal() { openModal("helpModal"); }' +
    'function openAboutModal() { openModal("aboutModal"); }' +
    'function openMyOrdersModal() { if (!currentUser) { alert("Login first."); openAuthModal("login"); return; } document.getElementById("trackQueryInput").value = currentUser.email; openModal("trackOrderModal"); trackOrderSearch(); }' +
    'function trackOrderSearch() {' +
    '  var q = (document.getElementById("trackQueryInput").value || "").trim();' +
    '  var box = document.getElementById("trackOrderResults");' +
    '  if (!q) { box.innerHTML = "<p class=\\"text-red-500\\">Enter Order ID or Email.</p>"; return; }' +
    '  fetch("/api/orders/track?q=" + encodeURIComponent(q))' +
    '    .then(function (r) { return r.json(); })' +
    '    .then(function (data) {' +
    '      if (!data.orders || data.orders.length === 0) { box.innerHTML = "<p class=\\"text-gray-500\\">No orders found.</p>"; return; }' +
    '      box.innerHTML = data.orders.map(function (o) {' +
    '        var mapUrl = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent((o.address || "Sri Lanka") + ", Sri Lanka");' +
    '        return "<div class=\\"border p-3 rounded-xl bg-gray-50 space-y-1.5\\"><div class=\\"flex justify-between\\"><b>" + o.orderId + "</b><span class=\\"font-bold text-amber-700\\">" + o.status + "</span></div><div>Rs. " + Number(o.totalAmount).toLocaleString() + "</div><a href=\\"" + mapUrl + "\\" target=\\"_blank\\" rel=\\"noopener\\" class=\\"inline-block text-blue-700 font-bold underline\\">View Delivery on Google Maps</a></div>";' +
    '      }).join("");' +
    '    });' +
    '}' +
    'function submitHelpTicket() {' +
    '  var name = (document.getElementById("helpName").value || "").trim();' +
    '  var email = (document.getElementById("helpEmail").value || "").trim();' +
    '  var msg = (document.getElementById("helpMessage").value || "").trim();' +
    '  if (!name || !msg) { alert("Name and message required."); return; }' +
    '  fetch("/api/support", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name, email: email, message: msg }) })' +
    '    .then(function (r) { return r.json(); })' +
    '    .then(function (d) { alert(d.message || "Sent"); closeModal("helpModal"); });' +
    '}' +
    'function updateUIState() {' +
    '  var sellerBtn = document.getElementById("sellerDashboardBtn");' +
    '  var adminBox = document.getElementById("adminDirectDashboard");' +
    '  if (sellerBtn) sellerBtn.classList.add("hidden");' +
    '  if (adminBox) adminBox.classList.add("hidden");' +
    '  if (currentUser) {' +
    '    document.getElementById("userDisplay").innerText = currentUser.name + " (" + currentUser.role + ")";' +
    '    document.getElementById("authBtn").classList.add("hidden");' +
    '    document.getElementById("logoutBtn").classList.remove("hidden");' +
    '    if (currentUser.role === "admin") {' +
    '      document.getElementById("heroBanner").classList.add("hidden");' +
    '      document.getElementById("mainProductSection").classList.add("hidden");' +
    '      document.getElementById("categoriesNav").classList.add("hidden");' +
    '      document.getElementById("categoryIconsRow").classList.add("hidden");' +
    '      adminBox.classList.remove("hidden");' +
    '      loadAdminDirectStats();' +
    '    } else if (currentUser.role === "seller") {' +
    '      sellerBtn.classList.remove("hidden");' +
    '    }' +
    '  } else {' +
    '    document.getElementById("userDisplay").innerText = "";' +
    '    document.getElementById("authBtn").classList.remove("hidden");' +
    '    document.getElementById("logoutBtn").classList.add("hidden");' +
    '  }' +
    '}' +
    'function loadAdminDirectStats() {' +
    '  fetch("/api/admin/stats").then(function (r) { return r.json(); }).then(function (stats) {' +
    '    document.getElementById("ownerIncomeAmount").innerText = "Rs. " + Number(stats.ownerIncome || 0).toLocaleString();' +
    '    document.getElementById("grossSalesAmount").innerText = "Rs. " + Number(stats.grossSales || 0).toLocaleString();' +
    '    document.getElementById("directAdminTotalUsers").innerText = stats.totalUsers || 0;' +
    '    document.getElementById("directAdminCount").innerText = stats.adminCount || 0;' +
    '    document.getElementById("directAdminBuyerCount").innerText = stats.localBuyerCount || 0;' +
    '    document.getElementById("directAdminSellerCount").innerText = stats.sellerCount || 0;' +
    '    document.getElementById("directAdminSocialCount").innerText = stats.socialAccountCount || 0;' +
    '    document.getElementById("directAdminProdCount").innerText = stats.productCount || 0;' +
    '    var sBox = document.getElementById("adminSellersList");' +
    '    if (!stats.sellers || stats.sellers.length === 0) {' +
    '      sBox.innerHTML = "<p class=\\"text-gray-400\\">No registered sellers yet.</p>";' +
    '    } else {' +
    '      sBox.innerHTML = stats.sellers.map(function (s) {' +
    '        var itemsHtml = (!s.items || s.items.length === 0)' +
    '          ? "<p class=\\"text-xs text-gray-400 mt-2\\">No items listed by this seller yet.</p>"' +
    '          : "<div class=\\"mt-2 space-y-1\\">" + s.items.map(function (it) {' +
    '              return "<div class=\\"flex justify-between items-center bg-white px-3 py-1.5 rounded-lg border text-xs\\"><span class=\\"font-bold text-gray-800\\">" + it.title + "</span><span class=\\"font-black text-amber-700\\">Rs. " + Number(it.price).toLocaleString() + "</span></div>";' +
    '            }).join("") + "</div>";' +
    '        return "<div class=\\"bg-amber-50/70 p-4 rounded-2xl border border-amber-200\\"><div class=\\"flex flex-wrap justify-between items-center gap-2\\"><div><span class=\\"font-black text-gray-900\\">" + s.name + "</span> <span class=\\"text-xs text-gray-600\\">(" + s.email + ")</span></div><span class=\\"text-xs font-bold text-amber-900 bg-amber-100 px-3 py-1 rounded-full\\">Phone: " + (s.phone || "-") + "</span></div>" + itemsHtml + "</div>";' +
    '      }).join("");' +
    '    }' +
    '    var bBox = document.getElementById("adminBuyersList");' +
    '    if (!stats.buyers || stats.buyers.length === 0) {' +
    '      bBox.innerHTML = "<p class=\\"text-gray-400\\">No registered buyers yet.</p>";' +
    '    } else {' +
    '      bBox.innerHTML = stats.buyers.map(function (b) {' +
    '        return "<div class=\\"bg-blue-50/60 p-3.5 rounded-2xl border border-blue-100 flex flex-wrap justify-between items-center gap-2\\"><div><span class=\\"font-bold text-gray-900\\">" + b.name + "</span> <span class=\\"text-xs text-gray-600\\">(" + b.email + ")</span></div><span class=\\"text-xs font-bold text-blue-800 bg-blue-100 px-3 py-1 rounded-full\\">Provider: " + (b.authProvider || "local") + "</span></div>";' +
    '      }).join("");' +
    '    }' +
    '    var oBox = document.getElementById("directAdminOrdersList");' +
    '    oBox.innerHTML = (!stats.orders || stats.orders.length === 0) ? "<p class=\\"text-gray-400\\">No orders yet.</p>" : stats.orders.map(function (o) {' +
    '      return "<div class=\\"bg-gray-50 p-3 rounded-xl border flex justify-between items-center\\"><div><b>" + o.orderId + "</b> (" + o.buyerEmail + ") Rs. " + Number(o.totalAmount).toLocaleString() + " [Cut: Rs. " + Number(o.ownerCommission || 0).toLocaleString() + "]</div><span class=\\"font-bold text-xs\\">" + o.status + "</span></div>";' +
    '    }).join("");' +
    '    var tBox = document.getElementById("directAdminTicketsList");' +
    '    tBox.innerHTML = (!stats.tickets || stats.tickets.length === 0) ? "<p class=\\"text-gray-400\\">No support messages yet.</p>" : stats.tickets.map(function (t) {' +
    '      return "<div class=\\"bg-purple-50/60 p-3 rounded-xl border border-purple-100\\"><b>" + (t.name || "User") + "</b> (" + (t.email || "-") + "): " + (t.message || "") + "</div>";' +
    '    }).join("");' +
    '  });' +
    '}' +
    'function fetchProducts() {' +
    '  fetch("/api/products")' +
    '    .then(function (res) { return res.json(); })' +
    '    .then(function (data) { products = Array.isArray(data) ? data : []; if (!currentUser || currentUser.role !== "admin") applySortAndRender(); })' +
    '    .catch(function (err) { console.error(err); var grid = document.getElementById("productGrid"); if (grid) grid.innerHTML = "<p class=\\"col-span-full text-center text-red-400 py-10\\">Failed to load products.</p>"; });' +
    '}' +
    'function resetHomeView() { activeCategory = "All"; flashOnly = false; applySortAndRender(); }' +
    'function filterCategory(cat) { activeCategory = cat; flashOnly = false; applySortAndRender(); }' +
    'function filterFlashDeals() { flashOnly = true; activeCategory = "All"; applySortAndRender(); }' +
    'function searchProducts() {' +
    '  var q = (document.getElementById("searchInput").value || "").trim().toLowerCase();' +
    '  var list = products.filter(function (p) { return p.title.toLowerCase().indexOf(q) !== -1 || p.category.toLowerCase().indexOf(q) !== -1; });' +
    '  displayProducts(list);' +
    '}' +
    'function applySortAndRender() {' +
    '  var list = products.slice();' +
    '  if (flashOnly) list = list.filter(function (p) { return p.isFlashDeal; });' +
    '  else if (activeCategory !== "All") list = list.filter(function (p) { return p.category.toLowerCase().indexOf(activeCategory.toLowerCase()) !== -1; });' +
    '  var sortVal = document.getElementById("sortProductsSelect").value;' +
    '  if (sortVal === "price-asc") list.sort(function (a, b) { return a.price - b.price; });' +
    '  if (sortVal === "price-desc") list.sort(function (a, b) { return b.price - a.price; });' +
    '  displayProducts(list);' +
    '}' +
    'function displayProducts(items) {' +
    '  var grid = document.getElementById("productGrid");' +
    '  if (!grid) return;' +
    '  if (!items || items.length === 0) { grid.innerHTML = "<p class=\\"col-span-full text-center text-zinc-400 py-12\\">No products found.</p>"; return; }' +
    '  grid.innerHTML = items.map(function (p) {' +
    '    return "<div class=\\"bg-white text-gray-900 rounded-2xl shadow-md p-3 flex flex-col justify-between border border-zinc-200\\"><div><img src=\\"" + p.image + "\\" alt=\\"" + p.title + "\\" class=\\"w-full h-36 object-cover rounded-xl mb-2 bg-gray-100\\" /><h3 class=\\"font-bold text-gray-900 text-sm truncate\\">" + p.title + "</h3><p class=\\"text-amber-700 font-black text-base mt-1\\">Rs. " + Number(p.price).toLocaleString() + "</p><p class=\\"text-[11px] text-gray-500\\">" + p.category + "</p></div><div class=\\"mt-3 flex gap-1.5\\"><button type=\\"button\\" onclick=\\"addToCart(\'" + p._id + "\')\\" class=\\"flex-1 gold-bg py-2 rounded-xl font-bold text-xs cursor-pointer\\">Add to Cart</button><button type=\\"button\\" onclick=\\"toggleWishlist(\'" + p._id + "\')\\" class=\\"px-2.5 py-2 border rounded-xl text-xs cursor-pointer\\"><i class=\\"fa-solid fa-heart text-red-500\\"></i></button></div></div>";' +
    '  }).join("");' +
    '}' +
    'function toggleWishlist(id) {' +
    '  var item = products.find(function (p) { return p._id === id; });' +
    '  if (!item) return;' +
    '  var idx = wishlist.findIndex(function (w) { return w._id === id; });' +
    '  if (idx > -1) wishlist.splice(idx, 1); else wishlist.push(item);' +
    '  try { localStorage.setItem("kadee_wishlist", JSON.stringify(wishlist)); } catch (e) {}' +
    '  document.getElementById("wishlistCount").innerText = wishlist.length;' +
    '}' +
    'function openWishlistModal() {' +
    '  var box = document.getElementById("wishlistItemsContainer");' +
    '  box.innerHTML = wishlist.length === 0 ? "<p class=\\"text-gray-400\\">Wishlist empty.</p>" : wishlist.map(function (w) { return "<div class=\\"flex justify-between items-center border p-2 rounded-xl\\"><span>" + w.title + " - Rs. " + Number(w.price).toLocaleString() + "</span><button type=\\"button\\" onclick=\\"addToCart(\'" + w._id + "\')\\" class=\\"gold-bg px-2.5 py-1 rounded-lg font-bold cursor-pointer\\">Add</button></div>"; }).join("");' +
    '  openModal("wishlistModal");' +
    '}' +
    'function openAuthModal(mode, presetRole) {' +
    '  isRegisterMode = (mode === "register");' +
    '  var emailInput = document.getElementById("authEmail");' +
    '  var passInput = document.getElementById("authPassword");' +
    '  var regNameInput = document.getElementById("regName");' +
    '  var regPhoneInput = document.getElementById("regPhone");' +
    '  var regOtpInput = document.getElementById("regOtp");' +
    '  emailInput.value = ""; passInput.value = "";' +
    '  if (regNameInput) regNameInput.value = "";' +
    '  if (regPhoneInput) regPhoneInput.value = "";' +
    '  if (regOtpInput) regOtpInput.value = "";' +
    '  document.getElementById("authTitle").innerText = isRegisterMode ? "Create KADEE.LK Account" : "Login to KADEE.LK";' +
    '  document.getElementById("registerFields").classList.toggle("hidden", !isRegisterMode);' +
    '  document.getElementById("authSubmitBtn").innerText = isRegisterMode ? "Create Account" : "Login";' +
    '  document.getElementById("authToggleText").innerText = isRegisterMode ? "Already have an account?" : "Don\'t have an account?";' +
    '  document.getElementById("authToggleBtn").innerText = isRegisterMode ? "Login here" : "Register here";' +
    '  if (isRegisterMode) {' +
    '    document.getElementById("authEmailLabel").innerText = "Email Address *";' +
    '    emailInput.placeholder = "_____@gmail.com";' +
    '    if (presetRole) document.getElementById("regRole").value = presetRole;' +
    '  } else {' +
    '    document.getElementById("authEmailLabel").innerText = "Username / Email *";' +
    '    emailInput.placeholder = "_____@gmail.com";' +
    '  }' +
    '  openModal("authModal");' +
    '}' +
    'function closeAuthModal() { closeModal("authModal"); }' +
    'function toggleAuthMode() { openAuthModal(isRegisterMode ? "login" : "register"); }' +
    'function sendRegisterOtp() {' +
    '  var phone = (document.getElementById("regPhone").value || "").trim();' +
    '  if (!phone) { alert("Enter phone number first."); return; }' +
    '  fetch("/api/otp/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone: phone }) })' +
    '    .then(function (r) { return r.json(); })' +
    '    .then(function (d) { alert(d.message + (d.devOtp ? " (OTP: " + d.devOtp + ")" : "")); });' +
    '}' +
    'function socialLogin(provider) {' +
    '  var email = prompt("Enter your " + provider + " email:");' +
    '  if (!email) return;' +
    '  fetch("/api/auth/social", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider: provider, email: email }) })' +
    '    .then(function (r) { return r.json(); })' +
    '    .then(function (d) {' +
    '      if (!d.success) { alert(d.error || "Social login failed"); return; }' +
    '      currentUser = d.user;' +
    '      try { localStorage.setItem("kadee_user", JSON.stringify(currentUser)); } catch (e) {}' +
    '      closeAuthModal();' +
    '      updateUIState();' +
    '    });' +
    '}' +
    'function handleAuthSubmit() {' +
    '  var email = (document.getElementById("authEmail").value || "").trim();' +
    '  var password = (document.getElementById("authPassword").value || "").trim();' +
    '  if (!email || !password) { alert("Enter email/username and password."); return; }' +
    '  if (isRegisterMode) {' +
    '    var name = (document.getElementById("regName").value || "").trim();' +
    '    var phone = (document.getElementById("regPhone").value || "").trim();' +
    '    var otp = (document.getElementById("regOtp").value || "").trim();' +
    '    var role = document.getElementById("regRole").value;' +
    '    if (!name || !phone || !otp) { alert("Name, phone, and OTP are required."); return; }' +
    '    fetch("/api/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name, email: email, password: password, phone: phone, otp: otp, role: role }) })' +
    '      .then(function (r) { return r.json(); })' +
    '      .then(function (d) { alert(d.message || d.error); if (d.success) openAuthModal("login"); });' +
    '  } else {' +
    '    fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: email, password: password }) })' +
    '      .then(function (r) { return r.json(); })' +
    '      .then(function (d) {' +
    '        if (!d.success) { alert(d.error || "Invalid credentials"); return; }' +
    '        if (d.requiresSecurityVerification && d.user.role === "admin") {' +
    '          closeAuthModal();' +
    '          pendingAdminUser = d.user;' +
    '          pendingApprovalRequestId = d.requestId;' +
    '          document.getElementById("ownerPromptText").innerText = d.messageToOwner;' +
    '          openModal("adminSecurityModal");' +
    '        } else {' +
    '          currentUser = d.user;' +
    '          try { localStorage.setItem("kadee_user", JSON.stringify(currentUser)); } catch (e) {}' +
    '          closeAuthModal();' +
    '          updateUIState();' +
    '        }' +
    '      });' +
    '  }' +
    '}' +
    'function respondToOwnerApproval(approved) {' +
    '  fetch("/api/admin/owner-decision", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestId: pendingApprovalRequestId, approved: approved }) })' +
    '    .then(function (r) { return r.json(); })' +
    '    .then(function (d) {' +
    '      if (approved && d.decision === "approved") {' +
    '        currentUser = pendingAdminUser;' +
    '        try { localStorage.setItem("kadee_user", JSON.stringify(currentUser)); } catch (e) {}' +
    '        closeModal("adminSecurityModal");' +
    '        updateUIState();' +
    '      } else {' +
    '        alert("Admin login blocked.");' +
    '        cancelAdminSecurityProcess();' +
    '      }' +
    '    });' +
    '}' +
    'function cancelAdminSecurityProcess() { pendingAdminUser = null; pendingApprovalRequestId = null; closeModal("adminSecurityModal"); }' +
    'function logout() { currentUser = null; try { localStorage.removeItem("kadee_user"); } catch (e) {} window.location.reload(); }' +
    'function openSellerModal() { if (!currentUser || currentUser.role !== "seller") { alert("Seller account required."); return; } openModal("sellerModal"); }' +
    'function closeSellerModal() { closeModal("sellerModal"); }' +
    'function addNewProduct() {' +
    '  var title = (document.getElementById("prodTitle").value || "").trim();' +
    '  var price = Number(document.getElementById("prodPrice").value);' +
    '  var category = document.getElementById("prodCategory").value;' +
    '  var image = (document.getElementById("prodImage").value || "").trim();' +
    '  var description = (document.getElementById("prodDesc").value || "").trim();' +
    '  var isFlashDeal = document.getElementById("prodFlashDeal").checked;' +
    '  if (!title || !price || !image) { alert("Title, Price, and Image required."); return; }' +
    '  fetch("/api/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: title, price: price, category: category, image: image, description: description, isFlashDeal: isFlashDeal, sellerEmail: currentUser.email }) })' +
    '    .then(function (r) { return r.json(); })' +
    '    .then(function (d) { alert(d.message || d.error); if (d.success) { closeSellerModal(); fetchProducts(); } });' +
    '}' +
    'function addToCart(id) {' +
    '  var item = products.find(function (p) { return p._id === id; });' +
    '  if (!item) return;' +
    '  var existing = cart.find(function (c) { return c.id === id; });' +
    '  if (existing) existing.qty = (existing.qty || 1) + 1;' +
    '  else cart.push({ id: item._id, title: item.title, price: Number(item.price), image: item.image, qty: 1 });' +
    '  saveAndRenderCart();' +
    '  alert(item.title + " added to cart!");' +
    '}' +
    'function changeCartQty(idx, delta) {' +
    '  if (!cart[idx]) return;' +
    '  var next = (cart[idx].qty || 1) + delta;' +
    '  if (next <= 0) cart.splice(idx, 1); else cart[idx].qty = next;' +
    '  saveAndRenderCart();' +
    '}' +
    'function removeFromCart(idx) { cart.splice(idx, 1); saveAndRenderCart(); }' +
    'function saveAndRenderCart() { try { localStorage.setItem("kadee_cart", JSON.stringify(cart)); } catch (e) {} updateCartUI(); }' +
    'function updateCartUI() {' +
    '  var count = cart.reduce(function (s, i) { return s + (i.qty || 1); }, 0);' +
    '  document.getElementById("cartCount").innerText = count;' +
    '  var box = document.getElementById("cartItems");' +
    '  if (cart.length === 0) {' +
    '    box.innerHTML = "<p class=\\"text-gray-400 text-center py-8\\">Your cart is empty.</p>";' +
    '    document.getElementById("cartTotal").innerText = "Rs. 0";' +
    '    document.getElementById("cartTotalText").innerText = "Rs. 0";' +
    '    return;' +
    '  }' +
    '  var sub = 0;' +
    '  box.innerHTML = cart.map(function (item, i) {' +
    '    var qty = item.qty || 1;' +
    '    var line = Number(item.price) * qty;' +
    '    sub += line;' +
    '    return "<div class=\\"flex justify-between items-center bg-gray-50 p-3 rounded-xl border\\"><div><p class=\\"font-bold text-xs\\">" + item.title + "</p><p class=\\"text-xs text-amber-700 font-bold\\">Rs. " + line.toLocaleString() + "</p><div class=\\"flex gap-2 mt-1 items-center\\"><button type=\\"button\\" onclick=\\"changeCartQty(" + i + ", -1)\\" class=\\"px-2 bg-gray-200 rounded font-bold cursor-pointer\\">-</button><span class=\\"text-xs\\">" + qty + "</span><button type=\\"button\\" onclick=\\"changeCartQty(" + i + ", 1)\\" class=\\"px-2 bg-gray-200 rounded font-bold cursor-pointer\\">+</button></div></div><button type=\\"button\\" onclick=\\"removeFromCart(" + i + ")\\" class=\\"text-red-600 font-bold text-xs cursor-pointer\\">Remove</button></div>";' +
    '  }).join("");' +
    '  var fee = sub >= 15000 ? 0 : 350;' +
    '  var total = sub + fee;' +
    '  document.getElementById("cartTotal").innerText = "Rs. " + total.toLocaleString();' +
    '  document.getElementById("cartTotalText").innerText = "Rs. " + total.toLocaleString();' +
    '}' +
    'function toggleCart() { document.getElementById("cartModal").classList.toggle("translate-x-full"); }' +
    'function checkout() {' +
    '  if (!currentUser) { alert("Login first."); openAuthModal("login"); return; }' +
    '  if (cart.length === 0) { alert("Cart is empty."); return; }' +
    '  var phone = (document.getElementById("checkoutPhone").value || "").trim();' +
    '  var address = (document.getElementById("checkoutAddress").value || "").trim();' +
    '  var sub = cart.reduce(function (s, i) { return s + (Number(i.price) * (i.qty || 1)); }, 0);' +
    '  fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ buyerEmail: currentUser.email, buyerName: currentUser.name, phone: phone, address: address, items: cart, totalAmount: sub, paymentMethod: "COD" }) })' +
    '    .then(function (r) { return r.json(); })' +
    '    .then(function (d) { if (d.success) { alert("Order placed! ID: " + d.order.orderId); cart = []; saveAndRenderCart(); toggleCart(); } else { alert(d.error); } });' +
    '}' +
    'document.addEventListener("keydown", function (e) {' +
    '  if (e.key !== "Enter") return;' +
    '  var authModal = document.getElementById("authModal");' +
    '  if (authModal && !authModal.classList.contains("hidden")) { e.preventDefault(); handleAuthSubmit(); return; }' +
    '  var trackModal = document.getElementById("trackOrderModal");' +
    '  if (trackModal && !trackModal.classList.contains("hidden")) { e.preventDefault(); trackOrderSearch(); return; }' +
    '  var helpModal = document.getElementById("helpModal");' +
    '  if (helpModal && !helpModal.classList.contains("hidden")) { e.preventDefault(); submitHelpTicket(); }' +
    '});' +
    'clearSearchAutofill();' +
    'document.getElementById("wishlistCount").innerText = wishlist.length;' +
    'updateCartUI();' +
    'updateUIState();' +
    'fetchProducts();' +
    '</script>' +
    '</body>' +
    '</html>');
});

app.listen(PORT, function () {
  console.log('KADEE.LK Server is running on port ' + PORT);
}); 
