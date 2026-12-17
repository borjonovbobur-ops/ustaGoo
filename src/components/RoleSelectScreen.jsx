import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, CreditCard, Hammer, Maximize2, Phone, Shield, UserCheck } from 'lucide-react';
import { DAILY_CATEGORIES, MASTER_CATEGORIES } from '../data/mockData';

function formatCardNumber(digits) {
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

export default function RoleSelectScreen({ onSelectRole, tgUser, lang = 'uz' }) {
  const t = (uz, ru) => (lang === 'ru' ? ru : uz);
  const telegramPlatform = String(window.Telegram?.WebApp?.platform || '').toLowerCase();
  const hasDesktopPointer =
    window.matchMedia?.('(pointer:fine)').matches &&
    Number(navigator.maxTouchPoints || 0) === 0;
  const isDesktopTelegram =
    ['tdesktop', 'macos', 'web', 'weba', 'webk'].includes(telegramPlatform) ||
    window.screen?.width >= 900 ||
    window.innerWidth >= 721 ||
    hasDesktopPointer;
  const [step, setStep] = useState('select'); // 'select' | 'client' | 'master'
  const [fullName, setFullName] = useState(tgUser?.first_name || '');
  const [phone, setPhone] = useState('+998 ');
  const [clientLocation, setClientLocation] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [passportId, setPassportId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardOwner, setCardOwner] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [category, setCategory] = useState('');
  const [workMode, setWorkMode] = useState('usta');
  const [dailyCategory, setDailyCategory] = useState('');
  const [masterSkill, setMasterSkill] = useState('');
  const [error, setError] = useState('');

  const handleClientSubmit = (e) => {
    e.preventDefault();
    if (!fullName.trim() || phone.replace(/\D/g, '').length < 9) {
      setError('Ism-familiya va telefon raqamingizni kiriting.');
      return;
    }
    if (!clientLocation.trim() || !houseNumber.trim()) {
      setError('Manzil (lokatsiya) va uy raqamini kiriting.');
      return;
    }
    onSelectRole('client', {
      fullName: fullName.trim(),
      phone: phone.trim(),
      location: clientLocation.trim(),
      houseNumber: houseNumber.trim(),
    });
  };

  const handleMasterSubmit = (e) => {
    e.preventDefault();
    if (!fullName.trim() || phone.replace(/\D/g, '').length < 9) {
      setError('To‘liq ism-familiya va telefon raqamingizni kiriting.');
      return;
    }
    if (workMode !== 'kunlik' && !category) {
      setError('Ish yo‘nalishini tanlang.');
      return;
    }
    if (workMode !== 'usta' && !dailyCategory) {
      setError('Kunlik ish yo‘nalishini tanlang.');
      return;
    }
    if (!masterSkill.trim()) {
      setError('Qaysi ustalikni bajara olishingizni qisqacha yozing.');
      return;
    }
    if (!/^[A-Z]{2}\s?\d{6,7}$/.test(passportId.trim())) {
      setError('Pasport seriya va raqamini to‘g‘ri kiriting (masalan: AE 123456).');
      return;
    }
    if (cardNumber.length < 16 || !cardOwner.trim()) {
      setError('16 xonali karta raqami va karta egasini kiriting.');
      return;
    }
    const selectedCategory = MASTER_CATEGORIES.find((item) => item.id === category);
    const selectedDailyCategory = DAILY_CATEGORIES.find((item) => item.id === dailyCategory);
    onSelectRole('master', {
      fullName: fullName.trim(),
      phone: phone.trim(),
      passportId: passportId.replace(/\s+/g, '').toUpperCase(),
      cardOwner: cardOwner.trim().toUpperCase(),
      cardLast4: cardNumber.slice(-4),
      photoUrl,
      m2Price: selectedCategory?.defaultPrice || 0,
      experienceYears: 0,
      masterSkill: masterSkill.trim(),
      workMode,
      category: workMode === 'kunlik' ? dailyCategory : category,
      categoryName:
        workMode === 'usta'
          ? selectedCategory?.name || ''
          : workMode === 'kunlik'
          ? selectedDailyCategory?.name || ''
          : `${selectedCategory?.name || ''} / ${selectedDailyCategory?.name || ''}`,
      dailyCategory,
      dailyCategoryName: selectedDailyCategory?.name || '',
    });
  };

  if (step === 'client') {
    return (
      <div className={isDesktopTelegram ? 'roleDesktopForm' : ''} style={styles.page}>
        <form onSubmit={handleClientSubmit} style={styles.stack}>
          <div style={styles.sectionCard}>
            <div style={styles.topPills}>
              <span style={styles.bluePill}>UstaGoo</span>
              <span style={styles.greenPill}>Mijoz profili</span>
            </div>
            <h1 style={styles.pageTitle}>{t('Mijoz ma’lumotlari', 'Данные клиента')}</h1>
            <p style={styles.muted}>
              {t(
                'Usta kelishi va bog‘lanishi uchun ism-familiya, telefon va manzilingizni kiriting.',
                'Введите имя, телефон и адрес для приезда мастера и связи с ним.'
              )}
            </p>
          </div>

          <div style={styles.sectionCard}>
            <label style={styles.fieldLabel}>
              {t('Ism-familiya', 'Имя и фамилия')}
              <input
                type="text"
                placeholder="Ali Valiyev"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                style={styles.input}
                required
              />
            </label>
            <label style={styles.fieldLabel}>
              {t('Telefon raqami', 'Номер телефона')}
              <div style={styles.inputWithIcon}>
                <Phone size={15} color="#a8b5c3" />
                <input
                  type="tel"
                  placeholder="+998 90 123 45 67"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={styles.bareInput}
                  required
                />
              </div>
            </label>
            <label style={styles.fieldLabel}>
              {t('Manzil (lokatsiya / tuman, ko‘cha)', 'Адрес (район, улица)')}
              <input
                type="text"
                placeholder="Chilonzor tumani, 9-kvartal"
                value={clientLocation}
                onChange={(e) => setClientLocation(e.target.value)}
                style={styles.input}
                required
              />
            </label>
            <label style={styles.fieldLabel}>
              {t('Uy / xonadon raqami', 'Номер дома / квартиры')}
              <input
                type="text"
                placeholder="12-uy, 45-xonadon"
                value={houseNumber}
                onChange={(e) => setHouseNumber(e.target.value)}
                style={styles.input}
                required
              />
            </label>
          </div>

          {error && <div style={styles.errorBox}>{error}</div>}

          <button type="submit" style={styles.submitBtn}>
            <CheckCircle2 size={18} /> {t('Tasdiqlash va kirish', 'Подтвердить и войти')}
          </button>
          <button type="button" onClick={() => setStep('select')} style={styles.backBtn}>
            Orqaga
          </button>
        </form>
      </div>
    );
  }

  if (step === 'master') {
    return (
      <div className={isDesktopTelegram ? 'roleDesktopForm' : ''} style={styles.page}>
        <form onSubmit={handleMasterSubmit} style={styles.stack}>
          <div style={styles.sectionCard}>
            <div style={styles.topPills}>
              <span style={styles.bluePill}>UstaGoo</span>
              <span style={styles.greenPill}>Usta profili</span>
            </div>
            <h1 style={styles.pageTitle}>{t('Pasport va bank kartasi', 'Паспорт и банковская карта')}</h1>
            <p style={styles.muted}>
              {t(
                'Buyurtma pullari kartangizga tushishi va shaxsingiz tasdiqlanishi uchun ma’lumotlarni kiriting.',
                'Введите данные для подтверждения личности и получения оплаты на вашу карту.'
              )}
            </p>
          </div>

          <div style={styles.sectionCard}>
            <div style={styles.cardHeader}>
              <Shield size={16} color="#2563eb" />
              <strong>{t('Shaxsiy ma’lumotlar', 'Личные данные')}</strong>
            </div>
            <label style={styles.fieldLabel}>
              {t('To‘liq ism-familiya', 'Полное имя и фамилия')}
              <input
                type="text"
                placeholder="Jasur Karimov"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                style={styles.input}
                required
              />
            </label>
            <label style={styles.fieldLabel}>
              {t('Telefon raqami', 'Номер телефона')}
              <div style={styles.inputWithIcon}>
                <Phone size={15} color="#a8b5c3" />
                <input
                  type="tel"
                  placeholder="+998 90 412 88 15"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={styles.bareInput}
                  required
                />
              </div>
            </label>
            <label style={styles.fieldLabel}>
              {t('Ish turi', 'Тип работы')}
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                style={styles.input}
              >
                <option value="usta">{t('Usta ishi', 'Работа мастера')}</option>
                <option value="kunlik">{t('Kunlik ishchi', 'Ежедневный работник')}</option>
                <option value="ikkalasi">{t('Ikkalasi', 'Оба вида')}</option>
              </select>
            </label>
            {workMode !== 'kunlik' && (
            <label style={styles.fieldLabel}>
              {t('Ish yo‘nalishi', 'Направление работы')}
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={styles.input}
                required
              >
                <option value="">{t('Yo‘nalishni tanlang', 'Выберите направление')}</option>
                {MASTER_CATEGORIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            )}
            {workMode !== 'usta' && (
            <label style={styles.fieldLabel}>
              {t('Kunlik ish turi', 'Тип ежедневной работы')}
              <select
                value={dailyCategory}
                onChange={(e) => setDailyCategory(e.target.value)}
                style={styles.input}
                required
              >
                <option value="">{t('Kunlik ishni tanlang', 'Выберите тип работы')}</option>
                {DAILY_CATEGORIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            )}
            <label style={styles.fieldLabel}>
              {t('Qanday ustalik bilan ishlaysiz', 'Какими навыками вы владеете')}
              <textarea
                placeholder="Masalan: suv quvurlarini almashtirish, oqava va isitgich tizimlarini o’rnatish"
                value={masterSkill}
                onChange={(e) => setMasterSkill(e.target.value)}
                style={{ ...styles.input, minHeight: 72, resize: 'vertical' }}
                required
              />
              <span style={styles.hint}>{t('Mijozga bajara oladigan ishlaringizni yozing.', 'Опишите работы, которые вы можете выполнять для клиента.')}</span>
            </label>
            <label style={styles.fieldLabel}>
              {t('Pasport seriyasi va raqami', 'Серия и номер паспорта')}
              <input
                type="text"
                placeholder="AE 123456"
                value={passportId}
                onChange={(e) => setPassportId(e.target.value.toUpperCase())}
                style={styles.input}
                required
              />
              <span style={styles.hint}>Masalan: AE 123456</span>
            </label>
            <label style={styles.fieldLabel}>
              {t('Ustaning o‘z rasmi', 'Личное фото мастера')}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => setPhotoUrl(String(reader.result || ''));
                  reader.readAsDataURL(file);
                }}
                style={styles.input}
                required
              />
            </label>
          </div>

          <div style={styles.sectionCard}>
            <div style={styles.cardHeaderBetween}>
              <span style={styles.cardHeader}>
                <CreditCard size={16} color="#059669" />
                <strong>Ustaning bank kartasi</strong>
              </span>
              <span style={styles.tag}>Uzcard / Humo</span>
            </div>

            <div style={styles.bankCard}>
              <div style={styles.bankTop}>
                <span style={{ fontSize: 12, opacity: 0.9 }}>To‘lov kartasi</span>
                <span style={styles.uzcardBadge}>UZCARD</span>
              </div>
              <div style={styles.bankNumber}>
                {cardNumber ? formatCardNumber(cardNumber) : '8600 •••• •••• ••••'}
              </div>
              <div style={styles.bankBottom}>
                <div>
                  <div style={{ fontSize: 10, opacity: 0.8 }}>Karta egasi</div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>
                    {(cardOwner || fullName || 'ISM FAMILIYA').toUpperCase()}
                  </div>
                </div>
              </div>
            </div>

            <label style={styles.fieldLabel}>
              Karta raqami
              <input
                type="text"
                placeholder="8600 4921 1045 3014"
                maxLength={19}
                value={formatCardNumber(cardNumber)}
                onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, '').slice(0, 16))}
                style={styles.input}
                required
              />
            </label>

            <label style={styles.fieldLabel}>
              Karta egasi
              <input
                type="text"
                placeholder="JASUR KARIMOV"
                value={cardOwner}
                onChange={(e) => setCardOwner(e.target.value.toUpperCase())}
                style={styles.input}
                required
              />
            </label>

            <div style={styles.infoBox}>
              Mijoz buyurtma berib to‘lov qilgach, chekni botga yuklaydi va mablag‘ to‘g‘ridan-to‘g‘ri ushbu kartangizga tushadi.
            </div>
          </div>

          {error && <div style={styles.errorBox}>{error}</div>}

          <button type="submit" style={styles.submitBtn}>
            <CheckCircle2 size={18} /> Tasdiqlash va kartani saqlash
          </button>
          <button type="button" onClick={() => setStep('select')} style={styles.backBtn}>
            Orqaga
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className={`roleSelectScreen${isDesktopTelegram ? ' roleSelectDesktop' : ''}`}>
      {isDesktopTelegram && (
        <button
          type="button"
          className="roleFullscreenButton"
          onClick={() => {
            const tg = window.Telegram?.WebApp;
            if (typeof tg?.requestFullscreen === 'function') {
              tg.requestFullscreen();
            }
          }}
          title="Telegram oynasini to‘liq ekranga kattalashtirish"
        >
          <Maximize2 size={18} />
          <span>To‘liq ekran</span>
        </button>
      )}
      <div className="roleAtmosphere roleAtmosphereBlue" />
      <div className="roleAtmosphere roleAtmosphereOrange" />
      <main className="roleSelectContent">
        <div className="roleSelectLogoFrame">
          <img
            className="roleSelectLogo"
            src="./ustagoo-logo.png?v=2"
            alt="UstaGoo — ustalar sizning xizmatingizda"
          />
        </div>
        <h1 className="roleSelectTitle">
          {t('Assalomu alaykum', 'Здравствуйте')}{tgUser?.first_name ? `, ${tgUser.first_name}` : ''}!
        </h1>
        <p className="roleSelectSubtitle">
          {t(
            'Uy ustasi yoki kunlik ishchi topish, zakalat to‘lash va buyurtmalarni boshqarish uchun rolingizni tanlang.',
            'Выберите роль для поиска мастера или ежедневного работника, оплаты и управления заказами.'
          )}
        </p>

        <div className="roleOptions">
          <button
            type="button"
            onClick={() => {
              setError('');
              setStep('client');
            }}
            className="roleOption roleOptionClient"
          >
            <span className="roleOptionCopy">
              <span className="roleOptionHeading">
                <UserCheck size={28} />
                <span>{t('Men mijozman', 'Я клиент')}</span>
              </span>
              <span className="roleOptionDescription">
                {t(
                  'Usta toping, buyurtma bering va ishlarni kuzatib boring.',
                  'Найдите мастера, оформите заказ и следите за работой.'
                )}
              </span>
              <span className="roleOptionAction">
                {t('Xizmatlardan foydalanish', 'Найти мастера')}
                <ArrowRight size={18} />
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setError('');
              setStep('master');
            }}
            className="roleOption roleOptionMaster"
          >
            <span className="roleOptionCopy">
              <span className="roleOptionHeading">
                <Hammer size={28} />
                <span>{t('Men ustaman', 'Я мастер')}</span>
              </span>
              <span className="roleOptionDescription">
                {t(
                  'Xizmatlaringizni taklif qiling, buyurtmalar qabul qiling va daromad oling.',
                  'Предлагайте услуги, принимайте заказы и зарабатывайте.'
                )}
              </span>
              <span className="roleOptionAction">
                {t('Ish boshlash va daromad olish', 'Начать работать')}
                <ArrowRight size={18} />
              </span>
            </span>
          </button>
        </div>

        <p className="roleSelectHint">
          {t(
            'Istalgan vaqtda profil orqali rolni o‘zgartirish mumkin',
            'Вы можете изменить роль в профиле в любое время'
          )}
        </p>
        <footer className="roleSelectFooter">
          <span>{t('Yordam kerakmi?', 'Нужна помощь?')}</span>
          <span aria-hidden="true">•</span>
          <span>{lang === 'ru' ? 'Русский' : 'O‘zbekcha'}</span>
        </footer>
      </main>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#182535',
    color: '#f8fafc',
    padding: 14,
  },
  stack: {
    maxWidth: 440,
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  sectionCard: {
    background: '#213247',
    borderRadius: 16,
    padding: 16,
    border: '1px solid #34495f',
    color: '#f8fafc',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  topPills: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  bluePill: {
    background: '#2563eb',
    color: '#fff',
    fontSize: 12,
    fontWeight: 700,
    padding: '4px 10px',
    borderRadius: 999,
  },
  greenPill: {
    background: '#123b38',
    color: '#6ee7b7',
    fontSize: 12,
    fontWeight: 600,
    padding: '4px 10px',
    borderRadius: 999,
  },
  pageTitle: { fontSize: 19, fontWeight: 800 },
  muted: { fontSize: 13, color: '#a8b5c3', lineHeight: 1.45 },
  cardHeader: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 },
  cardHeaderBetween: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  tag: {
    fontSize: 11,
    fontWeight: 600,
    color: '#6ee7b7',
    background: '#123b38',
    padding: '3px 8px',
    borderRadius: 999,
  },
  fieldLabel: { display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 600 },
  hint: { fontSize: 11, color: '#a8b5c3', fontWeight: 400 },
  input: {
    padding: '10px 12px',
    borderRadius: 10,
    border: '1px solid #40556b',
    background: '#26394c',
    color: '#f8fafc',
    fontSize: 14,
    width: '100%',
  },
  inputWithIcon: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '0 12px',
    borderRadius: 10,
    border: '1px solid #40556b',
    background: '#26394c',
  },
  bareInput: {
    border: 'none',
    outline: 'none',
    padding: '10px 0',
    fontSize: 14,
    width: '100%',
    background: 'transparent',
    color: '#f8fafc',
  },
  bankCard: {
    background: 'linear-gradient(135deg, #065f46 0%, #059669 100%)',
    color: '#fff',
    borderRadius: 14,
    padding: 16,
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
  },
  bankTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  uzcardBadge: {
    fontSize: 11,
    fontWeight: 800,
    background: 'rgba(255,255,255,0.2)',
    padding: '3px 8px',
    borderRadius: 6,
  },
  bankNumber: { fontSize: 18, fontWeight: 700, letterSpacing: 1.2 },
  bankBottom: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' },
  twoCols: { display: 'flex', gap: 10 },
  infoBox: {
    background: '#123b38',
    color: '#a7f3d0',
    borderRadius: 10,
    padding: 10,
    fontSize: 12,
    lineHeight: 1.4,
  },
  errorBox: { color: '#dc2626', fontSize: 13, textAlign: 'center', fontWeight: 600 },
  submitBtn: {
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    borderRadius: 12,
    padding: '13px 16px',
    fontSize: 15,
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    cursor: 'pointer',
  },
  backBtn: {
    background: 'none',
    border: 'none',
    color: '#a8b5c3',
    fontSize: 13,
    padding: 6,
    cursor: 'pointer',
  },
};
