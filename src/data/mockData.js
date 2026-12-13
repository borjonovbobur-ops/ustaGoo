export const MASTER_CATEGORIES = [
  { id: 'santexnik', name: 'Santexnik', unit: 'nuqta / m²', defaultPrice: 120000 },
  { id: 'malyar', name: 'Malyar', unit: 'm²', defaultPrice: 45000 },
  { id: 'duradgor', name: "Duradgor (yog'och)", unit: 'm² / dona', defaultPrice: 95000 },
  { id: 'betonchi', name: 'Betonchi', unit: 'm²', defaultPrice: 80000 },
  { id: 'suvoqchi', name: 'Suvoqchi', unit: 'm²', defaultPrice: 50000 },
  { id: 'elektrik', name: 'Elektrik', unit: 'nuqta', defaultPrice: 60000 },
];

export const UPCOMING_CATEGORIES = [
  'Konditsioner',
  'Kir mashinasi va muzlatgich',
  'Eshik va qulf',
  "Mebel yig'ish",
  'Kafel',
];

export const DAILY_CATEGORIES = [
  { id: 'umumiy', name: 'Umumiy yordamchi', defaultPrice: 150000 },
  { id: 'yuk', name: 'Yuk tashish', defaultPrice: 180000 },
  { id: 'tozalash', name: 'Tozalash', defaultPrice: 140000 },
  { id: 'bogbon', name: "Bog'bon", defaultPrice: 160000 },
  { id: 'qurilish_yordamchi', name: 'Qurilish yordamchisi', defaultPrice: 170000 },
  { id: 'mebel_yordamchi', name: "Mebel yig'ish yordamchisi", defaultPrice: 150000 },
];

export const MASTERS = [];
export const DAILY_WORKERS = [];
export const MASTER_WORKS = [];

export const RULES_SECTIONS = [
  {
    title: '1. Zakalat va to‘lov tartibi',
    items: [
      'Buyurtma tasdiqlanganda ish narxining 40% qismi zakalat sifatida (Click yoki Payme orqali) to‘lanadi.',
      'Ish tugagach qolgan 60% to‘lanadi va mijoz ustaga 1 dan 10 gacha baho beradi.',
      'Karta egasi ism-familiyasi usta bilan mos kelishi shart, aks holda karta qabul qilinmaydi.',
    ],
  },
  {
    title: '2. Bekor qilish qoidasi',
    items: [
      'Mijoz buyurtmani bekor qilsa, zakalatdan 7% xizmat haqi ushlanadi: 2% ustaga kompensatsiya, 5% platformaga.',
      'Mijoz adminga murojaat qilib vaziyatini tushuntirsa (kasallik, favqulodda holat), admin xizmat haqini 4% gacha kamaytirishi mumkin.',
      'Usta yoki kunlik ishchi bekor qilsa, mijozga to‘lovning 100% to‘liq summasi qaytariladi.',
    ],
  },
  {
    title: '3. Reyting tizimi (1–10)',
    items: [
      'Har bir yo‘nalish alohida baholanadi. 1–4 ball admin tekshiruviga yuboriladi.',
      'Kamida 5 ta baho yig‘ilganda o‘rtacha baho 4 yoki undan past bo‘lsa, o‘sha yo‘nalish ~30 kunga vaqtincha yopiladi.',
      'Yangi usta "yangi" belgisi bilan boshlanadi.',
    ],
  },
  {
    title: '4. Komissiya va shaxsiy ma’lumotlar',
    items: [
      'Usta buyurtmalari: 5 000 000 so‘mgacha 5%, undan yuqori 3%.',
      'Kunlik ish: 300 000 so‘mgacha 7%, undan yuqori 5%.',
      'Pasport nusxasi tekshiruvdan keyin o‘chiriladi. Karta raqami saqlanmaydi, faqat provayder tokeni va oxirgi 4 raqam saqlanadi.',
    ],
  },
];
