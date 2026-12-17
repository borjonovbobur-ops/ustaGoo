import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  ClipboardList,
  HardHat,
  HelpCircle,
  Heart,
  Maximize2,
  Bell,
  MapPin,
  ShieldCheck,
  Star,
  Trash2,
  User,
  Users,
  Search,
  ChevronDown,
  X,
  CreditCard,
  Phone,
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

function sortMasters(masters) {
  const categoryOrder = Object.fromEntries(
    MASTER_CATEGORIES.map((category, index) => [category.id, index])
  );

  return [...masters].sort((a, b) => {
    const categoryDiff =
      (categoryOrder[a.category] ?? 999) - (categoryOrder[b.category] ?? 999);
    if (categoryDiff !== 0) return categoryDiff;
    if (Boolean(a.isNew) !== Boolean(b.isNew)) return a.isNew ? -1 : 1;

    const orderDiff = (b.completedOrders || 0) - (a.completedOrders || 0);
    if (orderDiff !== 0) return orderDiff;

    const ratingDiff = (b.rating || 0) - (a.rating || 0);
    if (ratingDiff !== 0) return ratingDiff;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });
}

function mergeProviders(localProviders, sharedProviders) {
  const byId = new Map(
    [...(Array.isArray(localProviders) ? localProviders : []),
      ...(Array.isArray(sharedProviders) ? sharedProviders : [])].map((provider) => [
      provider.id,
      provider,
    ])
  );
  return [...byId.values()];
}

function getOrdersStorageKey(telegramId) {
  return `ustagoo_orders_${telegramId || 'guest'}`;
}

function getSessionStorageKey(telegramId) {
  return `ustagoo_session_${telegramId || 'guest'}`;
}

function getTelegramUser() {
  const telegramUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
  if (telegramUser?.id) return telegramUser;

  const initData = window.Telegram?.WebApp?.initData;
  if (typeof initData !== 'string' || !initData) return null;

  try {
    const user = JSON.parse(new URLSearchParams(initData).get('user') || '{}');
    return Number.isSafeInteger(Number(user.id)) ? { ...user, id: Number(user.id) } : null;
  } catch {
    return null;
  }
}

function getSharedApiUrl() {
  const apiUrl = (
    import.meta.env.VITE_API_URL ||
    window.USTAGOO_API_URL ||
    new URLSearchParams(window.location.search).get('api') ||
    localStorage.getItem('ustagoo_api_url') ||
    ''
  ).trim().replace(/\/$/, '');
  if (apiUrl) {
    try {
      localStorage.setItem('ustagoo_api_url', apiUrl);
    } catch {}
  }
  return apiUrl;
}

function CountUp({ value }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const target = Number(value) || 0;
    if (target === 0) {
      setDisplay(0);
      return;
    }
    let frame = 0;
    const steps = 18;
    const timer = setInterval(() => {
      frame += 1;
      setDisplay(Math.min(target, Math.round((target * frame) / steps)));
      if (frame >= steps) clearInterval(timer);
    }, 24);
    return () => clearInterval(timer);
  }, [value]);
  return <strong>{display}</strong>;
}

function RatingStars({ value = 0, size = 11, onRate }) {
  const score = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
  const stars = (
    <>
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          size={size}
          fill={index < score ? '#f59e0b' : 'none'}
          color={index < score ? '#f59e0b' : '#cbd5e1'}
        />
      ))}
    </>
  );
  if (onRate) {
    return (
      <button
        type="button"
        onClick={onRate}
        style={styles.ratingStarsButton}
        aria-label="Ustaga baho berish va izoh yozish"
      >
        {stars}
      </button>
    );
  }
  return (
    <span style={styles.ratingStars} aria-label={`${Number(value || 0).toFixed(1)} / 5`}>
      {stars}
    </span>
  );
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve('');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('Rasm hajmi 8 MB dan kichik bo‘lishi kerak.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Rasmni o‘qib bo‘lmadi.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('Rasm formati noto‘g‘ri.'));
      image.onload = () => {
        const maxWidth = 900;
        const scale = Math.min(1, maxWidth / image.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function WorkUploadForm({ workDraft, setWorkDraft, uploadWorkImage, saveMasterWork }) {
  return (
    <div style={styles.card}>
      <h3 style={styles.profileSectionTitle}>Ish rasmlarini qo‘shish</h3>
      <p style={styles.muted}>Ishning oldin va keyin holatidagi 2 ta rasmini yuklang.</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
        <input
          type="text"
          placeholder="Ish nomi (masalan: Vanna xonasini ta'mirlash)"
          value={workDraft.title}
          onChange={(event) =>
            setWorkDraft((prev) => ({ ...prev, title: event.target.value }))
          }
          style={styles.input}
        />
        <div style={styles.workUploadGrid}>
          {['before', 'after'].map((side) => (
            <label key={side} style={styles.workUploadBox}>
              {workDraft[side] ? (
                <img
                  src={workDraft[side]}
                  alt={side === 'before' ? 'Oldin' : 'Keyin'}
                  style={styles.workUploadPreview}
                />
              ) : (
                <>
                  <span style={{ fontSize: 22 }}>+</span>
                  <strong>{side === 'before' ? 'Oldin' : 'Keyin'}</strong>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(event) => uploadWorkImage(event, side)}
                style={{ display: 'none' }}
              />
            </label>
          ))}
        </div>
        <button type="button" onClick={saveMasterWork} style={styles.primaryBtn}>
          Ishni Ishlar bo‘limiga qo‘shish
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const telegramPlatform = String(window.Telegram?.WebApp?.platform || '').toLowerCase();
  const hasDesktopPointer =
    window.matchMedia?.('(pointer:fine)').matches &&
    Number(navigator.maxTouchPoints || 0) === 0;
  const isDesktopViewport =
    window.screen?.width >= 900 ||
    window.innerWidth >= 721 ||
    hasDesktopPointer ||
    ['tdesktop', 'macos', 'web', 'weba', 'webk'].includes(telegramPlatform);
  const [tgUser, setTgUser] = useState(
    () => getTelegramUser()
  );
  const [showSplash, setShowSplash] = useState(true);
  const [role, setRole] = useState(() => {
    try {
      const telegramId = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
      return JSON.parse(localStorage.getItem(getSessionStorageKey(telegramId)) || '{}').role || null;
    } catch {
      return null;
    }
  });
  const [userProfile, setUserProfile] = useState(() => {
    try {
      const telegramId = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
      return JSON.parse(localStorage.getItem(getSessionStorageKey(telegramId)) || '{}').profile || null;
    } catch {
      return null;
    }
  });
  const [masters, setMasters] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('ustagoo_masters') || '[]');
      return sortMasters([...MASTERS, ...(Array.isArray(saved) ? saved : [])]);
    } catch {
      return sortMasters(MASTERS);
    }
  });
  const [dailyWorkers, setDailyWorkers] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('ustagoo_daily_workers') || '[]');
      return [...DAILY_WORKERS, ...(Array.isArray(saved) ? saved : [])];
    } catch {
      return [...DAILY_WORKERS];
    }
  });
  const [lang, setLang] = useState(() => localStorage.getItem('ustagoo_lang') || 'uz');
  const [masterWorkMode, setMasterWorkMode] = useState(
    () => userProfile?.workMode || 'usta'
  );
  const [activeTab, setActiveTab] = useState('masters');
  const [providerMode, setProviderMode] = useState('master'); // 'master' | 'daily'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [orderTarget, setOrderTarget] = useState(null);
  const [orders, setOrders] = useState(() => {
    try {
      const telegramId = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
      return JSON.parse(localStorage.getItem(getOrdersStorageKey(telegramId)) || '[]');
    } catch {
      return [];
    }
  });
  const [ratingOrderId, setRatingOrderId] = useState(null);
  const [ratingDraft, setRatingDraft] = useState(0);
  const [reviewTextDraft, setReviewTextDraft] = useState('');
  const [masterWorking, setMasterWorking] = useState(true);
  const [passportId, setPassportId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardOwner, setCardOwner] = useState('');
  const [savedCardLast4, setSavedCardLast4] = useState('');
  const [masterVerified, setMasterVerified] = useState(false);
  const [roleReason, setRoleReason] = useState('');
  const [toast, setToast] = useState('');
  const [selectedMasterCategory, setSelectedMasterCategory] = useState(
    () => userProfile?.category || ''
  );
  const [selectedDailyCategory, setSelectedDailyCategory] = useState(
    () => userProfile?.dailyCategory || ''
  );
  const [profileDraft, setProfileDraft] = useState({
    fullName: userProfile?.fullName || tgUser?.first_name || '',
    phone: userProfile?.phone || '',
    masterSkill: userProfile?.masterSkill || '',
  });
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ustagoo_favorites') || '[]');
    } catch {
      return [];
    }
  });
  const [savedAddresses, setSavedAddresses] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ustagoo_addresses') || '[]');
    } catch {
      return [];
    }
  });
  const [newAddress, setNewAddress] = useState('');
  const [notificationSettings, setNotificationSettings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ustagoo_notifications') || '{}');
    } catch {
      return {};
    }
  });
  const [reviewDraft, setReviewDraft] = useState({});
  const [searchText, setSearchText] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [openRule, setOpenRule] = useState(0);
  const [selectedWork, setSelectedWork] = useState(null);
  const [selectedMaster, setSelectedMaster] = useState(null);
  const [screenLoading, setScreenLoading] = useState(true);
  const [guideIndex, setGuideIndex] = useState(0);
  const [masterWorks, setMasterWorks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ustagoo_works') || '[]');
    } catch {
      return [];
    }
  });
  const [workDraft, setWorkDraft] = useState({
    title: '',
    before: '',
    after: '',
  });

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1800);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setScreenLoading(false), 700);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
      const telegramUser = getTelegramUser();
      if (telegramUser) setTgUser(telegramUser);
    }
  }, []);

  useEffect(() => {
    if (!tgUser?.id) return;

    const sessionKey = getSessionStorageKey(tgUser.id);
    try {
      const saved = JSON.parse(localStorage.getItem(sessionKey) || 'null');
      if (saved?.role) {
        setRole(saved.role);
        setUserProfile(saved.profile || null);
        return;
      }

      const legacy = JSON.parse(localStorage.getItem('ustagoo_session') || 'null');
      if (legacy?.role) {
        localStorage.setItem(sessionKey, JSON.stringify(legacy));
        localStorage.removeItem('ustagoo_session');
        setRole(legacy.role);
        setUserProfile(legacy.profile || null);
      }
    } catch {
      localStorage.removeItem(sessionKey);
    }
  }, [tgUser?.id]);

  useEffect(() => {
    localStorage.setItem('ustagoo_lang', lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem(getOrdersStorageKey(tgUser?.id), JSON.stringify(orders));
  }, [orders, tgUser?.id]);

  useEffect(() => {
    if (!tgUser?.id) return;
    try {
      setOrders(
        JSON.parse(localStorage.getItem(getOrdersStorageKey(tgUser.id)) || '[]')
      );
    } catch {
      setOrders([]);
    }
  }, [tgUser?.id]);

  useEffect(() => {
    const apiUrl = getSharedApiUrl();
    if (!apiUrl) {
      console.warn(
        'UstaGoo API manzili sozlanmagan: VITE_API_URL, ustagoo_api_url yoki ?api=... kerak.'
      );
      return;
    }

    let cancelled = false;
    const syncSharedState = async () => {
      try {
        const response = await fetch(`${apiUrl.replace(/\/$/, '')}/api/state`, {
          headers: {
            'X-Telegram-Init-Data': window.Telegram?.WebApp?.initData || '',
          },
        });
        if (!response.ok) return;
        const shared = await response.json();
        if (cancelled) return;

        if (Array.isArray(shared.masters)) {
          setMasters((prev) => {
            const next = sortMasters(mergeProviders(prev, shared.masters));
            localStorage.setItem(
              'ustagoo_masters',
              JSON.stringify(next.filter((master) => master.id.startsWith('m-')))
            );
            return next;
          });
        }
        if (Array.isArray(shared.dailyWorkers)) {
          setDailyWorkers((prev) => {
            const next = mergeProviders(prev, shared.dailyWorkers);
            localStorage.setItem(
              'ustagoo_daily_workers',
              JSON.stringify(next.filter((worker) => worker.id.startsWith('w-')))
            );
            return next;
          });
        }
        if (tgUser?.id) {
          try {
            const ownMaster = JSON.parse(
              localStorage.getItem('ustagoo_masters') || '[]'
            ).find((master) => master.id === `m-${tgUser.id}`);
            const savedMaster = Array.isArray(shared.masters)
              ? shared.masters.find((master) => master.id === `m-${tgUser.id}`)
              : null;
            if (ownMaster && JSON.stringify(savedMaster) !== JSON.stringify(ownMaster)) {
              await fetch(`${apiUrl.replace(/\/$/, '')}/api/masters`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'X-Telegram-Init-Data': window.Telegram?.WebApp?.initData || '',
                },
                body: JSON.stringify({ master: ownMaster }),
              });
            }

            const ownWorker = JSON.parse(
              localStorage.getItem('ustagoo_daily_workers') || '[]'
            ).find((worker) => worker.id === `w-${tgUser.id}`);
            const savedWorker = Array.isArray(shared.dailyWorkers)
              ? shared.dailyWorkers.find((worker) => worker.id === `w-${tgUser.id}`)
              : null;
            if (ownWorker && JSON.stringify(savedWorker) !== JSON.stringify(ownWorker)) {
              await fetch(`${apiUrl.replace(/\/$/, '')}/api/daily-workers`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'X-Telegram-Init-Data': window.Telegram?.WebApp?.initData || '',
                },
                body: JSON.stringify({ worker: ownWorker }),
              });
            }
          } catch {
            // The next polling cycle will retry provider synchronization.
          }
        }
        if (Array.isArray(shared.works)) {
          setMasterWorks(shared.works);
          localStorage.setItem('ustagoo_works', JSON.stringify(shared.works));
        }
        if (Array.isArray(shared.orders)) {
          setOrders((prev) => {
            const byId = new Map(
              [...shared.orders, ...prev].map((order) => [order.id, order])
            );
            const next = [...byId.values()];
            localStorage.setItem(
              getOrdersStorageKey(tgUser?.id),
              JSON.stringify(next)
            );
            return next;
          });
        }
      } catch {
        // Shared data remains unavailable until the API is reachable.
      }
    };

    syncSharedState();
    const interval = setInterval(syncSharedState, 5000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [tgUser?.id]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };
  const t = (uz, ru) => (lang === 'ru' ? ru : uz);

  const changeTab = (tabId) => {
    if (tabId === activeTab) return;
    setScreenLoading(true);
    setActiveTab(tabId);
    setTimeout(() => setScreenLoading(false), 420);
  };

  const postSharedProvider = async (endpoint, payload) => {
    const apiUrl = getSharedApiUrl();
    if (!apiUrl) {
      showToast(
        'Umumiy ro‘yxatga ulanib bo‘lmadi: Railway API manzili sozlanmagan.'
      );
      return false;
    }
    try {
      const response = await fetch(`${apiUrl}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Telegram-Init-Data': window.Telegram?.WebApp?.initData || '',
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        showToast(result.error || 'Umumiy ro‘yxatga saqlab bo‘lmadi.');
        return false;
      }
      return true;
    } catch {
      showToast('Umumiy ro‘yxat serveriga ulanib bo‘lmadi.');
      return false;
    }
  };

  const uploadWorkImage = async (event, side) => {
    try {
      const dataUrl = await compressImage(event.target.files?.[0]);
      if (!dataUrl) return;
      setWorkDraft((prev) => ({ ...prev, [side]: dataUrl }));
      showToast(side === 'before' ? 'Oldin rasmi yuklandi.' : 'Keyin rasmi yuklandi.');
    } catch (error) {
      showToast(error.message);
    } finally {
      event.target.value = '';
    }
  };

  const saveMasterWork = () => {
    if (!workDraft.title.trim()) {
      showToast('Ish nomini kiriting.');
      return;
    }
    if (!workDraft.before || !workDraft.after) {
      showToast('Oldin va keyin rasmlarini yuklang.');
      return;
    }
    const work = {
      id: `work-${tgUser?.id || Date.now()}-${Date.now()}`,
      title: workDraft.title.trim(),
      categoryName: userProfile?.categoryName || selectedMasterCategory || 'Usta ishi',
      masterName: userProfile?.fullName || profileDraft.fullName || 'Usta',
      masterId: `m-${tgUser?.id || ''}`,
      rating: 0,
      date: new Date().toLocaleDateString('uz-UZ'),
      review: '',
      before: workDraft.before,
      after: workDraft.after,
    };
    const next = [work, ...masterWorks];
    setMasterWorks(next);
    localStorage.setItem('ustagoo_works', JSON.stringify(next));
    void postSharedProvider('/api/works', { work });
    setWorkDraft({ title: '', before: '', after: '' });
    showToast('Ish rasmi galereyaga qo‘shildi.');
  };

  const deleteMasterWork = (workId) => {
    const next = masterWorks.filter((work) => work.id !== workId);
    setMasterWorks(next);
    localStorage.setItem('ustagoo_works', JSON.stringify(next));
    void postSharedProvider('/api/works/delete', { workId });
    if (selectedWork?.id === workId) setSelectedWork(null);
    showToast('Ish rasmlari o‘chirildi.');
  };

  const saveProfileDetails = () => {
    if (!profileDraft.fullName.trim() || profileDraft.phone.replace(/\D/g, '').length < 9) {
      showToast('Ism va to‘liq telefon raqamini kiriting.');
      return;
    }
    const updatedProfile = {
      ...(userProfile || {}),
      fullName: profileDraft.fullName.trim(),
      phone: profileDraft.phone.trim(),
      masterSkill: profileDraft.masterSkill.trim(),
      workMode: masterWorkMode,
      dailyCategory: selectedDailyCategory,
    };
    setUserProfile(updatedProfile);
    localStorage.setItem(
      getSessionStorageKey(tgUser?.id),
      JSON.stringify({ role, profile: updatedProfile })
    );
    if (role === 'master') {
      setMasters((prev) => {
        const next = prev.map((master) =>
          master.id === `m-${tgUser?.id || ''}`
            ? {
                ...master,
                fullName: updatedProfile.fullName,
                phone: updatedProfile.phone,
                masterSkill: updatedProfile.masterSkill,
              }
            : master
        );
        const updatedMaster = next.find(
          (master) => master.id === `m-${tgUser?.id || ''}`
        );
        if (updatedMaster) {
          void postSharedProvider('/api/masters', { master: updatedMaster });
        }
        localStorage.setItem(
          'ustagoo_masters',
          JSON.stringify(next.filter((master) => master.id.startsWith('m-')))
        );
        return next;
      });
      setDailyWorkers((prev) => {
        const next = prev.map((worker) =>
          worker.id === `w-${tgUser?.id || ''}`
            ? {
                ...worker,
                fullName: updatedProfile.fullName,
                phone: updatedProfile.phone,
              }
            : worker
        );
        const updatedWorker = next.find(
          (worker) => worker.id === `w-${tgUser?.id || ''}`
        );
        if (updatedWorker) {
          void postSharedProvider('/api/daily-workers', { worker: updatedWorker });
        }
        localStorage.setItem(
          'ustagoo_daily_workers',
          JSON.stringify(next.filter((worker) => worker.id.startsWith('w-')))
        );
        return next;
      });
    }
    showToast('Profil ma’lumotlari saqlandi.');
  };

  const uploadProfilePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const updatedProfile = {
        ...(userProfile || {}),
        photoUrl: String(reader.result || ''),
      };
      setUserProfile(updatedProfile);
      localStorage.setItem(
        getSessionStorageKey(tgUser?.id),
        JSON.stringify({ role, profile: updatedProfile })
      );
      showToast('Profil rasmi yangilandi.');
    };
    reader.readAsDataURL(file);
  };

  const toggleFavorite = (masterId) => {
    setFavorites((prev) => {
      const next = prev.includes(masterId)
        ? prev.filter((id) => id !== masterId)
        : [...prev, masterId];
      localStorage.setItem('ustagoo_favorites', JSON.stringify(next));
      return next;
    });
  };

  const saveAddress = () => {
    if (!newAddress.trim()) return;
    setSavedAddresses((prev) => {
      const next = [...prev, newAddress.trim()];
      localStorage.setItem('ustagoo_addresses', JSON.stringify(next));
      return next;
    });
    setNewAddress('');
    showToast('Manzil saqlandi.');
  };

  const updateNotificationSetting = (key) => {
    setNotificationSettings((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem('ustagoo_notifications', JSON.stringify(next));
      return next;
    });
  };

  const deleteAccount = () => {
    if (!window.confirm('Hisobni butunlay o‘chirmoqchimisiz? Barcha mahalliy ma’lumotlar o‘chiriladi.')) {
      return;
    }
    [
      getSessionStorageKey(tgUser?.id),
      'ustagoo_masters',
      'ustagoo_favorites',
      'ustagoo_addresses',
      'ustagoo_notifications',
      'ustagoo_works',
      getOrdersStorageKey(tgUser?.id),
    ].forEach((key) => localStorage.removeItem(key));
    setRole(null);
    setUserProfile(null);
    setMasters(sortMasters(MASTERS));
    setDailyWorkers([...DAILY_WORKERS]);
    setOrders([]);
  };

  if (showSplash) {
    return (
      <div className="splash-screen">
        <div className="splash-stage" aria-label="UstaGoo">
          <div className="splash-glow" />
          <div className="splash-orbit splash-orbit-one" />
          <div className="splash-orbit splash-orbit-two" />
          <span className="splash-spark splash-spark-one" />
          <span className="splash-spark splash-spark-two" />
          <img
            src="./ustagoo-logo.png?v=2"
            className="splash-brand-image"
            alt="UstaGoo — ustalar sizning xizmatingizda"
          />
        </div>
      </div>
    );
  }

  if (!role) {
    return (
      <RoleSelectScreen
        tgUser={tgUser}
        lang={lang}
        onSelectRole={(selectedRole, info) => {
          setRole(selectedRole);
          setUserProfile(info || null);
          localStorage.setItem(
            getSessionStorageKey(tgUser?.id),
            JSON.stringify({ role: selectedRole, profile: info || null })
          );
          if (selectedRole === 'master' && info) {
            setPassportId(info.passportId || '');
            setCardOwner(info.cardOwner || '');
            setSavedCardLast4(info.cardLast4 || '');
            setMasterVerified(true);

            const registeredMaster = {
              id: `m-${tgUser?.id || Date.now()}`,
              fullName: info.fullName,
              phone: info.phone || '',
              category: info.category,
              categoryName: info.categoryName,
              experienceYears: info.experienceYears || 0,
              m2Price: info.m2Price || 0,
              rating: 0,
              reviewCount: 0,
              completedOrders: 0,
              verified: true,
              isNew: true,
              queueDays: 0,
              isWorking: true,
              cardLast4: info.cardLast4,
              photoUrl: info.photoUrl,
              createdAt: Date.now(),
              masterSkill: info.masterSkill || '',
              quickReplies: [
                'Assalomu alaykum! Buyurtmangizni qabul qildim.',
              ],
            };

            if (info.workMode !== 'kunlik') {
              setMasters((prev) => {
                const masterProfile = {
                  ...registeredMaster,
                  category: info.workMode === 'ikkalasi' ? info.category : info.category,
                  categoryName: info.workMode === 'ikkalasi'
                    ? (MASTER_CATEGORIES.find((item) => item.id === info.category)?.name || '')
                    : info.categoryName,
                };
                void postSharedProvider('/api/masters', { master: masterProfile });
                const withoutSelf = prev.filter(
                  (master) => master.id !== masterProfile.id
                );
                const next = sortMasters([...withoutSelf, masterProfile]);
                const customMasters = next.filter((master) =>
                  master.id.startsWith('m-')
                );
                localStorage.setItem('ustagoo_masters', JSON.stringify(customMasters));
                return next;
              });
            }

            if (info.workMode !== 'usta') {
              const dailyCategory = DAILY_CATEGORIES.find(
                (item) => item.id === info.dailyCategory
              );
              const registeredDailyWorker = {
                id: `w-${tgUser?.id || Date.now()}`,
                fullName: info.fullName,
                phone: info.phone || '',
                category: info.dailyCategory,
                categoryName: dailyCategory?.name || info.dailyCategoryName,
                dailyPrice: dailyCategory?.defaultPrice || 0,
                rating: 0,
                completedOrders: 0,
                verified: true,
                isNew: true,
                photoUrl: info.photoUrl,
                masterSkill: info.masterSkill || '',
                createdAt: Date.now(),
              };
              setDailyWorkers((prev) => {
                const next = [
                  ...prev.filter((worker) => worker.id !== registeredDailyWorker.id),
                  registeredDailyWorker,
                ];
                void postSharedProvider('/api/daily-workers', { worker: registeredDailyWorker });
                localStorage.setItem(
                  'ustagoo_daily_workers',
                  JSON.stringify(next.filter((worker) => worker.id.startsWith('w-')))
                );
                return next;
              });
            }
          }
        }}
      />
    );
  }

  const activeOrdersCount = orders.filter((o) => o.status === 'active').length;

  const normalizedSearch = searchText.trim().toLowerCase();
  const filteredMasters =
    (selectedCategory === 'all'
      ? sortMasters(masters)
      : sortMasters(masters.filter((m) => m.category === selectedCategory))
    ).filter((master) =>
      !normalizedSearch
        ? true
        : `${master.fullName} ${master.categoryName} ${master.masterSkill || ''}`
            .toLowerCase()
            .includes(normalizedSearch)
    );

  const filteredDaily =
    (selectedCategory === 'all'
      ? dailyWorkers
      : dailyWorkers.filter((w) => w.category === selectedCategory)
    ).filter((worker) =>
      !normalizedSearch
        ? true
        : `${worker.fullName} ${worker.categoryName} ${worker.masterSkill || ''}`
            .toLowerCase()
            .includes(normalizedSearch)
    );

  const handleConfirmOrder = async (newOrder) => {
    const { receipt, ...orderDetails } = newOrder;
    const order = {
      ...orderDetails,
      customerTelegramId: tgUser?.id,
      customerName: userProfile?.fullName || '',
      customerPhone: userProfile?.phone || '',
    };
    setOrders((prev) => [order, ...prev]);
    setOrderTarget(null);
    changeTab('orders');
    showToast(`Buyurtma (${newOrder.id}) yaratildi. Ustaga xabar yuborilmoqda...`);

    const apiUrl = getSharedApiUrl();
    if (!apiUrl) {
      showToast('Buyurtma yaratildi, lekin ustaga xabar yuborilmadi: API manzili sozlanmagan.');
      return;
    }

    try {
      const response = await fetch(`${apiUrl.replace(/\/$/, '')}/api/orders/notify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Telegram-Init-Data': window.Telegram?.WebApp?.initData || '',
        },
        body: JSON.stringify({
          order,
          receipt,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
        }),
      });
      const result = await response.json();
      setOrders((prev) =>
        prev.map((item) =>
          item.id === order.id
            ? {
                ...item,
                notificationSent: Boolean(result.notificationSent),
                reportSent: Boolean(result.reportSent),
              }
            : item)
      );
      if (!response.ok) {
        showToast(
          result.orderSaved
            ? `${result.error || 'Buyurtma saqlandi, ammo xabarlardan biri yuborilmadi.'}`
            : `Buyurtma yuborilmadi: ${result.error || 'Telegram xabarini yuborib bo‘lmadi.'}`
        );
        return;
      }
      showToast(`Buyurtma va chek ustaga hamda UstaGooHisobot ga yuborildi.`);
    } catch (error) {
      showToast(`Buyurtma yaratildi, xabar holatini aniqlab bo‘lmadi: ${error.message}`);
    }
  };

  const handleCompleteOrder = (orderId) => {
    setRatingOrderId(orderId);
    setRatingDraft(0);
    setReviewTextDraft('');
  };

  const startMasterReview = (master) => {
    const activeOrder = orders.find(
      (order) => order.providerId === master.id && order.status === 'active'
    );
    if (!activeOrder) {
      showToast('Avval buyurtma bering. Ish tugagach yulduz bosib baho va izoh qoldiring.');
      return;
    }
    handleCompleteOrder(activeOrder.id);
  };

  const submitOrderReview = () => {
    const targetOrder = orders.find((order) => order.id === ratingOrderId);
    if (!targetOrder) return;
    if (ratingDraft < 1 || ratingDraft > 5) {
      showToast('Ustaga 1 dan 5 gacha baho bering.');
      return;
    }
    if (!reviewTextDraft.trim()) {
      showToast('Usta haqida qisqa izoh yozing.');
      return;
    }

    const review = {
      id: `review-${targetOrder.id}`,
      reviewerName: userProfile?.fullName || tgUser?.first_name || 'Mijoz',
      rating: ratingDraft,
      comment: reviewTextDraft.trim(),
      createdAt: Date.now(),
    };
    setOrders((prev) =>
      prev.map((order) =>
        order.id === targetOrder.id
          ? { ...order, status: 'completed', rating: ratingDraft, review: review.comment }
          : order
      )
    );

    if (targetOrder.mode === 'master') {
      const next = sortMasters(
        masters.map((master) => {
          if (master.id !== targetOrder.providerId) return master;
          const reviews = [...(master.reviews || []), review];
          const ratingSum = reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0);
          return {
            ...master,
            completedOrders: (master.completedOrders || 0) + 1,
            reviewCount: reviews.length,
            rating: Math.round((ratingSum / reviews.length) * 10) / 10,
            reviews,
            isNew: false,
          };
        })
      );
      setMasters(next);
      localStorage.setItem(
        'ustagoo_masters',
        JSON.stringify(next.filter((master) => master.id.startsWith('m-')))
      );
      const updatedMaster = next.find((master) => master.id === targetOrder.providerId);
      if (updatedMaster) void postSharedProvider('/api/masters', { master: updatedMaster });
    } else {
      const next = dailyWorkers.map((worker) => {
        if (worker.id !== targetOrder.providerId) return worker;
        const reviews = [...(worker.reviews || []), review];
        const ratingSum = reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0);
        return {
          ...worker,
          completedOrders: (worker.completedOrders || 0) + 1,
          reviewCount: reviews.length,
          rating: Math.round((ratingSum / reviews.length) * 10) / 10,
          reviews,
        };
      });
      setDailyWorkers(next);
      localStorage.setItem(
        'ustagoo_daily_workers',
        JSON.stringify(next.filter((worker) => worker.id.startsWith('w-')))
      );
      const updatedWorker = next.find((worker) => worker.id === targetOrder.providerId);
      if (updatedWorker) {
        void postSharedProvider('/api/daily-workers', { worker: updatedWorker });
      }
    }

    setRatingOrderId(null);
    showToast('Baho va izoh saqlandi, buyurtma yakunlandi.');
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
    const nextRole = role === 'client' ? 'master' : 'client';
    setRole(nextRole);
    localStorage.setItem(
      getSessionStorageKey(tgUser?.id),
      JSON.stringify({ role: nextRole, profile: userProfile })
    );
    setRoleReason('');
    showToast(
      nextRole === 'master'
        ? 'Usta roliga o‘tildi. Profilingizda yo‘nalishni tanlab usta sifatida qo‘shing.'
        : 'Rol muvaffaqiyatli o‘zgartirildi.'
    );
  };

  return (
    <div className={`appShell${isDesktopViewport ? ' appDesktop' : ''}`} style={styles.app}>
      <header style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={() => changeTab('profile')}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {isDesktopViewport && (
            <button
              type="button"
              onClick={() => {
                const tg = window.Telegram?.WebApp;
                if (typeof tg?.requestFullscreen === 'function') {
                  tg.requestFullscreen();
                } else {
                  showToast('Bu Telegram versiyasi to‘liq ekranni qo‘llab-quvvatlamaydi.');
                }
              }}
              style={styles.iconHeaderBtn}
              title="To‘liq ekran"
            >
              <Maximize2 size={17} />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSearchOpen((open) => !open);
              if (activeTab !== 'masters') changeTab('masters');
            }}
            style={styles.iconHeaderBtn}
            title={t('Qidirish', 'Поиск')}
          >
            <Search size={17} />
          </button>
          <a
            href="https://t.me/UstaGooSupport_bot"
            target="_blank"
            rel="noreferrer"
            style={styles.helpBtn}
          >
            <HelpCircle size={16} /> {t('Yordam', 'Помощь')}
          </a>
        </div>
      </header>

      {searchOpen && (
        <div style={styles.searchBar}>
          <Search size={16} color="#64748b" />
          <input
            autoFocus
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={t('Usta yoki yo‘nalishni qidiring...', 'Найдите мастера или направление...')}
            style={styles.searchInput}
          />
          {searchText && (
            <button type="button" onClick={() => setSearchText('')} style={styles.searchClear}>
              <X size={16} />
            </button>
          )}
        </div>
      )}

      {toast && <div style={styles.toast}>{toast}</div>}

      <main style={styles.main}>
        {screenLoading ? (
          <div style={styles.skeletonPage} aria-label="Yuklanmoqda">
            <div style={styles.segment}><div style={styles.skeletonSegment}/></div>
            <div style={{ ...styles.card, marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 10 }}>
                <div style={styles.skeletonCircle}/>
                <div style={{ flex: 1 }}>
                  <div style={styles.skeletonLineLong}/>
                  <div style={styles.skeletonLine}/>
                </div>
              </div>
              <div style={{ ...styles.skeletonLine, marginTop: 16, width: '100%' }}/>
            </div>
            <div style={{ ...styles.card, marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 10 }}>
                <div style={styles.skeletonCircle}/>
                <div style={{ flex: 1 }}>
                  <div style={styles.skeletonLineLong}/>
                  <div style={styles.skeletonLine}/>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
        {activeTab === 'masters' && (
          <section className="screenSection">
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
                {t('Ustalar', 'Мастера')}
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
                {t('Kunlik ishchilar', 'Ежедневные работники')}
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
                {t('Barchasi', 'Все')}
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

            <div className="providerList" style={styles.list}>
              <div style={styles.providerCount}>
                {providerMode === 'master'
                  ? `${filteredMasters.length} ta usta`
                  : `${filteredDaily.length} ta kunlik ishchi`}
              </div>
              {providerMode === 'master'
                ? filteredMasters.map((m) => (
                    <div key={m.id} className="providerCard masterProviderCard" style={styles.masterCard}>
                      <div className="masterCover">
                        {m.photoUrl ? (
                          <img src={m.photoUrl} alt={m.fullName} className="masterCoverImage" />
                        ) : (
                          <div className="masterCoverFallback">
                            {m.fullName?.charAt(0) || 'U'}
                          </div>
                        )}
                        <div className="masterCoverGradient" />
                        <div className="masterCoverBadges">
                          {m.verified && (
                            <span style={styles.verifiedBadge}>
                              <CheckCircle2 size={13} /> Tasdiqlangan usta
                            </span>
                          )}
                          {m.isNew && <span style={styles.newBadge}>Yangi</span>}
                        </div>
                        {role === 'client' && (
                          <button
                            type="button"
                            onClick={() => toggleFavorite(m.id)}
                            className="masterFavoriteButton"
                            title="Sevimlilar"
                          >
                            <Heart
                              size={18}
                              fill={favorites.includes(m.id) ? '#f58a1f' : 'none'}
                            />
                          </button>
                        )}
                        <div className="masterCoverInfo">
                          <button
                            type="button"
                            onClick={() => setSelectedMaster(m)}
                            style={styles.masterNameButton}
                          >
                            {m.fullName}
                          </button>
                          <p className="masterCoverSub">
                            {m.categoryName} · {m.experienceYears} yil tajriba · {m.completedOrders} ta buyurtma
                          </p>
                        </div>
                      </div>
                      <div style={styles.masterCardBody}>
                        <div style={styles.masterMetaRow}>
                          <RatingStars value={m.reviewCount ? m.rating : 0} size={13} />
                          <strong>{m.reviewCount ? Number(m.rating).toFixed(1) : '0'}/5</strong>
                          <span className="masterReviewCount">
                            ({m.reviewCount || 0} ta baho)
                          </span>
                        </div>
                        {m.masterSkill && (
                          <p className="masterSkillLine">Ustaligi: {m.masterSkill}</p>
                        )}
                        {m.reviews?.length > 0 && (
                          <div style={styles.masterReviews}>
                            {m.reviews.slice(-2).reverse().map((review) => (
                              <div key={review.id} style={styles.masterReview}>
                                <div style={styles.reviewHeading}>
                                  <strong>{review.reviewerName}</strong>
                                  <span style={styles.reviewScore}>
                                    <Star size={12} fill="#f59e0b" color="#f59e0b" />
                                    {review.rating}/5
                                  </span>
                                </div>
                                <p className="masterReviewComment">{review.comment}</p>
                              </div>
                            ))}
                          </div>
                        )}
                        <div style={styles.masterCardBottom}>
                          <div>
                            <span style={styles.price}>{formatSum(m.m2Price)}</span>
                            <span className="masterPriceUnit"> / m²</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setOrderTarget(m)}
                            className="masterOrderButton"
                          >
                            <span aria-hidden="true">🔧</span>
                            {t('Buyurtma berish', 'Сделать заказ')}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                : filteredDaily.map((w) => (
                    <div key={w.id} className="providerCard" style={styles.card}>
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
                          <RatingStars value={w.reviewCount ? w.rating : 0} />
                          <strong>{w.reviewCount ? Number(w.rating).toFixed(1) : '0'}/5</strong>
                          <span style={styles.muted}>{w.reviewCount || 0} ta baho</span>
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
                          {t('Ishchi chaqirish', 'Вызвать работника')}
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
          <section className="screenSection" style={styles.list}>
            <h2 style={styles.sectionTitle}>Ustalar bajargan ishlar</h2>
            {role === 'master' && (
              <WorkUploadForm
                workDraft={workDraft}
                setWorkDraft={setWorkDraft}
                uploadWorkImage={uploadWorkImage}
                saveMasterWork={saveMasterWork}
              />
            )}
            {role === 'client' && (
              <div style={styles.emptyBox}>
                Ish rasmlarini qo‘shish uchun Profil bo‘limidan Usta roliga o‘ting.
              </div>
            )}
            {masterWorks.length === 0 ? (
              <div style={styles.emptyBox}>Hali bajarilgan ishlar qo‘shilmagan.</div>
            ) : (
              <div style={styles.worksGrid}>
                {masterWorks.map((work) => (
                  <button
                    key={work.id}
                    type="button"
                    onClick={() => setSelectedWork(work)}
                    className="workCard"
                    style={styles.workCard}
                  >
                    <div style={styles.workImageWrap}>
                      <img src={work.after} alt={work.title} style={styles.workImage}/>
                      <span style={styles.afterLabel}>Keyin</span>
                    </div>
                    <div style={styles.workCardBody}>
                      <strong>{work.title}</strong>
                      <p style={styles.muted}>{work.masterName} · {work.categoryName}</p>
                      <div style={styles.workMeta}>
                        <span><Star size={12} fill="#f59e0b" color="#f59e0b"/> {work.rating}/5</span>
                        <span>Yakunlangan {work.date}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {selectedWork && (
              <div style={styles.workModalOverlay} onClick={() => setSelectedWork(null)}>
                <div style={styles.workModal} onClick={(event) => event.stopPropagation()}>
                  <div style={styles.workModalHeader}>
                    <div>
                      <h3 style={{ fontSize: 16 }}>{selectedWork.title}</h3>
                      <p style={styles.muted}>{selectedWork.masterName} · Yakunlangan {selectedWork.date}</p>
                    </div>
                    <button type="button" onClick={() => setSelectedWork(null)} style={styles.closeIcon}>
                      <X size={20}/>
                    </button>
                  </div>
                  <div style={styles.compareSlider}>
                    <img src={selectedWork.before} alt="Oldin" style={styles.compareImage}/>
                    <span style={styles.beforeLabel}>Oldin</span>
                  </div>
                  <div style={styles.compareSlider}>
                    <img src={selectedWork.after} alt="Keyin" style={styles.compareImage}/>
                    <span style={styles.afterLabel}>Keyin</span>
                  </div>
                  <p style={{ ...styles.muted, marginTop: 10 }}>“{selectedWork.review}”</p>
                  {role === 'master' && selectedWork.masterId === `m-${tgUser?.id || ''}` && (
                    <button
                      type="button"
                      onClick={() => deleteMasterWork(selectedWork.id)}
                      style={{ ...styles.dangerBtn, width: '100%', marginTop: 12 }}
                    >
                      Bu ishni o‘chirish
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {activeTab === 'orders' && (
          <section className="screenSection" style={styles.list}>
            <h2 style={styles.sectionTitle}>
              Buyurtmalar ({orders.length})
            </h2>
            {orders.length === 0 ? (
              <>
                <div style={styles.emptyOrderBox}>
                  <div style={styles.emptyIllustration}>🛠️</div>
                  <h3 style={{ fontSize: 16 }}>Hozircha buyurtmalar yo‘q</h3>
                  <p style={styles.muted}>Kerakli ustani tanlab birinchi buyurtmangizni bering.</p>
                  <button
                    type="button"
                    onClick={() => changeTab('masters')}
                    style={{ ...styles.primaryBtn, marginTop: 12 }}
                  >
                    Usta tanlab buyurtma bering
                  </button>
                </div>
                <div style={styles.guideCard}>
                  <h3 style={{ fontSize: 14, marginBottom: 10 }}>Qanday buyurtma beriladi?</h3>
                  {[
                    ['1', 'Ustani tanlang', 'Yo‘nalish va narxni ko‘ring'],
                    ['2', 'Hajm va manzilni kiriting', 'Zakalatni tasdiqlang'],
                    ['3', 'Chekni yuklang', 'Ish tugagach qolgani to‘lanadi'],
                  ].map(([number, title, text], index) => (
                    <button
                      key={number}
                      type="button"
                      onClick={() => setGuideIndex(index)}
                      style={{
                        ...styles.guideStep,
                        ...(guideIndex === index ? styles.guideStepActive : {}),
                      }}
                    >
                      <span style={styles.guideNumber}>{number}</span>
                      <span>
                        <strong style={{ display: 'block', fontSize: 13 }}>{title}</strong>
                        <span style={{ ...styles.muted, display: 'block' }}>{text}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              orders.map((ord) => {
                const comm = calculateMasterCommission(ord.totalPrice);
                return (
                  <div key={ord.id} style={styles.card}>
                    <div style={styles.cardTop}>
                      <div>
                        <strong>{ord.providerName}</strong>
                        <p style={styles.muted}>
                          Mijoz: {ord.customerName || 'Siz'} · {ord.categoryName} · {ord.volume} {ord.unit}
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

                    <div style={{ fontSize: 13, marginTop: 8, color: '#c4d0dc' }}>
                      <div>Manzil: {ord.address}</div>
                      <div>Kelish sanasi: {ord.arrivalDate}</div>
                      <div>
                        Zakalat (40%): <strong>{formatSum(ord.zakalat)}</strong> ({ord.paymentMethod})
                      </div>
                      <div>Chek: {ord.receiptName}</div>
                      {ord.receiptName && ord.receiptName !== 'Chek yuklanmadi' && (
                        <>
                          {ord.providerPhone && (
                            <a
                              href={`tel:${ord.providerPhone}`}
                              style={styles.orderPhoneLink}
                            >
                              Usta telefoni: {ord.providerPhone}
                            </a>
                          )}
                          <div style={{ fontSize: 11, color: ord.reportSent ? '#6ee7b7' : '#fbbf24' }}>
                            {ord.reportSent
                              ? 'Buyurtma va chek @UstaGooHisobot ga yuborildi'
                              : 'Hisobot @UstaGooHisobot ga yuborilmadi'}
                          </div>
                        </>
                      )}
                      {role === 'master' && (
                        <div style={{ color: '#6ee7b7', marginTop: 4 }}>
                          Kartangizga (**** {savedCardLast4 || ord.masterCardLast4}) tushadigan sof:{' '}
                          {formatSum(comm.net)} (Komissiya {comm.ratePercent}%: {formatSum(comm.commission)})
                        </div>
                      )}
                    </div>

                    {ord.status === 'active' && (
                      <div style={styles.actionRow}>
                        <button
                          type="button"
                          onClick={() => handleCompleteOrder(ord.id)}
                          style={styles.successBtn}
                        >
                          Ish tugadi · yulduz va izoh qoldirish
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
          <section className="screenSection" style={styles.list}>
            <h2 style={styles.sectionTitle}>Qonun va qoidalar</h2>
            {RULES_SECTIONS.map((sec, index) => {
              const isOpen = openRule === index;
              return (
                <div key={sec.title} style={{ ...styles.card, padding: 0, overflow: 'hidden' }}>
                  <button
                    type="button"
                    onClick={() => setOpenRule(isOpen ? -1 : index)}
                    style={styles.ruleHeader}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <span style={styles.ruleIcon}>
                        {index === 0 ? <CreditCard size={15}/> : index === 1 ? <Trash2 size={15}/> : <Star size={15}/>}
                      </span>
                      <strong>{sec.title}</strong>
                    </span>
                    <ChevronDown
                      size={18}
                      style={{
                        transition: 'transform 0.25s ease',
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      }}
                    />
                  </button>
                  <div
                    style={{
                      ...styles.ruleBody,
                      maxHeight: isOpen ? 260 : 0,
                      opacity: isOpen ? 1 : 0,
                      padding: isOpen ? '0 14px 14px' : '0 14px',
                    }}
                  >
                    <ul style={styles.ruleList}>
                      {sec.items.map((item) => (
                        <li key={item} style={styles.ruleItem}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {activeTab === 'profile' && (
          <section className="screenSection" style={styles.list}>
            <div style={styles.card}>
              <div style={styles.profileHeader}>
                <label style={styles.profilePhotoLabel}>
                  {userProfile?.photoUrl ? (
                    <img
                      src={userProfile.photoUrl}
                      alt="Profil"
                      style={styles.profilePhoto}
                    />
                  ) : (
                    <div style={styles.profilePhotoFallback}>
                      {(profileDraft.fullName || 'F').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={uploadProfilePhoto}
                    style={{ display: 'none' }}
                  />
                  <span style={styles.photoEditBadge}>Rasmni o‘zgartirish</span>
                </label>
                <div>
                  <h2 style={styles.sectionTitle}>
                    {profileDraft.fullName || t('Foydalanuvchi', 'Пользователь')} (
                    {role === 'client' ? t('Mijoz', 'Клиент') : t('Usta', 'Мастер')}
                    )
                  </h2>
                  <p style={styles.muted}>
                    Telegram ID: {tgUser?.id || 'Brauzer ko‘rinishi'}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
                <input
                  type="text"
                  placeholder={t('Ism-familiya', 'Имя и фамилия')}
                  value={profileDraft.fullName}
                  onChange={(e) =>
                    setProfileDraft((prev) => ({ ...prev, fullName: e.target.value }))
                  }
                  style={styles.input}
                />
                <input
                  type="tel"
                  placeholder="+998 90 123 45 67"
                  value={profileDraft.phone}
                  onChange={(e) =>
                    setProfileDraft((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  style={styles.input}
                />
                {role === 'master' && (
                  <textarea
                    placeholder={t('Qanday ustalik bilan ishlaysiz?', 'Какими навыками вы владеете?')}
                    value={profileDraft.masterSkill}
                    onChange={(e) =>
                      setProfileDraft((prev) => ({
                        ...prev,
                        masterSkill: e.target.value,
                      }))
                    }
                    style={{ ...styles.input, minHeight: 72, resize: 'vertical' }}
                  />
                )}
                <button type="button" onClick={saveProfileDetails} style={styles.primaryBtn}>
                  {t('Ism va telefonni saqlash', 'Сохранить имя и телефон')}
                </button>
              </div>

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
              <WorkUploadForm
                workDraft={workDraft}
                setWorkDraft={setWorkDraft}
                uploadWorkImage={uploadWorkImage}
                saveMasterWork={saveMasterWork}
              />
            )}

            {role === 'client' && (
              <div style={styles.card}>
                <h3 style={styles.profileSectionTitle}>
                  <MapPin size={16} /> {t('Saqlangan manzillar', 'Сохранённые адреса')}
                </h3>
                {savedAddresses.length === 0 ? (
                  <p style={styles.muted}>{t('Saqlangan manzil yo‘q.', 'Сохранённых адресов нет.')}</p>
                ) : (
                  savedAddresses.map((address, index) => (
                    <div key={`${address}-${index}`} style={styles.settingRow}>
                      <span>{address}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSavedAddresses((prev) => {
                            const next = prev.filter((_, itemIndex) => itemIndex !== index);
                            localStorage.setItem('ustagoo_addresses', JSON.stringify(next));
                            return next;
                          })
                        }
                        style={styles.iconDangerBtn}
                        title="Manzilni o‘chirish"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))
                )}
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <input
                    type="text"
                    placeholder={t('Shahar, tuman, ko‘cha, uy', 'Город, район, улица, дом')}
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    style={{ ...styles.input, flex: 1 }}
                  />
                  <button type="button" onClick={saveAddress} style={styles.primaryBtn}>
                    {t('Qo‘shish', 'Добавить')}
                  </button>
                </div>
              </div>
            )}

            {role === 'client' && (
              <div style={styles.card}>
                <h3 style={styles.profileSectionTitle}>
                  <Heart size={16} /> {t('Sevimli ustalar', 'Избранные мастера')}
                </h3>
                {favorites.length === 0 ? (
                  <p style={styles.muted}>{t('Sevimli ustalar hali yo‘q.', 'Избранных мастеров пока нет.')}</p>
                ) : (
                  favorites.map((masterId) => {
                    const master = masters.find((item) => item.id === masterId);
                    return master ? (
                      <div key={masterId} style={styles.settingRow}>
                        <span>
                          <strong>{master.fullName}</strong> · {master.categoryName}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(masterId)}
                          style={styles.iconDangerBtn}
                          title="Sevimlidan o‘chirish"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ) : null;
                  })
                )}
              </div>
            )}

            <div style={styles.card}>
              <h3 style={styles.profileSectionTitle}>
                {t('Buyurtma statistikasi', 'Статистика заказов')}
              </h3>
              <div style={styles.statsGrid}>
                <div style={styles.statBox}>
                  <CountUp value={orders.length}/>
                  <span>{t('Jami', 'Всего')}</span>
                </div>
                <div style={styles.statBox}>
                  <CountUp value={orders.filter((order) => order.status === 'completed').length}/>
                  <span>{t('Yakunlangan', 'Завершено')}</span>
                </div>
                <div style={styles.statBox}>
                  <CountUp value={orders.filter((order) => order.status === 'active').length}/>
                  <span>{t('Aktiv', 'Активные')}</span>
                </div>
              </div>
            </div>

            <div style={styles.card}>
              <h3 style={styles.profileSectionTitle}>
                <Star size={16} /> {t('Baholar va sharhlar', 'Оценки и отзывы')}
              </h3>
              {orders.filter((order) => order.status === 'completed').length === 0 ? (
                <p style={styles.muted}>Yakunlangan buyurtmalar bo‘yicha baho va sharh yo‘q.</p>
              ) : (
                orders
                  .filter((order) => order.status === 'completed')
                  .map((order) => (
                    <div key={order.id} style={styles.reviewBox}>
                      <strong>{order.providerName}</strong>
                      <div style={{ ...styles.reviewScore, marginTop: 4 }}>
                        <RatingStars value={order.rating || 0} />
                        {order.rating || 0}/5
                      </div>
                      {order.review ? (
                        <p style={{ ...styles.muted, marginTop: 4 }}>“{order.review}”</p>
                      ) : (
                        <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                          <input
                            type="text"
                            placeholder="Sharh yozing..."
                            value={reviewDraft[order.id] || ''}
                            onChange={(e) =>
                              setReviewDraft((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            style={{ ...styles.input, flex: 1 }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!reviewDraft[order.id]?.trim()) return;
                              setOrders((prev) =>
                                prev.map((item) =>
                                  item.id === order.id
                                    ? { ...item, review: reviewDraft[order.id].trim() }
                                    : item
                                )
                              );
                              showToast('Sharh saqlandi.');
                            }}
                            style={styles.primaryBtn}
                          >
                            Saqlash
                          </button>
                        </div>
                      )}
                    </div>
                  ))
              )}
            </div>

            <div style={styles.card}>
              <h3 style={styles.profileSectionTitle}>
                <Bell size={16} /> {t('Bildirishnomalar', 'Уведомления')}
              </h3>
              {[
                ['orderStatus', t('Buyurtma holati', 'Статус заказа')],
                ['newMessages', t('Yangi xabarlar', 'Новые сообщения')],
                ['payments', t('To‘lov va chek', 'Оплата и чек')],
                ['offers', t('Takliflar va aksiya', 'Предложения и акции')],
              ].map(([key, label]) => (
                <label key={key} style={styles.settingRow}>
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(notificationSettings[key])}
                    onChange={() => updateNotificationSetting(key)}
                  />
                </label>
              ))}
            </div>

            <div style={{ ...styles.card, borderColor: '#713c4c' }}>
              <h3 style={{ ...styles.profileSectionTitle, color: '#fca5a5' }}>
                <Trash2 size={16} /> {t('Hisobni o‘chirish', 'Удалить аккаунт')}
              </h3>
              <p style={styles.muted}>
                {t(
                  'Hisob va mahalliy ma’lumotlar doimiy o‘chiriladi.',
                  'Аккаунт и локальные данные будут удалены навсегда.'
                )}
              </p>
              <button
                type="button"
                onClick={deleteAccount}
                style={{ ...styles.dangerBtn, width: '100%', marginTop: 8 }}
              >
                {t('Hisobni to‘liq o‘chirish', 'Полностью удалить аккаунт')}
              </button>
            </div>

            {role === 'master' && (
              <div style={styles.card}>
                <h3 style={{ fontSize: 15, marginBottom: 8 }}>
                  {t('Shaxsni tasdiqlash va karta bog‘lash', 'Подтверждение личности и привязка карты')}
                </h3>
                <p style={styles.muted}>
                  {t(
                    'Pasport (masalan: AE123456) va o‘z nomingizdagi kartani kiriting. Karta raqami saqlanmaydi, faqat oxirgi 4 raqam ko‘rsatiladi.',
                    'Введите паспорт (например: AE123456) и карту на своё имя. Полный номер карты не сохраняется, сохраняются только последние 4 цифры.'
                  )}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
                  <select
                    value={masterWorkMode}
                    onChange={(e) => setMasterWorkMode(e.target.value)}
                    style={styles.input}
                  >
                    <option value="usta">{t('Usta ishi', 'Работа мастера')}</option>
                    <option value="kunlik">{t('Kunlik ishchi', 'Ежедневный работник')}</option>
                    <option value="ikkalasi">{t('Ikkalasi', 'Оба вида')}</option>
                  </select>
                  {masterWorkMode !== 'usta' && (
                    <select
                      value={selectedDailyCategory}
                      onChange={(e) => setSelectedDailyCategory(e.target.value)}
                      style={styles.input}
                    >
                      <option value="">
                        {t('Kunlik ishni tanlang', 'Выберите ежедневную работу')}
                      </option>
                      {DAILY_CATEGORIES.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {masterWorkMode !== 'kunlik' && (
                  <select
                    value={selectedMasterCategory}
                    onChange={(e) => setSelectedMasterCategory(e.target.value)}
                    style={styles.input}
                  >
                    <option value="">
                      {t('Ish yo‘nalishini tanlang', 'Выберите направление работы')}
                    </option>
                    {MASTER_CATEGORIES.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  )}
                  <textarea
                    placeholder={t('Qanday ustalik bilan ishlaysiz?', 'Какими навыками вы владеете?')}
                    value={profileDraft.masterSkill}
                    onChange={(e) =>
                      setProfileDraft((prev) => ({
                        ...prev,
                        masterSkill: e.target.value,
                      }))
                    }
                    style={{ ...styles.input, minHeight: 72, resize: 'vertical' }}
                  />
                  <input
                    type="text"
                    placeholder={t('Pasport seriya va raqami (AE123456)', 'Серия и номер паспорта (AE123456)')}
                    value={passportId}
                    onChange={(e) => setPassportId(e.target.value.toUpperCase())}
                    style={styles.input}
                  />
                  <input
                    type="text"
                    placeholder={t('Karta egasi F.I.Sh.', 'Ф.И.О. владельца карты')}
                    value={cardOwner}
                    onChange={(e) => setCardOwner(e.target.value)}
                    style={styles.input}
                  />
                  <input
                    type="text"
                    placeholder={t('Karta raqami (16 ta raqam)', 'Номер карты (16 цифр)')}
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, '').slice(0, 16))}
                    style={styles.input}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (masterWorkMode !== 'kunlik' && !selectedMasterCategory) {
                        showToast('Ish yo‘nalishini tanlang.');
                        return;
                      }
                      if (masterWorkMode !== 'usta' && !selectedDailyCategory) {
                        showToast('Kunlik ish yo‘nalishini tanlang.');
                        return;
                      }
                      if (!profileDraft.masterSkill.trim()) {
                        showToast('Qanday ustalik bilan ishlashingizni yozing.');
                        return;
                      }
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
                      const category = MASTER_CATEGORIES.find(
                        (item) => item.id === selectedMasterCategory
                      );
                      const registeredMaster = {
                        id: `m-${tgUser?.id || Date.now()}`,
                        fullName: userProfile?.fullName || tgUser?.first_name || 'Usta',
                        phone: profileDraft.phone || userProfile?.phone || '',
                        category: selectedMasterCategory,
                        categoryName: category?.name || '',
                        experienceYears: 0,
                        m2Price: category?.defaultPrice || 0,
                        rating: 0,
                        reviewCount: 0,
                        completedOrders: 0,
                        verified: true,
                        isNew: true,
                        queueDays: 0,
                        isWorking: true,
                        cardLast4: cardNumber.slice(-4),
                        photoUrl: userProfile?.photoUrl || '',
                        createdAt: Date.now(),
                        masterSkill: profileDraft.masterSkill || '',
                        quickReplies: [
                          'Assalomu alaykum! Buyurtmangizni qabul qildim.',
                        ],
                      };
                      if (masterWorkMode !== 'kunlik') {
                        setMasters((prev) => {
                          const next = sortMasters([
                            ...prev.filter(
                              (master) => master.id !== registeredMaster.id
                            ),
                            registeredMaster,
                          ]);
                          localStorage.setItem(
                            'ustagoo_masters',
                            JSON.stringify(
                              next.filter((master) => master.id.startsWith('m-'))
                            )
                          );
                          return next;
                        });
                      } else {
                        setMasters((prev) =>
                          prev.filter((master) => master.id !== registeredMaster.id)
                        );
                      }
                      if (masterWorkMode !== 'usta') {
                        const dailyCategory = DAILY_CATEGORIES.find(
                          (item) => item.id === selectedDailyCategory
                        );
                        const registeredDailyWorker = {
                          id: `w-${tgUser?.id || Date.now()}`,
                          fullName: userProfile?.fullName || tgUser?.first_name || 'Ishchi',
                          phone: profileDraft.phone || userProfile?.phone || '',
                          category: selectedDailyCategory,
                          categoryName: dailyCategory?.name || '',
                          dailyPrice: dailyCategory?.defaultPrice || 0,
                          rating: 0,
                          completedOrders: 0,
                          verified: true,
                          isNew: true,
                          photoUrl: userProfile?.photoUrl || '',
                          masterSkill: profileDraft.masterSkill || '',
                          createdAt: Date.now(),
                        };
                        setDailyWorkers((prev) => {
                          const next = [
                            ...prev.filter((worker) => worker.id !== registeredDailyWorker.id),
                            registeredDailyWorker,
                          ];
                          localStorage.setItem(
                            'ustagoo_daily_workers',
                            JSON.stringify(next.filter((worker) => worker.id.startsWith('w-')))
                          );
                          return next;
                        });
                      } else {
                        setDailyWorkers((prev) =>
                          prev.filter((worker) => worker.id !== `w-${tgUser?.id || ''}`)
                        );
                      }
                      const updatedProfile = {
                        ...(userProfile || {}),
                        category: selectedMasterCategory,
                        categoryName: category?.name || '',
                        cardLast4: cardNumber.slice(-4),
                        masterSkill: profileDraft.masterSkill.trim(),
                        workMode: masterWorkMode,
                        dailyCategory: selectedDailyCategory,
                      };
                      setUserProfile(updatedProfile);
                      localStorage.setItem(
                        getSessionStorageKey(tgUser?.id),
                        JSON.stringify({ role: 'master', profile: updatedProfile })
                      );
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
                  localStorage.removeItem(getSessionStorageKey(tgUser?.id));
                  setRole(null);
                  setUserProfile(null);
                }}
                style={{ ...styles.dangerBtn, width: '100%', marginTop: 10 }}
              >
                {lang === 'ru' ? 'Выйти (Chiqish)' : 'Chiqish'}
              </button>
            </div>

            <div style={styles.card}>
              <h3 style={{ fontSize: 15, marginBottom: 8 }}>
                {t('Rolni o‘zgartirish', 'Сменить роль')}
              </h3>
              <p style={styles.muted}>
                {t(
                  'Aktiv buyurtma bo‘lsa rol o‘zgartirilmaydi. Sababni kiriting:',
                  'Если есть активный заказ, роль изменить нельзя. Укажите причину:'
                )}
              </p>
              <input
                type="text"
                placeholder={t(
                  'Sabab (masalan: Usta sifatida ishlamoqchiman)',
                  'Причина (например: хочу работать мастером)'
                )}
                value={roleReason}
                onChange={(e) => setRoleReason(e.target.value)}
                style={{ ...styles.input, marginTop: 8, width: '100%' }}
              />
              <button
                type="button"
                onClick={handleSwitchRole}
                style={{ ...styles.primaryBtn, marginTop: 10, width: '100%' }}
              >
                {role === 'client'
                  ? t('Usta roliga o‘tish', 'Перейти в роль мастера')
                  : t('Mijoz roliga o‘tish', 'Перейти в роль клиента')}
              </button>
            </div>
          </section>
        )}
          </>
        )}
      </main>

      <nav className="appNav" style={styles.nav}>
        <div
          style={{
            ...styles.navIndicator,
            transform: `translateX(${TABS.findIndex((tab) => tab.id === activeTab) * 100}%)`,
          }}
        />
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => changeTab(tab.id)}
              style={{
                ...styles.navBtn,
                color: active ? '#f58a1f' : '#a8b5c3',
              }}
            >
              <Icon size={20} />
              <span style={{ fontSize: 11, fontWeight: active ? 700 : 500 }}>
                {lang === 'ru'
                  ? {
                      masters: 'Мастера',
                      works: 'Работы',
                      orders: 'Заказы',
                      rules: 'Правила',
                      profile: 'Профиль',
                    }[tab.id]
                  : tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {selectedMaster && (
        <div
          style={styles.workModalOverlay}
          onClick={() => setSelectedMaster(null)}
        >
          <div
            style={styles.workModal}
            onClick={(event) => event.stopPropagation()}
          >
            <div style={styles.workModalHeader}>
              <div style={styles.masterDetailIdentity}>
                {selectedMaster.photoUrl ? (
                  <img
                    src={selectedMaster.photoUrl}
                    alt={selectedMaster.fullName}
                    style={styles.masterDetailAvatar}
                  />
                ) : (
                  <div style={styles.masterDetailAvatarFallback}>
                    {selectedMaster.fullName?.charAt(0) || 'U'}
                  </div>
                )}
                <div>
                  <h2 style={{ fontSize: 18 }}>{selectedMaster.fullName}</h2>
                  <p style={styles.muted}>{selectedMaster.categoryName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMaster(null)}
                style={styles.closeIcon}
                aria-label="Yopish"
              >
                <X size={20} />
              </button>
            </div>

            <div style={styles.masterDetailPhone}>
              <Phone size={16} />
              {selectedMaster.phone ? (
                <a href={`tel:${selectedMaster.phone}`} style={styles.masterPhoneLink}>
                  {selectedMaster.phone}
                </a>
              ) : (
                <span>Telefon raqami hali kiritilmagan</span>
              )}
            </div>

            {selectedMaster.masterSkill && (
              <p style={styles.masterDetailSkill}>
                <strong>Ustaligi:</strong> {selectedMaster.masterSkill}
              </p>
            )}
            <div style={styles.masterDetailRating}>
              <RatingStars
                value={selectedMaster.reviewCount ? selectedMaster.rating : 0}
                size={15}
                onRate={role === 'client' ? () => startMasterReview(selectedMaster) : undefined}
              />
              <strong>
                {selectedMaster.reviewCount
                  ? Number(selectedMaster.rating).toFixed(1)
                  : '0'}
                /5
              </strong>
              <span style={styles.muted}>
                {selectedMaster.reviewCount || 0} ta mijoz bahosi
              </span>
            </div>
            {role === 'client' && (
              <p style={styles.muted}>
                Buyurtmadan keyin yulduzlarni bosing, baho va izoh yozing.
              </p>
            )}

            <div style={styles.masterDetailCardNumber}>
              <CreditCard size={17} />
              <span>
                Karta: {selectedMaster.cardLast4
                  ? `**** **** **** ${selectedMaster.cardLast4}`
                  : 'bog‘lanmagan'}
              </span>
            </div>
            <p style={styles.muted}>
              To‘liq karta raqami xavfsizlik uchun saqlanmaydi.
            </p>

            <h3 style={styles.masterDetailSectionTitle}>Bajargan ishlari</h3>
            {masterWorks.filter(
              (work) =>
                work.masterId === selectedMaster.id ||
                work.masterName === selectedMaster.fullName
            ).length === 0 ? (
              <p style={styles.muted}>Hozircha ish rasmlari qo‘shilmagan.</p>
            ) : (
              <div style={styles.masterDetailWorks}>
                {masterWorks
                  .filter(
                    (work) =>
                      work.masterId === selectedMaster.id ||
                      work.masterName === selectedMaster.fullName
                  )
                  .map((work) => (
                    <button
                      key={work.id}
                      type="button"
                      onClick={() => {
                        setSelectedMaster(null);
                        setSelectedWork(work);
                        changeTab('works');
                      }}
                      style={styles.masterDetailWork}
                    >
                      <img
                        src={work.after}
                        alt={work.title}
                        style={{ width: '100%', height: 100, objectFit: 'cover', display: 'block' }}
                      />
                      <span style={{ display: 'block', padding: 7 }}>{work.title}</span>
                    </button>
                  ))}
              </div>
            )}

            <h3 style={styles.masterDetailSectionTitle}>Mijozlar izohlari</h3>
            {(selectedMaster.reviews || []).length === 0 ? (
              <p style={styles.muted}>Hali mijozlar izoh qoldirmagan.</p>
            ) : (
              [...selectedMaster.reviews].reverse().map((review) => (
                <div key={review.id} style={styles.masterReview}>
                  <div style={styles.reviewHeading}>
                    <strong>{review.reviewerName}</strong>
                    <span style={styles.reviewScore}>
                      <Star size={12} fill="#f59e0b" color="#f59e0b" />
                      {review.rating}/5
                    </span>
                  </div>
                  <p style={styles.muted}>{review.comment}</p>
                </div>
              ))
            )}

            <button
              type="button"
              onClick={() => {
                setSelectedMaster(null);
                setOrderTarget(selectedMaster);
                setProviderMode('master');
              }}
              style={{ ...styles.primaryBtn, width: '100%', marginTop: 14 }}
            >
              Buyurtma berish
            </button>
          </div>
        </div>
      )}

      {ratingOrderId && (
        <div style={styles.reviewModalOverlay}>
          <div style={styles.reviewModal}>
            <h2 style={{ fontSize: 18 }}>Baholang va izohingiz</h2>
            <p style={styles.muted}>Ustaning ishini 1 dan 5 gacha baholang.</p>
            <div style={styles.ratingPicker}>
              {Array.from({ length: 5 }, (_, index) => {
                const score = index + 1;
                return (
                  <button
                    key={score}
                    type="button"
                    aria-label={`${score} yulduz`}
                    onClick={() => setRatingDraft(score)}
                    style={styles.ratingPickerButton}
                  >
                    <Star
                      size={23}
                      fill={score <= ratingDraft ? '#f59e0b' : 'none'}
                      color={score <= ratingDraft ? '#f59e0b' : '#cbd5e1'}
                    />
                  </button>
                );
              })}
            </div>
            <strong style={styles.selectedRatingLabel}>{ratingDraft}/5</strong>
            <textarea
              value={reviewTextDraft}
              onChange={(event) => setReviewTextDraft(event.target.value)}
              placeholder="Usta qanday ishladi? Izoh yozing..."
              style={{ ...styles.input, minHeight: 86, resize: 'vertical', marginTop: 12 }}
            />
            <div style={styles.actionRow}>
              <button
                type="button"
                onClick={() => setRatingOrderId(null)}
                style={styles.dangerBtn}
              >
                Bekor qilish
              </button>
              <button
                type="button"
                onClick={submitOrderReview}
                style={styles.primaryBtn}
              >
                Bahoni saqlash
              </button>
            </div>
          </div>
        </div>
      )}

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
    background: '#182535',
    color: '#f8fafc',
    paddingBottom: 76,
  },
  header: {
    position: 'sticky',
    top: 0,
    zIndex: 20,
    background: '#182535',
    borderBottom: '1px solid #2b3d51',
    padding: '12px 16px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: { fontSize: 18, fontWeight: 800, color: '#f58a1f', marginRight: 4 },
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
    background: '#263a50',
    color: '#dbeafe',
    padding: '3px 8px',
    borderRadius: 999,
  },
  helpBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    fontSize: 13,
    fontWeight: 600,
    color: '#e2e8f0',
    textDecoration: 'none',
    background: '#263a50',
    padding: '6px 10px',
    borderRadius: 999,
  },
  iconHeaderBtn: {
    width: 34,
    height: 34,
    borderRadius: '50%',
    border: 'none',
    background: '#263a50',
    color: '#f8fafc',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  searchBar: {
    maxWidth: 480,
    margin: '0 auto',
    height: 48,
    background: '#213247',
    borderBottom: '1px solid #34495f',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 14px',
  },
  searchInput: {
    flex: 1,
    border: 'none',
    outline: 'none',
    color: '#f8fafc',
    fontSize: 14,
  },
  searchClear: {
    border: 'none',
    background: '#34495f',
    color: '#d1dbe6',
    borderRadius: '50%',
    width: 28,
    height: 28,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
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
  main: { padding: 14, color: '#f8fafc' },
  segment: {
    display: 'flex',
    background: '#223448',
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
  segActive: { background: '#344b63', color: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' },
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
    border: '1px solid #3b5066',
    background: '#223448',
    color: '#e2e8f0',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
  },
  chipActive: { background: '#f58a1f', color: '#fff', borderColor: '#f58a1f' },
  list: { display: 'flex', flexDirection: 'column', gap: 12 },
  providerCount: {
    color: '#b8c4d1',
    fontSize: 12,
    fontWeight: 700,
    padding: '0 2px',
  },
  card: {
    background: '#213247',
    borderRadius: 14,
    padding: 14,
    border: '1px solid #34495f',
    color: '#f8fafc',
  },
  masterCard: {
    background: '#1d2c3b',
    borderRadius: 16,
    padding: 0,
    border: '1px solid rgba(255,255,255,0.1)',
    overflow: 'hidden',
    color: '#f8fafc',
    boxShadow: '0 8px 22px rgba(5,12,22,0.22)',
  },
  masterCardBody: {
    padding: '12px 14px 14px',
  },
  masterMetaRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    fontSize: 13,
  },
  masterCardBottom: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
    paddingTop: 11,
    borderTop: '1px solid rgba(255,255,255,0.13)',
  },
  cardTop: { display: 'flex', justifyContent: 'space-between', gap: 8 },
  nameRow: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  masterAvatar: {
    width: 38,
    height: 38,
    borderRadius: '50%',
    background: '#2563eb',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 800,
  },
  masterNameButton: {
    border: 'none',
    padding: 0,
    background: 'transparent',
    color: '#fff',
    fontSize: 19,
    fontWeight: 700,
    cursor: 'pointer',
    textAlign: 'left',
  },
  favoriteBtn: {
    border: 'none',
    background: 'transparent',
    padding: 2,
    display: 'inline-flex',
    cursor: 'pointer',
  },
  profileHeader: { display: 'flex', alignItems: 'center', gap: 12 },
  profilePhotoLabel: { position: 'relative', cursor: 'pointer', flexShrink: 0 },
  profilePhoto: {
    width: 72,
    height: 72,
    borderRadius: '50%',
    objectFit: 'cover',
  },
  profilePhotoFallback: {
    width: 72,
    height: 72,
    borderRadius: '50%',
    background: '#2563eb',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 28,
    fontWeight: 800,
  },
  photoEditBadge: {
    position: 'absolute',
    bottom: -5,
    left: '50%',
    transform: 'translateX(-50%)',
    whiteSpace: 'nowrap',
    fontSize: 9,
    fontWeight: 700,
    color: '#fff',
    background: '#163254',
    padding: '3px 6px',
    borderRadius: 999,
  },
  profileSectionTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 15,
    marginBottom: 8,
  },
  settingRow: {
    minHeight: 36,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderBottom: '1px solid #34495f',
    fontSize: 13,
  },
  iconDangerBtn: {
    border: 'none',
    background: '#482a35',
    color: '#fca5a5',
    borderRadius: 8,
    padding: 6,
    cursor: 'pointer',
  },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 },
  statBox: {
    background: '#26394c',
    border: '1px solid #3b5066',
    borderRadius: 10,
    padding: 10,
    color: '#f8fafc',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 2,
  },
  reviewBox: {
    borderTop: '1px solid #34495f',
    paddingTop: 8,
    marginTop: 8,
  },
  verifiedBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 3,
    fontSize: 11,
    fontWeight: 600,
    color: '#6ee7b7',
    background: '#123b38',
    padding: '2px 6px',
    borderRadius: 999,
  },
  newBadge: {
    fontSize: 11,
    fontWeight: 600,
    color: '#fbbf24',
    background: '#493719',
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
  ratingStars: { display: 'inline-flex', alignItems: 'center', gap: 1, whiteSpace: 'nowrap' },
  ratingStarsButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 1,
    whiteSpace: 'nowrap',
    border: 'none',
    background: 'transparent',
    padding: 0,
    cursor: 'pointer',
  },
  masterRating: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: 3,
    minWidth: 88,
    fontSize: 12,
  },
  masterReviews: {
    marginTop: 10,
    paddingTop: 8,
    borderTop: '1px solid rgba(255,255,255,0.12)',
  },
  masterReview: {
    background: '#26394c',
    borderRadius: 9,
    padding: '7px 9px',
    marginTop: 6,
  },
  reviewHeading: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    fontSize: 12,
    color: '#f8fafc',
  },
  reviewScore: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 3,
    color: '#fbbf24',
    fontWeight: 700,
  },
  reviewModalOverlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 90,
    background: 'rgba(15, 23, 42, .6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  reviewModal: {
    width: '100%',
    maxWidth: 420,
    background: '#213247',
    color: '#f8fafc',
    border: '1px solid #34495f',
    borderRadius: 18,
    padding: 20,
    boxShadow: '0 20px 50px rgba(15, 23, 42, .22)',
  },
  ratingPicker: {
    display: 'flex',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 2,
    marginTop: 18,
  },
  ratingPickerButton: {
    width: 30,
    height: 34,
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedRatingLabel: {
    display: 'block',
    textAlign: 'center',
    color: '#fbbf24',
    marginTop: 4,
  },
  masterDetailIdentity: { display: 'flex', alignItems: 'center', gap: 10 },
  masterDetailAvatar: {
    width: 54,
    height: 54,
    borderRadius: '50%',
    objectFit: 'cover',
  },
  masterDetailAvatarFallback: {
    width: 54,
    height: 54,
    borderRadius: '50%',
    background: '#2563eb',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 22,
    fontWeight: 800,
  },
  masterDetailSkill: {
    marginTop: 12,
    fontSize: 13,
    lineHeight: 1.5,
    color: '#c4d0dc',
  },
  masterDetailRating: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 12,
  },
  masterDetailCardNumber: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    padding: 10,
    borderRadius: 10,
    background: '#26394c',
    color: '#f8fafc',
    fontSize: 13,
    fontWeight: 600,
  },
  masterDetailSectionTitle: {
    fontSize: 14,
    marginTop: 18,
    marginBottom: 8,
  },
  masterDetailWorks: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: 8,
  },
  masterDetailWork: {
    border: '1px solid #3b5066',
    background: '#26394c',
    color: '#f8fafc',
    borderRadius: 10,
    overflow: 'hidden',
    textAlign: 'left',
    fontSize: 11,
    fontWeight: 600,
    cursor: 'pointer',
  },
  masterDetailPhone: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    padding: 10,
    borderRadius: 10,
    background: '#1e3a56',
    color: '#93c5fd',
    fontSize: 13,
  },
  masterPhoneLink: {
    color: '#93c5fd',
    fontWeight: 700,
    textDecoration: 'none',
  },
  orderPhoneLink: {
    display: 'block',
    color: '#93c5fd',
    fontWeight: 600,
    marginTop: 4,
    textDecoration: 'none',
  },
  muted: { fontSize: 12, color: '#a8b5c3', marginTop: 2 },
  cardBottom: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTop: '1px solid #34495f',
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
    background: '#213247',
    color: '#e2e8f0',
    padding: 12,
    borderRadius: 12,
    fontSize: 12,
    border: '1px dashed #52677d',
  },
  sectionTitle: { fontSize: 17, fontWeight: 700, marginBottom: 4 },
  workBanner: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 12,
    fontWeight: 600,
    color: '#93c5fd',
    background: '#1e3a56',
    padding: '4px 10px',
    borderRadius: 8,
    marginBottom: 8,
  },
  worksGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: 10,
  },
  workCard: {
    border: '1px solid #34495f',
    borderRadius: 14,
    background: '#213247',
    color: '#f8fafc',
    overflow: 'hidden',
    padding: 0,
    textAlign: 'left',
    cursor: 'pointer',
  },
  workImageWrap: { position: 'relative', height: 110 },
  workImage: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
  afterLabel: {
    position: 'absolute',
    right: 7,
    bottom: 7,
    background: '#2563eb',
    color: '#fff',
    borderRadius: 999,
    padding: '3px 7px',
    fontSize: 10,
    fontWeight: 700,
  },
  beforeLabel: {
    position: 'absolute',
    left: 7,
    bottom: 7,
    background: '#111827',
    color: '#fff',
    borderRadius: 999,
    padding: '3px 7px',
    fontSize: 10,
    fontWeight: 700,
  },
  workCardBody: { padding: 9 },
  workUploadGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: 8,
  },
  workUploadBox: {
    height: 120,
    border: '1px dashed #5b8ab7',
    borderRadius: 12,
    background: '#1e3a56',
    color: '#93c5fd',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    cursor: 'pointer',
    overflow: 'hidden',
  },
  workUploadPreview: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
  },
  workMeta: {
    marginTop: 7,
    display: 'flex',
    flexDirection: 'column',
    gap: 3,
    fontSize: 10,
    color: '#a8b5c3',
  },
  workModalOverlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 80,
    background: 'rgba(15,23,42,.62)',
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  workModal: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '88vh',
    overflowY: 'auto',
    background: '#213247',
    color: '#f8fafc',
    border: '1px solid #34495f',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
  },
  workModalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  closeIcon: {
    border: 'none',
    background: '#34495f',
    color: '#f8fafc',
    borderRadius: '50%',
    width: 32,
    height: 32,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compareSlider: {
    position: 'relative',
    height: 190,
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
  },
  compareImage: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
  emptyBox: {
    background: '#213247',
    padding: 24,
    borderRadius: 14,
    textAlign: 'center',
    color: '#a8b5c3',
    fontSize: 14,
  },
  emptyOrderBox: {
    background: '#213247',
    border: '1px solid #34495f',
    borderRadius: 16,
    padding: '26px 16px',
    textAlign: 'center',
    color: '#f8fafc',
  },
  emptyIllustration: { fontSize: 42, marginBottom: 8 },
  guideCard: {
    background: '#213247',
    borderRadius: 16,
    border: '1px solid #34495f',
    padding: 12,
    color: '#f8fafc',
  },
  guideStep: {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    border: '1px solid #3b5066',
    background: '#26394c',
    color: '#f8fafc',
    borderRadius: 12,
    padding: 10,
    marginTop: 8,
    textAlign: 'left',
  },
  guideStepActive: { borderColor: '#5b8ab7', background: '#1e3a56' },
  guideNumber: {
    width: 30,
    height: 30,
    borderRadius: '50%',
    background: '#2563eb',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 800,
  },
  statusBadge: (status) => ({
    fontSize: 11,
    fontWeight: 700,
    padding: '3px 8px',
    borderRadius: 999,
    height: 'fit-content',
    background:
      status === 'active' ? '#1e3a56' : status === 'completed' ? '#123b38' : '#482a35',
    color:
      status === 'active' ? '#93c5fd' : status === 'completed' ? '#6ee7b7' : '#fca5a5',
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
    background: '#482a35',
    color: '#fca5a5',
    border: '1px solid #713c4c',
    borderRadius: 10,
    padding: '8px 10px',
    fontSize: 12,
    fontWeight: 600,
    cursor: 'pointer',
  },
  ruleList: { paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6 },
  ruleItem: { fontSize: 13, color: '#c4d0dc', lineHeight: 1.45 },
  ruleHeader: {
    width: '100%',
    minHeight: 58,
    border: 'none',
    background: '#26394c',
    color: '#f8fafc',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 14px',
    cursor: 'pointer',
  },
  ruleIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    background: '#1e3a56',
    color: '#93c5fd',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleBody: {
    overflow: 'hidden',
    transition: 'max-height 0.32s ease, opacity 0.25s ease, padding 0.32s ease',
  },
  input: {
    padding: '10px 12px',
    borderRadius: 10,
    border: '1px solid #40556b',
    background: '#26394c',
    color: '#f8fafc',
    fontSize: 13,
  },
  skeletonPage: { display: 'flex', flexDirection: 'column' },
  skeletonSegment: {
    width: '55%',
    height: 32,
    borderRadius: 9,
    background: '#34495f',
  },
  skeletonCircle: {
    width: 42,
    height: 42,
    borderRadius: '50%',
    background: '#34495f',
  },
  skeletonLineLong: {
    height: 12,
    width: '72%',
    borderRadius: 999,
    background: '#34495f',
  },
  skeletonLine: {
    height: 10,
    width: '48%',
    borderRadius: 999,
    background: '#34495f',
    marginTop: 8,
  },
  nav: {
    position: 'fixed',
    bottom: 0,
    left: '50%',
    transform: 'translateX(-50%)',
    width: '100%',
    maxWidth: 480,
    background: '#182535',
    borderTop: '1px solid #2b3d51',
    display: 'flex',
    justifyContent: 'space-around',
    padding: '8px 4px',
    zIndex: 30,
  },
  navIndicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '20%',
    height: 3,
    background: '#f58a1f',
    borderRadius: '0 0 999px 999px',
    transition: 'transform 0.32s cubic-bezier(.22,.61,.36,1)',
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
