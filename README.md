# Loft25 · SO Harian

Telegram Mini App untuk stock opname harian outlet Loft25. Crew membuka aplikasi dari grup **Loft 25 ops**, mengisi 4 item wajib, lalu mengirim hitungan ke database.

## Jalankan lokal

```bash
npm install
env -u DATABASE_URL npm run dev
```

Buka `http://127.0.0.1:43125`. Di browser biasa, isi **Nama Pelapor**. Di Telegram, nama dan user ID diambil dari `Telegram.WebApp.initDataUnsafe.user`.

## API

- `GET /api/health` → `{ "ok": true }`
- `POST /api/so` menyimpan satu SO dan mengembalikan `{ "ok": true, "submission": { ... } }`
- Matcha Mori dan Matcha Hikari disimpan sebagai `packs`, `loose_grams`, `pack_size_grams: 500`, dan `total_grams` (`packs * 500 + loose_grams`). Field lama `matcha_mori_gram` / `matcha_hikari_gram` tetap berisi total gram.
- `GET /api/so?limit=50` riwayat terbaru dulu
- `GET /api/so?after_id=12` entri dengan `id` lebih besar dari 12, urut lama ke baru, untuk sinkron bot Sisca Opname

Tidak ada API key. Database lokal memakai PGlite di `.pglite/`. Saat dipublikasikan, aplikasi memakai Postgres dari `DATABASE_URL`.
