# dashboard loft 25

Papan stok read-only untuk kru Loft25 Matcha Studio. Ada dua tab: `Stok Berjalan` dan `Schedule Shift`. Stok Day-0, forecast Nataru 7 hari, rekomendasi PO, dan jadwal tetap Tia, Saski, dan Tara mulai 28 Des 2026 sudah terisi.

## Jalanin lokal

```bash
npm install
npm run dev
```

Buka `http://127.0.0.1:3000`. Data awal 17 item, forecast 7 hari, dan jadwal shift tersimpan di database lokal.

## API

- `GET /api/stock` — snapshot publik: `{ updatedAtWib, posWindowNote, items, shifts }`
- `POST /api/sync` — update stok dari SO. Header: `Authorization: Bearer <SYNC_TOKEN>`

Contoh baris SO (hanya item yang dihitung; item lain tidak berubah). Status, cover, dan rekomendasi PO dihitung ulang dari qty baru:

```json
{
  "updatedAtWib": "28 Des 2026, 22.12 WIB",
  "items": [
    { "name": "Matcha Mori", "qty": 147 },
    { "name": "Matcha Hikari", "qty": 1078 },
    { "name": "Cup 12oz", "qty": 221 },
    { "name": "Cup 22oz", "qty": 478 }
  ]
}
```

`incomingQty` boleh dikirim per item. Kalau tidak dikirim, Barang Masuk yang tersimpan tetap dipakai. Snapshot lengkap masih bisa dikirim dengan `unit` dan `threshold` di setiap item.

Kalau `SYNC_TOKEN` belum di-set, `POST /api/sync` balas 503. Halaman `/` dan `GET /api/stock` tetap jalan.

Tidak ada harga, form PO, atau input stok di dashboard ini.
