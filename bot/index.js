import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createHmac, timingSafeEqual } from 'node:crypto';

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
const HISOBOT_CHAT_ID = process.env.HISOBOT_CHAT_ID;
const WEB_APP_URL =
  process.env.WEB_APP_URL ||
  'https://borjonovbobur-ops.github.io/ustaGoo/?v=12';
const API_PUBLIC_URL =
  process.env.API_PUBLIC_URL ||
  (process.env.RAILWAY_PUBLIC_DOMAIN
    ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
    : '');
const MINI_APP_URL = (() => {
  if (!API_PUBLIC_URL) return WEB_APP_URL;
  try {
    const url = new URL(WEB_APP_URL);
    url.searchParams.set('api', API_PUBLIC_URL.replace(/\/$/, ''));
    return url.toString();
  } catch {
    return `${WEB_APP_URL}${WEB_APP_URL.includes('?') ? '&' : '?'}api=${encodeURIComponent(API_PUBLIC_URL.replace(/\/$/, ''))}`;
  }
})();
const API_PORT = Number(process.env.PORT || process.env.API_PORT || 3001);
const DATA_DIR = path.resolve(process.env.STATE_DIR || process.cwd());
const STATE_PATH = path.join(DATA_DIR, '.ustagoo-state.json');

fs.mkdirSync(DATA_DIR, { recursive: true });

function readSharedState() {
  try {
    if (!fs.existsSync(STATE_PATH)) {
      return { masters: [], dailyWorkers: [], works: [], orders: [] };
    }
    const state = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
    return {
      masters: Array.isArray(state.masters) ? state.masters : [],
      dailyWorkers: Array.isArray(state.dailyWorkers) ? state.dailyWorkers : [],
      works: Array.isArray(state.works) ? state.works : [],
      orders: Array.isArray(state.orders) ? state.orders : [],
    };
  } catch {
    return { masters: [], dailyWorkers: [], works: [], orders: [] };
  }
}

function writeSharedState(state) {
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2), 'utf8');
}

function sendJson(res, statusCode, value) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, X-Telegram-Init-Data',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  });
  res.end(JSON.stringify(value));
}

function verifyTelegramInitData(initData) {
  if (typeof initData !== 'string' || !initData) return null;

  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return null;
  params.delete('hash');

  const dataCheckString = [...params.entries()]
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');
  const secretKey = createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  const expectedHash = createHmac('sha256', secretKey).update(dataCheckString).digest();
  const providedHash = Buffer.from(hash, 'hex');
  if (
    providedHash.length !== expectedHash.length ||
    !timingSafeEqual(providedHash, expectedHash)
  ) {
    return null;
  }

  const authDate = Number(params.get('auth_date'));
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(authDate) || authDate > now + 60 || now - authDate > 86400) {
    return null;
  }

  try {
    const user = JSON.parse(params.get('user') || '{}');
    if (!Number.isSafeInteger(Number(user.id))) return null;
    return { ...user, id: Number(user.id) };
  } catch {
    return null;
  }
}

const orderNotificationAttempts = new Map();
const oneLine = (value, maxLength) =>
  String(value || '').replace(/[\r\n]+/g, ' ').trim().slice(0, maxLength);
let shutdownRequested = false;

function requestShutdown() {
  shutdownRequested = true;
  if (apiServer.listening) apiServer.close();
}

process.once('SIGINT', requestShutdown);
process.once('SIGTERM', requestShutdown);

const apiServer = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');

  if (req.method === 'GET' && url.pathname === '/health') {
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/state') {
    const state = readSharedState();
    const telegramUser = verifyTelegramInitData(req.headers['x-telegram-init-data']);
    const orders = telegramUser
      ? state.orders.filter((order) =>
          order.customerTelegramId === telegramUser.id ||
          order.providerId === `m-${telegramUser.id}` ||
          order.providerId === `w-${telegramUser.id}`)
      : [];
    sendJson(res, 200, { ...state, orders });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/orders/notify') {
    let body = '';
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 15 * 1024 * 1024) {
        sendJson(res, 413, { ok: false, error: 'Buyurtma ma’lumotlari juda katta.' });
        return;
      }
    }

    let payload;
    let orderSaved = false;
    try {
      payload = JSON.parse(body || '{}');
    } catch (error) {
      sendJson(res, 400, { ok: false, error: error.message });
      return;
    }

    try {
      const telegramUser = verifyTelegramInitData(req.headers['x-telegram-init-data']);
      if (!telegramUser) {
        sendJson(res, 401, {
          ok: false,
          error: 'Buyurtma xabari faqat Telegram ilovasi ichidan yuborilishi mumkin.',
        });
        return;
      }

      const now = Date.now();
      const recentAttempts = (orderNotificationAttempts.get(telegramUser.id) || [])
        .filter((timestamp) => now - timestamp < 60_000);
      if (recentAttempts.length >= 5) {
        sendJson(res, 429, { ok: false, error: 'Juda ko‘p buyurtma yuborildi. Biroz kuting.' });
        return;
      }
      recentAttempts.push(now);
      orderNotificationAttempts.set(telegramUser.id, recentAttempts);

      const order = payload.order;
      const providerId = typeof order?.providerId === 'string' ? order.providerId : '';
      const recipient = providerId.match(/^[mw]-(\d+)$/);
      const state = readSharedState();
      const provider = [...state.masters, ...state.dailyWorkers]
        .find((item) => item.id === providerId);
      if (!recipient || !provider) {
        sendJson(res, 404, {
          ok: false,
          error: 'Bu ustaga Telegram orqali xabar yuborib bo‘lmadi.',
        });
        return;
      }

      const requiredText = ['id', 'categoryName', 'address', 'arrivalDate'];
      if (
        !order ||
        requiredText.some((key) => typeof order[key] !== 'string' || !order[key].trim()) ||
        !Number.isFinite(Number(order.volume)) ||
        Number(order.volume) <= 0 ||
        !Number.isFinite(Number(order.totalPrice)) ||
        Number(order.totalPrice) <= 0 ||
        !Number.isFinite(Number(order.zakalat)) ||
        Number(order.zakalat) <= 0
      ) {
        sendJson(res, 400, { ok: false, error: 'Buyurtma ma’lumotlari noto‘g‘ri.' });
        return;
      }

      const customerName = oneLine(payload.customerName, 100) ||
        [telegramUser.first_name, telegramUser.last_name].filter(Boolean).join(' ') ||
        'Telegram foydalanuvchisi';
      const customerPhone = oneLine(payload.customerPhone, 40);
      const receipt = payload.receipt;
      const fileName = typeof receipt?.fileName === 'string'
        ? receipt.fileName.split(/[\\/]/).pop().slice(0, 120)
        : '';
      const isPdf = fileName.toLowerCase().endsWith('.pdf');
      const mimeType = isPdf ? 'application/pdf' : receipt?.mimeType;
      if (
        !fileName ||
        typeof receipt?.base64 !== 'string' ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(receipt.base64) ||
        receipt.base64.length % 4 !== 0 ||
        !(mimeType === 'application/pdf' || /^image\/[a-z0-9.+-]+$/i.test(mimeType || ''))
      ) {
        sendJson(res, 400, { ok: false, error: 'Chek rasm yoki PDF bo‘lishi kerak.' });
        return;
      }
      const receiptBytes = Buffer.from(receipt.base64, 'base64');
      if (
        receiptBytes.length === 0 ||
        receiptBytes.length > 10 * 1024 * 1024 ||
        receiptBytes.toString('base64') !== receipt.base64
      ) {
        sendJson(res, 400, { ok: false, error: 'Chek fayli 10 MB dan kichik bo‘lishi kerak.' });
        return;
      }

      const existingOrder = state.orders.find((item) =>
        item.id === order.id && item.customerTelegramId === telegramUser.id);
      const masterMessageSent = existingOrder?.masterMessageSent ??
        Boolean(existingOrder?.notificationSent);
      const masterReceiptSent = Boolean(existingOrder?.masterReceiptSent);
      const reportMessageSent = existingOrder?.reportMessageSent ??
        Boolean(existingOrder?.reportSent);
      const reportReceiptSent = Boolean(existingOrder?.reportReceiptSent);
      if (
        masterMessageSent &&
        masterReceiptSent &&
        reportMessageSent &&
        reportReceiptSent
      ) {
        sendJson(res, 200, {
          ok: true,
          orderSaved: true,
          notificationSent: true,
          reportSent: true,
        });
        return;
      }

      const savedOrder = {
        ...order,
        customerTelegramId: telegramUser.id,
        customerName,
        customerPhone,
        providerName: provider.fullName,
        status: order.status || 'active',
        createdAt: existingOrder?.createdAt || Date.now(),
        masterMessageSent,
        masterReceiptSent,
        reportMessageSent,
        reportReceiptSent,
        notificationSent: masterMessageSent && masterReceiptSent,
        reportSent: reportMessageSent && reportReceiptSent,
      };
      state.orders = [
        savedOrder,
        ...state.orders.filter((item) =>
          item.id !== order.id || item.customerTelegramId !== telegramUser.id),
      ];
      writeSharedState(state);
      orderSaved = true;

      const username = typeof telegramUser.username === 'string'
        ? `@${oneLine(telegramUser.username, 32)}`
        : '';
      const message = [
        `📥 Yangi buyurtma: #${oneLine(order.id, 40)}`,
        `🆕 ${customerName} buyurtma qildi: ${oneLine(order.categoryName, 100)}`,
        `👤 Mijoz: ${customerName}`,
        username && `Telegram: ${username}`,
        customerPhone && `☎️ Telefon: ${customerPhone}`,
        `🛠 Xizmat: ${oneLine(order.categoryName, 100)}`,
        `📐 Hajm: ${oneLine(order.volume, 20)} ${oneLine(order.unit, 20)}`,
        `📍 Manzil: ${oneLine(order.address, 300)}`,
        `📅 Kelish sanasi: ${oneLine(order.arrivalDate, 40)}`,
        `💰 Umumiy narx: ${order.totalPrice} so‘m`,
        `💳 Zakalat: ${order.zakalat} so‘m (${oneLine(order.paymentMethod, 20)})`,
      ].filter(Boolean).join('\n');
      const persistOrder = () => {
        savedOrder.notificationSent =
          savedOrder.masterMessageSent && savedOrder.masterReceiptSent;
        savedOrder.reportSent =
          savedOrder.reportMessageSent && savedOrder.reportReceiptSent;
        state.orders = state.orders.map((item) =>
          item.id === order.id && item.customerTelegramId === telegramUser.id
            ? savedOrder
            : item);
        writeSharedState(state);
      };

      const deliverTo = async (token, chatId, messageFlag, receiptFlag) => {
        try {
          if (!savedOrder[messageFlag]) {
            const result = await tg(token, 'sendMessage', { chat_id: chatId, text: message });
            if (!result.ok) return result;
            savedOrder[messageFlag] = true;
            persistOrder();
          }

          if (!savedOrder[receiptFlag]) {
            const result = await tgDocument(token, chatId, {
              ...receipt,
              fileName,
              mimeType,
            });
            if (!result.ok) return result;
            savedOrder[receiptFlag] = true;
            persistOrder();
          }

          return { ok: true };
        } catch (error) {
          return { ok: false, description: error.message };
        }
      };

      const masterResult = await deliverTo(
        TOKEN,
        Number(recipient[1]),
        'masterMessageSent',
        'masterReceiptSent'
      );
      if (!masterResult.ok) {
        console.error(`Telegram order delivery failed for ${providerId}:`, masterResult.description);
      }

      const reportConfigured = Boolean(HISOBOT_TOKEN && HISOBOT_CHAT_ID);
      const reportResult = reportConfigured
        ? await deliverTo(
            HISOBOT_TOKEN,
            HISOBOT_CHAT_ID,
            'reportMessageSent',
            'reportReceiptSent'
          )
        : { ok: false, description: 'HISOBOT_CHAT_ID sozlanmagan.' };
      if (!reportResult.ok) {
        console.error('UstaGooHisobot order delivery failed:', reportResult.description);
      }

      persistOrder();
      if (!savedOrder.notificationSent || !savedOrder.reportSent) {
        const error = !savedOrder.notificationSent && !savedOrder.reportSent
          ? 'Ustaga ham, hisobot chatiga ham yuborishda xato yuz berdi.'
          : !savedOrder.notificationSent
          ? 'Hisobotga yuborildi, lekin ustaga yuborishda xato yuz berdi.'
          : reportConfigured
          ? 'Ustaga yuborildi, lekin hisobot chatiga yuborishda xato yuz berdi.'
          : 'Ustaga yuborildi, lekin HISOBOT_CHAT_ID sozlanmagan.';
        sendJson(res, reportConfigured ? 502 : 503, {
          ok: false,
          orderSaved: true,
          notificationSent: savedOrder.notificationSent,
          reportSent: savedOrder.reportSent,
          error,
        });
        return;
      }

      sendJson(res, 200, {
        ok: true,
        orderSaved: true,
        notificationSent: savedOrder.notificationSent,
        reportSent: savedOrder.reportSent,
      });
    } catch (error) {
      console.error('Order notification request failed:', error);
      sendJson(res, 502, {
        ok: false,
        orderSaved,
        notificationSent: false,
        reportSent: false,
        error: 'Buyurtma xabarini yuborishda server xatosi yuz berdi.',
      });
    }
    return;
  }

  if (req.method === 'POST' && ['/api/masters', '/api/daily-workers', '/api/works', '/api/works/delete'].includes(url.pathname)) {
    let body = '';
    for await (const chunk of req) body += chunk;
    try {
      const payload = JSON.parse(body || '{}');
      const telegramUser = verifyTelegramInitData(req.headers['x-telegram-init-data']);
      if (!telegramUser) {
        sendJson(res, 401, {
          ok: false,
          error: 'Usta ma’lumotini faqat Telegram ilovasi ichidan saqlash mumkin.',
        });
        return;
      }
      const state = readSharedState();
      if (url.pathname === '/api/masters' && payload.master) {
        if (payload.master.id !== `m-${telegramUser.id}`) {
          sendJson(res, 403, { ok: false, error: 'Faqat o‘z profilingizni saqlashingiz mumkin.' });
          return;
        }
        state.masters = [
          ...state.masters.filter((item) => item.id !== payload.master.id),
          payload.master,
        ];
        writeSharedState(state);
      }
      if (url.pathname === '/api/daily-workers' && payload.worker) {
        if (payload.worker.id !== `w-${telegramUser.id}`) {
          sendJson(res, 403, { ok: false, error: 'Faqat o‘z profilingizni saqlashingiz mumkin.' });
          return;
        }
        state.dailyWorkers = [
          ...state.dailyWorkers.filter((item) => item.id !== payload.worker.id),
          payload.worker,
        ];
        writeSharedState(state);
      }
      if (url.pathname === '/api/works' && payload.work) {
        if (payload.work.masterId !== `m-${telegramUser.id}`) {
          sendJson(res, 403, { ok: false, error: 'Faqat o‘z ishlaringizni qo‘shishingiz mumkin.' });
          return;
        }
        state.works = [
          payload.work,
          ...state.works.filter((item) => item.id !== payload.work.id),
        ];
        writeSharedState(state);
      }
      if (url.pathname === '/api/works/delete' && payload.workId) {
        state.works = state.works.filter((item) =>
          item.id !== payload.workId || item.masterId !== `m-${telegramUser.id}`);
        writeSharedState(state);
      }
      sendJson(res, 200, { ok: true });
    } catch (error) {
      sendJson(res, 400, { ok: false, error: error.message });
    }
    return;
  }

  sendJson(res, 404, { ok: false, error: 'Not found' });
});

apiServer.listen(API_PORT, '0.0.0.0', () => {
  console.log(`UstaGoo shared API ishga tushdi: http://0.0.0.0:${API_PORT}`);
});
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

async function tgDocument(token, chatId, receipt) {
  const form = new FormData();
  form.append('chat_id', String(chatId));
  form.append(
    'document',
    new Blob([Buffer.from(receipt.base64, 'base64')], { type: receipt.mimeType }),
    receipt.fileName
  );
  const res = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
    method: 'POST',
    body: form,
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
          [{ text: 'UstaGoo ilovasini ochish', web_app: { url: MINI_APP_URL } }],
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
  const offsetPath = path.join(DATA_DIR, `.telegram-offset-${offsetName}.json`);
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
  while (!shutdownRequested) {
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
    const text = (msg.text || '').trim();
    if (text === '/id' || text.startsWith('/id@')) {
      await tg(HISOBOT_TOKEN, 'sendMessage', {
        chat_id: msg.chat.id,
        text: `UstaGooHisobot chat ID: ${msg.chat.id}`,
      });
      return;
    }

    if (text === '/start' || text.startsWith('/start@')) {
      await tg(HISOBOT_TOKEN, 'sendMessage', {
        chat_id: msg.chat.id,
        text: 'UstaGooHisobot boti faol! Mijozlar yuklagan chek va buyurtma hisobotlari shu yerga kelib tushadi.',
      });
    }
  });
}
