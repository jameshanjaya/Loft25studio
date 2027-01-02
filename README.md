# Loft25 · SO Harian

Telegram Mini App untuk stock opname outlet Loft25. Crew membuka aplikasi dari grup **Loft 25 ops**, memilih **SO Harian (4 item)** atau **SO Mingguan Selasa (19 item)**, lalu mengirim hitungan ke database.

Deep link: `?mode=mingguan` atau Telegram `startapp=mingguan` membuka mode mingguan. Tanpa parameter itu, aplikasi terbuka di mode harian.

## Jalankan lokal

```bash
npm install
env -u DATABASE_URL npm run dev
```

Buka `http://127.0.0.1:43125`. Di browser biasa, isi **Nama Pelapor**. Di Telegram, nama dan user ID diambil dari data login Telegram yang sudah diverifikasi server.

Saat dipublikasikan, kirim SO dan riwayat hanya bisa dari Telegram, dan hanya untuk anggota grup **Loft 25 ops**. Bot Sisca Opname membaca riwayat dengan kunci `LOFT25_SO_SYNC_TOKEN`.

## API

- `GET /api/health` → `{ "ok": true, "telegram_required": true|false }`
- `POST /api/so` menyimpan satu SO dan mengembalikan `{ "ok": true, "submission": { ... } }`
- Mode harian mengirim `session_label: "SO Harian"`. Mode mingguan mengirim `session_label: "SO Mingguan (Selasa)"` dan bahan mingguan di `extra_items` dengan nama serta satuan persis.
- Field `session` tetap `closing` agar baris lama dan constraint database tetap kompatibel.
- Header `X-Telegram-Init-Data` wajib saat aplikasi dipublikasikan
- Matcha Mori dan Matcha Hikari disimpan sebagai `packs`, `loose_grams`, `pack_size_grams: 500`, dan `total_grams` (`packs * 500 + loose_grams`). Field lama `matcha_mori_gram` / `matcha_hikari_gram` tetap berisi total gram.
- `GET /api/so?limit=50` riwayat terbaru dulu
- `GET /api/so?after_id=12` entri dengan `id` lebih besar dari 12, urut lama ke baru, untuk sinkron bot Sisca Opname
- Bot mengirim `Authorization: Bearer <LOFT25_SO_SYNC_TOKEN>`

Database lokal memakai PGlite di `.pglite/`. Saat dipublikasikan, aplikasi memakai Postgres dari `DATABASE_URL`, memverifikasi login Telegram dengan `TELEGRAM_BOT_TOKEN`, mengecek keanggotaan grup dengan `TELEGRAM_OPS_CHAT_ID`, dan membuka sinkron bot dengan `LOFT25_SO_SYNC_TOKEN`.
