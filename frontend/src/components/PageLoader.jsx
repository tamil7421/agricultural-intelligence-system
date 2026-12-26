export default function PageLoader({ label = 'Loading module...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '260px',
        padding: '28px 20px',
        margin: '12px auto',
        borderRadius: '18px',
        background: 'linear-gradient(145deg, rgba(6, 78, 59, 0.08), rgba(16, 185, 129, 0.05))',
        border: '1px solid rgba(16, 185, 129, 0.25)',
        color: '#064e3b',
        gap: '10px',
        textAlign: 'center'
      }}
    >
      <div
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '50%',
          border: '3px solid rgba(16, 185, 129, 0.25)',
          borderTopColor: '#059669',
          animation: 'spin 0.8s linear infinite'
        }}
      />
      <div style={{ fontSize: '14px', fontWeight: '700' }}>{label}</div>
    </div>
  );
}
