const MODULE_INFO = {
  calendar: {
    icon: '📅',
    accentBg: '#DDF3FF',
    accentBorder: '#7dd3fc',
    titleEn: 'Crop Calendar & Activity Planner',
    titleTa: 'பயிர் நாள்காட்டி & செயல்பாட்டுத் திட்டமிடல்',
    descEn:
      'Scheduled task planning, sowing-to-harvest timelines, irrigation reminders, and fertilizer schedule tracking will be implemented in the next project phase.',
    descTa:
      'திட்டமிடப்பட்ட பணிகள், விதைப்பு முதல் அறுவடை வரையிலான கால அட்டவணை மற்றும் பாசன நினைவூட்டல்கள் அடுத்த கட்டத்தில் சேர்க்கப்படும்.',
    plannedItemsEn: [
      'Create & complete scheduled farm tasks with due dates',
      'Crop growth stage milestones (Sowing, Vegetative, Flowering, Harvest)',
      'Automated fertilizer & irrigation schedule reminders'
    ],
    plannedItemsTa: [
      'தேதியுடன் கூடிய பண்ணை பணிகளை உருவாக்குதல் & முடித்தல்',
      'பயிர் வளர்ச்சி நிலை மைல்கற்கள் (விதைப்பு, வளர்ச்சி, பூத்தல், அறுவடை)',
      'தானியங்கி உரம் & பாசன நினைவூட்டல்கள்'
    ]
  },
  harvest: {
    icon: '🧺',
    accentBg: '#FFE2CE',
    accentBorder: '#fdba74',
    titleEn: 'Harvest & Post-Harvest Management',
    titleTa: 'அறுவடை & அறுவடைக்குப் பிந்தைய மேலாண்மை',
    descEn:
      'Yield recording, moisture & grading logs, storage tracking, and dedicated Harvest Reports will be implemented in the next project phase.',
    descTa:
      'மகசூல் பதிவுகள், சேமிப்பு மேலாண்மை மற்றும் பிரத்யேக அறுவடை அறிக்கைகள் அடுத்த கட்டத்தில் சேர்க்கப்படும்.',
    plannedItemsEn: [
      'Record harvested crop yield (kg / quintals) per field',
      'Post-harvest drying, grading & storage condition logs',
      'Generate verified Harvest Reports'
    ],
    plannedItemsTa: [
      'வயல் வாரியான அறுவடை மகசூல் பதிவுகள்',
      'உலர்த்துதல், தரப்படுத்துதல் & சேமிப்பு நிலை பதிவுகள்',
      'அங்கீகரிக்கப்பட்ட அறுவடை அறிக்கை உருவாக்கம்'
    ]
  },
  waste: {
    icon: '♻️',
    accentBg: '#F0DFFF',
    accentBorder: '#d8b4fe',
    titleEn: 'Agricultural Waste Management',
    titleTa: 'வேளாண் கழிவு மேலாண்மை',
    descEn:
      'Crop residue tracking, composting & biochar conversion guidance, and Waste Reports will be implemented in the next project phase.',
    descTa:
      'பயிர் கழிவு கண்காணிப்பு, உரமாக்கல் வழிகாட்டுதல் மற்றும் கழிவு அறிக்கைகள் அடுத்த கட்டத்தில் சேர்க்கப்படும்.',
    plannedItemsEn: [
      'Log crop residue & organic farm waste quantities',
      'Composting, vermicompost & mulching conversion guidance',
      'Generate verified Agricultural Waste Reports'
    ],
    plannedItemsTa: [
      'பயிர் & இயற்கை கழிவு அளவுகளைப் பதிவு செய்தல்',
      'மண்புழு உரம் & மூடாக்கு தயாரிப்பு வழிகாட்டல்',
      'வேளாண் கழிவு மேலாண்மை அறிக்கை உருவாக்கம்'
    ]
  }
};

const ModuleComingSoon = ({ moduleId = 'calendar', lang = 'en', onNavigateTab }) => {
  const info = MODULE_INFO[moduleId] || MODULE_INFO.calendar;
  const isTa = lang === 'ta';

  return (
    <div style={{ maxWidth: '880px', margin: '0 auto', padding: '12px 0 32px' }}>
      <div
        style={{
          background: '#FFFFFF',
          borderRadius: '22px',
          padding: '28px 28px 24px',
          border: `1.5px solid ${info.accentBorder}`,
          boxShadow: '0 8px 24px rgba(6, 78, 50, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '16px',
                background: info.accentBg,
                border: `1.5px solid ${info.accentBorder}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '30px',
                flexShrink: 0
              }}
            >
              {info.icon}
            </div>
            <div>
              <span
                style={{
                  display: 'inline-block',
                  padding: '3px 10px',
                  borderRadius: '999px',
                  background: '#FFF2C7',
                  color: '#92400e',
                  fontSize: '11px',
                  fontWeight: '800',
                  marginBottom: '4px'
                }}
              >
                {isTa ? 'வரவிருக்கும் தொகுதி (Phase 4+)' : 'Pending Module (Scheduled Next Phase)'}
              </span>
              <h2 style={{ margin: 0, fontSize: '21px', fontWeight: '800', color: '#064E32' }}>
                {isTa ? info.titleTa : info.titleEn}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('dashboard')}
            style={{
              padding: '8px 16px',
              borderRadius: '10px',
              border: '1px solid #bbf7d0',
              background: '#E8F8EF',
              color: '#064E32',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            {isTa ? '← முகப்புக்குத் திரும்புக' : '← Back to Dashboard'}
          </button>
        </div>

        <p style={{ margin: 0, fontSize: '14px', color: '#334155', lineHeight: 1.6 }}>
          {isTa ? info.descTa : info.descEn}
        </p>

        <div
          style={{
            background: '#f8fdf9',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #dcfce7'
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: '800', color: '#064E32', marginBottom: '10px' }}>
            {isTa ? 'திட்டமிடப்பட்ட அம்சங்கள்:' : 'Planned Capabilities:'}
          </div>
          <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: '#334155' }}>
            {(isTa ? info.plannedItemsTa : info.plannedItemsEn).map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => onNavigateTab('recommendation')}
            style={{
              padding: '9px 16px',
              borderRadius: '10px',
              border: 'none',
              background: '#006B3C',
              color: '#ffffff',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            {isTa ? '🌾 பயிர் & ஊட்டச்சத்து மேலாண்மைக்குச் செல்ல' : '🌾 Open Crop & Nutrient Management'}
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('report')}
            style={{
              padding: '9px 16px',
              borderRadius: '10px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#064E32',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            {isTa ? '📄 ஸ்மார்ட் அறிக்கையைத் திற' : '📄 Open Smart Report'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ModuleComingSoon;
