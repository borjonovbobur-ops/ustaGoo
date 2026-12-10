import React from 'react';
import { Hammer, UserCheck } from 'lucide-react';

export default function RoleSelectScreen({ onSelectRole, tgUser }) {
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
            onClick={() => onSelectRole('client')}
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
            onClick={() => onSelectRole('master')}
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
  title: {
    fontSize: 22,
    fontWeight: 700,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 1.5,
    marginBottom: 24,
  },
  buttons: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  roleBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 14,
    border: '1px solid #e5e7eb',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'transform 0.15s ease',
  },
  clientBtn: {
    background: '#eff6ff',
    color: '#1d4ed8',
    borderColor: '#bfdbfe',
  },
  masterBtn: {
    background: '#ecfdf5',
    color: '#047857',
    borderColor: '#a7f3d0',
  },
  btnText: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  btnTitle: {
    fontSize: 16,
    fontWeight: 700,
  },
  btnDesc: {
    fontSize: 13,
    opacity: 0.85,
  },
};
