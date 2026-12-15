import React, { useState } from 'react';
import { X, Calendar, CreditCard, MapPin, Phone } from 'lucide-react';
import {
  calculateOrderPrices,
  formatSum,
  getArrivalDate,
} from '../utils/calculations';

export default function OrderModal({ target, mode, onClose, onConfirm }) {
  const [volume, setVolume] = useState(mode === 'master' ? 25 : 1);
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Click');
  const [receiptName, setReceiptName] = useState('');
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState('');

  if (!target) return null;

  const unitPrice = mode === 'master' ? target.m2Price : target.dailyPrice;
  const totalPrice = Math.max(1, Number(volume) || 1) * unitPrice;
  const { zakalat, remaining } = calculateOrderPrices(totalPrice);
  const arrivalDate = getArrivalDate(target.queueDays || 0);

  const handleReceiptChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setReceiptFile(null);
    setReceiptName('');
    setReceiptError('');
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setReceiptError('Chek fayli 10 MB dan kichik bo‘lishi kerak.');
      return;
    }

    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf && !file.type.startsWith('image/')) {
      setReceiptError('Chek rasm yoki PDF bo‘lishi kerak.');
      return;
    }

    setReceiptLoading(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Chek faylini o‘qib bo‘lmadi.'));
        reader.readAsDataURL(file);
      });
      const base64 = String(dataUrl).split(',')[1] || '';
      if (!base64) throw new Error('Chek faylini o‘qib bo‘lmadi.');
      setReceiptFile({
        fileName: file.name,
        mimeType: isPdf ? 'application/pdf' : file.type,
        base64,
      });
      setReceiptName(file.name);
    } catch (error) {
      setReceiptError(error.message);
    } finally {
      setReceiptLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!address.trim()) return;
    if (!receiptFile) {
      setReceiptError('Buyurtmani yuborish uchun chek rasm yoki PDF faylini tanlang.');
      return;
    }
    onConfirm({
      id: `ORD-${Date.now().toString().slice(-5)}`,
      mode,
      providerId: target.id,
      providerName: target.fullName,
      providerPhone: target.phone || '',
      categoryName: target.categoryName,
      volume: Number(volume) || 1,
      unit: mode === 'master' ? 'm²' : 'ishchi/kun',
      totalPrice,
      zakalat,
      remaining,
      address: address.trim(),
      paymentMethod,
      masterCardLast4: target.cardLast4 || '0000',
      receiptName: receiptName || 'Chek yuklanmadi',
      receipt: receiptFile,
      arrivalDate,
      status: 'active',
      rating: null,
    });
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <div>
            <h3 style={styles.title}>Buyurtma berish</h3>
            <p style={styles.sub}>
              {target.fullName} · {target.categoryName}
            </p>
            {target.phone && (
              <a href={`tel:${target.phone}`} style={styles.phoneLink}>
                <Phone size={14} /> {target.phone}
              </a>
            )}
          </div>
          <button type="button" onClick={onClose} style={styles.closeBtn}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <label style={styles.label}>
            {mode === 'master' ? 'Ish hajmi (m² yoki nuqta)' : 'Ishchilar soni / kun'}
            <input
              type="number"
              min="1"
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              style={styles.input}
              required
            />
          </label>

          <label style={styles.label}>
            <span style={styles.labelRow}>
              <MapPin size={14} /> Manzil
            </span>
            <input
              type="text"
              placeholder="Masalan: Chilonzor 9-kvartal, 12-uy"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              style={styles.input}
              required
            />
          </label>

          <div style={styles.label}>
            <span style={styles.labelRow}>
              <CreditCard size={14} /> Zakalat to‘lov usuli (40%)
            </span>
            <div style={styles.payRow}>
              {['Click', 'Payme'].map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  style={{
                    ...styles.payBtn,
                    ...(paymentMethod === method ? styles.payBtnActive : {}),
                  }}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>

          <div style={styles.summary}>
            <div style={styles.sumRow}>
              <span>Umumiy narx:</span>
              <strong>{formatSum(totalPrice)}</strong>
            </div>
            <div style={styles.sumRow}>
              <span>Hozir to‘lanadigan zakalat (40%):</span>
              <strong style={{ color: '#60a5fa' }}>{formatSum(zakalat)}</strong>
            </div>
            <div style={styles.sumRow}>
              <span>Ish tugagach (60%):</span>
              <span>{formatSum(remaining)}</span>
            </div>
            <div style={{ ...styles.sumRow, marginTop: 6, color: '#6ee7b7' }}>
              <span style={styles.labelRow}>
                <Calendar size={14} /> Kelish sanasi (navbat bo‘yicha):
              </span>
              <strong>{arrivalDate}</strong>
            </div>
            {target.cardLast4 && (
              <div style={styles.sumRow}>
                <span>Usta kartasi:</span>
                <strong>**** {target.cardLast4}</strong>
              </div>
            )}
            {target.cardLast4 && (
              <p style={styles.cardNotice}>
                To‘liq karta raqami saqlanmaydi. To‘lovdan oldin usta bilan telefon orqali bog‘laning.
              </p>
            )}
          </div>

          <label style={styles.label}>
            To‘lov chekini yuklang (rasm yoki PDF)
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => void handleReceiptChange(e)}
              style={styles.input}
              required
            />
            {receiptLoading && (
              <span style={{ fontSize: 12, color: '#93c5fd' }}>Chek o‘qilmoqda...</span>
            )}
            {receiptName && (
              <span style={{ fontSize: 12, color: '#6ee7b7' }}>
                Tanlandi: {receiptName}
              </span>
            )}
            {receiptError && (
              <span style={{ fontSize: 12, color: '#fca5a5' }}>{receiptError}</span>
            )}
          </label>

          <button type="submit" disabled={receiptLoading} style={styles.submitBtn}>
            {receiptLoading
              ? 'Chek o‘qilmoqda...'
              : `${paymentMethod} orqali ${formatSum(zakalat)} zakalat to‘lash`}
          </button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(15, 23, 42, 0.55)',
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
    zIndex: 50,
  },
  modal: {
    width: '100%',
    maxWidth: 480,
    background: '#213247',
    color: '#f8fafc',
    border: '1px solid #34495f',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '90vh',
    overflowY: 'auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  title: { fontSize: 18, fontWeight: 700 },
  sub: { fontSize: 13, color: '#a8b5c3', marginTop: 2 },
  phoneLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
    color: '#93c5fd',
    fontSize: 13,
    fontWeight: 600,
    textDecoration: 'none',
  },
  closeBtn: {
    background: '#34495f',
    color: '#f8fafc',
    border: 'none',
    borderRadius: 999,
    padding: 6,
    cursor: 'pointer',
  },
  form: { display: 'flex', flexDirection: 'column', gap: 14 },
  label: { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600 },
  labelRow: { display: 'inline-flex', alignItems: 'center', gap: 5 },
  input: {
    padding: '10px 12px',
    borderRadius: 10,
    border: '1px solid #40556b',
    background: '#26394c',
    color: '#f8fafc',
    fontSize: 14,
  },
  payRow: { display: 'flex', gap: 8 },
  payBtn: {
    flex: 1,
    padding: '10px',
    borderRadius: 10,
    border: '1px solid #40556b',
    background: '#26394c',
    color: '#e2e8f0',
    fontWeight: 600,
    cursor: 'pointer',
  },
  payBtnActive: {
    background: '#1e3a56',
    borderColor: '#5b8ab7',
    color: '#93c5fd',
  },
  summary: {
    background: '#26394c',
    borderRadius: 12,
    padding: 12,
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    fontSize: 13,
  },
  cardNotice: {
    color: '#a8b5c3',
    fontSize: 11,
    lineHeight: 1.4,
    marginTop: 2,
  },
  sumRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  submitBtn: {
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    borderRadius: 12,
    padding: '13px 16px',
    fontSize: 15,
    fontWeight: 700,
    cursor: 'pointer',
  },
};
