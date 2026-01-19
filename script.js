// script.js - ฉบับสมบูรณ์ (Clean Version)

// ==========================================
// 1. ตัวแปรระบบ (System Variables)
// ==========================================
let cart = JSON.parse(localStorage.getItem('myCart')) || [];
let currentUser = JSON.parse(localStorage.getItem('currentUser'));
const SHIPPING_COST = 45; 

// รหัสผ่าน Admin
const ADMIN_USER = "admin";
const ADMIN_PASS = "1234";

// ==========================================
// 2. ทำงานเมื่อโหลดหน้าเว็บ (Main Entry Point)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    // 2.1 ทำงานทุกหน้า
    checkLoginState();
    updateCartBadge();

    // 2.2 ถ้ามี Sidebar ตะกร้า
    if (document.getElementById('cartItemsList')) {
        renderCartItems();
    }

    // 2.3 ถ้าอยู่หน้า Checkout
    if (window.location.pathname.includes('checkout.html') || document.getElementById('checkoutItemsList')) {
        loadCheckoutData();
    }

    // 2.4 ถ้าอยู่หน้า Admin (เช็คจากตารางลูกค้า)
    if (document.getElementById('customerTableBody')) {
        loadCustomerList();
    }

    // 2.5 ดักจับการกด Enter ที่ช่องรหัสผ่าน Admin
    const adminPassInput = document.getElementById('adminPass');
    if (adminPassInput) {
        adminPassInput.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') performAdminLogin();
        });
    }
});

// ==========================================
// 3. ระบบสมาชิก (User Authentication)
// ==========================================

// --- สมัครสมาชิก (บันทึกข้อมูลลง Database รวมด้วย) ---
function registerUser(event) {
    event.preventDefault();
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPass').value;
    const phone = document.getElementById('regPhone').value;
    const address = document.getElementById('regAddress').value;

    if (name && email && password) {
        const newUser = { 
            id: 'USER-' + Date.now(), 
            name, email, password, phone, address, 
            regDate: new Date().toLocaleDateString('th-TH'),
            profilePic: '' 
        };

        // 1. บันทึกลงฐานข้อมูลรวม (สำหรับ Admin ดู)
        const allUsers = JSON.parse(localStorage.getItem('userDatabase')) || [];
        allUsers.push(newUser);
        localStorage.setItem('userDatabase', JSON.stringify(allUsers));

        // 2. บันทึกเป็น User ล่าสุดที่สมัคร (สำหรับ Login)
        localStorage.setItem('registeredUser', JSON.stringify(newUser));

        alert('✅ สมัครสมาชิกสำเร็จ! ข้อมูลถูกบันทึกแล้ว');
        window.location.href = 'index.html';
    } else {
        alert('กรุณากรอกข้อมูลให้ครบถ้วน');
    }
}

// --- เข้าสู่ระบบ (ลูกค้า) ---
function loginUser() {
    const emailInput = document.getElementById('loginEmail').value.trim();
    const passInput = document.getElementById('loginPass').value.trim();
    const storedUser = JSON.parse(localStorage.getItem('registeredUser'));

    if (!storedUser) {
        alert("❌ ไม่พบข้อมูลสมาชิก! กรุณาสมัครสมาชิกก่อน");
        return;
    }

    if (emailInput === storedUser.email && passInput === storedUser.password) {
        localStorage.setItem('currentUser', JSON.stringify(storedUser));
        alert(`✅ ยินดีต้อนรับคุณ ${storedUser.name}`);
        
        const modalEl = document.getElementById('loginModal');
        if (modalEl) {
            const modal = bootstrap.Modal.getInstance(modalEl);
            if (modal) modal.hide();
        }
        window.location.reload();
    } else {
        alert("❌ อีเมลหรือรหัสผ่านไม่ถูกต้อง");
    }
}

// --- ออกจากระบบ ---
function logoutUser() {
    if(confirm("คุณต้องการออกจากระบบหรือไม่?")) {
        localStorage.removeItem('currentUser');
        window.location.href = 'index.html';
    }
}

// --- เช็คสถานะเพื่อปรับ Navbar ---
function checkLoginState() {
    const userZone = document.getElementById('userActionZone') || document.getElementById('navUserMenu');
    if (!userZone) return;

    const user = JSON.parse(localStorage.getItem('currentUser'));

    if (user) {
        const profileImg = user.profilePic || 'https://cdn-icons-png.flaticon.com/512/847/847969.png';
        userZone.innerHTML = `
            <div class="d-flex align-items-center gap-3">
                <a href="#" class="position-relative text-white me-2" data-bs-toggle="offcanvas" data-bs-target="#cartSidebar">
                    <i class="bi bi-cart-fill fs-5"></i>
                    <span id="cartBadge" class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style="display:none">0</span>
                </a>
                <div class="dropdown">
                    <a href="#" class="d-flex align-items-center text-white text-decoration-none dropdown-toggle" data-bs-toggle="dropdown">
                        <img src="${profileImg}" width="32" height="32" class="rounded-circle me-2 object-fit-cover" style="background: white;">
                        <span>${user.name}</span>
                    </a>
                    <ul class="dropdown-menu dropdown-menu-end shadow">
                        <li><a class="dropdown-item" href="profile.html">ข้อมูลส่วนตัว</a></li>
                        <li><a class="dropdown-item" href="orders.html">ประวัติการสั่งซื้อ</a></li>
                        <li><hr class="dropdown-divider"></li>
                        <li><button class="dropdown-item text-danger" onclick="logoutUser()">ออกจากระบบ</button></li>
                    </ul>
                </div>
            </div>`;
        updateCartBadge();
    } else {
        userZone.innerHTML = `
            <button class="btn btn-outline-warning text-white" data-bs-toggle="modal" data-bs-target="#loginModal">
                <i class="bi bi-box-arrow-in-right me-1"></i> เข้าสู่ระบบ
            </button>`;
    }
}

// ==========================================
// 4. ระบบตะกร้าสินค้า (Cart System)
// ==========================================
function addToCart(id, name, price, img) {
    if (!currentUser) {
        alert('กรุณาเข้าสู่ระบบก่อนซื้อสินค้า');
        const modalEl = document.getElementById('loginModal');
        if(modalEl) new bootstrap.Modal(modalEl).show();
        else window.location.href = 'register.html';
        return;
    }

    const existingItem = cart.find(item => item.id === id);
    if (existingItem) {
        existingItem.qty++;
    } else {
        cart.push({ id, name, price, img, qty: 1 });
    }
    saveCart();
    updateCartBadge();
    if (document.getElementById('cartItemsList')) renderCartItems();
    alert(`เพิ่ม "${name}" ลงตะกร้าแล้ว!`);
}

function removeFromCart(index) {
    cart.splice(index, 1);
    saveCart();
    renderCartItems();
    updateCartBadge();
    if (document.getElementById('checkoutItemsList')) loadCheckoutData();
}

function saveCart() {
    localStorage.setItem('myCart', JSON.stringify(cart));
}

function updateCartBadge() {
    const badge = document.getElementById('cartBadge');
    if (badge) {
        const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
        badge.innerText = totalQty;
        badge.style.display = totalQty > 0 ? 'block' : 'none';
    }
}

function renderCartItems() {
    const list = document.getElementById('cartItemsList');
    const priceEl = document.getElementById('cartTotalPrice');
    if (!list) return;

    list.innerHTML = '';
    let total = 0;

    if (cart.length === 0) {
        list.innerHTML = '<div class="text-center text-muted mt-5">ไม่มีสินค้าในตะกร้า</div>';
    } else {
        cart.forEach((item, index) => {
            total += item.price * item.qty;
            list.innerHTML += `
                <div class="d-flex align-items-center mb-3 border-bottom pb-2">
                    <img src="${item.img}" width="50" height="50" class="rounded object-fit-cover">
                    <div class="ms-3 flex-grow-1">
                        <h6 class="mb-0 text-truncate" style="max-width: 140px;">${item.name}</h6>
                        <small class="text-muted">฿${item.price.toLocaleString()} x ${item.qty}</small>
                    </div>
                    <button class="btn btn-sm text-danger" onclick="removeFromCart(${index})">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>`;
        });
    }
    if (priceEl) priceEl.innerText = '฿' + total.toLocaleString();
}

// --- แสดงรายละเอียดสินค้า (Modal) ---
function showDetails(button) {
    const id = button.getAttribute('data-id');
    const name = button.getAttribute('data-name');
    const price = button.getAttribute('data-price');
    const img = button.getAttribute('data-img');
    const desc = button.getAttribute('data-desc');
    const brand = button.getAttribute('data-brand') || '-';
    const model = button.getAttribute('data-model') || '-';

    document.getElementById('detailModalTitle').innerText = name;
    document.getElementById('detailModalPrice').innerText = '฿' + Number(price).toLocaleString();
    document.getElementById('detailModalImg').src = img;
    document.getElementById('detailDesc').innerText = desc;
    document.getElementById('detailBrand').innerText = brand;
    document.getElementById('detailModel').innerText = model;

    const modalAddBtn = document.getElementById('modalAddBtn');
    const newBtn = modalAddBtn.cloneNode(true);
    modalAddBtn.parentNode.replaceChild(newBtn, modalAddBtn);
    
    newBtn.onclick = function() {
        addToCart(id, name, price, img);
        const modalEl = document.getElementById('productDetailModal');
        const modal = bootstrap.Modal.getInstance(modalEl);
        if(modal) modal.hide();
    };

    new bootstrap.Modal(document.getElementById('productDetailModal')).show();
}

// ==========================================
// 5. ระบบ Checkout & Payment
// ==========================================
function checkout() {
    if (cart.length === 0) {
        alert('ตะกร้าว่างเปล่า!');
        return;
    }
    window.location.href = 'checkout.html';
}

function loadCheckoutData() {
    const list = document.getElementById('checkoutItemsList');
    const totalCountEl = document.getElementById('totalItemsCount');
    const finalPriceEl = document.getElementById('finalTotalPrice');

    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (user) {
        if(document.getElementById('addrName')) document.getElementById('addrName').innerText = user.name;
        if(document.getElementById('addrPhone')) document.getElementById('addrPhone').innerText = user.phone || '-';
        if(document.getElementById('addrDetail')) document.getElementById('addrDetail').innerText = user.address || '-';
    }

    if (!list) return;

    list.innerHTML = '';
    let total = 0;
    let totalQty = 0;

    cart.forEach(item => {
        let itemTotal = item.price * item.qty;
        total += itemTotal;
        totalQty += item.qty;
        list.innerHTML += `
            <tr>
                <td>
                    <div class="d-flex align-items-center gap-3">
                        <img src="${item.img}" width="60" height="60" class="rounded object-fit-cover">
                        <div><h6 class="mb-0">${item.name}</h6></div>
                    </div>
                </td>
                <td class="text-center">฿${item.price.toLocaleString()}</td>
                <td class="text-center">${item.qty}</td>
                <td class="text-end fw-bold">฿${itemTotal.toLocaleString()}</td>
            </tr>`;
    });

    if (totalCountEl) totalCountEl.innerText = totalQty;
    if (finalPriceEl) finalPriceEl.innerText = '฿' + (total + SHIPPING_COST).toLocaleString();
}

function confirmOrder() {
    if (cart.length === 0) {
        alert('❌ ไม่มีสินค้าในตะกร้า');
        return;
    }

    const modalEl = document.getElementById('paymentModal');
    if (!modalEl) {
        alert('Error: ไม่พบหน้าต่าง Payment Modal');
        return;
    }

    // 1. ตรวจสอบวิธีชำระเงิน
    const isCOD = document.getElementById('payCOD').checked;
    
    // อ้างอิง Element ต่างๆ
    const qrSection = document.getElementById('qrSection');
    const successTitle = document.querySelector('#successSection h4'); 
    const confirmBtn = document.querySelector('#paymentModalFooter .btn-warning');
    
    // --- [จุดที่เพิ่ม] อ้างอิงหัวข้อ Modal ---
    const modalTitle = modalEl.querySelector('.modal-title'); 

    // รีเซ็ตการแสดงผล Modal
    document.getElementById('checkingSection').style.display = 'none';
    document.getElementById('successSection').style.display = 'none';
    document.getElementById('paymentModalFooter').style.display = 'flex';

    if (isCOD) {
        // ===================================
        // กรณี: เก็บเงินปลายทาง (COD)
        // ===================================

        // --- [จุดที่เพิ่ม] เปลี่ยนหัวข้อเป็น "เก็บเงินปลายทาง" ---
        if (modalTitle) modalTitle.innerText = "ยืนยันการเก็บเงินปลายทาง";
        
        // ซ่อน QR
        qrSection.style.display = 'none';
        
        // แสดงข้อความยืนยัน COD
        let codMsg = document.getElementById('codMessage');
        if (!codMsg) { 
            codMsg = document.createElement('div');
            codMsg.id = 'codMessage';
            codMsg.className = 'text-center py-4';
            codMsg.innerHTML = `
                <i class="bi bi-truck text-warning" style="font-size: 3rem;"></i>
                <h5 class="mt-3">ชำระเงินปลายทาง</h5>
                <p class="text-muted">สินค้าจะถูกจัดส่งตามที่อยู่ที่ระบุไว้</p>
            `;
            qrSection.parentNode.insertBefore(codMsg, qrSection);
        }
        codMsg.style.display = 'block';

        // ปรับปุ่ม
        confirmBtn.innerText = 'ยืนยันการสั่งซื้อ';
        confirmBtn.className = 'btn btn-dark w-50 fw-bold text-white'; // เปลี่ยนสีปุ่มเป็นสีดำให้ดูเข้มขึ้น (Optional)
        confirmBtn.onclick = completeCODOrder;
        
        if(successTitle) successTitle.innerText = "สั่งซื้อสำเร็จ!";

    } else {
        // ===================================
        // กรณี: QR Code
        // ===================================

        // --- [จุดที่เพิ่ม] เปลี่ยนหัวข้อกลับเป็น "สแกน QR Code" ---
        if (modalTitle) modalTitle.innerText = "สแกน QR Code เพื่อชำระเงิน";

        // แสดง QR, ซ่อน COD Message
        qrSection.style.display = 'block';
        if(document.getElementById('codMessage')) document.getElementById('codMessage').style.display = 'none';

        // คำนวณยอดเงินและ QR
        const totalProductPrice = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
        const grandTotal = totalProductPrice + SHIPPING_COST;
        const qrUrl = `https://promptpay.io/0808361770/${grandTotal}.png`;
        
        document.getElementById('qrAmount').innerText = '฿' + grandTotal.toLocaleString();
        const qrImg = document.getElementById('promptPayQR');
        if(qrImg) qrImg.src = qrUrl;

        // ปรับปุ่ม
        confirmBtn.innerText = 'ฉันโอนเงินแล้ว';
        confirmBtn.className = 'btn btn-warning w-50 fw-bold text-white'; // สีเหลืองเหมือนเดิม
        confirmBtn.onclick = simulateChecking;
        
        if(successTitle) successTitle.innerText = "ชำระเงินสำเร็จ!";
    }

    // เปิด Modal
    new bootstrap.Modal(modalEl).show();
}
// ฟังก์ชันใหม่: จัดการเมื่อกด "ยืนยันการสั่งซื้อ" (สำหรับ COD)
function completeCODOrder() {
    // 1. ซ่อนส่วนข้อความยืนยัน
    const codMsg = document.getElementById('codMessage');
    if(codMsg) codMsg.style.display = 'none';
    
    // 2. ซ่อนปุ่มกด
    document.getElementById('paymentModalFooter').style.display = 'none';

    // 3. แสดงหน้า Success เลย (ไม่ต้องรอ Loading)
    const successSection = document.getElementById('successSection');
    successSection.style.display = 'block';

    // 4. รอ 1.5 วินาทีแล้วบันทึกข้อมูลและไปหน้าประวัติ
    setTimeout(() => {
        finalizeOrder(); // เรียกฟังก์ชันจบการขายตัวเดิม
    }, 1500);
}

function simulateChecking() {
    // 1. Loading
    document.getElementById('qrSection').style.display = 'none';
    document.getElementById('checkingSection').style.display = 'block';
    document.getElementById('paymentModalFooter').style.display = 'none';

    // 2. จำลองรอ 2 วิ
    setTimeout(() => {
        // 3. Success
        document.getElementById('checkingSection').style.display = 'none';
        document.getElementById('successSection').style.display = 'block';

        // 4. บันทึกและย้ายหน้า
        setTimeout(() => {
            finalizeOrder();
        }, 1500);
    }, 2000);
}

function finalizeOrder() {
    const orderId = 'ORD-' + Date.now().toString().slice(-6);
    const orderDate = new Date().toLocaleDateString('th-TH', {
        year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute:'2-digit'
    });
    
    const totalProductPrice = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const grandTotal = totalProductPrice + SHIPPING_COST;

    const newOrder = {
        orderId: orderId,
        date: orderDate,
        items: [...cart],
        total: grandTotal,
        status: 'ที่ต้องจัดส่ง',
        user: currentUser ? currentUser.email : 'Guest'
    };

    const currentHistory = JSON.parse(localStorage.getItem('orderHistory')) || [];
    currentHistory.unshift(newOrder); 
    localStorage.setItem('orderHistory', JSON.stringify(currentHistory));

    // ล้างตะกร้า
    cart = [];
    localStorage.setItem('myCart', JSON.stringify(cart));
    updateCartBadge();

    window.location.href = 'orders.html';
}

// ==========================================
// 6. ระบบ Admin (Dashboard & Login)
// ==========================================

// --- Admin Login ---
function performAdminLogin() {
    const u = document.getElementById('adminUser').value.trim();
    const p = document.getElementById('adminPass').value.trim();

    if (u === ADMIN_USER && p === ADMIN_PASS) {
        sessionStorage.setItem('adminLoggedIn', 'true');
        
        const modalEl = document.getElementById('loginModal'); 
        if(modalEl) {
            const modal = bootstrap.Modal.getInstance(modalEl);
            if(modal) modal.hide();
        }
        
        // ถ้าหน้า admin มีฟังก์ชัน showDashboard
        if (typeof showDashboard === 'function') {
            showDashboard();
        } else {
            window.location.href = 'admin.html';
        }
    } else {
        alert(`เข้าระบบไม่ได้!\nUser หรือ Pass ไม่ถูกต้อง`);
    }
}

// --- แสดงรายชื่อลูกค้า (Customer List) ---
function loadCustomerList() {
    const users = JSON.parse(localStorage.getItem('userDatabase')) || [];
    const tableBody = document.getElementById('customerTableBody');

    if (!tableBody) return;
    
    tableBody.innerHTML = '';

    if (users.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5" class="text-center">ยังไม่มีข้อมูลสมาชิก</td></tr>';
        return;
    }

    users.forEach(user => {
        const row = `
            <tr>
                <td>${user.regDate || '-'}</td>
                <td>
                    <div class="d-flex align-items-center">
                        <img src="${user.profilePic || 'https://cdn-icons-png.flaticon.com/512/847/847969.png'}" 
                             width="30" height="30" class="rounded-circle me-2">
                        ${user.name}
                    </div>
                </td>
                <td>${user.phone}</td>
                <td>${user.email}</td>
                <td><small>${user.address}</small></td>
            </tr>
        `;
        tableBody.innerHTML += row;
    });
}

// --- เปิด/ปิด หน้าจัดการสินค้า (Product Manager Toggle) ---
function toggleProductManager() {
    const section = document.getElementById('productManagerSection');
    
    if (section.style.display === 'none') {
        section.style.display = 'block';
        loadAdminProducts(); 
    } else {
        section.style.display = 'none';
    }
}

// --- ดึงสินค้ามาโชว์ในตาราง Admin (จำลอง) ---
function loadAdminProducts() {
    const tableBody = document.getElementById('adminProductTable');
    if (!tableBody) return;

    // ข้อมูลจำลองสินค้า
    const mockProducts = [
        { name: "Gundam RX-78-2", price: 1200, img: "https://via.placeholder.com/50" },
        { name: "Tamiya Paint X-1", price: 85, img: "https://via.placeholder.com/50" },
        { name: "Nippers Tool", price: 450, img: "https://via.placeholder.com/50" }
    ];

    tableBody.innerHTML = '';
    mockProducts.forEach((item, index) => {
        tableBody.innerHTML += `
            <tr>
                <td class="text-center"><img src="${item.img}" width="50" class="rounded"></td>
                <td>${item.name}</td>
                <td>฿${item.price}</td>
                <td>
                    <button class="btn btn-sm btn-warning text-white me-1">แก้ไข</button>
                    <button class="btn btn-sm btn-danger">ลบ</button>
                </td>
            </tr>
        `;
    });
}
// --- ส่วน Script ในไฟล์ orders.html ---

function renderOrders() {
    const listArea = document.getElementById('orderListArea');
    const emptyMsg = document.getElementById('emptyOrderMsg');

    // ดึงข้อมูลออเดอร์ทั้งหมด
    const allOrders = JSON.parse(localStorage.getItem('orderHistory')) || [];
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));

    // กรองเอาเฉพาะออเดอร์ของ User ที่ล็อกอินอยู่
    const myOrders = allOrders.filter(order => order.customerName === currentUser.name);

    // ถ้าไม่มีออเดอร์
    if (myOrders.length === 0) {
        listArea.style.display = 'none';
        emptyMsg.style.display = 'block';
        return;
    }

    listArea.style.display = 'block';
    emptyMsg.style.display = 'none';
    listArea.innerHTML = '';

    // วนลูปแสดงออเดอร์ (เรียงจากใหม่ไปเก่า)
    myOrders.reverse().forEach(order => {
        
        // --- 1. กำหนดสีป้ายสถานะ ---
        let statusColor = 'bg-secondary'; // ค่าเริ่มต้น (สีเทา)
        let statusIcon = 'bi-hourglass-split'; // ไอคอนเริ่มต้น
        
        if (order.status === 'รอตรวจสอบ') {
            statusColor = 'bg-warning text-dark';
            statusIcon = 'bi-search';
        } else if (order.status === 'ที่ต้องจัดส่ง') {
            statusColor = 'bg-info text-dark';
            statusIcon = 'bi-box-seam';
        } else if (order.status === 'กำลังจัดส่ง') {
            statusColor = 'bg-primary';
            statusIcon = 'bi-truck';
        } else if (order.status === 'สำเร็จ') {
            statusColor = 'bg-success';
            statusIcon = 'bi-check-circle';
        } else if (order.status === 'ยกเลิก') {
            statusColor = 'bg-danger';
            statusIcon = 'bi-x-circle';
        }

        // --- 2. สร้างรายการสินค้าในออเดอร์ ---
        let itemsHtml = '';
        order.items.forEach(item => {
            itemsHtml += `
                <div class="d-flex justify-content-between align-items-center mb-2">
                    <div class="d-flex align-items-center">
                        <img src="${item.img}" width="50" height="50" class="rounded me-3 object-fit-cover">
                        <div>
                            <p class="mb-0 fw-bold">${item.name}</p>
                            <small class="text-muted">x ${item.qty} ชิ้น</small>
                        </div>
                    </div>
                    <span>฿${(item.price * item.qty).toLocaleString()}</span>
                </div>
            `;
        });

        // --- 3. สร้างการ์ดออเดอร์ ---
        const orderCard = `
            <div class="order-card">
                <div class="order-header">
                    <div>
                        <span class="fw-bold">Order #${order.orderId}</span>
                        <div class="text-muted small">${order.date}</div>
                    </div>
                    <span class="badge ${statusColor} fs-6 rounded-pill px-3 py-2">
                        <i class="bi ${statusIcon}"></i> ${order.status || 'รอตรวจสอบ'}
                    </span>
                </div>
                <div class="order-body">
                    ${itemsHtml}
                </div>
                <div class="order-footer d-flex justify-content-between">
                    <div>
                        <small class="text-muted">ยอดสุทธิ:</small>
                        <h4 class="text-danger fw-bold mb-0">฿${parseInt(order.total).toLocaleString()}</h4>
                    </div>
                    
                    ${order.status === 'สำเร็จ' || order.status === 'ยกเลิก' 
                      ? `<button class="btn btn-outline-warning btn-sm" onclick="buyAgain('${order.orderId}')">ซื้ออีกครั้ง</button>` 
                      : `<button class="btn btn-outline-secondary btn-sm" disabled>รอการดำเนินการ</button>`
                    }
                </div>
            </div>
        `;
        
        listArea.innerHTML += orderCard;
    });
}