import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  ClipboardList,
  HardHat,
  HelpCircle,
  ShieldCheck,
  Star,
  User,
  Users,
} from 'lucide-react';
import {
  DAILY_CATEGORIES,
  DAILY_WORKERS,
  MASTER_CATEGORIES,
  MASTER_WORKS,
  MASTERS,
  RULES_SECTIONS,
  UPCOMING_CATEGORIES,
} from './data/mockData';
import {
  calculateCancelRefund,
  calculateMasterCommission,
  formatSum,
} from './utils/calculations';
import RoleSelectScreen from './components/RoleSelectScreen';
import OrderModal from './components/OrderModal';

const TABS = [
  { id: 'masters', label: 'Ustalar', icon: Users },
  { id: 'works', label: 'Ishlar', icon: Briefcase },
  { id: 'orders', label: 'Buyurtmalar', icon: ClipboardList },
  { id: 'rules', label: 'Qoidalar', icon: ShieldCheck },
  { id: 'profile', label: 'Profil', icon: User },
];

export default function App() {
  const [tgUser, setTgUser] = useState(null);
  const [showSplash, setShowSplash] = useState(true);
  const [role, setRole] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ustagoo_session') || '{}').role || null;
    } catch {
      return null;
    }
  });
  const [userProfile, setUserProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ustagoo_session') || '{}').profile || null;
    } catch {
      return null;
    }
  });
  const [lang, setLang] = useState('uz');
  const [masterWorkMode, setMasterWorkMode] = useState('usta'); // 'usta' | 'kunlik' | 'ikkalasi'
  const [activeTab, setActiveTab] = useState('masters');
  const [providerMode, setProviderMode] = useState('master'); // 'master' | 'daily'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [orderTarget, setOrderTarget] = useState(null);
  const [orders, setOrders] = useState([]);
  const [masterWorking, setMasterWorking] = useState(true);
  const [passportId, setPassportId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardOwner, setCardOwner] = useState('');
  const [savedCardLast4, setSavedCardLast4] = useState('');
  const [masterVerified, setMasterVerified] = useState(false);
  const [roleReason, setRoleReason] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
      if (tg.initDataUnsafe?.user) {
        setTgUser(tg.initDataUnsafe.user);
      }
    }
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  if (showSplash) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: '#163254',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
        }}
      >
        <div
          className="splash-logo"
          style={{
            width: 112,
            height: 112,
            borderRadius: '50%',
            background: '#f58a1f',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg width="58" height="58" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
        </div>
        <div className="splash-text" style={{ fontSize: 34, fontWeight: 800, letterSpacing: -0.5 }}>
          <span style={{ color: '#ffffff' }}>Usta</span>
          <span style={{ color: '#f58a1f' }}>Goo</span>
        </div>
      </div>
    );
  }

  if (!role) {
    return (
      <RoleSelectScreen
        tgUser={tgUser}
        onSelectRole={(selectedRole, info) => {
          setRole(selectedRole);
          setUserProfile(info || null);
          localStorage.setItem(
            'ustagoo_session',
            JSON.stringify({ role: selectedRole, profile: info || null })
          );
          if (selectedRole === 'master' && info) {
            setPassportId(info.passportId || '');
            setCardOwner(info.cardOwner || '');
            setSavedCardLast4(info.cardLast4 || '');
            setMasterVerified(true);
          }
        }}
      />
    );
  }

  const activeOrdersCount = orders.filter((o) => o.status === 'active').length;

  const filteredMasters =
    selectedCategory === 'all'
      ? MASTERS
      : MASTERS.filter((m) => m.category === selectedCategory);

  const filteredDaily =
    selectedCategory === 'all'
      ? DAILY_WORKERS
      : DAILY_WORKERS.filter((w) => w.category === selectedCategory);

  const handleConfirmOrder = (newOrder) => {
    setOrders((prev) => [newOrder, ...prev]);
    setOrderTarget(null);
    setActiveTab('orders');
    showToast(`Buyurtma (${newOrder.id}) yaratildi! Zakalat to‘landi.`);
  };

  const handleCompleteOrder = (orderId, ratingValue) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: 'completed', rating: ratingValue } : o
      )
    );
    showToast('Ish yakunlandi, qolgan 60% to‘landi va baho saqlandi.');
  };

  const handleCancelOrder = (orderId) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    const { refund, fee } = calculateCancelRefund(target.zakalat, false);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, status: 'cancelled', refund, fee } : o
      )
    );
    showToast(
      `Buyurtma bekor qilindi. 7% (${formatSum(fee)}) ushlandi, ${formatSum(refund)} qaytarildi.`
    );
  };

  const handleSwitchRole = () => {
    if (activeOrdersCount > 0) {
      showToast('Aktiv buyurtma borligi sababli rolni o‘zgartirish bloklangan.');
      return;
    }
    if (!roleReason.trim()) {
      showToast('Rolni o‘zgartirish sababini kiriting.');
      return;
    }
    setRole((prev) => (prev === 'client' ? 'master' : 'client'));
    setRoleReason('');
    showToast('Rol muvaffaqiyatli o‘zgartirildi.');
  };

  return (
    <div style={styles.app}>
      <header style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            style={styles.avatarCircle}
            title="Profil"
          >
            {userProfile?.photoUrl ? (
              <img
                src={userProfile.photoUrl}
                alt="Profil"
                style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
              />
            ) : (
              'M'
            )}
          </button>
          <span style={styles.brand}>UstaGoo</span>
          <span style={styles.rolePill}>
            {role === 'client' ? (lang === 'ru' ? 'Клиент' : 'Mijoz') : (lang === 'ru' ? 'Мастер' : 'Usta')}
          </span>
        </div>
        <a
          href="https://t.me/UstaGooSupport_bot"
          target="_blank"
          rel="noreferrer"
          style={styles.helpBtn}
        >
          <HelpCircle size={16} /> Yordam
        </a>
      </header>

      {toast && <div style={styles.toast}>{toast}</div>}

      <main style={styles.main}>
        {activeTab === 'masters' && (
          <section>
            <div style={styles.segment}>
              <button
                type="button"
                onClick={() => {
                  setProviderMode('master');
                  setSelectedCategory('all');
                }}
                style={{
                  ...styles.segBtn,
                  ...(providerMode === 'master' ? styles.segActive : {}),
                }}
              >
                Ustalar
              </button>
              <button
                type="button"
                onClick={() => {
                  setProviderMode('daily');
                  setSelectedCategory('all');
                }}
                style={{
                  ...styles.segBtn,
                  ...(providerMode === 'daily' ? styles.segActive : {}),
                }}
              >
                Kunlik ishchilar
              </button>
            </div>

            <div style={styles.chips}>
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                style={{
                  ...styles.chip,
                  ...(selectedCategory === 'all' ? styles.chipActive : {}),
                }}
              >
                Barchasi
              </button>
              {(providerMode === 'master' ? MASTER_CATEGORIES : DAILY_CATEGORIES).map(
                (cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    style={{
                      ...styles.chip,
                      ...(selectedCategory === cat.id ? styles.chipActive : {}),
                    }}
                  >
                    {cat.name}
                  </button>
                )
              )}
            </div>

            <div style={styles.list}>
              {providerMode === 'master'
                ? filteredMasters.map((m) => (
                    <div key={m.id} style={styles.card}>
                      <div style={styles.cardTop}>
                        <div>
                          <div style={styles.nameRow}>
                            <strong>{m.fullName}</strong>
                            {m.verified && (
                              <span style={styles.verifiedBadge}>
                                <CheckCircle2 size={13} /> Tasdiqlangan
                              </span>
                            )}
                            {m.isNew && <span style={styles.newBadge}>Yangi</span>}
                          </div>
                          <p style={styles.muted}>
                            {m.categoryName} · {m.experienceYears} yil tajriba ·{' '}
                            {m.completedOrders} ta buyurtma
                          </p>
                        </div>
                        <div style={styles.ratingBox}>
                          <Star size={14} fill="#f59e0b" color="#f59e0b" />
                          <span>{m.rating}/10</span>
                        </div>
                      </div>

                      <div style={styles.cardBottom}>
                        <div>
                          <span style={styles.price}>{formatSum(m.m2Price)}</span>
                          <span style={styles.muted}> / m²</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setOrderTarget(m)}
                          style={styles.primaryBtn}
                        >
                          Buyurtma berish
                        </button>
                      </div>
                    </div>
                  ))
                : filteredDaily.map((w) => (
                    <div key={w.id} style={styles.card}>
                      <div style={styles.cardTop}>
                        <div>
                          <div style={styles.nameRow}>
                            <strong>{w.fullName}</strong>
                            <span style={styles.verifiedBadge}>
                              <CheckCircle2 size={13} /> Tasdiqlangan
                            </span>
                          </div>
                          <p style={styles.muted}>
                            {w.categoryName} · {w.completedOrders} ta ish
                          </p>
                        </div>
                        <div style={styles.ratingBox}>
                          <Star size={14} fill="#f59e0b" color="#f59e0b" />
                          <span>{w.rating}/10</span>
                        </div>
                      </div>
                      <div style={styles.cardBottom}>
                        <div>
                          <span style={styles.price}>{formatSum(w.dailyPrice)}</span>
                          <span style={styles.muted}> / kun</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setOrderTarget(w)}
                          style={styles.primaryBtn}
                        >
                          Ishchi chaqirish
                        </button>
                      </div>
                    </div>
                  ))}
            </div>

            {providerMode === 'master' && (
              <div style={styles.upcomingBox}>
                <strong>Tez kunda qo‘shiladigan yo‘nalishlar:</strong>
                <p style={styles.muted}>{UPCOMING_CATEGORIES.join(' · ')}</p>
              </div>
            )}
          </section>
        )}

        {activeTab === 'works' && (
          <section style={styles.list}>
            <h2 style={styles.sectionTitle}>Ustalar bajargan ishlar</h2>
            {MASTER_WORKS.map((work) => (
              <div key={work.id} style={styles.card}>
                <div style={styles.workBanner}>
                  <HardHat size={20} color="#2563eb" />
                  <span>{work.categoryName} · {work.area}</span>
                </div>
                <h3 style={{ fontSize: 15, marginBottom: 4 }}>{work.title}</h3>
                <p style={styles.muted}>Usta: {work.masterName}</p>
                <p style={{ fontSize: 13, marginTop: 8 }}>“{work.review}”</p>
                <div style={{ marginTop: 8, fontSize: 13, fontWeight: 600, color: '#d97706' }}>
                  Baho: {work.rating}/10
                </div>
              </div>
            ))}
          </section>
        )}

        {activeTab === 'orders' && (
          <section style={styles.list}>
            <h2 style={styles.sectionTitle}>
              Buyurtmalar ({orders.length})
            </h2>
            {orders.length === 0 ? (
              <div style={styles.emptyBox}>
                Hozircha buyurtmalar yo‘q. “Ustalar” bo‘limidan usta tanlab buyurtma bering.
              </div>
            ) : (
              orders.map((ord) => {
                const comm = calculateMasterCommission(ord.totalPrice);
                return (
                  <div key={ord.id} style={styles.card}>
                    <div style={styles.cardTop}>
                      <div>
                        <strong>{ord.providerName}</strong>
                        <p style={styles.muted}>
                          {ord.categoryName} · {ord.volume} {ord.unit}
                        </p>
                      </div>
                      <span style={styles.statusBadge(ord.status)}>
                        {ord.status === 'active'
                          ? 'Aktiv'
                          : ord.status === 'completed'
                          ? 'Bajarildi'
                          : 'Bekor qilindi'}
                      </span>
                    </div>

                    <div style={{ fontSize: 13, marginTop: 8, color: '#374151' }}>
                      <div>Manzil: {ord.address}</div>
                      <div>Kelish sanasi: {ord.arrivalDate}</div>
                      <div>
                        Zakalat (40%): <strong>{formatSum(ord.zakalat)}</strong> ({ord.paymentMethod})
                      </div>
                      <div>Chek: {ord.receiptName}</div>
                      {ord.receiptName && ord.receiptName !== 'Chek yuklanmadi' && (
                        <>
                          <div style={{ color: '#2563eb', fontWeight: 600, marginTop: 4 }}>
                            Usta telefoni: +998 90 412 88 15
                          </div>
                          <div style={{ fontSize: 11, color: '#059669' }}>
                            Hisobot va chek @UstaGooHisobot ga yuborildi
                          </div>
                        </>
                      )}
                      {role === 'master' && (
                        <div style={{ color: '#059669', marginTop: 4 }}>
                          Kartangizga (**** {savedCardLast4 || ord.masterCardLast4}) tushadigan sof:{' '}
                          {formatSum(comm.net)} (Komissiya {comm.ratePercent}%: {formatSum(comm.commission)})
                        </div>
                      )}
                    </div>

                    {ord.status === 'active' && (
                      <div style={styles.actionRow}>
                        <button
                          type="button"
                          onClick={() => handleCompleteOrder(ord.id, 10)}
                          style={styles.successBtn}
                        >
                          Ish tugadi (60% to‘lash)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(ord.id)}
                          style={styles.dangerBtn}
                        >
                          Bekor qilish (7%)
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </section>
        )}

        {activeTab === 'rules' && (
          <section style={styles.list}>
            <h2 style={styles.sectionTitle}>Qonun va qoidalar</h2>
            {RULES_SECTIONS.map((sec) => (
              <div key={sec.title} style={styles.card}>
                <h3 style={{ fontSize: 15, marginBottom: 8 }}>{sec.title}</h3>
                <ul style={styles.ruleList}>
                  {sec.items.map((item) => (
                    <li key={item} style={styles.ruleItem}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}

        {activeTab === 'profile' && (
          <section style={styles.list}>
            <div style={styles.card}>
              <h2 style={styles.sectionTitle}>
                {tgUser?.first_name || 'Foydalanuvchi'} ({role === 'client' ? 'Mijoz' : 'Usta'})
              </h2>
              <p style={styles.muted}>
                Telegram ID: {tgUser?.id || 'Brauzer ko‘rinishi'}
              </p>

              {role === 'master' && (
                <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setMasterWorking((v) => !v)}
                    style={{
                      ...styles.primaryBtn,
                      background: masterWorking ? '#059669' : '#dc2626',
                    }}
                  >
                    {masterWorking ? 'Holat: Ishlayapman' : 'Holat: Ishlamayman (tanaffus)'}
                  </button>
                  <div style={styles.muted}>
                    Tez javob shabloni: “Assalomu alaykum! Buyurtmangizni qabul qildim.”
                  </div>
                </div>
              )}
            </div>

            {role === 'master' && (
              <div style={styles.card}>
                <h3 style={{ fontSize: 15, marginBottom: 8 }}>
                  Shaxsni tasdiqlash va karta bog‘lash
                </h3>
                <p style={styles.muted}>
                  Pasport (masalan: AE123456) va o‘z nomingizdagi kartani kiriting. Karta raqami saqlanmaydi, faqat oxirgi 4 raqam ko‘rsatiladi.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
                  <input
                    type="text"
                    placeholder="Pasport seriya va raqami (AE123456)"
                    value={passportId}
                    onChange={(e) => setPassportId(e.target.value.toUpperCase())}
                    style={styles.input}
                  />
                  <input
                    type="text"
                    placeholder="Karta egasi F.I.Sh."
                    value={cardOwner}
                    onChange={(e) => setCardOwner(e.target.value)}
                    style={styles.input}
                  />
                  <input
                    type="text"
                    placeholder="Karta raqami (16 ta raqam)"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, '').slice(0, 16))}
                    style={styles.input}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!/^[A-Z]{2}\d{6,7}$/.test(passportId.trim())) {
                        showToast('Pasport formati noto‘g‘ri (masalan: AE123456).');
                        return;
                      }
                      if (cardNumber.length < 16 || !cardOwner.trim()) {
                        showToast('16 xonali karta raqami va karta egasini kiriting.');
                        return;
                      }
                      setSavedCardLast4(cardNumber.slice(-4));
                      setMasterVerified(true);
                      setCardNumber('');
                      showToast(`Tasdiqlandi! Karta (**** ${cardNumber.slice(-4)}) bog‘landi.`);
                    }}
                    style={styles.primaryBtn}
                  >
                    {masterVerified
                      ? `Tasdiqlangan (**** ${savedCardLast4})`
                      : 'Tasdiqlash va kartani saqlash'}
                  </button>
                </div>
              </div>
            )}

            {role === 'master' && (
              <div style={styles.card}>
                <h3 style={{ fontSize: 15, marginBottom: 8 }}>Ish yo‘nalishi tanlovi</h3>
                <div style={styles.segment}>
                  {[
                    { id: 'usta', label: 'Usta ishi' },
                    { id: 'kunlik', label: 'Kunlik ish' },
                    { id: 'ikkalasi', label: 'Ikkalasi' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMasterWorkMode(m.id);
                        showToast(`Tanlandi: ${m.label}`);
                      }}
                      style={{
                        ...styles.segBtn,
                        ...(masterWorkMode === m.id ? styles.segActive : {}),
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={styles.card}>
              <h3 style={{ fontSize: 15, marginBottom: 8 }}>
                {lang === 'ru' ? 'Язык / Til' : 'Til / Язык'}
              </h3>
              <div style={styles.segment}>
                <button
                  type="button"
                  onClick={() => setLang('uz')}
                  style={{ ...styles.segBtn, ...(lang === 'uz' ? styles.segActive : {}) }}
                >
                  O‘zbekcha
                </button>
                <button
                  type="button"
                  onClick={() => setLang('ru')}
                  style={{ ...styles.segBtn, ...(lang === 'ru' ? styles.segActive : {}) }}
                >
                  Русский
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem('ustagoo_session');
                  setRole(null);
                  setUserProfile(null);
                }}
                style={{ ...styles.dangerBtn, width: '100%', marginTop: 10 }}
              >
                {lang === 'ru' ? 'Выйти (Chiqish)' : 'Chiqish'}
              </button>
            </div>

            <div style={styles.card}>
              <h3 style={{ fontSize: 15, marginBottom: 8 }}>Rolni o‘zgartirish</h3>
              <p style={styles.muted}>
                Aktiv buyurtma bo‘lsa rol o‘zgartirilmaydi. Sababni kiriting:
              </p>
              <input
                type="text"
                placeholder="Sabab (masalan: Usta sifatida ishlamoqchiman)"
                value={roleReason}
                onChange={(e) => setRoleReason(e.target.value)}
                style={{ ...styles.input, marginTop: 8, width: '100%' }}
              />
              <button
                type="button"
                onClick={handleSwitchRole}
                style={{ ...styles.primaryBtn, marginTop: 10, width: '100%' }}
              >
                {role === 'client' ? 'Usta roliga o‘tish' : 'Mijoz roliga o‘tish'}
              </button>
            </div>
          </section>
        )}
      </main>

      <nav style={styles.nav}>
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                ...styles.navBtn,
                color: active ? '#2563eb' : '#6b7280',
              }}
            >
              <Icon size={20} />
              <span style={{ fontSize: 11, fontWeight: active ? 700 : 500 }}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {orderTarget && (
        <OrderModal
          target={orderTarget}
          mode={providerMode}
          onClose={() => setOrderTarget(null)}
          onConfirm={handleConfirmOrder}
        />
      )}
    </div>
  );
}

const styles = {
  app: {
    maxWidth: 480,
    margin: '0 auto',
    minHeight: '100vh',
    background: '#f4f6f9',
    paddingBottom: 76,
  },
  header: {
    position: 'sticky',
    top: 0,
    zIndex: 20,
    background: '#fff',
    borderBottom: '1px solid #e5e7eb',
    padding: '12px 16px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: { fontSize: 18, fontWeight: 800, color: '#2563eb', marginRight: 4 },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: '50%',
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    fontWeight: 800,
    fontSize: 15,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    padding: 0,
  },
  rolePill: {
    fontSize: 12,
    fontWeight: 600,
    background: '#eff6ff',
    color: '#1d4ed8',
    padding: '3px 8px',
    borderRadius: 999,
  },
  helpBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    fontSize: 13,
    fontWeight: 600,
    color: '#374151',
    textDecoration: 'none',
    background: '#f3f4f6',
    padding: '6px 10px',
    borderRadius: 999,
  },
  toast: {
    position: 'fixed',
    top: 60,
    left: '50%',
    transform: 'translateX(-50%)',
    background: '#111827',
    color: '#fff',
    padding: '10px 16px',
    borderRadius: 12,
    fontSize: 13,
    zIndex: 60,
    maxWidth: '90%',
    textAlign: 'center',
  },
  main: { padding: 14 },
  segment: {
    display: 'flex',
    background: '#e5e7eb',
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
  },
  segBtn: {
    flex: 1,
    padding: '8px 10px',
    border: 'none',
    borderRadius: 9,
    background: 'transparent',
    fontWeight: 600,
    fontSize: 13,
    cursor: 'pointer',
  },
  segActive: { background: '#fff', color: '#2563eb', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' },
  chips: {
    display: 'flex',
    gap: 8,
    overflowX: 'auto',
    paddingBottom: 10,
    marginBottom: 6,
  },
  chip: {
    whiteSpace: 'nowrap',
    padding: '6px 12px',
    borderRadius: 999,
    border: '1px solid #d1d5db',
    background: '#fff',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
  },
  chipActive: { background: '#2563eb', color: '#fff', borderColor: '#2563eb' },
  list: { display: 'flex', flexDirection: 'column', gap: 12 },
  card: {
    background: '#fff',
    borderRadius: 14,
    padding: 14,
    border: '1px solid #e5e7eb',
  },
  cardTop: { display: 'flex', justifyContent: 'space-between', gap: 8 },
  nameRow: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  verifiedBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 3,
    fontSize: 11,
    fontWeight: 600,
    color: '#059669',
    background: '#ecfdf5',
    padding: '2px 6px',
    borderRadius: 999,
  },
  newBadge: {
    fontSize: 11,
    fontWeight: 600,
    color: '#d97706',
    background: '#fef3c7',
    padding: '2px 6px',
    borderRadius: 999,
  },
  ratingBox: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    fontWeight: 700,
    fontSize: 13,
    height: 'fit-content',
  },
  muted: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  cardBottom: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTop: '1px solid #f3f4f6',
  },
  price: { fontSize: 15, fontWeight: 700 },
  primaryBtn: {
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    borderRadius: 10,
    padding: '8px 14px',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
  },
  upcomingBox: {
    marginTop: 14,
    background: '#fff',
    padding: 12,
    borderRadius: 12,
    fontSize: 12,
    border: '1px dashed #d1d5db',
  },
  sectionTitle: { fontSize: 17, fontWeight: 700, marginBottom: 4 },
  workBanner: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 12,
    fontWeight: 600,
    color: '#2563eb',
    background: '#eff6ff',
    padding: '4px 10px',
    borderRadius: 8,
    marginBottom: 8,
  },
  emptyBox: {
    background: '#fff',
    padding: 24,
    borderRadius: 14,
    textAlign: 'center',
    color: '#6b7280',
    fontSize: 14,
  },
  statusBadge: (status) => ({
    fontSize: 11,
    fontWeight: 700,
    padding: '3px 8px',
    borderRadius: 999,
    height: 'fit-content',
    background:
      status === 'active' ? '#eff6ff' : status === 'completed' ? '#ecfdf5' : '#fef2f2',
    color:
      status === 'active' ? '#2563eb' : status === 'completed' ? '#059669' : '#dc2626',
  }),
  actionRow: { display: 'flex', gap: 8, marginTop: 12 },
  successBtn: {
    flex: 1,
    background: '#059669',
    color: '#fff',
    border: 'none',
    borderRadius: 10,
    padding: '8px 10px',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
  },
  dangerBtn: {
    flex: 1,
    background: '#fef2f2',
    color: '#dc2626',
    border: '1px solid #fecaca',
    borderRadius: 10,
    padding: '8px 10px',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
  },
  ruleList: { paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 },
  ruleItem: { fontSize: 13, color: '#374151', lineHeight: 1.45 },
  input: {
    padding: '10px 12px',
    borderRadius: 10,
    border: '1px solid #d1d5db',
    fontSize: 13,
  },
  nav: {
    position: 'fixed',
    bottom: 0,
    left: '50%',
    transform: 'translateX(-50%)',
    width: '100%',
    maxWidth: 480,
    background: '#fff',
    borderTop: '1px solid #e5e7eb',
    display: 'flex',
    justifyContent: 'space-around',
    padding: '8px 4px',
    zIndex: 30,
  },
  navBtn: {
    background: 'none',
    border: 'none',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 3,
    cursor: 'pointer',
  },
};
