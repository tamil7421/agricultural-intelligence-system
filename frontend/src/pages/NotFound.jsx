import { useNavigate } from 'react-router-dom';

const NotFound = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');
  const isAdmin = token && role === 'Admin';

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#f1f5f9',
      padding: '24px',
      fontFamily: "'Segoe UI', Inter, system-ui, -apple-system, sans-serif"
    }}>
      <div style={{
        maxWidth: '560px',
        width: '100%',
        backgroundColor: '#ffffff',
        borderRadius: '20px',
        padding: '48px 36px',
        textAlign: 'center',
        boxShadow: '0 10px 30px rgba(0,0,0,0.06)',
        border: '1px solid #e2e8f0'
      }}>
        <div style={{
          width: '84px',
          height: '84px',
          borderRadius: '24px',
          backgroundColor: '#ecfdf5',
          border: '2px solid #a7f3d0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '40px',
          margin: '0 auto 24px',
          boxShadow: '0 4px 12px rgba(16, 185, 129, 0.15)'
        }}>
          🌱
        </div>

        <div style={{
          display: 'inline-block',
          padding: '4px 14px',
          borderRadius: '20px',
          backgroundColor: '#fee2e2',
          color: '#dc2626',
          fontSize: '13px',
          fontWeight: '800',
          letterSpacing: '0.5px',
          marginBottom: '12px'
        }}>
          404 ERROR
        </div>

        <h1 style={{
          margin: '0 0 12px',
          fontSize: '28px',
          fontWeight: '800',
          color: '#0f172a',
          letterSpacing: '-0.3px'
        }}>
          Page Not Found
        </h1>

        <p style={{
          margin: '0 0 32px',
          fontSize: '15px',
          color: '#64748b',
          lineHeight: '1.6'
        }}>
          The page or agricultural module you requested does not exist or may have been moved.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {isAdmin ? (
            <button
              onClick={() => navigate('/admin')}
              style={{
                width: '100%',
                padding: '14px 24px',
                borderRadius: '12px',
                backgroundColor: '#10b981',
                color: '#ffffff',
                border: 'none',
                fontSize: '15px',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                transition: 'all 0.2s ease'
              }}
            >
              <span>🏠</span>
              <span>Return to Admin Dashboard</span>
            </button>
          ) : (
            <button
              onClick={() => navigate('/')}
              style={{
                width: '100%',
                padding: '14px 24px',
                borderRadius: '12px',
                backgroundColor: '#059669',
                color: '#ffffff',
                border: 'none',
                fontSize: '15px',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.3)',
                transition: 'all 0.2s ease'
              }}
            >
              <span>🏠</span>
              <span>Return to Farmer Dashboard</span>
            </button>
          )}

          <button
            onClick={() => navigate('/login')}
            style={{
              width: '100%',
              padding: '12px 24px',
              borderRadius: '12px',
              backgroundColor: '#f8fafc',
              color: '#475569',
              border: '1px solid #cbd5e1',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            <span>🔐</span>
            <span>Switch Account / Login</span>
          </button>
        </div>

        <div style={{ marginTop: '28px', borderTop: '1px solid #f1f5f9', paddingTop: '16px', fontSize: '12.5px', color: '#94a3b8' }}>
          Web-Based Agricultural Intelligence System
        </div>
      </div>
    </div>
  );
};

export default NotFound;
