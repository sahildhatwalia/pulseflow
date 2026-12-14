import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { COPY_BY_LANG } from '../i18n/translations.js';
import { EN_COPY } from '../i18n/en.js';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English', ttsLang: 'en-IN' },
  { code: 'pa', label: 'Punjabi', nativeLabel: 'ਪੰਜਾਬੀ', ttsLang: 'pa-IN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', ttsLang: 'hi-IN' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', ttsLang: 'mr-IN' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', ttsLang: 'ta-IN' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', ttsLang: 'bn-IN' },
];

const TRANSLATIONS = {
  en: {
    brandName: 'PulseFlow',
    hospitalName: 'Indraprastha Care Hospital · Ludhiana Punjab',
    accreditation: 'NABH & ABDM Compliant',
    emergencyNumber: '108 / 112',
    elderModeLabel: 'Senior Mode (60+)',
    elderModeHint: 'Larger text, high contrast & voice readout',
    readAloud: 'Read Aloud',
    publicLobbyTitle: 'Emergency & Casualty Queue Display',
    publicLobbySubtitle: 'Live privacy-safe token tracking & wait-time forecasts — no login required.',
    trackTicketTitle: 'Track My Token',
    trackTicketSubtitle: 'Enter your token number (e.g. PT-5120) to check live queue rank & doctor wait time.',
    trackBtn: 'Track Token',
    liveWaitTimes: 'Department Wait Times',
    liveWaitSubtitle: 'Real-time wait times across Casualty, OPD & Trauma units',
    nowServing: 'Now Calling to Examination Bays',
    waitingQueue: 'Waiting Room Queue',
    tokenCol: 'Token No.',
    stageCol: 'Care Stage',
    waitCol: 'Est. Wait',
    queuePos: 'Queue Position',
    aheadOfYou: 'Patients Ahead',
    minutes: 'min',
    emergencyWarningTitle: 'Seek Immediate Casualty Help (Call 108 / 112)',
    emergencyWarningDesc: 'Alert the Triage Nurse immediately for chest pain, breathing trouble, sudden weakness, or heavy bleeding.',
    selfCheckIn: 'Self Check-In Kiosk',
    seniorAssistance: 'Senior Citizen Assistance (60+)',
    seniorAssistanceDesc: 'Wheelchair & priority desk assistance available at Reception Counter 1.',
    abhaOptional: 'ABHA Health ID (Optional)',
    navDashboard: 'Dashboard',
    navQueue: 'Live Queue',
    navIntake: 'Intake & Triage',
    navBays: 'Exam Bays',
    navAnalytics: 'Analytics',
    navDisplay: 'Lobby Display',
    navAudit: 'Audit Logs',
    navPatientPortal: 'Patient Care',
    statusLabels: {
      checked_in: 'Registered · In Queue',
      in_triage: 'Nurse Assessment',
      triage_completed: 'Triage Complete',
      waiting_for_bed: 'Awaiting Exam Bay',
      in_treatment: 'With Doctor',
      ready_for_discharge: 'Discharge Prep',
      discharged: 'Discharged',
    },
  },
  pa: {
    brandName: 'ਪਲਸਫਲੋ ਇੰਡੀਆ (PulseFlow)',
    hospitalName: 'ਇੰਦਰਪ੍ਰਸਥ ਕੇਅਰ ਹਸਪਤਾਲ · ਨਵੀਂ ਦਿੱਲੀ',
    accreditation: 'NABH ਅਤੇ ABDM ਪ੍ਰਮਾਣਿਤ',
    emergencyNumber: '108 / 112',
    elderModeLabel: 'ਬਜ਼ੁਰਗ ਮੋਡ (60+)',
    elderModeHint: 'ਵੱਡੇ ਅੱਖਰ, ਸਪਸ਼ਟ ਦ੍ਰਿਸ਼ਟੀ ਅਤੇ ਆਵਾਜ਼ ਸਹਾਇਤਾ',
    readAloud: 'ਸੁਣੋ (ਆਵਾਜ਼)',
    publicLobbyTitle: 'ਐਮਰਜੈਂਸੀ ਅਤੇ ਕਤਾਰ ਉਡੀਕ ਬੋਰਡ',
    publicLobbySubtitle: 'ਲਾਈਵ ਟੋਕਨ ਨੰਬਰ ਅਤੇ ਉਡੀਕ ਸਮਾਂ — ਬਿਨਾਂ ਲੌਗਇਨ ਦੇ ਵੇਖੋ।',
    trackTicketTitle: 'ਮੇਰਾ ਟੋਕਨ ਲੱਭੋ',
    trackTicketSubtitle: 'ਆਪਣਾ ਟੋਕਨ ਨੰਬਰ ਦਰਜ ਕਰੋ (ਜਿਵੇਂ PT-5120) ਅਤੇ ਡਾਕਟਰ ਨਾਲ ਮੁਲਾਕਾਤ ਦਾ ਸਮਾਂ ਜਾਣੋ।',
    trackBtn: 'ਟੋਕਨ ਵੇਖੋ',
    liveWaitTimes: 'ਵਿਭਾਗ ਉਡੀਕ ਸਮਾਂ',
    liveWaitSubtitle: 'ਐਮਰਜੈਂਸੀ, ਓਪੀਡੀ ਅਤੇ ਟ੍ਰੌਮਾ ਵਿਭਾਗਾਂ ਦੀ ਤਾਜ਼ਾ ਜਾਣਕਾਰੀ',
    nowServing: 'ਹੁਣ ਜਾਂਚ ਕਮਰੇ ਵਿੱਚ ਬੁਲਾਏ ਜਾ ਰਹੇ ਮਰੀਜ਼',
    waitingQueue: 'ਉਡੀਕ ਕਮਰੇ ਦੀ ਕਤਾਰ',
    tokenCol: 'ਟੋਕਨ ਨੰ.',
    stageCol: 'ਇਲਾਜ ਪੜਾਅ',
    waitCol: 'ਅੰਦਾਜ਼ਨ ਸਮਾਂ',
    queuePos: 'ਕਤਾਰ ਵਿੱਚ ਸਥਾਨ',
    aheadOfYou: 'ਅੱਗੇ ਮਰੀਜ਼',
    minutes: 'ਮਿੰਟ',
    emergencyWarningTitle: 'ਤੁਰੰਤ ਐਮਰਜੈਂਸੀ ਮਦਦ ਲਓ (108 / 112)',
    emergencyWarningDesc: 'ਛਾਤੀ ਵਿੱਚ ਦਰਦ, ਸਾਹ ਲੈਣ ਵਿੱਚ ਤਕਲੀਫ਼, ਚੱਕਰ ਜਾਂ ਖੂਨ ਵਗਣ ਤੇ ਤੁਰੰਤ ਨਰਸ ਨੂੰ ਦੱਸੋ।',
    selfCheckIn: 'ਸਵੈ-ਰਜਿਸਟ੍ਰੇਸ਼ਨ (Check-In)',
    seniorAssistance: 'ਬਜ਼ੁਰਗ ਨਾਗਰਿਕ ਸਹਾਇਤਾ (60+)',
    seniorAssistanceDesc: 'ਰਿਸੈਪਸ਼ਨ ਕਾਊਂਟਰ 1 ਤੇ ਵੀਲ੍ਹਚੇਅਰ ਅਤੇ ਤਰਜੀਹੀ ਮਦਦ ਉਪਲਬਧ ਹੈ।',
    abhaOptional: 'ਆਭਾ ਹੈਲਥ ਆਈਡੀ (ABHA - ਵਿਕਲਪਿਕ)',
    navDashboard: 'ਡੈਸ਼ਬੋਰਡ',
    navQueue: 'ਲਾਈਵ ਕਤਾਰ',
    navIntake: 'ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਅਤੇ ਟ੍ਰਾਈਏਜ',
    navBays: 'ਬੈੱਡ ਅਤੇ ਕਮਰੇ',
    navAnalytics: 'ਵਿਸ਼ਲੇਸ਼ਣ',
    navDisplay: 'ਲੌਬੀ ਬੋਰਡ',
    navAudit: 'ਆਡਿਟ ਲੌਗ',
    navPatientPortal: 'ਮੇਰਾ ਇਲਾਜ',
    statusLabels: {
      checked_in: 'ਰਜਿਸਟਰਡ · ਕਤਾਰ ਵਿੱਚ',
      in_triage: 'ਨਰਸ ਜਾਂਚ ਜਾਰੀ',
      triage_completed: 'ਮੁੱਢਲੀ ਜਾਂਚ ਮੁਕੰਮਲ',
      waiting_for_bed: 'ਕਮਰੇ ਦੀ ਉਡੀਕ',
      in_treatment: 'ਡਾਕਟਰ ਕੋਲ',
      ready_for_discharge: 'ਛੁੱਟੀ ਦੀ ਤਿਆਰੀ',
      discharged: 'ਛੁੱਟੀ ਹੋ ਗਈ',
    },
  },
  hi: {
    brandName: 'पल्सफ्लो इंडिया (PulseFlow)',
    hospitalName: 'इंद्रप्रस्थ केयर अस्पताल · नई दिल्ली',
    accreditation: 'NABH और ABDM प्रमाणित',
    emergencyNumber: '108 / 112',
    elderModeLabel: 'वरिष्ठ नागरिक मोड (60+)',
    elderModeHint: 'बड़े अक्षर, स्पष्ट दृश्यता और आवाज़ सहायता',
    readAloud: 'सुनकर समझें (आवाज़)',
    publicLobbyTitle: 'आपातकालीन और कतार प्रतीक्षा बोर्ड',
    publicLobbySubtitle: 'लाइव टोकन संख्या और प्रतीक्षा समय — बिना लॉगिन के देखें।',
    trackTicketTitle: 'मेरा टोकन खोजें',
    trackTicketSubtitle: 'अपना टोकन नंबर दर्ज करें (जैसे PT-5120) और डॉक्टर से मिलने का समय जानें।',
    trackBtn: 'टोकन देखें',
    liveWaitTimes: 'विभाग प्रतीक्षा समय',
    liveWaitSubtitle: 'आपातकालीन, ओपीडी और ट्रॉमा विभागों की ताज़ा जानकारी',
    nowServing: 'अभी जांच कक्ष में बुलाए जा रहे मरीज',
    waitingQueue: 'प्रतीक्षा कक्ष की कतार',
    tokenCol: 'टोकन नंबर',
    stageCol: 'उपचार चरण',
    waitCol: 'अनुमानित समय',
    queuePos: 'कतार में स्थान',
    aheadOfYou: 'आगे मरीज',
    minutes: 'मिनट',
    emergencyWarningTitle: 'तुरंत सहायता लें (आपातकालीन 108 / 112)',
    emergencyWarningDesc: 'सीने में दर्द, सांस लेने में तकलीफ, चक्कर या अधिक रक्तस्राव होने पर तुरंत नर्स को बताएं।',
    selfCheckIn: 'स्वयं पंजीकरण (Check-In)',
    seniorAssistance: 'वरिष्ठ नागरिक सहायता (60+ वर्ष)',
    seniorAssistanceDesc: 'रिसेप्शन काउंटर 1 पर व्हीलचेयर और प्राथमिकता सहायता उपलब्ध है।',
    abhaOptional: 'आभा हेल्थ आईडी (ABHA - वैकल्पिक)',
    navDashboard: 'डैशबोर्ड',
    navQueue: 'लाइव कतार',
    navIntake: 'रजिस्ट्रेशन व ट्राइएज',
    navBays: 'बेड व कमरे',
    navAnalytics: 'विश्लेषण',
    navDisplay: 'लॉबी बोर्ड',
    navAudit: 'ऑडिट लॉग',
    navPatientPortal: 'मेरा उपचार',
    statusLabels: {
      checked_in: 'पंजीकृत · कतार में',
      in_triage: 'नर्स जांच जारी',
      triage_completed: 'प्रारंभिक जांच पूर्ण',
      waiting_for_bed: 'कमरे की प्रतीक्षा',
      in_treatment: 'डॉक्टर के पास',
      ready_for_discharge: 'छुट्टी की तैयारी',
      discharged: 'छुट्टी हो गई',
    },
  },
  mr: {
    brandName: 'पल्सफ्लो इंडिया (PulseFlow)',
    hospitalName: 'इंद्रप्रस्थ केअर हॉस्पिटल · नवी दिल्ली',
    accreditation: 'NABH आणि ABDM प्रमाणित',
    emergencyNumber: '108 / 112',
    elderModeLabel: 'ज्येष्ठ नागरिक मोड (60+)',
    elderModeHint: 'मोठे अक्षर आणि आवाज सहाय्य',
    readAloud: 'ऐकून समजून घ्या',
    publicLobbyTitle: 'आपत्कालीन प्रतीक्षा कक्ष फलक',
    publicLobbySubtitle: 'थेट टोकन क्रमांक आणि प्रतीक्षा वेळ — लॉगिनशिवाय पहा.',
    trackTicketTitle: 'माझे टोकन तपासा',
    trackTicketSubtitle: 'तुमचा टोकन क्रमांक टाका (उदा. PT-5120) आणि प्रतीक्षा वेळ पहा.',
    trackBtn: 'टोकन पहा',
    liveWaitTimes: 'विभाग प्रतीक्षा वेळ',
    liveWaitSubtitle: 'आपत्कालीन आणि ट्रॉमा विभागातील सद्यस्थिती',
    nowServing: 'तपासणी कक्षात बोलावलेले रुग्ण',
    waitingQueue: 'प्रतीक्षा रांग',
    tokenCol: 'टोकन क्र.',
    stageCol: 'उपचार टप्पा',
    waitCol: 'अंदाजे वेळ',
    queuePos: 'रांगेतील क्रमांक',
    aheadOfYou: 'पुढील रुग्ण',
    minutes: 'मिनिटे',
    emergencyWarningTitle: 'त्वरित मदत घ्या (१०८ / ११२)',
    emergencyWarningDesc: 'छातीत दुखणे, श्वास घेण्यास त्रास किंवा रक्तस्त्राव झाल्यास तात्काळ नर्सला कळवा.',
    selfCheckIn: 'स्वयं नोंदणी',
    seniorAssistance: 'ज्येष्ठ नागरिक मदत केंद्र (60+)',
    seniorAssistanceDesc: 'रिसेप्शन काउंटर १ वर व्हीलचेअर व प्राधान्य मदत उपलब्ध आहे.',
    abhaOptional: 'आभा हेल्थ आयडी (ABHA)',
    navDashboard: 'डॅशबोर्ड',
    navQueue: 'थेट रांग',
    navIntake: 'नोंदणी व ट्रायएज',
    navBays: 'बेड व कक्ष',
    navAnalytics: 'विश्लेषण',
    navDisplay: 'लॉबी फलक',
    navAudit: 'ऑडिट नोंदी',
    navPatientPortal: 'माझे उपचार',
    statusLabels: {
      checked_in: 'नोंदणीकृत · रांगेत',
      in_triage: 'नर्स तपासणी सुरू',
      triage_completed: 'तपासणी पूर्ण',
      waiting_for_bed: 'कक्षाची प्रतीक्षा',
      in_treatment: 'डॉक्टरांकडे',
      ready_for_discharge: 'डिस्चार्ज तयारी',
      discharged: 'डिस्चार्ज पूर्ण',
    },
  },
  ta: {
    brandName: 'பல்ஸ்ஃப்ளோ இந்தியா (PulseFlow)',
    hospitalName: 'இந்திரபிரஸ்தா கேர் மருத்துவமனை · புது தில்லி',
    accreditation: 'NABH & ABDM அங்கீகாரம்',
    emergencyNumber: '108 / 112',
    elderModeLabel: 'மூத்த குடிமக்கள் முறை (60+)',
    elderModeHint: 'பெரிய எழுத்துக்கள் மற்றும் குரல் உதவி',
    readAloud: 'ஒலியாகக் கேளுங்கள்',
    publicLobbyTitle: 'அவசர சிகிச்சை வரிசைப் பலகை',
    publicLobbySubtitle: 'நேரடி டோக்கன் நிலை மற்றும் காத்திருப்பு நேரம் — உள்நுழைவு தேவையில்லை.',
    trackTicketTitle: 'என் டோக்கனைக் கண்காணிக்கவும்',
    trackTicketSubtitle: 'உங்கள் டோக்கன் எண்ணை உள்ளிடவும் (எ.கா. PT-5120).',
    trackBtn: 'தேடுக',
    liveWaitTimes: 'துறை காத்திருப்பு நேரம்',
    liveWaitSubtitle: 'அவசர மற்றும் மருத்துவப் பிரிவுகளின் நேரடி நிலை',
    nowServing: 'தற்போது அழைக்கப்படும் டோக்கன்கள்',
    waitingQueue: 'காத்திருப்பு வரிசை',
    tokenCol: 'டோக்கன் எண்',
    stageCol: 'சிகிச்சை நிலை',
    waitCol: 'காத்திருப்பு',
    queuePos: 'வரிசையில் இடம்',
    aheadOfYou: 'முன்னால் உள்ளவர்கள்',
    minutes: 'நிமிடம்',
    emergencyWarningTitle: 'உடனடி உதவிக்கு (108 / 112)',
    emergencyWarningDesc: 'நெஞ்சு வலி, மூச்சுத் திணறல் அல்லது மயக்கம் ஏற்பட்டால் உடனே செவிலியரிடம் தெரிவிக்கவும்.',
    selfCheckIn: 'சுய பதிவு (Check-In)',
    seniorAssistance: 'மூத்த குடிமக்கள் உதவி (60+)',
    seniorAssistanceDesc: 'வரவேற்பு மையம் 1-ல் சக்கர நாற்காலி மற்றும் முன்னுரிமை உதவி உள்ளது.',
    abhaOptional: 'ABHA சுகாதார ஐடி (விருப்பம்)',
    navDashboard: 'டாஷ்போர்டு',
    navQueue: 'நேரடி வரிசை',
    navIntake: 'பதிவு & பரிசோதனை',
    navBays: 'அறைகள்',
    navAnalytics: 'பகுப்பாய்வு',
    navDisplay: 'பொதுப் பலகை',
    navAudit: 'தணிக்கை பதிவுகள்',
    navPatientPortal: 'என் சிகிச்சை',
    statusLabels: {
      checked_in: 'பதிவு செய்யப்பட்டது',
      in_triage: 'செவிலியர் பரிசோதனை',
      triage_completed: 'பரிசோதனை முடிந்தது',
      waiting_for_bed: 'அறைக்காக காத்திருப்பு',
      in_treatment: 'மருத்துவரிடம்',
      ready_for_discharge: 'விடுவிப்பு தயார்',
      discharged: 'வீடு திரும்பினார்',
    },
  },
  bn: {
    brandName: 'পালসফ্লো ইন্ডিয়া (PulseFlow)',
    hospitalName: 'ইন্দ্রপ্রস্থ কেয়ার হাসপাতাল · নয়াদিল্লি',
    accreditation: 'NABH ও ABDM স্বীকৃত',
    emergencyNumber: '108 / 112',
    elderModeLabel: 'প্রবীণ নাগরিক মোড (60+)',
    elderModeHint: 'বড় অক্ষর ও ভয়েস সহায়তা',
    readAloud: 'শুনুন (ভয়েস)',
    publicLobbyTitle: 'জরুরি ও অপেক্ষার সারি বোর্ড',
    publicLobbySubtitle: 'লাইভ টোকেন নম্বর এবং অপেক্ষার সময় — লগইন ছাড়াই দেখুন।',
    trackTicketTitle: 'আমার টোকেন খুঁজুন',
    trackTicketSubtitle: 'আপনার টোকেন নম্বর লিখুন (যেমন PT-5120)।',
    trackBtn: 'টোকেন দেখুন',
    liveWaitTimes: 'বিভাগীয় অপেক্ষার সময়',
    liveWaitSubtitle: 'জরুরি এবং ট্রমা বিভাগের তাৎক্ষণিক তথ্য',
    nowServing: 'এখন ডাকা হচ্ছে',
    waitingQueue: 'অপেক্ষমাণ সারি',
    tokenCol: 'টোকেন নং',
    stageCol: 'চিকিৎসার ধাপ',
    waitCol: 'আনুমানিক সময়',
    queuePos: 'সারিতে অবস্থান',
    aheadOfYou: 'সামনে রোগী',
    minutes: 'মিনিট',
    emergencyWarningTitle: 'জরুরি সাহায্য নিন (108 / 112)',
    emergencyWarningDesc: 'বুকে ব্যথা বা শ্বাসকষ্ট হলে অবিলম্বে নার্সকে জানান।',
    selfCheckIn: 'সেল্ফ চেক-ইন',
    seniorAssistance: 'প্রবীণ নাগরিক সহায়তা (60+)',
    seniorAssistanceDesc: 'রিসেপশন কাউন্টার ১-এ হুইলচেয়ার ও অগ্রাধিকার সহায়তা রয়েছে।',
    abhaOptional: 'আভা হেলথ আইডি (ABHA)',
    navDashboard: 'ড্যাশবোর্ড',
    navQueue: 'লাইভ সারি',
    navIntake: 'নিবন্ধন ও ট্রায়াজ',
    navBays: 'বেড ও কক্ষ',
    navAnalytics: 'বিশ্লেষণ',
    navDisplay: 'লবি বোর্ড',
    navAudit: 'অডিট লগ',
    navPatientPortal: 'আমার চিকিৎসা',
    statusLabels: {
      checked_in: 'নিবন্ধিত · সারিতে',
      in_triage: 'নার্স পরীক্ষা চলছে',
      triage_completed: 'প্রাথমিক পরীক্ষা সম্পন্ন',
      waiting_for_bed: 'কক্ষের অপেক্ষায়',
      in_treatment: 'ডাক্তারের কাছে',
      ready_for_discharge: 'ছুটির প্রস্তুতি',
      discharged: 'ছুটি হয়েছে',
    },
  },
};

const LanguageContext = createContext({
  language: 'en',
  setLanguage: () => {},
  elderMode: false,
  setElderMode: () => {},
  toggleElderMode: () => {},
  t: TRANSLATIONS.en,
  copy: EN_COPY,
  speakText: () => {},
});

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    if (typeof window === 'undefined') return 'en';
    const stored = localStorage.getItem('pulseflow-lang');
    return TRANSLATIONS[stored] ? stored : 'en';
  });

  const [elderMode, setElderMode] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('pulseflow-elder-mode') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('pulseflow-lang', language);
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    localStorage.setItem('pulseflow-elder-mode', String(elderMode));
    if (elderMode) {
      document.documentElement.classList.add('elder-mode');
    } else {
      document.documentElement.classList.remove('elder-mode');
    }
  }, [elderMode]);

  const toggleElderMode = useCallback(() => {
    setElderMode((prev) => !prev);
  }, []);

  const speakText = useCallback(
    (text) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === language);
        utterance.lang = langMeta?.ttsLang || 'en-IN';
        utterance.rate = elderMode ? 0.85 : 0.95;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Ignore TTS failure when browser speech engine is unavailable
      }
    },
    [language, elderMode]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        elderMode,
        setElderMode,
        toggleElderMode,
        t: TRANSLATIONS[language] || TRANSLATIONS.en,
        copy: COPY_BY_LANG[language] || EN_COPY,
        speakText,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
