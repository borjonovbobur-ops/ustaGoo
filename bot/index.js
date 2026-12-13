import fs from 'node:fs';
import path from 'node:path';

// Load .env manually (zero external dependencies)
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const TOKEN = process.env.BOT_TOKEN;
const SUPPORT_TOKEN = process.env.SUPPORT_BOT_TOKEN;
const HISOBOT_TOKEN = process.env.HISOBOT_BOT_TOKEN;
const WEB_APP_URL = process.env.WEB_APP_URL || 'https://borjonovbobur-ops.github.io/ustaGoo/';
if (!TOKEN) {
  console.error('BOT_TOKEN .env faylida topilmadi!');
  process.exit(1);
}

async function tg(token, method, body = {}) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

const SUPPORT_TOPICS = [
  "Usta ma'lumotini o'zgartirish",
  "To'lov muammosi",
  'Xizmat haqini kamaytirish',
  "Yo'nalish apellyatsiyasi",
  "Rolni o'zgartirish",
];

const supportUserTopic = new Map();

async function handleMainMessage(msg) {
  const chatId = msg.chat.id;
  const text = (msg.text || '').trim();

  if (msg.photo || msg.document) {
    await tg(TOKEN, 'sendMessage', {
      chat_id: chatId,
      text:
        'To‘lov chekingiz qabul qilindi! Tekshiruvdan so‘ng buyurtma tasdiqlanadi va mablag‘ ustaning kartasiga yo‘naltiriladi.',
    });
    return;
  }

  if (text === '/start') {
    await tg(TOKEN, 'sendMessage', {
      chat_id: chatId,
      text:
        `Assalomu alaykum, ${msg.from?.first_name || 'foydalanuvchi'}!\n\n` +
        `UstaGoo — uy ustasi va kunlik ishchilar platformasiga xush kelibsiz.\n` +
        `Boshlash uchun quyidagi tugma orqali ilovani oching:`,
      reply_markup: {
        inline_keyboard: [
          [{ text: 'UstaGoo ilovasini ochish', web_app: { url: WEB_APP_URL } }],
          [{ text: 'Yordam (Support)', url: 'https://t.me/UstaGooSupport_bot' }],
        ],
      },
    });
  }
}

async function handleSupportMessage(msg) {
  const chatId = msg.chat.id;
  const text = (msg.text || '').trim();

  if (text === '/start') {
    supportUserTopic.delete(chatId);
    await tg(SUPPORT_TOKEN, 'sendMessage', {
      chat_id: chatId,
      text:
        `Assalomu alaykum, ${msg.from?.first_name || 'foydalanuvchi'}!\n` +
        `UstaGoo Support botiga xush kelibsiz. Javob muddati: 24 soat ichida.\n\n` +
        `DIQQAT: Xavfsizlik uchun PINFL, pasport va karta raqamingizni yozmang!\n\n` +
        `Murojaat turini tanlang:`,
      reply_markup: {
        keyboard: SUPPORT_TOPICS.map((t) => [{ text: t }]),
        resize_keyboard: true,
        one_time_keyboard: true,
      },
    });
    return;
  }

  if (SUPPORT_TOPICS.includes(text)) {
    supportUserTopic.set(chatId, text);
    await tg(SUPPORT_TOKEN, 'sendMessage', {
      chat_id: chatId,
      text: `Tanlangan mavzu: "${text}".\nEndi muammo tavsifini qisqacha yozib yuboring:`,
      reply_markup: { remove_keyboard: true },
    });
    return;
  }

  const topic = supportUserTopic.get(chatId) || 'Umumiy murojaat';
  const ticketId = `UG-${Date.now().toString().slice(-5)}`;
  supportUserTopic.delete(chatId);

  await tg(SUPPORT_TOKEN, 'sendMessage', {
    chat_id: chatId,
    text:
      `Murojaatingiz qabul qilindi!\n` +
      `Raqam: #${ticketId}\n` +
      `Mavzu: ${topic}\n` +
      `Adminlarimiz tez orada javob berishadi.`,
  });
}

async function startPolling(token, name, handler) {
  const offsetName = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const offsetPath = path.resolve(process.cwd(), `.telegram-offset-${offsetName}.json`);
  let offset = 0;
  try {
    if (fs.existsSync(offsetPath)) {
      const savedOffset = Number.parseInt(fs.readFileSync(offsetPath, 'utf8'), 10);
      if (Number.isFinite(savedOffset)) offset = savedOffset;
    }
  } catch (err) {
    console.error(`${name}: polling offsetni o'qib bo'lmadi:`, err.message);
  }
  console.log(`${name} ishga tushdi (long polling)...`);
  while (true) {
    try {
      const data = await tg(token, 'getUpdates', { offset, timeout: 25 });
      if (data.ok && Array.isArray(data.result)) {
        for (const update of data.result) {
          offset = update.update_id + 1;
          fs.writeFileSync(offsetPath, String(offset), 'utf8');
          if (update.message) {
            await handler(update.message);
          }
        }
      }
    } catch (err) {
      console.error(`${name} xatosi:`, err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

startPolling(TOKEN, 'UstaGoo asosiy bot', handleMainMessage);
if (SUPPORT_TOKEN) {
  startPolling(SUPPORT_TOKEN, 'UstaGooSupport_bot', handleSupportMessage);
}
if (HISOBOT_TOKEN) {
  startPolling(HISOBOT_TOKEN, 'UstaGooHisobot', async (msg) => {
    if ((msg.text || '').trim() === '/start') {
      await tg(HISOBOT_TOKEN, 'sendMessage', {
        chat_id: msg.chat.id,
        text: 'UstaGooHisobot boti faol! Mijozlar yuklagan chek va buyurtma hisobotlari shu yerga kelib tushadi.',
      });
    }
  });
}
