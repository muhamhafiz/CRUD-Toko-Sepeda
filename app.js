
"use strict";

/* =================================
   VELO IMPORT - CRUD APPLICATION TOKO SEPEDA
   Penyimpanan: localStorage
================================= */

const $ = (id) => document.getElementById(id);

const STORAGE_KEYS = {
    orders: "velo_import_orders_v1",
    consultations: "velo_import_consultations_v1"
};

const PRODUCTS = {
    "Velocity Pro Carbon": 28500000,
    "Terra Explorer X": 16900000,
    "Nomad Gravel S": 22750000
};

const ORDER_STATUSES = [
    "Menunggu",
    "Diproses",
    "Selesai",
    "Dibatalkan"
];

const CONSULT_STATUSES = [
    "Baru",
    "Ditindaklanjuti",
    "Selesai"
];

let orders = loadData(STORAGE_KEYS.orders);
let consultations = loadData(STORAGE_KEYS.consultations);

/* =================================
   HELPERS
================================= */

function loadData(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error("Gagal membaca data:", error);
        return [];
    }
}

function saveData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (error) {
        alert("Data gagal disimpan. Periksa kapasitas penyimpanan browser.");
        console.error(error);
        return false;
    }
}

function makeId() {
    if (typeof crypto !== "undefined" &&
        typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// Escape teks sebelum dimasukkan ke template HTML.
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function rupiah(value) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(value);
}

function formatDate(value) {
    return new Date(value).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function statusClass(status) {
    const classes = {
        "Selesai": "status-selesai",
        "Diproses": "status-diproses",
        "Ditindaklanjuti": "status-ditindaklanjuti",
        "Dibatalkan": "status-dibatalkan"
    };

    return classes[status] || "";
}

function statusBadge(status) {
    return `<span class="status-badge ${statusClass(status)}">${escapeHTML(status)}</span>`;
}

function saveOrders() {
    if (!saveData(STORAGE_KEYS.orders, orders)) return false;
    renderAll();
    return true;
}

function saveConsultations() {
    if (!saveData(STORAGE_KEYS.consultations, consultations)) return false;
    renderAll();
    return true;
}

/* =================================
   DASHBOARD
================================= */

function renderDashboard() {
    $("totalOrders").textContent = orders.length;

    // Total nilai pesanan yang tidak dibatalkan.
    const revenue = orders
        .filter(order => order.status !== "Dibatalkan")
        .reduce((sum, order) => {
            return sum + order.qty * order.price;
        }, 0);

    $("totalRevenue").textContent = rupiah(revenue);
    $("totalConsultations").textContent = consultations.length;
}

/* =================================
   READ - DAFTAR PEMBELIAN
================================= */

function renderOrders() {
    $("orderCount").textContent = `${orders.length} data`;

    if (!orders.length) {
        $("orderTable").innerHTML = `
            <tr>
                <td colspan="6" class="empty-state">
                    Belum ada pesanan. Tambahkan pesanan pertama Anda.
                </td>
            </tr>
        `;
        return;
    }

    $("orderTable").innerHTML = orders.map(order => `
        <tr>
            <td>
                <span class="table-primary">${escapeHTML(order.name)}</span>
                <span class="table-secondary">${escapeHTML(order.phone)}</span>
                <span class="table-secondary">${formatDate(order.createdAt)}</span>
            </td>
            <td>${escapeHTML(order.product)}</td>
            <td>${order.qty}</td>
            <td><strong>${rupiah(order.qty * order.price)}</strong></td>
            <td>${statusBadge(order.status)}</td>
            <td>
                <div class="row-actions">
                    <button class="action-btn"
                        data-action="edit-order"
                        data-id="${escapeHTML(order.id)}">Edit</button>
                    <button class="action-btn delete"
                        data-action="delete-order"
                        data-id="${escapeHTML(order.id)}">Hapus</button>
                </div>
            </td>
        </tr>
    `).join("");
}

/* =================================
   CREATE / UPDATE - PEMBELIAN
================================= */

$("orderProduct").addEventListener("change", (event) => {
    const price = PRODUCTS[event.target.value];

    if (price) {
        $("orderPrice").value = price;
    }
});

$("orderForm").addEventListener("submit", (event) => {
    event.preventDefault();

    const id = $("orderId").value;
    const name = $("buyerName").value.trim();
    const phone = $("buyerPhone").value.trim();
    const product = $("orderProduct").value;
    const qty = Number($("orderQty").value);
    const price = Number($("orderPrice").value);
    const status = $("orderStatus").value;

    if (!name || !phone || !product) {
        alert("Lengkapi seluruh data pembelian.");
        return;
    }

    if (!/^[0-9+()\s-]{8,20}$/.test(phone)) {
        alert("Masukkan nomor telepon yang valid.");
        return;
    }

    if (
        !Number.isInteger(qty) || qty < 1 || qty > 99 ||
        !Number.isSafeInteger(price) || price < 1
    ) {
        alert("Periksa jumlah dan harga produk.");
        return;
    }

    if (!ORDER_STATUSES.includes(status)) {
        alert("Status pesanan tidak valid.");
        return;
    }

    const existing = orders.find(order => order.id === id);

    const order = {
        id: existing ? existing.id : makeId(),
        name,
        phone,
        product,
        qty,
        price,
        status,
        createdAt: existing ? existing.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    if (existing) {
        orders = orders.map(item => item.id === id ? order : item);
    } else {
        orders.unshift(order);
    }

    if (saveOrders()) {
        resetOrderForm();
        alert(existing ? "Pesanan berhasil diperbarui." : "Pesanan berhasil ditambahkan.");
    }
});

/* =================================
   UPDATE - EDIT PEMBELIAN
================================= */

function editOrder(id) {
    const order = orders.find(item => item.id === id);
    if (!order) return;

    $("orderId").value = order.id;
    $("buyerName").value = order.name;
    $("buyerPhone").value = order.phone;
    $("orderProduct").value = order.product;
    $("orderQty").value = order.qty;
    $("orderPrice").value = order.price;
    $("orderStatus").value = order.status;

    $("orderSubmit").textContent = "Simpan Perubahan";
    $("orderCancel").hidden = false;

    $("orders").scrollIntoView({ behavior: "smooth" });
    $("buyerName").focus({ preventScroll: true });
}

function resetOrderForm() {
    $("orderForm").reset();
    $("orderId").value = "";
    $("orderQty").value = 1;
    $("orderSubmit").textContent = "+ Simpan Pesanan";
    $("orderCancel").hidden = true;
}

$("orderCancel").addEventListener("click", resetOrderForm);

/* =================================
   DELETE - PEMBELIAN
================================= */

function deleteOrder(id) {
    const order = orders.find(item => item.id === id);
    if (!order) return;

    if (!confirm(`Hapus pesanan milik ${order.name}?`)) return;

    orders = orders.filter(item => item.id !== id);

    if (saveOrders()) {
        if ($("orderId").value === id) resetOrderForm();
        alert("Pesanan berhasil dihapus.");
    }
}

/* =================================
   READ - KONSULTASI
================================= */

function renderConsultations() {
    $("consultCount").textContent = `${consultations.length} data`;

    if (!consultations.length) {
        $("consultTable").innerHTML = `
            <div class="empty-state">
                Belum ada konsultasi. Tambahkan konsultasi pertama Anda.
            </div>
        `;
        return;
    }

    $("consultTable").innerHTML = consultations.map(item => `
        <article class="consult-card">
            <div class="consult-card-top">
                <div>
                    <h3>${escapeHTML(item.name)}</h3>
                    <p class="consult-topic">${escapeHTML(item.topic)}</p>
                </div>
                ${statusBadge(item.status)}
            </div>

            <p class="consult-product">${escapeHTML(item.product)}</p>
            <p class="consult-message">${escapeHTML(item.message)}</p>

            <p class="consult-contact">
                WhatsApp: ${escapeHTML(item.phone)}<br>
                Tanggal: ${formatDate(item.createdAt)}
            </p>

            <div class="row-actions">
                <button class="action-btn"
                    data-action="edit-consult"
                    data-id="${escapeHTML(item.id)}">Edit</button>
                <button class="action-btn"
                    data-action="contact-consult"
                    data-id="${escapeHTML(item.id)}">WhatsApp ↗</button>
                <button class="action-btn delete"
                    data-action="delete-consult"
                    data-id="${escapeHTML(item.id)}">Hapus</button>
            </div>
        </article>
    `).join("");
}

/* =================================
   CREATE / UPDATE - KONSULTASI
================================= */

$("consultForm").addEventListener("submit", (event) => {
    event.preventDefault();

    const id = $("consultId").value;
    const name = $("consultName").value.trim();
    const phone = $("consultPhone").value.trim();
    const product = $("consultProduct").value;
    const topic = $("consultTopic").value;
    const message = $("consultMessage").value.trim();
    const status = $("consultStatus").value;

    if (!name || !phone || !product || !topic || !message) {
        alert("Lengkapi seluruh data konsultasi.");
        return;
    }

    if (!/^[0-9+()\s-]{8,20}$/.test(phone)) {
        alert("Masukkan nomor telepon yang valid.");
        return;
    }

    if (!CONSULT_STATUSES.includes(status)) {
        alert("Status konsultasi tidak valid.");
        return;
    }

    const existing = consultations.find(item => item.id === id);

    const consultation = {
        id: existing ? existing.id : makeId(),
        name,
        phone,
        product,
        topic,
        message,
        status,
        createdAt: existing ? existing.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    if (existing) {
        consultations = consultations.map(item =>
            item.id === id ? consultation : item
        );
    } else {
        consultations.unshift(consultation);
    }

    if (saveConsultations()) {
        resetConsultForm();
        alert(existing ? "Konsultasi berhasil diperbarui." : "Konsultasi berhasil disimpan.");
    }
});

/* =================================
   UPDATE - EDIT KONSULTASI
================================= */

function editConsultation(id) {
    const item = consultations.find(consult => consult.id === id);
    if (!item) return;

    $("consultId").value = item.id;
    $("consultName").value = item.name;
    $("consultPhone").value = item.phone;
    $("consultProduct").value = item.product;
    $("consultTopic").value = item.topic;
    $("consultMessage").value = item.message;
    $("consultStatus").value = item.status;

    $("consultSubmit").textContent = "Simpan Perubahan";
    $("consultCancel").hidden = false;

    $("consultations").scrollIntoView({ behavior: "smooth" });
    $("consultName").focus({ preventScroll: true });
}

function resetConsultForm() {
    $("consultForm").reset();
    $("consultId").value = "";
    $("consultSubmit").textContent = "+ Simpan Konsultasi";
    $("consultCancel").hidden = true;
}

$("consultCancel").addEventListener("click", resetConsultForm);

/* =================================
   DELETE - KONSULTASI
================================= */

function deleteConsultation(id) {
    const item = consultations.find(consult => consult.id === id);
    if (!item) return;

    if (!confirm(`Hapus konsultasi dari ${item.name}?`)) return;

    consultations = consultations.filter(consult => consult.id !== id);

    if (saveConsultations()) {
        if ($("consultId").value === id) resetConsultForm();
        alert("Konsultasi berhasil dihapus.");
    }
}

/* =================================
   WHATSAPP - KONSULTASI
================================= */

function contactConsultation(id) {
    const item = consultations.find(consult => consult.id === id);
    if (!item) return;

    // Indonesia: ubah 08xxx menjadi 628xxx.
    let phone = item.phone.replace(/\D/g, "");

    if (phone.startsWith("0")) {
        phone = "62" + phone.slice(1);
    } else if (phone.startsWith("8")) {
        phone = "62" + phone;
    }

    const message =
        `Halo ${item.name}, kami dari VELO Import ingin menindaklanjuti ` +
        `konsultasi Anda tentang ${item.product}. ` +
        `Topik: ${item.topic}.`;

    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

    window.open(url, "_blank", "noopener,noreferrer");
}

/* =================================
   EVENT DELEGATION - ACTION BUTTONS
================================= */

document.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const { action, id } = button.dataset;

    switch (action) {
        case "edit-order":
            editOrder(id);
            break;

        case "delete-order":
            deleteOrder(id);
            break;

        case "edit-consult":
            editConsultation(id);
            break;

        case "delete-consult":
            deleteConsultation(id);
            break;

        case "contact-consult":
            contactConsultation(id);
            break;
    }
});

/* =================================
   INITIALIZE
================================= */

function renderAll() {
    renderDashboard();
    renderOrders();
    renderConsultations();
}

renderAll();
