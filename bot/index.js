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
const WEB_APP_URL = process.env.WEB_APP_URL || 'https://ustagoo.uz';

if (!TOKEN) {
  console.error('BOT_TOKEN .env faylida topilmadi!');
  process.exit(1);
}

const API = `https://api.telegram.org/bot${TOKEN}`;
let offset = 0;

async function tg(method, body = {}) {
  const res = await fetch(`${API}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

async function handleMessage(msg) {
  const chatId = msg.chat.id;
  const text = (msg.text || '').trim();

  if (text === '/start') {
    await tg('sendMessage', {
      chat_id: chatId,
      text:
        `Assalomu alaykum, ${msg.from?.first_name || 'foydalanuvchi'}!\n\n` +
        `UstaGoo — uy ustalari va kunlik ishchilar platformasiga xush kelibsiz.\n` +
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

async function poll() {
  console.log('UstaGoo bot ishga tushdi (long polling)...');
  while (true) {
    try {
      const data = await tg('getUpdates', { offset, timeout: 25 });
      if (data.ok && Array.isArray(data.result)) {
        for (const update of data.result) {
          offset = update.update_id + 1;
          if (update.message) {
            await handleMessage(update.message);
          }
        }
      }
    } catch (err) {
      console.error('Polling xatosi:', err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

poll();
