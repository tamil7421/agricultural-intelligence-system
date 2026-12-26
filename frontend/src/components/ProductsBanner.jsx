import './FarmerDashboard.css';

const BANNER_CATEGORIES = [
  { id: 'fertilizer', en: 'Fertilizers', ta: 'உரங்கள்' },
  { id: 'pesticide', en: 'Pesticides', ta: 'பூச்சிக்கொல்லிகள்' },
  { id: 'organic', en: 'Organic Products', ta: 'இயற்கை பொருட்கள்' },
  { id: 'soil', en: 'Soil Enhancers', ta: 'மண் வளமூட்டிகள்' },
  { id: 'growth', en: 'Growth Promoters', ta: 'வளர்ச்சி ஊக்குவிப்பிகள்' }
];

const BANNER_INFO_ITEMS = [
  { id: 'crop-fit', category: 'all', sort: 'relevant', en: 'Right Product for Your Crop', ta: 'உங்கள் பயிருக்கான சரியான பொருள்' },
  { id: 'cost-effective', category: 'all', sort: 'price_asc', en: 'Cost-Effective Inputs', ta: 'செலவு குறைந்த உள்ளீடுகள்' },
  { id: 'soil-health', category: 'soil', sort: 'relevant', en: 'Soil Health Improvement', ta: 'மண் வள மேம்பாடு' },
  { id: 'disease-pest', category: 'pesticide', sort: 'relevant', en: 'Disease & Pest Management', ta: 'நோய் மற்றும் பூச்சி மேலாண்மை' },
  { id: 'higher-yield', category: 'all', sort: 'rating', en: 'Higher Yield & Better Quality', ta: 'அதிக மகசூல் & சிறந்த தரம்' }
];

const BANNER_WORKFLOW_STEPS = [
  { id: 'select-crop', tab: 'recommendation', en: 'Select Your Crop', ta: 'உங்கள் பயிரைத் தேர்ந்தெடுக்கவும்' },
  { id: 'soil-farm', tab: 'settings', en: 'Enter Soil / Farm Details', ta: 'மண் / பண்ணை விவரங்களை உள்ளிடவும்' },
  { id: 'get-recs', tab: 'fertilizer', en: 'Get Recommendations', ta: 'பரிந்துரைகளைப் பெறவும்' },
  { id: 'explore-products', action: 'explore', en: 'Explore Suitable Products', ta: 'பொருத்தமான பொருட்களைக் காண்க' }
];

const ProductsBanner = ({
  lang = 'en',
  onToggleLanguage,
  unreadNotifications = 0,
  onNotificationsClick,
  onToggleMobileMenu,
  selectedCategory = 'all',
  onSelectCategory,
  onSelectSort,
  onNavigateTab
}) => {
  const scrollToProducts = () => {
    const el = document.getElementById('prod-listings-grid');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCategoryClick = (catId) => {
    if (typeof onSelectCategory === 'function') {
      onSelectCategory(selectedCategory === catId ? 'all' : catId);
    }
    setTimeout(scrollToProducts, 60);
  };

  const handleInfoClick = (item) => {
    if (typeof onSelectCategory === 'function') {
      onSelectCategory(item.category);
    }
    if (typeof onSelectSort === 'function') {
      onSelectSort(item.sort);
    }
    setTimeout(scrollToProducts, 60);
  };

  const handleWorkflowClick = (step) => {
    if (step.action === 'explore') {
      if (typeof onSelectCategory === 'function') onSelectCategory('all');
      if (typeof onSelectSort === 'function') onSelectSort('relevant');
      setTimeout(scrollToProducts, 60);
      return;
    }
    if (step.tab && typeof onNavigateTab === 'function') {
      onNavigateTab(step.tab);
    }
  };

  return (
    <header className="cdb-banner" aria-label="Product Recommendation">
      <img
        src="/products_recommendation_banner.png"
        alt="Product Recommendation — Crop Input Suggestions for Healthier Crops and Higher Yields"
        className="cdb-banner-img"
      />

      {/* Interactive Transparent Hit-Areas Preserving Existing Banner Artwork */}
      <div
        className="pb-interactive-band pb-categories-band"
        role="group"
        aria-label={lang === 'ta' ? 'தயாரிப்பு வகைகள்' : 'Product Categories'}
      >
        {BANNER_CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat.id;
          const label = lang === 'ta' ? cat.ta : cat.en;
          return (
            <button
              key={cat.id}
              type="button"
              className={`pb-hit-btn${isActive ? ' is-active' : ''}`}
              aria-label={label}
              aria-pressed={isActive}
              title={label}
              onClick={() => handleCategoryClick(cat.id)}
            />
          );
        })}
      </div>

      <div
        className="pb-interactive-band pb-info-band"
        role="group"
        aria-label={lang === 'ta' ? 'பரிந்துரை தகவல்கள்' : 'Recommendation Information'}
      >
        {BANNER_INFO_ITEMS.map((item) => {
          const label = lang === 'ta' ? item.ta : item.en;
          return (
            <button
              key={item.id}
              type="button"
              className="pb-hit-btn"
              aria-label={label}
              title={label}
              onClick={() => handleInfoClick(item)}
            />
          );
        })}
      </div>

      <div
        className="pb-interactive-band pb-workflow-band"
        role="group"
        aria-label={lang === 'ta' ? 'பரிந்துரை செயல்முறை' : 'Recommendation Workflow'}
      >
        {BANNER_WORKFLOW_STEPS.map((step) => {
          const label = lang === 'ta' ? step.ta : step.en;
          return (
            <button
              key={step.id}
              type="button"
              className="pb-hit-btn"
              aria-label={label}
              title={label}
              onClick={() => handleWorkflowClick(step)}
            />
          );
        })}
      </div>

      <div className="cdb-top-controls">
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

        <div className="cdb-controls-pill">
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

          <span className="cdb-divider" aria-hidden="true" />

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

export default ProductsBanner;
