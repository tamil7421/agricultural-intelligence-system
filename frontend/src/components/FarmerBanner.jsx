import './FarmerDashboard.css';

const FarmerBanner = ({
  lang = 'en',
  onToggleLanguage,
  unreadNotifications = 0,
  onNotificationsClick,
  onToggleMobileMenu
}) => {
  return (
    <header className="fb-banner">
      <div className="fb-top-controls">
        <div className="fb-left-controls">
          <button
            type="button"
            className="fb-hamburger"
            aria-label="Toggle Navigation"
            onClick={onToggleMobileMenu}
          >
            ☰
          </button>
        </div>

        <div className="fb-right-controls">
          <button
            type="button"
            className="fb-bell-btn"
            onClick={onNotificationsClick}
            title={`${unreadNotifications} unread notification${unreadNotifications === 1 ? '' : 's'}`}
            aria-label="Notifications"
          >
            <span>🔔</span>
            {unreadNotifications > 0 && (
              <span className="fb-bell-badge">
                {unreadNotifications > 99 ? '99+' : unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            className="fb-lang-btn"
            onClick={onToggleLanguage}
          >
            <span>🌐</span>
            <span>{lang === 'ta' ? 'English' : 'தமிழ்'}</span>
            <span style={{ fontSize: '10px' }}>▼</span>
          </button>
        </div>
      </div>

      <div className="fb-center-content">
        <div className="fb-scene-icons" aria-hidden="true">
          <div className="fb-tech-badge" title="Precision Drone">🚁</div>
          <div className="fb-tech-badge" title="Smart Tractor">🚜</div>
        </div>

        <div className="fb-title-block">
          <div className="fb-pill-kicker">WEB-BASED</div>
          <h1 className="fb-title">WEB-BASED AGRICULTURAL INTELLIGENCE SYSTEM</h1>
          <div className="fb-subtitle">
            {lang === 'ta'
              ? 'திட்டமிடுங்கள் • கண்காணியுங்கள் • நிர்வகியுங்கள் • மகசூலை மேம்படுத்துங்கள்'
              : 'Plan • Monitor • Manage • Optimize Your Farm'}
          </div>
        </div>

        <div className="fb-scene-icons" aria-hidden="true">
          <div className="fb-tech-badge" title="Crop Tech">🌱</div>
          <div className="fb-tech-badge" title="Weather Sensing">🌦️</div>
          <div className="fb-tech-badge" title="Market Analytics">📊</div>
        </div>
      </div>
    </header>
  );
};

export default FarmerBanner;
