
const { Bot, InlineKeyboard } = require("grammy");

const bot = new Bot(process.env.BOT_TOKEN);

const ADMIN_ID = 8583833740;

// Ganti dengan URL gambar QRIS yang sudah diunggah
// ke repository GitHub kamu.
const QRIS_IMAGE_URL = process.env.QRIS_IMAGE_URL;

// Informasi pembayaran
const DANA = "089677741393";
const GOPAY = "089677741393";
const DNID = "N*b**";

// Data sementara transaksi
const pending = new Map();

// DAFTAR FEE - TEKS SESUAI PERMINTAAN
const FEE_TEXT = `
╔══════════════════════════╗
💠 JASA REKBER / MC BY UJANG
╚══════════════════════════╝
🛡️ TRANSAKSI AMAN & TERPERCAYA
💰 DAFTAR FEE REKBER
1K - fee 600p
2k   – 10K Fee : 1K
11K – 25K Fee : 2K
26K – 40K Fee : 3K
40K – 100K Fee : 6K
101K – 1JT Fee : 15K
━━━━━━━━━━━━━━━━━━━━
💳 PAYMENT METHOD
• QRIS ALLPAY dnid Jasa internet

DANA : ${DANA}
• GOPAY : ${GOPAY}
• DNID : ${DNID}
━━━━━━━━━━━━━━━━━━━━
⚠️ KETENTUAN WAJIB
⚠️ WAJIB menyertakan SS DONE sebagai bukti transaksi.
⚠️ Tanpa SS DONE, transaksi dianggap belum terkonfirmasi.
⚠️setelah itu harap tunggu 1-5 menit untuk mengkonfirmasi saldo

⚠️KETENTUAN⚠️

SEBELUM BUYER SS DONE  DANA TIDAK AKAN DI TF

DRAMA CUT 1K NO C3
━━━━━━━━━━━━━━━━━━━━
-REKBER/MC BY UJANG
`;

function paymentKeyboard() {
  return new InlineKeyboard()
    .text("💳 PAYMENT QRIS", "qris")
    .row()
    .text("💙 PAYMENT DANA", "dana");
}

// Menu daftar fee di grup
bot.command("rekber", async (ctx) => {
  await ctx.reply(FEE_TEXT, {
    reply_markup: paymentKeyboard()
  });
});

// Tombol QRIS
bot.callbackQuery("qris", async (ctx) => {
  await ctx.answerCallbackQuery();

  if (!QRIS_IMAGE_URL) {
    return ctx.reply("Foto QRIS belum dikonfigurasi.");
  }

  await ctx.replyWithPhoto(QRIS_IMAGE_URL, {
    caption:
      "💳 PEMBAYARAN QRIS\n" +
      "Merchant: Jasa Internet\n\n" +
      "Silakan scan QRIS resmi di atas.\n" +
      "⚠️ WAJIB SS DONE TRX sebagai bukti pembayaran."
  });
});

// Tombol DANA
bot.callbackQuery("dana", async (ctx) => {
  await ctx.answerCallbackQuery();

  await ctx.reply(
    "💙 PAYMENT DANA\n\n" +
    "DANA : " + DANA + "\n" +
    "GOPAY : " + GOPAY + "\n" +
    "DNID : " + DNID + "\n\n" +
    "⚠️ WAJIB SS DONE TRX sebagai bukti pembayaran."
  );
});

// Menerima bukti foto dari anggota grup
bot.on("message:photo", async (ctx) => {
  const msg = ctx.message;
  const user = ctx.from;

  if (!msg.chat || !["group", "supergroup"].includes(msg.chat.type)) return;
  if (user.id === ADMIN_ID) return;

  const transactionId =
    Date.now().toString() + "_" + user.id;

  pending.set(transactionId, {
    userId: user.id,
    chatId: msg.chat.id,
    username: user.username || user.first_name,
    photo: msg.photo[msg.photo.length - 1].file_id
  });

  const keyboard = new InlineKeyboard()
    .text("✅ TERIMA", "approve_" + transactionId)
    .text("❌ TOLAK", "reject_" + transactionId);

  await ctx.reply(
    "📥 BUKTI TRANSAKSI MASUK\n\n" +
    "Nama: " + user.first_name + "\n" +
    "ID: " + user.id + "\n" +
    "Status: MENUNGGU VERIFIKASI ADMIN\n\n" +
    "Admin silakan periksa bukti transaksi.",
    { reply_markup: keyboard }
  );
});

// Admin menerima pembayaran
bot.callbackQuery(/^approve_(.+)$/, async (ctx) => {
  if (ctx.from.id !== ADMIN_ID) {
    return ctx.answerCallbackQuery({
      text: "Khusus admin!",
      show_alert: true
    });
  }

  const id = ctx.match[1];
  const trx = pending.get(id);

  if (!trx) {
    return ctx.answerCallbackQuery({
      text: "Transaksi tidak ditemukan."
    });
  }

  await ctx.answerCallbackQuery("Transaksi diterima.");

  await ctx.editMessageText(
    "✅ BUKTI TRANSAKSI DITERIMA ADMIN\n\n" +
    "Buyer: " + trx.username + "\n" +
    "ID: " + trx.userId + "\n" +
    "Status: DITERIMA"
  );

  await bot.api.sendMessage(
    trx.chatId,
    "✅ BUKTI PEMBAYARAN TELAH DITERIMA ADMIN.\n" +
    "Silakan tunggu konfirmasi selanjutnya."
  );

  pending.delete(id);
});

// Admin menolak pembayaran
bot.callbackQuery(/^reject_(.+)$/, async (ctx) => {
  if (ctx.from.id !== ADMIN_ID) {
    return ctx.answerCallbackQuery({
      text: "Khusus admin!",
      show_alert: true
    });
  }

  const id = ctx.match[1];
  const trx = pending.get(id);

  if (!trx) {
    return ctx.answerCallbackQuery({
      text: "Transaksi tidak ditemukan."
    });
  }

  await ctx.answerCallbackQuery("Bukti ditolak.");

  await ctx.editMessageText(
    "❌ BUKTI TRANSAKSI DITOLAK\n\n" +
    "Buyer: " + trx.username + "\n" +
    "ID: " + trx.userId
  );

  await bot.api.sendMessage(
    trx.chatId,
    "❌ BUKTI PEMBAYARAN DITOLAK ADMIN.\n" +
    "Silakan hubungi admin untuk pemeriksaan."
  );

  pending.delete(id);
});

// Perintah bantuan
bot.command("start", async (ctx) => {
  await ctx.reply(
    "💠 REKBER BY ZIKZAK\n\n" +
    "Gunakan perintah /rekber di grup untuk melihat daftar fee dan pembayaran."
  );
});

bot.catch((err) => {
  console.error("BOT ERROR:", err);
});

bot.start();
console.log("REKBER BY ZIKZAK ONLINE");
    
