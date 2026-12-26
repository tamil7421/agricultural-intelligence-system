import { useState, useEffect, useRef } from 'react';
import { apiFetch } from './utils/apiFetch';
import { API_BASE_URL } from './config/apiConfig';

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
  'Clay Soil', 'Sandy Soil', 'Black Soil', 'Loamy Soil', 'Red Soil'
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

const Settings = ({ lang = 'en', setLang, onProfileUpdate, onFarmDetailsUpdate, onPreferencesUpdate, onNavigateTab }) => {
  const [activeSection, setActiveSection] = useState('profile');

  // Real authenticated profile state
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [photoNotice, setPhotoNotice] = useState(false);

  // My Data state (Step 7)
  const [myData, setMyData] = useState(null);
  const [loadingMyData, setLoadingMyData] = useState(true);
  const [myDataError, setMyDataError] = useState('');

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
  const [isEditingPref, setIsEditingPref] = useState(false);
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

  // Security / Password State (Step 6)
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

  const t = {
    en: {
      title: "Settings",
      subtitle: "Manage your profile, farm details, preferences and account settings",
      navProfile: "Profile",
      navFarm: "Farm Details",
      navPreferences: "Preferences",
      navSecurity: "Security",
      navMyData: "My Data",

      // Profile Section
      profileHeader: "Farmer Profile Information",
      profileDesc: "Personal and identification details associated with your agricultural account.",
      btnEdit: "Edit Profile",
      btnCancel: "Cancel",
      btnSave: "Save Profile",
      btnSaving: "Saving Changes...",
      photoLabel: "Profile Photo",
      photoPlaceholder: "No photo uploaded",
      photoUnavailableText: "Profile photo upload is currently unavailable in this system.",
      btnUploadPhoto: "Change Photo",
      fullNameLabel: "Full Name",
      emailLabel: "Email Address",
      mobileLabel: "Mobile Number",
      farmerIdLabel: "Farmer ID",
      districtLabel: "District",
      talukLabel: "Taluk",
      villageLabel: "Village",
      stateLabel: "State",
      langLabel: "Preferred Language",
      badgeVerified: "Verified Farmer Account",
      immutableEmailNote: "Email is your login identifier and cannot be modified.",
      immutableFarmerIdNote: "Permanent identifier assigned by the agricultural system.",
      mobileHint: "10-digit Indian mobile number (e.g., 9876543210)",
      selectDistrict: "-- Select District --",
      errNameRequired: "Full Name is required and must be at least 2 characters.",
      errMobileInvalid: "Please enter a valid 10-digit mobile number starting with 6-9.",
      successSavedProfile: "Farmer profile updated successfully!",
      loadingText: "Loading farmer profile...",

      // Farm Details Section
      farmHeader: "Agricultural Land & Farm Details",
      farmDesc: "Overview of your cultivated land, soil type, crops, and irrigation practices.",
      btnEditFarm: "Edit Farm Details",
      btnSaveFarm: "Save Farm Details",
      btnSavingFarm: "Saving Farm Details...",
      farmLocLabel: "Farm Location",
      landSizeLabel: "Land Size",
      landUnitLabel: "Land Unit",
      mainCropsLabel: "Main Crops Cultivated",
      cropsPlaceholder: "Click crops below or type and press Enter",
      soilTypeLabel: "Soil Type",
      irrigationLabel: "Irrigation Type",
      methodLabel: "Farming Method",
      selectSoil: "-- Select Soil Type --",
      selectIrrigation: "-- Select Irrigation Method --",
      selectMethod: "-- Select Farming Method --",
      errLandSize: "Land size must be a valid non-negative number.",
      successSavedFarm: "Farm details saved and persisted successfully!",
      loadingFarmText: "Loading farm details...",

      // Preferences Section
      prefHeader: "System & Regional Preferences",
      prefDesc: "Customize display settings, measurement units, notification choices, and report configurations.",
      btnEditPref: "Edit Preferences",
      btnSavePref: "Save Preferences",
      btnSavingPref: "Saving Preferences...",
      dispLangLabel: "Display Language",
      langDesc: "Choose your preferred system interface language.",
      tempUnitLabel: "Temperature Unit",
      tempDesc: "Select unit for meteorological forecasts and soil telemetry.",
      celsius: "Celsius (°C)",
      fahrenheit: "Fahrenheit (°F)",
      notifHeader: "Notification Preferences",
      notifNotice: "ℹ️ Notification preferences are securely saved to your farmer profile. Note: External automated SMS / Push broadcast dispatching is currently not configured on this server.",
      marketAlerts: "Market Price Alerts",
      marketAlertsDesc: "Receive alerts when local mandi prices fluctuate significantly.",
      weatherAlerts: "Weather Alerts & Advisories",
      weatherAlertsDesc: "Alerts for sudden rainfall, heatwaves, or cyclone warnings.",
      schemeAlerts: "Government Scheme Updates",
      schemeAlertsDesc: "Notifications for new subsidies and agricultural welfare releases.",
      systemNotifs: "System & Service Notifications",
      systemNotifsDesc: "Updates on platform features and crop disease models.",
      reportPrefHeader: "Smart Report Preferences",
      reportPrefDesc: "Customize the default data sections included in your generated AI Smart Farmer Reports.",
      includeWeather: "Include Live Weather in Downloads",
      includeWeatherDesc: "Embed microclimate analysis and hourly weather charts in report exports.",
      includeMarket: "Include Market Price Highlights in Downloads",
      includeMarketDesc: "Include district APMC mandi price charts in PDF and Excel exports.",
      defaultFormatLabel: "Default Export Format",
      successSavedPref: "Preferences updated and persisted successfully!",
      loadingPrefText: "Loading preferences...",

      // Security Section
      securityHeader: "Account Security & Credentials",
      securityDesc: "Manage account password and view active authentication status.",
      changePwdTitle: "Change Password",
      currentPwdLabel: "Current Password",
      newPwdLabel: "New Password",
      confirmPwdLabel: "Confirm New Password",
      pwdReqNote: "Password must be at least 6 characters long.",
      btnUpdatePwd: "Update Password",
      btnUpdatingPwd: "Updating Password...",
      errCurrentPwdRequired: "Current password is required.",
      errNewPwdShort: "New password must be at least 6 characters long.",
      errPwdMismatch: "New password and confirm password do not match.",
      errPwdSame: "New password must be different from current password.",
      successPwdChanged: "Password changed successfully! Please use your new password for future logins.",
      sessionInfoTitle: "Authentication & Account Status",
      accountStatusLabel: "Account Status",
      accountCreatedLabel: "Account Created Date",
      lastUpdatedLabel: "Last Updated Date",
      activeRoleLabel: "Assigned Role",
      statusActive: "Active",
      lastLoginLabel: "Last Login",
      ipAddressLabel: "IP Address",
      deviceInfoLabel: "Device Information",
      sessionActionTitle: "Account Session",
      btnLogout: "Logout from Device",
      logoutDesc: "Securely sign out of your agricultural account on this browser.",
      dangerZoneTitle: "Account Deletion",
      deleteAccountUnavailable: "Self-Service Deletion Unavailable",
      deleteAccountNotice: "Self-service account deletion is currently not supported to protect farmer subsidy eligibility and agricultural survey integrity. If you need to deactivate or close your account, please contact the Agricultural Intelligence Administration.",

      // My Data Section
      myDataHeader: "My Agricultural Records & Activity",
      myDataDesc: "Review your authenticated history, recorded recommendations, and access connected modules.",
      historyDisease: "Disease Detection History",
      historyCrop: "Crop Recommendations",
      historyFert: "Fertilizer Recommendations",
      historyWeather: "Weather & Advisories",
      historyReports: "Saved Smart Farmer Reports",
      historyMarket: "Market Watchlist & Mandi Data",
      statusEmpty: "No records available",
      btnOpenModule: "Open Module",
      recordCountLabel: "records recorded",
      recordsCountSingle: "record recorded",
      loadingMyDataText: "Loading farmer activity records...",
      viewHistoryArrow: "Open",
      recentRecordsTitle: "Recent Records",
      placeholderText: "Not available",
      readOnlyNote: "All settings and history records are fully active and connected to the live agricultural database."
    },
    ta: {
      title: "அமைப்புகள்",
      subtitle: "உங்கள் சுயவிவரம், பண்ணை விவரங்கள், விருப்பத்தேர்வுகள் மற்றும் கணக்கு அமைப்புகளை நிர்வகிக்கவும்",
      navProfile: "சுயவிவரம்",
      navFarm: "பண்ணை விவரங்கள்",
      navPreferences: "விருப்பத்தேர்வுகள்",
      navSecurity: "பாதுகாப்பு",
      navMyData: "எனது தரவுகள்",

      // Profile Section
      profileHeader: "விவசாயி சுயவிவரத் தகவல்கள்",
      profileDesc: "உங்கள் வேளாண் கணக்குடன் தொடர்புடைய தனிப்பட்ட மற்றும் அடையாள விவரங்கள்.",
      btnEdit: "சுயவிவரத்தைத் திருத்து",
      btnCancel: "ரத்து செய்",
      btnSave: "மாற்றங்களைச் சேமி",
      btnSaving: "சேமிக்கப்படுகிறது...",
      photoLabel: "சுயவிவரப் படம்",
      photoPlaceholder: "படம் எதுவும் பதிவேற்றப்படவில்லை",
      photoUnavailableText: "சுயவிவரப் படம் பதிவேற்றும் வசதி தற்போது இந்த அமைப்பில் கிடைக்கவில்லை.",
      btnUploadPhoto: "படத்தை மாற்று",
      fullNameLabel: "முழு பெயர்",
      emailLabel: "மின்னஞ்சல் முகவரி",
      mobileLabel: "கைபேசி எண்",
      farmerIdLabel: "விவசாயி அடையாள எண் (Farmer ID)",
      districtLabel: "மாவட்டம்",
      talukLabel: "வட்டம் (தாலுகா)",
      villageLabel: "கிராமம்",
      stateLabel: "மாநிலம்",
      langLabel: "விருப்பமான மொழி",
      badgeVerified: "சரிபார்க்கப்பட்ட விவசாயி கணக்கு",
      immutableEmailNote: "மின்னஞ்சல் உங்கள் உள்நுழைவு முகவரியாகும், இதை மாற்ற முடியாது.",
      immutableFarmerIdNote: "வேளாண் அமைப்பால் வழங்கப்பட்ட நிரந்தர அடையாள எண்.",
      mobileHint: "10-இலக்க இந்திய கைபேசி எண் (எ.கா. 9876543210)",
      selectDistrict: "-- மாவட்டத்தைத் தேர்ந்தெடுக்கவும் --",
      errNameRequired: "முழு பெயர் கட்டாயமானது மற்றும் குறைந்தது 2 எழுத்துகள் இருக்க வேண்டும்.",
      errMobileInvalid: "6-9 இல் தொடங்கும் செல்லுபடியாகும் 10-இலக்க கைபேசி எண்ணை உள்ளிடவும்.",
      successSavedProfile: "விவசாயி சுயவிவரம் வெற்றிகரமாக புதுப்பிக்கப்பட்டது!",
      loadingText: "சுயவிவரத் தரவுகள் ஏற்றப்படுகின்றன...",

      // Farm Details Section
      farmHeader: "வேளாண் நிலம் & பண்ணை விவரங்கள்",
      farmDesc: "உங்கள் சாகுபடி நிலம், மண் வகை, பயிர்கள் மற்றும் நீர்ப்பாசன முறைகள் பற்றிய கண்ணோட்டம்.",
      btnEditFarm: "பண்ணை விவரங்களைத் திருத்து",
      btnSaveFarm: "பண்ணை விவரங்களைச் சேமி",
      btnSavingFarm: "சேமிக்கப்படுகிறது...",
      farmLocLabel: "பண்ணை இருப்பிடம்",
      landSizeLabel: "நிலத்தின் அளவு",
      landUnitLabel: "நில அளவு அலகு",
      mainCropsLabel: "முக்கிய சாகுபடி பயிர்கள்",
      cropsPlaceholder: "கீழுள்ள பயிர்களைத் தேர்ந்தெடுக்கவும் அல்லது தட்டச்சு செய்யவும்",
      soilTypeLabel: "மண் வகை",
      irrigationLabel: "நீர்ப்பாசன முறை",
      methodLabel: "விவசாய முறை",
      selectSoil: "-- மண் வகையைத் தேர்ந்தெடுக்கவும் --",
      selectIrrigation: "-- நீர்ப்பாசன முறையைத் தேர்ந்தெடுக்கவும் --",
      selectMethod: "-- விவசாய முறையைத் தேர்ந்தெடுக்கவும் --",
      errLandSize: "நில அளவு செல்லுபடியாகும் நேர்மறை எண்ணாக இருக்க வேண்டும்.",
      successSavedFarm: "பண்ணை விவரங்கள் வெற்றிகரமாக சேமிக்கப்பட்டன!",
      loadingFarmText: "பண்ணை விவரங்கள் ஏற்றப்படுகின்றன...",

      // Preferences Section
      prefHeader: "கணினி & பிராந்திய விருப்பத்தேர்வுகள்",
      prefDesc: "காட்சி அமைப்புகள், அளவீட்டு அலகுகள், அறிவிப்பு தேர்வுகள் மற்றும் அறிக்கை அமைப்புகளைத் தனிப்பயனாக்கவும்.",
      btnEditPref: "விருப்பங்களைத் திருத்து",
      btnSavePref: "விருப்பங்களைச் சேமி",
      btnSavingPref: "சேமிக்கப்படுகிறது...",
      dispLangLabel: "காட்சி மொழி",
      langDesc: "கணினி இடைமுகத்தின் மொழியைத் தேர்ந்தெடுக்கவும்.",
      tempUnitLabel: "வெப்பநிலை அலகு",
      tempDesc: "வானிலை முன்னறிவிப்பு மற்றும் மண் அளவீடுகளுக்கான அலகைத் தேர்ந்தெடுக்கவும்.",
      celsius: "செல்சியஸ் (°C)",
      fahrenheit: "ஃபாரன்ஹீட் (°F)",
      notifHeader: "அறிவிப்பு விருப்பத்தேர்வுகள்",
      notifNotice: "ℹ️ அறிவிப்பு விருப்பத்தேர்வுகள் உங்கள் கணக்கில் பாதுகாப்பாக சேமிக்கப்படுகின்றன. குறிப்பு: இந்த சேவையகத்தில் தானியங்கி SMS / Push அனுப்பும் வசதி தற்போது கட்டமைக்கப்படவில்லை.",
      marketAlerts: "சந்தை விலை எச்சரிக்கைகள்",
      marketAlertsDesc: "உள்ளூர் மண்டி விலைகள் கணிசமாக மாறும்போது எச்சரிக்கைகளைப் பெறவும்.",
      weatherAlerts: "வானிலை எச்சரிக்கைகள் & ஆலோசனைகள்",
      weatherAlertsDesc: "திடீர் மழை, வெப்ப அலை அல்லது புயல் எச்சரிக்கைகள்.",
      schemeAlerts: "அரசு மானியத் திட்ட அறிவிப்புகள்",
      schemeAlertsDesc: "புதிய மானியங்கள் மற்றும் அரசு திட்டங்களுக்கான அறிவிப்புகள்.",
      systemNotifs: "கணினி & சேவை அறிவிப்புகள்",
      systemNotifsDesc: "தளத்தின் புதிய அம்சங்கள் மற்றும் பயிர் நோய் மாதிரிகள் பற்றிய புதுப்பிப்புகள்.",
      reportPrefHeader: "ஸ்மார்ட் அறிக்கை விருப்பத்தேர்வுகள்",
      reportPrefDesc: "பதிவிறக்கப்படும் AI ஸ்மார்ட் அறிக்கைகளில் சேர்க்கப்பட வேண்டிய பகுதிகளைத் தனிப்பயனாக்கவும்.",
      includeWeather: "நேரடி வானிலையை அறிக்கையில் சேர்க்கவும்",
      includeWeatherDesc: "அறிக்கையில் தட்பவெப்பநிலை வரைபடங்களை உட்பொதிக்கவும்.",
      includeMarket: "சந்தை விலை சிறப்பம்சங்களைச் சேர்க்கவும்",
      includeMarketDesc: "PDF மற்றும் Excel பதிவிறக்கங்களில் மண்டி விலைகளைச் சேர்க்கவும்.",
      defaultFormatLabel: "இயல்புநிலை பதிவிறக்க வடிவம்",
      successSavedPref: "விருப்பத்தேர்வுகள் வெற்றிகரமாக சேமிக்கப்பட்டன!",
      loadingPrefText: "விருப்பத்தேர்வுகள் ஏற்றப்படுகின்றன...",

      // Security Section
      securityHeader: "கணக்கு பாதுகாப்பு & கடவுச்சொல்",
      securityDesc: "கணக்கு கடவுச்சொல்லை நிர்வகிக்கவும் மற்றும் அங்கீகார நிலையைப் பார்க்கவும்.",
      changePwdTitle: "கடவுச்சொல்லை மாற்றவும்",
      currentPwdLabel: "தற்போதைய கடவுச்சொல்",
      newPwdLabel: "புதிய கடவுச்சொல்",
      confirmPwdLabel: "புதிய கடவுச்சொல்லை உறுதிப்படுத்தவும்",
      pwdReqNote: "கடவுச்சொல் குறைந்தது 6 எழுத்துகள் கொண்டதாக இருக்க வேண்டும்.",
      btnUpdatePwd: "கடவுச்சொல்லை புதுப்பிக்கவும்",
      btnUpdatingPwd: "கடவுச்சொல் மாற்றப்படுகிறது...",
      errCurrentPwdRequired: "தற்போதைய கடவுச்சொல் தேவை.",
      errNewPwdShort: "புதிய கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.",
      errPwdMismatch: "புதிய கடவுச்சொல்லும் உறுதிப்படுத்தல் கடவுச்சொல்லும் பொருந்தவில்லை.",
      errPwdSame: "புதிய கடவுச்சொல் தற்போதைய கடவுச்சொல்லிலிருந்து வேறுபட்டிருக்க வேண்டும்.",
      successPwdChanged: "கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது! அடுத்த உள்நுழைவுக்கு புதிய கடவுச்சொல்லைப் பயன்படுத்தவும்.",
      sessionInfoTitle: "அங்கீகாரம் & கணக்கு நிலை",
      accountStatusLabel: "கணக்கு நிலை",
      accountCreatedLabel: "கணக்கு உருவாக்கப்பட்ட தேதி",
      lastUpdatedLabel: "கடைசியாக புதுப்பிக்கப்பட்ட தேதி",
      activeRoleLabel: "வழங்கப்பட்ட பங்கு",
      statusActive: "செயலில் உள்ளது",
      lastLoginLabel: "கடைசி உள்நுழைவு",
      ipAddressLabel: "ஐபி முகவரி",
      deviceInfoLabel: "சாதனத் தகவல்",
      sessionActionTitle: "கணக்கு அமர்வு",
      btnLogout: "கணக்கிலிருந்து வெளியேறு",
      logoutDesc: "இந்த உலாவியில் உங்கள் வேளாண் கணக்கிலிருந்து பாதுகாப்பாக வெளியேறவும்.",
      dangerZoneTitle: "கணக்கு நீக்கம்",
      deleteAccountUnavailable: "கணக்கை நீக்கும் வசதி கிடைக்கவில்லை",
      deleteAccountNotice: "விவசாய மானிய தகுதி மற்றும் கணக்கெடுப்புப் பதிவுகளைப் பாதுகாக்க சுயமாக கணக்கை நீக்கும் வசதி தற்போது வழங்கப்படவில்லை. கணக்கை முடக்க விரும்பினால், வேளாண் புலனாய்வு நிர்வாகத்தைத் தொடர்பு கொள்ளவும்.",

      // My Data Section
      myDataHeader: "எனது வேளாண் பதிவுகள் & செயல்பாடுகள்",
      myDataDesc: "உங்கள் சரிபார்க்கப்பட்ட செயல்பாட்டு வரலாறு, பரிந்துரைகள் மற்றும் இணைக்கப்பட்ட தொகுதிகளை அணுகவும்.",
      historyDisease: "பயிர் நோய் கண்டறிதல் வரலாறு",
      historyCrop: "பயிர் பரிந்துரை பதிவுகள்",
      historyFert: "உரப் பரிந்துரை பதிவுகள்",
      historyWeather: "வானிலை & வேளாண் ஆலோசனைகள்",
      historyReports: "சேமிக்கப்பட்ட ஸ்மார்ட் அறிக்கைகள்",
      historyMarket: "கண்காணிக்கப்படும் சந்தை பட்டியல்",
      statusEmpty: "பதிவுகள் எதுவும் கிடைக்கவில்லை",
      btnOpenModule: "தொகுதியைத் திற",
      recordCountLabel: "பதிவுகள் உள்ளன",
      recordsCountSingle: "பதிவு உள்ளது",
      loadingMyDataText: "விவசாயி செயல்பாட்டுப் பதிவுகள் ஏற்றப்படுகின்றன...",
      viewHistoryArrow: "திற",
      recentRecordsTitle: "சமீபத்திய பதிவுகள்",
      placeholderText: "Not available",
      readOnlyNote: "அனைத்து அமைப்புகள் மற்றும் செயல்பாட்டுப் பதிவுகள் நேரடி வேளாண் தரவுத்தளத்துடன் முழுமையாக இணைக்கப்பட்டுள்ளன."
    }
  };

  const text = t[lang] || t.en;

  // 1. Fetch All Data (Profile, Farm Details, Preferences) from Backend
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

      // Fetch Profile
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

      // Fetch Farm Details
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

      // Fetch Preferences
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

      // Fetch My Data (Step 7)
      setLoadingMyData(true);
      const resMyData = await apiFetch(`${API_BASE_URL}/api/users/my-data`, {
        headers: { 'Authorization': `Bearer ${token}`, 'x-auth-token': token }
      });
      const dataMyData = await resMyData.json();

      if (resMyData.ok && dataMyData.success && dataMyData.myData) {
        setMyData(dataMyData.myData);
      } else {
        setMyDataError('Failed to load activity records.');
      }
    } catch (err) {
      console.error('Fetch data error:', err);
      setErrorMsg('Failed to connect to backend server.');
    } finally {
      setLoadingProfile(false);
      setLoadingFarm(false);
      setLoadingPref(false);
      setLoadingMyData(false);
    }
  };

  const fetchDataRef = useRef(null);
  useEffect(() => {
    fetchDataRef.current = fetchData;
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDataRef.current?.();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Profile Edit Handlers
  const handleStartEditProfile = () => {
    if (!profile) return;
    setEditForm({
      name: profile.name || '',
      mobile: profile.mobile || '',
      district: profile.district || '',
      taluk: profile.taluk || '',
      village: profile.village || '',
      state: profile.state || 'Tamil Nadu',
      preferredLanguage: profile.preferredLanguage || lang
    });
    setSuccessMsg('');
    setErrorMsg('');
    setIsEditingProfile(true);
  };

  const handleCancelEditProfile = () => {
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
    setErrorMsg('');
    setIsEditingProfile(false);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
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
          preferredLanguage: editForm.preferredLanguage || 'en'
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

  // Farm Details Edit Handlers
  const handleStartEditFarm = () => {
    if (farmDetails) {
      setFarmEditForm({
        farmLocation: farmDetails.farmLocation || '',
        district: farmDetails.district || profile?.district || '',
        village: farmDetails.village || profile?.village || '',
        landSize: farmDetails.landSize !== null && farmDetails.landSize !== undefined ? farmDetails.landSize : '',
        landUnit: farmDetails.landUnit || 'Acres',
        mainCrops: Array.isArray(farmDetails.mainCrops) ? [...farmDetails.mainCrops] : [],
        soilType: farmDetails.soilType || '',
        irrigationType: farmDetails.irrigationType || '',
        farmingMethod: farmDetails.farmingMethod || ''
      });
    }
    setSuccessMsg('');
    setErrorMsg('');
    setIsEditingFarm(true);
  };

  const handleCancelEditFarm = () => {
    if (farmDetails) {
      setFarmEditForm({
        farmLocation: farmDetails.farmLocation || '',
        district: farmDetails.district || profile?.district || '',
        village: farmDetails.village || profile?.village || '',
        landSize: farmDetails.landSize !== null && farmDetails.landSize !== undefined ? farmDetails.landSize : '',
        landUnit: farmDetails.landUnit || 'Acres',
        mainCrops: Array.isArray(farmDetails.mainCrops) ? [...farmDetails.mainCrops] : [],
        soilType: farmDetails.soilType || '',
        irrigationType: farmDetails.irrigationType || '',
        farmingMethod: farmDetails.farmingMethod || ''
      });
    }
    setErrorMsg('');
    setIsEditingFarm(false);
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

  const handleSaveFarm = async (e) => {
    e.preventDefault();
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
          farmLocation: farmEditForm.farmLocation.trim(),
          district: farmEditForm.district.trim(),
          village: farmEditForm.village.trim(),
          landSize: cleanLand,
          landUnit: farmEditForm.landUnit || 'Acres',
          mainCrops: farmEditForm.mainCrops,
          soilType: farmEditForm.soilType,
          irrigationType: farmEditForm.irrigationType,
          farmingMethod: farmEditForm.farmingMethod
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

  // Preferences Edit Handlers
  const handleStartEditPref = () => {
    if (preferences) {
      setPrefForm({
        language: preferences.language || lang,
        temperatureUnit: preferences.temperatureUnit || 'Celsius',
        notifications: {
          marketAlerts: preferences.notifications?.marketAlerts ?? false,
          weatherAlerts: preferences.notifications?.weatherAlerts ?? true,
          schemeAlerts: preferences.notifications?.schemeAlerts ?? true,
          systemNotifications: preferences.notifications?.systemNotifications ?? true
        },
        report: {
          includeWeather: preferences.report?.includeWeather ?? true,
          includeMarketPrices: preferences.report?.includeMarketPrices ?? true,
          defaultFormat: preferences.report?.defaultFormat || 'PDF'
        }
      });
    }
    setSuccessMsg('');
    setErrorMsg('');
    setIsEditingPref(true);
  };

  const handleCancelEditPref = () => {
    if (preferences) {
      setPrefForm({
        language: preferences.language || lang,
        temperatureUnit: preferences.temperatureUnit || 'Celsius',
        notifications: {
          marketAlerts: preferences.notifications?.marketAlerts ?? false,
          weatherAlerts: preferences.notifications?.weatherAlerts ?? true,
          schemeAlerts: preferences.notifications?.schemeAlerts ?? true,
          systemNotifications: preferences.notifications?.systemNotifications ?? true
        },
        report: {
          includeWeather: preferences.report?.includeWeather ?? true,
          includeMarketPrices: preferences.report?.includeMarketPrices ?? true,
          defaultFormat: preferences.report?.defaultFormat || 'PDF'
        }
      });
    }
    setErrorMsg('');
    setIsEditingPref(false);
  };

  const handleSavePref = async (e) => {
    e.preventDefault();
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
        body: JSON.stringify(prefForm)
      });

      const data = await res.json();
      if (res.ok && data.success && data.preferences) {
        setPreferences(data.preferences);
        if (onPreferencesUpdate) onPreferencesUpdate(data.preferences);
        setSuccessMsg(data.message || text.successSavedPref);
        setIsEditingPref(false);

        // Update active application language seamlessly
        if (data.preferences.language && setLang) {
          setLang(data.preferences.language);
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

  // Security / Password Handlers (Step 6)
  const handleUpdatePassword = async (e) => {
    e.preventDefault();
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
        setPwdSuccessMsg(data.message || text.successPwdChanged);
        setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        setPwdErrorMsg(data.message || 'Failed to update password.');
      }
    } catch {
      setPwdErrorMsg('Failed to connect to backend server.');
    } finally {
      setSavingPwd(false);
    }
  };

  const handleSecurityLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('name');
    window.location.href = '/login';
  };

  // My Data Navigation Handler (Step 7)
  const handleOpenModule = (tabTarget) => {
    if (onNavigateTab) {
      onNavigateTab(tabTarget);
    } else if (tabTarget === 'market') {
      window.location.assign('/market');
    } else {
      window.location.assign(`/?tab=${tabTarget}`);
    }
  };

  const sections = [
    { id: 'profile', icon: '👤', label: text.navProfile },
    { id: 'farm', icon: '🚜', label: text.navFarm },
    { id: 'preferences', icon: '⚙️', label: text.navPreferences },
    { id: 'security', icon: '🔒', label: text.navSecurity },
    { id: 'mydata', icon: '📊', label: text.navMyData }
  ];

  const renderValue = (val) => {
    if (val === null || val === undefined || val === '') {
      return <span style={{ color: '#94a3b8', fontStyle: 'italic' }}>{text.placeholderText}</span>;
    }
    return val;
  };

  const activeFarmerName = profile?.name || localStorage.getItem('name') || text.placeholderText;
  const activeFarmerRole = profile?.role || localStorage.getItem('role') || 'Farmer';

  return (
    <div style={styles.container} className="settings-container">
      <style>{`
        .settings-container {
          width: 100%;
          box-sizing: border-box;
          max-width: 1240px;
          margin: 0 auto;
        }
        @media (max-width: 860px) {
          .settings-layout-row {
            flex-direction: column !important;
          }
          .settings-sidebar {
            flex: 1 1 100% !important;
            max-width: 100% !important;
            width: 100% !important;
          }
          .settings-nav-group {
            flex-direction: row !important;
            overflow-x: auto !important;
            padding: 8px !important;
            gap: 8px !important;
            -webkit-overflow-scrolling: touch;
          }
          .settings-nav-btn {
            white-space: nowrap !important;
            padding: 10px 14px !important;
            font-size: 13.5px !important;
            flex-shrink: 0 !important;
            width: auto !important;
          }
          .settings-content-card {
            padding: 22px 18px !important;
            border-radius: 18px !important;
            width: 100% !important;
            box-sizing: border-box !important;
          }
          .settings-header-card {
            padding: 22px 20px !important;
            border-radius: 18px !important;
          }
          .settings-header-title {
            font-size: 26px !important;
          }
        }
        @media (max-width: 480px) {
          .settings-content-card {
            padding: 18px 12px !important;
          }
          .settings-header-right {
            display: none !important;
          }
          .settings-header-card {
            padding: 18px 14px !important;
          }
        }
      `}</style>
      {/* 1. Header Banner */}
      <div style={styles.headerCard} className="settings-header-card">
        <div style={styles.headerLeft}>
          <div style={styles.headerBadge}>
            <span style={{ fontSize: '15px' }}>🌾</span>
            <span>{text.badgeVerified}</span>
          </div>
          <h1 style={styles.headerTitle} className="settings-header-title">{text.title}</h1>
          <p style={styles.headerSubtitle}>{text.subtitle}</p>
        </div>
        <div style={styles.headerRight} className="settings-header-right">
          <div style={styles.avatarCircle}>
            <span style={{ fontSize: '32px' }}>🧑‍🌾</span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={styles.headerFarmerName}>{activeFarmerName}</div>
            <div style={styles.headerFarmerRole}>{activeFarmerRole}</div>
          </div>
        </div>
      </div>

      {/* 2. Main Layout (Sidebar Tabs + Content Card) */}
      <div style={styles.layoutRow} className="settings-layout-row">
        <aside style={styles.sidebar} className="settings-sidebar">
          <div style={styles.navGroup} className="settings-nav-group">
            {sections.map((sec) => {
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  onClick={() => {
                    setActiveSection(sec.id);
                    setSuccessMsg('');
                    setErrorMsg('');
                  }}
                  className="settings-nav-btn"
                  style={{
                    ...styles.navBtn,
                    ...(isActive ? styles.navBtnActive : styles.navBtnInactive)
                  }}
                >
                  <span style={styles.navIcon}>{sec.icon}</span>
                  <span style={styles.navLabel}>{sec.label}</span>
                  {isActive && <span style={styles.activeDot}>●</span>}
                </button>
              );
            })}
          </div>

          <div style={styles.noticeBox}>
            <span style={{ fontSize: '14px' }}>ℹ️</span>
            <span style={{ fontSize: '12px', color: '#065f46', lineHeight: '1.4' }}>
              {text.readOnlyNote}
            </span>
          </div>
        </aside>

        {/* Content Area */}
        <section style={styles.contentCard} className="settings-content-card">
          {successMsg && (
            <div style={styles.successBanner}>
              <span>✓</span>
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div style={styles.errorBanner}>
              <span>⚠️</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* ========================================================
              SECTION 1: PROFILE
          ======================================================== */}
          {activeSection === 'profile' && (
            <div>
              <div style={styles.sectionHeaderWrap}>
                <div>
                  <h2 style={styles.sectionTitle}>{text.profileHeader}</h2>
                  <p style={styles.sectionSubtitle}>{text.profileDesc}</p>
                </div>
                <div>
                  {!isEditingProfile ? (
                    <button
                      type="button"
                      onClick={handleStartEditProfile}
                      disabled={loadingProfile}
                      style={styles.btnPrimary}
                    >
                      ✏️ {text.btnEdit}
                    </button>
                  ) : (
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="button"
                        onClick={handleCancelEditProfile}
                        disabled={savingProfile}
                        style={styles.btnSecondary}
                      >
                        ✕ {text.btnCancel}
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveProfile}
                        disabled={savingProfile}
                        style={styles.btnPrimary}
                      >
                        {savingProfile ? `⏳ ${text.btnSaving}` : `💾 ${text.btnSave}`}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {loadingProfile ? (
                <div style={styles.loadingBox}>
                  <div style={styles.spinner}></div>
                  <div style={{ marginTop: '12px', color: '#064e3b', fontWeight: '600' }}>
                    {text.loadingText}
                  </div>
                </div>
              ) : (
                <>
                  <div style={styles.photoRow}>
                    <div style={styles.photoAvatar}>
                      <span style={{ fontSize: '38px' }}>👤</span>
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: '700', color: '#064e3b', fontSize: '15px' }}>
                        {text.photoLabel}
                      </div>
                      <div style={{ fontSize: '13px', color: '#64748b', marginTop: '2px' }}>
                        {profile?.profileImage || text.photoPlaceholder}
                      </div>
                      {photoNotice && (
                        <div style={styles.photoUnavailableBadge}>
                          ℹ️ {text.photoUnavailableText}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPhotoNotice(true)}
                      style={styles.btnPhotoAction}
                      title={text.photoUnavailableText}
                    >
                      📷 {text.btnUploadPhoto}
                    </button>
                  </div>

                  {!isEditingProfile ? (
                    <div style={styles.formGrid}>
                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.fullNameLabel}</label>
                        <div style={styles.fieldDisplay}>{renderValue(profile?.name)}</div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <div style={styles.fieldLabelRow}>
                          <label style={styles.fieldLabel}>{text.emailLabel}</label>
                          <span style={styles.lockBadge} title={text.immutableEmailNote}>🔒 Read-only</span>
                        </div>
                        <div style={styles.fieldDisplay}>{renderValue(profile?.email)}</div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.mobileLabel}</label>
                        <div style={styles.fieldDisplay}>{renderValue(profile?.mobile)}</div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <div style={styles.fieldLabelRow}>
                          <label style={styles.fieldLabel}>{text.farmerIdLabel}</label>
                          <span style={styles.lockBadge} title={text.immutableFarmerIdNote}>🔒 Permanent</span>
                        </div>
                        <div style={{ ...styles.fieldDisplay, fontWeight: '700', color: '#065f46' }}>
                          {renderValue(profile?.farmerId)}
                        </div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.districtLabel}</label>
                        <div style={styles.fieldDisplay}>{renderValue(profile?.district)}</div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.talukLabel}</label>
                        <div style={styles.fieldDisplay}>{renderValue(profile?.taluk)}</div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.villageLabel}</label>
                        <div style={styles.fieldDisplay}>{renderValue(profile?.village)}</div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.stateLabel}</label>
                        <div style={styles.fieldDisplay}>{renderValue(profile?.state || 'Tamil Nadu')}</div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.langLabel}</label>
                        <div style={styles.fieldDisplay}>
                          {profile?.preferredLanguage === 'ta' ? 'தமிழ் (Tamil)' : 'English'}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSaveProfile} style={styles.formGrid}>
                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>
                          {text.fullNameLabel} <span style={{ color: '#dc2626' }}>*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={editForm.name}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          style={styles.fieldInput}
                          placeholder={text.fullNameLabel}
                        />
                      </div>

                      <div style={styles.fieldBlock}>
                        <div style={styles.fieldLabelRow}>
                          <label style={styles.fieldLabel}>{text.emailLabel}</label>
                          <span style={styles.lockBadge}>🔒 Read-only</span>
                        </div>
                        <input
                          type="email"
                          disabled
                          value={profile?.email || ''}
                          style={styles.fieldInputDisabled}
                          title={text.immutableEmailNote}
                        />
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.mobileLabel}</label>
                        <input
                          type="text"
                          maxLength={10}
                          value={editForm.mobile}
                          onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                          style={styles.fieldInput}
                          placeholder="e.g. 9876543210"
                        />
                        <span style={styles.fieldHint}>{text.mobileHint}</span>
                      </div>

                      <div style={styles.fieldBlock}>
                        <div style={styles.fieldLabelRow}>
                          <label style={styles.fieldLabel}>{text.farmerIdLabel}</label>
                          <span style={styles.lockBadge}>🔒 Permanent</span>
                        </div>
                        <input
                          type="text"
                          disabled
                          value={profile?.farmerId || ''}
                          style={{ ...styles.fieldInputDisabled, fontWeight: '700', color: '#065f46' }}
                          title={text.immutableFarmerIdNote}
                        />
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.districtLabel}</label>
                        <select
                          value={editForm.district}
                          onChange={(e) => setEditForm({ ...editForm, district: e.target.value })}
                          style={styles.fieldSelect}
                        >
                          <option value="">{text.selectDistrict}</option>
                          {TN_DISTRICTS.map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.talukLabel}</label>
                        <input
                          type="text"
                          value={editForm.taluk}
                          onChange={(e) => setEditForm({ ...editForm, taluk: e.target.value })}
                          style={styles.fieldInput}
                          placeholder={text.talukLabel}
                        />
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.villageLabel}</label>
                        <input
                          type="text"
                          value={editForm.village}
                          onChange={(e) => setEditForm({ ...editForm, village: e.target.value })}
                          style={styles.fieldInput}
                          placeholder={text.villageLabel}
                        />
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.stateLabel}</label>
                        <input
                          type="text"
                          value={editForm.state}
                          onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                          style={styles.fieldInput}
                          placeholder={text.stateLabel}
                        />
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.langLabel}</label>
                        <select
                          value={editForm.preferredLanguage}
                          onChange={(e) => setEditForm({ ...editForm, preferredLanguage: e.target.value })}
                          style={styles.fieldSelect}
                        >
                          <option value="en">English</option>
                          <option value="ta">தமிழ் (Tamil)</option>
                        </select>
                      </div>
                    </form>
                  )}
                </>
              )}
            </div>
          )}

          {/* ========================================================
              SECTION 2: FARM DETAILS
          ======================================================== */}
          {activeSection === 'farm' && (
            <div>
              <div style={styles.sectionHeaderWrap}>
                <div>
                  <h2 style={styles.sectionTitle}>{text.farmHeader}</h2>
                  <p style={styles.sectionSubtitle}>{text.farmDesc}</p>
                </div>
                <div>
                  {!isEditingFarm ? (
                    <button
                      type="button"
                      onClick={handleStartEditFarm}
                      disabled={loadingFarm}
                      style={styles.btnPrimary}
                    >
                      🚜 {text.btnEditFarm}
                    </button>
                  ) : (
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="button"
                        onClick={handleCancelEditFarm}
                        disabled={savingFarm}
                        style={styles.btnSecondary}
                      >
                        ✕ {text.btnCancel}
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveFarm}
                        disabled={savingFarm}
                        style={styles.btnPrimary}
                      >
                        {savingFarm ? `⏳ ${text.btnSavingFarm}` : `💾 ${text.btnSaveFarm}`}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {loadingFarm ? (
                <div style={styles.loadingBox}>
                  <div style={styles.spinner}></div>
                  <div style={{ marginTop: '12px', color: '#064e3b', fontWeight: '600' }}>
                    {text.loadingFarmText}
                  </div>
                </div>
              ) : (
                <>
                  {!isEditingFarm ? (
                    <div style={styles.formGrid}>
                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.farmLocLabel}</label>
                        <div style={styles.fieldDisplay}>{renderValue(farmDetails?.farmLocation)}</div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.districtLabel}</label>
                        <div style={styles.fieldDisplay}>{renderValue(farmDetails?.district || profile?.district)}</div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.villageLabel}</label>
                        <div style={styles.fieldDisplay}>{renderValue(farmDetails?.village || profile?.village)}</div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.landSizeLabel}</label>
                        <div style={styles.fieldDisplay}>
                          {farmDetails?.landSize !== null && farmDetails?.landSize !== undefined ? (
                            <span style={{ fontWeight: '700', color: '#065f46' }}>
                              {farmDetails.landSize} {farmDetails.landUnit || 'Acres'}
                            </span>
                          ) : (
                            renderValue(null)
                          )}
                        </div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.landUnitLabel}</label>
                        <div style={styles.fieldDisplay}>{renderValue(farmDetails?.landUnit)}</div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.soilTypeLabel}</label>
                        <div style={styles.fieldDisplay}>{renderValue(farmDetails?.soilType)}</div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.irrigationLabel}</label>
                        <div style={styles.fieldDisplay}>{renderValue(farmDetails?.irrigationType)}</div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.methodLabel}</label>
                        <div style={styles.fieldDisplay}>{renderValue(farmDetails?.farmingMethod)}</div>
                      </div>

                      <div style={{ ...styles.fieldBlock, gridColumn: '1 / -1' }}>
                        <label style={styles.fieldLabel}>{text.mainCropsLabel}</label>
                        <div style={{ ...styles.fieldDisplay, minHeight: '52px', flexWrap: 'wrap', gap: '8px' }}>
                          {Array.isArray(farmDetails?.mainCrops) && farmDetails.mainCrops.length > 0 ? (
                            farmDetails.mainCrops.map((crop, idx) => (
                              <span key={idx} style={styles.cropBadge}>
                                🌱 {crop}
                              </span>
                            ))
                          ) : (
                            renderValue(null)
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSaveFarm} style={styles.formGrid}>
                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.farmLocLabel}</label>
                        <input
                          type="text"
                          value={farmEditForm.farmLocation}
                          onChange={(e) => setFarmEditForm({ ...farmEditForm, farmLocation: e.target.value })}
                          style={styles.fieldInput}
                          placeholder="e.g. North Fields, NH-44 Road"
                        />
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.districtLabel}</label>
                        <select
                          value={farmEditForm.district}
                          onChange={(e) => setFarmEditForm({ ...farmEditForm, district: e.target.value })}
                          style={styles.fieldSelect}
                        >
                          <option value="">{text.selectDistrict}</option>
                          {TN_DISTRICTS.map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.villageLabel}</label>
                        <input
                          type="text"
                          value={farmEditForm.village}
                          onChange={(e) => setFarmEditForm({ ...farmEditForm, village: e.target.value })}
                          style={styles.fieldInput}
                          placeholder="e.g. Alagapuram"
                        />
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.landSizeLabel}</label>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={farmEditForm.landSize}
                            onChange={(e) => setFarmEditForm({ ...farmEditForm, landSize: e.target.value })}
                            style={{ ...styles.fieldInput, flex: 2 }}
                            placeholder="e.g. 5.5"
                          />
                          <select
                            value={farmEditForm.landUnit}
                            onChange={(e) => setFarmEditForm({ ...farmEditForm, landUnit: e.target.value })}
                            style={{ ...styles.fieldSelect, flex: 1.2 }}
                          >
                            {LAND_UNITS.map((u) => (
                              <option key={u} value={u}>{u}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.soilTypeLabel}</label>
                        <select
                          value={farmEditForm.soilType}
                          onChange={(e) => setFarmEditForm({ ...farmEditForm, soilType: e.target.value })}
                          style={styles.fieldSelect}
                        >
                          <option value="">{text.selectSoil}</option>
                          {SOIL_TYPES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.irrigationLabel}</label>
                        <select
                          value={farmEditForm.irrigationType}
                          onChange={(e) => setFarmEditForm({ ...farmEditForm, irrigationType: e.target.value })}
                          style={styles.fieldSelect}
                        >
                          <option value="">{text.selectIrrigation}</option>
                          {IRRIGATION_TYPES.map((i) => (
                            <option key={i} value={i}>{i}</option>
                          ))}
                        </select>
                      </div>

                      <div style={styles.fieldBlock}>
                        <label style={styles.fieldLabel}>{text.methodLabel}</label>
                        <select
                          value={farmEditForm.farmingMethod}
                          onChange={(e) => setFarmEditForm({ ...farmEditForm, farmingMethod: e.target.value })}
                          style={styles.fieldSelect}
                        >
                          <option value="">{text.selectMethod}</option>
                          {FARMING_METHODS.map((m) => (
                            <option key={m} value={m}>{m}</option>
                          ))}
                        </select>
                      </div>

                      <div style={{ ...styles.fieldBlock, gridColumn: '1 / -1' }}>
                        <label style={styles.fieldLabel}>{text.mainCropsLabel}</label>
                        <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px' }}>
                          {text.cropsPlaceholder}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          {COMMON_CROPS_LIST.map((crop) => {
                            const isSelected = farmEditForm.mainCrops.includes(crop);
                            return (
                              <button
                                key={crop}
                                type="button"
                                onClick={() => handleToggleCrop(crop)}
                                style={{
                                  ...styles.cropToggleBtn,
                                  ...(isSelected ? styles.cropToggleBtnActive : styles.cropToggleBtnInactive)
                                }}
                              >
                                {isSelected ? '✓ ' : '+ '} {crop}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </form>
                  )}
                </>
              )}
            </div>
          )}

          {/* ========================================================
              SECTION 3: PREFERENCES (STEP 5)
          ======================================================== */}
          {activeSection === 'preferences' && (
            <div>
              <div style={styles.sectionHeaderWrap}>
                <div>
                  <h2 style={styles.sectionTitle}>{text.prefHeader}</h2>
                  <p style={styles.sectionSubtitle}>{text.prefDesc}</p>
                </div>
                <div>
                  {!isEditingPref ? (
                    <button
                      type="button"
                      onClick={handleStartEditPref}
                      disabled={loadingPref}
                      style={styles.btnPrimary}
                    >
                      ⚙️ {text.btnEditPref}
                    </button>
                  ) : (
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="button"
                        onClick={handleCancelEditPref}
                        disabled={savingPref}
                        style={styles.btnSecondary}
                      >
                        ✕ {text.btnCancel}
                      </button>
                      <button
                        type="button"
                        onClick={handleSavePref}
                        disabled={savingPref}
                        style={styles.btnPrimary}
                      >
                        {savingPref ? `⏳ ${text.btnSavingPref}` : `💾 ${text.btnSavePref}`}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {loadingPref ? (
                <div style={styles.loadingBox}>
                  <div style={styles.spinner}></div>
                  <div style={{ marginTop: '12px', color: '#064e3b', fontWeight: '600' }}>
                    {text.loadingPrefText}
                  </div>
                </div>
              ) : (
                <>
                  {!isEditingPref ? (
                    /* VIEW MODE */
                    <div>
                      <div style={styles.formGrid}>
                        {/* Language View */}
                        <div style={styles.fieldBlock}>
                          <label style={styles.fieldLabel}>{text.dispLangLabel}</label>
                          <div style={{ ...styles.fieldDisplay, fontWeight: '700', color: '#065f46' }}>
                            🌐 {preferences?.language === 'ta' ? 'தமிழ் (Tamil)' : 'English'}
                          </div>
                        </div>

                        {/* Temperature Unit View */}
                        <div style={styles.fieldBlock}>
                          <label style={styles.fieldLabel}>{text.tempUnitLabel}</label>
                          <div style={{ ...styles.fieldDisplay, fontWeight: '700', color: '#065f46' }}>
                            🌡️ {preferences?.temperatureUnit === 'Fahrenheit' ? 'Fahrenheit (°F)' : 'Celsius (°C)'}
                          </div>
                        </div>
                      </div>

                      {/* Notification Preferences View */}
                      <div style={{ marginTop: '30px' }}>
                        <h3 style={styles.subSectionTitle}>🔔 {text.notifHeader}</h3>
                        <div style={styles.infoAlertBox}>
                          {text.notifNotice}
                        </div>
                        <div style={styles.toggleList}>
                          <div style={styles.toggleItem}>
                            <div>
                              <div style={styles.toggleName}>{text.marketAlerts}</div>
                              <div style={styles.toggleDesc}>{text.marketAlertsDesc}</div>
                            </div>
                            <span style={preferences?.notifications?.marketAlerts ? styles.statusPillActive : styles.statusPillInactive}>
                              ● {preferences?.notifications?.marketAlerts ? 'Enabled' : 'Disabled'}
                            </span>
                          </div>

                          <div style={styles.toggleItem}>
                            <div>
                              <div style={styles.toggleName}>{text.weatherAlerts}</div>
                              <div style={styles.toggleDesc}>{text.weatherAlertsDesc}</div>
                            </div>
                            <span style={preferences?.notifications?.weatherAlerts ? styles.statusPillActive : styles.statusPillInactive}>
                              ● {preferences?.notifications?.weatherAlerts ? 'Enabled' : 'Disabled'}
                            </span>
                          </div>

                          <div style={styles.toggleItem}>
                            <div>
                              <div style={styles.toggleName}>{text.schemeAlerts}</div>
                              <div style={styles.toggleDesc}>{text.schemeAlertsDesc}</div>
                            </div>
                            <span style={preferences?.notifications?.schemeAlerts ? styles.statusPillActive : styles.statusPillInactive}>
                              ● {preferences?.notifications?.schemeAlerts ? 'Enabled' : 'Disabled'}
                            </span>
                          </div>

                          <div style={styles.toggleItem}>
                            <div>
                              <div style={styles.toggleName}>{text.systemNotifs}</div>
                              <div style={styles.toggleDesc}>{text.systemNotifsDesc}</div>
                            </div>
                            <span style={preferences?.notifications?.systemNotifications ? styles.statusPillActive : styles.statusPillInactive}>
                              ● {preferences?.notifications?.systemNotifications ? 'Enabled' : 'Disabled'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Report Preferences View */}
                      <div style={{ marginTop: '30px' }}>
                        <h3 style={styles.subSectionTitle}>📄 {text.reportPrefHeader}</h3>
                        <p style={{ fontSize: '13px', color: '#64748b', margin: '0 0 16px 0' }}>
                          {text.reportPrefDesc}
                        </p>
                        <div style={styles.toggleList}>
                          <div style={styles.toggleItem}>
                            <div>
                              <div style={styles.toggleName}>{text.includeWeather}</div>
                              <div style={styles.toggleDesc}>{text.includeWeatherDesc}</div>
                            </div>
                            <span style={preferences?.report?.includeWeather ? styles.statusPillActive : styles.statusPillInactive}>
                              ● {preferences?.report?.includeWeather ? 'Included' : 'Excluded'}
                            </span>
                          </div>

                          <div style={styles.toggleItem}>
                            <div>
                              <div style={styles.toggleName}>{text.includeMarket}</div>
                              <div style={styles.toggleDesc}>{text.includeMarketDesc}</div>
                            </div>
                            <span style={preferences?.report?.includeMarketPrices ? styles.statusPillActive : styles.statusPillInactive}>
                              ● {preferences?.report?.includeMarketPrices ? 'Included' : 'Excluded'}
                            </span>
                          </div>

                          <div style={styles.toggleItem}>
                            <div>
                              <div style={styles.toggleName}>{text.defaultFormatLabel}</div>
                              <div style={styles.toggleDesc}>Default document generator format for automated reports</div>
                            </div>
                            <span style={{ ...styles.statusPillActive, backgroundColor: '#ecfdf5', color: '#065f46', borderColor: '#a7f3d0' }}>
                              📑 {preferences?.report?.defaultFormat || 'PDF'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* EDIT MODE */
                    <form onSubmit={handleSavePref}>
                      <div style={styles.formGrid}>
                        {/* Language Selection */}
                        <div style={styles.fieldBlock}>
                          <label style={styles.fieldLabel}>{text.dispLangLabel}</label>
                          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>
                            {text.langDesc}
                          </div>
                          <div style={{ display: 'flex', gap: '10px' }}>
                            <button
                              type="button"
                              onClick={() => setPrefForm({ ...prefForm, language: 'en' })}
                              style={{
                                ...styles.choiceBtn,
                                ...(prefForm.language === 'en' ? styles.choiceBtnActive : styles.choiceBtnInactive)
                              }}
                            >
                              🇬🇧 English
                            </button>
                            <button
                              type="button"
                              onClick={() => setPrefForm({ ...prefForm, language: 'ta' })}
                              style={{
                                ...styles.choiceBtn,
                                ...(prefForm.language === 'ta' ? styles.choiceBtnActive : styles.choiceBtnInactive)
                              }}
                            >
                              🇮🇳 தமிழ் (Tamil)
                            </button>
                          </div>
                        </div>

                        {/* Temperature Unit Selection */}
                        <div style={styles.fieldBlock}>
                          <label style={styles.fieldLabel}>{text.tempUnitLabel}</label>
                          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>
                            {text.tempDesc}
                          </div>
                          <div style={{ display: 'flex', gap: '10px' }}>
                            <button
                              type="button"
                              onClick={() => setPrefForm({ ...prefForm, temperatureUnit: 'Celsius' })}
                              style={{
                                ...styles.choiceBtn,
                                ...(prefForm.temperatureUnit === 'Celsius' ? styles.choiceBtnActive : styles.choiceBtnInactive)
                              }}
                            >
                              🌡️ Celsius (°C)
                            </button>
                            <button
                              type="button"
                              onClick={() => setPrefForm({ ...prefForm, temperatureUnit: 'Fahrenheit' })}
                              style={{
                                ...styles.choiceBtn,
                                ...(prefForm.temperatureUnit === 'Fahrenheit' ? styles.choiceBtnActive : styles.choiceBtnInactive)
                              }}
                            >
                              🌡️ Fahrenheit (°F)
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Notification Toggles Edit */}
                      <div style={{ marginTop: '30px' }}>
                        <h3 style={styles.subSectionTitle}>🔔 {text.notifHeader}</h3>
                        <div style={styles.infoAlertBox}>
                          {text.notifNotice}
                        </div>
                        <div style={styles.toggleList}>
                          <label style={styles.toggleEditItem}>
                            <div>
                              <div style={styles.toggleName}>{text.marketAlerts}</div>
                              <div style={styles.toggleDesc}>{text.marketAlertsDesc}</div>
                            </div>
                            <input
                              type="checkbox"
                              checked={prefForm.notifications.marketAlerts}
                              onChange={(e) => setPrefForm({
                                ...prefForm,
                                notifications: { ...prefForm.notifications, marketAlerts: e.target.checked }
                              })}
                              style={styles.checkboxInput}
                            />
                          </label>

                          <label style={styles.toggleEditItem}>
                            <div>
                              <div style={styles.toggleName}>{text.weatherAlerts}</div>
                              <div style={styles.toggleDesc}>{text.weatherAlertsDesc}</div>
                            </div>
                            <input
                              type="checkbox"
                              checked={prefForm.notifications.weatherAlerts}
                              onChange={(e) => setPrefForm({
                                ...prefForm,
                                notifications: { ...prefForm.notifications, weatherAlerts: e.target.checked }
                              })}
                              style={styles.checkboxInput}
                            />
                          </label>

                          <label style={styles.toggleEditItem}>
                            <div>
                              <div style={styles.toggleName}>{text.schemeAlerts}</div>
                              <div style={styles.toggleDesc}>{text.schemeAlertsDesc}</div>
                            </div>
                            <input
                              type="checkbox"
                              checked={prefForm.notifications.schemeAlerts}
                              onChange={(e) => setPrefForm({
                                ...prefForm,
                                notifications: { ...prefForm.notifications, schemeAlerts: e.target.checked }
                              })}
                              style={styles.checkboxInput}
                            />
                          </label>

                          <label style={styles.toggleEditItem}>
                            <div>
                              <div style={styles.toggleName}>{text.systemNotifs}</div>
                              <div style={styles.toggleDesc}>{text.systemNotifsDesc}</div>
                            </div>
                            <input
                              type="checkbox"
                              checked={prefForm.notifications.systemNotifications}
                              onChange={(e) => setPrefForm({
                                ...prefForm,
                                notifications: { ...prefForm.notifications, systemNotifications: e.target.checked }
                              })}
                              style={styles.checkboxInput}
                            />
                          </label>
                        </div>
                      </div>

                      {/* Report Preferences Edit */}
                      <div style={{ marginTop: '30px' }}>
                        <h3 style={styles.subSectionTitle}>📄 {text.reportPrefHeader}</h3>
                        <div style={styles.toggleList}>
                          <label style={styles.toggleEditItem}>
                            <div>
                              <div style={styles.toggleName}>{text.includeWeather}</div>
                              <div style={styles.toggleDesc}>{text.includeWeatherDesc}</div>
                            </div>
                            <input
                              type="checkbox"
                              checked={prefForm.report.includeWeather}
                              onChange={(e) => setPrefForm({
                                ...prefForm,
                                report: { ...prefForm.report, includeWeather: e.target.checked }
                              })}
                              style={styles.checkboxInput}
                            />
                          </label>

                          <label style={styles.toggleEditItem}>
                            <div>
                              <div style={styles.toggleName}>{text.includeMarket}</div>
                              <div style={styles.toggleDesc}>{text.includeMarketDesc}</div>
                            </div>
                            <input
                              type="checkbox"
                              checked={prefForm.report.includeMarketPrices}
                              onChange={(e) => setPrefForm({
                                ...prefForm,
                                report: { ...prefForm.report, includeMarketPrices: e.target.checked }
                              })}
                              style={styles.checkboxInput}
                            />
                          </label>

                          <div style={styles.toggleItem}>
                            <div>
                              <div style={styles.toggleName}>{text.defaultFormatLabel}</div>
                              <div style={styles.toggleDesc}>Default document generator format</div>
                            </div>
                            <select
                              value={prefForm.report.defaultFormat}
                              onChange={(e) => setPrefForm({
                                ...prefForm,
                                report: { ...prefForm.report, defaultFormat: e.target.value }
                              })}
                              style={styles.fieldSelect}
                            >
                              <option value="PDF">📄 PDF Document</option>
                              <option value="Excel">📊 Excel Spreadsheet</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </form>
                  )}
                </>
              )}
            </div>
          )}

          {/* ========================================================
              SECTION 4: SECURITY (STEP 6)
          ======================================================== */}
          {activeSection === 'security' && (
            <div>
              <div style={styles.sectionHeaderWrap}>
                <div>
                  <h2 style={styles.sectionTitle}>{text.securityHeader}</h2>
                  <p style={styles.sectionSubtitle}>{text.securityDesc}</p>
                </div>
                <span style={styles.sectionPill}>🔒 {text.navSecurity}</span>
              </div>

              {/* Password Feedback Banners */}
              {pwdSuccessMsg && (
                <div style={styles.successBanner}>
                  <span>✓</span>
                  <span>{pwdSuccessMsg}</span>
                </div>
              )}
              {pwdErrorMsg && (
                <div style={styles.errorBanner}>
                  <span>⚠️</span>
                  <span>{pwdErrorMsg}</span>
                </div>
              )}

              {/* 1. Change Password Card */}
              <div style={styles.subCard}>
                <h3 style={styles.subSectionTitle}>🔑 {text.changePwdTitle}</h3>
                <p style={{ fontSize: '13px', color: '#64748b', margin: '0 0 18px 0' }}>
                  {text.pwdReqNote}
                </p>

                <form onSubmit={handleUpdatePassword}>
                  <div style={styles.formGrid}>
                    <div style={styles.fieldBlock}>
                      <label style={styles.fieldLabel}>{text.currentPwdLabel}</label>
                      <div style={styles.passwordInputWrap}>
                        <input
                          type={showCurrentPwd ? 'text' : 'password'}
                          value={pwdForm.currentPassword}
                          onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                          placeholder="••••••••"
                          style={{ ...styles.fieldInput, width: '100%', paddingRight: '40px' }}
                          disabled={savingPwd}
                          autoComplete="current-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPwd(!showCurrentPwd)}
                          style={styles.eyeBtn}
                          title={showCurrentPwd ? 'Hide password' : 'Show password'}
                        >
                          {showCurrentPwd ? '👁️' : '🙈'}
                        </button>
                      </div>
                    </div>

                    <div style={styles.fieldBlock}>
                      <label style={styles.fieldLabel}>{text.newPwdLabel}</label>
                      <div style={styles.passwordInputWrap}>
                        <input
                          type={showNewPwd ? 'text' : 'password'}
                          value={pwdForm.newPassword}
                          onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                          placeholder="••••••••"
                          style={{ ...styles.fieldInput, width: '100%', paddingRight: '40px' }}
                          disabled={savingPwd}
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPwd(!showNewPwd)}
                          style={styles.eyeBtn}
                          title={showNewPwd ? 'Hide password' : 'Show password'}
                        >
                          {showNewPwd ? '👁️' : '🙈'}
                        </button>
                      </div>
                    </div>

                    <div style={styles.fieldBlock}>
                      <label style={styles.fieldLabel}>{text.confirmPwdLabel}</label>
                      <div style={styles.passwordInputWrap}>
                        <input
                          type={showConfirmPwd ? 'text' : 'password'}
                          value={pwdForm.confirmPassword}
                          onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                          placeholder="••••••••"
                          style={{ ...styles.fieldInput, width: '100%', paddingRight: '40px' }}
                          disabled={savingPwd}
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                          style={styles.eyeBtn}
                          title={showConfirmPwd ? 'Hide password' : 'Show password'}
                        >
                          {showConfirmPwd ? '👁️' : '🙈'}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: '20px' }}>
                    <button
                      type="submit"
                      disabled={savingPwd}
                      style={{
                        ...styles.btnPrimary,
                        opacity: savingPwd ? 0.7 : 1,
                        cursor: savingPwd ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {savingPwd ? `⏳ ${text.btnUpdatingPwd}` : `🔑 ${text.btnUpdatePwd}`}
                    </button>
                  </div>
                </form>
              </div>

              {/* 2. Authentication & Account Status Card */}
              <div style={{ ...styles.subCard, marginTop: '24px' }}>
                <h3 style={styles.subSectionTitle}>🛡️ {text.sessionInfoTitle}</h3>
                <div style={styles.formGrid}>
                  <div style={styles.fieldBlock}>
                    <label style={styles.fieldLabel}>{text.accountStatusLabel}</label>
                    <div style={{ ...styles.fieldDisplay, color: '#059669', fontWeight: '700' }}>
                      ● {text.statusActive}
                    </div>
                  </div>

                  <div style={styles.fieldBlock}>
                    <label style={styles.fieldLabel}>{text.activeRoleLabel}</label>
                    <div style={{ ...styles.fieldDisplay, fontWeight: '600' }}>{activeFarmerRole}</div>
                  </div>

                  <div style={styles.fieldBlock}>
                    <label style={styles.fieldLabel}>{text.accountCreatedLabel}</label>
                    <div style={styles.fieldDisplay}>
                      {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : text.placeholderText}
                    </div>
                  </div>

                  <div style={styles.fieldBlock}>
                    <label style={styles.fieldLabel}>{text.lastUpdatedLabel}</label>
                    <div style={styles.fieldDisplay}>
                      {profile?.updatedAt ? new Date(profile.updatedAt).toLocaleDateString() : text.placeholderText}
                    </div>
                  </div>

                  <div style={styles.fieldBlock}>
                    <label style={styles.fieldLabel}>{text.lastLoginLabel}</label>
                    <div style={styles.fieldDisplay}>
                      {renderValue(null)}
                    </div>
                  </div>

                  <div style={styles.fieldBlock}>
                    <label style={styles.fieldLabel}>{text.ipAddressLabel}</label>
                    <div style={styles.fieldDisplay}>
                      {renderValue(null)}
                    </div>
                  </div>

                  <div style={styles.fieldBlock}>
                    <label style={styles.fieldLabel}>{text.deviceInfoLabel}</label>
                    <div style={styles.fieldDisplay}>
                      {renderValue(null)}
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Account Session & Logout */}
              <div style={{ ...styles.subCard, marginTop: '24px' }}>
                <h3 style={styles.subSectionTitle}>🚪 {text.sessionActionTitle}</h3>
                <p style={{ fontSize: '13px', color: '#64748b', margin: '0 0 16px 0' }}>
                  {text.logoutDesc}
                </p>
                <div>
                  <button
                    type="button"
                    onClick={handleSecurityLogout}
                    style={styles.btnDanger}
                  >
                    <span>🚪</span>
                    <span>{text.btnLogout}</span>
                  </button>
                </div>
              </div>

              {/* 4. Danger Zone / Delete Account */}
              <div style={{ ...styles.subCard, marginTop: '24px', border: '1.5px solid #fed7aa', backgroundColor: '#fffbeb' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                  <h3 style={{ ...styles.subSectionTitle, color: '#9a3412', margin: 0 }}>
                    ⚠️ {text.dangerZoneTitle}
                  </h3>
                  <span style={styles.statusPillInactive}>
                    ● {text.deleteAccountUnavailable}
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: '#78350f', lineHeight: '1.5', margin: 0 }}>
                  {text.deleteAccountNotice}
                </p>
              </div>
            </div>
          )}

          {/* ========================================================
              SECTION 5: MY DATA
          ======================================================== */}
          {activeSection === 'mydata' && (
            <div>
              <div style={styles.sectionHeaderWrap}>
                <div>
                  <h2 style={styles.sectionTitle}>{text.myDataHeader}</h2>
                  <p style={styles.sectionSubtitle}>{text.myDataDesc}</p>
                </div>
                <span style={styles.sectionPill}>📊 {text.navMyData}</span>
              </div>

              {loadingMyData ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', color: '#059669' }}>
                  <div style={{ fontSize: '32px', marginBottom: '12px' }}>⏳</div>
                  <div style={{ fontSize: '15px', fontWeight: '600' }}>{text.loadingMyDataText}</div>
                </div>
              ) : myDataError ? (
                <div style={{ ...styles.alertBox, backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', marginBottom: '20px' }}>
                  <span>⚠️ {myDataError}</span>
                  <button 
                    type="button"
                    onClick={fetchData}
                    style={{ marginLeft: '12px', padding: '4px 12px', backgroundColor: '#dc2626', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}
                  >
                    Retry
                  </button>
                </div>
              ) : (
                <div style={styles.dataCardsGrid}>
                  {[
                    {
                      key: 'disease',
                      title: text.historyDisease,
                      icon: '🌿',
                      tabTarget: 'detection',
                      data: myData?.disease
                    },
                    {
                      key: 'crop',
                      title: text.historyCrop,
                      icon: '🌱',
                      tabTarget: 'recommendation',
                      data: myData?.crop
                    },
                    {
                      key: 'fertilizer',
                      title: text.historyFert,
                      icon: '🪴',
                      tabTarget: 'fertilizer',
                      data: myData?.fertilizer
                    },
                    {
                      key: 'weather',
                      title: text.historyWeather,
                      icon: '⛅',
                      tabTarget: 'weather',
                      data: myData?.weather
                    },
                    {
                      key: 'report',
                      title: text.historyReports,
                      icon: '📄',
                      tabTarget: 'report',
                      data: myData?.report
                    },
                    {
                      key: 'market',
                      title: text.historyMarket,
                      icon: '📊',
                      tabTarget: 'market',
                      data: myData?.market
                    }
                  ].map((item) => {
                    const count = item.data?.count || 0;
                    const hasRecords = count > 0;
                    const recentRecords = Array.isArray(item.data?.records) ? item.data.records : [];

                    return (
                      <div key={item.key} style={styles.dataStatCard}>
                        <div>
                          <div style={styles.dataStatCardHeader}>
                            <div style={styles.dataStatIcon}>{item.icon}</div>
                            <div style={{ flex: 1 }}>
                              <div style={styles.dataStatTitle}>{item.title}</div>
                              {hasRecords ? (
                                <div style={{ ...styles.dataStatCount, color: '#059669' }}>
                                  {count} {count === 1 ? text.recordsCountSingle : text.recordCountLabel}
                                </div>
                              ) : (
                                <div style={{ ...styles.dataStatStatus, fontStyle: 'italic', marginTop: '4px' }}>
                                  {text.statusEmpty}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Recent Records Mini List if available */}
                          {hasRecords && recentRecords.length > 0 && (
                            <div style={styles.recentMiniList}>
                              <div style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '2px' }}>
                                {text.recentRecordsTitle}:
                              </div>
                              {recentRecords.slice(0, 3).map((rec, idx) => {
                                let label;
                                if (rec.diseaseName) {
                                  label = `${rec.cropName ? rec.cropName + ' - ' : ''}${rec.diseaseName}`;
                                } else if (rec.recommendedCrop || rec.predictedCrop) {
                                  label = `Crop: ${rec.recommendedCrop || rec.predictedCrop}`;
                                } else if (rec.recommendedFertilizer) {
                                  label = `${(rec.cropName || rec.crop) ? (rec.cropName || rec.crop) + ': ' : ''}${rec.recommendedFertilizer}`;
                                } else if (rec.name || rec.title) {
                                  label = rec.name || rec.title;
                                } else {
                                  label = `Record #${idx + 1}`;
                                }

                                const dateStr = rec.createdAt || rec.date || rec.timestamp;
                                const formattedDate = dateStr ? new Date(dateStr).toLocaleDateString() : '';

                                return (
                                  <div key={rec._id || idx} style={styles.recentMiniItem}>
                                    <span style={{ fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '170px' }}>
                                      {label}
                                    </span>
                                    {formattedDate && (
                                      <span style={{ color: '#94a3b8', fontSize: '10.5px' }}>{formattedDate}</span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Navigation action button */}
                        <button
                          type="button"
                          onClick={() => handleOpenModule(item.tabTarget)}
                          style={styles.btnCardAction}
                          title={`${text.btnOpenModule}: ${item.title}`}
                        >
                          <span>{text.btnOpenModule}</span>
                          <span style={{ fontSize: '13px' }}>➔</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

const styles = {
  container: {
    maxWidth: '1240px',
    margin: '0 auto',
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
    padding: '0 4px',
    boxSizing: 'border-box'
  },
  headerCard: {
    backgroundColor: '#064e3b',
    borderRadius: '24px',
    padding: '32px 36px',
    color: '#ffffff',
    backgroundImage: `
      linear-gradient(135deg, rgba(6, 78, 59, 0.95) 0%, rgba(5, 150, 105, 0.82) 50%, rgba(4, 120, 87, 0.92) 100%),
      url("https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=2000&auto=format&fit=crop")
    `,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    boxShadow: '0 10px 30px rgba(6, 78, 59, 0.22)',
    border: '1.5px solid rgba(255, 255, 255, 0.18)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '20px'
  },
  headerLeft: {
    flex: '1 1 320px'
  },
  headerBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '6px 14px',
    borderRadius: '20px',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    backdropFilter: 'blur(8px)',
    marginBottom: '12px',
    fontSize: '12.5px',
    fontWeight: '700',
    border: '1px solid rgba(255, 255, 255, 0.25)',
    color: '#ecfdf5'
  },
  headerTitle: {
    margin: '0 0 8px 0',
    fontSize: '32px',
    fontWeight: '800',
    letterSpacing: '-0.4px',
    lineHeight: '1.2'
  },
  headerSubtitle: {
    margin: 0,
    fontSize: '15px',
    color: '#d1fae5',
    lineHeight: '1.5',
    maxWidth: '640px'
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    backdropFilter: 'blur(10px)',
    padding: '12px 18px',
    borderRadius: '18px',
    border: '1px solid rgba(255, 255, 255, 0.2)'
  },
  avatarCircle: {
    width: '52px',
    height: '52px',
    borderRadius: '50%',
    backgroundColor: '#ecfdf5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
  },
  headerFarmerName: {
    fontWeight: '800',
    fontSize: '16px',
    color: '#ffffff'
  },
  headerFarmerRole: {
    fontSize: '12px',
    color: '#a7f3d0',
    fontWeight: '600',
    marginTop: '2px'
  },
  layoutRow: {
    display: 'flex',
    gap: '24px',
    alignItems: 'flex-start',
    flexWrap: 'wrap'
  },
  sidebar: {
    flex: '0 0 260px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    width: '100%',
    maxWidth: '260px'
  },
  navGroup: {
    backgroundColor: '#ffffff',
    borderRadius: '20px',
    padding: '12px',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.04)',
    border: '1.5px solid #d1fae5',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  navBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    width: '100%',
    padding: '12px 16px',
    borderRadius: '12px',
    border: 'none',
    cursor: 'pointer',
    fontSize: '14.5px',
    fontWeight: '600',
    textAlign: 'left',
    transition: 'all 0.2s ease',
    boxSizing: 'border-box'
  },
  navBtnActive: {
    backgroundColor: '#059669',
    color: '#ffffff',
    boxShadow: '0 4px 12px rgba(5, 150, 105, 0.3)'
  },
  navBtnInactive: {
    backgroundColor: 'transparent',
    color: '#475569'
  },
  navIcon: {
    fontSize: '18px'
  },
  navLabel: {
    flex: 1
  },
  activeDot: {
    fontSize: '10px',
    color: '#a7f3d0'
  },
  noticeBox: {
    backgroundColor: '#ecfdf5',
    borderRadius: '14px',
    padding: '14px 16px',
    border: '1px solid #a7f3d0',
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px'
  },
  contentCard: {
    flex: '1 1 680px',
    minWidth: '280px',
    backgroundColor: '#ffffff',
    borderRadius: '24px',
    padding: '34px 36px',
    boxShadow: '0 6px 24px rgba(0, 0, 0, 0.05)',
    border: '1.5px solid #d1fae5',
    boxSizing: 'border-box'
  },
  sectionHeaderWrap: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1.5px solid #f1f5f9',
    paddingBottom: '20px',
    marginBottom: '26px',
    flexWrap: 'wrap',
    gap: '14px'
  },
  sectionTitle: {
    margin: '0 0 6px 0',
    fontSize: '22px',
    fontWeight: '800',
    color: '#064e3b'
  },
  sectionSubtitle: {
    margin: 0,
    fontSize: '13.5px',
    color: '#64748b',
    lineHeight: '1.4'
  },
  sectionPill: {
    backgroundColor: '#ecfdf5',
    color: '#059669',
    padding: '6px 14px',
    borderRadius: '12px',
    fontSize: '12.5px',
    fontWeight: '700',
    border: '1px solid #a7f3d0'
  },
  photoRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '18px',
    backgroundColor: '#f8fafc',
    padding: '16px 20px',
    borderRadius: '16px',
    border: '1px solid #e2e8f0',
    marginBottom: '26px',
    flexWrap: 'wrap'
  },
  photoAvatar: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    backgroundColor: '#e2e8f0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '2px dashed #94a3b8'
  },
  photoUnavailableBadge: {
    display: 'inline-block',
    marginTop: '6px',
    backgroundColor: '#fef3c7',
    color: '#92400e',
    padding: '4px 10px',
    borderRadius: '8px',
    fontSize: '11.5px',
    fontWeight: '600',
    border: '1px solid #fde68a'
  },
  btnPhotoAction: {
    padding: '8px 16px',
    backgroundColor: '#ffffff',
    color: '#059669',
    border: '1.5px solid #a7f3d0',
    borderRadius: '10px',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '20px'
  },
  fieldBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  },
  fieldLabelRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  fieldLabel: {
    fontSize: '12.5px',
    fontWeight: '700',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: '0.4px'
  },
  fieldHint: {
    fontSize: '11.5px',
    color: '#64748b'
  },
  lockBadge: {
    fontSize: '11px',
    color: '#64748b',
    backgroundColor: '#f1f5f9',
    padding: '2px 8px',
    borderRadius: '6px',
    fontWeight: '600'
  },
  fieldDisplay: {
    padding: '11px 14px',
    borderRadius: '10px',
    backgroundColor: '#f8fafc',
    border: '1.5px solid #e2e8f0',
    fontSize: '14px',
    color: '#1e293b',
    fontWeight: '500',
    minHeight: '44px',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center'
  },
  fieldInput: {
    padding: '11px 14px',
    borderRadius: '10px',
    backgroundColor: '#ffffff',
    border: '1.5px solid #059669',
    fontSize: '14px',
    color: '#0f172a',
    fontWeight: '600',
    minHeight: '44px',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border 0.2s ease'
  },
  fieldSelect: {
    padding: '11px 14px',
    borderRadius: '10px',
    backgroundColor: '#ffffff',
    border: '1.5px solid #059669',
    fontSize: '14px',
    color: '#0f172a',
    fontWeight: '600',
    minHeight: '44px',
    outline: 'none',
    boxSizing: 'border-box',
    cursor: 'pointer'
  },
  fieldInputDisabled: {
    padding: '11px 14px',
    borderRadius: '10px',
    backgroundColor: '#f1f5f9',
    border: '1.5px solid #cbd5e1',
    fontSize: '14px',
    color: '#64748b',
    cursor: 'not-allowed',
    outline: 'none',
    minHeight: '44px',
    boxSizing: 'border-box'
  },
  cropBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    backgroundColor: '#ecfdf5',
    color: '#065f46',
    border: '1px solid #a7f3d0',
    borderRadius: '14px',
    fontSize: '13px',
    fontWeight: '700'
  },
  cropToggleBtn: {
    padding: '8px 14px',
    borderRadius: '12px',
    border: '1.5px solid',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '700',
    transition: 'all 0.2s ease'
  },
  cropToggleBtnActive: {
    backgroundColor: '#059669',
    borderColor: '#059669',
    color: '#ffffff',
    boxShadow: '0 2px 8px rgba(5, 150, 105, 0.25)'
  },
  cropToggleBtnInactive: {
    backgroundColor: '#f8fafc',
    borderColor: '#cbd5e1',
    color: '#475569'
  },
  choiceBtn: {
    flex: 1,
    padding: '12px 14px',
    borderRadius: '12px',
    border: '1.5px solid',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '700',
    transition: 'all 0.2s ease',
    textAlign: 'center'
  },
  choiceBtnActive: {
    backgroundColor: '#059669',
    borderColor: '#059669',
    color: '#ffffff',
    boxShadow: '0 4px 10px rgba(5, 150, 105, 0.25)'
  },
  choiceBtnInactive: {
    backgroundColor: '#f8fafc',
    borderColor: '#cbd5e1',
    color: '#475569'
  },
  statusPillActive: {
    fontSize: '12px',
    color: '#15803d',
    backgroundColor: '#dcfce7',
    padding: '4px 12px',
    borderRadius: '12px',
    fontWeight: '700',
    border: '1px solid #86efac'
  },
  statusPillInactive: {
    fontSize: '12px',
    color: '#64748b',
    backgroundColor: '#f1f5f9',
    padding: '4px 12px',
    borderRadius: '12px',
    fontWeight: '700',
    border: '1px solid #cbd5e1'
  },
  infoAlertBox: {
    backgroundColor: '#ecfdf5',
    color: '#065f46',
    border: '1px solid #a7f3d0',
    borderRadius: '12px',
    padding: '12px 16px',
    fontSize: '12.5px',
    lineHeight: '1.45',
    marginBottom: '16px'
  },
  btnPrimary: {
    padding: '10px 20px',
    backgroundColor: '#059669',
    color: '#ffffff',
    border: 'none',
    borderRadius: '12px',
    fontSize: '14px',
    fontWeight: '700',
    cursor: 'pointer',
    boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    transition: 'all 0.2s ease'
  },
  btnSecondary: {
    padding: '10px 18px',
    backgroundColor: '#f1f5f9',
    color: '#475569',
    border: '1.5px solid #cbd5e1',
    borderRadius: '12px',
    fontSize: '14px',
    fontWeight: '700',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    transition: 'all 0.2s ease'
  },
  successBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 18px',
    backgroundColor: '#dcfce7',
    border: '1.5px solid #86efac',
    borderRadius: '12px',
    color: '#15803d',
    fontWeight: '700',
    fontSize: '14px',
    marginBottom: '20px'
  },
  errorBanner: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 18px',
    backgroundColor: '#fee2e2',
    border: '1.5px solid #fca5a5',
    borderRadius: '12px',
    color: '#b91c1c',
    fontWeight: '700',
    fontSize: '14px',
    marginBottom: '20px'
  },
  loadingBox: {
    padding: '40px 20px',
    textAlign: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: '16px',
    border: '1px dashed #cbd5e1'
  },
  spinner: {
    display: 'inline-block',
    width: '32px',
    height: '32px',
    border: '3px solid #d1fae5',
    borderTop: '3px solid #059669',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },
  subCard: {
    backgroundColor: '#f8fafc',
    borderRadius: '18px',
    padding: '24px',
    border: '1.5px solid #e2e8f0'
  },
  subSectionTitle: {
    margin: '0 0 16px 0',
    fontSize: '16px',
    fontWeight: '800',
    color: '#064e3b'
  },
  btnDisabled: {
    padding: '11px 22px',
    backgroundColor: '#cbd5e1',
    color: '#64748b',
    border: 'none',
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: '700',
    cursor: 'not-allowed'
  },
  toggleList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  toggleItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '14px 18px',
    backgroundColor: '#f8fafc',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    gap: '12px',
    flexWrap: 'wrap'
  },
  toggleEditItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '14px 18px',
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    border: '1.5px solid #e2e8f0',
    gap: '12px',
    cursor: 'pointer',
    transition: 'border 0.2s ease'
  },
  checkboxInput: {
    width: '20px',
    height: '20px',
    accentColor: '#059669',
    cursor: 'pointer'
  },
  toggleName: {
    fontSize: '14px',
    fontWeight: '700',
    color: '#1e293b'
  },
  toggleDesc: {
    fontSize: '12px',
    color: '#64748b',
    marginTop: '2px'
  },
  dataCardsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
    gap: '20px'
  },
  dataStatCard: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    padding: '22px',
    borderRadius: '18px',
    backgroundColor: '#ffffff',
    border: '1.5px solid #e2e8f0',
    boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
    transition: 'all 0.2s ease',
    minHeight: '170px',
    boxSizing: 'border-box'
  },
  dataStatCardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    marginBottom: '8px'
  },
  dataStatIcon: {
    width: '46px',
    height: '46px',
    borderRadius: '12px',
    backgroundColor: '#ecfdf5',
    color: '#059669',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '22px',
    border: '1px solid #a7f3d0',
    flexShrink: 0
  },
  dataStatTitle: {
    fontSize: '14.5px',
    fontWeight: '700',
    color: '#1e293b'
  },
  dataStatCount: {
    fontSize: '14px',
    fontWeight: '700',
    margin: '4px 0 0 0'
  },
  btnCardAction: {
    padding: '8px 16px',
    backgroundColor: '#ecfdf5',
    color: '#065f46',
    border: '1px solid #a7f3d0',
    borderRadius: '10px',
    fontSize: '12.5px',
    fontWeight: '700',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    marginTop: '14px',
    width: 'fit-content',
    transition: 'all 0.2s ease'
  },
  recentMiniList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
    marginTop: '10px',
    borderTop: '1px solid #f1f5f9',
    paddingTop: '8px'
  },
  recentMiniItem: {
    fontSize: '11.5px',
    color: '#475569',
    backgroundColor: '#f8fafc',
    padding: '4px 8px',
    borderRadius: '6px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    border: '1px solid #e2e8f0'
  },
  dataStatStatus: {
    fontSize: '11.5px',
    color: '#94a3b8'
  },
  btnDanger: {
    padding: '10px 20px',
    backgroundColor: '#dc2626',
    color: '#ffffff',
    border: 'none',
    borderRadius: '12px',
    fontSize: '14px',
    fontWeight: '700',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    boxShadow: '0 4px 12px rgba(220, 38, 38, 0.25)',
    transition: 'all 0.2s ease'
  },
  statusPillDanger: {
    fontSize: '12px',
    color: '#b91c1c',
    backgroundColor: '#fee2e2',
    padding: '4px 12px',
    borderRadius: '12px',
    fontWeight: '700',
    border: '1px solid #fca5a5'
  },
  passwordInputWrap: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center'
  },
  eyeBtn: {
    position: 'absolute',
    right: '12px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: '16px',
    color: '#64748b',
    padding: '4px'
  }
};

export default Settings;
