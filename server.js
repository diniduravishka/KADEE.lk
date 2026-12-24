const express = require('express');
const mongoose = require('mongoose');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const OWNER_APPROVAL_PHONE = process.env.OWNER_APPROVAL_PHONE || '0707521138';
const SUPPORT_EMAIL = 'kadeelk890@gmail.com';
const LOGO_WATERMARK_URL = process.env.LOGO_WATERMARK_URL || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400';

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const TELEGRAM_OWNER_CHAT_ID = process.env.TELEGRAM_OWNER_CHAT_ID || '';

const SMTP_HOST = process.env.SMTP_HOST || '';
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const FACEBOOK_APP_ID = process.env.FACEBOOK_APP_ID || '';
const FACEBOOK_APP_SECRET = process.env.FACEBOOK_APP_SECRET || '';
const APP_BASE_URL = process.env.APP_BASE_URL || '';

const ALLOWED_ADMIN_EMAILS = (process.env.ALLOWED_ADMIN_EMAILS || 'diniduravishka649@gmail.com,maheshiiherath35@gmail.com')
  .split(',')
  .map(function (e) { return e.trim().toLowerCase(); })
  .filter(Boolean);

const ONLINE_WINDOW_MS = 15 * 60 * 1000;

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

function hashPassword(raw) {
  const salt = crypto.randomBytes(12).toString('hex');
  const derived = crypto.scryptSync(String(raw || ''), salt, 64).toString('hex');
  return 'scrypt$' + salt + '$' + derived;
}

function verifyPassword(raw, stored) {
  if (!stored) return false;
  if (String(stored).indexOf('scrypt$') !== 0) {
    return String(raw || '') === String(stored);
  }
  const parts = String(stored).split('$');
  if (parts.length !== 3) return false;
  const salt = parts[1];
  const expected = parts[2];
  const actualBuf = crypto.scryptSync(String(raw || ''), salt, 64);
  const expectedBuf = Buffer.from(expected, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function maskPhone(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  if (!d) return 'Not provided';
  if (d.length <= 4) return '07* *******';
  return d.slice(0, 3) + '****' + d.slice(-2);
}

function normalizePhone(raw) {
  return String(raw || '').replace(/\D/g, '');
}

function isUserOnlineNow(u) {
  if (!u || !u.isOnline) return false;
  if (!u.lastActiveAt) return true;
  return (Date.now() - new Date(u.lastActiveAt).getTime()) <= ONLINE_WINDOW_MS;
}

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, unique: true, required: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  phone: { type: String, default: '' },
  role: { type: String, enum: ['buyer', 'seller', 'admin'], default: 'buyer' },
  authProvider: { type: String, enum: ['local', 'google', 'facebook'], default: 'local' },
  phoneVerified: { type: Boolean, default: false },
  acceptedSellerTerms: { type: Boolean, default: false },
  acceptedSellerTermsAt: { type: Date, default: null },
  savedAddress: { type: String, default: '' },
  faceDescriptor: { type: Array, default: [] },
  isOnline: { type: Boolean, default: false },
  lastActiveAt: { type: Date, default: null },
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
  warranty: { type: String, default: '1-Year Official Warranty' },
  rating: { type: Number, default: 4.8 },
  reviewsCount: { type: Number, default: 75 },
  reviews: { type: Array, default: [] },
  createdAt: { type: Date, default: Date.now }
});
const Product = mongoose.model('Product', productSchema);

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  buyerEmail: { type: String, required: true },
  buyerName: { type: String, default: 'Customer' },
  phone: { type: String, default: '' },
  district: { type: String, default: 'Colombo' },
  address: { type: String, default: '' },
  items: { type: Array, required: true },
  subtotal: { type: Number, default: 0 },
  discountAmount: { type: Number, default: 0 },
  promoCode: { type: String, default: '' },
  deliveryFee: { type: Number, default: 350 },
  totalAmount: { type: Number, required: true },
  ownerCommission: { type: Number, default: 0 },
  paymentMethod: { type: String, default: 'COD' },
  paymentRef: { type: String, default: '' },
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
  forwardedEmail: { type: Boolean, default: false },
  status: { type: String, default: 'Open' },
  date: { type: Date, default: Date.now }
});
const SupportTicket = mongoose.model('SupportTicket', supportSchema);

const approvalRequests = new Map();
const otpStore = new Map();
const oauthStateStore = new Map();
let telegramUpdateOffset = 0;

function getBaseUrl(req) {
  if (APP_BASE_URL) return APP_BASE_URL.replace(/\/+$/, '');
  const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
  const host = req.get('host');
  return proto + '://' + host;
}

async function sendTelegramMessage(text, replyMarkup) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_OWNER_CHAT_ID) return false;
  try {
    const resp = await fetch('https://api.telegram.org/bot' + TELEGRAM_BOT_TOKEN + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_OWNER_CHAT_ID,
        text: text,
        reply_markup: replyMarkup || undefined
      })
    });
    const data = await resp.json();
    return Boolean(data && data.ok);
  } catch (err) {
    console.error('Telegram sendMessage error:', err);
    return false;
  }
}

async function answerTelegramCallback(callbackQueryId, text) {
  if (!TELEGRAM_BOT_TOKEN || !callbackQueryId) return;
  try {
    await fetch('https://api.telegram.org/bot' + TELEGRAM_BOT_TOKEN + '/answerCallbackQuery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callback_query_id: callbackQueryId, text: text })
    });
  } catch (err) {
    console.error('Telegram callback answer error:', err);
  }
}

function applyTelegramDecision(requestId, approved) {
  const reqObj = approvalRequests.get(requestId);
  if (!reqObj) return null;
  reqObj.decision = approved ? 'approved' : 'rejected';
  reqObj.decidedAt = Date.now();
  approvalRequests.set(requestId, reqObj);
  return reqObj;
}

async function pollTelegramApprovals() {
  if (!TELEGRAM_BOT_TOKEN) return;
  try {
    const url = 'https://api.telegram.org/bot' + TELEGRAM_BOT_TOKEN + '/getUpdates?timeout=15&offset=' + telegramUpdateOffset;
    const resp = await fetch(url);
    const data = await resp.json();
    if (!data || !data.ok || !Array.isArray(data.result)) return;

    for (let i = 0; i < data.result.length; i++) {
      const upd = data.result[i];
      telegramUpdateOffset = upd.update_id + 1;

      if (upd.callback_query && upd.callback_query.data) {
        const cbData = String(upd.callback_query.data);
        const parts = cbData.split(':');
        if (parts.length === 3 && parts[0] === 'adm') {
          const decision = parts[1] === 'approve';
          const requestId = parts[2];
          const updated = applyTelegramDecision(requestId, decision);
          await answerTelegramCallback(
            upd.callback_query.id,
            updated ? (decision ? 'Approved KADEE.LK Admin Login' : 'Blocked KADEE.LK Admin Login') : 'Request expired'
          );
        }
      } else if (upd.message && upd.message.text) {
        const txt = String(upd.message.text).trim();
        const match = txt.match(/^\/?(approve|reject|block)\s+(ADM-[A-Za-z0-9-]+)$/i);
        if (match) {
          const approved = match[1].toLowerCase() === 'approve';
          const requestId = match[2];
          const updated = applyTelegramDecision(requestId, approved);
          if (updated) {
            await sendTelegramMessage((approved ? 'APPROVED' : 'REJECTED') + ' request ' + requestId + ' for ' + updated.adminEmail);
          }
        }
      }
    }
  } catch (err) {
    // Silent retry on transient network errors
  }
}

if (TELEGRAM_BOT_TOKEN) {
  setInterval(pollTelegramApprovals, 4000);
}

async function forwardSupportEmail(ticket) {
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.log('[SUPPORT -> ' + SUPPORT_EMAIL + '] ' + (ticket.name || 'User') + ' (' + (ticket.email || '-') + '): ' + ticket.message);
    return false;
  }
  try {
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS }
    });
    await transporter.sendMail({
      from: SMTP_USER,
      to: SUPPORT_EMAIL,
      replyTo: ticket.email || SUPPORT_EMAIL,
      subject: '[KADEE.LK Support] ' + (ticket.subject || 'Customer Inquiry'),
      text: 'Name: ' + (ticket.name || '') + '\nEmail: ' + (ticket.email || '') + '\nPhone: ' + (ticket.phone || '') + '\n\n' + (ticket.message || '')
    });
    return true;
  } catch (err) {
    console.error('Support email forward failed:', err);
    return false;
  }
}

async function seedDatabase() {
  try {
    await User.deleteMany({
      role: 'admin',
      email: { $nin: ALLOWED_ADMIN_EMAILS }
    });

    const seedAdmins = [
      {
        email: 'diniduravishka649@gmail.com',
        name: 'Dinidu ravishka',
        passwordPlain: process.env.DINIDU_INIT_PASSWORD || 'ACD172aus@kc',
        forceSyncPassword: false
      },
      {
        email: 'maheshiiherath35@gmail.com',
        name: 'Maheshi herath',
        passwordPlain: process.env.MAHESHI_INIT_PASSWORD || 'PMD1512hmp#@qc',
        forceSyncPassword: true
      }
    ];

    for (let i = 0; i < seedAdmins.length; i++) {
      const adm = seedAdmins[i];
      if (!ALLOWED_ADMIN_EMAILS.includes(adm.email)) continue;
      const existing = await User.findOne({ email: adm.email });
      if (!existing) {
        await User.create({
          name: adm.name,
          email: adm.email,
          password: hashPassword(adm.passwordPlain),
          phone: OWNER_APPROVAL_PHONE,
          role: 'admin',
          authProvider: 'local',
          phoneVerified: true,
          isOnline: false
        });
      } else {
        const updateDoc = {
          name: adm.name,
          phone: OWNER_APPROVAL_PHONE,
          role: 'admin',
          phoneVerified: true
        };
        if (adm.forceSyncPassword || String(existing.password || '').indexOf('scrypt$') !== 0) {
          updateDoc.password = hashPassword(adm.passwordPlain);
        }
        await User.updateOne({ _id: existing._id }, { $set: updateDoc });
      }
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
          sellerEmail: SUPPORT_EMAIL,
          warranty: '1-Year Apple Authorized Warranty',
          rating: 4.8,
          reviewsCount: 120,
          reviews: [{ author: 'Kasun P.', rating: 5, comment: 'Original ANC quality and fast delivery.' }]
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
          warranty: '1-Year Official Warranty',
          rating: 4.7,
          reviewsCount: 98,
          reviews: [{ author: 'Nadeesha S.', rating: 5, comment: 'Crisp display and great battery life.' }]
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
          warranty: 'Authenticity Guaranteed',
          rating: 4.6,
          reviewsCount: 77,
          reviews: [{ author: 'Tharindu M.', rating: 5, comment: 'Clean luxury finish.' }]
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
          warranty: '6-Month Stitch Warranty',
          rating: 4.5,
          reviewsCount: 60,
          reviews: []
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
          warranty: '1-Year Replacement Warranty',
          rating: 4.6,
          reviewsCount: 85,
          reviews: []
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
          warranty: '1-Year Official Warranty',
          rating: 4.5,
          reviewsCount: 72,
          reviews: []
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
  console.log('[OTP] Sent to ' + maskPhone(phone));
  return res.json({ success: true, message: 'OTP sent to your phone number.' });
});

app.post('/api/register', async function (req, res) {
  try {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const password = (req.body.password || '').trim();
    const phone = normalizePhone(req.body.phone);
    const otp = String(req.body.otp || '').trim();
    const requestedRole = (req.body.role || 'buyer').toLowerCase();
    const acceptedSellerTerms = Boolean(req.body.acceptedSellerTerms);

    if (!name || !email || !password || !phone) {
      return res.status(400).json({ error: 'Name, email, phone, and password are required!' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    if (requestedRole === 'seller' && !acceptedSellerTerms) {
      return res.status(400).json({ error: 'You must accept the Seller Terms & 10% Commission Rule to register as a seller.' });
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
      password: hashPassword(password),
      phone: phone,
      role: assignedRole,
      authProvider: 'local',
      phoneVerified: true,
      acceptedSellerTerms: assignedRole === 'seller' ? true : false,
      acceptedSellerTermsAt: assignedRole === 'seller' ? new Date() : null,
      isOnline: true,
      lastActiveAt: new Date()
    });

    await newUser.save();
    res.json({
      success: true,
      message: (assignedRole === 'seller' ? 'Seller' : 'Buyer') + ' account verified and created!',
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        phone: maskPhone(newUser.phone),
        role: newUser.role,
        authProvider: newUser.authProvider,
        acceptedSellerTerms: newUser.acceptedSellerTerms
      }
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

app.get('/api/auth/:provider/start', function (req, res) {
  const provider = req.params.provider === 'facebook' ? 'facebook' : 'google';
  const role = req.query.role === 'seller' ? 'seller' : 'buyer';
  const state = crypto.randomBytes(16).toString('hex');
  oauthStateStore.set(state, { provider: provider, role: role, expiresAt: Date.now() + 10 * 60 * 1000 });

  const redirectUri = getBaseUrl(req) + '/api/auth/' + provider + '/callback';

  if (provider === 'google') {
    if (!GOOGLE_CLIENT_ID) {
      return res.status(503).send('Google OAuth is not configured on the server (set GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET).');
    }
    const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth'
      + '?client_id=' + encodeURIComponent(GOOGLE_CLIENT_ID)
      + '&redirect_uri=' + encodeURIComponent(redirectUri)
      + '&response_type=code'
      + '&scope=' + encodeURIComponent('openid email profile')
      + '&state=' + encodeURIComponent(state);
    return res.redirect(authUrl);
  }

  if (!FACEBOOK_APP_ID) {
    return res.status(503).send('Facebook OAuth is not configured on the server (set FACEBOOK_APP_ID & FACEBOOK_APP_SECRET).');
  }
  const fbUrl = 'https://www.facebook.com/v19.0/dialog/oauth'
    + '?client_id=' + encodeURIComponent(FACEBOOK_APP_ID)
    + '&redirect_uri=' + encodeURIComponent(redirectUri)
    + '&scope=' + encodeURIComponent('email,public_profile')
    + '&state=' + encodeURIComponent(state);
  return res.redirect(fbUrl);
});

app.get('/api/auth/:provider/callback', async function (req, res) {
  try {
    const provider = req.params.provider === 'facebook' ? 'facebook' : 'google';
    const code = String(req.query.code || '');
    const state = String(req.query.state || '');
    const stateData = oauthStateStore.get(state);
    oauthStateStore.delete(state);

    if (!code || !stateData || stateData.expiresAt < Date.now()) {
      return res.status(400).send('Invalid or expired OAuth state.');
    }

    const redirectUri = getBaseUrl(req) + '/api/auth/' + provider + '/callback';
    let profileEmail = '';
    let profileName = provider === 'google' ? 'Google User' : 'Facebook User';

    if (provider === 'google') {
      const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: code,
          client_id: GOOGLE_CLIENT_ID,
          client_secret: GOOGLE_CLIENT_SECRET,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code'
        })
      });
      const tokenData = await tokenResp.json();
      if (!tokenData.access_token) return res.status(400).send('Google token exchange failed.');
      const uResp = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: 'Bearer ' + tokenData.access_token }
      });
      const uData = await uResp.json();
      profileEmail = String(uData.email || '').toLowerCase();
      profileName = String(uData.name || profileName);
    } else {
      const tokenUrl = 'https://graph.facebook.com/v19.0/oauth/access_token'
        + '?client_id=' + encodeURIComponent(FACEBOOK_APP_ID)
        + '&client_secret=' + encodeURIComponent(FACEBOOK_APP_SECRET)
        + '&redirect_uri=' + encodeURIComponent(redirectUri)
        + '&code=' + encodeURIComponent(code);
      const tokenResp = await fetch(tokenUrl);
      const tokenData = await tokenResp.json();
      if (!tokenData.access_token) return res.status(400).send('Facebook token exchange failed.');
      const uResp = await fetch('https://graph.facebook.com/me?fields=id,name,email&access_token=' + encodeURIComponent(tokenData.access_token));
      const uData = await uResp.json();
      profileEmail = String(uData.email || '').toLowerCase();
      profileName = String(uData.name || profileName);
    }

    if (!profileEmail) {
      return res.status(400).send('OAuth provider did not return an email address.');
    }

    let user = await User.findOne({ email: profileEmail });
    if (!user) {
      user = new User({
        name: profileName,
        email: profileEmail,
        password: hashPassword(crypto.randomBytes(16).toString('hex')),
        role: stateData.role === 'seller' ? 'seller' : 'buyer',
        authProvider: provider,
        phoneVerified: false,
        isOnline: true,
        lastActiveAt: new Date()
      });
      await user.save();
    } else {
      user.authProvider = provider;
      user.isOnline = true;
      user.lastActiveAt = new Date();
      await user.save();
    }

    const safeUser = {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: maskPhone(user.phone),
      role: user.role,
      authProvider: user.authProvider,
      acceptedSellerTerms: Boolean(user.acceptedSellerTerms)
    };

    res.send('<!DOCTYPE html><html><body><script>'
      + 'try { localStorage.setItem("kadee_user", ' + JSON.stringify(JSON.stringify(safeUser)) + '); } catch (e) {}'
      + 'window.location.replace("/");'
      + '</script></body></html>');
  } catch (err) {
    console.error('OAuth callback error:', err);
    res.status(500).send('OAuth authentication failed.');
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
      ]
    });

    if (!user || !verifyPassword(passwordInput, user.password)) {
      return res.status(400).json({ error: 'Invalid username/email or password!' });
    }

    if (String(user.password || '').indexOf('scrypt$') !== 0) {
      user.password = hashPassword(passwordInput);
      await user.save();
    }

    if (user.role === 'admin' && !ALLOWED_ADMIN_EMAILS.includes(user.email.toLowerCase())) {
      return res.status(403).json({ error: 'Admin account not authorized.' });
    }

    const safeUser = {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: maskPhone(user.phone),
      role: user.role,
      authProvider: user.authProvider || 'local',
      acceptedSellerTerms: Boolean(user.acceptedSellerTerms)
    };

    if (user.role === 'admin') {
      const requestId = 'ADM-' + Date.now() + '-' + Math.floor(1000 + Math.random() * 9000);
      approvalRequests.set(requestId, {
        requestId: requestId,
        adminEmail: user.email,
        adminName: user.name,
        targetPhone: OWNER_APPROVAL_PHONE,
        decision: 'pending',
        createdAt: Date.now()
      });

      const tgText = 'KADEE.LK Admin Login Request\nAdmin: ' + user.name + ' (' + user.email + ')\nRequest ID: ' + requestId;
      const sent = await sendTelegramMessage(tgText, {
        inline_keyboard: [[
          { text: 'Approve', callback_data: 'adm:approve:' + requestId },
          { text: 'Reject', callback_data: 'adm:reject:' + requestId }
        ]]
      });

      return res.json({
        success: true,
        requiresSecurityVerification: true,
        telegramConfigured: sent,
        requestId: requestId,
        messageToOwner: sent
          ? 'Telegram approval request sent to owner (' + maskPhone(OWNER_APPROVAL_PHONE) + '). Waiting for approval...'
          : 'Telegram bot not configured on server. Configure TELEGRAM_BOT_TOKEN & TELEGRAM_OWNER_CHAT_ID to approve admin logins.',
        user: safeUser
      });
    }

    user.isOnline = true;
    user.lastActiveAt = new Date();
    await user.save();

    res.json({ success: true, requiresSecurityVerification: false, user: safeUser });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.get('/api/admin/approval-status', async function (req, res) {
  const requestId = String(req.query.requestId || '').trim();
  const reqObj = approvalRequests.get(requestId);
  if (!reqObj) return res.status(404).json({ error: 'Approval request not found or expired.' });
  if (Date.now() - reqObj.createdAt > 5 * 60 * 1000 && reqObj.decision === 'pending') {
    reqObj.decision = 'expired';
  }
  if (reqObj.decision === 'approved' && reqObj.adminEmail) {
    await User.updateOne(
      { email: reqObj.adminEmail.toLowerCase() },
      { $set: { isOnline: true, lastActiveAt: new Date() } }
    );
  }
  res.json({ success: true, requestId: requestId, decision: reqObj.decision });
});

app.post('/api/logout', async function (req, res) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (email) {
      await User.updateOne(
        { email: email },
        { $set: { isOnline: false, lastActiveAt: new Date() } }
      );
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Logout failed' });
  }
});

app.post('/api/seller/accept-terms', async function (req, res) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const accepted = Boolean(req.body.accepted);
    if (!email || !accepted) {
      return res.status(400).json({ error: 'Seller terms & 10% commission agreement required.' });
    }
    const updated = await User.findOneAndUpdate(
      { email: email, role: 'seller' },
      { $set: { acceptedSellerTerms: true, acceptedSellerTermsAt: new Date() } },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Seller account not found.' });
    res.json({ success: true, acceptedSellerTerms: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save seller terms.' });
  }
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
    const sellerEmail = String(req.body.sellerEmail || SUPPORT_EMAIL).toLowerCase();
    const warranty = req.body.warranty;

    if (!title || !price || !category || !image) {
      return res.status(400).json({ error: 'Title, price, category, and image are required!' });
    }

    if (sellerEmail !== SUPPORT_EMAIL) {
      const sellerUser = await User.findOne({ email: sellerEmail });
      if (!sellerUser || sellerUser.role !== 'seller' || !sellerUser.acceptedSellerTerms) {
        return res.status(403).json({ error: 'Seller must accept the 10% commission & marketplace terms before publishing.' });
      }
    }

    const newProduct = new Product({
      title: String(title).trim(),
      price: Number(price),
      oldPrice: Number(oldPrice) || Math.round(Number(price) * 1.15),
      category: String(category).trim(),
      image: String(image).trim(),
      description: description || 'Verified genuine product on KADEE.LK.',
      stock: Number(stock) || 20,
      isFlashDeal: Boolean(isFlashDeal),
      sellerEmail: sellerEmail,
      warranty: warranty || '1-Year Official Warranty'
    });
    await newProduct.save();
    res.json({ success: true, message: 'Product added successfully!', product: newProduct });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add product' });
  }
});

app.post('/api/products/:id/reviews', async function (req, res) {
  try {
    const author = String(req.body.author || 'Verified Buyer').trim();
    const rating = Math.min(5, Math.max(1, Number(req.body.rating) || 5));
    const comment = String(req.body.comment || '').trim();
    if (!comment) return res.status(400).json({ error: 'Review comment is required.' });

    const prod = await Product.findById(req.params.id);
    if (!prod) return res.status(404).json({ error: 'Product not found.' });

    prod.reviews = prod.reviews || [];
    prod.reviews.unshift({ author: author, rating: rating, comment: comment, date: new Date().toISOString().slice(0, 10) });
    prod.reviewsCount = Number(prod.reviewsCount || 0) + 1;
    const sumRatings = prod.reviews.reduce(function (s, r) { return s + (Number(r.rating) || 5); }, 0);
    prod.rating = Number((sumRatings / prod.reviews.length).toFixed(1));
    await prod.save();

    res.json({ success: true, product: prod });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit review.' });
  }
});

app.post('/api/checkout', async function (req, res) {
  try {
    const buyerEmail = req.body.buyerEmail;
    const buyerName = req.body.buyerName;
    const phone = normalizePhone(req.body.phone);
    const district = String(req.body.district || 'Colombo').trim();
    const address = req.body.address;
    const items = req.body.items;
    const promoCode = String(req.body.promoCode || '').trim().toUpperCase();
    const paymentMethod = String(req.body.paymentMethod || 'COD').toUpperCase();

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty!' });
    }

    let rawSubtotal = 0;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const qty = Math.max(1, Number(it.qty) || 1);
      const prodDoc = it.id ? await Product.findById(it.id).catch(function () { return null; }) : null;
      const unitPrice = prodDoc ? Number(prodDoc.price) : Number(it.price) || 0;
      rawSubtotal += unitPrice * qty;
      if (prodDoc) {
        const nextStock = Math.max(0, Number(prodDoc.stock || 0) - qty);
        await Product.updateOne({ _id: prodDoc._id }, { $set: { stock: nextStock } });
      }
    }

    let discountAmount = 0;
    let appliedPromo = '';
    if (promoCode === 'KADEE10') {
      discountAmount = Math.round(rawSubtotal * 0.10);
      appliedPromo = 'KADEE10';
    } else if (promoCode === 'LUXURY500' && rawSubtotal >= 10000) {
      discountAmount = 500;
      appliedPromo = 'LUXURY500';
    }

    const subtotalAfterDiscount = Math.max(0, rawSubtotal - discountAmount);
    const outstationDistricts = ['Jaffna', 'Kilinochchi', 'Mannar', 'Mullaitivu', 'Vavuniya', 'Trincomalee', 'Batticaloa', 'Ampara'];
    const baseFee = outstationDistricts.includes(district) ? 550 : 350;
    const deliveryFee = subtotalAfterDiscount >= 15000 ? 0 : baseFee;
    const finalTotal = subtotalAfterDiscount + deliveryFee;
    const ownerCommission = Math.round(subtotalAfterDiscount * 0.10);
    const orderId = 'KDK-' + Math.floor(100000 + Math.random() * 900000);

    const newOrder = new Order({
      orderId: orderId,
      buyerEmail: String(buyerEmail || 'guest@kadee.lk').toLowerCase(),
      buyerName: buyerName || 'Customer',
      phone: phone,
      district: district,
      address: address || 'Sri Lanka',
      items: items,
      subtotal: rawSubtotal,
      discountAmount: discountAmount,
      promoCode: appliedPromo,
      deliveryFee: deliveryFee,
      totalAmount: finalTotal,
      ownerCommission: ownerCommission,
      paymentMethod: paymentMethod,
      paymentRef: paymentMethod === 'COD' ? 'COD-PENDING' : 'PAY-' + Date.now(),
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
    const allowed = ['Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
    if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status.' });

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
    const ticket = new SupportTicket({
      name: name,
      email: email,
      phone: phone,
      subject: subject || 'KADEE.LK Support',
      message: message
    });
    const forwarded = await forwardSupportEmail(ticket);
    ticket.forwardedEmail = forwarded;
    await ticket.save();

    res.json({
      success: true,
      forwardedEmail: forwarded,
      message: 'Support request sent to ' + SUPPORT_EMAIL + '! Our team will contact you shortly.'
    });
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
    const admins = users.filter(function (u) { return u.role === 'admin' && ALLOWED_ADMIN_EMAILS.includes(u.email.toLowerCase()); });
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
        phone: maskPhone(s.phone),
        acceptedSellerTerms: Boolean(s.acceptedSellerTerms),
        isOnline: isUserOnlineNow(s),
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

    const onlineCounts = {
      total: users.filter(isUserOnlineNow).length,
      admins: admins.filter(isUserOnlineNow).length,
      buyers: buyers.filter(isUserOnlineNow).length,
      sellers: sellers.filter(isUserOnlineNow).length
    };

    res.json({
      totalUsers: users.length,
      buyerCount: buyers.length,
      localBuyerCount: localBuyers.length,
      sellerCount: sellers.length,
      adminCount: admins.length,
      socialAccountCount: socialAccounts.length,
      onlineCounts: onlineCounts,
      admins: admins.map(function (a) { return Object.assign({}, a.toObject(), { isOnline: isUserOnlineNow(a) }); }),
      socialAccounts: socialAccounts.map(function (sc) { return Object.assign({}, sc.toObject(), { isOnline: isUserOnlineNow(sc) }); }),
      buyers: buyers.map(function (b) { return Object.assign({}, b.toObject(), { isOnline: isUserOnlineNow(b) }); }),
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
    '<span class="hidden xl:inline text-emerald-400 font-semibold"><i class="fa-solid fa-bolt mr-1"></i> Flash Ends: <b id="flashCountdown">03:45:12</b></span>' +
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
    '<p class="text-xs text-gray-500 mt-1">Security Approval: <b>Telegram Owner Flow (' + maskPhone(OWNER_APPROVAL_PHONE) + ')</b> &middot; <span id="liveOnlineBadge" class="text-emerald-700 font-bold">Online Now: 0</span></p>' +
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
    '<div class="bg-gray-50 p-4 rounded-2xl border text-center"><h4 class="text-gray-500 font-semibold text-xs uppercase">Total Users</h4><p id="directAdminTotalUsers" class="text-2xl font-black text-black mt-1">0</p><p id="onlineTotalSub" class="text-[11px] text-emerald-700 font-bold mt-0.5">0 online</p></div>' +
    '<div class="bg-purple-50 p-4 rounded-2xl border border-purple-100 text-center"><h4 class="text-gray-500 font-semibold text-xs uppercase">Admins</h4><p id="directAdminCount" class="text-2xl font-black text-purple-700 mt-1">0</p><p id="onlineAdminsSub" class="text-[11px] text-emerald-700 font-bold mt-0.5">0 online</p></div>' +
    '<div class="bg-blue-50 p-4 rounded-2xl border border-blue-100 text-center"><h4 class="text-gray-500 font-semibold text-xs uppercase">Local Buyers</h4><p id="directAdminBuyerCount" class="text-2xl font-black text-blue-700 mt-1">0</p><p id="onlineBuyersSub" class="text-[11px] text-emerald-700 font-bold mt-0.5">0 online</p></div>' +
    '<div class="bg-amber-50 p-4 rounded-2xl border border-amber-200 text-center"><h4 class="text-gray-500 font-semibold text-xs uppercase">Sellers</h4><p id="directAdminSellerCount" class="text-2xl font-black text-amber-600 mt-1">0</p><p id="onlineSellersSub" class="text-[11px] text-emerald-700 font-bold mt-0.5">0 online</p></div>' +
    '<div class="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 text-center"><h4 class="text-gray-500 font-semibold text-xs uppercase">Social Accounts</h4><p id="directAdminSocialCount" class="text-2xl font-black text-emerald-700 mt-1">0</p></div>' +
    '<div class="bg-orange-50 p-4 rounded-2xl border border-orange-100 text-center"><h4 class="text-gray-500 font-semibold text-xs uppercase">Products</h4><p id="directAdminProdCount" class="text-2xl font-black text-orange-600 mt-1">0</p></div>' +
    '</div>' +
    '<h4 class="font-black text-xl mb-3 text-gray-900 flex items-center gap-2"><i class="fa-solid fa-user-shield text-purple-700"></i> Authorized Admins</h4>' +
    '<div id="adminAccountsList" class="space-y-2 text-sm mb-8"><p class="text-gray-400">Loading admins...</p></div>' +
    '<h4 class="font-black text-xl mb-3 text-gray-900 flex items-center gap-2"><i class="fa-solid fa-store text-amber-600"></i> Sellers Details & Items Sold</h4>' +
    '<div id="adminSellersList" class="space-y-4 text-sm mb-8"><p class="text-gray-400">Loading sellers...</p></div>' +
    '<h4 class="font-black text-xl mb-3 text-gray-900 flex items-center gap-2"><i class="fa-solid fa-users text-blue-600"></i> Buyers Details</h4>' +
    '<div id="adminBuyersList" class="space-y-3 text-sm mb-8"><p class="text-gray-400">Loading buyers...</p></div>' +
    '<h4 class="font-black text-xl mb-3 text-gray-900 flex items-center gap-2"><i class="fa-solid fa-globe text-emerald-700"></i> Social Accounts (Google / Facebook)</h4>' +
    '<div id="adminSocialList" class="space-y-2 text-sm mb-8"><p class="text-gray-400">Loading social accounts...</p></div>' +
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
    '<p class="text-zinc-300 text-sm mb-6">Create a Seller account (10% commission rule), list products, and reach Sri Lanka.</p>' +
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
    '<div class="flex items-center gap-3 flex-wrap">' +
    '<input type="number" id="maxPriceFilter" onchange="applySortAndRender()" placeholder="Max Rs." class="bg-[#161616] w-28 text-xs text-zinc-200 border border-zinc-700 rounded-xl px-3 py-2 outline-none" />' +
    '<select id="sortProductsSelect" onchange="applySortAndRender()" class="bg-[#161616] text-xs text-zinc-200 border border-zinc-700 rounded-xl px-3 py-2 outline-none">' +
    '<option value="default">Sort: Featured</option>' +
    '<option value="price-asc">Price: Low to High</option>' +
    '<option value="price-desc">Price: High to Low</option>' +
    '<option value="rating-desc">Rating: High to Low</option>' +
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
    '<p class="text-zinc-400 text-xs">Sri Lanka luxury online shopping platform for electronics, fashion & lifestyle.</p>' +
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
    '<div><label class="block text-xs font-bold text-gray-600 mb-1">Account Type *</label><select id="regRole" onchange="toggleSellerTermsBox()" class="w-full p-3 border rounded-xl outline-none text-sm font-semibold bg-white/90"><option value="buyer">Buyer Account</option><option value="seller">Seller Account</option></select></div>' +
    '<div id="sellerTermsBox" class="hidden bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs space-y-2">' +
    '<p class="font-bold text-amber-950">KADEE.LK Seller Rules & Commission</p>' +
    '<p class="text-gray-700">1. Platform commission is <b>10%</b> on completed sales.<br/>2. Sellers must ship genuine items with accurate stock.<br/>3. Fraudulent listings lead to immediate suspension.</p>' +
    '<label class="flex items-center gap-2 font-bold text-gray-900 cursor-pointer"><input type="checkbox" id="acceptSellerTermsCheckbox" /> I agree to the 10% commission rule & seller terms.</label>' +
    '</div>' +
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
    '<!-- TELEGRAM ADMIN APPROVAL MODAL -->' +
    '<div id="adminSecurityModal" class="fixed inset-0 bg-black/90 backdrop-blur-md hidden z-50 flex justify-center items-center p-4 text-gray-900">' +
    '<div class="bg-white p-6 md:p-8 rounded-3xl w-full max-w-md shadow-2xl relative border-2 border-amber-500">' +
    '<button type="button" onclick="cancelAdminSecurityProcess()" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl cursor-pointer">&times;</button>' +
    '<h3 class="text-xl font-black text-black mb-2">Telegram Owner Approval</h3>' +
    '<p id="ownerPromptText" class="text-xs text-gray-800 bg-amber-50 p-4 rounded-xl border border-amber-300 mb-3 font-semibold"></p>' +
    '<p id="approvalStatusText" class="text-xs text-blue-700 font-bold mb-4">Status: Waiting for Telegram approval...</p>' +
    '<button type="button" onclick="cancelAdminSecurityProcess()" class="w-full bg-zinc-900 text-white py-2.5 rounded-xl font-bold text-xs cursor-pointer">Cancel Login</button>' +
    '</div>' +
    '</div>' +
    '<!-- PRODUCT QUICK VIEW MODAL -->' +
    '<div id="quickViewModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">' +
    '<div class="bg-white p-6 md:p-8 rounded-3xl w-full max-w-2xl shadow-2xl relative border-2 border-amber-500 max-h-[90vh] overflow-y-auto">' +
    '<button type="button" onclick="closeModal(\'quickViewModal\')" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl cursor-pointer">&times;</button>' +
    '<div id="quickViewContent"></div>' +
    '</div>' +
    '</div>' +
    '<!-- SELLER MODAL -->' +
    '<div id="sellerModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">' +
    '<div class="bg-white p-7 rounded-3xl w-full max-w-md shadow-2xl relative border-2 border-amber-500">' +
    '<button type="button" onclick="closeSellerModal()" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl cursor-pointer">&times;</button>' +
    '<h3 class="text-2xl font-black mb-2 text-black">Seller Hub</h3>' +
    '<p class="text-xs text-amber-800 bg-amber-50 border border-amber-300 rounded-xl p-2.5 mb-4 font-semibold">10% platform commission applies to every completed sale.</p>' +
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
    '<!-- CART DRAWER -->' +
    '<div id="cartModal" class="fixed right-0 top-0 w-full max-w-md h-full bg-white text-gray-900 shadow-2xl z-50 transform translate-x-full transition-transform duration-300 p-6 flex flex-col">' +
    '<div class="flex justify-between items-center border-b pb-4"><h3 class="text-xl font-black text-black">Shopping Cart</h3><button type="button" onclick="toggleCart()" class="text-gray-400 hover:text-black font-bold text-2xl cursor-pointer">&times;</button></div>' +
    '<div id="cartItems" class="flex-1 overflow-y-auto py-4 space-y-3"><p class="text-gray-400 text-center py-8">Your cart is empty.</p></div>' +
    '<div class="border-t pt-4 space-y-2.5 text-sm">' +
    '<div class="grid grid-cols-2 gap-2">' +
    '<select id="checkoutDistrict" onchange="updateCartUI()" class="p-2.5 border rounded-xl text-xs font-bold"><option value="Colombo">Colombo</option><option value="Gampaha">Gampaha</option><option value="Kandy">Kandy</option><option value="Galle">Galle</option><option value="Jaffna">Jaffna</option><option value="Trincomalee">Trincomalee</option></select>' +
    '<select id="checkoutPayment" class="p-2.5 border rounded-xl text-xs font-bold"><option value="COD">Cash on Delivery</option><option value="CARD">Card / Gateway</option><option value="BANK">Bank Transfer</option></select>' +
    '</div>' +
    '<div class="flex gap-2">' +
    '<input type="text" id="checkoutPromo" placeholder="Promo (KADEE10)" class="flex-1 p-2.5 border rounded-xl text-xs" />' +
    '<button type="button" onclick="updateCartUI()" class="bg-zinc-900 text-amber-300 px-3 rounded-xl text-xs font-bold cursor-pointer">Apply</button>' +
    '</div>' +
    '<input type="text" id="checkoutPhone" placeholder="Delivery Phone (07* *******)" class="w-full p-2.5 border rounded-xl text-xs" />' +
    '<input type="text" id="checkoutAddress" placeholder="Delivery Address" class="w-full p-2.5 border rounded-xl text-xs" />' +
    '<div id="cartBreakdown" class="text-xs text-gray-600 space-y-1"></div>' +
    '<div class="flex justify-between font-black text-lg"><span>Total:</span><span id="cartTotal" class="text-amber-700">Rs. 0</span></div>' +
    '<button type="button" onclick="checkout()" class="w-full gold-bg py-3.5 rounded-xl font-black cursor-pointer">Place Order</button>' +
    '</div>' +
    '</div>' +
    '<!-- TRACK ORDER MODAL WITH GOOGLE MAPS EMBED -->' +
    '<div id="trackOrderModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">' +
    '<div class="bg-white p-7 rounded-3xl w-full max-w-2xl shadow-2xl relative border-2 border-amber-500 max-h-[90vh] overflow-y-auto">' +
    '<button type="button" onclick="closeModal(\'trackOrderModal\')" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl cursor-pointer">&times;</button>' +
    '<h3 class="text-2xl font-black mb-3">Track Order</h3>' +
    '<div class="flex gap-2 mb-4"><input type="text" id="trackQueryInput" placeholder="Order ID or Email..." class="flex-1 p-3 border rounded-xl text-sm" /><button type="button" onclick="trackOrderSearch()" class="gold-bg px-5 rounded-xl font-extrabold text-sm cursor-pointer">Track</button></div>' +
    '<div id="trackOrderResults" class="space-y-3 text-xs"></div>' +
    '</div>' +
    '</div>' +
    '<!-- HELP MODAL -->' +
    '<div id="helpModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">' +
    '<div class="bg-white p-7 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500">' +
    '<button type="button" onclick="closeModal(\'helpModal\')" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl cursor-pointer">&times;</button>' +
    '<h3 class="text-2xl font-black mb-3">Help & Support</h3>' +
    '<p class="text-xs text-gray-600 mb-3">Forwarded to: ' + SUPPORT_EMAIL + '</p>' +
    '<div class="space-y-2.5 text-xs">' +
    '<input type="text" id="helpName" placeholder="Your name" class="w-full p-2.5 border rounded-xl" />' +
    '<input type="email" id="helpEmail" placeholder="_____@gmail.com" class="w-full p-2.5 border rounded-xl" />' +
    '<input type="text" id="helpSubject" placeholder="Subject (e.g. Order, Seller, Warranty)" class="w-full p-2.5 border rounded-xl" />' +
    '<textarea id="helpMessage" rows="3" placeholder="Message *" class="w-full p-2.5 border rounded-xl"></textarea>' +
    '<button type="button" onclick="submitHelpTicket()" class="w-full gold-bg py-3 rounded-xl font-extrabold text-sm cursor-pointer">Send Message</button>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<div id="aboutModal" class="fixed inset-0 bg-black/80 backdrop-blur-sm hidden z-50 flex justify-center items-center p-4 text-gray-900">' +
    '<div class="bg-white p-7 rounded-3xl w-full max-w-lg shadow-2xl relative border-2 border-amber-500">' +
    '<button type="button" onclick="closeModal(\'aboutModal\')" class="absolute top-4 right-5 text-gray-400 hover:text-black font-bold text-2xl cursor-pointer">&times;</button>' +
    '<h3 class="text-2xl font-black mb-3">About KADEE.LK</h3>' +
    '<p class="text-sm text-gray-700">KADEE.LK is Sri Lanka\'s luxury online marketplace with verified sellers, transparent 10% commission rules, live order map tracking, and buyer protection.</p>' +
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
    'var approvalPollTimer = null;' +
    'var adminStatsTimer = null;' +
    'var flashSecondsLeft = 3 * 3600 + 45 * 60 + 12;' +
    'try { cart = JSON.parse(localStorage.getItem("kadee_cart") || "[]"); } catch (e) { cart = []; }' +
    'try { wishlist = JSON.parse(localStorage.getItem("kadee_wishlist") || "[]"); } catch (e) { wishlist = []; }' +
    'try { currentUser = JSON.parse(localStorage.getItem("kadee_user") || "null"); } catch (e) { currentUser = null; }' +
    'setInterval(function () {' +
    '  flashSecondsLeft = flashSecondsLeft > 0 ? flashSecondsLeft - 1 : 14400;' +
    '  var h = String(Math.floor(flashSecondsLeft / 3600)).padStart(2, "0");' +
    '  var m = String(Math.floor((flashSecondsLeft % 3600) / 60)).padStart(2, "0");' +
    '  var s = String(flashSecondsLeft % 60).padStart(2, "0");' +
    '  var el = document.getElementById("flashCountdown");' +
    '  if (el) el.innerText = h + ":" + m + ":" + s;' +
    '}, 1000);' +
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
    'function renderOrderTimeline(status) {' +
    '  var steps = ["Processing", "Packed", "Shipped", "Delivered"];' +
    '  if (status === "Cancelled") return "<span class=\\"text-red-600 font-bold\\">Order Cancelled</span>";' +
    '  var idx = steps.indexOf(status);' +
    '  return "<div class=\\"flex gap-1.5 flex-wrap my-1\\">" + steps.map(function (st, i) {' +
    '    var active = i <= idx;' +
    '    return "<span class=\\"px-2 py-0.5 rounded-full text-[10px] font-bold " + (active ? "bg-amber-500 text-black" : "bg-gray-200 text-gray-500") + "\\">" + st + "</span>";' +
    '  }).join("") + "</div>";' +
    '}' +
    'function trackOrderSearch() {' +
    '  var q = (document.getElementById("trackQueryInput").value || "").trim();' +
    '  var box = document.getElementById("trackOrderResults");' +
    '  if (!q) { box.innerHTML = "<p class=\\"text-red-500\\">Enter Order ID or Email.</p>"; return; }' +
    '  fetch("/api/orders/track?q=" + encodeURIComponent(q))' +
    '    .then(function (r) { return r.json(); })' +
    '    .then(function (data) {' +
    '      if (!data.orders || data.orders.length === 0) { box.innerHTML = "<p class=\\"text-gray-500\\">No orders found.</p>"; return; }' +
    '      box.innerHTML = data.orders.map(function (o) {' +
    '        var locQuery = encodeURIComponent((o.address || o.district || "Colombo") + ", Sri Lanka");' +
    '        var embedUrl = "https://www.google.com/maps?q=" + locQuery + "&output=embed";' +
    '        var mapUrl = "https://www.google.com/maps/search/?api=1&query=" + locQuery;' +
    '        return "<div class=\\"border p-3 rounded-xl bg-gray-50 space-y-2\\"><div class=\\"flex justify-between\\"><b>" + o.orderId + "</b><span class=\\"font-bold text-amber-700\\">" + o.status + "</span></div>" + renderOrderTimeline(o.status) + "<div>Rs. " + Number(o.totalAmount).toLocaleString() + " (" + (o.paymentMethod || "COD") + ")</div><iframe src=\\"" + embedUrl + "\\" class=\\"w-full h-44 rounded-xl border\\" loading=\\"lazy\\" referrerpolicy=\\"no-referrer-when-downgrade\\"></iframe><a href=\\"" + mapUrl + "\\" target=\\"_blank\\" rel=\\"noopener\\" class=\\"inline-block text-blue-700 font-bold underline\\">Open in Google Maps</a></div>";' +
    '      }).join("");' +
    '    });' +
    '}' +
    'function submitHelpTicket() {' +
    '  var name = (document.getElementById("helpName").value || "").trim();' +
    '  var email = (document.getElementById("helpEmail").value || "").trim();' +
    '  var subject = (document.getElementById("helpSubject").value || "").trim();' +
    '  var msg = (document.getElementById("helpMessage").value || "").trim();' +
    '  if (!name || !msg) { alert("Name and message required."); return; }' +
    '  fetch("/api/support", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name, email: email, subject: subject, message: msg }) })' +
    '    .then(function (r) { return r.json(); })' +
    '    .then(function (d) { alert(d.message || "Sent"); closeModal("helpModal"); });' +
    '}' +
    'function updateUIState() {' +
    '  var sellerBtn = document.getElementById("sellerDashboardBtn");' +
    '  var adminBox = document.getElementById("adminDirectDashboard");' +
    '  if (sellerBtn) sellerBtn.classList.add("hidden");' +
    '  if (adminBox) adminBox.classList.add("hidden");' +
    '  if (adminStatsTimer) { clearInterval(adminStatsTimer); adminStatsTimer = null; }' +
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
    '      adminStatsTimer = setInterval(loadAdminDirectStats, 10000);' +
    '    } else if (currentUser.role === "seller") {' +
    '      sellerBtn.classList.remove("hidden");' +
    '    }' +
    '  } else {' +
    '    document.getElementById("userDisplay").innerText = "";' +
    '    document.getElementById("authBtn").classList.remove("hidden");' +
    '    document.getElementById("logoutBtn").classList.add("hidden");' +
    '  }' +
    '}' +
    'function onlinePill(isOnline) {' +
    '  return isOnline' +
    '    ? "<span class=\\"px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800\\">ONLINE</span>"' +
    '    : "<span class=\\"px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-200 text-gray-600\\">OFFLINE</span>";' +
    '}' +
    'function loadAdminDirectStats() {' +
    '  fetch("/api/admin/stats").then(function (r) { return r.json(); }).then(function (stats) {' +
    '    var oc = stats.onlineCounts || { total: 0, admins: 0, buyers: 0, sellers: 0 };' +
    '    var badge = document.getElementById("liveOnlineBadge");' +
    '    if (badge) badge.innerText = "Online Now: " + oc.total + " (Admins: " + oc.admins + ", Buyers: " + oc.buyers + ", Sellers: " + oc.sellers + ")";' +
    '    document.getElementById("onlineTotalSub").innerText = oc.total + " online";' +
    '    document.getElementById("onlineAdminsSub").innerText = oc.admins + " online";' +
    '    document.getElementById("onlineBuyersSub").innerText = oc.buyers + " online";' +
    '    document.getElementById("onlineSellersSub").innerText = oc.sellers + " online";' +
    '    document.getElementById("ownerIncomeAmount").innerText = "Rs. " + Number(stats.ownerIncome || 0).toLocaleString();' +
    '    document.getElementById("grossSalesAmount").innerText = "Rs. " + Number(stats.grossSales || 0).toLocaleString();' +
    '    document.getElementById("directAdminTotalUsers").innerText = stats.totalUsers || 0;' +
    '    document.getElementById("directAdminCount").innerText = stats.adminCount || 0;' +
    '    document.getElementById("directAdminBuyerCount").innerText = stats.localBuyerCount || 0;' +
    '    document.getElementById("directAdminSellerCount").innerText = stats.sellerCount || 0;' +
    '    document.getElementById("directAdminSocialCount").innerText = stats.socialAccountCount || 0;' +
    '    document.getElementById("directAdminProdCount").innerText = stats.productCount || 0;' +
    '    var aBox = document.getElementById("adminAccountsList");' +
    '    aBox.innerHTML = (!stats.admins || stats.admins.length === 0) ? "<p class=\\"text-gray-400\\">No admins.</p>" : stats.admins.map(function (a) {' +
    '      return "<div class=\\"bg-purple-50 p-3 rounded-xl border flex flex-wrap justify-between items-center gap-2\\"><b>" + a.name + "</b><div class=\\"flex items-center gap-2\\"><span>" + a.email + "</span>" + onlinePill(a.isOnline) + "</div></div>";' +
    '    }).join("");' +
    '    var sBox = document.getElementById("adminSellersList");' +
    '    if (!stats.sellers || stats.sellers.length === 0) {' +
    '      sBox.innerHTML = "<p class=\\"text-gray-400\\">No registered sellers yet.</p>";' +
    '    } else {' +
    '      sBox.innerHTML = stats.sellers.map(function (s) {' +
    '        var itemsHtml = (!s.items || s.items.length === 0)' +
    '          ? "<p class=\\"text-xs text-gray-400 mt-2\\">No items listed by this seller yet.</p>"' +
    '          : "<div class=\\"mt-2 space-y-1\\">" + s.items.map(function (it) {' +
    '              return "<div class=\\"flex justify-between items-center bg-white px-3 py-1.5 rounded-lg border text-xs\\"><span class=\\"font-bold text-gray-800\\">" + it.title + "</span><span class=\\"font-black text-amber-700\\">Rs. " + Number(it.price).toLocaleString() + " (Stock: " + (it.stock || 0) + ")</span></div>";' +
    '            }).join("") + "</div>";' +
    '        return "<div class=\\"bg-amber-50/70 p-4 rounded-2xl border border-amber-200\\"><div class=\\"flex flex-wrap justify-between items-center gap-2\\"><div><span class=\\"font-black text-gray-900\\">" + s.name + "</span> <span class=\\"text-xs text-gray-600\\">(" + s.email + ")</span></div><div class=\\"flex items-center gap-2\\">" + onlinePill(s.isOnline) + "<span class=\\"text-xs font-bold text-amber-900 bg-amber-100 px-3 py-1 rounded-full\\">Phone: " + (s.phone || "-") + " | Terms: " + (s.acceptedSellerTerms ? "OK" : "Pending") + "</span></div></div>" + itemsHtml + "</div>";' +
    '      }).join("");' +
    '    }' +
    '    var bBox = document.getElementById("adminBuyersList");' +
    '    if (!stats.buyers || stats.buyers.length === 0) {' +
    '      bBox.innerHTML = "<p class=\\"text-gray-400\\">No registered buyers yet.</p>";' +
    '    } else {' +
    '      bBox.innerHTML = stats.buyers.map(function (b) {' +
    '        return "<div class=\\"bg-blue-50/60 p-3.5 rounded-2xl border border-blue-100 flex flex-wrap justify-between items-center gap-2\\"><div><span class=\\"font-bold text-gray-900\\">" + b.name + "</span> <span class=\\"text-xs text-gray-600\\">(" + b.email + ")</span></div><div class=\\"flex items-center gap-2\\">" + onlinePill(b.isOnline) + "<span class=\\"text-xs font-bold text-blue-800 bg-blue-100 px-3 py-1 rounded-full\\">Provider: " + (b.authProvider || "local") + "</span></div></div>";' +
    '      }).join("");' +
    '    }' +
    '    var socBox = document.getElementById("adminSocialList");' +
    '    socBox.innerHTML = (!stats.socialAccounts || stats.socialAccounts.length === 0) ? "<p class=\\"text-gray-400\\">No social accounts yet.</p>" : stats.socialAccounts.map(function (sc) {' +
    '      return "<div class=\\"bg-emerald-50 p-3 rounded-xl border flex flex-wrap justify-between items-center gap-2\\"><b>" + sc.name + "</b><div class=\\"flex items-center gap-2\\"><span>" + sc.email + " (" + sc.authProvider + ")</span>" + onlinePill(sc.isOnline) + "</div></div>";' +
    '    }).join("");' +
    '    var oBox = document.getElementById("directAdminOrdersList");' +
    '    oBox.innerHTML = (!stats.orders || stats.orders.length === 0) ? "<p class=\\"text-gray-400\\">No orders yet.</p>" : stats.orders.map(function (o) {' +
    '      return "<div class=\\"bg-gray-50 p-3 rounded-xl border flex flex-wrap justify-between items-center gap-2\\"><div><b>" + o.orderId + "</b> (" + o.buyerEmail + ") Rs. " + Number(o.totalAmount).toLocaleString() + " [Cut: Rs. " + Number(o.ownerCommission || 0).toLocaleString() + "]</div><select onchange=\\"updateOrderStatus(\'" + o.orderId + "\', this.value)\\" class=\\"border rounded-lg px-2 py-1 text-xs font-bold\\"><option " + (o.status === "Processing" ? "selected" : "") + ">Processing</option><option " + (o.status === "Packed" ? "selected" : "") + ">Packed</option><option " + (o.status === "Shipped" ? "selected" : "") + ">Shipped</option><option " + (o.status === "Delivered" ? "selected" : "") + ">Delivered</option><option " + (o.status === "Cancelled" ? "selected" : "") + ">Cancelled</option></select></div>";' +
    '    }).join("");' +
    '    var tBox = document.getElementById("directAdminTicketsList");' +
    '    tBox.innerHTML = (!stats.tickets || stats.tickets.length === 0) ? "<p class=\\"text-gray-400\\">No support messages yet.</p>" : stats.tickets.map(function (t) {' +
    '      return "<div class=\\"bg-purple-50/60 p-3 rounded-xl border border-purple-100\\"><b>" + (t.name || "User") + "</b> (" + (t.email || "-") + "): " + (t.message || "") + "</div>";' +
    '    }).join("");' +
    '  });' +
    '}' +
    'function updateOrderStatus(orderId, status) {' +
    '  fetch("/api/orders/" + encodeURIComponent(orderId) + "/status", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: status }) })' +
    '    .then(function (r) { return r.json(); })' +
    '    .then(function (d) { if (d.success) loadAdminDirectStats(); });' +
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
    '  var maxPrice = Number(document.getElementById("maxPriceFilter").value || 0);' +
    '  if (maxPrice > 0) list = list.filter(function (p) { return Number(p.price) <= maxPrice; });' +
    '  var sortVal = document.getElementById("sortProductsSelect").value;' +
    '  if (sortVal === "price-asc") list.sort(function (a, b) { return a.price - b.price; });' +
    '  if (sortVal === "price-desc") list.sort(function (a, b) { return b.price - a.price; });' +
    '  if (sortVal === "rating-desc") list.sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); });' +
    '  displayProducts(list);' +
    '}' +
    'function displayProducts(items) {' +
    '  var grid = document.getElementById("productGrid");' +
    '  if (!grid) return;' +
    '  if (!items || items.length === 0) { grid.innerHTML = "<p class=\\"col-span-full text-center text-zinc-400 py-12\\">No products found.</p>"; return; }' +
    '  grid.innerHTML = items.map(function (p) {' +
    '    var disc = p.oldPrice && p.oldPrice > p.price ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 0;' +
    '    var badge = disc > 0 ? "<span class=\\"bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full\\">-" + disc + "%</span>" : "";' +
    '    return "<div class=\\"bg-white text-gray-900 rounded-2xl shadow-md p-3 flex flex-col justify-between border border-zinc-200\\"><div><div class=\\"relative\\"><img src=\\"" + p.image + "\\" alt=\\"" + p.title + "\\" onclick=\\"openQuickView(\'" + p._id + "\')\\" class=\\"w-full h-36 object-cover rounded-xl mb-2 bg-gray-100 cursor-pointer\\" /><div class=\\"absolute top-2 left-2\\">" + badge + "</div></div><h3 onclick=\\"openQuickView(\'" + p._id + "\')\\" class=\\"font-bold text-gray-900 text-sm truncate cursor-pointer hover:text-amber-700\\">" + p.title + "</h3><p class=\\"text-amber-700 font-black text-base mt-1\\">Rs. " + Number(p.price).toLocaleString() + "</p><p class=\\"text-[11px] text-gray-500\\">" + p.category + " &middot; &#9733; " + (p.rating || 4.8) + " (" + (p.stock || 0) + " left)</p></div><div class=\\"mt-3 flex gap-1.5\\"><button type=\\"button\\" onclick=\\"addToCart(\'" + p._id + "\')\\" class=\\"flex-1 gold-bg py-2 rounded-xl font-bold text-xs cursor-pointer\\">Add to Cart</button><button type=\\"button\\" onclick=\\"toggleWishlist(\'" + p._id + "\')\\" class=\\"px-2.5 py-2 border rounded-xl text-xs cursor-pointer\\"><i class=\\"fa-solid fa-heart text-red-500\\"></i></button></div></div>";' +
    '  }).join("");' +
    '}' +
    'function openQuickView(id) {' +
    '  var p = products.find(function (item) { return item._id === id; });' +
    '  if (!p) return;' +
    '  var revs = (p.reviews || []).map(function (r) { return "<div class=\\"bg-gray-50 p-2 rounded-lg border text-xs\\"><b>" + r.author + "</b> (&#9733; " + r.rating + "): " + r.comment + "</div>"; }).join("");' +
    '  document.getElementById("quickViewContent").innerHTML = "<div class=\\"grid grid-cols-1 md:grid-cols-2 gap-5\\"><img src=\\"" + p.image + "\\" class=\\"w-full h-60 object-cover rounded-2xl border\\" /><div class=\\"space-y-2\\"><span class=\\"text-xs font-bold uppercase text-amber-700\\">" + p.category + "</span><h3 class=\\"text-2xl font-black\\">" + p.title + "</h3><p class=\\"text-xl font-black text-amber-700\\">Rs. " + Number(p.price).toLocaleString() + "</p><p class=\\"text-xs text-gray-600\\">" + (p.description || "") + "</p><p class=\\"text-xs font-bold text-emerald-700\\">" + (p.warranty || "Verified Genuine") + " &middot; Stock: " + (p.stock || 0) + "</p><button type=\\"button\\" onclick=\\"addToCart(\'" + p._id + "\'); closeModal(\'quickViewModal\');\\" class=\\"w-full gold-bg py-3 rounded-xl font-black text-sm cursor-pointer\\">Add to Cart</button></div></div><div class=\\"mt-5 border-t pt-4 space-y-2\\"><h4 class=\\"font-black text-sm\\">Verified Reviews</h4><div class=\\"space-y-1.5\\">" + (revs || "<p class=\\"text-xs text-gray-400\\">No reviews yet.</p>") + "</div><div class=\\"flex gap-2 pt-2\\"><input id=\\"revAuthor\\" placeholder=\\"Your name\\" class=\\"border rounded-xl px-3 py-2 text-xs w-36\\" /><input id=\\"revComment\\" placeholder=\\"Write a review...\\" class=\\"border rounded-xl px-3 py-2 text-xs flex-1\\" /><button type=\\"button\\" onclick=\\"submitReview(\'" + p._id + "\')\\" class=\\"bg-zinc-900 text-amber-300 px-4 rounded-xl text-xs font-bold cursor-pointer\\">Post</button></div></div>";' +
    '  openModal("quickViewModal");' +
    '}' +
    'function submitReview(id) {' +
    '  var author = (document.getElementById("revAuthor").value || (currentUser && currentUser.name) || "Buyer").trim();' +
    '  var comment = (document.getElementById("revComment").value || "").trim();' +
    '  if (!comment) return;' +
    '  fetch("/api/products/" + encodeURIComponent(id) + "/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ author: author, rating: 5, comment: comment }) })' +
    '    .then(function (r) { return r.json(); })' +
    '    .then(function (d) { if (d.success) { fetchProducts(); closeModal("quickViewModal"); alert("Review posted!"); } });' +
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
    'function toggleSellerTermsBox() {' +
    '  var role = document.getElementById("regRole").value;' +
    '  var box = document.getElementById("sellerTermsBox");' +
    '  if (box) box.classList.toggle("hidden", role !== "seller");' +
    '}' +
    'function openAuthModal(mode, presetRole) {' +
    '  isRegisterMode = (mode === "register");' +
    '  var emailInput = document.getElementById("authEmail");' +
    '  var passInput = document.getElementById("authPassword");' +
    '  var regNameInput = document.getElementById("regName");' +
    '  var regPhoneInput = document.getElementById("regPhone");' +
    '  var regOtpInput = document.getElementById("regOtp");' +
    '  var termsChk = document.getElementById("acceptSellerTermsCheckbox");' +
    '  emailInput.value = ""; passInput.value = "";' +
    '  if (regNameInput) regNameInput.value = "";' +
    '  if (regPhoneInput) regPhoneInput.value = "";' +
    '  if (regOtpInput) regOtpInput.value = "";' +
    '  if (termsChk) termsChk.checked = false;' +
    '  document.getElementById("authTitle").innerText = isRegisterMode ? "Create KADEE.LK Account" : "Login to KADEE.LK";' +
    '  document.getElementById("registerFields").classList.toggle("hidden", !isRegisterMode);' +
    '  document.getElementById("authSubmitBtn").innerText = isRegisterMode ? "Create Account" : "Login";' +
    '  document.getElementById("authToggleText").innerText = isRegisterMode ? "Already have an account?" : "Don\'t have an account?";' +
    '  document.getElementById("authToggleBtn").innerText = isRegisterMode ? "Login here" : "Register here";' +
    '  if (isRegisterMode) {' +
    '    document.getElementById("authEmailLabel").innerText = "Email Address *";' +
    '    emailInput.placeholder = "_____@gmail.com";' +
    '    if (presetRole) document.getElementById("regRole").value = presetRole;' +
    '    toggleSellerTermsBox();' +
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
    '    .then(function (d) { alert(d.message || d.error); });' +
    '}' +
    'function socialLogin(provider) {' +
    '  var role = isRegisterMode ? document.getElementById("regRole").value : "buyer";' +
    '  window.location.href = "/api/auth/" + encodeURIComponent(provider) + "/start?role=" + encodeURIComponent(role);' +
    '}' +
    'function startApprovalPolling(requestId) {' +
    '  if (approvalPollTimer) clearInterval(approvalPollTimer);' +
    '  approvalPollTimer = setInterval(function () {' +
    '    fetch("/api/admin/approval-status?requestId=" + encodeURIComponent(requestId))' +
    '      .then(function (r) { return r.json(); })' +
    '      .then(function (d) {' +
    '        if (!d || !d.decision) return;' +
    '        if (d.decision === "approved") {' +
    '          clearInterval(approvalPollTimer);' +
    '          currentUser = pendingAdminUser;' +
    '          try { localStorage.setItem("kadee_user", JSON.stringify(currentUser)); } catch (e) {}' +
    '          pendingAdminUser = null; pendingApprovalRequestId = null;' +
    '          closeModal("adminSecurityModal");' +
    '          updateUIState();' +
    '        } else if (d.decision === "rejected" || d.decision === "expired") {' +
    '          clearInterval(approvalPollTimer);' +
    '          document.getElementById("approvalStatusText").innerText = "Status: " + d.decision.toUpperCase();' +
    '          alert("Admin login " + d.decision + ".");' +
    '          cancelAdminSecurityProcess();' +
    '        }' +
    '      });' +
    '  }, 2000);' +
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
    '    var acceptedSellerTerms = Boolean(document.getElementById("acceptSellerTermsCheckbox").checked);' +
    '    if (!name || !phone || !otp) { alert("Name, phone, and OTP are required."); return; }' +
    '    if (role === "seller" && !acceptedSellerTerms) { alert("Please accept the 10% commission rule & seller terms."); return; }' +
    '    fetch("/api/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name, email: email, password: password, phone: phone, otp: otp, role: role, acceptedSellerTerms: acceptedSellerTerms }) })' +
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
    '          document.getElementById("approvalStatusText").innerText = "Status: Waiting for Telegram approval...";' +
    '          openModal("adminSecurityModal");' +
    '          startApprovalPolling(d.requestId);' +
    '        } else {' +
    '          currentUser = d.user;' +
    '          try { localStorage.setItem("kadee_user", JSON.stringify(currentUser)); } catch (e) {}' +
    '          closeAuthModal();' +
    '          updateUIState();' +
    '        }' +
    '      });' +
    '  }' +
    '}' +
    'function cancelAdminSecurityProcess() { if (approvalPollTimer) clearInterval(approvalPollTimer); pendingAdminUser = null; pendingApprovalRequestId = null; closeModal("adminSecurityModal"); }' +
    'function logout() {' +
    '  var email = currentUser && currentUser.email ? currentUser.email : "";' +
    '  fetch("/api/logout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: email }) })' +
    '    .catch(function () {})' +
    '    .finally(function () {' +
    '      currentUser = null;' +
    '      try { localStorage.removeItem("kadee_user"); } catch (e) {}' +
    '      window.location.reload();' +
    '    });' +
    '}' +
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
    '    document.getElementById("cartBreakdown").innerHTML = "";' +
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
    '  var promo = (document.getElementById("checkoutPromo").value || "").trim().toUpperCase();' +
    '  var disc = promo === "KADEE10" ? Math.round(sub * 0.10) : (promo === "LUXURY500" && sub >= 10000 ? 500 : 0);' +
    '  var afterDisc = Math.max(0, sub - disc);' +
    '  var dist = document.getElementById("checkoutDistrict").value;' +
    '  var baseFee = ["Jaffna", "Trincomalee"].indexOf(dist) !== -1 ? 550 : 350;' +
    '  var fee = afterDisc >= 15000 ? 0 : baseFee;' +
    '  var total = afterDisc + fee;' +
    '  document.getElementById("cartBreakdown").innerHTML = "<div class=\\"flex justify-between\\"><span>Subtotal</span><span>Rs. " + sub.toLocaleString() + "</span></div>" + (disc > 0 ? "<div class=\\"flex justify-between text-emerald-700\\"><span>Promo (" + promo + ")</span><span>-Rs. " + disc.toLocaleString() + "</span></div>" : "") + "<div class=\\"flex justify-between\\"><span>Delivery (" + dist + ")</span><span>" + (fee === 0 ? "FREE" : "Rs. " + fee) + "</span></div>";' +
    '  document.getElementById("cartTotal").innerText = "Rs. " + total.toLocaleString();' +
    '  document.getElementById("cartTotalText").innerText = "Rs. " + total.toLocaleString();' +
    '}' +
    'function toggleCart() { document.getElementById("cartModal").classList.toggle("translate-x-full"); }' +
    'function checkout() {' +
    '  if (!currentUser) { alert("Login first."); openAuthModal("login"); return; }' +
    '  if (cart.length === 0) { alert("Cart is empty."); return; }' +
    '  var phone = (document.getElementById("checkoutPhone").value || "").trim();' +
    '  var address = (document.getElementById("checkoutAddress").value || "").trim();' +
    '  var district = document.getElementById("checkoutDistrict").value;' +
    '  var paymentMethod = document.getElementById("checkoutPayment").value;' +
    '  var promoCode = (document.getElementById("checkoutPromo").value || "").trim().toUpperCase();' +
    '  var sub = cart.reduce(function (s, i) { return s + (Number(i.price) * (i.qty || 1)); }, 0);' +
    '  fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ buyerEmail: currentUser.email, buyerName: currentUser.name, phone: phone, district: district, address: address, paymentMethod: paymentMethod, promoCode: promoCode, items: cart, totalAmount: sub }) })' +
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
