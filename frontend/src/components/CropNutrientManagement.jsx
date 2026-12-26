import { useState } from 'react';
import ModuleAccessGuard from './ModuleAccessGuard';
import CropRecommendation from './CropRecommendation';
import FertilizerRecommendation from './FertilizerRecommendation';

const CropNutrientManagement = ({
  lang = 'en',
  activeSection = 'crop',
  onSelectSection,
  cropInputs,
  setCropInputs,
  cropResult,
  setCropResult,
  cropLoading,
  setCropLoading,
  fertInputs,
  setFertInputs,
  fertResult,
  setFertResult,
  fertLoading,
  setFertLoading,
  onNavigateTab,
  onSelectCropForFertilizer,
  onUserManualFertEdit,
  transferredFertContext,
  farmDetails,
  farmerMyData,
  onRefreshMyData
}) => {
  const [showHistory, setShowHistory] = useState(false);
  const [refreshingHistory, setRefreshingHistory] = useState(false);

  const t = {
    en: {
      moduleTitle: 'Crop & Nutrient Management',
      moduleSub: 'Select the ideal crop for your soil and plan precise TNAU-backed fertilizer nutrition in one unified workspace.',
      secAChip: 'Section A',
      secATitle: 'Crop Recommendation',
      secASub: 'Soil matching & agro-climatic ranking',
      secBChip: 'Section B',
      secBTitle: 'Fertilizer Recommendation',
      secBSub: 'NPK targets, Urea/DAP/MOP & split schedule',
      workflowCropReady: 'Crop Ready',
      workflowFertReady: 'Fertilizer Plan Ready',
      transferredPrefix: 'Auto-linked from Crop Recommendation:',
      transferredBackBtn: '← Adjust Crop Choice',
      combinedSummaryTitle: 'Unified Crop & Nutrient Session Summary',
      combinedCropLabel: 'Selected Crop Plan',
      combinedFertLabel: 'Calculated Nutrient Plan',
      btnViewReport: 'Open in Smart Report →',
      historyTitleCrop: 'Recent Crop Recommendation History',
      historyTitleFert: 'Recent Fertilizer Recommendation History',
      historyShow: 'View History',
      historyHide: 'Hide History',
      historyRefresh: 'Refresh',
      historyEmptyCrop: 'No previous crop recommendations recorded for your account yet.',
      historyEmptyFert: 'No previous fertilizer recommendations recorded for your account yet.',
      lblSoil: 'Soil',
      lblSeason: 'Season',
      lblFertilizer: 'Fertilizer',
      lblNpk: 'N-P-K',
      btnReuseCrop: 'Plan Fertilizer'
    },
    ta: {
      moduleTitle: 'பயிர் & ஊட்டச்சத்து மேலாண்மை',
      moduleSub: 'உங்கள் மண்ணுக்கு ஏற்ற பயிரைத் தேர்ந்தெடுத்து, TNAU அடிப்படையிலான துல்லியமான உரத் திட்டத்தை ஒரே இடத்தில் உருவாக்குங்கள்.',
      secAChip: 'பிரிவு A',
      secATitle: 'பயிர் பரிந்துரை',
      secASub: 'மண் பொருத்தம் & காலநிலை பகுப்பாய்வு',
      secBChip: 'பிரிவு B',
      secBTitle: 'உரப் பரிந்துரை',
      secBSub: 'NPK அளவுகள், யூரியா/DAP/MOP & கால அட்டவணை',
      workflowCropReady: 'பயிர் தயார்',
      workflowFertReady: 'உரத் திட்டம் தயார்',
      transferredPrefix: 'பயிர் பரிந்துரையிலிருந்து இணைக்கப்பட்டது:',
      transferredBackBtn: '← பயிர் தேர்வை மாற்ற',
      combinedSummaryTitle: 'ஒருங்கிணைந்த பயிர் & உரத் திட்டச் சுருக்கம்',
      combinedCropLabel: 'தேர்ந்தெடுக்கப்பட்ட பயிர் திட்டம்',
      combinedFertLabel: 'கணக்கிடப்பட்ட உரத் திட்டம்',
      btnViewReport: 'ஸ்மார்ட் அறிக்கையில் காண்க →',
      historyTitleCrop: 'சமீபத்திய பயிர் பரிந்துரை வரலாறு',
      historyTitleFert: 'சமீபத்திய உரப் பரிந்துரை வரலாறு',
      historyShow: 'வரலாற்றைக் காண்க',
      historyHide: 'வரலாற்றை மறை',
      historyRefresh: 'புதுப்பி',
      historyEmptyCrop: 'உங்கள் கணக்கிற்கு முந்தைய பயிர் பரிந்துரைகள் எதுவும் இன்னும் பதிவாகவில்லை.',
      historyEmptyFert: 'உங்கள் கணக்கிற்கு முந்தைய உரப் பரிந்துரைகள் எதுவும் இன்னும் பதிவாகவில்லை.',
      lblSoil: 'மண்',
      lblSeason: 'பருவம்',
      lblFertilizer: 'உரம்',
      lblNpk: 'N-P-K',
      btnReuseCrop: 'உரம் திட்டமிடு'
    }
  };

  const text = t[lang] || t.en;

  const cropHistory = Array.isArray(farmerMyData?.crop?.records) ? farmerMyData.crop.records : [];
  const fertHistory = Array.isArray(farmerMyData?.fertilizer?.records) ? farmerMyData.fertilizer.records : [];
  const activeHistory = activeSection === 'fertilizer' ? fertHistory : cropHistory;

  const handleRefreshHistory = async () => {
    if (typeof onRefreshMyData !== 'function') return;
    setRefreshingHistory(true);
    try {
      await onRefreshMyData();
    } catch (err) {
      console.warn('History refresh notice:', err);
    } finally {
      setRefreshingHistory(false);
    }
  };

  const handleSectionSwitch = (targetSection) => {
    if (typeof onSelectSection === 'function') {
      onSelectSection(targetSection);
    } else if (typeof onNavigateTab === 'function') {
      onNavigateTab(targetSection === 'fertilizer' ? 'fertilizer' : 'recommendation');
    }
  };

  const hasValidCropResult = Boolean(cropResult && !cropResult.error && (cropResult.recommendedCrop || cropResult.rankedCrops?.length > 0));
  const hasValidFertResult = Boolean(fertResult && !fertResult.error && !fertResult.isUnsupported && (fertResult.recommendedFertilizer || fertResult.recommendedFertilizerEn));

  return (
    <div style={{ maxWidth: '1320px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '24px' }}>
      {/* ================================================================= */}
      {/* UNIFIED MODULE HEADER & SECTION NAVIGATION                        */}
      {/* ================================================================= */}
      <div
        style={{
          background: 'linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)',
          borderRadius: '20px',
          padding: '20px 24px',
          border: '1.5px solid #bbf7d0',
          boxShadow: '0 8px 24px rgba(6, 78, 59, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #15803d 0%, #065f46 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px',
                boxShadow: '0 4px 12px rgba(21, 128, 61, 0.28)',
                flexShrink: 0
              }}
            >
              🌾
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: '22px', fontWeight: '800', color: '#064e3b', letterSpacing: '-0.3px', lineHeight: 1.2 }}>
                {text.moduleTitle}
              </h1>
              <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#374151', fontWeight: '500', lineHeight: 1.4 }}>
                {text.moduleSub}
              </p>
            </div>
          </div>

          {/* Live Session Status Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {hasValidCropResult && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 12px',
                  borderRadius: '20px',
                  backgroundColor: '#ecfdf5',
                  border: '1px solid #86efac',
                  color: '#15803d',
                  fontSize: '12px',
                  fontWeight: '700'
                }}
              >
                <span>✓</span>
                <span>{text.workflowCropReady}: {lang === 'ta' ? (cropResult.recommendedCropTa || cropResult.recommendedCrop) : (cropResult.recommendedCropEn || cropResult.recommendedCrop)}</span>
              </span>
            )}
            {hasValidFertResult && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 12px',
                  borderRadius: '20px',
                  backgroundColor: '#eff6ff',
                  border: '1px solid #93c5fd',
                  color: '#1d4ed8',
                  fontSize: '12px',
                  fontWeight: '700'
                }}
              >
                <span>✓</span>
                <span>{text.workflowFertReady}: {fertResult.cropDetails?.crop || fertInputs?.cropName}</span>
              </span>
            )}
          </div>
        </div>

        {/* Two-Section Unified Tab Switcher */}
        <div
          role="tablist"
          aria-label={text.moduleTitle}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '12px'
          }}
        >
          <button
            type="button"
            role="tab"
            id="cnm-tab-crop"
            aria-selected={activeSection === 'crop'}
            onClick={() => handleSectionSwitch('crop')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '14px 18px',
              borderRadius: '14px',
              border: activeSection === 'crop' ? '2px solid #15803d' : '1.5px solid #dce7dd',
              background: activeSection === 'crop' ? 'linear-gradient(135deg, #15803d 0%, #065f46 100%)' : '#ffffff',
              color: activeSection === 'crop' ? '#ffffff' : '#0f172a',
              cursor: 'pointer',
              textAlign: 'left',
              boxShadow: activeSection === 'crop' ? '0 8px 18px rgba(21, 128, 61, 0.25)' : '0 2px 6px rgba(0,0,0,0.03)',
              transition: 'all 0.2s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '24px' }}>🌱</span>
              <div>
                <div style={{ fontSize: '10.5px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px', opacity: activeSection === 'crop' ? 0.9 : 0.65 }}>
                  {text.secAChip}
                </div>
                <div style={{ fontSize: '15px', fontWeight: '800', lineHeight: 1.25 }}>
                  {text.secATitle}
                </div>
                <div style={{ fontSize: '11.5px', opacity: activeSection === 'crop' ? 0.9 : 0.7, marginTop: '2px' }}>
                  {text.secASub}
                </div>
              </div>
            </div>
            <span style={{ fontSize: '16px', fontWeight: '800' }}>{activeSection === 'crop' ? '●' : '→'}</span>
          </button>

          <button
            type="button"
            role="tab"
            id="cnm-tab-fertilizer"
            aria-selected={activeSection === 'fertilizer'}
            onClick={() => handleSectionSwitch('fertilizer')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              padding: '14px 18px',
              borderRadius: '14px',
              border: activeSection === 'fertilizer' ? '2px solid #15803d' : '1.5px solid #dce7dd',
              background: activeSection === 'fertilizer' ? 'linear-gradient(135deg, #15803d 0%, #065f46 100%)' : '#ffffff',
              color: activeSection === 'fertilizer' ? '#ffffff' : '#0f172a',
              cursor: 'pointer',
              textAlign: 'left',
              boxShadow: activeSection === 'fertilizer' ? '0 8px 18px rgba(21, 128, 61, 0.25)' : '0 2px 6px rgba(0,0,0,0.03)',
              transition: 'all 0.2s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '24px' }}>🪴</span>
              <div>
                <div style={{ fontSize: '10.5px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px', opacity: activeSection === 'fertilizer' ? 0.9 : 0.65 }}>
                  {text.secBChip}
                </div>
                <div style={{ fontSize: '15px', fontWeight: '800', lineHeight: 1.25 }}>
                  {text.secBTitle}
                </div>
                <div style={{ fontSize: '11.5px', opacity: activeSection === 'fertilizer' ? 0.9 : 0.7, marginTop: '2px' }}>
                  {text.secBSub}
                </div>
              </div>
            </div>
            <span style={{ fontSize: '16px', fontWeight: '800' }}>{activeSection === 'fertilizer' ? '●' : '→'}</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SECTION A: CROP RECOMMENDATION (Independent ModuleAccessGuard)    */}
      {/* ================================================================= */}
      {activeSection === 'crop' && (
        <ModuleAccessGuard
          moduleKey="crop-recommendation"
          userRole="Farmer"
          onReturn={() => onNavigateTab('dashboard')}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <CropRecommendation
              lang={lang}
              cropInputs={cropInputs}
              setCropInputs={setCropInputs}
              cropResult={cropResult}
              setCropResult={setCropResult}
              cropLoading={cropLoading}
              setCropLoading={setCropLoading}
              onNavigateTab={onNavigateTab}
              onSelectCropForFertilizer={onSelectCropForFertilizer}
              farmDetails={farmDetails}
              embeddedMode={true}
            />
          </div>
        </ModuleAccessGuard>
      )}

      {/* ================================================================= */}
      {/* SECTION B: FERTILIZER RECOMMENDATION (Independent Guard)          */}
      {/* ================================================================= */}
      {activeSection === 'fertilizer' && (
        <ModuleAccessGuard
          moduleKey="fertilizer-recommendation"
          userRole="Farmer"
          onReturn={() => onNavigateTab('dashboard')}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {transferredFertContext?.cropName && (
              <div
                style={{
                  backgroundColor: '#ecfdf5',
                  border: '1.5px solid #86efac',
                  borderRadius: '14px',
                  padding: '12px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  boxShadow: '0 2px 8px rgba(16, 185, 129, 0.08)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13.5px', color: '#065f46', fontWeight: '700' }}>
                  <span style={{ fontSize: '18px' }}>🔗</span>
                  <span>
                    {text.transferredPrefix}{' '}
                    <strong>{transferredFertContext.cropName}</strong>
                    {transferredFertContext.soilType ? ` (${transferredFertContext.soilType})` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSectionSwitch('crop')}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #86efac',
                    color: '#065f46',
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  {text.transferredBackBtn}
                </button>
              </div>
            )}

            <FertilizerRecommendation
              lang={lang}
              fertInputs={fertInputs}
              setFertInputs={setFertInputs}
              fertResult={fertResult}
              setFertResult={setFertResult}
              fertLoading={fertLoading}
              setFertLoading={setFertLoading}
              cropResult={cropResult}
              onNavigateTab={onNavigateTab}
              embeddedMode={true}
              onUserManualEdit={onUserManualFertEdit}
            />
          </div>
        </ModuleAccessGuard>
      )}

      {/* ================================================================= */}
      {/* UNIFIED SESSION SUMMARY (WHEN BOTH RECOMMENDATIONS EXIST)         */}
      {/* ================================================================= */}
      {hasValidCropResult && hasValidFertResult && (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '18px',
            padding: '20px 24px',
            border: '1.5px solid #a7f3d0',
            boxShadow: '0 4px 16px rgba(6, 78, 59, 0.06)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '20px' }}>📋</span>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#064e3b' }}>
                {text.combinedSummaryTitle}
              </h3>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  try {
                    const cropName = fertResult?.cropDetails?.crop || fertInputs?.cropName || cropResult?.recommendedCropEn || cropResult?.recommendedCrop || 'Crop';
                    const fertPlan = fertResult?.recommendedFertilizerEn || fertResult?.recommendedFertilizer || 'Nutrient Application';
                    sessionStorage.setItem('calendarPrefillTask', JSON.stringify({
                      title: `${cropName}: Apply ${fertPlan}`,
                      category: 'Fertilizer Application',
                      cropName,
                      notes: `From Crop & Nutrient Management (${fertPlan})`,
                      source: 'Manual'
                    }));
                  } catch { /* sessionStorage unavailable */ }
                  onNavigateTab('calendar');
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: '10px',
                  border: '1px solid #065f46',
                  backgroundColor: '#ecfdf5',
                  color: '#065f46',
                  fontSize: '12.5px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                {lang === 'ta' ? '📅 பயிர் நாள்காட்டியில் திட்டமிடு' : '📅 Schedule in Crop Calendar'}
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('report')}
                style={{
                  padding: '8px 16px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#064e3b',
                  color: '#ffffff',
                  fontSize: '12.5px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                {text.btnViewReport}
              </button>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
            <div style={{ backgroundColor: '#f0fdf4', borderRadius: '12px', padding: '14px 16px', border: '1px solid #bbf7d0' }}>
              <div style={{ fontSize: '11.5px', fontWeight: '700', color: '#15803d', marginBottom: '4px' }}>{text.combinedCropLabel}</div>
              <div style={{ fontSize: '15px', fontWeight: '800', color: '#064e3b' }}>
                {lang === 'ta' ? (cropResult.recommendedCropTa || cropResult.recommendedCrop) : (cropResult.recommendedCropEn || cropResult.recommendedCrop)}
              </div>
              <div style={{ fontSize: '12px', color: '#166534', marginTop: '4px' }}>
                {text.lblSoil}: {lang === 'ta' ? (cropResult.soilNameTa || cropInputs?.soilType) : (cropResult.soilNameEn || cropInputs?.soilType)}
              </div>
            </div>
            <div style={{ backgroundColor: '#eff6ff', borderRadius: '12px', padding: '14px 16px', border: '1px solid #bfdbfe' }}>
              <div style={{ fontSize: '11.5px', fontWeight: '700', color: '#1d4ed8', marginBottom: '4px' }}>{text.combinedFertLabel}</div>
              <div style={{ fontSize: '15px', fontWeight: '800', color: '#1e3a8a' }}>
                {lang === 'ta' ? (fertResult.recommendedFertilizerTa || fertResult.recommendedFertilizer) : (fertResult.recommendedFertilizerEn || fertResult.recommendedFertilizer)}
              </div>
              <div style={{ fontSize: '12px', color: '#1e40af', marginTop: '4px' }}>
                {fertResult.fertilizerCard?.suitableOptionEn && (lang === 'ta' ? fertResult.fertilizerCard?.suitableOptionTa : fertResult.fertilizerCard?.suitableOptionEn)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* RECOMMENDATION HISTORY (FROM AUTHENTICATED /api/users/my-data)    */}
      {/* ================================================================= */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '18px',
          padding: '18px 22px',
          border: '1.5px solid #e2e8f0',
          boxShadow: '0 2px 10px rgba(0, 0, 0, 0.03)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '18px' }}>🕒</span>
            <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: '800', color: '#0f172a' }}>
              {activeSection === 'fertilizer' ? text.historyTitleFert : text.historyTitleCrop}
            </h3>
            <span
              style={{
                padding: '2px 10px',
                borderRadius: '12px',
                backgroundColor: '#f1f5f9',
                color: '#475569',
                fontSize: '11.5px',
                fontWeight: '700'
              }}
            >
              {activeHistory.length}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {typeof onRefreshMyData === 'function' && (
              <button
                type="button"
                onClick={handleRefreshHistory}
                disabled={refreshingHistory}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  color: '#334155',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: refreshingHistory ? 'wait' : 'pointer'
                }}
              >
                🔄 {text.historyRefresh}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowHistory(prev => !prev)}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                backgroundColor: '#ecfdf5',
                border: '1px solid #a7f3d0',
                color: '#065f46',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              {showHistory ? text.historyHide : text.historyShow}
            </button>
          </div>
        </div>

        {showHistory && (
          <div style={{ marginTop: '14px', borderTop: '1px solid #f1f5f9', paddingTop: '14px' }}>
            {activeHistory.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
                {activeHistory.map((rec, idx) => (
                  <div
                    key={rec._id || idx}
                    style={{
                      backgroundColor: '#f8fafc',
                      borderRadius: '12px',
                      padding: '12px 14px',
                      border: '1px solid #e2e8f0',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px'
                    }}
                  >
                    {activeSection === 'crop' ? (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                          <strong style={{ fontSize: '14px', color: '#065f46' }}>🌾 {rec.recommendedCrop}</strong>
                          <span style={{ fontSize: '11px', color: '#64748b' }}>
                            {rec.createdAt ? new Date(rec.createdAt).toLocaleDateString() : ''}
                          </span>
                        </div>
                        <div style={{ fontSize: '12px', color: '#475569' }}>
                          {text.lblSoil}: <strong>{rec.soilType}</strong> • {text.lblSeason}: <strong>{rec.season}</strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const normalizedSoil = (rec.soilType || '').toLowerCase().includes('black')
                              ? 'black'
                              : (rec.soilType || '').toLowerCase().includes('sandy')
                              ? 'sandy'
                              : (rec.soilType || '').toLowerCase().includes('red')
                              ? 'red'
                              : (rec.soilType || '').toLowerCase().includes('alluvial')
                              ? 'alluvial'
                              : (rec.soilType || '').toLowerCase().includes('laterite')
                              ? 'laterite'
                              : (rec.soilType || '').toLowerCase().includes('silty')
                              ? 'silty'
                              : (rec.soilType || '').toLowerCase().includes('loam')
                              ? 'loamy'
                              : 'clay';
                            const cleanCrop = (rec.recommendedCrop || '').split('(')[0].trim();
                            try {
                              sessionStorage.setItem('selectedCropForFertilizer', cleanCrop);
                              sessionStorage.setItem('selectedSoilForFertilizer', normalizedSoil);
                              sessionStorage.setItem('fertilizerHandoffPending', 'true');
                            } catch (err) {
                              console.warn('sessionStorage write warning:', err);
                            }
                            if (onSelectCropForFertilizer) onSelectCropForFertilizer(cleanCrop, normalizedSoil);
                            handleSectionSwitch('fertilizer');
                          }}
                          style={{
                            marginTop: '4px',
                            alignSelf: 'flex-start',
                            padding: '4px 10px',
                            borderRadius: '8px',
                            backgroundColor: '#ffffff',
                            border: '1px solid #86efac',
                            color: '#15803d',
                            fontSize: '11.5px',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                        >
                          🌱 {text.btnReuseCrop} →
                        </button>
                      </>
                    ) : (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                          <strong style={{ fontSize: '14px', color: '#065f46' }}>🧪 {rec.cropName}</strong>
                          <span style={{ fontSize: '11px', color: '#64748b' }}>
                            {rec.date || rec.createdAt ? new Date(rec.date || rec.createdAt).toLocaleDateString() : ''}
                          </span>
                        </div>
                        <div style={{ fontSize: '12px', color: '#1e293b', fontWeight: '600' }}>
                          {text.lblFertilizer}: {rec.recommendedFertilizer}
                        </div>
                        <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                          {text.lblSoil}: {rec.soilType} • {text.lblNpk}: {rec.nitrogen}-{rec.phosphorus}-{rec.potassium}
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: '13px', color: '#64748b', fontStyle: 'italic', padding: '8px 0' }}>
                {activeSection === 'fertilizer' ? text.historyEmptyFert : text.historyEmptyCrop}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CropNutrientManagement;
