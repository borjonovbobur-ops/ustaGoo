# ustaGoo

## Telegram botni Railway'da 24/7 ishlatish

GitHub Pages mini-ilovani chiqaradi, lekin botni doimiy ishlatmaydi. Botni Railway serverida alohida ishga tushiring:

1. Railway'da **New Project → Deploy from GitHub repo** orqali `borjonovbobur-ops/ustaGoo` repozitoriysini ulang.
2. Service variables bo'limiga `BOT_TOKEN`, `HISOBOT_BOT_TOKEN`, `HISOBOT_CHAT_ID` va `WEB_APP_URL=https://borjonovbobur-ops.github.io/ustaGoo/` qiymatlarini qo'shing. Ishlatilsa, `SUPPORT_BOT_TOKEN` ni ham qo'shing. Tokenlarni GitHub'ga yoki repozitoriyga yozmang.
3. Railway service'ga **Volume** qo'shib, mount path'ni `/app/data` qiling. Service variables'ga `STATE_DIR=/app/data` qo'shing. Bu Telegram polling offsetlari, umumiy ma'lumotlar va buyurtmalarni deploy/restart orasida saqlaydi.
4. Railway service uchun public domain yarating. GitHub repozitoriysida **Settings → Secrets and variables → Actions → Variables** bo'limiga `VITE_API_URL` nomli variable qo'shib, Railway domainini (masalan, `https://your-service.up.railway.app`) kiriting. So'ng `main` branch'ga push qiling yoki GitHub Pages workflow'ni qo'lda ishga tushirib, mini-ilovani qayta deploy qiling.
5. Railway deployment loglarini tekshirib, Telegram'da botga `/start` yuboring.

Usta ham buyurtma va chekni olish uchun asosiy UstaGoo botiga kamida bir marta `/start` yuborishi kerak. Buyurtma va chek Telegram Mini App ichidan yuboriladi; chek rasm yoki PDF bo'lib, 10 MB dan oshmasligi kerak.

Hisobotni qabul qiladigan admin yoki guruh `UstaGooHisobot` botiga `/start` yuborib, so'ng `/id` yuborsin. Bot qaytargan chat ID'ni Railway'dagi `HISOBOT_CHAT_ID` variable'ga kiriting. Buyurtma matni va chek `HISOBOT_BOT_TOKEN` orqali shu chat'ga yuboriladi; botning o'ziga emas.

Railway'ga ko'chirgach, xuddi shu bot tokeni bilan ishlayotgan mahalliy jarayonni to'xtating. Masalan, Windows PowerShell'da `Stop-ScheduledTask -TaskName 'UstaGoo Telegram Bot'` buyrug'ini bajaring. Bitta tokenni bir vaqtda ikki bot process ishlatsa, Telegram update'larida ziddiyat yuz beradi.

Mahalliy ishga tushirish uchun `.env` faylidan foydalaniladi; uni hech qachon commit qilmang. Railway'da shu nomdagi qiymatlarni service variables sifatida kiriting. Railway tanlangan tarif bo'yicha to'lov talab qilishi mumkin.