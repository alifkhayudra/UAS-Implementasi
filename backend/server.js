// ====== MODUL UTAMA ======
const path = require('path'); 
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

let db;

const originalDbPath = path.join(__dirname, 'database.sqlite');
const dbPath = process.env.VERCEL 
    ? path.join('/tmp', 'database.sqlite') 
    : originalDbPath;

// KONEKSI & INISIALISASI DATABASE SQLITE
(async () => {
    try {
        if (process.env.VERCEL) {
            console.log("Mendeteksi environment Vercel. Menyalin SQLite ke /tmp...");
            try {
                if (!fs.existsSync(dbPath)) {
                    if (fs.existsSync(originalDbPath)) {
                        fs.copyFileSync(originalDbPath, dbPath);
                        console.log("Database SQLite berhasil disalin ke /tmp.");
                    } else {
                        console.log("Database template tidak ditemukan, membuat database baru di /tmp...");
                    }
                } else {
                    console.log("Database SQLite sudah ada di /tmp.");
                }
            } catch (err) {
                console.error("Gagal menyalin database ke /tmp:", err);
            }
        }

        db = await open({
            filename: dbPath, 
            driver: sqlite3.Database
        });

        // 1. Membuat tabel produk jika belum ada
        await db.exec(`
            CREATE TABLE IF NOT EXISTS products (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                price INTEGER NOT NULL,
                stock INTEGER NOT NULL,
                min_stock_alert INTEGER NOT NULL
            )
        `);

        // 2. Isi data awal jika database masih kosong (Seeding)
        const count = await db.get('SELECT COUNT(*) as total FROM products');
        if (count.total === 0) {
            await db.run("INSERT INTO products VALUES ('P001', 'Kemeja Flanel Premium', 150000, 15, 5)");
            await db.run("INSERT INTO products VALUES ('P002', 'Kaos Polos Cotton Combed', 75000, 4, 5)");
            await db.run("INSERT INTO products VALUES ('P003', 'Jaket Hoodie Eksekutif', 250000, 25, 8)");
        }
        console.log("Database SQLite Berhasil Diinisialisasi di:", dbPath);
    } catch (error) {
        console.error("Gagal inisialisasi database:", error);
    }
})();

// Aturan Diskon Progresif
const progressiveDiscounts = [
    { min_qty: 10, discount: 30 },
    { min_qty: 5, discount: 20 },
    { min_qty: 3, discount: 10 }
];

function calculateDiscount(qty) {
    const rule = progressiveDiscounts.find(d => qty >= d.min_qty);
    return rule ? rule.discount : 0;
}

// ==================== ENDPOINT API ====================

// [READ] Ambil Semua Produk dari Database
app.get('/api/products', async (req, res) => {
    try {
        const products = await db.all('SELECT * FROM products');
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// [UPDATE] Proses Transaksi Kasir (Mengurangi Stok)
app.post('/api/checkout', async (req, res) => {
    const { items } = req.body; 
    let totalOriginal = 0;
    let totalDiscount = 0;
    let totalPayment = 0;
    let transactionDetails = [];
    let inventoryAlerts = [];

    try {
        await db.run('BEGIN TRANSACTION');
        for (let item of items) {
            const product = await db.get('SELECT * FROM products WHERE id = ?', [item.id]);
            if (!product) {
                await db.run('ROLLBACK');
                return res.status(404).json({ message: `Produk ID ${item.id} tidak ditemukan.` });
            }
            if (product.stock < item.qty) {
                await db.run('ROLLBACK');
                return res.status(400).json({ message: `Stok ${product.name} tidak cukup!` });
            }

            const discountPercent = calculateDiscount(item.qty);
            const normalSubtotal = product.price * item.qty;
            const discountAmount = normalSubtotal * (discountPercent / 100);
            const finalSubtotal = normalSubtotal - discountAmount;

            totalOriginal += normalSubtotal;
            totalDiscount += discountAmount;
            totalPayment += finalSubtotal;

            const newStock = product.stock - item.qty;
            await db.run('UPDATE products SET stock = ? WHERE id = ?', [newStock, item.id]);

            if (newStock <= product.min_stock_alert) {
                inventoryAlerts.push({ id: product.id, name: product.name, current_stock: newStock });
            }

            transactionDetails.push({
                id: product.id, name: product.name, price: product.price, qty: item.qty, discount_percent: discountPercent, subtotal: finalSubtotal
            });
        }
        await db.run('COMMIT');
        res.status(200).json({
            success: true,
            invoice: "INV-" + Date.now(),
            totals: { original: totalOriginal, discount: totalDiscount, payment: totalPayment },
            details: transactionDetails,
            alerts: inventoryAlerts
        });
    } catch (error) {
        await db.run('ROLLBACK');
        res.status(500).json({ message: "Gagal memproses transaksi", error: error.message });
    }
});

// [UPDATE] Menambahkan Stok Produk Lama (Restock)
app.post('/api/restock', async (req, res) => {
    const { id, qtyToAdd } = req.body;
    try {
        const product = await db.get('SELECT * FROM products WHERE id = ?', [id]);
        if (!product) return res.status(404).json({ message: "Produk tidak ditemukan." });

        const newStock = product.stock + qtyToAdd;
        await db.run('UPDATE products SET stock = ? WHERE id = ?', [newStock, id]);
        res.status(200).json({ success: true, message: `Stok ${product.name} berhasil diperbarui.` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// [CREATE] Menambahkan Artikel Pakaian Baru (INSERT)
app.post('/api/products/new', async (req, res) => {
    const { id, name, price, stock, min_stock_alert } = req.body;
    try {
        const existingProduct = await db.get('SELECT * FROM products WHERE id = ?', [id]);
        if (existingProduct) return res.status(400).json({ message: `ID Produk ${id} sudah terdaftar!` });

        await db.run('INSERT INTO products VALUES (?, ?, ?, ?, ?)', [id, name, price, stock, min_stock_alert || 5]);
        res.status(200).json({ success: true, message: `Artikel baru "${name}" berhasil didaftarkan.` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// FITUR BARU: [UPDATE] Mengubah Nominal Harga Produk yang Salah Input
app.put('/api/products/edit-price', async (req, res) => {
    const { id, newPrice } = req.body;
    if (!id || !newPrice || newPrice <= 0) {
        return res.status(400).json({ message: "ID dan Nominal Harga Baru harus valid!" });
    }
    try {
        const product = await db.get('SELECT * FROM products WHERE id = ?', [id]);
        if (!product) return res.status(404).json({ message: "Produk tidak ditemukan." });

        // Query SQL Update Harga
        await db.run('UPDATE products SET price = ? WHERE id = ?', [newPrice, id]);
        res.status(200).json({ success: true, message: `Harga pakaian "${product.name}" sukses diubah menjadi Rp ${newPrice.toLocaleString()}` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// FITUR BARU: [DELETE] Menghapus Artikel Pakaian dari Database
app.delete('/api/products/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const product = await db.get('SELECT * FROM products WHERE id = ?', [id]);
        if (!product) return res.status(404).json({ message: "Produk tidak ditemukan." });

        // Query SQL Delete
        await db.run('DELETE FROM products WHERE id = ?', [id]);
        res.status(200).json({ success: true, message: `Artikel "${product.name}" sukses dihapus dari database.` });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

if (require.main === module || !process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`Server SmartPOS berjalan di http://localhost:${PORT}`);
    });
}

module.exports = app;