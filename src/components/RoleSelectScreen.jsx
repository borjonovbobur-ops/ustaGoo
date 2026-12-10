import React, { useState } from 'react';
import { CheckCircle2, CreditCard, Hammer, Phone, Shield, UserCheck } from 'lucide-react';

function formatCardNumber(digits) {
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

export default function RoleSelectScreen({ onSelectRole, tgUser }) {
  const [step, setStep] = useState('select'); // 'select' | 'client' | 'master'
  const [fullName, setFullName] = useState(tgUser?.first_name || '');
  const [phone, setPhone] = useState('+998 ');
  const [clientLocation, setClientLocation] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [passportId, setPassportId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardOwner, setCardOwner] = useState('');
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
    if (!/^[A-Z]{2}\s?\d{6,7}$/.test(passportId.trim())) {
      setError('Pasport seriya va raqamini to‘g‘ri kiriting (masalan: AE 123456).');
      return;
    }
    if (cardNumber.length < 16 || cardExpiry.length < 4 || !cardOwner.trim()) {
      setError('16 xonali karta raqami, muddati (MM/YY) va karta egasini kiriting.');
      return;
    }
    onSelectRole('master', {
      fullName: fullName.trim(),
      phone: phone.trim(),
      passportId: passportId.replace(/\s+/g, '').toUpperCase(),
      cardOwner: cardOwner.trim().toUpperCase(),
      cardExpiry,
      cardLast4: cardNumber.slice(-4),
    });
  };

  if (step === 'client') {
    return (
      <div style={styles.page}>
        <form onSubmit={handleClientSubmit} style={styles.stack}>
          <div style={styles.sectionCard}>
            <div style={styles.topPills}>
              <span style={styles.bluePill}>UstaGoo</span>
              <span style={styles.greenPill}>Mijoz profili</span>
            </div>
            <h1 style={styles.pageTitle}>Mijoz ma’lumotlari</h1>
            <p style={styles.muted}>
              Usta kelishi va bog‘lanishi uchun ism-familiya, telefon va manzilingizni kiriting.
            </p>
          </div>

          <div style={styles.sectionCard}>
            <label style={styles.fieldLabel}>
              Ism-familiya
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
              Telefon raqami
              <div style={styles.inputWithIcon}>
                <Phone size={15} color="#6b7280" />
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
              Manzil (lokatsiya / tuman, ko‘cha)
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
              Uy / xonadon raqami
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
            <CheckCircle2 size={18} /> Tasdiqlash va kirish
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
      <div style={styles.page}>
        <form onSubmit={handleMasterSubmit} style={styles.stack}>
          <div style={styles.sectionCard}>
            <div style={styles.topPills}>
              <span style={styles.bluePill}>UstaGoo</span>
              <span style={styles.greenPill}>Usta profili</span>
            </div>
            <h1 style={styles.pageTitle}>Pasport va bank kartasi</h1>
            <p style={styles.muted}>
              Buyurtma pullari kartangizga tushishi va shaxsingiz tasdiqlanishi uchun ma’lumotlarni kiriting.
            </p>
          </div>

          <div style={styles.sectionCard}>
            <div style={styles.cardHeader}>
              <Shield size={16} color="#2563eb" />
              <strong>Shaxsiy ma’lumotlar</strong>
            </div>
            <label style={styles.fieldLabel}>
              To‘liq ism-familiya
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
              Telefon raqami
              <div style={styles.inputWithIcon}>
                <Phone size={15} color="#6b7280" />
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
              Pasport seriyasi va raqami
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
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 10, opacity: 0.8 }}>Muddati</div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{cardExpiry || 'MM/YY'}</div>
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

            <div style={styles.twoCols}>
              <label style={{ ...styles.fieldLabel, flex: 1 }}>
                Muddati
                <input
                  type="text"
                  placeholder="08/28"
                  maxLength={5}
                  value={cardExpiry}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, '').slice(0, 4);
                    setCardExpiry(v.length > 2 ? `${v.slice(0, 2)}/${v.slice(2)}` : v);
                  }}
                  style={styles.input}
                  required
                />
              </label>
              <label style={{ ...styles.fieldLabel, flex: 2 }}>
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
            </div>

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
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.logoBadge}>UstaGoo</div>
        <h1 style={styles.title}>
          Assalomu alaykum{tgUser?.first_name ? `, ${tgUser.first_name}` : ''}!
        </h1>
        <p style={styles.subtitle}>
          Uy ustasi yoki kunlik ishchi topish, zakalat to‘lash va buyurtmalarni boshqarish uchun rolingizni tanlang.
        </p>

        <div style={styles.buttons}>
          <button
            type="button"
            onClick={() => {
              setError('');
              setStep('client');
            }}
            style={{ ...styles.roleBtn, ...styles.clientBtn }}
          >
            <UserCheck size={24} />
            <div style={styles.btnText}>
              <span style={styles.btnTitle}>Men mijozman</span>
              <span style={styles.btnDesc}>Usta yoki kunlik ishchi topish</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setError('');
              setStep('master');
            }}
            style={{ ...styles.roleBtn, ...styles.masterBtn }}
          >
            <Hammer size={24} />
            <div style={styles.btnText}>
              <span style={styles.btnTitle}>Men ustaman</span>
              <span style={styles.btnDesc}>Buyurtmalar qabul qilish va navbat</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f4f6f9',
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
    background: '#fff',
    borderRadius: 16,
    padding: 16,
    border: '1px solid #e5e7eb',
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
    background: '#ecfdf5',
    color: '#059669',
    fontSize: 12,
    fontWeight: 600,
    padding: '4px 10px',
    borderRadius: 999,
  },
  pageTitle: { fontSize: 19, fontWeight: 800 },
  muted: { fontSize: 13, color: '#6b7280', lineHeight: 1.45 },
  cardHeader: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 },
  cardHeaderBetween: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  tag: {
    fontSize: 11,
    fontWeight: 600,
    color: '#059669',
    background: '#ecfdf5',
    padding: '3px 8px',
    borderRadius: 999,
  },
  fieldLabel: { display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, fontWeight: 600 },
  hint: { fontSize: 11, color: '#6b7280', fontWeight: 400 },
  input: {
    padding: '10px 12px',
    borderRadius: 10,
    border: '1px solid #d1d5db',
    fontSize: 14,
    width: '100%',
  },
  inputWithIcon: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '0 12px',
    borderRadius: 10,
    border: '1px solid #d1d5db',
    background: '#fff',
  },
  bareInput: { border: 'none', outline: 'none', padding: '10px 0', fontSize: 14, width: '100%' },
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
    background: '#ecfdf5',
    color: '#065f46',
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
    color: '#6b7280',
    fontSize: 13,
    padding: 6,
    cursor: 'pointer',
  },
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    background: 'linear-gradient(135deg, #eff6ff 0%, #f4f6f9 100%)',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    background: '#fff',
    borderRadius: 20,
    padding: 24,
    boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)',
    textAlign: 'center',
  },
  logoBadge: {
    display: 'inline-block',
    background: '#2563eb',
    color: '#fff',
    fontWeight: 700,
    fontSize: 14,
    padding: '6px 14px',
    borderRadius: 999,
    marginBottom: 16,
  },
  title: { fontSize: 22, fontWeight: 700, marginBottom: 8 },
  subtitle: { fontSize: 14, color: '#6b7280', lineHeight: 1.5, marginBottom: 24 },
  buttons: { display: 'flex', flexDirection: 'column', gap: 12 },
  roleBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 14,
    border: '1px solid #e5e7eb',
    cursor: 'pointer',
    textAlign: 'left',
  },
  clientBtn: { background: '#eff6ff', color: '#1d4ed8', borderColor: '#bfdbfe' },
  masterBtn: { background: '#ecfdf5', color: '#047857', borderColor: '#a7f3d0' },
  btnText: { display: 'flex', flexDirection: 'column', gap: 2 },
  btnTitle: { fontSize: 16, fontWeight: 700 },
  btnDesc: { fontSize: 13, opacity: 0.85 },
};
