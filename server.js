const express = require('express');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3000;
const OWNER_APPROVAL_PHONE = '0707521138';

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
  sellerEmail: { type: String, default: 'diniduravishka649@gmail.com' },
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
'            if (!d.success) { alert(d.error || "Invalid credentials"); return; }' +
'            if (d.requiresSecurityVerification && d.user.role === "admin") {' +
'              closeAuthModal();' +
'              pendingAdminUser = d.user;' +
'              pendingApprovalRequestId = d.requestId;' +
'              document.getElementById("ownerPromptText").innerText = d.messageToOwner;' +
'              openModal("adminSecurityModal");' +
'            } else {' +
'              currentUser = d.user;' +
'              try { localStorage.setItem("kadee_user", JSON.stringify(currentUser)); } catch (e) {}' +
'              closeAuthModal();' +
'              updateUIState();' +
'            }' +
'          });' +
'      }' +
'    }' +

'    function respondToOwnerApproval(approved) {' +
'      fetch("/api/admin/owner-decision", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestId: pendingApprovalRequestId, approved: approved }) })' +
'        .then(function (r) { return r.json(); })' +
'        .then(function (d) {' +
'          if (approved && d.decision === "approved") {' +
'            currentUser = pendingAdminUser;' +
'            try { localStorage.setItem("kadee_user", JSON.stringify(currentUser)); } catch (e) {}' +
'            closeModal("adminSecurityModal");' +
'            updateUIState();' +
'          } else {' +
'            alert("Blocked by 0707521138");' +
'            cancelAdminSecurityProcess();' +
'          }' +
'        });' +
'    }' +

'    function cancelAdminSecurityProcess() { pendingAdminUser = null; pendingApprovalRequestId = null; closeModal("adminSecurityModal"); }' +

'    function logout() {' +
'      currentUser = null;' +
'      try { localStorage.removeItem("kadee_user"); } catch (e) {}' +
'      window.location.reload();' +
'    }' +

'    function openSellerModal() { if (!currentUser || (currentUser.role !== "seller" && currentUser.role !== "admin")) { alert("Seller or Admin required."); return; } openModal("sellerModal"); }' +
'    function closeSellerModal() { closeModal("sellerModal"); }' +

'    function addNewProduct() {' +
'      var title = (document.getElementById("prodTitle").value || "").trim();' +
'      var price = Number(document.getElementById("prodPrice").value);' +
'      var category = document.getElementById("prodCategory").value;' +
'      var image = (document.getElementById("prodImage").value || "").trim();' +
'      var description = (document.getElementById("prodDesc").value || "").trim();' +
'      var isFlashDeal = document.getElementById("prodFlashDeal").checked;' +
'      if (!title || !price || !image) { alert("Title, Price, and Image required."); return; }' +
'      fetch("/api/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: title, price: price, category: category, image: image, description: description, isFlashDeal: isFlashDeal, sellerEmail: currentUser.email }) })' +
'        .then(function (r) { return r.json(); })' +
'        .then(function (d) { alert(d.message || d.error); if (d.success) { closeSellerModal(); fetchProducts(); if (currentUser.role === "admin") loadAdminDirectStats(); } });' +
'    }' +

'    function addToCart(id) {' +
'      var item = products.find(function (p) { return p._id === id; });' +
'      if (!item) return;' +
'      var existing = cart.find(function (c) { return c._id === id; });' +
'      if (existing) existing.qty = (existing.qty || 1) + 1;' +
'      else cart.push({ _id: item._id, title: item.title, price: Number(item.price), image: item.image, qty: 1 });' +
'      saveAndRenderCart();' +
'      alert(item.title + " added to cart!");' +
'    }' +

'    function changeCartQty(idx, delta) {' +
'      if (!cart[idx]) return;' +
'      var next = (cart[idx].qty || 1) + delta;' +
'      if (next <= 0) cart.splice(idx, 1); else cart[idx].qty = next;' +
'      saveAndRenderCart();' +
'    }' +

'    function removeFromCart(idx) { cart.splice(idx, 1); saveAndRenderCart(); }' +

'    function saveAndRenderCart() {' +
'      try { localStorage.setItem("kadee_cart", JSON.stringify(cart)); } catch (e) {}' +
'      updateCartUI();' +
'    }' +

'    function updateCartUI() {' +
'      var count = cart.reduce(function (s, i) { return s + (i.qty || 1); }, 0);' +
'      document.getElementById("cartCount").innerText = count;' +
'      var box = document.getElementById("cartItems");' +
'      if (cart.length === 0) {' +
'        box.innerHTML = "<p class=\\"text-gray-400 text-center py-8\\">Your cart is empty.</p>";' +
'        document.getElementById("cartTotal").innerText = "Rs. 0";' +
'        document.getElementById("cartTotalText").innerText = "Rs. 0";' +
'        return;' +
'      }' +
'      var sub = 0;' +
'      box.innerHTML = cart.map(function (item, i) {' +
'        var qty = item.qty || 1;' +
'        var line = Number(item.price) * qty;' +
'        sub += line;' +
'        return "<div class=\\"flex justify-between items-center bg-gray-50 p-3 rounded-xl border\\"><div><p class=\\"font-bold text-xs\\">" + item.title + "</p><p class=\\"text-xs text-amber-700 font-bold\\">Rs. " + line.toLocaleString() + "</p><div class=\\"flex gap-2 mt-1 items-center\\"><button type=\\"button\\" onclick=\\"changeCartQty(" + i + ", -1)\\" class=\\"px-2 bg-gray-200 rounded font-bold cursor-pointer\\">-</button><span class=\\"text-xs\\">" + qty + "</span><button type=\\"button\\" onclick=\\"changeCartQty(" + i + ", 1)\\" class=\\"px-2 bg-gray-200 rounded font-bold cursor-pointer\\">+</button></div></div><button type=\\"button\\" onclick=\\"removeFromCart(" + i + ")\\" class=\\"text-red-600 font-bold text-xs cursor-pointer\\">Remove</button></div>";' +
'      }).join("");' +
'      var fee = sub >= 15000 ? 0 : 350;' +
'      var total = sub + fee;' +
'      document.getElementById("cartTotal").innerText = "Rs. " + total.toLocaleString();' +
'      document.getElementById("cartTotalText").innerText = "Rs. " + total.toLocaleString();' +
'    }' +

'    function toggleCart() { document.getElementById("cartModal").classList.toggle("translate-x-full"); }' +

'    function checkout() {' +
'      if (!currentUser) { alert("Login first."); openAuthModal("login"); return; }' +
'      if (cart.length === 0) { alert("Cart is empty."); return; }' +
'      var phone = (document.getElementById("checkoutPhone").value || "").trim();' +
'      var address = (document.getElementById("checkoutAddress").value || "").trim();' +
'      var sub = cart.reduce(function (s, i) { return s + (Number(i.price) * (i.qty || 1)); }, 0);' +
'      fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ buyerEmail: currentUser.email, buyerName: currentUser.name, phone: phone, address: address, items: cart, totalAmount: sub, paymentMethod: "COD" }) })' +
'        .then(function (r) { return r.json(); })' +
'        .then(function (d) { if (d.success) { alert("Order placed! ID: " + d.order.orderId); cart = []; saveAndRenderCart(); toggleCart(); } else { alert(d.error); } });' +
'    }' +

'    clearSearchAutofill();' +
'    document.getElementById("wishlistCount").innerText = wishlist.length;' +
'    updateCartUI();' +
'    updateUIState();' +
'    fetchProducts();' +
'  </script>' +
'</body>' +
'</html>');
});

app.listen(PORT, function () {
  console.log('KADEE.LK Server is running on port ' + PORT);
});
