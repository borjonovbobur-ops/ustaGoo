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

export const MASTERS = [
  {
    id: 'm1',
    fullName: 'Azizbek Karimov',
    category: 'santexnik',
    categoryName: 'Santexnik',
    experienceYears: 8,
    m2Price: 120000,
    rating: 9.4,
    reviewCount: 42,
    completedOrders: 68,
    verified: true,
    isNew: false,
    queueDays: 2,
    isWorking: true,
    cardLast4: '4821',
    quickReplies: [
      'Assalomu alaykum! Buyurtmangizni qabul qildim, belgilangan sanada boraman.',
      "Hozir obyektda edim, 1 soat ichida bog'lanaman.",
    ],
  },
  {
    id: 'm2',
    fullName: 'Dilshod Rahimov',
    category: 'malyar',
    categoryName: 'Malyar',
    experienceYears: 6,
    m2Price: 45000,
    rating: 9.1,
    reviewCount: 29,
    completedOrders: 51,
    verified: true,
    isNew: false,
    queueDays: 1,
    isWorking: true,
    cardLast4: '9104',
    quickReplies: [
      'Salom! Bo‘yoq va materiallar ro‘yxatini yuboraman.',
    ],
  },
  {
    id: 'm3',
    fullName: 'Sardor Tursunov',
    category: 'elektrik',
    categoryName: 'Elektrik',
    experienceYears: 3,
    m2Price: 60000,
    rating: 8.8,
    reviewCount: 4,
    completedOrders: 7,
    verified: true,
    isNew: true,
    queueDays: 0,
    isWorking: true,
    cardLast4: '3319',
    quickReplies: [
      'Assalomu alaykum! Bugunoq ko‘rib chiqishim mumkin.',
    ],
  },
  {
    id: 'm4',
    fullName: 'Rustam Alimov',
    category: 'suvoqchi',
    categoryName: 'Suvoqchi',
    experienceYears: 11,
    m2Price: 50000,
    rating: 9.6,
    reviewCount: 64,
    completedOrders: 95,
    verified: true,
    isNew: false,
    queueDays: 3,
    isWorking: true,
    cardLast4: '7752',
    quickReplies: [
      'Ish sifatli va o‘z vaqtida topshiriladi.',
    ],
  },
];

export const DAILY_WORKERS = [
  {
    id: 'w1',
    fullName: 'Bobur Xolmatov',
    category: 'yuk',
    categoryName: 'Yuk tashish',
    dailyPrice: 180000,
    rating: 9.2,
    completedOrders: 31,
    verified: true,
  },
  {
    id: 'w2',
    fullName: 'Jasur Normatov',
    category: 'tozalash',
    categoryName: 'Tozalash',
    dailyPrice: 140000,
    rating: 8.9,
    completedOrders: 19,
    verified: true,
  },
  {
    id: 'w3',
    fullName: 'Otabek Saidov',
    category: 'umumiy',
    categoryName: 'Umumiy yordamchi',
    dailyPrice: 150000,
    rating: 9.0,
    completedOrders: 24,
    verified: true,
  },
];

export const MASTER_WORKS = [
  {
    id: 'work1',
    masterName: 'Azizbek Karimov',
    categoryName: 'Santexnik',
    title: '3 xonali kvartira to‘liq santexnika montaji',
    area: '85 m²',
    rating: 10,
    review: 'Juda toza va tez ishladi, quvurlar bosimi tekshirildi.',
    color: 'from-blue-500 to-cyan-600',
  },
  {
    id: 'work2',
    masterName: 'Dilshod Rahimov',
    categoryName: 'Malyar',
    title: 'Mehmonxona va oshxona shpaklyovka + bo‘yoq',
    area: '62 m²',
    rating: 9,
    review: 'Burchaklar tekis chiqdi, vaqtida tugatdi.',
    color: 'from-amber-500 to-orange-600',
  },
  {
    id: 'work3',
    masterName: 'Rustam Alimov',
    categoryName: 'Suvoqchi',
    title: 'Hovli devorlarini mayak bilan suvash',
    area: '140 m²',
    rating: 10,
    review: 'Tajribali usta ekan, tavsiya qilaman.',
    color: 'from-emerald-500 to-teal-600',
  },
];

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
