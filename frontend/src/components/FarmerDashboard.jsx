import { useEffect, useMemo, useState } from 'react';
import CropImage from './CropImage';
import { apiFetch } from '../utils/apiFetch';
import './FarmerDashboard.css';
import { API_BASE_URL } from '../config/apiConfig';

const TEXT = {
  en: {
    quickCropNutrient: 'Crop & Nutrient Mgmt',
    quickDisease: 'Disease Detector',
    quickCalendar: 'Crop Calendar & Activity Planner',
    quickHarvest: 'Harvest & Post-Harvest Mgmt',
    quickWaste: 'Agricultural Waste Mgmt',
    quickAi: 'AI Assistant',
    myCropStatus: 'My Crop Status',
    viewAll: 'View All',
    stageNotConfigured: 'Stage / schedule not configured.',
    sharedLandLabel: 'Farm Area',
    latestRecLabel: 'Latest AI Crop Rec',
    latestScanLabel: 'Latest Leaf Scan',
    noCropsTitle: 'No registered crops configured yet',
    noCropsSub: 'Add your crops and land size in Settings or run Crop & Nutrient Management.',
    btnConfigureCrops: 'Configure in Settings',
    todaysActivities: "Today's Farm Activities",
    recentRecordsPill: 'Recent History',
    noActivitiesTitle: 'No activity records yet',
    noActivitiesSub: 'Your verified crop, fertilizer, disease, and weather actions will appear here.',
    addNewActivity: '+ Add New Activity',
    cropCalendarTitle: 'Crop Calendar',
    thisMonth: 'Monthly Log',
    viewCalendar: 'View Calendar',
    calEmptyMonth: 'No recorded farm events in this month.',
    legCrop: 'Crop Recommendation',
    legFert: 'Fertilizer Plan',
    legDisease: 'Disease Scan',
    legActivity: 'Activity Log',
    todaysWeather: "Today's Weather",
    humidity: 'Humidity',
    wind: 'Wind',
    rainChance: 'Rain Chance',
    weatherLoading: 'Fetching live Open-Meteo weather...',
    farmProgress: 'Farm Progress',
    completed: 'Completed',
    remaining: 'Remaining',
    progressProfile: 'Profile & Farm Setup',
    progressModules: 'Agri Modules Used',
    progressRecords: 'Total Logged Records',
    progressNote: 'Calculated from your real farm profile & module records.',
    quickReports: 'Quick Reports',
    cropReport: 'Crop Report',
    harvestReport: 'Harvest Report',
    wasteReport: 'Waste Report',
    pendingModule: 'Pending Module',
    openReportHint: 'Open Smart Report',
    wasteSummaryTitle: 'Agricultural Waste Management',
    wasteGenLbl: 'Total Waste Generated',
    wasteUtilLbl: 'Waste Utilization Rate',
    wasteRecLbl: 'Waste Recycled',
    wasteCompLbl: 'Compost Produced',
    wasteIssuesLbl: 'Pending Waste Issues',
    wasteManageBtn: 'Manage Waste →',
    wasteEmptyHint: 'No agricultural waste records registered yet.'
  },
  ta: {
    quickCropNutrient: 'பயிர் & ஊட்டச்சத்து மேலாண்மை',
    quickDisease: 'பயிர் நோய் கண்டறிதல்',
    quickCalendar: 'பயிர் நாள்காட்டி & செயல்பாடு',
    quickHarvest: 'அறுவடை & பிந்தைய மேலாண்மை',
    quickWaste: 'வேளாண் கழிவு மேலாண்மை',
    quickAi: 'AI உதவியாளர்',
    myCropStatus: 'என் பயிர் நிலை',
    viewAll: 'அனைத்தையும் காண்க',
    stageNotConfigured: 'வளர்ச்சி நிலை / அட்டவணை இன்னும் அமைக்கப்படவில்லை.',
    sharedLandLabel: 'நில அளவு',
    latestRecLabel: 'சமீபத்திய பயிர் பரிந்துரை',
    latestScanLabel: 'சமீபத்திய இலை ஆய்வு',
    noCropsTitle: 'பதிவு செய்யப்பட்ட பயிர்கள் இல்லை',
    noCropsSub: 'அமைப்புகளில் உங்கள் பயிர்கள் மற்றும் நில அளவைச் சேர்க்கவும்.',
    btnConfigureCrops: 'அமைப்புகளில் சேர்க்க',
    todaysActivities: 'இன்றைய பண்ணை செயல்பாடுகள்',
    recentRecordsPill: 'சமீபத்திய பதிவுகள்',
    noActivitiesTitle: 'செயல்பாட்டு பதிவுகள் இல்லை',
    noActivitiesSub: 'உங்கள் பயிர், உரம், நோய் மற்றும் வானிலை செயல்பாடுகள் இங்கே தோன்றும்.',
    addNewActivity: '+ புதிய செயல்பாடு சேர்',
    cropCalendarTitle: 'பயிர் நாள்காட்டி',
    thisMonth: 'மாதாந்திர பதிவு',
    viewCalendar: 'நாள்காட்டியைக் காண்க',
    calEmptyMonth: 'இந்த மாதத்தில் பண்ணை பதிவுகள் எதுவும் இல்லை.',
    legCrop: 'பயிர் பரிந்துரை',
    legFert: 'உரத் திட்டம்',
    legDisease: 'நோய் ஆய்வு',
    legActivity: 'செயல்பாட்டுப் பதிவு',
    todaysWeather: 'இன்றைய வானிலை',
    humidity: 'ஈரப்பதம்',
    wind: 'காற்று',
    rainChance: 'மழை வாய்ப்பு',
    weatherLoading: 'நேரடி வானிலை தரவு பெறப்படுகிறது...',
    farmProgress: 'பண்ணை முன்னேற்றம்',
    completed: 'முடிந்தது',
    remaining: 'மீதமுள்ளது',
    progressProfile: 'சுயவிவரம் & பண்ணை அமைப்பு',
    progressModules: 'பயன்படுத்திய தொகுதிகள்',
    progressRecords: 'மொத்தப் பதிவுகள்',
    progressNote: 'உங்கள் உண்மையான பண்ணை சுயவிவரம் & பதிவுகளிலிருந்து கணக்கிடப்பட்டது.',
    quickReports: 'விரைவு அறிக்கைகள்',
    cropReport: 'பயிர் அறிக்கை',
    harvestReport: 'அறுவடை அறிக்கை',
    wasteReport: 'கழிவு அறிக்கை',
    pendingModule: 'நிலுவை தொகுதி',
    openReportHint: 'ஸ்மார்ட் அறிக்கையைத் திற',
    wasteSummaryTitle: 'வேளாண் கழிவு மேலாண்மை',
    wasteGenLbl: 'மொத்த கழிவு அளவு',
    wasteUtilLbl: 'கழிவு பயன்பாட்டு விகிதம்',
    wasteRecLbl: 'மறுசுழற்சி செய்யப்பட்ட கழிவு',
    wasteCompLbl: 'உற்பத்தி செய்யப்பட்ட உரம்',
    wasteIssuesLbl: 'நிலுவை சிக்கல்கள்',
    wasteManageBtn: 'கழிவு மேலாண்மை →',
    wasteEmptyHint: 'வேளாண் கழிவு பதிவுகள் இன்னும் இல்லை.'
  }
};

const DOW_LABELS = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  ta: ['ஞாயி', 'திங்', 'செவ்', 'புத', 'வியா', 'வெள்', 'சனி']
};

const FarmerDashboard = ({
  lang = 'en',
  farmerProfile,
  farmDetails,
  dashboardData,
  dashboardLoading = false,
  farmerMyData,
  reportWeather,
  onNavigateTab
}) => {
  const t = TEXT[lang] || TEXT.en;
  const now = new Date();
  const [calMonth, setCalMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
  const [wasteSummary, setWasteSummary] = useState(null);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('token');
    if (!token) return undefined;
    apiFetch(`${API_BASE_URL}/api/waste/overview`, {
      headers: { Authorization: `Bearer ${token}`, 'x-auth-token': token }
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json?.success) setWasteSummary(json);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Real registered crops & farm area from MongoDB User.farmDetails
  const activeFarm = useMemo(
    () => farmDetails || farmerProfile?.farmDetails || {},
    [farmDetails, farmerProfile]
  );
  const registeredCrops = Array.isArray(activeFarm.mainCrops)
    ? activeFarm.mainCrops.filter((c) => typeof c === 'string' && c.trim())
    : [];
  const latestCropRec = dashboardData?.kpis?.latestCropRecommendation || farmerMyData?.crop?.records?.[0] || null;
  const latestDisease = dashboardData?.kpis?.latestDetection || farmerMyData?.disease?.records?.[0] || null;
  const recentActivities = useMemo(
    () => (Array.isArray(dashboardData?.recentActivities) ? dashboardData.recentActivities : []),
    [dashboardData]
  );

  // Genuine Calendar Events mapped from existing MongoDB timestamps ONLY
  const calendarEventMap = useMemo(() => {
    const map = {};
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();

    const addTimestamp = (rawDate, type, label) => {
      if (!rawDate) return;
      const d = new Date(rawDate);
      if (Number.isNaN(d.getTime())) return;
      if (d.getFullYear() === year && d.getMonth() === month) {
        const day = d.getDate();
        if (!map[day]) map[day] = { type, labels: [] };
        map[day].labels.push(label);
      }
    };

    (farmerMyData?.crop?.records || []).forEach((r) =>
      addTimestamp(r.createdAt, 'ev-crop', `${t.legCrop}: ${r.recommendedCrop || ''}`)
    );
    (farmerMyData?.fertilizer?.records || []).forEach((r) =>
      addTimestamp(r.date || r.createdAt, 'ev-fert', `${t.legFert}: ${r.cropName || ''}`)
    );
    (farmerMyData?.disease?.records || []).forEach((r) =>
      addTimestamp(r.date || r.createdAt, 'ev-disease', `${t.legDisease}: ${r.cropName || ''}`)
    );
    recentActivities.forEach((a) =>
      addTimestamp(a.createdAt, 'ev-activity', `${a.module || t.legActivity}: ${a.action || ''}`)
    );

    return map;
  }, [calMonth, farmerMyData, recentActivities, t.legCrop, t.legFert, t.legDisease, t.legActivity]);

  const calendarCells = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstDow = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDow; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [calMonth]);

  const monthEventCount = Object.keys(calendarEventMap).length;

  /**
   * TRANSPARENT FARM PROGRESS FORMULA (Safeguard 3 — Zero Hardcoded Percentages)
   * 1. Farmer Profile & District configured: 15%
   * 2. Farm Details configured (mainCrops + landSize + soilType): 25%
   * 3. Disease Detection module used (count > 0 or latestDetection): 20%
   * 4. Crop Recommendation module used (count > 0 or latestCropRecommendation): 20%
   * 5. Fertilizer Recommendation module used (count > 0 or latestFertilizerRecommendation): 20%
   * Total = sum of genuinely completed milestones (0% to 100%).
   */
  const progressStats = useMemo(() => {
    const hasProfile = Boolean((farmerProfile?.name || dashboardData?.farmer?.name) && (farmerProfile?.district || activeFarm?.district));
    const hasFarmSetup = Boolean(registeredCrops.length > 0 && activeFarm?.landSize && activeFarm?.soilType);
    const diseaseCount = farmerMyData?.disease?.count || (latestDisease ? 1 : 0);
    const cropCount = farmerMyData?.crop?.count || (latestCropRec ? 1 : 0);
    const fertCount = farmerMyData?.fertilizer?.count || (dashboardData?.kpis?.latestFertilizerRecommendation ? 1 : 0);

    let pct = 0;
    if (hasProfile) pct += 15;
    if (hasFarmSetup) pct += 25;
    if (diseaseCount > 0) pct += 20;
    if (cropCount > 0) pct += 20;
    if (fertCount > 0) pct += 20;

    const modulesUsed = [diseaseCount > 0, cropCount > 0, fertCount > 0].filter(Boolean).length;
    const totalRecords = diseaseCount + cropCount + fertCount;

    return {
      pct,
      remainingPct: 100 - pct,
      hasProfile,
      hasFarmSetup,
      modulesUsed,
      totalRecords
    };
  }, [farmerProfile, dashboardData, activeFarm, registeredCrops.length, farmerMyData, latestDisease, latestCropRec]);

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressStats.pct / 100) * circumference;

  const rainChance =
    reportWeather?.hourly?.precipitationProbability?.[0] ??
    reportWeather?.daily?.precipitationProbabilityMax?.[0] ??
    null;

  const quickAccessCards = [
    { id: 'recommendation', icon: '🌱', title: t.quickCropNutrient, cls: 'fd-pastel-mint' },
    { id: 'detection', icon: '🐞', title: t.quickDisease, cls: 'fd-pastel-yellow' },
    { id: 'calendar', icon: '📅', title: t.quickCalendar, cls: 'fd-pastel-sky' },
    { id: 'harvest', icon: '🧺', title: t.quickHarvest, cls: 'fd-pastel-orange' },
    { id: 'waste', icon: '♻️', title: t.quickWaste, cls: 'fd-pastel-lavender' },
    { id: 'chatbot', icon: '🤖', title: t.quickAi, cls: 'fd-pastel-sky' }
  ];

  const getActivityIcon = (mod = '') => {
    if (mod.includes('Disease') || mod.includes('Detection')) return '🌿';
    if (mod.includes('Fertilizer')) return '🪴';
    if (mod.includes('Crop')) return '🌱';
    if (mod.includes('Weather')) return '⛅';
    if (mod.includes('Scheme')) return '🏛️';
    if (mod.includes('Chat') || mod.includes('AI')) return '🤖';
    if (mod.includes('Market')) return '📊';
    if (mod.includes('Product')) return '🛒';
    return '📋';
  };

  return (
    <div className="fd-container">
      {/* ROW 1: SIX QUICK ACCESS CARDS */}
      <section className="fd-quick-grid" aria-label="Quick Access Modules">
        {quickAccessCards.map((card) => (
          <button
            key={card.id}
            type="button"
            className={`fd-quick-card ${card.cls}`}
            onClick={() => onNavigateTab(card.id)}
          >
            <div className="fd-quick-icon">{card.icon}</div>
            <div className="fd-quick-title">{card.title}</div>
          </button>
        ))}
      </section>

      {/* ROW 2: MY CROP STATUS | TODAY'S FARM ACTIVITIES | CROP CALENDAR */}
      <section className="fd-widget-grid">
        {/* Card 1: My Crop Status */}
        <article className="fd-card">
          <div className="fd-card-header">
            <div className="fd-card-title-wrap">
              <span style={{ fontSize: '18px' }}>🌱</span>
              <h3 className="fd-card-title">{t.myCropStatus}</h3>
            </div>
            <button
              type="button"
              className="fd-pill-btn"
              onClick={() => onNavigateTab('recommendation')}
            >
              {t.viewAll}
            </button>
          </div>

          {registeredCrops.length > 0 ? (
            <div className="fd-crop-list">
              {registeredCrops.slice(0, 3).map((cropName, idx) => (
                <div
                  key={`${cropName}-${idx}`}
                  className="fd-crop-row"
                  onClick={() => onNavigateTab('recommendation')}
                >
                  <CropImage
                    cropName={cropName}
                    lang={lang}
                    className="fd-crop-thumb"
                  />
                  <div className="fd-crop-info">
                    <div className="fd-crop-name">{cropName}</div>
                    <div className="fd-crop-meta">
                      {activeFarm.landSize
                        ? `${activeFarm.landSize} ${activeFarm.landUnit || 'Acres'} • `
                        : ''}
                      {t.stageNotConfigured}
                    </div>
                  </div>
                  <span className="fd-status-chip neutral">›</span>
                </div>
              ))}
              {latestCropRec?.recommendedCrop && (
                <div style={{ fontSize: '11.5px', color: '#065f46', fontWeight: '700', padding: '2px 4px' }}>
                  🌾 {t.latestRecLabel}: {latestCropRec.recommendedCrop}
                </div>
              )}
            </div>
          ) : (
            <div className="fd-empty-box" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '8px' }}>
              <div style={{ fontSize: '24px' }}>🌾</div>
              <div style={{ fontWeight: '800', color: '#064E32' }}>{t.noCropsTitle}</div>
              <div>{t.noCropsSub}</div>
              {latestCropRec?.recommendedCrop && (
                <div style={{ fontSize: '11.5px', color: '#065f46', fontWeight: '700' }}>
                  {t.latestRecLabel}: {latestCropRec.recommendedCrop}
                </div>
              )}
              {latestDisease?.cropName && (
                <div style={{ fontSize: '11.5px', color: '#0369a1', fontWeight: '700' }}>
                  {t.latestScanLabel}: {latestDisease.cropName} ({latestDisease.diseaseName || latestDisease.result || 'Scanned'})
                </div>
              )}
              <button
                type="button"
                className="fd-pill-btn"
                style={{ alignSelf: 'center', marginTop: '4px' }}
                onClick={() => onNavigateTab('settings')}
              >
                {t.btnConfigureCrops}
              </button>
            </div>
          )}
        </article>

        {/* Card 2: Today's Farm Activities (Genuine ActivityLog history — no fake checkboxes/due dates) */}
        <article className="fd-card">
          <div className="fd-card-header">
            <div className="fd-card-title-wrap">
              <span style={{ fontSize: '18px' }}>📋</span>
              <h3 className="fd-card-title">{t.todaysActivities}</h3>
            </div>
            <span className="fd-pill-soft">
              {recentActivities.length} {t.recentRecordsPill}
            </span>
          </div>

          {recentActivities.length > 0 ? (
            <div className="fd-activity-list">
              {recentActivities.slice(0, 3).map((act, idx) => (
                <div key={act._id || idx} className="fd-activity-row">
                  <div className="fd-activity-left">
                    <span style={{ fontSize: '18px', flexShrink: 0 }}>{getActivityIcon(act.module)}</span>
                    <div style={{ minWidth: 0 }}>
                      <div className="fd-activity-title" title={act.action}>
                        {act.action}
                      </div>
                      <div className="fd-activity-sub">
                        {act.module} •{' '}
                        {act.createdAt
                          ? new Date(act.createdAt).toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
                              day: 'numeric',
                              month: 'short'
                            })
                          : ''}
                      </div>
                    </div>
                  </div>
                  <span className={`fd-status-chip ${act.status === 'Failed' ? 'warn' : 'good'}`}>
                    {act.status || 'Logged'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="fd-empty-box" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '6px' }}>
              <div style={{ fontSize: '22px' }}>🕒</div>
              <div style={{ fontWeight: '800', color: '#064E32' }}>{t.noActivitiesTitle}</div>
              <div>{t.noActivitiesSub}</div>
            </div>
          )}

          <button
            type="button"
            className="fd-cta-green"
            onClick={() => onNavigateTab('calendar')}
          >
            {t.addNewActivity}
          </button>
        </article>

        {/* Card 3: Crop Calendar (Genuine timestamps only) */}
        <article className="fd-card">
          <div className="fd-card-header">
            <div className="fd-card-title-wrap">
              <span style={{ fontSize: '18px' }}>📅</span>
              <h3 className="fd-card-title">
                {t.cropCalendarTitle} ({t.thisMonth})
              </h3>
            </div>
            <button
              type="button"
              className="fd-pill-btn"
              onClick={() => onNavigateTab('calendar')}
            >
              {t.viewCalendar}
            </button>
          </div>

          <div className="fd-calendar-body">
            <div>
              <div className="fd-cal-nav">
                <button
                  type="button"
                  className="fd-cal-nav-btn"
                  aria-label="Previous Month"
                  onClick={() => setCalMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
                >
                  ‹
                </button>
                <span>
                  {calMonth.toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-US', {
                    month: 'long',
                    year: 'numeric'
                  })}
                </span>
                <button
                  type="button"
                  className="fd-cal-nav-btn"
                  aria-label="Next Month"
                  onClick={() => setCalMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
                >
                  ›
                </button>
              </div>

              <div className="fd-cal-grid">
                {(DOW_LABELS[lang] || DOW_LABELS.en).map((d) => (
                  <div key={d} className="fd-cal-dow">
                    {d}
                  </div>
                ))}
                {calendarCells.map((day, idx) => {
                  if (!day) return <div key={`empty-${idx}`} />;
                  const ev = calendarEventMap[day];
                  const isToday =
                    day === now.getDate() &&
                    calMonth.getMonth() === now.getMonth() &&
                    calMonth.getFullYear() === now.getFullYear();
                  return (
                    <div
                      key={day}
                      className={`fd-cal-day ${isToday ? 'today' : ''} ${ev ? ev.type : ''}`}
                      title={ev ? ev.labels.join(' | ') : undefined}
                    >
                      {day}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="fd-cal-legend">
              <div className="fd-cal-legend-item">
                <span className="fd-dot" style={{ background: '#84CC16' }} />
                <span>{t.legCrop}</span>
              </div>
              <div className="fd-cal-legend-item">
                <span className="fd-dot" style={{ background: '#fb923c' }} />
                <span>{t.legFert}</span>
              </div>
              <div className="fd-cal-legend-item">
                <span className="fd-dot" style={{ background: '#a855f7' }} />
                <span>{t.legDisease}</span>
              </div>
              <div className="fd-cal-legend-item">
                <span className="fd-dot" style={{ background: '#38bdf8' }} />
                <span>{t.legActivity}</span>
              </div>
              {monthEventCount === 0 && (
                <div style={{ marginTop: '6px', fontSize: '10.5px', color: '#64748b', fontStyle: 'italic' }}>
                  {t.calEmptyMonth}
                </div>
              )}
            </div>
          </div>
        </article>
      </section>

      {/* ROW 3: TODAY'S WEATHER | FARM PROGRESS | QUICK REPORTS */}
      <section className="fd-widget-grid">
        {/* Card 4: Today's Weather (Live Open-Meteo API) */}
        <article
          className="fd-card fd-weather-card"
          style={{ cursor: 'pointer' }}
          onClick={() => onNavigateTab('weather')}
        >
          <div className="fd-card-header">
            <div className="fd-card-title-wrap">
              <span style={{ fontSize: '20px' }}>{reportWeather?.weatherIcon || '⛅'}</span>
              <h3 className="fd-card-title">{t.todaysWeather}</h3>
            </div>
            <span className="fd-weather-loc">
              📍 {lang === 'ta' ? reportWeather?.districtTa || activeFarm.district || 'சேலம்' : reportWeather?.districtEn || activeFarm.district || farmerProfile?.district || 'Salem'}
            </span>
          </div>

          {reportWeather?.current ? (
            <>
              <div className="fd-weather-main">
                <div>
                  <div className="fd-weather-temp">
                    {Math.round(Number(reportWeather.current.temperature))}°C
                  </div>
                  <div className="fd-weather-cond">{reportWeather.condition || 'Live'}</div>
                </div>
                <div style={{ fontSize: '46px', lineHeight: 1 }}>
                  {reportWeather.weatherIcon || '☀️'}
                </div>
              </div>

              <div className="fd-weather-metrics">
                <div className="fd-weather-metric">
                  <div style={{ fontSize: '10.5px', opacity: 0.9 }}>{t.humidity}</div>
                  <div style={{ fontSize: '14px', fontWeight: '800', marginTop: '2px' }}>
                    {reportWeather.current.humidity !== undefined ? `${reportWeather.current.humidity}%` : '—'}
                  </div>
                </div>
                <div className="fd-weather-metric">
                  <div style={{ fontSize: '10.5px', opacity: 0.9 }}>{t.wind}</div>
                  <div style={{ fontSize: '14px', fontWeight: '800', marginTop: '2px' }}>
                    {reportWeather.current.windSpeed !== undefined ? `${Math.round(reportWeather.current.windSpeed)} km/h` : '—'}
                  </div>
                </div>
                <div className="fd-weather-metric">
                  <div style={{ fontSize: '10.5px', opacity: 0.9 }}>{t.rainChance}</div>
                  <div style={{ fontSize: '14px', fontWeight: '800', marginTop: '2px' }}>
                    {rainChance !== null ? `${rainChance}%` : '—'}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontWeight: '600', textAlign: 'center', padding: '14px 0' }}>
              {dashboardLoading ? t.weatherLoading : t.weatherLoading}
            </div>
          )}
        </article>

        {/* Card 5: Farm Progress (Transparent DB completeness & module usage calculation) */}
        <article className="fd-card">
          <div className="fd-card-header">
            <div className="fd-card-title-wrap">
              <span style={{ fontSize: '18px' }}>📊</span>
              <h3 className="fd-card-title">{t.farmProgress}</h3>
            </div>
            <span className="fd-pill-soft">{progressStats.pct}%</span>
          </div>

          <div className="fd-progress-wrap">
            <svg width="96" height="96" viewBox="0 0 96 96" style={{ flexShrink: 0 }}>
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="10"
              />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="#16a34a"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                transform="rotate(-90 48 48)"
              />
              <text
                x="48"
                y="46"
                textAnchor="middle"
                fontSize="17"
                fontWeight="800"
                fill="#064E32"
              >
                {progressStats.pct}%
              </text>
              <text
                x="48"
                y="60"
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill="#64748b"
              >
                {t.completed}
              </text>
            </svg>

            <div className="fd-progress-legend">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>🟢 {t.completed}</span>
                <strong>{progressStats.pct}%</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>⚪ {t.remaining}</span>
                <strong>{progressStats.remainingPct}%</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', color: '#475569' }}>
                <span>{t.progressModules}</span>
                <strong>{progressStats.modulesUsed} / 3</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', color: '#475569' }}>
                <span>{t.progressRecords}</span>
                <strong>{progressStats.totalRecords}</strong>
              </div>
            </div>
          </div>
          <div style={{ fontSize: '11px', color: '#64748b' }}>{t.progressNote}</div>
        </article>

        {/* Card 6: Quick Reports */}
        <article className="fd-card">
          <div className="fd-card-header">
            <div className="fd-card-title-wrap">
              <span style={{ fontSize: '18px' }}>📑</span>
              <h3 className="fd-card-title">{t.quickReports}</h3>
            </div>
          </div>

          <div className="fd-reports-grid">
            <button
              type="button"
              className="fd-report-tile fd-pastel-mint"
              onClick={() => onNavigateTab('report')}
              title={t.openReportHint}
            >
              <span style={{ fontSize: '26px' }}>🌱</span>
              <span style={{ fontSize: '12.5px', fontWeight: '800', color: '#064E32' }}>{t.cropReport}</span>
              <span style={{ fontSize: '10px', fontWeight: '700', color: '#15803d' }}>Smart Report →</span>
            </button>

            <button
              type="button"
              className="fd-report-tile fd-pastel-sky"
              disabled
              title={t.pendingModule}
            >
              <span style={{ fontSize: '26px' }}>🧺</span>
              <span style={{ fontSize: '12.5px', fontWeight: '800', color: '#0c4a6e' }}>{t.harvestReport}</span>
              <span style={{ fontSize: '10px', fontWeight: '700', color: '#92400e', background: '#FFF2C7', padding: '2px 6px', borderRadius: '999px' }}>
                {t.pendingModule}
              </span>
            </button>

            <button
              type="button"
              className="fd-report-tile fd-pastel-lavender"
              onClick={() => onNavigateTab('report')}
              title={t.openReportHint}
            >
              <span style={{ fontSize: '26px' }}>♻️</span>
              <span style={{ fontSize: '12.5px', fontWeight: '800', color: '#4c1d95' }}>{t.wasteReport}</span>
              <span style={{ fontSize: '10px', fontWeight: '700', color: '#6d28d9' }}>Smart Report →</span>
            </button>
          </div>
        </article>
      </section>

      {/* Compact Agricultural Waste Management Summary */}
      <section className="fd-card" aria-label={t.wasteSummaryTitle}>
        <div className="fd-card-header">
          <div className="fd-card-title-wrap">
            <span style={{ fontSize: '18px' }}>♻️</span>
            <h3 className="fd-card-title">{t.wasteSummaryTitle}</h3>
          </div>
          <button
            type="button"
            className="fd-btn-link"
            onClick={() => onNavigateTab('waste')}
          >
            {t.wasteManageBtn}
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
          <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '10px', padding: '10px 12px' }}>
            <div style={{ fontSize: '11px', color: '#166534', fontWeight: '600' }}>{t.wasteGenLbl}</div>
            <div style={{ fontSize: '16px', fontWeight: '800', color: '#064E32' }}>{wasteSummary?.kpis?.totalWasteGeneratedKg ?? 0} kg</div>
          </div>
          <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: '10px', padding: '10px 12px' }}>
            <div style={{ fontSize: '11px', color: '#065F46', fontWeight: '600' }}>{t.wasteUtilLbl}</div>
            <div style={{ fontSize: '16px', fontWeight: '800', color: '#064E32' }}>
              {wasteSummary?.kpis?.wasteUtilizationRatePct !== null && wasteSummary?.kpis?.wasteUtilizationRatePct !== undefined
                ? `${wasteSummary.kpis.wasteUtilizationRatePct}%`
                : 'N/A'}
            </div>
          </div>
          <div style={{ background: '#F0F9FF', border: '1px solid #BAE6FD', borderRadius: '10px', padding: '10px 12px' }}>
            <div style={{ fontSize: '11px', color: '#0369A1', fontWeight: '600' }}>{t.wasteRecLbl}</div>
            <div style={{ fontSize: '16px', fontWeight: '800', color: '#0C4A6E' }}>{wasteSummary?.kpis?.totalWasteRecycledKg ?? 0} kg</div>
          </div>
          <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '10px', padding: '10px 12px' }}>
            <div style={{ fontSize: '11px', color: '#92400E', fontWeight: '600' }}>{t.wasteCompLbl}</div>
            <div style={{ fontSize: '16px', fontWeight: '800', color: '#78350F' }}>{wasteSummary?.kpis?.totalCompostProducedKg ?? 0} kg</div>
          </div>
          <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '10px', padding: '10px 12px' }}>
            <div style={{ fontSize: '11px', color: '#991B1B', fontWeight: '600' }}>{t.wasteIssuesLbl}</div>
            <div style={{ fontSize: '16px', fontWeight: '800', color: '#7F1D1D' }}>{wasteSummary?.issues?.pending?.length ?? 0}</div>
          </div>
        </div>
        {(!wasteSummary || (wasteSummary.records || []).length === 0) && (
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '6px' }}>{t.wasteEmptyHint}</div>
        )}
      </section>
    </div>
  );
};

export default FarmerDashboard;
