# Expense & Budget Visualizer

Web sederhana untuk mencatat dan melihat ringkasan pengeluaran harian dengan tampilan **Neo-Brutalism** (warna cerah, border tegas, sudut membulat, dan punya mode terang/gelap).

## Fitur

- **Total Pengeluaran & Limit**
  - Menampilkan total pengeluaran dan batas pengeluaran (*Spending Limit*).
  - Klik **Set Limit** untuk mengatur atau menghapus batas pengeluaran lewat pop-up.
  - Ada garis progres untuk melihat sudah berapa persen limit yang terpakai.

- **Kunci Otomatis Saat Limit Habis**
  - Kalau pengeluaran sudah mencapai atau melebihi limit, tombol `+` otomatis terkunci dan muncul peringatan.
  - Input pengeluaran baru yang melebihi sisa limit juga akan ditolak.

- **Tambah Pengeluaran & Warna Kategori**
  - Klik tombol **`+`** di pojok kanan bawah untuk membuka pop-up tambah pengeluaran.
  - Bisa tambah kategori baru dan ganti warna label untuk masing-masing kategori.

- **5 Transaksi Terbaru & Lihat Semua**
  - Halaman utama hanya menampilkan 5 pengeluaran terbaru.
  - Klik **View All Expenses** untuk melihat semua pengeluaran di pop-up, lengkap dengan filter bulan, urutan, dan tombol hapus.

- **Grafik & Rincian Kategori**
  - Grafik pie otomatis menampilkan pembagian pengeluaran per kategori.
  - Di samping grafik ada daftar total per kategori lengkap dengan persentase dan tombol urutkan (**Highest ↓** / **Lowest ↑**).

- **Tema & Simpan Otomatis**
  - Ada tombol 🌙/☀️ untuk ganti mode gelap atau terang.
  - Semua data tersimpan otomatis di browser (`localStorage`).

## Isi Folder

```text
.
├── index.html      # Halaman utama dan pop-up
├── css/
│   └── style.css   # Tampilan dan warna
├── js/
│   └── app.js      # Logika aplikasi
└── README.md       # Penjelasan proyek
```

## Cara Pakai

1. Buka `index.html` di browser (atau pakai Live Server).
2. Klik **Set Limit** kalau mau atur batas pengeluaran.
3. Klik tombol **`+`** di pojok kanan bawah untuk mulai mencatat pengeluaran.
