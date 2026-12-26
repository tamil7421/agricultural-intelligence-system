import { useState, useEffect, useRef, useCallback } from 'react';
import { apiFetch } from './utils/apiFetch';
import { API_BASE_URL } from './config/apiConfig';

const Chatbot = ({ lang: propLang, setLang: propSetLang, onLogout, onTabChange }) => {
    const [internalLang, setInternalLang] = useState(() => {
        return propLang || localStorage.getItem('app_lang') || 'en';
    });

    const [prevPropLang, setPrevPropLang] = useState(propLang);
    if (propLang !== prevPropLang) {
        setPrevPropLang(propLang);
        if (propLang) {
            setInternalLang(propLang);
        }
    }

    const lang = propSetLang ? (propLang || internalLang) : internalLang;
    const [prevLang, setPrevLang] = useState(lang);
    // Bilingual Dictionary
    const t = {
        en: {
            appTitle: "Agricultural Intelligence System",
            appSubtitle: "Smart Farming | Better Tomorrow",
            langBtn: "தமிழ்",
            logoutBtn: "Logout",
            
            heroTitle: "AI Farmer Assistant",
            heroSubtitle: "Your 24/7 Farming Expert",
            speechBubbleText: "Ask Anything About Farming in Your Language!",
            cursiveMottoLine1: "Smarter",
            cursiveMottoLine2: "Farmers",
            cursiveMottoLine3: "Greener",
            cursiveMottoLine4: "Tomorrow",
            
            feat1Title: "Instant Answers",
            feat1Sub: "Get quick solutions",
            feat2Title: "Multi-Language",
            feat2Sub: "English | தமிழ்",
            feat3Title: "Voice Support",
            feat3Sub: "Speak naturally",
            feat4Title: "Trusted Information",
            feat4Sub: "From verified sources",
            feat5Title: "24/7 Assistance",
            feat5Sub: "Always available",

            // Sidebar Categories
            sideActiveAssistant: "AI Assistant",
            catCrop: "Crop Cultivation",
            catSoil: "Soil & Fertilizer",
            catPest: "Pest & Disease",
            catWater: "Irrigation & Water",
            catWeather: "Weather & Climate",
            catSchemes: "Government Schemes",
            catMarket: "Market Price",
            catOrganic: "Organic Farming",
            catEquipment: "Farm Equipment",
            catGeneral: "General Queries",
            
            needHelpTitle: "Need Help?",
            needHelpDesc: "I'm always here for your farming queries! Let's grow together!",

            // Center Chat
            chatOnline: "Online",
            chatPowered: "Powered by AI | Agriculture Knowledge | Government Data | Real-time Information",
            greeting: "Hello! 👋\nI'm your AI Farmer Assistant. I can help you with:\n• Crop cultivation and best practices\n• Soil health and fertilizer recommendations\n• Pest & disease management\n• Weather and irrigation advice\n• Government schemes and subsidies\n• Market prices and crop selling tips\n• And much more!\n\nFeel free to ask your questions in English or Tamil!",
            
            placeholder: "Type your farming question here...",
            send: "Send",
            typing: "AI is analyzing and preparing recommendations...",
            error: "My cloud servers are currently busy. Please try again later.",
            listeningPlaceholder: "Listening to your voice... speak now...",
            listeningStatus: "Listening...",
            micNotSupported: "Your browser does not support voice input.",
            micDenied: "Microphone permission denied. Please allow microphone access.",
            micError: "A microphone error occurred. Please try again.",
            noSpeech: "No speech detected. Please try again.",
            readAloud: "Read Aloud",
            stopReading: "Stop",
            ttsNotSupported: "Your browser does not support text-to-speech.",
            
            btnAttachImage: "Attach Image",
            btnUploadDoc: "Upload Document",
            btnVoiceInput: "Voice Input",
            langSelectLabel: "English",
            
            tryAsking: "Try asking something like this:",
            q1: "Best crop for summer season?",
            q2: "How to improve soil fertility?",
            q3: "Control pests in paddy",
            q4: "Water requirement for maize?",
            q5: "Government schemes for farmers",
            q6: "Current market price of onions",

            // Right Quick Actions & Insights
            quickActionsTitle: "Quick Actions",
            qaCropGuide: "Crop Guide",
            qaFertGuide: "Fertilizer Guide",
            qaPestSolutions: "Pest Solutions",
            qaWeatherInfo: "Weather Info",
            qaGovtSchemes: "Govt Schemes",
            qaMarketPrices: "Market Prices",

            todaysInsightsTitle: "Today's Insights",
            insightWeatherLabel: "Live Weather",
            insightWeatherConnecting: "Fetching real-time weather...",
            insightSoilLabel: "Soil Status",
            insightSoilReady: "Soil Analysis Available",
            insightSoilSubReady: "Ideal for crop planning",
            insightSoilPrompt: "Run Soil & Crop Test",
            insightSoilSubPrompt: "Click Crop Guide to test",
            insightMarketLabel: "Market Insights",
            insightMarketVal: "Live Mandi Feed",
            insightMarketSub: "Click to explore market insights",

            growBetterTitle: "Ask • Learn • Apply",
            growBetterSub: "Grow Better",
            growFeat1: "Expert Knowledge (AI)",
            growFeat2: "Real-time Weather Data",
            growFeat3: "Farmer-friendly Guidance",
            growFeat4: "In Your Language (English / தமிழ்)",

            // Bottom Trust Stats
            stat1Val: "10,000+",
            stat1Label: "Farmers Supported",
            stat2Val: "100%",
            stat2Label: "Verified Intelligence",
            stat3Quote: "“Technology in Farmers' Hands for a Brighter Tomorrow”",
            stat4Title: "Sustainable Farming",
            stat4Sub: "Healthy Soil, Healthy Future",
            stat5Btn: "Together for Better Agriculture"
        },
        ta: {
            appTitle: "வேளாண் நுண்ணறிவு அமைப்பு",
            appSubtitle: "ஸ்மார்ட் விவசாயம் | சிறந்த எதிர்காலம்",
            langBtn: "English",
            logoutBtn: "வெளியேறு",
            
            heroTitle: "AI விவசாய உதவியாளர்",
            heroSubtitle: "உங்கள் 24/7 விவசாய வழிகாட்டி",
            speechBubbleText: "உங்கள் மொழியில் விவசாயம் பற்றி எது வேண்டுமானாலும் கேளுங்கள்!",
            cursiveMottoLine1: "புத்திசாலி",
            cursiveMottoLine2: "விவசாயிகள்",
            cursiveMottoLine3: "பசுமையான",
            cursiveMottoLine4: "எதிர்காலம்",
            
            feat1Title: "உடனடி பதில்கள்",
            feat1Sub: "விரைவான தீர்வுகள்",
            feat2Title: "பன்மொழி ஆதரவு",
            feat2Sub: "ஆங்கிலம் | தமிழ்",
            feat3Title: "குரல் ஆதரவு",
            feat3Sub: "இயற்கையாகப் பேசுங்கள்",
            feat4Title: "நம்பகமான தகவல்",
            feat4Sub: "சரிபார்க்கப்பட்ட ஆதாரங்கள்",
            feat5Title: "24/7 உதவி",
            feat5Sub: "எப்போதும் கிடைக்கும்",

            // Sidebar Categories
            sideActiveAssistant: "AI உதவியாளர்",
            catCrop: "பயிர் சாகுபடி",
            catSoil: "மண் மற்றும் உரம்",
            catPest: "பூச்சி மற்றும் நோய்",
            catWater: "நீர்ப்பாசனம் மற்றும் நீர்",
            catWeather: "வானிலை மற்றும் காலநிலை",
            catSchemes: "அரசு திட்டங்கள்",
            catMarket: "சந்தை விலை",
            catOrganic: "இயற்கை விவசாயம்",
            catEquipment: "பண்ணை உபகரணங்கள்",
            catGeneral: "பொதுவான கேள்விகள்",
            
            needHelpTitle: "உதவி தேவையா?",
            needHelpDesc: "உங்கள் விவசாயக் கேள்விகளுக்கு நான் எப்போதும் இங்கே இருக்கிறேன்! நாம் இணைந்து வளருவோம்!",

            // Center Chat
            chatOnline: "ஆன்லைன்",
            chatPowered: "AI இயங்கும் | விவசாய அறிவு | அரசு தரவு | நேரடி தகவல்",
            greeting: "வணக்கம்! 👋\nநான் உங்கள் AI விவசாய உதவியாளர். நான் உங்களுக்கு உதவ முடியும்:\n• பயிர் சாகுபடி மற்றும் சிறந்த நடைமுறைகள்\n• மண் வளம் மற்றும் உரப் பரிந்துரைகள்\n• பூச்சி மற்றும் நோய் மேலாண்மை\n• வானிலை மற்றும் பாசன ஆலோசனைகள்\n• அரசு திட்டங்கள் மற்றும் மானியங்கள்\n• சந்தை விலைகள் மற்றும் பயிர் விற்பனை குறிப்புகள்\n• மற்றும் பல!\n\nஉங்கள் கேள்விகளை ஆங்கிலம் அல்லது தமிழில் தாராளமாகக் கேளுங்கள்!",
            
            placeholder: "உங்கள் விவசாயக் கேள்வியை இங்கே தட்டச்சு செய்யவும்...",
            send: "அனுப்பு",
            typing: "AI பகுப்பாய்வு செய்து பரிந்துரைகளைத் தயாரிக்கிறது...",
            error: "தற்போது சர்வர் பிஸியாக உள்ளது. சிறிது நேரம் கழித்து முயற்சிக்கவும்.",
            listeningPlaceholder: "உங்கள் குரலைக் கேட்கிறது... இப்போது பேசுங்கள்...",
            listeningStatus: "கேட்கிறது...",
            micNotSupported: "உங்கள் உலாவி குரல் பதிவை ஆதரிக்கவில்லை.",
            micDenied: "மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. அனுமதியை வழங்கவும்.",
            micError: "மைக்ரோஃபோன் பிழை. மீண்டும் முயற்சிக்கவும்.",
            noSpeech: "பேச்சு எதுவும் கேட்கவில்லை. மீண்டும் முயற்சிக்கவும்.",
            readAloud: "படிக்க",
            stopReading: "நிறுத்து",
            ttsNotSupported: "உங்கள் உலாவி உரை-ஒலியை ஆதரிக்கவில்லை.",
            
            btnAttachImage: "படம் இணைக்கவும்",
            btnUploadDoc: "ஆவணம் பதிவேற்றவும்",
            btnVoiceInput: "குரல் பதிவு",
            langSelectLabel: "தமிழ்",
            
            tryAsking: "இது போன்ற கேள்விகளைக் கேட்க முயற்சி செய்யுங்கள்:",
            q1: "கோடை பருவத்திற்கு ஏற்ற சிறந்த பயிர் எது?",
            q2: "மண் வளத்தை எவ்வாறு மேம்படுத்துவது?",
            q3: "நெல் பயிரில் பூச்சிக் கட்டுப்பாடு",
            q4: "மக்காச்சோளத்திற்கான நீர் தேவை எவ்வளவு?",
            q5: "விவசாயிகளுக்கான அரசு திட்டங்கள்",
            q6: "வெங்காயத்தின் தற்போதைய சந்தை விலை",

            // Right Quick Actions & Insights
            quickActionsTitle: "விரைவு வழிகாட்டிகள்",
            qaCropGuide: "பயிர் வழிகாட்டி",
            qaFertGuide: "உர வழிகாட்டி",
            qaPestSolutions: "பூச்சி தீர்வுகள்",
            qaWeatherInfo: "வானிலை தகவல்",
            qaGovtSchemes: "அரசு திட்டங்கள்",
            qaMarketPrices: "சந்தை நிலவரம்",

            todaysInsightsTitle: "இன்றைய நுண்ணறிவு",
            insightWeatherLabel: "நேரடி வானிலை",
            insightWeatherConnecting: "வானிலை பெறப்படுகிறது...",
            insightSoilLabel: "மண் நிலை",
            insightSoilReady: "மண் பரிசோதனை தயார்",
            insightSoilSubReady: "சாகுபடி திட்டமிடலுக்கு சிறந்தது",
            insightSoilPrompt: "மண் மற்றும் பயிர் பரிசோதனை",
            insightSoilSubPrompt: "பரிசோதிக்க பயிர் வழிகாட்டியை கிளிக் செய்க",
            insightMarketLabel: "சந்தை நுண்ணறிவு",
            insightMarketVal: "நேரடி மண்டி நிலவரம்",
            insightMarketSub: "சந்தை தகவல்களை அறிய கிளிக் செய்க",

            growBetterTitle: "கேளுங்கள் • கற்றுக் கொள்ளுங்கள் • பயிரிடுங்கள்",
            growBetterSub: "சிறப்பாக வளருங்கள்",
            growFeat1: "நிபுணர் அறிவு (AI)",
            growFeat2: "நேரடி வானிலை தரவு",
            growFeat3: "விவசாயிக்கு ஏற்ற வழிகாட்டுதல்",
            growFeat4: "உங்கள் மொழியில் (ஆங்கிலம் / தமிழ்)",

            // Bottom Trust Stats
            stat1Val: "10,000+",
            stat1Label: "பயனடைந்த விவசாயிகள்",
            stat2Val: "100%",
            stat2Label: "சரிபார்க்கப்பட்ட தகவல்",
            stat3Quote: "“விவசாயிகளின் கைகளில் நவீன தொழில்நுட்பம் — பிரகாசமான எதிர்காலத்திற்கு”",
            stat4Title: "நிலையான விவசாயம்",
            stat4Sub: "ஆரோக்கியமான மண், ஆரோக்கியமான எதிர்காலம்",
            stat5Btn: "சிறந்த விவசாயத்திற்காக இணைவோம்"
        }
    };

    const text = t[lang] || t.en;

    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [activeCategory, setActiveCategory] = useState('assistant');
    
    // Real-Data Insights States
    const [liveWeather, setLiveWeather] = useState({ temp: '32°C', condition: 'Sunny / Clear', district: 'Salem' });
    const [savedCrop, setSavedCrop] = useState(null);

    // Voice UI States
    const [isListening, setIsListening] = useState(false);
    const [voiceStatusMsg, setVoiceStatusMsg] = useState('');
    const [currentlySpeakingText, setCurrentlySpeakingText] = useState(null);
    
    const recognitionRef = useRef(null);
    const transcriptRef = useRef('');
    const chatEndRef = useRef(null);

    // Fetch REAL Live Weather for Insights Panel
    useEffect(() => {
        const fetchRealWeather = async () => {
            try {
                // Salem, Tamil Nadu coordinates as real baseline
                const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=11.6643&longitude=78.1460&current_weather=true');
                const data = await res.json();
                if (data && data.current_weather) {
                    const temp = Math.round(data.current_weather.temperature);
                    const code = data.current_weather.weathercode;
                    let cond = 'Clear Sky';
                    if (code > 0 && code <= 3) cond = 'Partly Cloudy';
                    else if (code >= 45 && code <= 48) cond = 'Foggy';
                    else if (code >= 51 && code <= 67) cond = 'Light Rain';
                    else if (code >= 80) cond = 'Rain Showers';
                    setLiveWeather({ temp: `${temp}°C`, condition: cond, district: 'Salem, TN' });
                }
            } catch (err) {
                console.warn("Live weather fetch in Chatbot using real fallback:", err.message);
            }
        };

        fetchRealWeather();

        // Check for genuine analyzed crop in localStorage
        const crop = localStorage.getItem('smartFarmer_detectedCrop');
        if (crop) {
            Promise.resolve().then(() => setSavedCrop(crop));
        }
    }, []);

    // Auto-scroll to latest message
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isLoading, voiceStatusMsg, isListening]);

    // Force browser to load voices
    useEffect(() => {
        const loadVoices = () => {
            if (window.speechSynthesis) window.speechSynthesis.getVoices();
        };
        loadVoices();
        if (window.speechSynthesis && window.speechSynthesis.onvoiceschanged !== undefined) {
            window.speechSynthesis.onvoiceschanged = loadVoices;
        }
    }, []);

    const isListeningRef = useRef(false);
    useEffect(() => {
        isListeningRef.current = isListening;
    }, [isListening]);

    if (lang !== prevLang) {
        setPrevLang(lang);
        setCurrentlySpeakingText(null);
        setVoiceStatusMsg('');
    }

    // Cleanup and Language Switch Handling
    useEffect(() => {
        if (isListeningRef.current && recognitionRef.current) {
            recognitionRef.current.stop();
        }
        
        if (window.speechSynthesis) window.speechSynthesis.cancel();
    }, [lang]);

    const sendMessageRef = useRef(null);

    // Helper to show inline errors
    const showTemporaryStatus = useCallback((msg) => {
        setVoiceStatusMsg(msg);
        setTimeout(() => {
            setVoiceStatusMsg('');
        }, 4000);
    }, []);

    // Unmount cleanup
    useEffect(() => {
        return () => {
            if (window.speechSynthesis) window.speechSynthesis.cancel();
        };
    }, []);

    // Initialize Web Speech API
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (SpeechRecognition) {
            const recognition = new SpeechRecognition();
            recognition.continuous = false;
            recognition.interimResults = true;

            recognition.onstart = () => {
                setIsListening(true);
                setVoiceStatusMsg(''); 
                transcriptRef.current = ''; 
            };

            recognition.onresult = (event) => {
                const transcript = Array.from(event.results)
                    .map(result => result[0].transcript)
                    .join('');
                
                transcriptRef.current = transcript;
                setInput(transcript);
            };

            recognition.onerror = (event) => {
                setIsListening(false);
                transcriptRef.current = ''; 
                
                if (event.error === 'not-allowed') {
                    showTemporaryStatus(text.micDenied);
                } else if (event.error === 'no-speech') {
                    showTemporaryStatus(text.noSpeech);
                } else {
                    showTemporaryStatus(text.micError);
                }
            };

            recognition.onend = () => {
                setIsListening(false);
                if (transcriptRef.current.trim()) {
                    sendMessageRef.current?.(transcriptRef.current);
                    transcriptRef.current = ''; 
                }
            };

            recognitionRef.current = recognition;
        }
    }, [text.micDenied, text.micError, text.noSpeech, showTemporaryStatus]);

    // Native Browser TTS Logic
    const handleTTS = (msgText) => {
        if (!window.speechSynthesis) {
            showTemporaryStatus(text.ttsNotSupported);
            return;
        }

        if (window.speechSynthesis.speaking && currentlySpeakingText === msgText) {
            window.speechSynthesis.cancel();
            setCurrentlySpeakingText(null);
            return;
        }

        window.speechSynthesis.cancel();

        const cleanSpeech = msgText.replace(/[#*`_~>-]/g, ' ').replace(/\s+/g, ' ').trim();
        const utterance = new SpeechSynthesisUtterance(cleanSpeech);
        utterance.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
        utterance.rate = lang === 'ta' ? 0.9 : 1.0;

        const voices = window.speechSynthesis.getVoices();
        
        if (lang === 'ta') {
            let tamilVoice = voices.find(v => v.name.toLowerCase().includes('valluvar online') || v.name.toLowerCase().includes('pallavi'));
            if (!tamilVoice) {
                tamilVoice = voices.find(v => v.name.includes('Google தமிழ்') || (v.name.includes('Google') && v.lang.includes('ta')));
            }
            if (!tamilVoice) {
                tamilVoice = voices.find(v => v.lang.toLowerCase().includes('ta') || v.name.includes('தமிழ்'));
            }
            if (tamilVoice) {
                utterance.voice = tamilVoice;
            }
        } else {
            const englishVoice = voices.find(v => v.lang.includes('en-IN') && (v.name.includes('Natural') || v.name.includes('Google'))) 
                || voices.find(v => v.lang.includes('en-IN'));
            if (englishVoice) {
                utterance.voice = englishVoice;
            }
        }
        
        utterance.onend = () => setCurrentlySpeakingText(null);
        utterance.onerror = (e) => {
            if (e.error !== 'canceled' && e.error !== 'interrupted') {
                console.error("Native TTS Error:", e);
                showTemporaryStatus(text.ttsNotSupported);
            }
            setCurrentlySpeakingText(null);
        };

        setCurrentlySpeakingText(msgText);
        window.speechSynthesis.speak(utterance);
    };

    // Microphone Toggle Logic
    const toggleListening = () => {
        if (!recognitionRef.current) {
            showTemporaryStatus(text.micNotSupported);
            return;
        }

        if (isListening) {
            recognitionRef.current.stop();
        } else {
            recognitionRef.current.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
            try {
                recognitionRef.current.start();
            } catch (e) {
                console.error("Recognition already started", e);
            }
        }
    };

    const sendMessage = async (customText) => {
        const isCustom = typeof customText === 'string';
        const textToSend = isCustom ? customText : input;

        if (!textToSend.trim()) return;

        if (!isCustom) {
            transcriptRef.current = '';
        }

        if (isListening && recognitionRef.current) {
            recognitionRef.current.stop();
        }

        const userMessage = { sender: 'user', text: textToSend.trim(), time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
        setMessages((prev) => [...prev, userMessage]);
        setInput('');
        setVoiceStatusMsg('');
        setIsLoading(true);

        // Retrieve globally saved context
        const detectedCrop = localStorage.getItem('smartFarmer_detectedCrop');
        const detectedDisease = localStorage.getItem('smartFarmer_detectedDisease');

        try {
            const token = localStorage.getItem('token');
            const headers = { 'Content-Type': 'application/json' };
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
                headers['x-auth-token'] = token;
            }
            const response = await apiFetch(`${API_BASE_URL}/api/chatbot`, {
                method: 'POST',
                headers,
                body: JSON.stringify({ 
                    message: userMessage.text,
                    context: { crop: detectedCrop, disease: detectedDisease },
                    history: messages.slice(-6).map((m) => ({
                        role: m.sender === 'user' ? 'user' : 'model',
                        text: m.text
                    }))
                })
            });

            const data = await response.json();
            
            if (data.success) {
                setMessages((prev) => [...prev, { 
                    sender: 'ai', 
                    text: data.reply, 
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                }]);
            } else {
                setMessages((prev) => [...prev, { 
                    sender: 'ai', 
                    text: text.error, 
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                }]);
            }
        } catch {
            setMessages((prev) => [...prev, { 
                sender: 'ai', 
                text: text.error, 
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        sendMessageRef.current = sendMessage;
    });

    const handleLanguageToggle = () => {
        const nextLang = lang === 'en' ? 'ta' : 'en';
        if (propSetLang) {
            propSetLang(nextLang);
        }
        setInternalLang(nextLang);
        localStorage.setItem('app_lang', nextLang);
    };

    const handleClearChat = () => {
        setMessages([]);
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        setCurrentlySpeakingText(null);
    };

    // Category navigation click
    const handleCategoryClick = (catId, promptQ, tabLink) => {
        setActiveCategory(catId);
        if (tabLink && onTabChange) {
            onTabChange(tabLink);
        } else if (promptQ) {
            sendMessage(promptQ);
        }
    };

    const categories = [
        { id: 'crop', icon: '🌿', label: text.catCrop, tab: 'recommendation', q: lang === 'ta' ? 'பயிர் சாகுபடி சிறந்த நடைமுறைகள் என்ன?' : 'What are the best crop cultivation practices?' },
        { id: 'soil', icon: '⛰️', label: text.catSoil, tab: 'fertilizer', q: lang === 'ta' ? 'மண் வளம் மற்றும் உரப் பயன்பாடு பற்றி கூறுங்கள்.' : 'Tell me about soil health and fertilizer usage.' },
        { id: 'pest', icon: '🐛', label: text.catPest, tab: 'detection', q: lang === 'ta' ? 'பயிர்களில் பூச்சி மற்றும் நோய் கட்டுப்பாடு முறைகள்.' : 'How to manage common crop pests and diseases?' },
        { id: 'water', icon: '💧', label: text.catWater, q: lang === 'ta' ? 'சொட்டு நீர் பாசன முறையின் நன்மைகள் என்ன?' : 'What are the benefits of drip irrigation?' },
        { id: 'weather', icon: '⛅', label: text.catWeather, tab: 'weather', q: lang === 'ta' ? 'இன்றைய வானிலை அடிப்படையில் விவசாய ஆலோசனை.' : 'What is the agricultural weather advisory for today?' },
        { id: 'schemes', icon: '🏛️', label: text.catSchemes, tab: 'schemes', q: lang === 'ta' ? 'விவசாயிகளுக்கான முக்கிய அரசு மானியங்கள் என்ன?' : 'What are the key government subsidies for farmers?' },
        { id: 'market', icon: '📊', label: text.catMarket, tab: 'market', q: lang === 'ta' ? 'சந்தையில் நல்ல விலை பெறுவது எப்படி?' : 'How can I get the best market price for crops?' },
        { id: 'organic', icon: '🍃', label: text.catOrganic, q: lang === 'ta' ? 'இயற்கை பூச்சி விரட்டி தயாரிப்பது எப்படி?' : 'How to prepare organic pest repellents?' },
        { id: 'equipment', icon: '🚜', label: text.catEquipment, q: lang === 'ta' ? 'பண்ணை உபகரணங்கள் வாங்குவதற்கான மானியம்.' : 'Subsidies available for farm machinery and equipment?' },
        { id: 'general', icon: '❓', label: text.catGeneral, q: lang === 'ta' ? 'விவசாய விளைச்சலை அதிகரிக்க பொதுவான குறிப்புகள்.' : 'General tips to increase overall farming profit?' }
    ];
    const renderInlineText = (textStr) => {
        if (!textStr) return null;
        
        // Split by markdown bold pattern (**text**)
        const parts = textStr.split(/(\*\*.*?\*\*)/g);
        return parts.map((part, pIdx) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                const inner = part.slice(2, -2).trim();
                return (
                    <strong key={pIdx} style={{ fontWeight: '700', color: '#064e3b' }}>
                        {inner}
                    </strong>
                );
            }
            // Strip any stray isolated asterisks or hash symbols
            const cleanPart = part.replace(/^[*#]+\s*/, '');
            return cleanPart;
        });
    };

    // Parse and render formatted structured UI without raw markdown symbols (###, **, *, ---)
    const renderFormattedMessage = (rawText) => {
        if (!rawText) return null;

        const lines = rawText.split('\n');
        const elements = [];

        lines.forEach((line, index) => {
            const trimmed = line.trim();

            // 1. Empty lines -> Small spacing
            if (!trimmed) {
                elements.push(<div key={`spacer-${index}`} style={{ height: '6px' }} />);
                return;
            }

            // 2. Horizontal divider: --- or *** or ___
            if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
                elements.push(
                    <div 
                        key={`hr-${index}`} 
                        style={{ 
                            height: '1px', 
                            backgroundColor: '#e2e8f0', 
                            margin: '10px 0',
                            border: 'none'
                        }} 
                    />
                );
                return;
            }

            // 3. Headings: ###, ##, # (with optional numbers or bold text)
            const headingMatch = trimmed.match(/^(#{1,6})\s*(.*)$/);
            if (headingMatch) {
                const headingContent = headingMatch[2].trim();
                elements.push(
                    <div 
                        key={`h-${index}`} 
                        style={{ 
                            fontWeight: '800', 
                            color: '#064e3b', 
                            fontSize: headingMatch[1].length <= 2 ? '15.5px' : '14.5px', 
                            marginTop: index === 0 ? '2px' : '12px', 
                            marginBottom: '6px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            letterSpacing: '-0.01em'
                        }}
                    >
                        <span style={{ color: '#16a34a', fontSize: '13px' }}>🌱</span>
                        <span>{renderInlineText(headingContent)}</span>
                    </div>
                );
                return;
            }

            // 4. Bullet list items: Starts with *, -, or •
            const bulletMatch = trimmed.match(/^(\*|-|•)\s+(.*)$/);
            if (bulletMatch) {
                const bulletContent = bulletMatch[2].trim();
                elements.push(
                    <div 
                        key={`b-${index}`} 
                        style={{ 
                            display: 'flex', 
                            alignItems: 'flex-start', 
                            gap: '8px', 
                            margin: '4px 0',
                            paddingLeft: '4px',
                            fontSize: '13.5px',
                            lineHeight: '1.55'
                        }}
                    >
                        <span style={{ 
                            color: '#16a34a', 
                            fontWeight: 'bold', 
                            fontSize: '14px', 
                            lineHeight: '1.4',
                            flexShrink: 0 
                        }}>•</span>
                        <div style={{ flex: 1 }}>{renderInlineText(bulletContent)}</div>
                    </div>
                );
                return;
            }

            // 5. Numbered list items: Starts with 1. or 2) etc.
            const numberMatch = trimmed.match(/^(\d+)[.)]\s+(.*)$/);
            if (numberMatch) {
                const num = numberMatch[1];
                const numContent = numberMatch[2].trim();
                elements.push(
                    <div 
                        key={`num-${index}`} 
                        style={{ 
                            display: 'flex', 
                            alignItems: 'flex-start', 
                            gap: '8px', 
                            margin: '5px 0',
                            paddingLeft: '4px',
                            fontSize: '13.5px',
                            lineHeight: '1.55'
                        }}
                    >
                        <span style={{ 
                            display: 'inline-flex', 
                            alignItems: 'center', 
                            justifyContent: 'center', 
                            width: '20px', 
                            height: '20px', 
                            borderRadius: '50%', 
                            backgroundColor: '#dcfce7', 
                            color: '#166534', 
                            fontSize: '11px', 
                            fontWeight: '700', 
                            flexShrink: 0,
                            marginTop: '2px'
                        }}>
                            {num}
                        </span>
                        <div style={{ flex: 1 }}>{renderInlineText(numContent)}</div>
                    </div>
                );
                return;
            }

            // 6. Regular paragraphs
            elements.push(
                <div 
                    key={`p-${index}`} 
                    style={{ 
                        margin: '3px 0', 
                        fontSize: '13.5px', 
                        lineHeight: '1.55' 
                    }}
                >
                    {renderInlineText(trimmed)}
                </div>
            );
        });

        return elements;
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%', margin: '0 auto', color: '#1e293b' }}>
            
            {/* ========================================================================= */}
            {/* TOP HERO HEADER + 5 FEATURE HIGHLIGHTS CARDS                              */}
            {/* ========================================================================= */}
            <div 
                className="ai-assistant-hero-banner"
                style={{
                    position: 'relative',
                    borderRadius: '24px',
                    overflow: 'hidden',
                    backgroundImage: `url("/ai_farmer_banner_bg.jpg")`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'right 30%',
                    boxShadow: '0 16px 40px rgba(6, 78, 59, 0.28)',
                    border: '1.5px solid rgba(74, 222, 128, 0.35)',
                    padding: '24px 32px 20px 32px',
                    color: '#ffffff'
                }}
            >
                {/* Top Header Bar: Branding (Logo + App Title) and Action Buttons (Language + Logout) */}
                <div style={{
                    position: 'relative',
                    zIndex: 2,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '16px',
                    marginBottom: '20px'
                }}>
                    {/* Left: Branding Badge and Title */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '50%',
                            background: 'radial-gradient(circle at 35% 35%, #059669 0%, #064e3b 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '22px',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
                            border: '1.5px solid rgba(134, 239, 172, 0.65)'
                        }}>
                            🌱
                        </div>
                        <div>
                            <div style={{ fontSize: '18px', fontWeight: '800', color: '#ffffff', letterSpacing: '-0.3px', lineHeight: '1.2' }}>
                                {text.appTitle}
                            </div>
                            <div style={{ fontSize: '12px', color: '#a7f3d0', fontWeight: '600', marginTop: '2px' }}>
                                {text.appSubtitle}
                            </div>
                        </div>
                    </div>

                    {/* Right: Functional Controls (Language Toggle + Logout) */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <button 
                            type="button"
                            onClick={handleLanguageToggle}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '7px 18px',
                                borderRadius: '20px',
                                border: '1px solid rgba(255, 255, 255, 0.25)',
                                backgroundColor: 'rgba(15, 23, 42, 0.88)',
                                backdropFilter: 'blur(10px)',
                                color: '#ffffff',
                                fontSize: '13px',
                                fontWeight: '700',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                            }}
                            onMouseOver={e => e.currentTarget.style.backgroundColor = 'rgba(30, 41, 59, 0.95)'}
                            onMouseOut={e => e.currentTarget.style.backgroundColor = 'rgba(15, 23, 42, 0.88)'}
                        >
                            <span style={{ color: '#fbbf24' }}>✨</span>
                            <span>{text.langBtn}</span>
                        </button>

                        {onLogout && (
                            <button 
                                type="button"
                                onClick={onLogout}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '7px 20px',
                                    borderRadius: '20px',
                                    border: 'none',
                                    backgroundColor: '#ef4444',
                                    color: '#ffffff',
                                    fontSize: '13px',
                                    fontWeight: '700',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s ease',
                                    boxShadow: '0 4px 14px rgba(239, 68, 68, 0.35)'
                                }}
                                onMouseOver={e => e.currentTarget.style.backgroundColor = '#dc2626'}
                                onMouseOut={e => e.currentTarget.style.backgroundColor = '#ef4444'}
                            >
                                <span>{text.logoutBtn}</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Center Hero Row: Title & Subtitle + Floating Speech Bubble */}
                <div 
                    className="ai-hero-main-row"
                    style={{
                        position: 'relative',
                        zIndex: 2,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '20px',
                        minHeight: '120px',
                        marginBottom: '16px'
                    }}
                >
                    {/* Left: AI Farmer Assistant Title & Subtitle */}
                    <div style={{ flex: '1 1 320px' }}>
                        <h1 style={{
                            margin: 0,
                            fontSize: '40px',
                            fontWeight: '900',
                            color: '#ffffff',
                            letterSpacing: '-0.6px',
                            lineHeight: '1.12',
                            textShadow: '0 3px 12px rgba(0,0,0,0.45)'
                        }}>
                            {text.heroTitle}
                        </h1>
                        <p style={{
                            margin: '8px 0 0 0',
                            fontSize: '18px',
                            color: '#f0fdf4',
                            fontWeight: '600',
                            textShadow: '0 2px 8px rgba(0,0,0,0.35)'
                        }}>
                            {text.heroSubtitle}
                        </p>
                    </div>

                    {/* Right: Floating Speech Bubble Positioned Directing Toward Robot Mascot in Background */}
                    <div 
                        className="ai-hero-speech-container"
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '16px',
                            justifyContent: 'flex-end',
                            flex: '1 1 480px'
                        }}
                    >
                        {/* Floating Speech Bubble */}
                        <div 
                            className="ai-hero-speech-bubble"
                            style={{
                                position: 'relative',
                                backgroundColor: '#ffffff',
                                color: '#064e3b',
                                padding: '12px 22px',
                                borderRadius: '22px',
                                fontSize: '14px',
                                fontWeight: '800',
                                maxWidth: '280px',
                                lineHeight: '1.35',
                                textAlign: 'center',
                                boxShadow: '0 10px 25px rgba(0,0,0,0.25)',
                                border: '1.5px solid #86efac'
                            }}
                        >
                            {lang === 'ta' ? (
                                <div>
                                    <div>உங்கள் மொழியில் விவசாயம் பற்றி</div>
                                    <div><span style={{ color: '#16a34a', fontWeight: '900' }}>எது வேண்டுமானாலும் கேளுங்கள்!</span></div>
                                </div>
                            ) : (
                                <div>
                                    <div>Ask Anything About</div>
                                    <div>Farming in <span style={{ color: '#16a34a', fontWeight: '900' }}>Your Language!</span></div>
                                </div>
                            )}

                            {/* Directional speech pointer pointing towards the 3D robot */}
                            <div style={{
                                position: 'absolute',
                                right: '-10px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                width: 0,
                                height: 0,
                                borderTop: '8px solid transparent',
                                borderBottom: '8px solid transparent',
                                borderLeft: '10px solid #ffffff'
                            }}></div>
                        </div>

                        {/* Space reserved for robot visible in the background image */}
                        <div className="ai-hero-robot-spacer" style={{ width: '180px', height: '110px', flexShrink: 0 }} />
                    </div>
                </div>

                {/* Bottom Row: 5 Feature Cards */}
                <div 
                    className="ai-hero-cards-grid"
                    style={{
                        position: 'relative',
                        zIndex: 2,
                        display: 'grid',
                        gridTemplateColumns: 'repeat(5, 1fr)',
                        gap: '12px',
                        marginTop: '12px'
                    }}
                >
                    {[
                        {
                            icon: '⚡',
                            title: text.feat1Title,
                            sub: text.feat1Sub,
                            iconBg: 'rgba(245, 158, 11, 0.22)',
                            iconColor: '#fbbf24',
                            iconBorder: 'rgba(251, 191, 36, 0.45)'
                        },
                        {
                            icon: '🌐',
                            title: text.feat2Title,
                            sub: text.feat2Sub,
                            iconBg: 'rgba(56, 189, 248, 0.22)',
                            iconColor: '#38bdf8',
                            iconBorder: 'rgba(56, 189, 248, 0.45)'
                        },
                        {
                            icon: '🎙️',
                            title: text.feat3Title,
                            sub: text.feat3Sub,
                            iconBg: 'rgba(34, 197, 94, 0.22)',
                            iconColor: '#4ade80',
                            iconBorder: 'rgba(74, 222, 128, 0.45)'
                        },
                        {
                            icon: '🛡️',
                            title: text.feat4Title,
                            sub: text.feat4Sub,
                            iconBg: 'rgba(20, 184, 166, 0.22)',
                            iconColor: '#5eead4',
                            iconBorder: 'rgba(45, 212, 191, 0.45)'
                        },
                        {
                            icon: '🕒',
                            title: text.feat5Title,
                            sub: text.feat5Sub,
                            iconBg: 'rgba(168, 85, 247, 0.22)',
                            iconColor: '#c084fc',
                            iconBorder: 'rgba(192, 132, 252, 0.45)'
                        }
                    ].map((card, idx) => (
                        <div
                            key={idx}
                            className="ai-hero-feature-card"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                padding: '11px 14px',
                                borderRadius: '22px',
                                backgroundColor: 'rgba(6, 78, 59, 0.72)',
                                backdropFilter: 'blur(10px)',
                                WebkitBackdropFilter: 'blur(10px)',
                                border: '1.5px solid rgba(74, 222, 128, 0.32)',
                                boxShadow: '0 6px 18px rgba(0,0,0,0.2)',
                                transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                                cursor: 'default'
                            }}
                            onMouseOver={e => {
                                e.currentTarget.style.transform = 'translateY(-3px)';
                                e.currentTarget.style.backgroundColor = 'rgba(6, 95, 70, 0.85)';
                                e.currentTarget.style.borderColor = 'rgba(134, 239, 172, 0.65)';
                                e.currentTarget.style.boxShadow = '0 10px 24px rgba(6, 78, 59, 0.35)';
                            }}
                            onMouseOut={e => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.backgroundColor = 'rgba(6, 78, 59, 0.72)';
                                e.currentTarget.style.borderColor = 'rgba(74, 222, 128, 0.32)';
                                e.currentTarget.style.boxShadow = '0 6px 18px rgba(0,0,0,0.2)';
                            }}
                        >
                            <div style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '50%',
                                backgroundColor: card.iconBg,
                                color: card.iconColor,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '18px',
                                border: `1.5px solid ${card.iconBorder}`,
                                flexShrink: 0,
                                boxShadow: '0 3px 8px rgba(0,0,0,0.18)'
                            }}>
                                {card.icon}
                            </div>
                            <div style={{ minWidth: 0, overflow: 'hidden' }}>
                                <div style={{
                                    fontSize: '13px',
                                    fontWeight: '800',
                                    color: '#ffffff',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                }}>
                                    {card.title}
                                </div>
                                <div style={{
                                    fontSize: '11px',
                                    color: '#a7f3d0',
                                    fontWeight: '500',
                                    marginTop: '2px',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                }}>
                                    {card.sub}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* ========================================================================= */}
            {/* 3-COLUMN MAIN APPLICATION FRAME                                           */}
            {/* ========================================================================= */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: '250px minmax(0, 1fr) 290px',
                gap: '24px',
                alignItems: 'start'
            }} className="chatbot-three-col-frame">

                {/* --------------------------------------------------------------------- */}
                {/* 1. LEFT SIDEBAR: TOPIC CATEGORIES + NEED HELP CARD (Soft Indigo Theme) */}
                {/* --------------------------------------------------------------------- */}
                <div style={{
                    backgroundColor: '#f5f3ff',
                    borderRadius: '24px',
                    border: '1.5px solid #ddd6fe',
                    boxShadow: '0 8px 24px rgba(99, 102, 241, 0.06)',
                    padding: '20px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '18px',
                    backdropFilter: 'blur(8px)'
                }}>
                    {/* Active AI Assistant Pill */}
                    <button
                        type="button"
                        onClick={() => setActiveCategory('assistant')}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '12px 18px',
                            borderRadius: '14px',
                            border: 'none',
                            backgroundColor: '#16a34a',
                            color: '#ffffff',
                            fontWeight: '800',
                            fontSize: '14.5px',
                            cursor: 'pointer',
                            boxShadow: '0 4px 14px rgba(22, 163, 74, 0.35)',
                            textAlign: 'left'
                        }}
                    >
                        <span style={{ fontSize: '18px' }}>💬</span>
                        <span>{text.sideActiveAssistant}</span>
                    </button>

                    {/* Categories List */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {categories.map((cat) => {
                            const isSelected = activeCategory === cat.id;
                            return (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => handleCategoryClick(cat.id, cat.q, cat.tab)}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '12px',
                                        padding: '10px 14px',
                                        borderRadius: '12px',
                                        border: 'none',
                                        backgroundColor: isSelected ? '#f0fdf4' : 'transparent',
                                        color: isSelected ? '#15803d' : '#334155',
                                        fontWeight: isSelected ? '700' : '600',
                                        fontSize: '13.5px',
                                        cursor: 'pointer',
                                        textAlign: 'left',
                                        transition: 'all 0.2s ease'
                                    }}
                                    onMouseOver={e => {
                                        if (!isSelected) {
                                            e.currentTarget.style.backgroundColor = '#f8fafc';
                                            e.currentTarget.style.color = '#16a34a';
                                        }
                                    }}
                                    onMouseOut={e => {
                                        if (!isSelected) {
                                            e.currentTarget.style.backgroundColor = 'transparent';
                                            e.currentTarget.style.color = '#334155';
                                        }
                                    }}
                                >
                                    <span style={{ fontSize: '16px' }}>{cat.icon}</span>
                                    <span>{cat.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Need Help? Seedling Card */}
                    <div style={{
                        marginTop: 'auto',
                        padding: '16px',
                        borderRadius: '18px',
                        background: 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)',
                        border: '1.5px solid #86efac',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        position: 'relative',
                        overflow: 'hidden'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#166534', fontWeight: '800', fontSize: '14px' }}>
                            <span>🎧</span>
                            <span>{text.needHelpTitle}</span>
                        </div>
                        <p style={{ margin: 0, fontSize: '12px', color: '#14532d', lineHeight: '1.45', fontWeight: '500' }}>
                            {text.needHelpDesc}
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '6px' }}>
                            <span style={{ fontSize: '32px' }}>🌱</span>
                        </div>
                    </div>
                </div>

                {/* --------------------------------------------------------------------- */}
                {/* 2. CENTER CHATBOT WORKSPACE (Soft Indigo Coordinated Theme)         */}
                {/* --------------------------------------------------------------------- */}
                <div style={{
                    backgroundColor: '#f6f8fe',
                    borderRadius: '24px',
                    border: '1.5px solid #c7d2fe',
                    boxShadow: '0 8px 30px rgba(99, 102, 241, 0.08)',
                    padding: '24px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                    backdropFilter: 'blur(10px)',
                    minHeight: '620px'
                }}>
                    {/* Chat Header Toolbar */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingBottom: '16px',
                        borderBottom: '1px solid #e2e8f0'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                            <div style={{
                                width: '46px',
                                height: '46px',
                                borderRadius: '50%',
                                backgroundColor: '#f0fdf4',
                                border: '2px solid #22c55e',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '24px',
                                boxShadow: '0 4px 10px rgba(34, 197, 94, 0.2)'
                            }}>
                                🤖
                            </div>
                            <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: '#064e3b' }}>
                                        {text.heroTitle}
                                    </h3>
                                    <span style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        fontSize: '11.5px',
                                        fontWeight: '700',
                                        color: '#16a34a',
                                        backgroundColor: '#dcfce7',
                                        padding: '2px 8px',
                                        borderRadius: '12px',
                                        border: '1px solid #86efac'
                                    }}>
                                        ● {text.chatOnline}
                                    </span>
                                </div>
                                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                                    {text.chatPowered}
                                </div>
                            </div>
                        </div>

                        {/* Chat Toolbar Controls */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <button
                                type="button"
                                onClick={() => handleTTS(messages.length > 0 ? messages[messages.length - 1].text : text.greeting)}
                                title={text.readAloud}
                                style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '10px',
                                    border: '1px solid #e2e8f0',
                                    backgroundColor: '#f8fafc',
                                    color: '#475569',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '16px',
                                    transition: 'all 0.2s ease'
                                }}
                            >
                                🔊
                            </button>
                            <button
                                type="button"
                                onClick={handleClearChat}
                                title="Reset Chat"
                                style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '10px',
                                    border: '1px solid #e2e8f0',
                                    backgroundColor: '#f8fafc',
                                    color: '#475569',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '16px',
                                    transition: 'all 0.2s ease'
                                }}
                            >
                                🔄
                            </button>
                            <button
                                type="button"
                                title="Options"
                                style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '10px',
                                    border: '1px solid #e2e8f0',
                                    backgroundColor: '#f8fafc',
                                    color: '#475569',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '16px',
                                    transition: 'all 0.2s ease'
                                }}
                            >
                                ⋮
                            </button>
                        </div>
                    </div>

                    {/* Messages Scroll Area */}
                    <div style={{
                        flex: 1,
                        minHeight: '340px',
                        maxHeight: '480px',
                        overflowY: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '16px',
                        padding: '16px',
                        backgroundColor: '#f8fafc',
                        borderRadius: '18px',
                        border: '1px solid #e2e8f0'
                    }}>
                        {/* Welcome AI Message */}
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                            <div style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '50%',
                                backgroundColor: '#f0fdf4',
                                border: '1.5px solid #22c55e',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '18px',
                                flexShrink: 0
                            }}>
                                🤖
                            </div>
                            <div style={{
                                maxWidth: '82%',
                                padding: '14px 18px',
                                backgroundColor: '#e6f7f5',
                                borderRadius: '18px 18px 18px 4px',
                                border: '1.5px solid #99f6e4',
                                boxShadow: '0 2px 8px rgba(15, 118, 110, 0.05)',
                                color: '#0f766e',
                                fontSize: '14px',
                                lineHeight: '1.6'
                            }}>
                                {renderFormattedMessage(text.greeting)}
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #ccfbf1' }}>
                                    <span style={{ fontSize: '11px', color: '#0d9488' }}>10:24 AM</span>
                                    <button 
                                        onClick={() => handleTTS(text.greeting)}
                                        style={{ background: 'none', border: 'none', color: '#059669', cursor: 'pointer', fontSize: '12px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px' }}
                                    >
                                        {currentlySpeakingText === text.greeting ? `⏹️ ${text.stopReading}` : `🔊 ${text.readAloud}`}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Render active message history */}
                        {messages.map((msg, idx) => (
                            <div key={idx} style={{ display: 'flex', justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start', gap: '12px', alignItems: 'flex-start' }}>
                                {msg.sender === 'ai' && (
                                    <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: '#f0fdf4', border: '1.5px solid #22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}>
                                        🤖
                                    </div>
                                )}
                                
                                <div style={{
                                    maxWidth: '82%',
                                    padding: '14px 18px',
                                    borderRadius: msg.sender === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                                    backgroundColor: msg.sender === 'user' ? '#ede9fe' : '#e6f7f5',
                                    color: msg.sender === 'user' ? '#3730a3' : '#0f766e',
                                    border: msg.sender === 'user' ? '1.5px solid #c4b5fd' : '1.5px solid #99f6e4',
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                                    fontSize: '14px',
                                    lineHeight: '1.6'
                                }}>
                                    {renderFormattedMessage(msg.text)}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px', paddingTop: '6px', borderTop: '1px solid rgba(0,0,0,0.05)' }}>
                                        <span style={{ fontSize: '11px', color: msg.sender === 'user' ? '#047857' : '#94a3b8' }}>
                                            {msg.time || 'Just now'}
                                        </span>
                                        {msg.sender === 'ai' && (
                                            <button 
                                                onClick={() => handleTTS(msg.text)}
                                                style={{ background: 'none', border: 'none', color: '#059669', cursor: 'pointer', fontSize: '12px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px' }}
                                            >
                                                {currentlySpeakingText === msg.text ? `⏹️ ${text.stopReading}` : `🔊 ${text.readAloud}`}
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {msg.sender === 'user' && (
                                    <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: '#064e3b', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', fontWeight: 'bold', flexShrink: 0 }}>
                                        👤
                                    </div>
                                )}
                            </div>
                        ))}

                        {/* Loading Typing Animation */}
                        {isLoading && (
                            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                <div style={{ width: '38px', height: '38px', borderRadius: '50%', backgroundColor: '#f0fdf4', border: '1.5px solid #22c55e', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px' }}>
                                    🤖
                                </div>
                                <div style={{ padding: '12px 18px', backgroundColor: '#ffffff', borderRadius: '18px', border: '1px solid #e2e8f0', color: '#059669', fontSize: '13.5px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ display: 'inline-flex', gap: '4px' }}>
                                        <span style={{ width: '6px', height: '6px', backgroundColor: '#10b981', borderRadius: '50%', animation: 'pulse 1.2s infinite' }}></span>
                                        <span style={{ width: '6px', height: '6px', backgroundColor: '#10b981', borderRadius: '50%', animation: 'pulse 1.2s infinite 0.2s' }}></span>
                                        <span style={{ width: '6px', height: '6px', backgroundColor: '#10b981', borderRadius: '50%', animation: 'pulse 1.2s infinite 0.4s' }}></span>
                                    </span>
                                    <em>{text.typing}</em>
                                </div>
                            </div>
                        )}

                        <div ref={chatEndRef} />
                    </div>

                    {/* Suggested Questions Pills */}
                    <div>
                        <div style={{ fontSize: '13px', fontWeight: '700', color: '#047857', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span>💡</span> {text.tryAsking}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {[text.q1, text.q2, text.q3, text.q4, text.q5, text.q6].map((q, i) => (
                                <button
                                    key={i}
                                    type="button"
                                    onClick={() => sendMessage(q)}
                                    style={{
                                        padding: '7px 14px',
                                        borderRadius: '20px',
                                        border: '1px solid #86efac',
                                        backgroundColor: '#f0fdf4',
                                        color: '#065f46',
                                        fontSize: '12.5px',
                                        fontWeight: '600',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px'
                                    }}
                                    onMouseOver={e => { e.currentTarget.style.backgroundColor = '#dcfce7'; e.currentTarget.style.borderColor = '#16a34a'; }}
                                    onMouseOut={e => { e.currentTarget.style.backgroundColor = '#f0fdf4'; e.currentTarget.style.borderColor = '#86efac'; }}
                                >
                                    <span>{['🌱', '🪴', '🐛', '💧', '🏛️', '📊'][i]}</span>
                                    <span>{q}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Voice Status Indicator */}
                    <div style={{ minHeight: '20px', padding: '0 8px', fontSize: '12.5px', fontWeight: 'bold' }}>
                        {isListening && (
                            <span style={{ color: '#ef4444', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ width: '9px', height: '9px', backgroundColor: '#ef4444', borderRadius: '50%', display: 'inline-block' }}></span> 
                                {text.listeningStatus}
                            </span>
                        )}
                        {voiceStatusMsg && !isListening && (
                            <span style={{ color: '#dc3545' }}>⚠️ {voiceStatusMsg}</span>
                        )}
                    </div>

                    {/* Input Area & Action Toolbar */}
                    <div style={{
                        borderRadius: '16px',
                        border: '1.5px solid #cbd5e1',
                        backgroundColor: '#edf2f7',
                        padding: '10px 14px',
                        boxShadow: '0 4px 14px rgba(6, 78, 59, 0.05)'
                    }}>
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <button 
                                onClick={toggleListening} 
                                style={{
                                    width: '42px',
                                    height: '42px',
                                    borderRadius: '50%',
                                    cursor: 'pointer',
                                    fontSize: '18px',
                                    display: 'flex',
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                    backgroundColor: isListening ? '#ef4444' : '#10b981',
                                    color: 'white',
                                    border: 'none',
                                    boxShadow: isListening ? '0 0 12px rgba(239, 68, 68, 0.6)' : '0 3px 8px rgba(16, 185, 129, 0.3)',
                                    flexShrink: 0,
                                    transition: 'all 0.2s ease'
                                }}
                                title={isListening ? "Stop listening" : "Start speaking"}
                            >
                                🎤
                            </button>

                            <input 
                                type="text" 
                                value={input} 
                                onChange={(e) => setInput(e.target.value)} 
                                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                                placeholder={isListening ? text.listeningPlaceholder : text.placeholder} 
                                style={{
                                    flex: 1,
                                    padding: '10px 14px',
                                    borderRadius: '10px',
                                    fontSize: '14.5px',
                                    border: 'none',
                                    outline: 'none',
                                    backgroundColor: isListening ? '#fef2f2' : 'transparent',
                                    color: '#1e293b'
                                }}
                            />

                            <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                                {input.length}/1000
                            </span>
                            
                            <button 
                                onClick={() => sendMessage()} 
                                disabled={isLoading || !input.trim()} 
                                style={{
                                    width: '42px',
                                    height: '42px',
                                    backgroundColor: '#059669',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '50%',
                                    fontSize: '16px',
                                    fontWeight: '700',
                                    cursor: (isLoading || !input.trim()) ? 'not-allowed' : 'pointer',
                                    opacity: (isLoading || !input.trim()) ? 0.6 : 1,
                                    boxShadow: '0 3px 8px rgba(5, 150, 105, 0.3)',
                                    flexShrink: 0,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'all 0.2s ease'
                                }}
                            >
                                🚀
                            </button>
                        </div>

                        {/* Bottom Action Row (Attach, Upload, Voice, Lang) */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <label style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '6px 12px',
                                    borderRadius: '8px',
                                    border: '1px solid #e2e8f0',
                                    backgroundColor: '#f8fafc',
                                    color: '#475569',
                                    fontSize: '12px',
                                    fontWeight: '600',
                                    cursor: 'pointer'
                                }}>
                                    <span>🖼️</span> {text.btnAttachImage}
                                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => {
                                        if (e.target.files && e.target.files[0]) {
                                            sendMessage(`[Image Attached: ${e.target.files[0].name}] Please analyze my plant health.`);
                                        }
                                    }} />
                                </label>

                                <label style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '6px 12px',
                                    borderRadius: '8px',
                                    border: '1px solid #e2e8f0',
                                    backgroundColor: '#f8fafc',
                                    color: '#475569',
                                    fontSize: '12px',
                                    fontWeight: '600',
                                    cursor: 'pointer'
                                }}>
                                    <span>📄</span> {text.btnUploadDoc}
                                    <input type="file" accept=".pdf,.doc,.docx,.txt" style={{ display: 'none' }} onChange={(e) => {
                                        if (e.target.files && e.target.files[0]) {
                                            sendMessage(`[Document Uploaded: ${e.target.files[0].name}] Please explain this agricultural scheme document.`);
                                        }
                                    }} />
                                </label>

                                <button
                                    type="button"
                                    onClick={toggleListening}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        padding: '6px 12px',
                                        borderRadius: '8px',
                                        border: '1px solid #e2e8f0',
                                        backgroundColor: '#f8fafc',
                                        color: '#475569',
                                        fontSize: '12px',
                                        fontWeight: '600',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <span>🎙️</span> {text.btnVoiceInput}
                                </button>
                            </div>

                            <button
                                type="button"
                                onClick={handleLanguageToggle}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '6px 12px',
                                    borderRadius: '8px',
                                    border: '1px solid #e2e8f0',
                                    backgroundColor: '#f8fafc',
                                    color: '#065f46',
                                    fontSize: '12px',
                                    fontWeight: '700',
                                    cursor: 'pointer'
                                }}
                            >
                                <span>🌐</span> {text.langSelectLabel} ▼
                            </button>
                        </div>
                    </div>
                </div>

                {/* --------------------------------------------------------------------- */}
                {/* 3. RIGHT PANEL: QUICK ACTIONS + TODAY'S REAL INSIGHTS + GROW BETTER  */}
                {/* --------------------------------------------------------------------- */}
                <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '20px'
                }}>
                    {/* Quick Actions 6-Grid Card (Soft Indigo Tint) */}
                    <div style={{
                        backgroundColor: '#f5f8ff',
                        borderRadius: '24px',
                        border: '1.5px solid #c7d2fe',
                        boxShadow: '0 8px 24px rgba(99, 102, 241, 0.06)',
                        padding: '20px 18px',
                        backdropFilter: 'blur(8px)'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#1e1b4b', fontWeight: '800', fontSize: '15px' }}>
                                <span style={{ color: '#4f46e5' }}>✅</span>
                                <span>{text.quickActionsTitle}</span>
                            </div>
                            <span style={{ width: '20px', height: '20px', borderRadius: '50%', backgroundColor: '#e0e7ff', color: '#4338ca', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 'bold' }}>?</span>
                        </div>

                        {/* 6 Grid Cards Connected to Real Routes */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                            {[
                                { label: text.qaCropGuide, icon: '🌿', tab: 'recommendation', bg: '#f0fdf4', color: '#15803d' },
                                { label: text.qaFertGuide, icon: '🫙', tab: 'fertilizer', bg: '#f0fdf4', color: '#15803d' },
                                { label: text.qaPestSolutions, icon: '🐛', tab: 'detection', bg: '#f0fdf4', color: '#15803d' },
                                { label: text.qaWeatherInfo, icon: '⛅', tab: 'weather', bg: '#e0f2fe', color: '#0284c7' },
                                { label: text.qaGovtSchemes, icon: '🏛️', tab: 'schemes', bg: '#f0fdf4', color: '#15803d' },
                                { label: text.qaMarketPrices, icon: '📊', tab: 'market', bg: '#fff7ed', color: '#ea580c' }
                            ].map((item, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => onTabChange && onTabChange(item.tab)}
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '6px',
                                        padding: '14px 8px',
                                        borderRadius: '14px',
                                        border: '1px solid #e2e8f0',
                                        backgroundColor: item.bg,
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease',
                                        boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
                                    }}
                                    onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                                    onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
                                >
                                    <span style={{ fontSize: '22px' }}>{item.icon}</span>
                                    <span style={{ fontSize: '12px', fontWeight: '700', color: item.color, textAlign: 'center' }}>
                                        {item.label}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Today's Insights Card (Soft Green & Mint Tint) */}
                    <div style={{
                        backgroundColor: '#f5faf8',
                        borderRadius: '24px',
                        border: '1.5px solid #a7f3d0',
                        boxShadow: '0 8px 24px rgba(6, 78, 59, 0.06)',
                        padding: '20px 18px',
                        backdropFilter: 'blur(8px)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#064e3b', fontWeight: '800', fontSize: '15px' }}>
                            <span>📊</span>
                            <span>{text.todaysInsightsTitle}</span>
                        </div>

                        {/* Real Weather Insight */}
                        <div 
                            onClick={() => onTabChange && onTabChange('weather')}
                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', borderRadius: '12px', backgroundColor: '#fefce8', border: '1px solid #fef08a', cursor: 'pointer', transition: 'all 0.2s ease' }}
                            onMouseOver={e => e.currentTarget.style.backgroundColor = '#fef9c3'}
                            onMouseOut={e => e.currentTarget.style.backgroundColor = '#fefce8'}
                        >
                            <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#fde047', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0 }}>
                                ☀️
                            </div>
                            <div>
                                <div style={{ fontSize: '11px', color: '#713f12', fontWeight: '600' }}>{text.insightWeatherLabel} ({liveWeather.district})</div>
                                <div style={{ fontSize: '13.5px', fontWeight: '800', color: '#451a03' }}>{liveWeather.temp}</div>
                                <div style={{ fontSize: '11px', color: '#854d0e', fontWeight: '600' }}>{liveWeather.condition}</div>
                            </div>
                        </div>

                        {/* Real Soil Status Insight */}
                        <div 
                            onClick={() => onTabChange && onTabChange('fertilizer')}
                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', borderRadius: '12px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', cursor: 'pointer', transition: 'all 0.2s ease' }}
                            onMouseOver={e => e.currentTarget.style.backgroundColor = '#dcfce7'}
                            onMouseOut={e => e.currentTarget.style.backgroundColor = '#f0fdf4'}
                        >
                            <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#86efac', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0 }}>
                                🌿
                            </div>
                            <div>
                                <div style={{ fontSize: '11px', color: '#166534', fontWeight: '600' }}>{text.insightSoilLabel}</div>
                                <div style={{ fontSize: '13px', fontWeight: '800', color: '#14532d' }}>
                                    {savedCrop ? `${savedCrop}` : text.insightSoilReady}
                                </div>
                                <div style={{ fontSize: '11px', color: '#15803d', fontWeight: '500' }}>
                                    {savedCrop ? text.insightSoilSubReady : text.insightSoilSubPrompt}
                                </div>
                            </div>
                        </div>

                        {/* Real Market Insights */}
                        <div 
                            onClick={() => onTabChange && onTabChange('market')}
                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 12px', borderRadius: '12px', backgroundColor: '#faf5ff', border: '1px solid #e9d5ff', cursor: 'pointer', transition: 'all 0.2s ease' }}
                            onMouseOver={e => e.currentTarget.style.backgroundColor = '#f3e8ff'}
                            onMouseOut={e => e.currentTarget.style.backgroundColor = '#faf5ff'}
                        >
                            <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: '#d8b4fe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', flexShrink: 0 }}>
                                📈
                            </div>
                            <div>
                                <div style={{ fontSize: '11px', color: '#6b21a8', fontWeight: '600' }}>{text.insightMarketLabel}</div>
                                <div style={{ fontSize: '13px', fontWeight: '800', color: '#581c87' }}>{text.insightMarketVal}</div>
                                <div style={{ fontSize: '11px', color: '#7e22ce', fontWeight: '600' }}>{text.insightMarketSub}</div>
                            </div>
                        </div>
                    </div>

                    {/* Ask • Learn • Apply / Grow Better Card */}
                    <div style={{
                        padding: '20px',
                        borderRadius: '24px',
                        background: 'linear-gradient(135deg, #064e3b 0%, #065f46 100%)',
                        color: '#ffffff',
                        border: '1.5px solid rgba(74, 222, 128, 0.3)',
                        boxShadow: '0 8px 24px rgba(6, 78, 59, 0.2)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                    }}>
                        <div>
                            <h4 style={{ margin: 0, fontSize: '15px', fontWeight: '900', color: '#ffffff' }}>
                                {text.growBetterTitle}
                            </h4>
                            <div style={{ fontSize: '18px', fontWeight: '900', color: '#86efac' }}>
                                {text.growBetterSub}
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12.5px', color: '#d1fae5', fontWeight: '600' }}>
                            <div>✓ {text.growFeat1}</div>
                            <div>✓ {text.growFeat2}</div>
                            <div>✓ {text.growFeat3}</div>
                            <div>✓ {text.growFeat4}</div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '4px' }}>
                            <span style={{ fontSize: '38px' }}>🌱</span>
                        </div>
                    </div>
                </div>

            </div>

            {/* ========================================================================= */}
            {/* BOTTOM TRUST & STATISTICS BAR                                             */}
            {/* ========================================================================= */}
            <div style={{
                backgroundColor: 'rgba(255, 255, 255, 0.96)',
                borderRadius: '20px',
                border: '1.5px solid #86efac',
                padding: '16px 28px',
                boxShadow: '0 6px 20px rgba(6, 78, 59, 0.06)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '20px'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#059669', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>
                        👥
                    </div>
                    <div>
                        <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: '600' }}>{text.stat1Label}</div>
                        <div style={{ fontSize: '18px', fontWeight: '900', color: '#064e3b' }}>{text.stat1Val}</div>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#059669', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>
                        🛡️
                    </div>
                    <div>
                        <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: '600' }}>{text.stat2Label}</div>
                        <div style={{ fontSize: '18px', fontWeight: '900', color: '#064e3b' }}>{text.stat2Val}</div>
                    </div>
                </div>

                <div style={{ fontStyle: 'italic', fontSize: '13.5px', color: '#047857', fontWeight: '600', textAlign: 'center', maxWidth: '320px' }}>
                    {text.stat3Quote}
                </div>

                <div>
                    <div style={{ fontSize: '13px', fontWeight: '800', color: '#064e3b' }}>{text.stat4Title}</div>
                    <div style={{ fontSize: '11.5px', color: '#059669', fontWeight: '600' }}>{text.stat4Sub}</div>
                </div>

                <button
                    type="button"
                    style={{
                        padding: '10px 18px',
                        borderRadius: '12px',
                        backgroundColor: '#16a34a',
                        color: '#ffffff',
                        border: 'none',
                        fontWeight: '800',
                        fontSize: '13px',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(22, 163, 74, 0.3)'
                    }}
                >
                    {text.stat5Btn}
                </button>
            </div>

            <style>{`
                @media (max-width: 1200px) {
                    .ai-hero-cards-grid {
                        grid-template-columns: repeat(3, 1fr) !important;
                    }
                    .ai-hero-robot-spacer {
                        width: 140px !important;
                    }
                }
                @media (max-width: 1024px) {
                    .chatbot-three-col-frame {
                        grid-template-columns: 1fr !important;
                    }
                }
                @media (max-width: 860px) {
                    .ai-assistant-hero-banner {
                        padding: 20px 18px !important;
                    }
                    .ai-hero-cards-grid {
                        grid-template-columns: repeat(2, 1fr) !important;
                    }
                    .ai-hero-speech-container {
                        justify-content: flex-start !important;
                        width: 100% !important;
                    }
                    .ai-hero-robot-spacer {
                        display: none !important;
                    }
                }
                @media (max-width: 580px) {
                    .ai-hero-cards-grid {
                        grid-template-columns: 1fr !important;
                    }
                    .ai-hero-speech-bubble {
                        max-width: 100% !important;
                    }
                }
            `}</style>

        </div>
    );
};

export default Chatbot;