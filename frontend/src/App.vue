<template>
  <div class="max-w-7xl mx-auto px-4 py-8">
    <header class="text-center mb-10 border-b border-slate-200 pb-6">
      <h1 class="text-4xl font-extrabold text-indigo-900 tracking-tight">
        Smart<span class="text-emerald-600 font-light">POS</span>
      </h1>
      <p class="text-slate-500 mt-2 font-medium">Sistem Informasi Point of Sales Berbasis Web</p>
      <div class="mt-3 flex justify-center gap-4 text-xs font-semibold">
        <span class="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full border border-indigo-200">✨ Perhitungan Diskon Progresif</span>
        <span class="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full border border-emerald-200">🤖 Manajemen Inventori Otomatis</span>
      </div>
    </header>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
      
      <div class="lg:col-span-7 space-y-6">
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h2 class="text-xl font-bold text-slate-900 mb-5 flex items-center gap-2">
            <span class="text-2xl">🛒</span> Menu Transaksi Kasir
          </h2>
          
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-2">Pilih Produk Toko</label>
              <select v-model="selectedProduct" class="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-xl focus:ring-indigo-500 focus:border-indigo-500 block p-3 transition">
                <option :value="null" disabled>-- Pilih Barang Tersedia --</option>
                <option v-for="prod in products" :key="prod.id" :value="prod" :disabled="prod.stock === 0">
                  {{ prod.name }} (Sisa: {{ prod.stock }})
                </option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-semibold text-slate-700 mb-2">Jumlah Pembelian (Qty)</label>
              <input type="number" v-model.number="quantity" min="1" class="w-full bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-xl focus:ring-indigo-500 focus:border-indigo-500 block p-3 transition" placeholder="Contoh: 5">
            </div>
          </div>

          <button @click="addToCart" class="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-xl transition shadow-md shadow-indigo-100 flex justify-center items-center gap-2">
            ➕ Tambahkan ke Keranjang
          </button>
        </div>

        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h3 class="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
            📋 Daftar Keranjang Belanja
          </h3>
          <div class="overflow-x-auto rounded-xl border border-slate-100">
            <table class="w-full text-sm text-left text-slate-500">
              <thead class="text-xs text-slate-700 uppercase bg-slate-50 border-b border-slate-100">
                <tr>
                  <th class="px-4 py-3">Nama Produk</th>
                  <th class="px-4 py-3 text-center">Qty</th>
                  <th class="px-4 py-3 text-center">Diskon Progresif</th>
                  <th class="px-4 py-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="cart.length === 0" class="bg-white">
                  <td colspan="4" class="px-4 py-8 text-center text-slate-400 font-medium">Belum ada barang di keranjang kasir</td>
                </tr>
                <tr v-for="(item, index) in cart" :key="index" class="bg-white border-b border-slate-100 hover:bg-slate-50">
                  <td class="px-4 py-4 font-semibold text-slate-900">{{ item.name }}</td>
                  <td class="px-4 py-4 text-center font-bold text-slate-700">{{ item.qty }}</td>
                  <td class="px-4 py-4 text-center">
                    <span v-if="item.discount_percent > 0" class="bg-rose-100 text-rose-700 text-xs font-bold px-2.5 py-1 rounded-full border border-rose-200">
                      🔥 Potongan {{ item.discount_percent }}%
                    </span>
                    <span class="text-slate-400" v-else>-</span>
                  </td>
                  <td class="px-4 py-4 text-right font-bold text-indigo-900">Rp {{ item.subtotal.toLocaleString() }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="cart.length > 0" class="mt-6">
            <button @click="processCheckout" class="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-4 px-4 rounded-xl transition shadow-lg shadow-emerald-100 text-lg">
              🚀 Ambil Pembayaran & Cetak Struk
            </button>
          </div>
        </div>
      </div>

      <div class="lg:col-span-5 space-y-6">
        
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h2 class="text-xl font-bold text-slate-900 mb-5 flex items-center gap-2">
            <span class="text-2xl">📦</span> Panel Kontrol Stok & Master Data
          </h2>
          <div class="space-y-3 mb-6">
            <div v-for="prod in products" :key="prod.id" 
                 :class="['p-4 rounded-xl border flex justify-between items-center transition-all relative group', 
                          prod.stock <= prod.min_stock_alert ? 'bg-amber-50/70 border-amber-200' : 'bg-slate-50 border-slate-100']">
              <div>
                <h4 class="font-bold text-slate-900">{{ prod.name }}</h4>
                <p class="text-xs text-indigo-600 font-semibold mt-0.5">Harga: Rp {{ prod.price.toLocaleString() }}</p>
                <p class="text-[10px] text-slate-400">ID: {{ prod.id }}</p>
              </div>
              <div class="flex items-center gap-3">
                <div class="text-right">
                  <div class="text-lg font-black text-slate-800">{{ prod.stock }} <span class="text-xs font-medium text-slate-500">pcs</span></div>
                  <span v-if="prod.stock === 0" class="inline-block text-[10px] font-extrabold bg-rose-100 text-rose-800 px-2 py-0.5 rounded-md border border-rose-200">Habis</span>
                  <span v-else-if="prod.stock <= prod.min_stock_alert" class="inline-block text-[10px] font-extrabold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md border border-amber-200">Restock</span>
                  <span v-else class="inline-block text-[10px] font-extrabold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md border border-emerald-200">Aman</span>
                </div>
                <button @click="deleteProduct(prod.id, prod.name)" class="text-rose-500 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 p-2 rounded-lg text-sm transition" title="Hapus Produk">
                  🗑️
                </button>
              </div>
            </div>
          </div>

          <div class="border-t border-slate-100 pt-4 mt-4 bg-slate-50 p-4 rounded-xl">
            <h3 class="text-sm font-bold text-slate-700 mb-3">🛠️ Menu Tambah Stok Barang (Restock)</h3>
            <div class="grid grid-cols-2 gap-2 mb-3">
              <select v-model="restockProductId" class="bg-white border border-slate-300 text-slate-900 text-xs rounded-lg p-2">
                <option :value="null" disabled>-- Pilih Barang --</option>
                <option v-for="prod in products" :key="prod.id" :value="prod.id">
                  {{ prod.name }}
                </option>
              </select>
              <input type="number" v-model.number="restockQty" min="1" class="bg-white border border-slate-300 text-slate-900 text-xs rounded-lg p-2" placeholder="Jumlah Stok">
            </div>
            <button @click="handleRestock" class="w-full bg-slate-800 hover:bg-slate-900 text-white font-semibold py-2 px-3 rounded-lg text-xs transition">
              ⚡ Perbarui & Tambah Stok ke Database
            </button>
          </div>

          <div class="border-t border-slate-100 pt-4 mt-4 bg-amber-50/60 p-4 rounded-xl">
            <h3 class="text-sm font-bold text-amber-900 mb-3">✏️ Menu Perbaiki Nominal Harga Produk</h3>
            <div class="grid grid-cols-2 gap-2 mb-3">
              <select v-model="editPriceId" class="bg-white border border-slate-300 text-slate-900 text-xs rounded-lg p-2">
                <option :value="null" disabled>-- Pilih Barang --</option>
                <option v-for="prod in products" :key="prod.id" :value="prod.id">
                  {{ prod.name }}
                </option>
              </select>
              <input type="number" v-model.number="editPriceValue" min="100" class="bg-white border border-slate-300 text-slate-900 text-xs rounded-lg p-2" placeholder="Input Harga Baru (Rp)">
            </div>
            <button @click="handleEditPrice" class="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-2 px-3 rounded-lg text-xs transition">
              💾 Simpan Perubahan Harga Baru
            </button>
          </div>

          <div class="border-t border-slate-100 pt-4 mt-4 bg-indigo-50/50 p-4 rounded-xl">
            <h3 class="text-sm font-bold text-indigo-900 mb-3">🆕 Menu Tambah Artikel Pakaian Baru</h3>
            <div class="space-y-2 mb-3">
              <div class="grid grid-cols-3 gap-2">
                <input type="text" v-model="newProd.id" class="bg-white border border-slate-300 text-slate-900 text-xs rounded-lg p-2" placeholder="ID (E.g: P004)">
                <input type="text" v-model="newProd.name" class="bg-white border border-slate-300 text-slate-900 text-xs rounded-lg p-2 col-span-2" placeholder="Nama Artikel Baju Baru">
              </div>
              <div class="grid grid-cols-3 gap-2">
                <input type="number" v-model.number="newProd.price" class="bg-white border border-slate-300 text-slate-900 text-xs rounded-lg p-2" placeholder="Harga (Rp)">
                <input type="number" v-model.number="newProd.stock" class="bg-white border border-slate-300 text-slate-900 text-xs rounded-lg p-2" placeholder="Stok Awal">
                <input type="number" v-model.number="newProd.min_stock_alert" class="bg-white border border-slate-300 text-slate-900 text-xs rounded-lg p-2" placeholder="Batas Kritis">
              </div>
            </div>
            <button @click="handleAddNewProduct" class="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-3 rounded-lg text-xs transition">
              🚀 Daftarkan Artikel Baru ke Database
            </button>
          </div>

        </div>

        <div v-if="receipt" class="bg-slate-900 text-slate-100 rounded-2xl shadow-xl p-6 relative overflow-hidden">
          <div class="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl"></div>
          <h2 class="text-lg font-bold text-emerald-400 mb-4 flex items-center gap-2 border-b border-slate-800 pb-3">
            📄 Nota Invoice Transaksi
          </h2>
          <div class="space-y-4 font-mono text-xs">
            <p class="text-slate-400">ID Invoice: <span class="text-slate-200 font-bold">{{ receipt.invoice }}</span></p>
            <div class="border-t border-dashed border-slate-700 my-2"></div>
            
            <div v-for="item in receipt.details" :key="item.id" class="flex justify-between text-slate-300">
              <span>{{ item.name }} (x{{ item.qty }})</span>
              <span>Rp {{ item.subtotal.toLocaleString() }}</span>
            </div>
            
            <div class="border-t border-dashed border-slate-700 my-2"></div>
            
            <div class="space-y-1 text-sm font-sans">
              <div class="flex justify-between text-slate-400">
                <span>Subtotal Kotor:</span><span>Rp {{ receipt.totals.original.toLocaleString() }}</span>
              </div>
              <div class="flex justify-between text-emerald-400 font-medium">
                <span>Diskon Progresif:</span><span>- Rp {{ receipt.totals.discount.toLocaleString() }}</span>
              </div>
              <div class="flex justify-between text-base font-black text-white pt-2 border-t border-slate-800 mt-2">
                <span>TOTAL AKHIR FINAL:</span><span class="text-emerald-400">Rp {{ receipt.totals.payment.toLocaleString() }}</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      products: [],
      selectedProduct: null,
      quantity: 1,
      cart: [],
      receipt: null,
      restockProductId: null,
      restockQty: 1,
      // Kontainer Edit Harga
      editPriceId: null,
      editPriceValue: null,
      // Kontainer Artikel Pakaian Baru
      newProd: { id: '', name: '', price: null, stock: null, min_stock_alert: 5 }
    };
  },
  mounted() {
    this.fetchProducts();
  },
  methods: {
    async fetchProducts() {
      try {
        const response = await fetch('/api/products');
        this.products = await response.json();
      } catch (error) {
        console.error("Gagal terhubung ke API SQLite:", error);
      }
    },
    getDiscountPercent(qty) {
      if (qty >= 10) return 30;
      if (qty >= 5) return 20
      if (qty >= 3) return 10;
      return 0;
    },
    addToCart() {
      if (!this.selectedProduct) return alert("Silahkan tentukan produk terlebih dahulu!");
      if (this.quantity <= 0) return alert("Jumlah minimal belanja adalah 1 item!");
      if (this.quantity > this.selectedProduct.stock) return alert("Stok tidak mencukupi.");

      const discPercent = this.getDiscountPercent(this.quantity);
      const normalPrice = this.selectedProduct.price * this.quantity;
      const finalPrice = normalPrice - (normalPrice * (discPercent / 100));

      this.cart.push({
        id: this.selectedProduct.id,
        name: this.selectedProduct.name,
        qty: this.quantity,
        discount_percent: discPercent,
        subtotal: finalPrice
      });
      this.selectedProduct = null;
      this.quantity = 1;
    },
    async processCheckout() {
      try {
        const response = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: this.cart })
        });
        const data = await response.json();
        if (response.ok) {
          this.receipt = data;
          this.cart = [];
          this.fetchProducts();
          alert("Transaksi Checkout Sukses!");
        } else {
          alert(data.message);
        }
      } catch (error) {
        alert("Koneksi server terputus.");
      }
    },
    async handleRestock() {
      if (!this.restockProductId || this.restockQty <= 0) return alert("Input data restock tidak valid!");
      try {
        const response = await fetch('/api/restock', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: this.restockProductId, qtyToAdd: this.restockQty })
        });
        if (response.ok) {
          alert("Stok sukses diperbarui!");
          this.restockProductId = null; this.restockQty = 1;
          this.fetchProducts();
        }
      } catch (error) { alert("Gagal restock."); }
    },
    async handleAddNewProduct() {
      if (!this.newProd.id || !this.newProd.name || !this.newProd.price || this.newProd.stock === null) {
        return alert("Mohon lengkapi seluruh data pakaian baru!");
      }
      try {
        const response = await fetch('/api/products/new', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(this.newProd)
        });
        const data = await response.json();
        if (response.ok) {
          alert(data.message);
          this.newProd = { id: '', name: '', price: null, stock: null, min_stock_alert: 5 };
          this.fetchProducts();
        } else { alert(data.message); }
      } catch (error) { alert("Gagal menyimpan."); }
    },
    // FITUR BARU: MENGIRIM PERINTAH PUT UPDATE HARGA KE BACKEND
    async handleEditPrice() {
      if (!this.editPriceId || !this.editPriceValue || this.editPriceValue <= 0) {
        return alert("Silahkan pilih barang dan isi nominal harga barunya!");
      }
      try {
        const response = await fetch('/api/products/edit-price', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: this.editPriceId, newPrice: this.editPriceValue })
        });
        const data = await response.json();
        if (response.ok) {
          alert(data.message);
          this.editPriceId = null;
          this.editPriceValue = null;
          this.fetchProducts(); // Refresh harga pakaian di layar secara otomatis
        } else { alert(data.message); }
      } catch (error) { alert("Gagal merubah harga."); }
    },
    // FITUR BARU: MENGIRIM PERINTAH DELETE DATA KE BACKEND
    async deleteProduct(id, name) {
      if (!confirm(`Apakah Anda yakin ingin menghapus artikel pakaian "${name}" secara permanen dari database?`)) {
        return;
      }
      try {
        const response = await fetch(`/api/products/${id}`, {
          method: 'DELETE'
        });
        const data = await response.json();
        if (response.ok) {
          alert(data.message);
          this.fetchProducts(); // Hapus item dari layar secara real-time
        } else { alert(data.message); }
      } catch (error) { alert("Gagal menghapus."); }
    }
  }
};
</script>