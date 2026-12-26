import './FarmerDashboard.css';

const CropNutrientBanner = ({
  lang = 'en',
  onToggleLanguage,
  unreadNotifications = 0,
  onNotificationsClick,
  onToggleMobileMenu
}) => {
  return (
    <header className="cnb-banner" aria-label="Crop & Nutrient Management">
      <img
        src="/crop_nutrient_banner.png"
        alt="Web-Based Crop & Nutrient Management — AI-driven Crop Selection & Precision Nutrient Recommendation"
        className="cnb-banner-img"
      />

      <div className="cnb-top-controls">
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
            className="fb-bell-btn cnb-bell-btn"
            onClick={onNotificationsClick}
            title={`${unreadNotifications} unread notification${unreadNotifications === 1 ? '' : 's'}`}
            aria-label="Notifications"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#f59e0b" aria-hidden="true">
              <path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6v-5a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z" />
            </svg>
            {unreadNotifications > 0 && (
              <span className="fb-bell-badge">
                {unreadNotifications > 99 ? '99+' : unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            className="fb-lang-btn cnb-lang-btn"
            onClick={onToggleLanguage}
            aria-label="Switch Language"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="#0ea5e9" />
              <ellipse cx="12" cy="12" rx="4.5" ry="9.5" stroke="#ffffff" strokeWidth="1.5" />
              <path d="M2.5 12h19M4.5 7.5h15M4.5 16.5h15" stroke="#ffffff" strokeWidth="1.3" />
            </svg>
            <span>{lang === 'ta' ? 'English' : 'தமிழ்'}</span>
            <span style={{ fontSize: '10px', opacity: 0.75 }}>⌄</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default CropNutrientBanner;
