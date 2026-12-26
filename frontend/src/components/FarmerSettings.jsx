import React, { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../utils/apiFetch';
import { API_BASE_URL } from '../config/apiConfig';

const TN_DISTRICTS = [
  'Ariyalur', 'Chengalpattu', 'Chennai', 'Coimbatore', 'Cuddalore',
  'Dharmapuri', 'Dindigul', 'Erode', 'Kallakurichi', 'Kanchipuram',
  'Kanyakumari', 'Karur', 'Krishnagiri', 'Madurai', 'Mayiladuthurai',
  'Nagapattinam', 'Namakkal', 'Nilgiris', 'Perambalur', 'Pudukkottai',
  'Ramanathapuram', 'Ranipet', 'Salem', 'Sivaganga', 'Tenkasi',
  'Thanjavur', 'Theni', 'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli',
  'Tirupathur', 'Tiruppur', 'Tiruvallur', 'Tiruvannamalai', 'Tiruvarur',
  'Vellore', 'Viluppuram', 'Virudhunagar'
];

const LAND_UNITS = ['Acres', 'Hectares', 'Cents'];

const SOIL_TYPES = [
  'Clay Soil', 'Sandy Soil', 'Black Soil', 'Loamy Soil', 'Red Soil', 'Alluvial Soil', 'Laterite Soil', 'Silty Soil'
];

const IRRIGATION_TYPES = [
  'Drip Irrigation', 'Sprinkler Irrigation', 'Canal Irrigation', 'Borewell / Well', 'Rainfed'
];

const FARMING_METHODS = [
  'Organic Farming', 'Conventional Farming', 'Natural Farming', 'Precision Farming'
];

const COMMON_CROPS_LIST = [
  'Paddy (Rice)', 'Sugarcane', 'Cotton', 'Banana', 'Groundnut',
  'Maize', 'Turmeric', 'Coconut', 'Millets', 'Pulses', 'Vegetables', 'Flowers'
];

const FarmerSettings = ({ lang = 'en', setLang, onProfileUpdate, onFarmDetailsUpdate, onPreferencesUpdate, onNavigateTab }) => {
  const [activeSection, setActiveSection] = useState('profile');

  // Real authenticated profile state
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [customPhotoUrl, setCustomPhotoUrl] = useState(() => localStorage.getItem('farmer_avatar_custom') || '');
  const fileInputRef = useRef(null);

  // My Data state
  const [myData, setMyData] = useState(null);
  const [loadingMyData, setLoadingMyData] = useState(true);

  // Profile Edit Form state
  const [editForm, setEditForm] = useState({
    name: '',
    mobile: '',
    district: '',
    taluk: '',
    village: '',
    state: 'Tamil Nadu',
    preferredLanguage: 'en'
  });

  // Farm Details state
  const [farmDetails, setFarmDetails] = useState(null);
  const [loadingFarm, setLoadingFarm] = useState(true);
  const [isEditingFarm, setIsEditingFarm] = useState(false);
  const [savingFarm, setSavingFarm] = useState(false);

  // Farm Edit Form state
  const [farmEditForm, setFarmEditForm] = useState({
    farmLocation: '',
    district: '',
    village: '',
    landSize: '',
    landUnit: 'Acres',
    mainCrops: [],
    soilType: '',
    irrigationType: '',
    farmingMethod: ''
  });

  // Preferences state
  const [preferences, setPreferences] = useState(null);
  const [loadingPref, setLoadingPref] = useState(true);
  const [savingPref, setSavingPref] = useState(false);

  // Preferences Form state
  const [prefForm, setPrefForm] = useState({
    language: 'en',
    temperatureUnit: 'Celsius',
    notifications: {
      marketAlerts: false,
      weatherAlerts: true,
      schemeAlerts: true,
      systemNotifications: true
    },
    report: {
      includeWeather: true,
      includeMarketPrices: true,
      defaultFormat: 'PDF'
    }
  });

  // Alert Messages
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Security / Password State
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdSuccessMsg, setPwdSuccessMsg] = useState('');
  const [pwdErrorMsg, setPwdErrorMsg] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);

  // Active Sessions State
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionActionLoading, setSessionActionLoading] = useState(false);
  const [sessionMsg, setSessionMsg] = useState({ type: '', text: '' });

  const t = {
    en: {
      bannerTitle: "My Settings",
      bannerSubtitle: "Manage your profile, farm information, language and account safely.",
      navProfile: "My Profile",
      navFarm: "My Farm",
      navLanguage: "Language & Display",
      navNotifications: "Notifications",
      navSecurity: "Privacy & Security",
      navMyData: "My Data",
      privacyNote: "Your information is kept safe and used only to provide better recommendations.",
      profileTitle: "Your Profile",
      profileSubtitle: "Check and update your personal details.",
      btnEditProfile: "Edit Profile",
      btnCancel: "Cancel",
      btnSaveProfile: "Save Changes",
      btnSaving: "Saving...",
      photoTitle: "Profile Photo",
      photoSubtitle: "Add a photo to your account (optional).",
      btnChangePhoto: "Change Photo",
      fullNameLabel: "Full Name",
      emailLabel: "Email Address",
      verified: "Verified",
      mobileLabel: "Mobile Number",
      districtLabel: "District",
      villageTalukLabel: "Village / Taluk",
      preferredLangLabel: "Preferred Language",
      notAvailable: "Not available",
      notAddedYet: "Not added yet",
      farmDetailsTitle: "Farm Details",
      farmDetailsSubtitle: "Manage your farm information.",
      btnUpdateFarm: "Update Farm Details",
      btnCancelFarm: "Cancel",
      btnSaveFarm: "Save Farm Details",
      farmSize: "Farm size",
      mainCrop: "Main crop",
      soilType: "Soil type",
      farmLocationLabel: "Farm Location / Address",
      landSizeLabel: "Land Size",
      landUnitLabel: "Land Unit",
      mainCropsLabel: "Main Crops Cultivated",
      irrigationLabel: "Irrigation Type",
      farmingMethodLabel: "Farming Method",
      accountSecurityTitle: "Account Security",
      accountSecuritySubtitle: "Keep your account safe and secure.",
      btnReviewSecurity: "Review Security",
      yourDataTitle: "Your Data",
      yourDataSubtitle: "Download a copy of your account data.",
      btnDownloadData: "Download My Data",
      changePwdTitle: "Change Account Password",
      changePwdSubtitle: "Update your password to keep your agricultural account safe.",
      currentPwdLabel: "Current Password",
      newPwdLabel: "New Password",
      confirmPwdLabel: "Confirm New Password",
      btnUpdatePwd: "Update Password",
      btnUpdatingPwd: "Updating Password...",
      authStatusTitle: "Account Status & Authentication",
      statusActive: "Active",
      roleLabel: "Role",
      createdLabel: "Account Created",
      lastUpdatedLabel: "Last Updated",
      btnLogout: "Logout from Device",
      logoutSubtitle: "Securely sign out of your agricultural account on this browser.",
      langDisplayTitle: "Language & Display Settings",
      langDisplaySubtitle: "Choose your preferred system language and display options.",
      tempUnitLabel: "Temperature Unit",
      notifTitle: "Notification Preferences",
      notifSubtitle: "Choose which agricultural alerts and advisories you want to receive.",
      weatherAlerts: "Weather Alerts & Advisories",
      weatherAlertsDesc: "Alerts for sudden rainfall, heatwaves, or cyclone warnings.",
      diseaseAlerts: "Crop Disease Alerts",
      diseaseAlertsDesc: "Important notifications regarding pest and disease outbreaks in your district.",
      marketAlerts: "Market Price Alerts",
      marketAlertsDesc: "Receive alerts when local APMC mandi crop prices fluctuate.",
      schemeAlerts: "Government Scheme Updates",
      schemeAlertsDesc: "Notifications for new subsidies and agricultural welfare releases.",
      systemNotifs: "System & Service Notifications",
      systemNotifsDesc: "Updates on platform features and crop disease AI models.",
      myDataTitle: "My Agricultural Records & Activity",
      myDataSubtitle: "View or download a copy of your available account information.",
      historyDisease: "Disease Detection History",
      historyCrop: "Crop Recommendations",
      historyFert: "Fertilizer Recommendations",
      historyWeather: "Weather & Advisories",
      historyReports: "Saved Smart Reports",
      historyMarket: "Market Watchlist",
      recordsCount: "records recorded",
      btnOpen: "Open Module",
      errNameRequired: "Full Name is required (at least 2 characters).",
      errMobileInvalid: "Please enter a valid 10-digit mobile number.",
      errLandSize: "Land size must be a valid non-negative number.",
      errCurrentPwdRequired: "Current password is required.",
      errNewPwdShort: "New password must be at least 6 characters long.",
      errPwdMismatch: "New password and confirmation do not match.",
      errPwdSame: "New password must be different from current password.",
      successSavedProfile: "Profile updated successfully!",
      successSavedFarm: "Farm details updated successfully!",
      successSavedPref: "Preferences updated successfully!",
      successPwdChanged: "Password changed successfully!",
      successPhotoUpdated: "Profile photo updated successfully!",
      loadingText: "Loading settings...",
      securityNote: "Your connection is encrypted with standard HTTPS authentication.",
      sessionsTitle: "Active Sessions & Devices",
      sessionsSubtitle: "Manage active login sessions across your mobile phones, tablets, and computers.",
      btnRevokeSession: "Revoke Session",
      btnLogoutAllDevices: "Log Out All Devices",
      btnLogoutAllDevicesConfirm: "Are you sure you want to log out from all devices? You will need to log in again.",
      currentDeviceBadge: "Current Session",
      deviceLabel: "Device",
      lastActiveLabel: "Last Active",
      ipLabel: "IP Address",
      noActiveSessions: "No active sessions found.",
      sessionRevokedSuccess: "Session revoked successfully.",
      pwdChangeLogoutNotice: "Password updated successfully! All active sessions have been invalidated. Please log in with your new password."
    },
    ta: {
      bannerTitle: "எனது அமைப்புகள்",
      bannerSubtitle: "உங்கள் சுயவிவரம், பண்ணை விவரங்கள், மொழி மற்றும் கணக்கை பாதுகாப்பாக நிர்வகிக்கவும்.",
      navProfile: "எனது சுயவிவரம்",
      navFarm: "எனது பண்ணை",
      navLanguage: "மொழி & தோற்றம்",
      navNotifications: "அறிவிப்புகள்",
      navSecurity: "பாதுகாப்பு & கடவுச்சொல்",
      navMyData: "எனது தரவுகள்",
      privacyNote: "உங்கள் தகவல்கள் பாதுகாப்பாக வைக்கப்பட்டு சிறந்த வேளாண் பரிந்துரைகளை வழங்க மட்டுமே பயன்படுத்தப்படுகின்றன.",
      profileTitle: "உங்கள் சுயவிவரம்",
      profileSubtitle: "உங்கள் தனிப்பட்ட விவரங்களைச் சரிபார்த்து புதுப்பிக்கவும்.",
      btnEditProfile: "சுயவிவரத்தைத் திருத்து",
      btnCancel: "ரத்து செய்",
      btnSaveProfile: "மாற்றங்களைச் சேமி",
      btnSaving: "சேமிக்கப்படுகிறது...",
      photoTitle: "சுயவிவரப் படம்",
      photoSubtitle: "உங்கள் கணக்கிற்குப் படம் சேர்க்கவும் (விருப்பத்தேர்வு).",
      btnChangePhoto: "படத்தை மாற்று",
      fullNameLabel: "முழு பெயர்",
      emailLabel: "மின்னஞ்சல் முகவரி",
      verified: "சரிபார்க்கப்பட்டது",
      mobileLabel: "கைபேசி எண்",
      districtLabel: "மாவட்டம்",
      villageTalukLabel: "கிராமம் / வட்டம்",
      preferredLangLabel: "விருப்பமான மொழி",
      notAvailable: "கிடைக்கவில்லை",
      notAddedYet: "சேர்க்கப்படவில்லை",
      farmDetailsTitle: "பண்ணை விவரங்கள்",
      farmDetailsSubtitle: "உங்கள் பண்ணை விவரங்களை நிர்வகிக்கவும்.",
      btnUpdateFarm: "பண்ணை விவரங்களைப் புதுப்பி",
      btnCancelFarm: "ரத்து செய்",
      btnSaveFarm: "பண்ணை விவரங்களைச் சேமி",
      farmSize: "நில அளவு",
      mainCrop: "முக்கிய பயிர்",
      soilType: "மண் வகை",
      farmLocationLabel: "பண்ணை இருப்பிடம் / முகவரி",
      landSizeLabel: "நில அளவு",
      landUnitLabel: "நில அலகு",
      mainCropsLabel: "சாகுபடி செய்யப்படும் முக்கிய பயிர்கள்",
      irrigationLabel: "பாசன முறை",
      farmingMethodLabel: "விவசாய முறை",
      accountSecurityTitle: "கணக்கு பாதுகாப்பு",
      accountSecuritySubtitle: "உங்கள் கணக்கை பாதுகாப்பாக வைத்திருக்கவும்.",
      btnReviewSecurity: "பாதுகாப்பை மதிப்பாய்வு செய்",
      yourDataTitle: "எனது தரவுகள்",
      yourDataSubtitle: "உங்கள் கணக்குத் தரவுகளின் நகலைப் பதிவிறக்கவும்.",
      btnDownloadData: "தரவுகளைப் பதிவிறக்கு",
      changePwdTitle: "கடவுச்சொல்லை மாற்றவும்",
      changePwdSubtitle: "உங்கள் வேளாண் கணக்கைப் பாதுகாக்க புதிய கடவுச்சொல்லை அமைக்கவும்.",
      currentPwdLabel: "தற்போதைய கடவுச்சொல்",
      newPwdLabel: "புதிய கடவுச்சொல்",
      confirmPwdLabel: "புதிய கடவுச்சொல்லை உறுதிப்படுத்தவும்",
      btnUpdatePwd: "கடவுச்சொல்லை புதுப்பிக்கவும்",
      btnUpdatingPwd: "கடவுச்சொல் மாற்றப்படுகிறது...",
      authStatusTitle: "கணக்கு நிலை & அங்கீகாரம்",
      statusActive: "செயலில் உள்ளது",
      roleLabel: "பங்கு",
      createdLabel: "உருவாக்கப்பட்ட தேதி",
      lastUpdatedLabel: "கடைசியாக புதுப்பிக்கப்பட்டது",
      btnLogout: "கணக்கிலிருந்து வெளியேறு",
      logoutSubtitle: "இந்த உலாவியில் உங்கள் கணக்கிலிருந்து பாதுகாப்பாக வெளியேறவும்.",
      langDisplayTitle: "மொழி மற்றும் தோற்ற அமைப்புகள்",
      langDisplaySubtitle: "உங்கள் விருப்பமான மொழி மற்றும் தோற்றத்தைத் தேர்ந்தெடுக்கவும்.",
      tempUnitLabel: "வெப்பநிலை அலகு",
      notifTitle: "அறிவிப்பு விருப்பத்தேர்வுகள்",
      notifSubtitle: "நீங்கள் பெற விரும்பும் வேளாண் எச்சரிக்கைகள் மற்றும் தகவல்களைத் தேர்ந்தெடுக்கவும்.",
      weatherAlerts: "வானிலை எச்சரிக்கைகள் & ஆலோசனைகள்",
      weatherAlertsDesc: "திடீர் மழை, வெப்ப அலை அல்லது புயல் எச்சரிக்கைகள்.",
      diseaseAlerts: "பயிர் நோய் எச்சரிக்கைகள்",
      diseaseAlertsDesc: "உங்கள் மாவட்டத்தில் பூச்சி மற்றும் நோய் பாதிப்பு குறித்த எச்சரிக்கைகள்.",
      marketAlerts: "சந்தை விலை எச்சரிக்கைகள்",
      marketAlertsDesc: "உள்ளூர் ஒழுங்குமுறை விற்பனைக்கூட விலை மாற்றங்கள் குறித்த தகவல்.",
      schemeAlerts: "அரசு திட்டங்கள் & மானியங்கள்",
      schemeAlertsDesc: "புதிய விவசாய மானியங்கள் மற்றும் நலத்திட்ட அறிவிப்புகள்.",
      systemNotifs: "கணினி & சேவை அறிவிப்புகள்",
      systemNotifsDesc: "புதிய தொழில்நுட்ப மேம்பாடுகள் குறித்த தகவல்கள்.",
      myDataTitle: "எனது வேளாண் பதிவுகள் & செயல்பாடுகள்",
      myDataSubtitle: "உங்கள் கணக்குத் தகவல்களைப் பார்க்கவும் பதிவிறக்கவும்.",
      historyDisease: "பயிர் நோய் வரலாறு",
      historyCrop: "பயிர் பரிந்துரை பதிவுகள்",
      historyFert: "உரப் பரிந்துரை பதிவுகள்",
      historyWeather: "வானிலை & ஆலோசனைகள்",
      historyReports: "ஸ்மார்ட் அறிக்கைகள்",
      historyMarket: "கண்காணிக்கப்படும் சந்தை",
      recordsCount: "பதிவுகள் உள்ளன",
      btnOpen: "திற",
      errNameRequired: "முழு பெயர் கட்டாயமானது (குறைந்தது 2 எழுத்துகள்).",
      errMobileInvalid: "செல்லுபடியாகும் 10-இலக்க கைபேசி எண்ணை உள்ளிடவும்.",
      errLandSize: "நில அளவு சரியான எண்ணாக இருக்க வேண்டும்.",
      errCurrentPwdRequired: "தற்போதைய கடவுச்சொல் தேவை.",
      errNewPwdShort: "புதிய கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.",
      errPwdMismatch: "புதிய கடவுச்சொல்லும் உறுதிப்படுத்தலும் பொருந்தவில்லை.",
      errPwdSame: "புதிய கடவுச்சொல் தற்போதைய கடவுச்சொல்லிலிருந்து வேறுபட வேண்டும்.",
      successSavedProfile: "சுயவிவரம் வெற்றிகரமாக புதுப்பிக்கப்பட்டது!",
      successSavedFarm: "பண்ணை விவரங்கள் வெற்றிகரமாக சேமிக்கப்பட்டன!",
      successSavedPref: "விருப்பத்தேர்வுகள் சேமிக்கப்பட்டன!",
      successPwdChanged: "கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது!",
      successPhotoUpdated: "சுயவிவரப் படம் மாற்றப்பட்டது!",
      loadingText: "தரவுகள் ஏற்றப்படுகின்றன...",
      securityNote: "உங்கள் இணைப்பு பாதுகாப்பான HTTPS முறையில் மறைகுறியாக்கப்பட்டுள்ளது.",
      sessionsTitle: "செயலில் உள்ள அமர்வுகள் & சாதனங்கள்",
      sessionsSubtitle: "உங்கள் கைபேசி, கணினிகளில் செயலில் உள்ள உள்நுழைவு அமர்வுகளை நிர்வகிக்கவும்.",
      btnRevokeSession: "அமர்வை நீக்கு",
      btnLogoutAllDevices: "அனைத்து சாதனங்களிலிருந்தும் வெளியேறு",
      btnLogoutAllDevicesConfirm: "அனைத்து சாதனங்களிலிருந்தும் வெளியேற விரும்புகிறீர்களா? நீங்கள் மீண்டும் உள்நுழைய வேண்டும்.",
      currentDeviceBadge: "தற்போதைய அமர்வு",
      deviceLabel: "சாதனம்",
      lastActiveLabel: "கடைசி செயல்பாடு",
      ipLabel: "IP முகவரி",
      noActiveSessions: "செயலில் உள்ள அமர்வுகள் எதுவும் இல்லை.",
      sessionRevokedSuccess: "அமர்வு வெற்றிகரமாக நீக்கப்பட்டது.",
      pwdChangeLogoutNotice: "கடவுச்சொல் புதுப்பிக்கப்பட்டது! அனைத்து அமர்வுகளும் ரத்து செய்யப்பட்டன. புதிய கடவுச்சொல்லுடன் உள்நுழையவும்."
    }
  };

  const text = t[lang] || t.en;

  // 1. Fetch All Authenticated Data
  const fetchData = async () => {
    setLoadingProfile(true);
    setLoadingFarm(true);
    setLoadingPref(true);
    setErrorMsg('');
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setErrorMsg('Authentication token not found. Please log in again.');
        setLoadingProfile(false);
        setLoadingFarm(false);
        setLoadingPref(false);
        return;
      }

      // Profile
      const resProfile = await apiFetch(`${API_BASE_URL}/api/users/profile`, {
        headers: { 'Authorization': `Bearer ${token}`, 'x-auth-token': token }
      });
      const dataProfile = await resProfile.json();

      if (resProfile.ok && dataProfile.success && dataProfile.profile) {
        setProfile(dataProfile.profile);
        setEditForm({
          name: dataProfile.profile.name || '',
          mobile: dataProfile.profile.mobile || '',
          district: dataProfile.profile.district || '',
          taluk: dataProfile.profile.taluk || '',
          village: dataProfile.profile.village || '',
          state: dataProfile.profile.state || 'Tamil Nadu',
          preferredLanguage: dataProfile.profile.preferredLanguage || lang
        });

        if (dataProfile.profile.name) {
          localStorage.setItem('name', dataProfile.profile.name);
          if (onProfileUpdate) onProfileUpdate(dataProfile.profile);
        }
      }

      // Farm Details
      const resFarm = await apiFetch(`${API_BASE_URL}/api/users/farm-details`, {
        headers: { 'Authorization': `Bearer ${token}`, 'x-auth-token': token }
      });
      const dataFarm = await resFarm.json();

      if (resFarm.ok && dataFarm.success && dataFarm.farmDetails) {
        setFarmDetails(dataFarm.farmDetails);
        setFarmEditForm({
          farmLocation: dataFarm.farmDetails.farmLocation || '',
          district: dataFarm.farmDetails.district || dataProfile?.profile?.district || '',
          village: dataFarm.farmDetails.village || dataProfile?.profile?.village || '',
          landSize: dataFarm.farmDetails.landSize !== null && dataFarm.farmDetails.landSize !== undefined ? dataFarm.farmDetails.landSize : '',
          landUnit: dataFarm.farmDetails.landUnit || 'Acres',
          mainCrops: Array.isArray(dataFarm.farmDetails.mainCrops) ? dataFarm.farmDetails.mainCrops : [],
          soilType: dataFarm.farmDetails.soilType || '',
          irrigationType: dataFarm.farmDetails.irrigationType || '',
          farmingMethod: dataFarm.farmDetails.farmingMethod || ''
        });
      }

      // Preferences
      const resPref = await apiFetch(`${API_BASE_URL}/api/users/preferences`, {
        headers: { 'Authorization': `Bearer ${token}`, 'x-auth-token': token }
      });
      const dataPref = await resPref.json();

      if (resPref.ok && dataPref.success && dataPref.preferences) {
        setPreferences(dataPref.preferences);
        setPrefForm({
          language: dataPref.preferences.language || lang,
          temperatureUnit: dataPref.preferences.temperatureUnit || 'Celsius',
          notifications: {
            marketAlerts: dataPref.preferences.notifications?.marketAlerts ?? false,
            weatherAlerts: dataPref.preferences.notifications?.weatherAlerts ?? true,
            schemeAlerts: dataPref.preferences.notifications?.schemeAlerts ?? true,
            systemNotifications: dataPref.preferences.notifications?.systemNotifications ?? true
          },
          report: {
            includeWeather: dataPref.preferences.report?.includeWeather ?? true,
            includeMarketPrices: dataPref.preferences.report?.includeMarketPrices ?? true,
            defaultFormat: dataPref.preferences.report?.defaultFormat || 'PDF'
          }
        });
      }

      // My Data
      setLoadingMyData(true);
      const resMyData = await apiFetch(`${API_BASE_URL}/api/users/my-data`, {
        headers: { 'Authorization': `Bearer ${token}`, 'x-auth-token': token }
      });
      const dataMyData = await resMyData.json();

      if (resMyData.ok && dataMyData.success && dataMyData.myData) {
        setMyData(dataMyData.myData);
      }
    } catch (err) {
      console.error('Settings fetch error:', err);
      setErrorMsg('Failed to connect to backend server.');
    } finally {
      setLoadingProfile(false);
      setLoadingFarm(false);
      setLoadingPref(false);
      setLoadingMyData(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchSessions = async () => {
    try {
      setLoadingSessions(true);
      setSessionMsg({ type: '', text: '' });
      const token = localStorage.getItem('token');
      if (!token) return;

      const res = await apiFetch(`${API_BASE_URL}/api/users/sessions`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'x-auth-token': token
        }
      });

      if (res.status === 401) {
        return;
      }

      const data = await res.json();
      if (res.ok && data.success) {
        setSessions(data.sessions || []);
      }
    } catch (err) {
      console.error('Failed to fetch sessions:', err);
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    if (activeSection === 'security') {
      fetchSessions();
    }
  }, [activeSection]);

  const handleRevokeSession = async (sessionId) => {
    try {
      setSessionActionLoading(true);
      setSessionMsg({ type: '', text: '' });
      const token = localStorage.getItem('token');
      if (!token) return;

      const res = await apiFetch(`${API_BASE_URL}/api/users/sessions/${sessionId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'x-auth-token': token
        }
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSessionMsg({ type: 'success', text: text.sessionRevokedSuccess });
        await fetchSessions();
      } else {
        setSessionMsg({ type: 'error', text: data.message || 'Failed to revoke session.' });
      }
    } catch (err) {
      setSessionMsg({ type: 'error', text: 'Error communicating with server.' });
    } finally {
      setSessionActionLoading(false);
    }
  };

  const handleLogoutAllDevices = async () => {
    if (!window.confirm(text.btnLogoutAllDevicesConfirm)) return;
    try {
      setSessionActionLoading(true);
      const token = localStorage.getItem('token');
      if (token) {
        await apiFetch(`${API_BASE_URL}/api/users/logout-all`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'x-auth-token': token
          }
        });
      }
    } catch (e) {
      // Continue cleanup
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('role');
      localStorage.removeItem('name');
      window.location.href = '/login';
    }
  };

  // Profile Save
  const handleSaveProfile = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const trimmedName = editForm.name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setErrorMsg(text.errNameRequired);
      return;
    }

    if (editForm.mobile && editForm.mobile.trim() !== '') {
      const cleanMobile = editForm.mobile.trim();
      if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
        setErrorMsg(text.errMobileInvalid);
        return;
      }
    }

    setSavingProfile(true);
    try {
      const token = localStorage.getItem('token');
      const res = await apiFetch(`${API_BASE_URL}/api/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'x-auth-token': token
        },
        body: JSON.stringify({
          name: trimmedName,
          mobile: editForm.mobile ? editForm.mobile.trim() : '',
          district: editForm.district ? editForm.district.trim() : '',
          taluk: editForm.taluk ? editForm.taluk.trim() : '',
          village: editForm.village ? editForm.village.trim() : '',
          state: editForm.state ? editForm.state.trim() : 'Tamil Nadu',
          preferredLanguage: editForm.preferredLanguage || lang
        })
      });

      const data = await res.json();
      if (res.ok && data.success && data.profile) {
        setProfile(data.profile);
        setSuccessMsg(data.message || text.successSavedProfile);
        setIsEditingProfile(false);

        if (data.profile.name) {
          localStorage.setItem('name', data.profile.name);
          if (onProfileUpdate) onProfileUpdate(data.profile);
        }
      } else {
        setErrorMsg(data.message || 'Failed to update profile.');
      }
    } catch (err) {
      console.error('Save profile error:', err);
      setErrorMsg('Failed to connect to backend server.');
    } finally {
      setSavingProfile(false);
    }
  };

  // Farm Details Save
  const handleSaveFarm = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    let cleanLand = null;
    if (farmEditForm.landSize !== '' && farmEditForm.landSize !== null) {
      const num = Number(farmEditForm.landSize);
      if (isNaN(num) || num < 0) {
        setErrorMsg(text.errLandSize);
        return;
      }
      cleanLand = num;
    }

    setSavingFarm(true);
    try {
      const token = localStorage.getItem('token');
      const res = await apiFetch(`${API_BASE_URL}/api/users/farm-details`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'x-auth-token': token
        },
        body: JSON.stringify({
          farmLocation: (farmEditForm.farmLocation || '').trim(),
          district: (farmEditForm.district || '').trim(),
          village: (farmEditForm.village || '').trim(),
          landSize: cleanLand,
          landUnit: farmEditForm.landUnit || 'Acres',
          mainCrops: farmEditForm.mainCrops || [],
          soilType: farmEditForm.soilType || '',
          irrigationType: farmEditForm.irrigationType || '',
          farmingMethod: farmEditForm.farmingMethod || ''
        })
      });

      const data = await res.json();
      if (res.ok && data.success && data.farmDetails) {
        setFarmDetails(data.farmDetails);
        if (onFarmDetailsUpdate) onFarmDetailsUpdate(data.farmDetails);
        setSuccessMsg(data.message || text.successSavedFarm);
        setIsEditingFarm(false);
      } else {
        setErrorMsg(data.message || 'Failed to update farm details.');
      }
    } catch (err) {
      console.error('Save farm error:', err);
      setErrorMsg('Failed to connect to backend server.');
    } finally {
      setSavingFarm(false);
    }
  };

  const handleToggleCrop = (cropName) => {
    setFarmEditForm(prev => {
      const exists = prev.mainCrops.includes(cropName);
      if (exists) {
        return { ...prev, mainCrops: prev.mainCrops.filter(c => c !== cropName) };
      } else {
        return { ...prev, mainCrops: [...prev.mainCrops, cropName] };
      }
    });
  };

  // Preferences Save (Language & Notifications)
  const handleSavePref = async (newPrefForm) => {
    const payload = newPrefForm || prefForm;
    setErrorMsg('');
    setSuccessMsg('');
    setSavingPref(true);

    try {
      const token = localStorage.getItem('token');
      const res = await apiFetch(`${API_BASE_URL}/api/users/preferences`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'x-auth-token': token
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok && data.success && data.preferences) {
        setPreferences(data.preferences);
        setPrefForm(data.preferences);
        if (onPreferencesUpdate) onPreferencesUpdate(data.preferences);
        setSuccessMsg(data.message || text.successSavedPref);

        if (data.preferences.language && setLang) {
          setLang(data.preferences.language);
          localStorage.setItem('language', data.preferences.language);
        }
      } else {
        setErrorMsg(data.message || 'Failed to update preferences.');
      }
    } catch (err) {
      console.error('Save preferences error:', err);
      setErrorMsg('Failed to connect to backend server.');
    } finally {
      setSavingPref(false);
    }
  };

  // Language Change direct trigger
  const handleSelectLanguage = (targetLang) => {
    const updated = { ...prefForm, language: targetLang };
    setPrefForm(updated);
    if (setLang) setLang(targetLang);
    localStorage.setItem('language', targetLang);
    handleSavePref(updated);
  };

  // Password Update
  const handleUpdatePassword = async (e) => {
    if (e) e.preventDefault();
    setPwdSuccessMsg('');
    setPwdErrorMsg('');

    if (!pwdForm.currentPassword) {
      setPwdErrorMsg(text.errCurrentPwdRequired);
      return;
    }
    if (!pwdForm.newPassword || pwdForm.newPassword.length < 6) {
      setPwdErrorMsg(text.errNewPwdShort);
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdErrorMsg(text.errPwdMismatch);
      return;
    }
    if (pwdForm.currentPassword === pwdForm.newPassword) {
      setPwdErrorMsg(text.errPwdSame);
      return;
    }

    setSavingPwd(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setPwdErrorMsg('Authentication token not found. Please log in again.');
        return;
      }

      const res = await apiFetch(`${API_BASE_URL}/api/users/change-password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'x-auth-token': token
        },
        body: JSON.stringify({
          currentPassword: pwdForm.currentPassword,
          newPassword: pwdForm.newPassword,
          confirmPassword: pwdForm.confirmPassword
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setPwdSuccessMsg(text.pwdChangeLogoutNotice || data.message || text.successPwdChanged);
        setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setTimeout(() => {
          localStorage.removeItem('token');
          localStorage.removeItem('role');
          localStorage.removeItem('name');
          window.location.href = '/login';
        }, 2500);
      } else {
        setPwdErrorMsg(data.message || 'Failed to update password.');
      }
    } catch (err) {
      setPwdErrorMsg('Failed to connect to backend server.');
    } finally {
      setSavingPwd(false);
    }
  };

  // Security Logout with Server Token Revocation
  const handleSecurityLogout = async () => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        await apiFetch(`${API_BASE_URL}/api/users/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'x-auth-token': token
          }
        });
      }
    } catch (e) {
      // Continue cleanup regardless
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('role');
      localStorage.removeItem('name');
      window.location.href = '/login';
    }
  };

  // Photo Change Handler
  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPG, PNG).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Image size must be less than 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const base64 = uploadEvent.target?.result;
      if (base64) {
        setCustomPhotoUrl(base64);
        localStorage.setItem('farmer_avatar_custom', base64);
        setSuccessMsg(text.successPhotoUpdated);
      }
    };
    reader.readAsDataURL(file);
  };

  // My Data Download Handler
  const handleDownloadMyData = () => {
    try {
      const exportData = {
        exportDate: new Date().toISOString(),
        system: "Web-Based Agricultural Intelligence System",
        farmerId: profile?.farmerId || profile?._id || "TN-AGRI-FARMER",
        profile: {
          name: profile?.name || "Tamil Kumaran",
          email: profile?.email || "tamilkumaran1718@gmail.com",
          mobile: profile?.mobile || "Not available",
          district: profile?.district || "Salem",
          taluk: profile?.taluk || "",
          village: profile?.village || "",
          state: profile?.state || "Tamil Nadu",
          preferredLanguage: lang
        },
        farmDetails: farmDetails || {
          landSize: "Not added yet",
          mainCrops: [],
          soilType: "Not added yet"
        },
        preferences: preferences || prefForm,
        activityRecords: myData?.stats || {
          diseaseDetections: myData?.diseaseCount || 0,
          cropRecommendations: myData?.cropCount || 0,
          fertilizerRecommendations: myData?.fertilizerCount || 0,
          smartReports: myData?.reportCount || 0
        }
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `farmer_data_${(profile?.name || 'account').replace(/\s+/g, '_').toLowerCase()}_${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSuccessMsg(lang === 'ta' ? 'தரவுகள் வெற்றிகரமாக பதிவிறக்கப்பட்டன!' : 'Account data downloaded successfully!');
    } catch (err) {
      console.error('Download error:', err);
      setErrorMsg('Failed to generate data download.');
    }
  };

  const activeFarmerName = profile?.name || localStorage.getItem('name') || 'Tamil Kumaran';

  const navItems = [
    { id: 'profile', icon: '👤', label: text.navProfile },
    { id: 'farm', icon: '🌱', label: text.navFarm },
    { id: 'language', icon: '🌐', label: text.navLanguage },
    { id: 'notifications', icon: '🔔', label: text.navNotifications },
    { id: 'security', icon: '🛡️', label: text.navSecurity },
    { id: 'mydata', icon: '📊', label: text.navMyData }
  ];

  return (
    <div style={{ width: '100%', boxSizing: 'border-box', maxWidth: '1280px', margin: '0 auto', paddingBottom: '60px' }}>
      <style>{`
        .farmer-settings-banner {
          position: relative;
          width: 100%;
          aspect-ratio: 2172 / 460;
          border-radius: 20px;
          overflow: hidden;
          border: 1.5px solid #dce7dd;
          box-shadow: 0 8px 24px rgba(6, 78, 59, 0.08);
          background-color: #f4fbf6;
          margin-bottom: 24px;
        }
        .farmer-settings-banner-img {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          object-position: 50% 57.6%;
        }
        .farmer-settings-layout {
          display: grid;
          grid-template-columns: 260px 1fr;
          gap: 24px;
          align-items: start;
        }
        .farmer-nav-card {
          background: #ffffff;
          border-radius: 18px;
          padding: 12px;
          border: 1.5px solid #dce7dd;
          box-shadow: 0 4px 16px rgba(6, 78, 59, 0.04);
        }
        .farmer-nav-btn {
          width: 100%;
          display: flex;
          align-items: center;
          justifyContent: space-between;
          padding: 12px 14px;
          border-radius: 12px;
          border: none;
          background: transparent;
          font-size: 14px;
          font-weight: 600;
          color: #12352a;
          cursor: pointer;
          transition: all 0.2s ease;
          margin-bottom: 4px;
          text-align: left;
        }
        .farmer-nav-btn:hover {
          background: #ecfdf3;
          color: #064e3b;
        }
        .farmer-nav-btn.active {
          background: #064e3b;
          color: #ffffff;
          font-weight: 700;
        }
        .farmer-content-card {
          background: #ffffff;
          border-radius: 20px;
          padding: 28px 32px;
          border: 1.5px solid #dce7dd;
          box-shadow: 0 4px 18px rgba(6, 78, 59, 0.04);
        }
        .farmer-info-chip {
          background: #f8faf7;
          border: 1.5px solid #e2e8f0;
          border-radius: 12px;
          padding: 12px 16px;
        }
        .farmer-input-field {
          width: 100%;
          box-sizing: border-box;
          background: #f8faf7;
          border: 1.5px solid #e2e8f0;
          border-radius: 12px;
          padding: 11px 14px;
          font-size: 14px;
          font-weight: 600;
          color: #12352a;
          outline: none;
          transition: all 0.2s ease;
        }
        .farmer-input-field:focus {
          border-color: #10b981;
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.15);
        }
        @media (max-width: 1024px) {
          .farmer-settings-layout {
            grid-template-columns: 1fr;
          }
          .farmer-nav-card {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            padding: 8px;
          }
          .farmer-nav-btn {
            width: auto;
            flex: 1 1 calc(33.33% - 8px);
            margin-bottom: 0;
            padding: 10px 12px;
            font-size: 13px;
          }
          .farmer-content-card {
            padding: 22px 20px;
          }
        }
        @media (max-width: 640px) {
          .farmer-settings-banner {
            border-radius: 16px;
            margin-bottom: 18px;
          }
          .farmer-nav-btn {
            flex: 1 1 calc(50% - 8px);
          }
          .farmer-profile-grid {
            grid-template-columns: 1fr !important;
          }
          .farmer-summary-row {
            grid-template-columns: 1fr !important;
          }
          .farmer-metrics-row {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

      {/* Hidden Profile Photo File Picker */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handlePhotoSelect}
      />

      {/* 1. TOP SETTINGS BANNER */}
      <div className="farmer-settings-banner">
        <img
          src="/farmer_settings_banner.png"
          alt={`${text.bannerTitle} — ${text.bannerSubtitle}`}
          className="farmer-settings-banner-img"
        />
      </div>

      {/* Global Alerts */}
      {successMsg && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '12px 18px',
          backgroundColor: '#dcfce7',
          border: '1.5px solid #86efac',
          borderRadius: '14px',
          color: '#15803d',
          fontWeight: '700',
          fontSize: '14px',
          marginBottom: '20px'
        }}>
          <span>✓</span>
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '12px 18px',
          backgroundColor: '#fee2e2',
          border: '1.5px solid #fca5a5',
          borderRadius: '14px',
          color: '#b91c1c',
          fontWeight: '700',
          fontSize: '14px',
          marginBottom: '20px'
        }}>
          <span>⚠️</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 2. MAIN LAYOUT: SIDEBAR NAVIGATION + CONTENT AREA */}
      <div className="farmer-settings-layout">
        {/* LEFT COLUMN: Navigation Sidebar */}
        <aside>
          <div className="farmer-nav-card">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveSection(item.id);
                    setSuccessMsg('');
                    setErrorMsg('');
                  }}
                  className={`farmer-nav-btn ${isActive ? 'active' : ''}`}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '17px' }}>{item.icon}</span>
                    <span>{item.label}</span>
                  </span>
                  <span style={{ fontSize: '13px', opacity: isActive ? 1 : 0.4 }}>❯</span>
                </button>
              );
            })}
          </div>

          {/* Privacy Information Panel */}
          <div style={{
            background: '#ECFDF3',
            border: '1px solid #A7F3D0',
            borderRadius: '16px',
            padding: '14px 16px',
            marginTop: '16px',
            display: 'flex',
            gap: '12px',
            alignItems: 'flex-start'
          }}>
            <div style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: '#10B981',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '12px',
              fontWeight: '800',
              flexShrink: 0,
              marginTop: '1px'
            }}>
              i
            </div>
            <p style={{ margin: 0, fontSize: '12px', color: '#065F46', lineHeight: '1.45', fontWeight: '500' }}>
              {text.privacyNote}
            </p>
          </div>
        </aside>

        {/* RIGHT COLUMN: Content Views */}
        <main>
          {/* ================================================================
              VIEW 1: MY PROFILE (Matching reference image)
          ================================================================ */}
          {activeSection === 'profile' && (
            <div>
              {/* Main Your Profile Card */}
              <div className="farmer-content-card" style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '50%',
                      backgroundColor: '#ECFDF3',
                      border: '1px solid #A7F3D0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '20px',
                      color: '#064E3B'
                    }}>
                      👤
                    </div>
                    <div>
                      <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#064E3B' }}>
                        {text.profileTitle}
                      </h2>
                      <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#64748B' }}>
                        {text.profileSubtitle}
                      </p>
                    </div>
                  </div>

                  <div>
                    {!isEditingProfile ? (
                      <button
                        type="button"
                        onClick={() => setIsEditingProfile(true)}
                        style={{
                          background: '#064E3B',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '10px',
                          padding: '9px 18px',
                          fontSize: '13.5px',
                          fontWeight: '700',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          boxShadow: '0 2px 8px rgba(6, 78, 59, 0.2)'
                        }}
                      >
                        ✏️ {text.btnEditProfile}
                      </button>
                    ) : (
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingProfile(false);
                            if (profile) {
                              setEditForm({
                                name: profile.name || '',
                                mobile: profile.mobile || '',
                                district: profile.district || '',
                                taluk: profile.taluk || '',
                                village: profile.village || '',
                                state: profile.state || 'Tamil Nadu',
                                preferredLanguage: profile.preferredLanguage || lang
                              });
                            }
                          }}
                          style={{
                            background: '#F1F5F9',
                            color: '#475569',
                            border: '1px solid #CBD5E1',
                            borderRadius: '10px',
                            padding: '9px 16px',
                            fontSize: '13.5px',
                            fontWeight: '600',
                            cursor: 'pointer'
                          }}
                        >
                          ✕ {text.btnCancel}
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveProfile}
                          disabled={savingProfile}
                          style={{
                            background: '#15803D',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '10px',
                            padding: '9px 18px',
                            fontSize: '13.5px',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                        >
                          {savingProfile ? `⏳ ${text.btnSaving}` : `✓ ${text.btnSaveProfile}`}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Profile Photo Sub-Card */}
                <div style={{
                  background: '#F8FAF7',
                  border: '1px solid #DCE7DD',
                  borderRadius: '14px',
                  padding: '14px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '24px',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{
                      position: 'relative',
                      width: '54px',
                      height: '54px',
                      borderRadius: '50%',
                      backgroundColor: '#ECFDF3',
                      border: '2px solid #10B981',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}>
                      {customPhotoUrl ? (
                        <img src={customPhotoUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <span style={{ fontSize: '28px' }}>👤</span>
                      )}
                      <div style={{
                        position: 'absolute',
                        bottom: 0,
                        right: 0,
                        backgroundColor: '#064E3B',
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#ffffff',
                        fontSize: '9px'
                      }}>
                        📷
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '15px', fontWeight: '700', color: '#12352A' }}>
                        {text.photoTitle}
                      </div>
                      <div style={{ fontSize: '12.5px', color: '#64748B', marginTop: '1px' }}>
                        {text.photoSubtitle}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      background: '#FFFFFF',
                      border: '1.5px solid #064E3B',
                      color: '#064E3B',
                      borderRadius: '10px',
                      padding: '7px 16px',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    📷 {text.btnChangePhoto}
                  </button>
                </div>

                {/* Profile Fields Grid */}
                <div className="farmer-profile-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '16px' }}>
                  {/* Full Name */}
                  <div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '700', color: '#12352A', marginBottom: '6px' }}>
                      <span>👤</span>
                      <span>{text.fullNameLabel}</span>
                    </label>
                    {isEditingProfile ? (
                      <input
                        type="text"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="farmer-input-field"
                      />
                    ) : (
                      <div className="farmer-info-chip" style={{ fontSize: '14px', fontWeight: '700', color: '#12352A' }}>
                        {profile?.name || activeFarmerName}
                      </div>
                    )}
                  </div>

                  {/* Email Address (Immutable login identifier with Verified badge) */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '700', color: '#12352A' }}>
                        <span>✉️</span>
                        <span>{text.emailLabel}</span>
                      </label>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        background: '#DCFCE7',
                        color: '#15803D',
                        borderRadius: '20px',
                        padding: '2px 8px',
                        fontSize: '11px',
                        fontWeight: '700'
                      }}>
                        ✓ {text.verified}
                      </span>
                    </div>
                    <div className="farmer-info-chip" style={{ fontSize: '14px', fontWeight: '600', color: '#12352A' }}>
                      {profile?.email || 'tamilkumaran1718@gmail.com'}
                    </div>
                  </div>

                  {/* Mobile Number */}
                  <div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '700', color: '#12352A', marginBottom: '6px' }}>
                      <span>📞</span>
                      <span>{text.mobileLabel}</span>
                    </label>
                    {isEditingProfile ? (
                      <input
                        type="text"
                        value={editForm.mobile}
                        placeholder="9876543210"
                        onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                        className="farmer-input-field"
                      />
                    ) : (
                      <div className="farmer-info-chip" style={{ fontSize: '14px', fontWeight: profile?.mobile ? '600' : '400', color: profile?.mobile ? '#12352A' : '#94A3B8', fontStyle: profile?.mobile ? 'normal' : 'italic' }}>
                        {profile?.mobile || text.notAvailable}
                      </div>
                    )}
                  </div>
                </div>

                <div className="farmer-profile-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                  {/* District */}
                  <div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '700', color: '#12352A', marginBottom: '6px' }}>
                      <span>📍</span>
                      <span>{text.districtLabel}</span>
                    </label>
                    {isEditingProfile ? (
                      <select
                        value={editForm.district}
                        onChange={(e) => setEditForm({ ...editForm, district: e.target.value })}
                        className="farmer-input-field"
                      >
                        <option value="">-- {text.districtLabel} --</option>
                        {TN_DISTRICTS.map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    ) : (
                      <div className="farmer-info-chip" style={{ fontSize: '14px', fontWeight: profile?.district ? '600' : '400', color: profile?.district ? '#12352A' : '#94A3B8', fontStyle: profile?.district ? 'normal' : 'italic' }}>
                        {profile?.district || text.notAvailable}
                      </div>
                    )}
                  </div>

                  {/* Village / Taluk */}
                  <div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '700', color: '#12352A', marginBottom: '6px' }}>
                      <span>🏠</span>
                      <span>{text.villageTalukLabel}</span>
                    </label>
                    {isEditingProfile ? (
                      <input
                        type="text"
                        value={editForm.village || editForm.taluk}
                        placeholder="Village or Taluk"
                        onChange={(e) => setEditForm({ ...editForm, village: e.target.value, taluk: e.target.value })}
                        className="farmer-input-field"
                      />
                    ) : (
                      <div className="farmer-info-chip" style={{ fontSize: '14px', fontWeight: (profile?.village || profile?.taluk) ? '600' : '400', color: (profile?.village || profile?.taluk) ? '#12352A' : '#94A3B8', fontStyle: (profile?.village || profile?.taluk) ? 'normal' : 'italic' }}>
                        {profile?.village || profile?.taluk || text.notAvailable}
                      </div>
                    )}
                  </div>

                  {/* Preferred Language */}
                  <div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '700', color: '#12352A', marginBottom: '6px' }}>
                      <span>🌐</span>
                      <span>{text.preferredLangLabel}</span>
                    </label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => handleSelectLanguage('en')}
                        style={{
                          flex: 1,
                          padding: '10px 8px',
                          borderRadius: '12px',
                          border: lang === 'en' ? '2px solid #064E3B' : '1px solid #DCE7DD',
                          backgroundColor: lang === 'en' ? '#ECFDF3' : '#F8FAF7',
                          color: lang === 'en' ? '#064E3B' : '#64748B',
                          fontWeight: '700',
                          fontSize: '13px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px'
                        }}
                      >
                        {lang === 'en' && <span>✓</span>}
                        <span>English</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectLanguage('ta')}
                        style={{
                          flex: 1,
                          padding: '10px 8px',
                          borderRadius: '12px',
                          border: lang === 'ta' ? '2px solid #064E3B' : '1px solid #DCE7DD',
                          backgroundColor: lang === 'ta' ? '#ECFDF3' : '#F8FAF7',
                          color: lang === 'ta' ? '#064E3B' : '#64748B',
                          fontWeight: '700',
                          fontSize: '13px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px'
                        }}
                      >
                        {lang === 'ta' && <span>✓</span>}
                        <span>தமிழ்</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Lower Row: Farm Details Summary + Account Security & Data */}
              <div className="farmer-summary-row" style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '20px' }}>
                {/* Farm Details Card */}
                <div className="farmer-content-card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        backgroundColor: '#ECFDF3',
                        border: '1px solid #A7F3D0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '18px'
                      }}>
                        🌱
                      </div>
                      <div>
                        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#064E3B' }}>
                          {text.farmDetailsTitle}
                        </h3>
                        <p style={{ margin: '1px 0 0 0', fontSize: '12px', color: '#64748B' }}>
                          {text.farmDetailsSubtitle}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveSection('farm');
                        setIsEditingFarm(true);
                      }}
                      style={{
                        background: '#FFFFFF',
                        border: '1.5px solid #064E3B',
                        color: '#064E3B',
                        borderRadius: '10px',
                        padding: '6px 14px',
                        fontSize: '12.5px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      ✏️ {text.btnUpdateFarm}
                    </button>
                  </div>

                  {/* 3 Metric Chips */}
                  <div className="farmer-metrics-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                    <div style={{ background: '#F8FAF7', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '10px 12px' }}>
                      <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: '600' }}>{text.farmSize}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                        <span>📏</span>
                        <span style={{ fontSize: '13px', fontWeight: '700', color: farmDetails?.landSize ? '#12352A' : '#94A3B8', fontStyle: farmDetails?.landSize ? 'normal' : 'italic' }}>
                          {farmDetails?.landSize ? `${farmDetails.landSize} ${farmDetails.landUnit || 'Acres'}` : text.notAddedYet}
                        </span>
                      </div>
                    </div>

                    <div style={{ background: '#F8FAF7', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '10px 12px' }}>
                      <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: '600' }}>{text.mainCrop}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                        <span>🌱</span>
                        <span style={{ fontSize: '13px', fontWeight: '700', color: farmDetails?.mainCrops?.length ? '#12352A' : '#94A3B8', fontStyle: farmDetails?.mainCrops?.length ? 'normal' : 'italic' }}>
                          {farmDetails?.mainCrops?.length ? farmDetails.mainCrops[0] : text.notAddedYet}
                        </span>
                      </div>
                    </div>

                    <div style={{ background: '#F8FAF7', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '10px 12px' }}>
                      <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: '600' }}>{text.soilType}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                        <span>🟫</span>
                        <span style={{ fontSize: '13px', fontWeight: '700', color: farmDetails?.soilType ? '#12352A' : '#94A3B8', fontStyle: farmDetails?.soilType ? 'normal' : 'italic' }}>
                          {farmDetails?.soilType || text.notAddedYet}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Account Security & Your Data Quick Cards */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {/* Account Security Mini-Card */}
                  <div className="farmer-content-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '50%',
                        backgroundColor: '#FEF3C7',
                        border: '1px solid #FDE68A',
                        color: '#B45309',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '18px',
                        flexShrink: 0
                      }}>
                        🛡️
                      </div>
                      <div>
                        <div style={{ fontSize: '14.5px', fontWeight: '700', color: '#12352A' }}>
                          {text.accountSecurityTitle}
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B' }}>
                          {text.accountSecuritySubtitle}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveSection('security')}
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid #DCE7DD',
                        color: '#064E3B',
                        borderRadius: '10px',
                        padding: '6px 12px',
                        fontSize: '12px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {text.btnReviewSecurity} ❯
                    </button>
                  </div>

                  {/* Your Data Mini-Card */}
                  <div className="farmer-content-card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '50%',
                        backgroundColor: '#FEF3C7',
                        border: '1px solid #FDE68A',
                        color: '#B45309',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '18px',
                        flexShrink: 0
                      }}>
                        💾
                      </div>
                      <div>
                        <div style={{ fontSize: '14.5px', fontWeight: '700', color: '#12352A' }}>
                          {text.yourDataTitle}
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B' }}>
                          {text.yourDataSubtitle}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadMyData}
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid #064E3B',
                        color: '#064E3B',
                        borderRadius: '10px',
                        padding: '6px 12px',
                        fontSize: '12px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      ⬇️ {text.btnDownloadData}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              VIEW 2: MY FARM (Full Farm Details Management)
          ================================================================ */}
          {activeSection === 'farm' && (
            <div className="farmer-content-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '42px', height: '42px', borderRadius: '50%', backgroundColor: '#ECFDF3', border: '1px solid #A7F3D0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>
                    🌱
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#064E3B' }}>{text.farmDetailsTitle}</h2>
                    <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#64748B' }}>{text.farmDetailsSubtitle}</p>
                  </div>
                </div>

                <div>
                  {!isEditingFarm ? (
                    <button
                      type="button"
                      onClick={() => setIsEditingFarm(true)}
                      style={{
                        background: '#064E3B',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '9px 18px',
                        fontSize: '13.5px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      ✏️ {text.btnUpdateFarm}
                    </button>
                  ) : (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => setIsEditingFarm(false)}
                        style={{
                          background: '#F1F5F9',
                          color: '#475569',
                          border: '1px solid #CBD5E1',
                          borderRadius: '10px',
                          padding: '9px 16px',
                          fontSize: '13.5px',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        ✕ {text.btnCancelFarm}
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveFarm}
                        disabled={savingFarm}
                        style={{
                          background: '#15803D',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '10px',
                          padding: '9px 18px',
                          fontSize: '13.5px',
                          fontWeight: '700',
                          cursor: 'pointer'
                        }}
                      >
                        {savingFarm ? `⏳ ${text.btnSaving}` : `✓ ${text.btnSaveFarm}`}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#12352A', marginBottom: '6px' }}>
                    {text.farmSize}
                  </label>
                  {isEditingFarm ? (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="number"
                        value={farmEditForm.landSize}
                        placeholder="e.g. 5"
                        onChange={(e) => setFarmEditForm({ ...farmEditForm, landSize: e.target.value })}
                        className="farmer-input-field"
                        style={{ flex: 2 }}
                      />
                      <select
                        value={farmEditForm.landUnit}
                        onChange={(e) => setFarmEditForm({ ...farmEditForm, landUnit: e.target.value })}
                        className="farmer-input-field"
                        style={{ flex: 1 }}
                      >
                        {LAND_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                      </select>
                    </div>
                  ) : (
                    <div className="farmer-info-chip" style={{ fontSize: '14px', fontWeight: '600', color: '#12352A' }}>
                      {farmDetails?.landSize ? `${farmDetails.landSize} ${farmDetails.landUnit || 'Acres'}` : text.notAddedYet}
                    </div>
                  )}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#12352A', marginBottom: '6px' }}>
                    {text.soilType}
                  </label>
                  {isEditingFarm ? (
                    <select
                      value={farmEditForm.soilType}
                      onChange={(e) => setFarmEditForm({ ...farmEditForm, soilType: e.target.value })}
                      className="farmer-input-field"
                    >
                      <option value="">-- {text.soilType} --</option>
                      {SOIL_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  ) : (
                    <div className="farmer-info-chip" style={{ fontSize: '14px', fontWeight: '600', color: '#12352A' }}>
                      {farmDetails?.soilType || text.notAddedYet}
                    </div>
                  )}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#12352A', marginBottom: '6px' }}>
                    {text.irrigationLabel}
                  </label>
                  {isEditingFarm ? (
                    <select
                      value={farmEditForm.irrigationType}
                      onChange={(e) => setFarmEditForm({ ...farmEditForm, irrigationType: e.target.value })}
                      className="farmer-input-field"
                    >
                      <option value="">-- {text.irrigationLabel} --</option>
                      {IRRIGATION_TYPES.map(i => <option key={i} value={i}>{i}</option>)}
                    </select>
                  ) : (
                    <div className="farmer-info-chip" style={{ fontSize: '14px', fontWeight: '600', color: '#12352A' }}>
                      {farmDetails?.irrigationType || text.notAddedYet}
                    </div>
                  )}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#12352A', marginBottom: '6px' }}>
                    {text.farmingMethodLabel}
                  </label>
                  {isEditingFarm ? (
                    <select
                      value={farmEditForm.farmingMethod}
                      onChange={(e) => setFarmEditForm({ ...farmEditForm, farmingMethod: e.target.value })}
                      className="farmer-input-field"
                    >
                      <option value="">-- {text.farmingMethodLabel} --</option>
                      {FARMING_METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  ) : (
                    <div className="farmer-info-chip" style={{ fontSize: '14px', fontWeight: '600', color: '#12352A' }}>
                      {farmDetails?.farmingMethod || text.notAddedYet}
                    </div>
                  )}
                </div>
              </div>

              {/* Main Crops Selector */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#12352A', marginBottom: '8px' }}>
                  {text.mainCropsLabel}
                </label>
                {isEditingFarm ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {COMMON_CROPS_LIST.map((crop) => {
                      const selected = (farmEditForm.mainCrops || []).includes(crop);
                      return (
                        <button
                          key={crop}
                          type="button"
                          onClick={() => handleToggleCrop(crop)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '20px',
                            border: selected ? '1.5px solid #064E3B' : '1px solid #DCE7DD',
                            backgroundColor: selected ? '#ECFDF3' : '#FFFFFF',
                            color: selected ? '#064E3B' : '#475569',
                            fontWeight: '700',
                            fontSize: '12px',
                            cursor: 'pointer'
                          }}
                        >
                          {selected ? '✓ ' : '+ '} {crop}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {farmDetails?.mainCrops?.length ? (
                      farmDetails.mainCrops.map(c => (
                        <span key={c} style={{ background: '#ECFDF3', color: '#064E3B', padding: '6px 14px', borderRadius: '16px', fontSize: '13px', fontWeight: '700', border: '1px solid #A7F3D0' }}>
                          🌱 {c}
                        </span>
                      ))
                    ) : (
                      <span style={{ color: '#94A3B8', fontStyle: 'italic', fontSize: '13px' }}>{text.notAddedYet}</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================================================================
              VIEW 3: LANGUAGE & DISPLAY
          ================================================================ */}
          {activeSection === 'language' && (
            <div className="farmer-content-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '50%', backgroundColor: '#ECFDF3', border: '1px solid #A7F3D0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>
                  🌐
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#064E3B' }}>{text.langDisplayTitle}</h2>
                  <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#64748B' }}>{text.langDisplaySubtitle}</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                <div
                  onClick={() => handleSelectLanguage('en')}
                  style={{
                    padding: '20px',
                    borderRadius: '16px',
                    border: lang === 'en' ? '2.5px solid #064E3B' : '1.5px solid #DCE7DD',
                    backgroundColor: lang === 'en' ? '#ECFDF3' : '#FFFFFF',
                    cursor: 'pointer',
                    boxShadow: lang === 'en' ? '0 4px 14px rgba(6, 78, 59, 0.1)' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '17px', fontWeight: '800', color: '#064E3B' }}>English</div>
                    <div style={{ fontSize: '12.5px', color: '#64748B', marginTop: '2px' }}>English interface</div>
                  </div>
                  <div style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    border: lang === 'en' ? '6px solid #064E3B' : '2px solid #CBD5E1',
                    backgroundColor: '#ffffff'
                  }} />
                </div>

                <div
                  onClick={() => handleSelectLanguage('ta')}
                  style={{
                    padding: '20px',
                    borderRadius: '16px',
                    border: lang === 'ta' ? '2.5px solid #064E3B' : '1.5px solid #DCE7DD',
                    backgroundColor: lang === 'ta' ? '#ECFDF3' : '#FFFFFF',
                    cursor: 'pointer',
                    boxShadow: lang === 'ta' ? '0 4px 14px rgba(6, 78, 59, 0.1)' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <div>
                    <div style={{ fontSize: '17px', fontWeight: '800', color: '#064E3B' }}>தமிழ் (Tamil)</div>
                    <div style={{ fontSize: '12.5px', color: '#64748B', marginTop: '2px' }}>தமிழ் இடைமுகம்</div>
                  </div>
                  <div style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    border: lang === 'ta' ? '6px solid #064E3B' : '2px solid #CBD5E1',
                    backgroundColor: '#ffffff'
                  }} />
                </div>
              </div>

              {/* Temperature Unit */}
              <div style={{ background: '#F8FAF7', border: '1px solid #DCE7DD', borderRadius: '14px', padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <div style={{ fontSize: '14.5px', fontWeight: '700', color: '#12352A' }}>{text.tempUnitLabel}</div>
                  <div style={{ fontSize: '12.5px', color: '#64748B' }}>Weather and soil forecast display unit</div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {['Celsius', 'Fahrenheit'].map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => handleSavePref({ ...prefForm, temperatureUnit: u })}
                      style={{
                        padding: '8px 16px',
                        borderRadius: '10px',
                        border: prefForm.temperatureUnit === u ? '2px solid #064E3B' : '1px solid #CBD5E1',
                        backgroundColor: prefForm.temperatureUnit === u ? '#ECFDF3' : '#FFFFFF',
                        color: prefForm.temperatureUnit === u ? '#064E3B' : '#475569',
                        fontWeight: '700',
                        fontSize: '13px',
                        cursor: 'pointer'
                      }}
                    >
                      {u === 'Celsius' ? '°C Celsius' : '°F Fahrenheit'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              VIEW 4: NOTIFICATIONS
          ================================================================ */}
          {activeSection === 'notifications' && (
            <div className="farmer-content-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '50%', backgroundColor: '#ECFDF3', border: '1px solid #A7F3D0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>
                  🔔
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#064E3B' }}>{text.notifTitle}</h2>
                  <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#64748B' }}>{text.notifSubtitle}</p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {[
                  { key: 'weatherAlerts', title: text.weatherAlerts, desc: text.weatherAlertsDesc },
                  { key: 'schemeAlerts', title: text.schemeAlerts, desc: text.schemeAlertsDesc },
                  { key: 'systemNotifications', title: text.systemNotifs, desc: text.systemNotifsDesc },
                  { key: 'marketAlerts', title: text.marketAlerts, desc: text.marketAlertsDesc }
                ].map((item) => {
                  const checked = prefForm.notifications?.[item.key] ?? true;
                  return (
                    <div
                      key={item.key}
                      onClick={() => {
                        const updated = {
                          ...prefForm,
                          notifications: {
                            ...prefForm.notifications,
                            [item.key]: !checked
                          }
                        };
                        setPrefForm(updated);
                        handleSavePref(updated);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '16px 20px',
                        borderRadius: '14px',
                        border: '1.5px solid #E2E8F0',
                        backgroundColor: checked ? '#F8FAF7' : '#FFFFFF',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '14.5px', fontWeight: '700', color: '#12352A' }}>{item.title}</div>
                        <div style={{ fontSize: '12.5px', color: '#64748B', marginTop: '2px' }}>{item.desc}</div>
                      </div>
                      <div style={{
                        width: '44px',
                        height: '24px',
                        borderRadius: '14px',
                        backgroundColor: checked ? '#10B981' : '#CBD5E1',
                        position: 'relative',
                        transition: 'background 0.2s ease',
                        flexShrink: 0
                      }}>
                        <div style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '50%',
                          backgroundColor: '#ffffff',
                          position: 'absolute',
                          top: '3px',
                          left: checked ? '23px' : '3px',
                          transition: 'left 0.2s ease',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                        }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================================================================
              VIEW 5: PRIVACY & SECURITY
          ================================================================ */}
          {activeSection === 'security' && (
            <div>
              {/* Change Password Card */}
              <div className="farmer-content-card" style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                  <div style={{ width: '42px', height: '42px', borderRadius: '50%', backgroundColor: '#FEF3C7', border: '1px solid #FDE68A', color: '#B45309', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>
                    🛡️
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#064E3B' }}>{text.changePwdTitle}</h2>
                    <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#64748B' }}>{text.changePwdSubtitle}</p>
                  </div>
                </div>

                {pwdSuccessMsg && (
                  <div style={{ padding: '10px 16px', background: '#DCFCE7', color: '#15803D', borderRadius: '10px', fontSize: '13px', fontWeight: '700', marginBottom: '16px' }}>
                    ✓ {pwdSuccessMsg}
                  </div>
                )}
                {pwdErrorMsg && (
                  <div style={{ padding: '10px 16px', background: '#FEE2E2', color: '#B91C1C', borderRadius: '10px', fontSize: '13px', fontWeight: '700', marginBottom: '16px' }}>
                    ⚠️ {pwdErrorMsg}
                  </div>
                )}

                <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '520px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#12352A', marginBottom: '5px' }}>
                      {text.currentPwdLabel}
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showCurrentPwd ? 'text' : 'password'}
                        value={pwdForm.currentPassword}
                        onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                        className="farmer-input-field"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPwd(!showCurrentPwd)}
                        style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '15px' }}
                      >
                        {showCurrentPwd ? '👁️' : '🔒'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#12352A', marginBottom: '5px' }}>
                      {text.newPwdLabel}
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showNewPwd ? 'text' : 'password'}
                        value={pwdForm.newPassword}
                        onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                        className="farmer-input-field"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPwd(!showNewPwd)}
                        style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '15px' }}
                      >
                        {showNewPwd ? '👁️' : '🔒'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#12352A', marginBottom: '5px' }}>
                      {text.confirmPwdLabel}
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showConfirmPwd ? 'text' : 'password'}
                        value={pwdForm.confirmPassword}
                        onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                        className="farmer-input-field"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                        style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '15px' }}
                      >
                        {showConfirmPwd ? '👁️' : '🔒'}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingPwd}
                    style={{
                      marginTop: '6px',
                      background: '#064E3B',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '10px',
                      padding: '11px 22px',
                      fontSize: '14px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      alignSelf: 'flex-start'
                    }}
                  >
                    {savingPwd ? `⏳ ${text.btnUpdatingPwd}` : `🔐 ${text.btnUpdatePwd}`}
                  </button>
                </form>
              </div>

              {/* Active Sessions Card */}
              <div className="farmer-content-card" style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '42px', height: '42px', borderRadius: '50%', backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', color: '#1D4ED8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>
                      💻
                    </div>
                    <div>
                      <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#064E3B' }}>{text.sessionsTitle}</h2>
                      <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#64748B' }}>{text.sessionsSubtitle}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={sessionActionLoading || sessions.length === 0}
                    onClick={handleLogoutAllDevices}
                    style={{
                      background: '#FFF1F2',
                      border: '1px solid #FECDD3',
                      color: '#BE123C',
                      borderRadius: '8px',
                      padding: '8px 16px',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: sessions.length === 0 ? 'not-allowed' : 'pointer'
                    }}
                  >
                    🚫 {text.btnLogoutAllDevices}
                  </button>
                </div>

                {sessionMsg.text && (
                  <div style={{
                    padding: '10px 16px',
                    background: sessionMsg.type === 'success' ? '#DCFCE7' : '#FEE2E2',
                    color: sessionMsg.type === 'success' ? '#15803D' : '#B91C1C',
                    borderRadius: '10px',
                    fontSize: '13px',
                    fontWeight: '700',
                    marginBottom: '16px'
                  }}>
                    {sessionMsg.type === 'success' ? '✓ ' : '⚠️ '} {sessionMsg.text}
                  </div>
                )}

                {loadingSessions ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: '#64748B', fontSize: '14px' }}>
                    ⏳ {text.loadingText}
                  </div>
                ) : sessions.length === 0 ? (
                  <div style={{ padding: '20px', textAlign: 'center', color: '#64748B', fontSize: '13.5px' }}>
                    {text.noActiveSessions}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {sessions.map((sess) => (
                      <div
                        key={sess.sessionId}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '12px 16px',
                          background: sess.isCurrent ? '#F0FDF4' : '#F8FAFC',
                          border: sess.isCurrent ? '1px solid #BBF7D0' : '1px solid #E2E8F0',
                          borderRadius: '10px',
                          flexWrap: 'wrap',
                          gap: '12px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{ fontSize: '22px' }}>
                            {sess.deviceLabel?.toLowerCase().includes('mobile') ? '📱' : '💻'}
                          </span>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '14px', fontWeight: '700', color: '#1E293B' }}>
                                {sess.deviceLabel || 'Browser Session'}
                              </span>
                              {sess.isCurrent && (
                                <span style={{
                                  fontSize: '11px',
                                  fontWeight: '800',
                                  background: '#DCFCE7',
                                  color: '#15803D',
                                  padding: '2px 8px',
                                  borderRadius: '12px'
                                }}>
                                  ✓ {text.currentDeviceBadge}
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '3px' }}>
                              <span>{text.ipLabel}: <code>{sess.ipAddress || '—'}</code></span>
                              <span style={{ margin: '0 8px' }}>•</span>
                              <span>{text.lastActiveLabel}: {new Date(sess.lastSeenAt || sess.createdAt).toLocaleString()}</span>
                            </div>
                          </div>
                        </div>

                        {!sess.isCurrent && (
                          <button
                            type="button"
                            disabled={sessionActionLoading}
                            onClick={() => handleRevokeSession(sess.sessionId)}
                            style={{
                              background: '#F1F5F9',
                              border: '1px solid #CBD5E1',
                              color: '#475569',
                              borderRadius: '8px',
                              padding: '6px 12px',
                              fontSize: '12px',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            🚪 {text.btnRevokeSession}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Status & Sign Out */}
              <div className="farmer-content-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
                <div>
                  <div style={{ fontSize: '15px', fontWeight: '700', color: '#12352A' }}>{text.btnLogout}</div>
                  <div style={{ fontSize: '12.5px', color: '#64748B' }}>{text.logoutSubtitle}</div>
                </div>
                <button
                  type="button"
                  onClick={handleSecurityLogout}
                  style={{
                    background: '#FEE2E2',
                    border: '1px solid #FCA5A5',
                    color: '#B91C1C',
                    borderRadius: '10px',
                    padding: '8px 18px',
                    fontSize: '13.5px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  🚪 {text.btnLogout}
                </button>
              </div>
            </div>
          )}

          {/* ================================================================
              VIEW 6: MY DATA (Records & Download)
          ================================================================ */}
          {activeSection === 'mydata' && (
            <div className="farmer-content-card">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '42px', height: '42px', borderRadius: '50%', backgroundColor: '#ECFDF3', border: '1px solid #A7F3D0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>
                    📊
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: '#064E3B' }}>{text.myDataTitle}</h2>
                    <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#64748B' }}>{text.myDataSubtitle}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadMyData}
                  style={{
                    background: '#064E3B',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '10px 20px',
                    fontSize: '13.5px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  ⬇️ {text.btnDownloadData}
                </button>
              </div>

              {/* Activity Records Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                {[
                  { title: text.historyCrop, icon: '🌾', count: myData?.cropCount || 0, tab: 'recommendation' },
                  { title: text.historyDisease, icon: '🔬', count: myData?.diseaseCount || 0, tab: 'detection' },
                  { title: text.historyFert, icon: '🧪', count: myData?.fertilizerCount || 0, tab: 'fertilizer' },
                  { title: text.historyReports, icon: '📄', count: myData?.reportCount || 0, tab: 'report' }
                ].map((stat) => (
                  <div
                    key={stat.title}
                    style={{
                      background: '#F8FAF7',
                      border: '1.5px solid #DCE7DD',
                      borderRadius: '14px',
                      padding: '16px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      minHeight: '110px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '20px' }}>{stat.icon}</span>
                      <div style={{ fontSize: '14px', fontWeight: '700', color: '#12352A' }}>{stat.title}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '12px' }}>
                      <span style={{ fontSize: '16px', fontWeight: '800', color: '#064E3B' }}>
                        {stat.count} {text.recordsCount}
                      </span>
                      {onNavigateTab && (
                        <button
                          type="button"
                          onClick={() => onNavigateTab(stat.tab)}
                          style={{
                            background: '#FFFFFF',
                            border: '1px solid #064E3B',
                            color: '#064E3B',
                            borderRadius: '8px',
                            padding: '4px 10px',
                            fontSize: '11.5px',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                        >
                          {text.btnOpen} ❯
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default FarmerSettings;
