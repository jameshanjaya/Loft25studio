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
- `POST /api/sync` — update `updatedAtWib`, `posWindowNote`, `items`, dan/atau `shifts`. Header: `Authorization: Bearer <SYNC_TOKEN>`

Kalau `SYNC_TOKEN` belum di-set, `POST /api/sync` balas 503. Halaman `/` dan `GET /api/stock` tetap jalan.

Tidak ada harga, form PO, atau input stok di dashboard ini.
