// @ts-nocheck
import { useState, useRef, useEffect } from "react";

// ─── BRAND TOKENS ────────────────────────────────────────────────────────────
const G = {
  GOLD:    "#D4A017",
  BG:      "#0A0A0A",
  TILE:    "#1C1C1E",
  TILE2:   "#2C2C2E",
  WHITE:   "#F0F6FF",
  GRAY:    "#8E8E93",
  GRAY2:   "#3A3A3C",
  RED:     "#FF3B30",
  GREEN:   "#32D74B",
  BLUE:    "#0A84FF",
  PURPLE:  "#BF5AF2",
  TEAL:    "#5AC8FA",
  NAVY:    "#0D1B2A",
  SERIF:   "'Georgia', 'Times New Roman', serif",
  SANS:    "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
};

// ─── SHARED UI COMPONENTS ─────────────────────────────────────────────────────
const HQLogoSVG = ({ size = 60, showText = false }) => (
  <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap: showText ? 3 : 0 }}>
    <svg width={size} height={size * 0.95} viewBox="0 0 100 95" fill="none">
      <polyline points="8,48 50,12 92,48" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
      <line x1="68" y1="18" x2="68" y2="34" stroke="white" strokeWidth="4" strokeLinecap="round"/>
      <rect x="16" y="48" width="68" height="47" stroke="white" strokeWidth="4" fill="none" strokeLinejoin="round"/>
      <polygon points="50,56 53.5,65.5 64,65.5 55.5,71.5 58.5,81 50,75 41.5,81 44.5,71.5 36,65.5 46.5,65.5" fill={G.GOLD} stroke={G.GOLD} strokeWidth="0.5"/>
    </svg>
    {showText && <>
      <div style={{ color:"white", fontFamily:G.SERIF, fontSize:size*0.38, fontWeight:"bold", letterSpacing:"0.08em", lineHeight:1 }}>HAVEN</div>
      <div style={{ color:"white", fontFamily:G.SERIF, fontSize:size*0.19, letterSpacing:"0.28em", lineHeight:1 }}>QUEST</div>
    </>}
  </div>
);

const BackBtn = ({ onBack }) => (
  <button onClick={onBack} style={{ background:"none", border:"none", cursor:"pointer", padding:"4px", display:"flex", alignItems:"center" }}>
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={G.GOLD} strokeWidth="2.2" strokeLinecap="round"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
  </button>
);

const ScreenHeader = ({ title, onBack, right }) => (
  <div style={{ padding:"14px 16px 12px", borderBottom:`1px solid ${G.GRAY2}`, display:"flex", alignItems:"center", gap:10, background:G.BG, flexShrink:0 }}>
    {onBack && <BackBtn onBack={onBack}/>}
    <span style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:17, fontWeight:"bold", flex:1 }}>{title}</span>
    {right}
  </div>
);

const Card = ({ children, style={}, gold=false }) => (
  <div style={{ background:G.TILE, borderRadius:16, padding:"14px 16px", border:`1px solid ${gold?G.GOLD+"44":G.GRAY2}`, boxShadow:gold?`0 0 20px ${G.GOLD}11`:"none", ...style }}>
    {children}
  </div>
);

const GoldBtn = ({ children, onClick, style={} }) => (
  <button onClick={onClick} style={{ background:`linear-gradient(135deg,${G.GOLD},#B8860B)`, border:"none", borderRadius:14, padding:"13px 24px", color:"white", fontFamily:G.SERIF, fontSize:15, fontWeight:"bold", cursor:"pointer", width:"100%", ...style }}>
    {children}
  </button>
);

const Tag = ({ label, color=G.GRAY }) => (
  <span style={{ background:`${color}22`, color, borderRadius:8, padding:"3px 8px", fontSize:11, fontFamily:G.SANS }}>{label}</span>
);

const Badge = ({ text, color=G.GOLD }) => (
  <span style={{ background:`${color}22`, border:`1px solid ${color}55`, borderRadius:12, padding:"2px 10px", fontSize:11, color, fontFamily:G.SANS }}>{text}</span>
);

// ─── GOOGLE MAPS ─────────────────────────────────────────────────────────────
const MapsContext = React.createContext({ apiKey:"", setApiKey:()=>{} });

const useGoogleMaps = () => React.useContext(MapsContext);

// Loads the Maps JS SDK once into the page; resolves when ready
const loadMapsSDK = (() => {
  let promise = null;
  return (apiKey) => {
    if (!apiKey) return Promise.reject("no-key");
    if (window.google?.maps) return Promise.resolve();
    if (promise) return promise;
    promise = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
      s.async = true;
      s.onload = res;
      s.onerror = () => { promise = null; rej("load-error"); };
      document.head.appendChild(s);
    });
    return promise;
  };
})();

// Deep-link to Google Maps app / web
const openGoogleMaps = ({ origin, destination, mode="walking" }) => {
  const modeMap = { "🚶 Walk":"walking", "🚌 Bus":"transit", "🚗 Ride":"driving" };
  const travelMode = modeMap[mode] || mode;
  const dest = encodeURIComponent(destination);
  const url = origin
    ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${dest}&travelmode=${travelMode}`
    : `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=${travelMode}`;
  window.open(url, "_blank");
};

// Reusable embedded map component
const GoogleMapEmbed = ({ center, zoom=14, markers=[], height=220, directionsOrigin=null, directionsDestination=null, travelMode="WALKING", style={} }) => {
  const { apiKey } = useGoogleMaps();
  const ref = useRef(null);
  const mapRef = useRef(null);
  const [status, setStatus] = useState("loading"); // loading | ready | error | no-key

  useEffect(() => {
    if (!apiKey) { setStatus("no-key"); return; }
    setStatus("loading");
    loadMapsSDK(apiKey)
      .then(() => {
        if (!ref.current) return;
        const map = new window.google.maps.Map(ref.current, {
          center, zoom,
          disableDefaultUI: false,
          styles: DARK_MAP_STYLE,
        });
        mapRef.current = map;

        // Add markers
        markers.forEach(m => {
          const marker = new window.google.maps.Marker({
            position: m.position,
            map,
            title: m.title,
            icon: {
              path: window.google.maps.SymbolPath.CIRCLE,
              scale: 9,
              fillColor: m.color || G.GOLD,
              fillOpacity: 1,
              strokeColor: "#fff",
              strokeWeight: 2,
            },
          });
          if (m.label) {
            const info = new window.google.maps.InfoWindow({ content: `<div style="color:#000;font-size:12px;font-weight:bold;padding:4px 6px">${m.label}</div>` });
            marker.addListener("click", () => info.open(map, marker));
          }
        });

        // Draw directions if requested
        if (directionsOrigin && directionsDestination) {
          const ds = new window.google.maps.DirectionsService();
          const dr = new window.google.maps.DirectionsRenderer({
            map,
            polylineOptions: { strokeColor: G.GOLD, strokeWeight: 4 },
            suppressMarkers: false,
          });
          ds.route({
            origin: directionsOrigin,
            destination: directionsDestination,
            travelMode: window.google.maps.TravelMode[travelMode],
          }, (result, status) => {
            if (status === "OK") dr.setDirections(result);
          });
        }

        setStatus("ready");
      })
      .catch(() => setStatus("error"));

    return () => { mapRef.current = null; };
  }, [apiKey, JSON.stringify(center), JSON.stringify(markers), directionsOrigin, directionsDestination]);

  if (status === "no-key") return (
    <div style={{ height, borderRadius:16, background:`linear-gradient(160deg,#1a2a1a,#1a1a2e)`, border:`1px solid ${G.GRAY2}`, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:10, ...style }}>
      <div style={{ fontSize:32 }}>🗺️</div>
      <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:14 }}>Add API Key to Enable Maps</div>
      <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, textAlign:"center", padding:"0 20px" }}>Enter your Google Maps API key in Settings</div>
    </div>
  );

  if (status === "error") return (
    <div style={{ height, borderRadius:16, background:`${G.RED}11`, border:`1px solid ${G.RED}44`, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:8, ...style }}>
      <div style={{ fontSize:28 }}>⚠️</div>
      <div style={{ color:G.RED, fontFamily:G.SANS, fontSize:13 }}>Map failed to load</div>
      <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11 }}>Check your API key and domain restrictions</div>
    </div>
  );

  return (
    <div style={{ position:"relative", height, borderRadius:16, overflow:"hidden", border:`1px solid ${G.GRAY2}`, ...style }}>
      <div ref={ref} style={{ width:"100%", height:"100%" }}/>
      {status === "loading" && (
        <div style={{ position:"absolute", inset:0, background:`${G.BG}CC`, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
          {[0,1,2].map(i=><div key={i} style={{ width:8, height:8, borderRadius:"50%", background:G.GOLD, animation:`hqbounce 1.2s ${i*0.2}s infinite` }}/>)}
        </div>
      )}
    </div>
  );
};

// Subtle dark map style matching Haven Quest palette
const DARK_MAP_STYLE = [
  { elementType:"geometry", stylers:[{ color:"#1a1a2e" }] },
  { elementType:"labels.text.stroke", stylers:[{ color:"#0a0a0a" }] },
  { elementType:"labels.text.fill", stylers:[{ color:"#8e8e93" }] },
  { featureType:"road", elementType:"geometry", stylers:[{ color:"#2c2c2e" }] },
  { featureType:"road", elementType:"geometry.stroke", stylers:[{ color:"#3a3a3c" }] },
  { featureType:"road.highway", elementType:"geometry", stylers:[{ color:"#3a3a3c" }] },
  { featureType:"water", elementType:"geometry", stylers:[{ color:"#0d1b2a" }] },
  { featureType:"poi", stylers:[{ visibility:"off" }] },
  { featureType:"transit", elementType:"geometry", stylers:[{ color:"#2c2c2e" }] },
  { featureType:"administrative", elementType:"geometry.stroke", stylers:[{ color:"#3a3a3c" }] },
];

// City → lat/lng lookup for centering maps
const CITY_COORDS = {
  "Los Angeles": { lat:34.0522, lng:-118.2437 },
  "San Francisco": { lat:37.7749, lng:-122.4194 },
  "San Diego": { lat:32.7157, lng:-117.1611 },
  "New York": { lat:40.7128, lng:-74.0060 },
  "Chicago": { lat:41.8781, lng:-87.6298 },
  "Houston": { lat:29.7604, lng:-95.3698 },
  "San Jose": { lat:37.3382, lng:-121.8863 },
  "Oakland": { lat:37.8044, lng:-122.2712 },
  "Seattle": { lat:47.6062, lng:-122.3321 },
  "Phoenix": { lat:33.4484, lng:-112.0740 },
  "Denver": { lat:39.7392, lng:-104.9903 },
  "Portland": { lat:45.5051, lng:-122.6750 },
  "Atlanta": { lat:33.7490, lng:-84.3880 },
  "Miami": { lat:25.7617, lng:-80.1918 },
  "Detroit": { lat:42.3314, lng:-83.0458 },
};

const getCityCoords = (city) => {
  if (!city) return { lat:39.8283, lng:-98.5795 }; // US center
  const match = Object.keys(CITY_COORDS).find(k => city.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(city.toLowerCase()));
  return match ? CITY_COORDS[match] : { lat:39.8283, lng:-98.5795 };
};

// ─── MAPS SETTINGS PANEL ─────────────────────────────────────────────────────
const MapsSettingsPanel = ({ onClose }) => {
  const { apiKey, setApiKey } = useGoogleMaps();
  const [draft, setDraft] = useState(apiKey);
  const [saved, setSaved] = useState(false);
  const save = () => { setApiKey(draft.trim()); setSaved(true); setTimeout(()=>setSaved(false), 2000); };
  return (
    <div style={{ position:"fixed", inset:0, background:"#000000AA", zIndex:999, display:"flex", alignItems:"flex-end" }}>
      <div style={{ width:"100%", background:G.TILE, borderRadius:"20px 20px 0 0", padding:"20px 16px 32px", animation:"fadeInUp 0.25s ease" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
          <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:16, fontWeight:"bold" }}>🗺️ Google Maps API Key</div>
          <button onClick={onClose} style={{ background:"none", border:"none", color:G.GRAY, fontSize:20, cursor:"pointer", lineHeight:1 }}>✕</button>
        </div>
        <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, lineHeight:1.6, marginBottom:14 }}>
          Enter your Google Maps API key to enable live maps, directions, and resource location pins. Your key is stored only in this session.
        </div>
        <div style={{ background:`${G.GOLD}11`, border:`1px solid ${G.GOLD}33`, borderRadius:12, padding:"10px 12px", marginBottom:14 }}>
          <div style={{ color:G.GOLD, fontFamily:G.SANS, fontSize:11, fontWeight:"bold", marginBottom:4 }}>Required APIs to enable:</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, lineHeight:1.8 }}>
            ✓ Maps JavaScript API &nbsp;·&nbsp; ✓ Places API<br/>
            ✓ Directions API &nbsp;·&nbsp; ✓ Maps Embed API
          </div>
        </div>
        <input
          value={draft}
          onChange={e=>setDraft(e.target.value)}
          placeholder="AIza..."
          style={{ width:"100%", background:G.BG, border:`1px solid ${draft?G.GOLD:G.GRAY2}`, borderRadius:12, padding:"12px 14px", color:G.WHITE, fontFamily:"monospace", fontSize:13, outline:"none", boxSizing:"border-box", marginBottom:12 }}
        />
        <button onClick={save} style={{ width:"100%", background:draft?`linear-gradient(135deg,${G.GOLD},#B8860B)`:G.GRAY2, border:"none", borderRadius:14, padding:"13px", color:"white", fontFamily:G.SERIF, fontSize:15, fontWeight:"bold", cursor:draft?"pointer":"not-allowed" }}>
          {saved ? "✓ Saved — Maps Activating..." : "Save API Key"}
        </button>
      </div>
    </div>
  );
};

// ─── AI PROMPT ────────────────────────────────────────────────────────────────
const PARTICIPANT_PROMPT = `You are the Haven Quest AI Assistant — compassionate, knowledgeable, and location-aware. Help people experiencing homelessness find: emergency shelter, housing, food, medical care, clothing, job training, legal aid, ID recovery, mental health, and substance treatment. Always ask the person's city first if you don't know it. Tailor your resource suggestions to their specific city and region. Key national resources: 211 (local services), 988 (crisis lifeline), Crisis Text Line (text HOME to 741741), HUD housing locator, SAMHSA helpline (1-800-662-4357), American Job Centers (1-877-872-5627). Always end with a follow-up offer. Be warm, use plain language, and remain non-judgmental. If given a city context in the system data, use it proactively.`;

// ─── SPLASH / ONBOARDING ──────────────────────────────────────────────────────
const SplashScreen = ({ onDone }) => {
  const [phase, setPhase] = useState(0);
  const [userType, setUserType] = useState(null);
  const slides = [
    { icon:"🏠", title:"Find a Safe Place Tonight", body:"Instantly locate emergency shelters, transitional housing, and programs near you." },
    { icon:"🍽️", title:"Food, Clothing & Medical", body:"Connect to meal programs, free clinics, clothing banks and more — all in one place." },
    { icon:"⭐", title:"Your Journey to Stability", body:"Haven Quest walks with you every step toward permanent housing and a better future." },
  ];

  if (phase === 0) return (
    <div style={{ height:"100%", background:G.BG, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:0 }}>
      <div style={{ animation:"splashPulse 2.5s ease-in-out infinite", display:"flex", flexDirection:"column", alignItems:"center", gap:8 }}>
        <HQLogoSVG size={90}/>
        <div style={{ color:"white", fontFamily:G.SERIF, fontSize:36, fontWeight:"bold", letterSpacing:"0.1em", marginTop:8 }}>HAVEN</div>
        <div style={{ color:"white", fontFamily:G.SERIF, fontSize:18, letterSpacing:"0.35em" }}>QUEST</div>
        <div style={{ color:G.GOLD, fontFamily:G.SANS, fontSize:12, letterSpacing:"0.08em", marginTop:4, fontStyle:"italic" }}>The journey to housing starts here</div>
      </div>
      <button onClick={() => setPhase(1)} style={{ position:"absolute", bottom:60, background:"none", border:`1px solid ${G.GOLD}66`, borderRadius:24, padding:"12px 40px", color:G.GOLD, fontFamily:G.SERIF, fontSize:15, cursor:"pointer" }}>
        Get Started
      </button>
    </div>
  );

  if (phase >= 1 && phase <= 3) {
    const s = slides[phase-1];
    return (
      <div style={{ height:"100%", background:G.BG, display:"flex", flexDirection:"column" }}>
        <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"32px 28px", gap:24 }}>
          <div style={{ fontSize:72, animation:"fadeInUp 0.5s ease" }}>{s.icon}</div>
          <div style={{ color:"white", fontFamily:G.SERIF, fontSize:24, fontWeight:"bold", textAlign:"center", animation:"fadeInUp 0.5s 0.1s both", lineHeight:1.3 }}>{s.title}</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:15, textAlign:"center", lineHeight:1.7, animation:"fadeInUp 0.5s 0.2s both" }}>{s.body}</div>
        </div>
        <div style={{ display:"flex", justifyContent:"center", gap:8, paddingBottom:24 }}>
          {[1,2,3].map(i => <div key={i} style={{ width:phase===i?24:8, height:8, borderRadius:4, background:phase===i?G.GOLD:G.GRAY2, transition:"all 0.3s" }}/>)}
        </div>
        <div style={{ padding:"0 24px 40px", display:"flex", flexDirection:"column", gap:10 }}>
          <GoldBtn onClick={() => setPhase(p => p<3?p+1:4)}>{phase<3?"Next →":"Choose Your Access"}</GoldBtn>
          {phase<3 && <button onClick={() => setPhase(4)} style={{ background:"none", border:"none", color:G.GRAY, fontFamily:G.SANS, fontSize:14, cursor:"pointer" }}>Skip</button>}
        </div>
      </div>
    );
  }

  return (
    <div style={{ height:"100%", background:G.BG, display:"flex", flexDirection:"column" }}>
      <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"24px", gap:16 }}>
        <HQLogoSVG size={52} showText/>
        <div style={{ color:"white", fontFamily:G.SERIF, fontSize:20, fontWeight:"bold", marginTop:8 }}>How are you using Haven Quest?</div>
        {[
          { id:"participant", label:"I Need Help", sub:"Find shelter, food, medical care & more", icon:"🤝", color:G.GOLD },
          { id:"partner",     label:"Partner Admin", sub:"Manage participants & resources", icon:"🏢", color:G.TEAL },
          { id:"superadmin",  label:"Super Admin", sub:"Full system access", icon:"⚙️", color:G.PURPLE },
        ].map(u => (
          <button key={u.id} onClick={() => setUserType(u.id)} style={{ width:"100%", background:userType===u.id?`${u.color}22`:G.TILE, border:`1.5px solid ${userType===u.id?u.color:G.GRAY2}`, borderRadius:16, padding:"16px 18px", display:"flex", alignItems:"center", gap:14, cursor:"pointer", transition:"all 0.2s" }}>
            <span style={{ fontSize:28 }}>{u.icon}</span>
            <div style={{ textAlign:"left" }}>
              <div style={{ color:u.color, fontFamily:G.SERIF, fontSize:16, fontWeight:"bold" }}>{u.label}</div>
              <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, marginTop:2 }}>{u.sub}</div>
            </div>
          </button>
        ))}
      </div>
      <div style={{ padding:"0 24px 40px" }}>
        <GoldBtn onClick={() => userType && onDone(userType)} style={{ opacity:userType?1:0.4 }}>Continue →</GoldBtn>
      </div>
    </div>
  );
};

// ─── PARTICIPANT SCREENS ──────────────────────────────────────────────────────

const ResourcesScreen = ({ onBack, regionData }) => {
  const { apiKey } = useGoogleMaps();
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("All");
  const [view, setView] = useState("list"); // list | map
  const [selected, setSelected] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const city = regionData?.city || "your area";
  const cityCoords = getCityCoords(regionData?.city);

  const NATIONAL_FALLBACK = [
    { name:"Local Homeless Shelter", phone:"211", addr:"Call 211 for nearest location", cat:"\u{1F3E0} Shelter", tags:["Emergency","Call 211"], open:true },
    { name:"Local Food Bank", phone:"211", addr:"Call 211 for nearest location", cat:"\u{1F37D}\uFE0F Food", tags:["Free","Call 211"], open:true },
    { name:"Community Health Center", phone:"800-275-4772", addr:"findahealthcenter.hrsa.gov", cat:"\u{1F3E5} Medical", tags:["Free","Sliding Scale"], open:true },
    { name:"Salvation Army", phone:"800-728-7825", addr:"National locations \u2014 call for nearest", cat:"\u{1F455} Clothing", tags:["Free","All Sizes"], open:true },
    { name:"American Job Center", phone:"877-872-5627", addr:"careeronestop.org", cat:"\u{1F4BC} Jobs", tags:["Free","Training"], open:true },
    { name:"988 Crisis Lifeline", phone:"988", addr:"Call or text 24/7", cat:"\u{1F6A8} Emergency", tags:["Crisis","24/7"], open:true },
  ];
  const baseItems = regionData?.resources?.length
    ? regionData.resources.map(r=>({...r, open:true}))
    : NATIONAL_FALLBACK;

  const allCats = ["All", ...Array.from(new Set(baseItems.map(i=>i.cat||"\u{1F3E0} Shelter")))];
  const filtered = baseItems.filter(i =>
    (cat==="All" || i.cat===cat) &&
    (i.name.toLowerCase().includes(search.toLowerCase()) ||
     (i.tags||[]).some(t=>t.toLowerCase().includes(search.toLowerCase())))
  );

  const CAT_COLORS = { "Shelter":"#5AC8FA","Food":"#D4A017","Medical":"#32D74B","Clothing":"#BF5AF2","Jobs":"#0A84FF","Emergency":"#FF3B30" };
  const getColor = (cat) => { const k = Object.keys(CAT_COLORS).find(k => cat && cat.includes(k)); return k ? CAT_COLORS[k] : "#D4A017"; };

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", background:G.BG }}>
      {showSettings && <MapsSettingsPanel onClose={()=>setShowSettings(false)}/>}
      <ScreenHeader title="Resources" onBack={onBack} right={
        <div style={{ display:"flex", gap:6, alignItems:"center" }}>
          {regionData&&<div style={{ background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:8, padding:"2px 8px" }}><span style={{ color:G.TEAL, fontSize:10, fontFamily:G.SANS }}>\u{1F4CD} {city}</span></div>}
          <button onClick={()=>setView(v=>v==="list"?"map":"list")} style={{ background:view==="map"?`${G.GOLD}33`:G.TILE, border:`1px solid ${view==="map"?G.GOLD:G.GRAY2}`, borderRadius:8, padding:"4px 10px", cursor:"pointer" }}>
            <span style={{ color:view==="map"?G.GOLD:G.GRAY, fontSize:11, fontFamily:G.SANS }}>{view==="map"?"\u{1F4CB} List":"\u{1F5FA}\uFE0F Map"}</span>
          </button>
        </div>
      }/>
      <div style={{ padding:"10px 12px 4px" }}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="\u{1F50D}  Search resources..." style={{ width:"100%", background:G.TILE, border:`1px solid ${G.GRAY2}`, borderRadius:12, padding:"10px 14px", color:G.WHITE, fontFamily:G.SANS, fontSize:14, outline:"none", boxSizing:"border-box" }}/>
      </div>
      <div style={{ display:"flex", gap:6, padding:"6px 12px 8px", overflowX:"auto", flexShrink:0 }}>
        {allCats.map(c=><button key={c} onClick={()=>setCat(c)} style={{ background:cat===c?G.GOLD:G.TILE, border:"none", borderRadius:20, padding:"6px 12px", color:cat===c?G.BG:G.GRAY, fontFamily:G.SANS, fontSize:11, cursor:"pointer", whiteSpace:"nowrap", fontWeight:cat===c?"bold":"normal" }}>{c}</button>)}
      </div>

      {view==="map" && (
        <div style={{ flex:1, display:"flex", flexDirection:"column", padding:"0 12px 12px", gap:10, overflow:"hidden" }}>
          <GoogleMapEmbed center={getCityCoords(regionData?.city)} zoom={13} height={240}
            markers={filtered.filter(r=>r.addr&&!r.addr.includes("211")&&!r.addr.includes(".gov")).map(r=>({ position:getCityCoords(regionData?.city), title:r.name, label:r.name+(r.phone?" \u00B7 "+r.phone:""), color:getColor(r.cat) }))}
            style={{ flexShrink:0 }}
          />
          {!apiKey&&<button onClick={()=>setShowSettings(true)} style={{ background:`${G.GOLD}11`, border:`1px dashed ${G.GOLD}44`, borderRadius:12, padding:"10px", cursor:"pointer", flexShrink:0 }}>
            <span style={{ color:G.GOLD, fontFamily:G.SANS, fontSize:12, fontWeight:"bold" }}>\u{1F5FA}\uFE0F Add API Key to show resource locations on map \u2192</span>
          </button>}
          <div style={{ flex:1, overflowY:"auto", display:"flex", flexDirection:"column", gap:8 }}>
            {filtered.map((item,i)=>(
              <div key={i} onClick={()=>setSelected(selected?.name===item.name?null:item)}
                style={{ background:selected?.name===item.name?`${G.GOLD}22`:G.TILE, border:`1px solid ${selected?.name===item.name?G.GOLD:G.GRAY2}`, borderRadius:12, padding:"10px 14px", cursor:"pointer", display:"flex", gap:10, alignItems:"center" }}>
                <div style={{ width:10, height:10, borderRadius:"50%", background:getColor(item.cat), flexShrink:0 }}/>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ color:G.WHITE, fontFamily:G.SANS, fontSize:13, fontWeight:"bold" }}>{item.name}</div>
                  {item.addr&&<div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, marginTop:1 }}>{item.addr}</div>}
                </div>
                {item.phone&&<button onClick={e=>e.stopPropagation()} style={{ background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}44`, borderRadius:8, padding:"5px 10px", color:G.GOLD, fontSize:11, fontFamily:G.SANS, cursor:"pointer", flexShrink:0 }}>\u{1F4DE}</button>}
                <button onClick={e=>{e.stopPropagation(); openGoogleMaps({destination:(item.addr||item.name)+", "+city});}} style={{ background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:8, padding:"5px 10px", color:G.TEAL, fontSize:11, fontFamily:G.SANS, cursor:"pointer", flexShrink:0 }}>\u2197</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {view==="list" && (
        <div style={{ flex:1, overflowY:"auto", padding:"0 12px 16px", display:"flex", flexDirection:"column", gap:10 }}>
          {filtered.length===0&&<div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:14, textAlign:"center", marginTop:40 }}>No resources found.</div>}
          {filtered.map((item,i)=>(
            <Card key={i} style={{ animation:`fadeInUp 0.3s ${i*0.04}s both` }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:6 }}>
                <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:15, fontWeight:"bold", flex:1, lineHeight:1.3 }}>{item.name}</div>
                <div style={{ width:8, height:8, borderRadius:"50%", background:item.open!==false?G.GREEN:G.RED, flexShrink:0, marginTop:5, marginLeft:8 }}/>
              </div>
              {item.addr&&<div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, marginBottom:6 }}>\u{1F4CD} {item.addr}</div>}
              <div style={{ display:"flex", gap:5, flexWrap:"wrap", marginBottom:8 }}>
                {(item.tags||[]).map((t,j)=><Tag key={j} label={t} color={G.TEAL}/>)}
              </div>
              <div style={{ display:"flex", gap:8 }}>
                {item.phone&&<button style={{ flex:1, background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}44`, borderRadius:10, padding:"8px", color:G.GOLD, fontFamily:G.SANS, fontSize:12, cursor:"pointer" }}>\u{1F4DE} {item.phone}</button>}
                <button onClick={()=>openGoogleMaps({destination:(item.addr||item.name)+", "+city})} style={{ flex:1, background:`${G.BLUE}22`, border:`1px solid ${G.BLUE}44`, borderRadius:10, padding:"8px", color:G.TEAL, fontFamily:G.SANS, fontSize:12, cursor:"pointer" }}>\u{1F5FA}\uFE0F Directions \u2197</button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};


const MedicalScreen = ({ onBack, regionData }) => {
  const [tab, setTab] = useState("Find Care");
  const tabs = ["Find Care","Mental Health","Prescriptions","Urgent"];
  const city = regionData?.city || "your area";

  // Pull medical resources from regionData, fallback to national health center locator
  const clinics = regionData?.resources?.filter(r=>r.cat==="🏥 Medical").length
    ? regionData.resources.filter(r=>r.cat==="🏥 Medical").map(r=>({ name:r.name, type:r.tags?.[0]||"Clinic", phone:r.phone, addr:r.addr, dist:"", free:r.tags?.includes("Free")||r.tags?.includes("Sliding Scale"), appt:true }))
    : [
        { name:"Community Health Center (nearest)", type:"Primary Care", phone:"800-275-4772", addr:"findahealthcenter.hrsa.gov", dist:"", free:true, appt:true },
        { name:"Local Emergency Room", type:"Emergency Room", phone:"911", addr:"Call 911 for emergencies", dist:"", free:false, appt:false },
        { name:"Planned Parenthood", type:"Reproductive Health", phone:"1-800-230-7526", addr:"plannedparenthood.org", dist:"", free:false, appt:true },
      ];

  const mental = [
    { name:"988 Suicide & Crisis Lifeline", phone:"988", note:"Call or text, 24/7, free, all languages" },
    { name:"Crisis Text Line", phone:"Text HOME to 741741", note:"24/7 text-based crisis support" },
    { name:"SAMHSA Helpline", phone:"1-800-662-4357", note:"Substance use & mental health, free, 24/7" },
    { name:"NAMI Helpline", phone:"1-800-950-6264", note:"National mental health info & referral" },
  ];

  const prescriptions = [
    { name:"GoodRx", note:"Free app — lowest drug prices near you", icon:"💊" },
    { name:"NeedyMeds", note:"Prescription assistance programs nationwide", icon:"🏥" },
    { name:"RxAssist", note:"Patient assistance programs from manufacturers", icon:"🏛️" },
  ];

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", background:G.BG }}>
      <ScreenHeader title="Medical" onBack={onBack} right={
        <div style={{ display:"flex", gap:6, alignItems:"center" }}>
          {regionData && <div style={{ background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:8, padding:"2px 8px" }}><span style={{ color:G.TEAL, fontSize:10, fontFamily:G.SANS }}>📍 {city}</span></div>}
          <Badge text="Free Options" color={G.GREEN}/>
        </div>
      }/>
      <div style={{ display:"flex", gap:0, padding:"8px 12px 0", overflowX:"auto", flexShrink:0 }}>
        {tabs.map(t => <button key={t} onClick={()=>setTab(t)} style={{ background:"none", border:"none", borderBottom:`2px solid ${tab===t?G.GOLD:"transparent"}`, padding:"8px 10px", color:tab===t?G.GOLD:G.GRAY, fontFamily:G.SANS, fontSize:12, cursor:"pointer", whiteSpace:"nowrap" }}>{t}</button>)}
      </div>
      <div style={{ flex:1, overflowY:"auto", padding:"12px", display:"flex", flexDirection:"column", gap:10 }}>
        {tab==="Find Care" && clinics.map((c,i) => <Card key={i}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
            <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:14, fontWeight:"bold", flex:1, lineHeight:1.3 }}>{c.name}</div>
            {c.free && <Badge text="FREE" color={G.GREEN}/>}
          </div>
          <div style={{ color:G.GRAY, fontSize:12, fontFamily:G.SANS, marginBottom:c.addr?4:8 }}>{c.type}{c.dist ? ` · ${c.dist}` : ""}</div>
          {c.addr && <div style={{ color:G.GRAY, fontSize:11, fontFamily:G.SANS, marginBottom:8 }}>📍 {c.addr}</div>}
          <div style={{ display:"flex", gap:8 }}>
            {c.phone && <button style={{ flex:1, background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}44`, borderRadius:10, padding:"8px", color:G.GOLD, fontSize:12, fontFamily:G.SANS, cursor:"pointer" }}>📞 {c.phone}</button>}
            <button style={{ flex:1, background:`${G.BLUE}22`, border:`1px solid ${G.BLUE}44`, borderRadius:10, padding:"8px", color:G.TEAL, fontSize:12, fontFamily:G.SANS, cursor:"pointer" }}>📍 Directions</button>
            {c.appt && <button style={{ flex:1, background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}44`, borderRadius:10, padding:"8px", color:G.GOLD, fontSize:12, fontFamily:G.SANS, cursor:"pointer" }}>📅 Book</button>}
          </div>
        </Card>)}
        {tab==="Mental Health" && <>
          <Card gold><div style={{ color:G.GOLD, fontFamily:G.SERIF, fontSize:14, fontWeight:"bold", marginBottom:4 }}>You are not alone.</div><div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, lineHeight:1.6 }}>All services below are free and confidential. Available anywhere in the US.</div></Card>
          {mental.map((m,i) => <Card key={i}><div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:14, fontWeight:"bold", marginBottom:3 }}>{m.name}</div><div style={{ color:G.GOLD, fontFamily:G.SANS, fontSize:14, marginBottom:4 }}>{m.phone}</div><div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12 }}>{m.note}</div></Card>)}
        </>}
        {tab==="Prescriptions" && prescriptions.map((p,i) => <Card key={i}><div style={{ display:"flex", alignItems:"center", gap:12 }}><span style={{ fontSize:28 }}>{p.icon}</span><div><div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:14, fontWeight:"bold" }}>{p.name}</div><div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, marginTop:2 }}>{p.note}</div></div></div></Card>)}
        {tab==="Urgent" && <>
          <div style={{ background:`${G.RED}22`, border:`1px solid ${G.RED}55`, borderRadius:16, padding:"14px 16px" }}>
            <div style={{ color:G.RED, fontFamily:G.SERIF, fontSize:15, fontWeight:"bold", marginBottom:4 }}>Life-Threatening Emergency?</div>
            <div style={{ color:G.WHITE, fontFamily:G.SANS, fontSize:24, fontWeight:"bold" }}>CALL 911</div>
          </div>
          {[
            { label:"988 Crisis Lifeline", phone:"988" },
            { label:`${city} ER (call for nearest)`, phone:"911" },
            { label:"Poison Control", phone:"1-800-222-1222" },
          ].map((u,i) => <Card key={i}><div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:14, fontWeight:"bold", marginBottom:6 }}>{u.label}</div><button style={{ background:`${G.RED}22`, border:`1px solid ${G.RED}44`, borderRadius:10, padding:"8px 16px", color:G.RED, fontSize:13, fontFamily:G.SANS, cursor:"pointer" }}>📞 {u.phone}</button></Card>)}
        </>}
      </div>
    </div>
  );
};

const ProgramsScreen = ({ onBack, regionData }) => {
  const city = regionData?.city || "your area";
  const localPrograms = regionData?.programs?.length ? regionData.programs.map(p=>({
    name:p.name, org:city, dur:"Varies", type:p.cat||"Program", desc:p.note, color:G.TEAL,
  })) : [];
  const nationalPrograms = [
    { name:"Rapid Rehousing", org:"Local CoC", dur:"3–6 months", type:"Housing", desc:"Rental assistance + case management. Call 211 to find your local program.", color:G.GOLD },
    { name:"Transitional Housing", org:"Local Partner", dur:"12–24 months", type:"Housing + Jobs", desc:"Stable housing with job training and career placement.", color:G.TEAL },
    { name:"Substance Use Recovery", org:"SAMHSA Network", dur:"30–90 days", type:"Recovery", desc:"Residential and outpatient treatment. Call 1-800-662-4357 or findtreatment.gov.", color:G.PURPLE },
    { name:"Veterans Housing", org:"VA Nationwide", dur:"Permanent", type:"Veterans", desc:"HUD-VASH vouchers and supportive services for unhoused veterans.", color:G.GREEN },
    { name:"Youth Shelter", org:"Local Org", dur:"Up to 180 days", type:"Youth", desc:"Safe housing and education for youth ages 18–24. Call 211 for local options.", color:G.BLUE },
    { name:"Domestic Violence Safety", org:"National DV Hotline", dur:"Emergency + Long-term", type:"Safety", desc:"Emergency shelter and legal advocacy. Call 1-800-799-7233 anytime.", color:G.RED },
  ];
  const programs = [...localPrograms, ...nationalPrograms];
  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", background:G.BG }}>
      <ScreenHeader title="Programs" onBack={onBack} right={regionData&&<div style={{ background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:8, padding:"2px 8px" }}><span style={{ color:G.TEAL, fontSize:10, fontFamily:G.SANS }}>📍 {city}</span></div>}/>
      <div style={{ flex:1, overflowY:"auto", padding:"12px", display:"flex", flexDirection:"column", gap:10 }}>
        <Card gold style={{ marginBottom:2 }}>
          <div style={{ color:G.GOLD, fontFamily:G.SERIF, fontSize:13, fontWeight:"bold", marginBottom:4 }}>📋 How Programs Work</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, lineHeight:1.6 }}>Programs provide structured support beyond emergency shelter — connecting you to stable housing, jobs, and long-term recovery. Ask your case worker which programs you qualify for in <strong style={{color:G.WHITE}}>{city}</strong>.</div>
        </Card>
        {programs.map((p,i) => <Card key={i} style={{ borderLeft:`3px solid ${p.color}`, animation:`fadeInUp 0.3s ${i*0.06}s both` }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:4 }}>
            <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:15, fontWeight:"bold" }}>{p.name}</div>
            <Tag label={p.type} color={p.color}/>
          </div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, marginBottom:6 }}>{p.org} · {p.dur}</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, lineHeight:1.5, marginBottom:8 }}>{p.desc}</div>
          <button style={{ background:`${p.color}22`, border:`1px solid ${p.color}44`, borderRadius:9, padding:"7px 16px", color:p.color, fontSize:12, fontFamily:G.SANS, cursor:"pointer" }}>Apply →</button>
        </Card>)}
      </div>
    </div>
  );
};

const JobTrainingScreen = ({ onBack, regionData }) => {
  const jobs = regionData?.jobTraining?.length ? regionData.jobTraining.map(j=>({
    name:j.name, type:j.note||j.cat||"Job Training", skills:[], free:true, icon:j.icon||"💼"
  })) : [
    { name:"American Job Center", type:"One-Stop Career Center", skills:["Job Search","Resume","Interview"], free:true, icon:"💼" },
    { name:"Goodwill Career Center", type:"Vocational Training", skills:["Retail","Warehouse","Admin"], free:true, icon:"🏗️" },
    { name:"Year Up", type:"IT & Business Skills", skills:["Coding","IT Support","Project Mgmt"], free:true, icon:"💻" },
    { name:"Local Community College", type:"Vocational Programs", skills:["Varies by location"], free:false, icon:"🎓" },
    { name:"Green Jobs Corps", type:"Environmental Jobs", skills:["Solar","Weatherization","Recycling"], free:true, icon:"🌱" },
  ];
  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", background:G.BG }}>
      <ScreenHeader title="Job Training" onBack={onBack} right={regionData&&<div style={{ background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:8, padding:"2px 8px" }}><span style={{ color:G.TEAL, fontSize:10, fontFamily:G.SANS }}>📍 {regionData.city}</span></div>}/>
      <div style={{ flex:1, overflowY:"auto", padding:"12px", display:"flex", flexDirection:"column", gap:10 }}>
        <Card gold>
          <div style={{ color:G.GOLD, fontFamily:G.SERIF, fontSize:13, fontWeight:"bold", marginBottom:4 }}>⭐ Your Path to Employment</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, lineHeight:1.6 }}>All programs offer free or reduced-cost training. Many include stipends, bus passes, and job placement support.</div>
        </Card>
        {jobs.map((j,i) => <Card key={i} style={{ animation:`fadeInUp 0.3s ${i*0.05}s both` }}>
          <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:8 }}>
            <span style={{ fontSize:30 }}>{j.icon}</span>
            <div style={{ flex:1 }}>
              <div style={{ display:"flex", justifyContent:"space-between" }}>
                <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:14, fontWeight:"bold" }}>{j.name}</div>
                {j.free && <Badge text="FREE" color={G.GREEN}/>}
              </div>
              <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, marginTop:2 }}>{j.type}</div>
            </div>
          </div>
          <div style={{ display:"flex", gap:5, flexWrap:"wrap", marginBottom:8 }}>
            {j.skills.map((s,k) => <Tag key={k} label={s} color={G.TEAL}/>)}
          </div>
          <button style={{ width:"100%", background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}44`, borderRadius:10, padding:"9px", color:G.GOLD, fontFamily:G.SANS, fontSize:13, cursor:"pointer" }}>Learn More & Apply</button>
        </Card>)}
      </div>
    </div>
  );
};

const WeatherScreen = ({ onBack, regionData }) => {
  const city = regionData?.city || "Your Area";
  const forecast = [
    { day:"Today", icon:"☀️", hi:72, lo:55, cond:"Sunny — Good day to visit resources" },
    { day:"Tue",   icon:"⛅", hi:68, lo:52, cond:"Partly cloudy" },
    { day:"Wed",   icon:"🌧️", hi:61, lo:49, cond:"Rain — seek indoor shelter" },
    { day:"Thu",   icon:"🌧️", hi:59, lo:48, cond:"Continued rain — warming centers open" },
    { day:"Fri",   icon:"☀️", hi:70, lo:53, cond:"Clearing up" },
    { day:"Sat",   icon:"☀️", hi:74, lo:55, cond:"Beautiful weekend" },
    { day:"Sun",   icon:"⛅", hi:69, lo:53, cond:"Partly cloudy" },
  ];
  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", background:G.BG }}>
      <ScreenHeader title="Weather" onBack={onBack}/>
      <div style={{ background:`linear-gradient(160deg,#1a1a2e,#0f3460)`, padding:"24px 20px", textAlign:"center", flexShrink:0 }}>
        <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, marginBottom:4 }}>📍 {city}</div>
        <div style={{ fontSize:56 }}>☀️</div>
        <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:52, fontWeight:"bold" }}>72°</div>
        <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:14, marginTop:4 }}>Sunny · Feels like 70°</div>
      </div>
      <div style={{ background:`${G.BLUE}22`, border:`1px solid ${G.BLUE}44`, margin:"10px 12px", borderRadius:12, padding:"10px 14px", display:"flex", gap:10, alignItems:"center" }}>
        <span style={{ fontSize:20 }}>💧</span>
        <div style={{ color:G.TEAL, fontFamily:G.SANS, fontSize:12, lineHeight:1.5 }}><strong>Rain Wed–Thu:</strong> Warming centers open in {city}. Call 211 for locations.</div>
      </div>
      <div style={{ flex:1, overflowY:"auto", padding:"0 12px 16px" }}>
        {forecast.map((f,i) => <div key={i} style={{ display:"flex", alignItems:"center", gap:12, padding:"12px 0", borderBottom:`1px solid ${G.GRAY2}` }}>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, width:38 }}>{f.day}</div>
          <span style={{ fontSize:22, width:32, textAlign:"center" }}>{f.icon}</span>
          <div style={{ flex:1, color:G.GRAY, fontFamily:G.SANS, fontSize:12 }}>{f.cond}</div>
          <div style={{ color:G.WHITE, fontFamily:G.SANS, fontSize:13 }}>{f.lo}°–<strong>{f.hi}°</strong></div>
        </div>)}
      </div>
    </div>
  );
};

const DirectionsScreen = ({ onBack, regionData }) => {
  const { apiKey } = useGoogleMaps();
  const [dest, setDest] = useState("");
  const [destAddr, setDestAddr] = useState("");
  const [mode, setMode] = useState("🚶 Walk");
  const [showMap, setShowMap] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const city = regionData?.city || "your area";
  const cityCoords = getCityCoords(regionData?.city);

  const travelModeMap = { "🚶 Walk":"WALKING", "🚌 Bus":"TRANSIT", "🚗 Ride":"DRIVING" };

  // Build quick destinations from regionData resources
  const quick = regionData?.resources?.length
    ? [
        ...regionData.resources.filter(r=>r.cat==="🏠 Shelter").slice(0,2).map(r=>({ label:r.name, addr:r.addr||r.name+", "+city })),
        ...regionData.resources.filter(r=>r.cat==="🍽️ Food").slice(0,1).map(r=>({ label:r.name, addr:r.addr||r.name+", "+city })),
        ...regionData.resources.filter(r=>r.cat==="🏥 Medical").slice(0,1).map(r=>({ label:r.name, addr:r.addr||r.name+", "+city })),
        ...(regionData.jobTraining||[]).slice(0,1).map(r=>({ label:r.name, addr:(r.note&&r.note.match(/\d/)?r.note:r.name)+", "+city })),
      ]
    : [
        { label:"Nearest Shelter", addr:`homeless shelter near ${city}` },
        { label:"Nearest Food Bank", addr:`food bank near ${city}` },
        { label:"Community Health Center", addr:`community health center near ${city}` },
        { label:"American Job Center", addr:`american job center near ${city}` },
      ];

  const handleSelect = (q) => { setDest(q.label); setDestAddr(q.addr); setShowMap(true); };
  const handleSearch = () => { if (dest.trim()) { setDestAddr(dest+", "+city); setShowMap(true); } };
  const handleOpenInMaps = () => openGoogleMaps({ destination: destAddr||dest+", "+city, mode });

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", background:G.BG }}>
      {showSettings && <MapsSettingsPanel onClose={()=>setShowSettings(false)}/>}
      <ScreenHeader title="Directions" onBack={onBack} right={
        <div style={{ display:"flex", gap:6, alignItems:"center" }}>
          {regionData&&<div style={{ background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:8, padding:"2px 8px" }}><span style={{ color:G.TEAL, fontSize:10, fontFamily:G.SANS }}>📍 {city}</span></div>}
          <button onClick={()=>setShowSettings(true)} style={{ background:apiKey?`${G.GREEN}22`:`${G.GOLD}22`, border:`1px solid ${apiKey?G.GREEN:G.GOLD}44`, borderRadius:8, padding:"3px 8px", cursor:"pointer" }}>
            <span style={{ color:apiKey?G.GREEN:G.GOLD, fontSize:10, fontFamily:G.SANS }}>{apiKey?"🗺️ Maps On":"🗺️ Setup"}</span>
          </button>
        </div>
      }/>

      {/* Search + mode */}
      <div style={{ padding:"12px 12px 8px", flexShrink:0 }}>
        <div style={{ display:"flex", gap:8, marginBottom:8 }}>
          <input value={dest} onChange={e=>setDest(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleSearch()} placeholder="🔍  Where do you need to go?" style={{ flex:1, background:G.TILE, border:`1px solid ${G.GRAY2}`, borderRadius:12, padding:"11px 14px", color:G.WHITE, fontFamily:G.SANS, fontSize:14, outline:"none" }}/>
          <button onClick={handleSearch} style={{ background:`linear-gradient(135deg,${G.GOLD},#B8860B)`, border:"none", borderRadius:12, padding:"0 16px", color:"white", fontFamily:G.SANS, fontSize:13, fontWeight:"bold", cursor:"pointer", flexShrink:0 }}>Go</button>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          {["🚶 Walk","🚌 Bus","🚗 Ride"].map(m=><button key={m} onClick={()=>setMode(m)} style={{ flex:1, background:mode===m?G.GOLD:G.TILE, border:"none", borderRadius:10, padding:"8px", color:mode===m?G.BG:G.GRAY, fontFamily:G.SANS, fontSize:12, cursor:"pointer", fontWeight:mode===m?"bold":"normal" }}>{m}</button>)}
        </div>
      </div>

      {/* Map embed — shown once dest selected */}
      {showMap && (
        <div style={{ padding:"0 12px 8px", flexShrink:0 }}>
          <GoogleMapEmbed
            center={cityCoords}
            zoom={13}
            height={220}
            directionsOrigin={null}
            directionsDestination={destAddr||dest}
            travelMode={travelModeMap[mode]}
            style={{ borderRadius:16 }}
          />
          <div style={{ display:"flex", gap:8, marginTop:8 }}>
            <button onClick={handleOpenInMaps} style={{ flex:1, background:`linear-gradient(135deg,${G.GOLD},#B8860B)`, border:"none", borderRadius:12, padding:"11px", color:"white", fontFamily:G.SERIF, fontSize:14, fontWeight:"bold", cursor:"pointer" }}>
              Open in Google Maps ↗
            </button>
            <button onClick={()=>setShowMap(false)} style={{ background:G.TILE, border:`1px solid ${G.GRAY2}`, borderRadius:12, padding:"11px 14px", color:G.GRAY, fontFamily:G.SANS, fontSize:13, cursor:"pointer" }}>✕</button>
          </div>
        </div>
      )}

      {/* Quick destinations */}
      {!showMap && (
        <div style={{ flex:1, overflowY:"auto", padding:"0 12px 16px" }}>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, letterSpacing:"0.06em", marginBottom:8 }}>COMMON DESTINATIONS — {city.toUpperCase()}</div>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {quick.map((q,i)=>(
              <button key={i} onClick={()=>handleSelect(q)} style={{ background:G.TILE, border:`1px solid ${G.GRAY2}`, borderRadius:12, padding:"12px 14px", display:"flex", justifyContent:"space-between", alignItems:"center", cursor:"pointer", textAlign:"left" }}>
                <div>
                  <div style={{ color:G.WHITE, fontFamily:G.SANS, fontSize:13, marginBottom:2 }}>📍 {q.label}</div>
                  <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11 }}>{q.addr}</div>
                </div>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={G.GOLD} strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
              </button>
            ))}
          </div>
          {!apiKey && (
            <button onClick={()=>setShowSettings(true)} style={{ width:"100%", marginTop:16, background:`${G.GOLD}11`, border:`1px dashed ${G.GOLD}44`, borderRadius:12, padding:"12px", cursor:"pointer" }}>
              <div style={{ color:G.GOLD, fontFamily:G.SANS, fontSize:12, fontWeight:"bold" }}>🗺️ Enable Live Maps</div>
              <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, marginTop:3 }}>Add your Google Maps API key to see embedded directions</div>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

const AppointmentsScreen = ({ onBack, regionData }) => {
  const { apiKey } = useGoogleMaps();
  const [showSettings, setShowSettings] = useState(false);
  const [mapAppt, setMapAppt] = useState(null);
  const today = new Date();
  const city = regionData?.city || "your area";
  const cityCoords = getCityCoords(regionData?.city);
  const org1 = regionData?.resources?.find(r=>r.cat==="🏠 Shelter")?.name || "Local Shelter";
  const org2 = regionData?.resources?.find(r=>r.cat==="🏥 Medical")?.name || "Community Health Center";
  const org3 = regionData?.jobTraining?.[0]?.name || "American Job Center";
  const addr1 = regionData?.resources?.find(r=>r.cat==="🏠 Shelter")?.addr || city;
  const addr2 = regionData?.resources?.find(r=>r.cat==="🏥 Medical")?.addr || city;
  const addr3 = regionData?.jobTraining?.[0]?.note || city;
  const appts = [
    { date:"Today, 2:00 PM",      title:"Case Worker Check-in",    loc:`${org1} — ${addr1}`,  addr:addr1,  status:"upcoming",  color:G.GOLD },
    { date:"Tomorrow, 10:00 AM",  title:org2,                       loc:addr2,                  addr:addr2,  status:"upcoming",  color:G.TEAL },
    { date:"Feb 26, 9:00 AM",     title:`${org3} Counseling`,       loc:addr3,                  addr:addr3,  status:"upcoming",  color:G.GREEN },
    { date:"Feb 20, 3:00 PM",     title:`Shelter Intake — ${org1}`, loc:addr1,                  addr:addr1,  status:"completed", color:G.GRAY },
  ];
  const days=["S","M","T","W","T","F","S"];
  const startDay=new Date(today.getFullYear(),today.getMonth(),1).getDay();
  const daysInMonth=new Date(today.getFullYear(),today.getMonth()+1,0).getDate();
  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", background:G.BG }}>
      {showSettings && <MapsSettingsPanel onClose={()=>setShowSettings(false)}/>}
      <ScreenHeader title="Appointments" onBack={onBack} right={
        <div style={{ display:"flex", gap:6, alignItems:"center" }}>
          {regionData&&<div style={{ background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:8, padding:"2px 8px" }}><span style={{ color:G.TEAL, fontSize:10, fontFamily:G.SANS }}>📍 {city}</span></div>}
          <button onClick={()=>setShowSettings(true)} style={{ background:apiKey?`${G.GREEN}22`:`${G.GOLD}22`, border:`1px solid ${apiKey?G.GREEN:G.GOLD}44`, borderRadius:8, padding:"3px 8px", cursor:"pointer" }}>
            <span style={{ color:apiKey?G.GREEN:G.GOLD, fontSize:10, fontFamily:G.SANS }}>{apiKey?"🗺️ On":"🗺️ Setup"}</span>
          </button>
          <button style={{ background:G.GOLD, border:"none", borderRadius:10, padding:"6px 12px", color:G.BG, fontFamily:G.SANS, fontSize:12, fontWeight:"bold", cursor:"pointer" }}>+ New</button>
        </div>
      }/>

      {/* Inline map when an appointment is tapped */}
      {mapAppt && (
        <div style={{ padding:"0 12px 8px", flexShrink:0 }}>
          <div style={{ color:G.GOLD, fontFamily:G.SANS, fontSize:11, fontWeight:"bold", marginBottom:6, padding:"0 2px" }}>📍 {mapAppt.title}</div>
          <GoogleMapEmbed center={cityCoords} zoom={15} height={180}
            markers={[{ position:cityCoords, title:mapAppt.title, label:mapAppt.title, color:mapAppt.color }]}
          />
          <div style={{ display:"flex", gap:8, marginTop:8 }}>
            <button onClick={()=>openGoogleMaps({destination:mapAppt.addr+", "+city})} style={{ flex:1, background:`linear-gradient(135deg,${G.GOLD},#B8860B)`, border:"none", borderRadius:10, padding:"9px", color:"white", fontFamily:G.SANS, fontSize:12, fontWeight:"bold", cursor:"pointer" }}>Open in Google Maps ↗</button>
            <button onClick={()=>setMapAppt(null)} style={{ background:G.TILE, border:`1px solid ${G.GRAY2}`, borderRadius:10, padding:"9px 14px", color:G.GRAY, fontFamily:G.SANS, fontSize:12, cursor:"pointer" }}>✕</button>
          </div>
        </div>
      )}

      {/* Calendar */}
      <div style={{ background:G.TILE, margin:"10px 12px 0", borderRadius:16, padding:"12px", flexShrink:0 }}>
        <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:14, fontWeight:"bold", textAlign:"center", marginBottom:8 }}>{today.toLocaleString("default",{month:"long"})} {today.getFullYear()}</div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:4, marginBottom:4 }}>
          {days.map(d => <div key={d} style={{ color:G.GRAY, fontSize:10, fontFamily:G.SANS, textAlign:"center" }}>{d}</div>)}
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:4 }}>
          {Array(startDay).fill(null).map((_,i)=><div key={`e${i}`}/>)}
          {Array(daysInMonth).fill(null).map((_,i)=>{
            const d=i+1; const isToday=d===today.getDate();
            return <div key={d} style={{ textAlign:"center" }}>
              <div style={{ width:26, height:26, borderRadius:"50%", background:isToday?G.GOLD:"none", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto", color:isToday?G.BG:d<today.getDate()?G.GRAY2:G.WHITE, fontFamily:G.SANS, fontSize:11, fontWeight:isToday?"bold":"normal" }}>{d}</div>
            </div>;
          })}
        </div>
      </div>

      <div style={{ flex:1, overflowY:"auto", padding:"12px", display:"flex", flexDirection:"column", gap:10 }}>
        <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, letterSpacing:"0.06em" }}>UPCOMING</div>
        {appts.filter(a=>a.status==="upcoming").map((a,i) => <Card key={i} style={{ borderLeft:`3px solid ${a.color}` }}>
          <div style={{ color:a.color, fontFamily:G.SANS, fontSize:11, marginBottom:3 }}>{a.date}</div>
          <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:14, fontWeight:"bold", marginBottom:3 }}>{a.title}</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, marginBottom:8 }}>📍 {a.loc}</div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={()=>setMapAppt(mapAppt?.title===a.title?null:a)} style={{ flex:1, background:`${G.TEAL}22`, border:`1px solid ${mapAppt?.title===a.title?G.TEAL:G.TEAL+"44"}`, borderRadius:9, padding:"6px", color:G.TEAL, fontSize:12, fontFamily:G.SANS, cursor:"pointer", fontWeight:mapAppt?.title===a.title?"bold":"normal" }}>🗺️ {mapAppt?.title===a.title?"Hide Map":"View Map"}</button>
            <button onClick={()=>openGoogleMaps({destination:a.addr+", "+city})} style={{ flex:1, background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}44`, borderRadius:9, padding:"6px", color:G.GOLD, fontSize:12, fontFamily:G.SANS, cursor:"pointer" }}>Navigate ↗</button>
            <button style={{ flex:1, background:`${G.RED}22`, border:`1px solid ${G.RED}44`, borderRadius:9, padding:"6px", color:G.RED, fontSize:12, fontFamily:G.SANS, cursor:"pointer" }}>Cancel</button>
          </div>
        </Card>)}
        <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, letterSpacing:"0.06em", marginTop:6 }}>PAST</div>
        {appts.filter(a=>a.status==="completed").map((a,i) => <Card key={i} style={{ opacity:0.6 }}>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, marginBottom:3 }}>{a.date} · Completed ✓</div>
          <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:13 }}>{a.title}</div>
        </Card>)}
      </div>
    </div>
  );
};

const AssistantScreen = ({ onBack, regionData }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const chatEndRef = useRef(null);

  // Build a region-specific system prompt from live regionData
  const buildPrompt = () => {
    if (!regionData || regionData.city === "Your Area") return PARTICIPANT_PROMPT;
    const city = regionData.city;
    const shelters = regionData.resources?.filter(r=>r.cat==="🏠 Shelter").slice(0,3).map(r=>`${r.name} (${r.phone})`).join(", ") || "";
    const food = regionData.resources?.filter(r=>r.cat==="🍽️ Food").slice(0,2).map(r=>`${r.name} (${r.phone})`).join(", ") || "";
    const medical = regionData.resources?.filter(r=>r.cat==="🏥 Medical").slice(0,2).map(r=>`${r.name} (${r.phone})`).join(", ") || "";
    const jobs = regionData.jobTraining?.slice(0,2).map(r=>`${r.name} (${r.phone||"call 211"})`).join(", ") || "";
    const emergency = regionData.emergency?.slice(0,2).map(r=>`${r.name}: ${r.phone}`).join(", ") || "211, 988";
    return `You are the Haven Quest AI Assistant for ${city}. Be compassionate, warm, and non-judgmental. Help people experiencing homelessness find immediate local resources.

LOCAL RESOURCES FOR ${city.toUpperCase()}:
• Shelter: ${shelters||"Call 211 for nearest shelter"}
• Food: ${food||"Call 211 for nearest food bank"}
• Medical: ${medical||"Call 211 for nearest clinic"}
• Job Training: ${jobs||"Call 211 for workforce services"}
• Emergency: ${emergency}

Always lead with ${city}-specific resources first. For anything not listed, direct to 211. Crisis: 988 or text HOME to 741741. End every response with a follow-up offer.`;
  };

  useEffect(()=>{ chatEndRef.current?.scrollIntoView({behavior:"smooth"}); },[messages]);
  useEffect(()=>{ initChat(); },[]);

  const initChat = async () => {
    setLoading(true);
    const systemPrompt = buildPrompt();
    const city = regionData?.city && regionData.city !== "Your Area" ? regionData.city : null;
    const greeting = city ? `Hi, I need help in ${city}.` : "Hi, I need help.";
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,system:systemPrompt,messages:[{role:"user",content:greeting}]})});
      const data = await res.json();
      const text = data.content[0]?.text || `Hello! I'm your Haven Quest assistant${city?` for ${city}`:""}. What do you need help with today?`;
      setMessages([{role:"assistant",content:text}]);
      setHistory([{role:"user",content:greeting},{role:"assistant",content:text}]);
    } catch {
      setMessages([{role:"assistant",content:`Hello! I'm your Haven Quest AI assistant${regionData?.city && regionData.city!=="Your Area"?` for ${regionData.city}`:""}. I can help you find shelter, food, medical care, and more. What do you need right now?`}]);
    }
    setLoading(false);
  };

  const send = async (txt) => {
    const text=txt||input.trim(); if(!text||loading) return;
    setInput("");
    const newHist=[...history,{role:"user",content:text}];
    setMessages(p=>[...p,{role:"user",content:text}]);
    setHistory(newHist); setLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,system:buildPrompt(),messages:newHist})});
      const data = await res.json();
      const reply = data.content[0]?.text||"I'm here. Can you tell me more?";
      setMessages(p=>[...p,{role:"assistant",content:reply}]);
      setHistory(h=>[...h,{role:"assistant",content:reply}]);
    } catch { setMessages(p=>[...p,{role:"assistant",content:"Connection issue. Call 211 for immediate help, or 911 for emergencies."}]); }
    setLoading(false);
  };

  const fmt = (text) => text.split(/(\*\*[^*]+\*\*)/).map((p,i)=>p.startsWith("**")&&p.endsWith("**")?<strong key={i} style={{color:G.GOLD}}>{p.slice(2,-2)}</strong>:p.split("\n").map((l,j,a)=><span key={`${i}-${j}`}>{l}{j<a.length-1&&<br/>}</span>));
  const QUICK=["I need shelter tonight","Where can I get food?","I need medical help","Job training near me","Mental health support","I lost my ID"];
  const city = regionData?.city && regionData.city !== "Your Area" ? regionData.city : null;

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", background:G.BG }}>
      <div style={{ padding:"14px 16px 12px", borderBottom:`1px solid ${G.GRAY2}`, display:"flex", alignItems:"center", gap:10, background:G.BG, flexShrink:0 }}>
        <BackBtn onBack={onBack}/>
        <div style={{ width:38, height:38, borderRadius:"50%", background:G.TILE, display:"flex", alignItems:"center", justifyContent:"center", border:`1px solid ${G.GOLD}44` }}><HQLogoSVG size={26}/></div>
        <div style={{ flex:1 }}>
          <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:15, fontWeight:"bold" }}>HQ Assistant</div>
          <div style={{ color:G.GREEN, fontFamily:G.SANS, fontSize:11 }}>● Online · {city ? `${city} Resources` : "Local Resources"}</div>
        </div>
        {city&&<div style={{ background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:8, padding:"2px 8px" }}><span style={{ color:G.TEAL, fontSize:10, fontFamily:G.SANS }}>📍 {city}</span></div>}
      </div>
      <div style={{ flex:1, overflowY:"auto", padding:"14px", display:"flex", flexDirection:"column", gap:12 }}>
        {messages.map((m,i)=>(
          <div key={i} style={{ display:"flex", flexDirection:m.role==="user"?"row-reverse":"row", gap:8, alignItems:"flex-end", animation:"fadeInUp 0.3s ease" }}>
            {m.role==="assistant"&&<div style={{ width:30, height:30, borderRadius:"50%", background:G.TILE, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, border:`1px solid ${G.GOLD}33` }}><HQLogoSVG size={20}/></div>}
            <div style={{ maxWidth:"78%", background:m.role==="user"?`linear-gradient(135deg,${G.GOLD}CC,#8B6010)`:G.TILE, borderRadius:m.role==="user"?"18px 18px 4px 18px":"18px 18px 18px 4px", padding:"11px 14px", fontSize:14, lineHeight:1.65, color:G.WHITE, fontFamily:G.SANS, border:m.role==="assistant"?`1px solid ${G.GRAY2}`:"none" }}>
              {fmt(m.content)}
            </div>
          </div>
        ))}
        {loading&&<div style={{ display:"flex", gap:8, alignItems:"flex-end" }}>
          <div style={{ width:30, height:30, borderRadius:"50%", background:G.TILE, display:"flex", alignItems:"center", justifyContent:"center" }}><HQLogoSVG size={20}/></div>
          <div style={{ background:G.TILE, borderRadius:"18px 18px 18px 4px", padding:"12px 16px", display:"flex", gap:5, border:`1px solid ${G.GRAY2}` }}>
            {[0,1,2].map(j=><div key={j} style={{ width:7, height:7, borderRadius:"50%", background:G.GOLD, animation:`hqbounce 1.2s ${j*0.2}s infinite` }}/>)}
          </div>
        </div>}
        <div ref={chatEndRef}/>
      </div>
      {messages.length<=2&&<div style={{ padding:"0 12px 8px", display:"flex", gap:6, flexWrap:"wrap", flexShrink:0 }}>
        {QUICK.map((q,i)=><button key={i} onClick={()=>send(q)} style={{ background:"none", border:`1px solid ${G.GOLD}44`, borderRadius:16, padding:"5px 12px", fontSize:12, color:G.GOLD, cursor:"pointer", fontFamily:G.SANS }}>{q}</button>)}
      </div>}
      <div style={{ padding:"10px 12px 14px", display:"flex", gap:10, alignItems:"center", borderTop:`1px solid ${G.GRAY2}`, flexShrink:0 }}>
        <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder={`Ask for help${city?` in ${city}`:""}...`} style={{ flex:1, background:G.TILE, border:`1px solid ${G.GRAY2}`, borderRadius:24, padding:"11px 16px", fontSize:14, color:G.WHITE, fontFamily:G.SANS, outline:"none" }}/>
        <button onClick={()=>send()} disabled={!input.trim()||loading} style={{ width:42, height:42, borderRadius:"50%", background:input.trim()&&!loading?`linear-gradient(135deg,${G.GOLD},#8B6010)`:G.GRAY2, border:"none", cursor:input.trim()&&!loading?"pointer":"not-allowed", display:"flex", alignItems:"center", justifyContent:"center" }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="white"><path d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z"/></svg>
        </button>
      </div>
    </div>
  );
};

const EmergencyScreen = ({ onBack, regionData }) => {
  const localContacts = regionData?.emergency || [];
  const contacts = [
    { label:"EMERGENCY", number:"911", sub:"Police / Fire / Medical", color:G.RED, icon:"🚨" },
    { label:"CRISIS LIFELINE", number:"988", sub:"Mental health & suicide prevention", color:"#FF6B35", icon:"🧠" },
    ...localContacts.map(c=>({ label:c.name.toUpperCase(), number:c.phone, sub:c.note, color:G.GOLD, icon:c.icon||"📋" })),
    { label:"LOCAL RESOURCES", number:"211", sub:"Social services helpline", color:G.GOLD, icon:"📋" },
    { label:"CRISIS TEXT LINE", number:"Text HOME to 741741", sub:"24/7 text support", color:G.TEAL, icon:"💬" },
    { label:"DOMESTIC VIOLENCE", number:"1-800-799-7233", sub:"National DV Hotline, 24/7", color:G.PURPLE, icon:"🛡️" },
    { label:"HAVEN QUEST", number:"800-906-8633", sub:"HQ support line", color:G.WHITE, icon:"⭐" },
  ].filter((c,i,a)=>a.findIndex(x=>x.number===c.number)===i); // dedupe
  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", background:G.BG }}>
      <div style={{ padding:"14px 16px 12px", borderBottom:`1px solid ${G.RED}44`, display:"flex", alignItems:"center", gap:10, background:`${G.RED}11`, flexShrink:0 }}>
        <BackBtn onBack={onBack}/>
        <span style={{ color:G.RED, fontFamily:G.SERIF, fontSize:18, fontWeight:"bold", flex:1 }}>🚨 Emergency Contacts</span>
        {regionData&&<div style={{ background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:8, padding:"2px 8px" }}><span style={{ color:G.TEAL, fontSize:10, fontFamily:G.SANS }}>📍 {regionData.city}</span></div>}
      </div>
      <div style={{ flex:1, overflowY:"auto", padding:"12px", display:"flex", flexDirection:"column", gap:10 }}>
        {contacts.map((c,i)=><div key={i} style={{ background:G.TILE, borderRadius:16, padding:"14px 18px", border:`1px solid ${c.color}33`, display:"flex", alignItems:"center", gap:14, animation:`fadeInUp 0.3s ${i*0.06}s both`, cursor:"pointer" }}>
          <span style={{ fontSize:26 }}>{c.icon}</span>
          <div style={{ flex:1 }}>
            <div style={{ color:c.color, fontFamily:G.SANS, fontSize:10, letterSpacing:"0.1em", marginBottom:3 }}>{c.label}</div>
            <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:16, fontWeight:"bold" }}>{c.number}</div>
            <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, marginTop:2 }}>{c.sub}</div>
          </div>
        </div>)}
      </div>
    </div>
  );
};

// ─── CASCADING LOCATION DATA ─────────────────────────────────────────────────
const US_STATES = ["Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa","Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan","Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia","Wisconsin","Wyoming"];
const CA_COUNTIES = ["Alameda","Alpine","Amador","Butte","Calaveras","Colusa","Contra Costa","Del Norte","El Dorado","Fresno","Glenn","Humboldt","Imperial","Inyo","Kern","Kings","Lake","Lassen","Los Angeles","Madera","Marin","Mariposa","Mendocino","Merced","Modoc","Mono","Monterey","Napa","Nevada","Orange","Placer","Plumas","Riverside","Sacramento","San Benito","San Bernardino","San Diego","San Francisco","San Joaquin","San Luis Obispo","San Mateo","Santa Barbara","Santa Clara","Santa Cruz","Shasta","Sierra","Siskiyou","Solano","Sonoma","Stanislaus","Sutter","Tehama","Trinity","Tulare","Tuolumne","Ventura","Yolo","Yuba"];
const LA_CITIES = ["Agoura Hills","Alhambra","Arcadia","Artesia","Azusa","Baldwin Park","Bell","Bell Gardens","Bellflower","Beverly Hills","Burbank","Carson","Cerritos","Claremont","Commerce","Compton","Covina","Cudahy","Culver City","Diamond Bar","Downey","Duarte","El Monte","El Segundo","Gardena","Glendale","Glendora","Hawaiian Gardens","Hawthorne","Hermosa Beach","Hidden Hills","Huntington Park","Industry","Inglewood","Irwindale","La Canada Flintridge","La Habra Heights","La Mirada","La Puente","La Verne","Lakewood","Lancaster","Lawndale","Lomita","Long Beach","Los Angeles","Lynwood","Malibu","Manhattan Beach","Maywood","Monrovia","Montebello","Monterey Park","Norwalk","Palmdale","Palos Verdes Estates","Paramount","Pasadena","Pico Rivera","Pomona","Rancho Palos Verdes","Redondo Beach","Rolling Hills","Rolling Hills Estates","Rosemead","San Dimas","San Fernando","San Gabriel","San Marino","Santa Clarita","Santa Fe Springs","Santa Monica","Sierra Madre","Signal Hill","South El Monte","South Gate","South Pasadena","Temple City","Torrance","Vernon","Walnut","West Covina","West Hollywood","Westlake Village","Whittier"];
const COUNTIES_BY_STATE = { "California": CA_COUNTIES };
const CITIES_BY_COUNTY = { "Los Angeles": LA_CITIES };

// ─── SHARED FORM STYLES ───────────────────────────────────────────────────────
const fInput = (extra={}) => ({ width:"100%", background:G.TILE, border:`1px solid ${G.GRAY2}`, borderRadius:12, padding:"12px 14px", color:G.WHITE, fontFamily:G.SANS, fontSize:14, outline:"none", boxSizing:"border-box", ...extra });
const fSelect = (extra={}) => ({ width:"100%", background:G.TILE, border:`1px solid ${G.GRAY2}`, borderRadius:12, padding:"12px 14px", color:G.WHITE, fontFamily:G.SANS, fontSize:14, outline:"none", boxSizing:"border-box", appearance:"none", WebkitAppearance:"none", ...extra });
const fLabel = { color:G.GRAY, fontFamily:G.SANS, fontSize:12, marginBottom:6, display:"block", letterSpacing:"0.04em" };
const fField = { display:"flex", flexDirection:"column", marginBottom:16 };

const WizardProgress = ({ step, total, color=G.GOLD }) => (
  <div style={{ padding:"10px 16px 0", flexShrink:0 }}>
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
      <span style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11 }}>Step {step} of {total}</span>
      <span style={{ color:color, fontFamily:G.SANS, fontSize:11, fontWeight:"bold" }}>{Math.round((step/total)*100)}% complete</span>
    </div>
    <div style={{ background:G.GRAY2, borderRadius:4, height:4, overflow:"hidden" }}>
      <div style={{ height:"100%", width:`${(step/total)*100}%`, background:`linear-gradient(90deg,${color},${color}CC)`, borderRadius:4, transition:"width 0.4s ease" }}/>
    </div>
  </div>
);

const RadioOption = ({ label, value, selected, onSelect, color=G.GOLD }) => (
  <button onClick={()=>onSelect(value)} style={{ width:"100%", background:selected?`${color}22`:G.TILE, border:`1.5px solid ${selected?color:G.GRAY2}`, borderRadius:12, padding:"12px 16px", display:"flex", alignItems:"center", gap:12, cursor:"pointer", marginBottom:8, transition:"all 0.15s" }}>
    <div style={{ width:20, height:20, borderRadius:"50%", border:`2px solid ${selected?color:G.GRAY}`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
      {selected&&<div style={{ width:10, height:10, borderRadius:"50%", background:color }}/>}
    </div>
    <span style={{ color:selected?color:G.WHITE, fontFamily:G.SANS, fontSize:14 }}>{label}</span>
  </button>
);

const ConfirmationScreen = ({ title, sub, onDone, color=G.GOLD }) => (
  <div style={{ display:"flex", flexDirection:"column", height:"100%", background:G.BG, alignItems:"center", justifyContent:"center", padding:32, gap:20 }}>
    <div style={{ width:80, height:80, borderRadius:"50%", background:`${color}22`, border:`2px solid ${color}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:36 }}>✓</div>
    <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:22, fontWeight:"bold", textAlign:"center" }}>{title}</div>
    <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:14, textAlign:"center", lineHeight:1.7 }}>{sub}</div>
    <button onClick={onDone} style={{ background:`linear-gradient(135deg,${color},${color}99)`, border:"none", borderRadius:14, padding:"14px 32px", color:color===G.GOLD?"#0A0A0A":"white", fontFamily:G.SERIF, fontSize:15, fontWeight:"bold", cursor:"pointer", marginTop:8 }}>Done</button>
  </div>
);

// ─── PARTICIPANT SIGN UP WIZARD ───────────────────────────────────────────────
const ParticipantSignUp = ({ onBack, onComplete }) => {
  const TOTAL_STEPS = 6;
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [regionData, setRegionData] = useState(null);
  const regionRef = useRef(null);
  const [form, setForm] = useState({
    language:"", gender:"", firstName:"", lastName:"", nickname:"",
    dob:"", idType:"", idOther:"", phone:"", email:"",
    city:"", encampmentCluster:"", livesInCar:"",
    carLocation:"", vehicleMake:"", vehicleModel:"", vehiclePlate:"",
  });

  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  const LANGUAGES = ["English","Spanish","Mandarin","Cantonese","Korean","Armenian","Tagalog","Vietnamese","Arabic","Farsi","Russian","Japanese","Other"];
  const GENDERS = ["Male","Female","Non-binary","Transgender","Prefer not to say","Other"];
  const ID_TYPES = ["Driver's License","State ID","EBT Card","TAP Card","Other"];

  const CITY_NEIGHBORHOODS = {
    "Los Angeles":    ["Skid Row","Hollywood","Venice Beach","Echo Park","Koreatown","South LA","East LA","San Fernando Valley","Long Beach","Compton","Inglewood","Pasadena","Downtown LA","Boyle Heights","Watts","Mid-City","Silver Lake","MacArthur Park","Westlake","Other"],
    "San Francisco":  ["Tenderloin","SoMa","Mission District","Civic Center","Haight-Ashbury","Bayview","Visitacion Valley","Excelsior","Outer Sunset","Richmond","Castro","Nob Hill","Chinatown","North Beach","Sixth Street Corridor","Other"],
    "San Diego":      ["Downtown","East Village","Little Italy","Barrio Logan","City Heights","North Park","Ocean Beach","Pacific Beach","National City","Chula Vista","El Cajon","Escondido","Other"],
    "New York":       ["Bowery","Lower East Side","Harlem","South Bronx","Brownsville","East New York","Bedford-Stuyvesant","Crown Heights","Bushwick","Jamaica Queens","Far Rockaway","Washington Heights","Hunts Point","Other"],
    "Chicago":        ["Uptown","Logan Square","West Garfield Park","Lawndale","Englewood","Woodlawn","Austin","Humboldt Park","Pilsen","Rogers Park","Wicker Park","Cabrini-Green Area","Near West Side","Other"],
    "Houston":        ["Downtown","Midtown","Third Ward","Fifth Ward","Northside","Gulfton","Greenspoint","East End","Second Ward","Montrose","Near Northside","Acres Homes","Other"],
    "Phoenix":        ["Downtown","Maryvale","South Mountain","Laveen","Alhambra","Encanto","Central City","Garfield","South Phoenix","West Phoenix","Other"],
    "Seattle":        ["Downtown","Pioneer Square","International District","Capitol Hill","University District","Rainier Valley","White Center","SODO","Belltown","Beacon Hill","Georgetown","Other"],
    "Miami":          ["Downtown","Overtown","Liberty City","Little Havana","Little Haiti","Wynwood","Allapattah","Opa-Locka","Homestead","Hialeah","Other"],
    "Denver":         ["Downtown","Capitol Hill","Five Points","Curtis Park","Sun Valley","Westwood","Globeville","Elyria-Swansea","Montbello","Other"],
    "Portland":       ["Old Town","Chinatown","Lloyd District","Foster-Powell","Lents","Gateway","St. Johns","Interstate","Boise-Eliot","Other"],
    "Las Vegas":      ["Downtown","Fremont Street","North Las Vegas","East Las Vegas","Spring Valley","Paradise","Winchester","Naked City","Other"],
    "Atlanta":        ["Downtown","Sweet Auburn","Vine City","English Avenue","Pittsburgh","Mechanicsville","Summerhill","South Atlanta","Bankhead","Other"],
    "Detroit":        ["Downtown","Corktown","Midtown","Brightmoor","Osborn","Poletown","Delray","North End","Gratiot","Other"],
    "Oakland":        ["Downtown","West Oakland","East Oakland","Fruitvale","Temescal","Chinatown","Lake Merritt","Coliseum","San Antonio","Other"],
  };

  // Get neighborhoods for typed city — fuzzy match
  const getClusters = (cityInput) => {
    if (!cityInput) return ["Other"];
    const c = cityInput.trim().toLowerCase();
    const match = Object.keys(CITY_NEIGHBORHOODS).find(k => c.includes(k.toLowerCase()) || k.toLowerCase().includes(c));
    return match ? CITY_NEIGHBORHOODS[match] : ["Neighborhood / Area (type below)","Other"];
  };

  const clusters = getClusters(form.city);

  const calcAge = (dob) => {
    if (!dob) return "";
    const today = new Date(); const b = new Date(dob);
    let age = today.getFullYear() - b.getFullYear();
    if (today.getMonth()<b.getMonth()||(today.getMonth()===b.getMonth()&&today.getDate()<b.getDate())) age--;
    return age > 0 ? age : "";
  };

  const validate = () => {
    const e = {};
    if (step===1) { if(!form.language) e.language="Please select a language"; if(!form.gender) e.gender="Please select a gender"; }
    if (step===2) { if(!form.firstName.trim()) e.firstName="First name required"; if(!form.lastName.trim()) e.lastName="Last name required"; if(!form.dob) e.dob="Date of birth required"; }
    if (step===3) { if(!form.idType) e.idType="Please select an ID type"; if(form.idType==="Other"&&!form.idOther.trim()) e.idOther="Please describe your ID"; }
    if (step===4) { if(!form.phone.trim()) e.phone="Phone number required"; }
    setErrors(e); return Object.keys(e).length===0;
  };

  const next = () => {
    if (!validate()) return;
    if (step===5) {
      const reg = getCityRegion(form.city || form.encampmentCluster);
      regionRef.current = reg;
      setRegionData(reg);
      setStep(6);
    } else if (step===6) {
      // Use ref — guaranteed to be the computed value regardless of React state timing
      onComplete && onComplete({ ...form, regionData: regionRef.current });
    } else {
      setStep(s=>s+1);
    }
  };
  const back = () => { if(step>1) setStep(s=>s-1); else onBack(); };
  const Err = ({k}) => errors[k] ? <div style={{ color:G.RED, fontFamily:G.SANS, fontSize:11, marginTop:4 }}>⚠ {errors[k]}</div> : null;

  // Categorize regional resources for display
  const cats = regionData ? [
    { label:"🏠 Shelter & Housing", items: regionData.resources.filter(r=>r.cat==="🏠 Shelter"), color:G.TEAL },
    { label:"🍽️ Food", items: regionData.resources.filter(r=>r.cat==="🍽️ Food"), color:G.GOLD },
    { label:"🏥 Medical", items: regionData.resources.filter(r=>r.cat==="🏥 Medical"), color:G.GREEN },
    { label:"💼 Job Training", items: regionData.jobTraining, color:G.BLUE },
    { label:"📋 Programs", items: regionData.programs, color:G.PURPLE },
    { label:"🚨 Emergency", items: [...regionData.emergency, ...NATIONAL_RESOURCES.emergency.slice(0,2)], color:G.RED },
  ].filter(c=>c.items&&c.items.length>0) : [];

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", background:G.BG }}>
      <ScreenHeader title="Participant Sign Up" onBack={back}/>
      <WizardProgress step={step} total={TOTAL_STEPS}/>

      <div style={{ flex:1, overflowY:"auto", padding:"20px 16px 16px" }}>

        {/* STEP 1 — LANGUAGE & GENDER */}
        {step===1&&<div style={{ animation:"fadeInUp 0.3s ease" }}>
          <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:18, fontWeight:"bold", marginBottom:4 }}>Let's get started</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, marginBottom:20, lineHeight:1.6 }}>Tell us your preferred language and how you identify. All information is confidential.</div>
          <div style={fField}>
            <label style={fLabel}>PREFERRED LANGUAGE *</label>
            <select value={form.language} onChange={e=>set("language",e.target.value)} style={fSelect()}>
              <option value="">Select language...</option>
              {LANGUAGES.map(l=><option key={l} value={l}>{l}</option>)}
            </select>
            <Err k="language"/>
          </div>
          <div style={fField}>
            <label style={fLabel}>GENDER IDENTITY *</label>
            {GENDERS.map(g=><RadioOption key={g} label={g} value={g} selected={form.gender===g} onSelect={v=>set("gender",v)}/>)}
            <Err k="gender"/>
          </div>
        </div>}

        {/* STEP 2 — PERSONAL INFO */}
        {step===2&&<div style={{ animation:"fadeInUp 0.3s ease" }}>
          <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:18, fontWeight:"bold", marginBottom:4 }}>Personal Information</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, marginBottom:20, lineHeight:1.6 }}>Your information is private and secure. Only your case worker can see it.</div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:16 }}>
            <div style={fField}><label style={fLabel}>FIRST NAME *</label><input value={form.firstName} onChange={e=>set("firstName",e.target.value)} placeholder="First name" style={fInput()}/><Err k="firstName"/></div>
            <div style={fField}><label style={fLabel}>LAST NAME *</label><input value={form.lastName} onChange={e=>set("lastName",e.target.value)} placeholder="Last name" style={fInput()}/><Err k="lastName"/></div>
          </div>
          <div style={fField}><label style={fLabel}>NICKNAME (optional)</label><input value={form.nickname} onChange={e=>set("nickname",e.target.value)} placeholder="What do people call you?" style={fInput()}/></div>
          <div style={fField}>
            <label style={fLabel}>DATE OF BIRTH *</label>
            <input type="date" value={form.dob} onChange={e=>set("dob",e.target.value)} style={fInput()}/>
            <Err k="dob"/>
            {form.dob&&<div style={{ color:G.GOLD, fontFamily:G.SANS, fontSize:12, marginTop:6 }}>Age: {calcAge(form.dob)} years old</div>}
          </div>
        </div>}

        {/* STEP 3 — ID */}
        {step===3&&<div style={{ animation:"fadeInUp 0.3s ease" }}>
          <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:18, fontWeight:"bold", marginBottom:4 }}>Identification</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, marginBottom:20, lineHeight:1.6 }}>What form of ID do you have? Don't worry if you don't have one — we can help.</div>
          <div style={fField}>
            <label style={fLabel}>ID TYPE *</label>
            {ID_TYPES.map(t=><RadioOption key={t} label={t} value={t} selected={form.idType===t} onSelect={v=>set("idType",v)}/>)}
            <Err k="idType"/>
          </div>
          {form.idType==="Other"&&<div style={fField}><label style={fLabel}>DESCRIBE YOUR ID *</label><input value={form.idOther} onChange={e=>set("idOther",e.target.value)} placeholder="Describe your form of ID..." style={fInput()}/><Err k="idOther"/></div>}
          <div style={{ background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:12, padding:"12px 14px", marginTop:8 }}>
            <div style={{ color:G.TEAL, fontFamily:G.SANS, fontSize:12, fontWeight:"bold", marginBottom:4 }}>No ID? We can help.</div>
            <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, lineHeight:1.5 }}>Haven Quest helps with free ID recovery — California ID, Social Security card, birth certificate.</div>
          </div>
        </div>}

        {/* STEP 4 — CONTACT */}
        {step===4&&<div style={{ animation:"fadeInUp 0.3s ease" }}>
          <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:18, fontWeight:"bold", marginBottom:4 }}>Contact Information</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, marginBottom:20, lineHeight:1.6 }}>How can we reach you? Even a shared phone number is fine.</div>
          <div style={fField}><label style={fLabel}>PHONE NUMBER *</label><input value={form.phone} onChange={e=>set("phone",e.target.value)} placeholder="(213) 555-0000" type="tel" style={fInput()}/><Err k="phone"/></div>
          <div style={fField}><label style={fLabel}>EMAIL (optional)</label><input value={form.email} onChange={e=>set("email",e.target.value)} placeholder="email@example.com" type="email" style={fInput()}/></div>
        </div>}

        {/* STEP 5 — LOCATION */}
        {step===5&&<div style={{ animation:"fadeInUp 0.3s ease" }}>
          <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:18, fontWeight:"bold", marginBottom:4 }}>Your Location</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, marginBottom:20, lineHeight:1.6 }}>This loads local resources for your area. Your location is never shared without consent.</div>

          {/* City text input */}
          <div style={fField}>
            <label style={fLabel}>CITY *</label>
            <input
              value={form.city}
              onChange={e=>{ set("city",e.target.value); set("encampmentCluster",""); }}
              placeholder="e.g. Los Angeles, San Francisco, Chicago..."
              style={fInput()}
            />
            {form.city&&<div style={{ color:G.GOLD, fontFamily:G.SANS, fontSize:11, marginTop:5 }}>
              ⭐ Local services will be loaded for <strong>{form.city}</strong>
            </div>}
          </div>

          {/* Encampment cluster — dynamically populated from city */}
          <div style={fField}>
            <label style={fLabel}>NEIGHBORHOOD / ENCAMPMENT (optional)</label>
            {clusters.length > 2 ? (
              <div style={{ position:"relative" }}>
                <select
                  value={form.encampmentCluster}
                  onChange={e=>set("encampmentCluster",e.target.value)}
                  style={fSelect({ opacity: form.city ? 1 : 0.5 })}
                  disabled={!form.city}
                >
                  <option value="">{form.city ? `Select ${form.city} neighborhood...` : "Enter city first"}</option>
                  {clusters.map(c=><option key={c} value={c}>{c}</option>)}
                </select>
                <div style={{ position:"absolute", right:14, top:"50%", transform:"translateY(-50%)", color:G.GRAY, pointerEvents:"none", fontSize:11 }}>▼</div>
              </div>
            ) : (
              <input
                value={form.encampmentCluster}
                onChange={e=>set("encampmentCluster",e.target.value)}
                placeholder="Type your neighborhood or area..."
                style={fInput()}
              />
            )}
            {form.city && clusters.length > 2 && (
              <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, marginTop:5 }}>
                Showing neighborhoods for <strong style={{color:G.WHITE}}>{form.city}</strong>
              </div>
            )}
            {form.city && clusters.length <= 2 && (
              <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, marginTop:5 }}>
                Enter your neighborhood manually — national resources will still load for your area.
              </div>
            )}
          </div>

          {/* Lives in vehicle */}
          <div style={fField}>
            <label style={fLabel}>DO YOU LIVE IN A VEHICLE?</label>
            <div style={{ display:"flex", gap:8 }}>
              {["Yes","No"].map(v=><button key={v} onClick={()=>set("livesInCar",v)} style={{ flex:1, background:form.livesInCar===v?`${G.GOLD}22`:G.TILE, border:`1.5px solid ${form.livesInCar===v?G.GOLD:G.GRAY2}`, borderRadius:12, padding:"12px", color:form.livesInCar===v?G.GOLD:G.WHITE, fontFamily:G.SANS, fontSize:14, cursor:"pointer", fontWeight:form.livesInCar===v?"bold":"normal" }}>{v}</button>)}
            </div>
          </div>
          {form.livesInCar==="Yes"&&<div style={{ background:G.TILE, borderRadius:14, padding:"16px", border:`1px solid ${G.GOLD}44`, animation:"fadeInUp 0.2s ease" }}>
            <div style={{ color:G.GOLD, fontFamily:G.SERIF, fontSize:14, fontWeight:"bold", marginBottom:12 }}>🚗 Vehicle Information</div>
            <div style={fField}><label style={fLabel}>VEHICLE LOCATION</label><input value={form.carLocation} onChange={e=>set("carLocation",e.target.value)} placeholder="Street or intersection..." style={fInput()}/></div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
              <div style={fField}><label style={fLabel}>MAKE</label><input value={form.vehicleMake} onChange={e=>set("vehicleMake",e.target.value)} placeholder="e.g. Toyota" style={fInput()}/></div>
              <div style={fField}><label style={fLabel}>MODEL</label><input value={form.vehicleModel} onChange={e=>set("vehicleModel",e.target.value)} placeholder="e.g. Camry" style={fInput()}/></div>
            </div>
            <div style={fField}><label style={fLabel}>LICENSE PLATE #</label><input value={form.vehiclePlate} onChange={e=>set("vehiclePlate",e.target.value)} placeholder="e.g. 7ABC123" style={fInput({textTransform:"uppercase"})}/></div>
          </div>}
        </div>}

        {/* STEP 6 — LOCAL SERVICES PREVIEW */}
        {step===6&&regionData&&<div style={{ animation:"fadeInUp 0.3s ease" }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:4 }}>
            <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:18, fontWeight:"bold" }}>Your Local Services</div>
            <div style={{ background:`${G.GREEN}22`, border:`1px solid ${G.GREEN}44`, borderRadius:8, padding:"2px 8px" }}>
              <span style={{ color:G.GREEN, fontSize:10, fontFamily:G.SANS }}>● Live</span>
            </div>
          </div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, marginBottom:6, lineHeight:1.6 }}>
            Services loaded for <strong style={{color:G.GOLD}}>{form.city||"your area"}</strong>. These will pre-fill your app. Tap any to call or get directions.
          </div>

          {/* Region match badge */}
          <div style={{ background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:12, padding:"10px 14px", marginBottom:16, display:"flex", alignItems:"center", gap:10 }}>
            <span style={{ fontSize:18 }}>📍</span>
            <div>
              <div style={{ color:G.TEAL, fontFamily:G.SANS, fontSize:12, fontWeight:"bold" }}>
                {regionData.city === "Your Area" ? "National + Regional Resources" : `${regionData.city} Regional Data`}
              </div>
              <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, marginTop:1 }}>
                {cats.reduce((a,c)=>a+c.items.length,0)} services pre-loaded · Tap Continue to go to your home screen
              </div>
            </div>
          </div>

          {/* Category sections */}
          {cats.map((cat,ci)=>(
            <div key={ci} style={{ marginBottom:14 }}>
              <div style={{ color:cat.color, fontFamily:G.SANS, fontSize:11, fontWeight:"bold", letterSpacing:"0.06em", marginBottom:8 }}>
                {cat.label} · {cat.items.length} services
              </div>
              {cat.items.map((item,ii)=>(
                <div key={ii} style={{ background:G.TILE, borderRadius:12, padding:"10px 14px", marginBottom:6, border:`1px solid ${G.GRAY2}`, animation:`fadeInUp 0.25s ${ii*0.04}s both` }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                    <div style={{ flex:1 }}>
                      <div style={{ color:G.WHITE, fontFamily:G.SANS, fontSize:13, fontWeight:"bold", marginBottom:2 }}>
                        {item.icon&&<span style={{ marginRight:6 }}>{item.icon}</span>}{item.name}
                      </div>
                      {item.phone&&<div style={{ color:G.GOLD, fontFamily:G.SANS, fontSize:12 }}>📞 {item.phone}</div>}
                      {(item.addr||item.note)&&<div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, marginTop:1 }}>📍 {item.addr||item.note}</div>}
                      {item.tags&&<div style={{ display:"flex", gap:4, flexWrap:"wrap", marginTop:5 }}>{item.tags.map((t,ti)=><span key={ti} style={{ background:`${cat.color}22`, color:cat.color, borderRadius:6, padding:"1px 7px", fontSize:9, fontFamily:G.SANS }}>{t}</span>)}</div>}
                    </div>
                    <div style={{ width:8, height:8, borderRadius:"50%", background:G.GREEN, marginTop:4, flexShrink:0, marginLeft:8 }}/>
                  </div>
                </div>
              ))}
            </div>
          ))}

          <div style={{ background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}44`, borderRadius:12, padding:"12px 14px", marginTop:4 }}>
            <div style={{ color:G.GOLD, fontFamily:G.SANS, fontSize:12, fontWeight:"bold", marginBottom:3 }}>⭐ All set, {form.firstName}!</div>
            <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, lineHeight:1.5 }}>
              Your home screen will show resources near <strong style={{color:G.WHITE}}>{form.city||"you"}</strong>. You can always update your location in Settings.
            </div>
          </div>
        </div>}
      </div>

      {/* Nav buttons */}
      <div style={{ padding:"12px 16px 16px", display:"flex", gap:10, flexShrink:0, borderTop:`1px solid ${G.GRAY2}` }}>
        {step>1&&<button onClick={back} style={{ flex:1, background:G.TILE, border:`1px solid ${G.GRAY2}`, borderRadius:14, padding:"13px", color:G.WHITE, fontFamily:G.SANS, fontSize:14, cursor:"pointer" }}>← Back</button>}
        <button onClick={next} style={{ flex:2, background:`linear-gradient(135deg,${G.GOLD},#B8860B)`, border:"none", borderRadius:14, padding:"13px", color:"white", fontFamily:G.SERIF, fontSize:15, fontWeight:"bold", cursor:"pointer" }}>
          {step===5?"Load My Services →":step===6?"Go to Home Screen 🏠":"Continue →"}
        </button>
      </div>
    </div>
  );
};

// ─── REGIONAL RESOURCE DATABASE ──────────────────────────────────────────────
const NATIONAL_RESOURCES = {
  emergency:[
    { name:"911 Emergency", phone:"911", note:"Police / Fire / Medical", icon:"🚨", cat:"Emergency" },
    { name:"988 Crisis Lifeline", phone:"988", note:"Mental health & suicide prevention 24/7", icon:"🧠", cat:"Emergency" },
    { name:"Crisis Text Line", phone:"Text HOME to 741741", note:"24/7 text-based crisis support", icon:"💬", cat:"Emergency" },
    { name:"National DV Hotline", phone:"1-800-799-7233", note:"Domestic violence, 24/7", icon:"🛡️", cat:"Emergency" },
    { name:"SAMHSA Helpline", phone:"1-800-662-4357", note:"Substance use & mental health", icon:"💊", cat:"Emergency" },
  ],
  programs:[
    { name:"HUD Continuum of Care", note:"Federal homeless assistance programs", icon:"🏛️", cat:"Programs" },
    { name:"Veterans Affairs Housing", note:"HUD-VASH vouchers for veterans", icon:"🎖️", cat:"Programs" },
    { name:"FEMA Emergency Housing", note:"Disaster & emergency housing assistance", icon:"🏠", cat:"Programs" },
  ],
};

const REGIONAL_DATA = {
  "Los Angeles": {
    city:"Los Angeles", state:"CA", zip:"90012",
    resources:[
      { name:"Union Rescue Mission", phone:"213-347-6300", addr:"545 S San Pedro St", cat:"🏠 Shelter", tags:["Men","Women","Families"] },
      { name:"PATH", phone:"888-497-2843", addr:"340 N Madison Ave", cat:"🏠 Shelter", tags:["All","Outreach"] },
      { name:"Midnight Mission", phone:"213-624-9258", addr:"601 S San Pedro St", cat:"🏠 Shelter", tags:["Men","Women"] },
      { name:"LA Mission", phone:"213-629-1227", addr:"303 E 5th St", cat:"🏠 Shelter", tags:["Men","Recovery"] },
      { name:"Midnight Mission Meals", phone:"213-624-9258", addr:"601 S San Pedro St", cat:"🍽️ Food", tags:["Daily","Free"] },
      { name:"Salvation Army LA", phone:"213-896-9116", addr:"832 Stanford Ave", cat:"🍽️ Food", tags:["Meals","Pantry"] },
      { name:"Venice Family Clinic", phone:"310-392-8636", addr:"604 Rose Ave, Venice", cat:"🏥 Medical", tags:["Free","Primary Care"] },
      { name:"JWCH Institute", phone:"213-744-8300", addr:"600 S Rampart Blvd", cat:"🏥 Medical", tags:["Free","Full Service"] },
      { name:"St. Vincent de Paul", phone:"213-629-1227", addr:"210 N Avenue 21", cat:"👕 Clothing", tags:["Free","All Sizes"] },
      { name:"WorkSource LA", phone:"213-742-0100", addr:"1200 W 7th St", cat:"💼 Jobs", tags:["Job Training","Free"] },
      { name:"Chrysalis Work Program", phone:"213-806-6300", addr:"522 S Main St", cat:"💼 Jobs", tags:["Employment","Transitional"] },
    ],
    emergency:[
      { name:"211 LA County", phone:"211", note:"LA County social services 24/7", icon:"📋", cat:"Emergency" },
      { name:"LAHSA", phone:"213-225-6581", note:"LA Homeless Services Authority", icon:"🏠", cat:"Emergency" },
      { name:"LAPD Non-Emergency", phone:"877-275-5273", note:"Non-emergency police line", icon:"👮", cat:"Emergency" },
    ],
    programs:[
      { name:"LAHSA Rapid Rehousing", note:"Rental assistance + case management", icon:"🏠", cat:"Programs" },
      { name:"Chrysalis Transitional Living", note:"Housing + job training 12-24 months", icon:"🔄", cat:"Programs" },
      { name:"Didi Hirsch Recovery", note:"Substance use treatment programs", icon:"💊", cat:"Programs" },
      { name:"GLASS Youth Shelter", note:"Ages 18-24, up to 180 days", icon:"🌟", cat:"Programs" },
      { name:"Peace Over Violence", note:"Domestic violence emergency shelter", icon:"🛡️", cat:"Programs" },
    ],
    jobTraining:[
      { name:"WorkSource LA Downtown", phone:"213-742-0100", note:"One-stop career center, free", icon:"💼", cat:"Job Training" },
      { name:"Chrysalis Work Program", phone:"213-806-6300", note:"Transitional employment", icon:"🏗️", cat:"Job Training" },
      { name:"Homeboy Industries", phone:"323-526-1254", note:"Social enterprise training", icon:"🍞", cat:"Job Training" },
      { name:"Year Up Los Angeles", phone:"213-542-0100", note:"IT & business skills", icon:"💻", cat:"Job Training" },
    ],
    quickDests:["Union Rescue Mission","Venice Family Clinic","WorkSource LA","Midnight Mission","PATH Shelter"],
    assistantPrompt:"You are Haven Quest AI for Los Angeles, CA. Key resources: PATH (888-497-2843), Union Rescue Mission (213-347-6300), LAHSA (213-225-6581), Midnight Mission (213-624-9258), Venice Family Clinic (310-392-8636). Crisis: 988, 211 for LA services.",
  },
  "San Francisco": {
    city:"San Francisco", state:"CA", zip:"94102",
    resources:[
      { name:"SF City Impact", phone:"415-292-1770", addr:"164 6th St, SF", cat:"🏠 Shelter", tags:["Men","Women","Meals"] },
      { name:"MSC South Shelter", phone:"415-597-7960", addr:"525 5th St, SF", cat:"🏠 Shelter", tags:["Emergency","City-run"] },
      { name:"Glide Memorial Church", phone:"415-674-6000", addr:"330 Ellis St, SF", cat:"🍽️ Food", tags:["Daily","Free"] },
      { name:"SF-Marin Food Bank", phone:"415-282-1900", addr:"900 Pennsylvania Ave", cat:"🍽️ Food", tags:["Pantry","Weekly"] },
      { name:"Tom Waddell Urban Health", phone:"415-355-7400", addr:"230 Golden Gate Ave", cat:"🏥 Medical", tags:["Free","Full Service"] },
      { name:"Haight Ashbury Free Clinic", phone:"415-746-1967", addr:"558 Clayton St", cat:"🏥 Medical", tags:["Free","Primary Care"] },
      { name:"Goodwill SF", phone:"415-575-2155", addr:"1580 Mission St", cat:"👕 Clothing", tags:["Low Cost"] },
      { name:"Dress for Success SF", phone:"415-362-5765", addr:"584 Castro St", cat:"👕 Clothing", tags:["Women","Free"] },
      { name:"SF WorkSource", phone:"415-701-4848", addr:"3120 Mission St", cat:"💼 Jobs", tags:["Free","Training"] },
      { name:"Tenderloin Technology Lab", phone:"415-358-9765", addr:"1 Thomas More Way", cat:"💼 Jobs", tags:["Tech Skills","Free"] },
    ],
    emergency:[
      { name:"211 SF Bay Area", phone:"211", note:"Bay Area social services 24/7", icon:"📋", cat:"Emergency" },
      { name:"SF Homeless Outreach Team", phone:"415-355-7400", note:"Street outreach & resources", icon:"🏠", cat:"Emergency" },
      { name:"SFPD Non-Emergency", phone:"415-553-0123", note:"Non-emergency police", icon:"👮", cat:"Emergency" },
    ],
    programs:[
      { name:"SF Rapid Rehousing", note:"City-funded rental assistance", icon:"🏠", cat:"Programs" },
      { name:"Hamilton Shelter Program", note:"Transitional housing with services", icon:"🔄", cat:"Programs" },
      { name:"SF Sober Living Network", note:"Recovery housing network", icon:"💊", cat:"Programs" },
      { name:"Larkin Street Youth", note:"Youth homeless services 12-24", icon:"🌟", cat:"Programs" },
    ],
    jobTraining:[
      { name:"SF WorkSource Center", phone:"415-701-4848", note:"Career services, free", icon:"💼", cat:"Job Training" },
      { name:"Toolworks", phone:"415-863-2232", note:"Vocational rehab & placement", icon:"🔧", cat:"Job Training" },
      { name:"Juma Ventures", phone:"415-371-0727", note:"Youth employment programs", icon:"🌟", cat:"Job Training" },
    ],
    quickDests:["SF City Impact","Tom Waddell Clinic","SF WorkSource","Glide Memorial","MSC South Shelter"],
    assistantPrompt:"You are Haven Quest AI for San Francisco, CA. Key resources: SF City Impact (415-292-1770), Glide Memorial (415-674-6000), Tom Waddell Clinic (415-355-7400), SF WorkSource (415-701-4848). Crisis: 988, 211 for SF services.",
  },
  "San Diego": {
    city:"San Diego", state:"CA", zip:"92101",
    resources:[
      { name:"Father Joe's Villages", phone:"619-446-2428", addr:"1501 Imperial Ave", cat:"🏠 Shelter", tags:["Emergency","Programs"] },
      { name:"Alpha Project Shelter", phone:"619-542-1877", addr:"3151 Kearny Villa Rd", cat:"🏠 Shelter", tags:["Men","Women"] },
      { name:"Feeding San Diego", phone:"858-452-3330", addr:"9477 Waples St", cat:"🍽️ Food", tags:["Pantry","Distribution"] },
      { name:"San Diego Rescue Mission", phone:"619-687-3720", addr:"120 Elm St", cat:"🍽️ Food", tags:["Meals","Daily"] },
      { name:"Family Health Centers of SD", phone:"619-515-2300", addr:"823 Gateway Ctr Way", cat:"🏥 Medical", tags:["Free","Sliding Scale"] },
      { name:"UCSD Owen Clinic", phone:"619-543-3995", addr:"200 W Arbor Dr", cat:"🏥 Medical", tags:["HIV/AIDS","Full Service"] },
      { name:"Goodwill SD", phone:"619-497-4200", addr:"3663 Rosecrans St", cat:"👕 Clothing", tags:["Low Cost"] },
      { name:"Career Centers of SD", phone:"619-228-2900", addr:"3910 University Ave", cat:"💼 Jobs", tags:["Free","Workforce"] },
    ],
    emergency:[
      { name:"211 San Diego", phone:"211", note:"SD County social services 24/7", icon:"📋", cat:"Emergency" },
      { name:"SDPD Non-Emergency", phone:"619-531-2000", note:"Non-emergency police", icon:"👮", cat:"Emergency" },
      { name:"Alpha Project Outreach", phone:"619-542-1877", note:"Street outreach team", icon:"🏠", cat:"Emergency" },
    ],
    programs:[
      { name:"Father Joe's Rehousing", note:"Comprehensive housing + services", icon:"🏠", cat:"Programs" },
      { name:"SDHC Moving Forward", note:"Rapid rehousing program", icon:"🔄", cat:"Programs" },
      { name:"Veterans Village of SD", note:"Veteran-specific housing & services", icon:"🎖️", cat:"Programs" },
    ],
    jobTraining:[
      { name:"SD Career Centers", phone:"619-228-2900", note:"Workforce development, free", icon:"💼", cat:"Job Training" },
      { name:"Kitchens for Good", phone:"619-450-4040", note:"Culinary training program", icon:"🍳", cat:"Job Training" },
    ],
    quickDests:["Father Joe's Villages","Family Health Centers","SD Career Centers","San Diego Rescue Mission","Alpha Project"],
    assistantPrompt:"You are Haven Quest AI for San Diego, CA. Key resources: Father Joe's Villages (619-446-2428), Feeding San Diego (858-452-3330), Family Health Centers (619-515-2300). Crisis: 988, 211 for SD services.",
  },
  "New York": {
    city:"New York", state:"NY", zip:"10001",
    resources:[
      { name:"Bowery Mission", phone:"212-226-6214", addr:"227 Bowery, Manhattan", cat:"🏠 Shelter", tags:["Men","Meals"] },
      { name:"Breaking Ground", phone:"212-986-0888", addr:"505 8th Ave", cat:"🏠 Shelter", tags:["All","Transitional"] },
      { name:"City Harvest", phone:"646-412-0600", addr:"150 52nd St, Brooklyn", cat:"🍽️ Food", tags:["Pantry","Distribution"] },
      { name:"Holy Apostles Soup Kitchen", phone:"212-924-0167", addr:"296 9th Ave", cat:"🍽️ Food", tags:["Meals","Free"] },
      { name:"Callen-Lorde Community Health", phone:"212-271-7200", addr:"356 W 18th St", cat:"🏥 Medical", tags:["Free","LGBTQ+"] },
      { name:"NYC Health + Hospitals", phone:"844-692-4692", addr:"Citywide locations", cat:"🏥 Medical", tags:["Sliding Scale","Full Service"] },
      { name:"Salvation Army Thrift NYC", phone:"212-695-9200", addr:"536 W 46th St", cat:"👕 Clothing", tags:["Low Cost"] },
      { name:"NYC WorkSource", phone:"718-960-7540", addr:"Citywide locations", cat:"💼 Jobs", tags:["Free","Training"] },
    ],
    emergency:[
      { name:"311 NYC Services", phone:"311", note:"NYC city services & resources", icon:"📋", cat:"Emergency" },
      { name:"NYC DHS Hotline", phone:"212-361-8000", note:"Homeless services intake", icon:"🏠", cat:"Emergency" },
      { name:"NYPD Non-Emergency", phone:"646-610-5000", note:"Non-emergency police", icon:"👮", cat:"Emergency" },
    ],
    programs:[
      { name:"NYC HOME-TBRA", note:"Tenant-based rental assistance", icon:"🏠", cat:"Programs" },
      { name:"Breaking Ground Transitional", note:"Transitional & supportive housing", icon:"🔄", cat:"Programs" },
      { name:"God's Love We Deliver", note:"Medically tailored meals", icon:"🍽️", cat:"Programs" },
    ],
    jobTraining:[
      { name:"NYC Workforce1 Centers", phone:"718-960-7540", note:"Job placement & training", icon:"💼", cat:"Job Training" },
      { name:"Per Scholas NYC", phone:"718-991-8400", note:"Free tech skills training", icon:"💻", cat:"Job Training" },
      { name:"Goodwill Industries NY", phone:"212-947-7110", note:"Vocational training & jobs", icon:"🔧", cat:"Job Training" },
    ],
    quickDests:["Bowery Mission","NYC Health + Hospitals","NYC Workforce1","Holy Apostles Soup Kitchen","Breaking Ground"],
    assistantPrompt:"You are Haven Quest AI for New York City. Key resources: Bowery Mission (212-226-6214), City Harvest (646-412-0600), Callen-Lorde Health (212-271-7200), NYC Workforce1 (718-960-7540). Crisis: 988, 311 for NYC services.",
  },
  "Chicago": {
    city:"Chicago", state:"IL", zip:"60601",
    resources:[
      { name:"Chicago Christian Industrial League", phone:"312-372-0760", addr:"123 S Green St", cat:"🏠 Shelter", tags:["Men","Recovery"] },
      { name:"Pacific Garden Mission", phone:"312-492-9410", addr:"1458 S Canal St", cat:"🏠 Shelter", tags:["All","Meals"] },
      { name:"Greater Chicago Food Depository", phone:"773-247-3663", addr:"4100 W Ann Lurie Pl", cat:"🍽️ Food", tags:["Pantry","Distribution"] },
      { name:"Inspiration Corporation", phone:"773-878-0981", addr:"4554 N Broadway", cat:"🍽️ Food", tags:["Meals","Job Training"] },
      { name:"Chicago Department of Public Health", phone:"312-747-9884", addr:"333 S State St", cat:"🏥 Medical", tags:["Sliding Scale"] },
      { name:"Near North Health Service", phone:"312-266-8080", addr:"1276 N Clybourn Ave", cat:"🏥 Medical", tags:["Free","Primary Care"] },
      { name:"Brown Elephant Resale", phone:"773-549-5943", addr:"3651 N Halsted", cat:"👕 Clothing", tags:["Low Cost"] },
      { name:"Chicago Cook WorkSource", phone:"312-603-0200", addr:"69 W Washington St", cat:"💼 Jobs", tags:["Free","Workforce"] },
    ],
    emergency:[
      { name:"211 Illinois", phone:"211", note:"Illinois social services 24/7", icon:"📋", cat:"Emergency" },
      { name:"DFSS Homeless Hotline", phone:"312-744-5000", note:"Chicago homeless services", icon:"🏠", cat:"Emergency" },
      { name:"CPD Non-Emergency", phone:"312-744-5000", note:"Non-emergency police", icon:"👮", cat:"Emergency" },
    ],
    programs:[
      { name:"Chicago Rapid Rehousing", note:"City-funded emergency rehousing", icon:"🏠", cat:"Programs" },
      { name:"Thresholds Housing", note:"Mental health & housing services", icon:"🔄", cat:"Programs" },
      { name:"Heartland Alliance Housing", note:"Comprehensive housing programs", icon:"❤️", cat:"Programs" },
    ],
    jobTraining:[
      { name:"Chicago Cook WorkSource", phone:"312-603-0200", note:"Career services, free", icon:"💼", cat:"Job Training" },
      { name:"Cara Chicago", phone:"312-798-8150", note:"Social enterprise employment", icon:"🌟", cat:"Job Training" },
      { name:"Skills for Chicagoland", phone:"312-869-4900", note:"Industry-aligned training", icon:"🔧", cat:"Job Training" },
    ],
    quickDests:["Pacific Garden Mission","Near North Health","Chicago Cook WorkSource","Greater Chicago Food Depository","CCIL Shelter"],
    assistantPrompt:"You are Haven Quest AI for Chicago, IL. Key resources: Pacific Garden Mission (312-492-9410), Greater Chicago Food Depository (773-247-3663), Near North Health (312-266-8080), Chicago WorkSource (312-603-0200). Crisis: 988, 211 for IL services.",
  },
  "Houston": {
    city:"Houston", state:"TX", zip:"77002",
    resources:[
      { name:"Star of Hope Mission", phone:"713-227-8900", addr:"6897 Ardmore St", cat:"🏠 Shelter", tags:["Men","Women","Families"] },
      { name:"Covenant House Texas", phone:"713-523-2231", addr:"1111 Lovett Blvd", cat:"🏠 Shelter", tags:["Youth","18-24"] },
      { name:"Houston Food Bank", phone:"832-369-9390", addr:"535 Portwall St", cat:"🍽️ Food", tags:["Pantry","Distribution"] },
      { name:"San Jose Clinic", phone:"713-228-9411", addr:"2615 Fannin St", cat:"🏥 Medical", tags:["Free","Sliding Scale"] },
      { name:"Avenue 360 Health", phone:"713-426-0027", addr:"6145 Hillcroft Ave", cat:"🏥 Medical", tags:["Free","Full Service"] },
      { name:"Salvation Army Houston", phone:"713-752-0677", addr:"2407 N Main St", cat:"👕 Clothing", tags:["Free","All Sizes"] },
      { name:"Workforce Solutions Houston", phone:"713-688-6890", addr:"3100 Main St", cat:"💼 Jobs", tags:["Free","Training"] },
    ],
    emergency:[
      { name:"211 Texas", phone:"211", note:"Texas social services 24/7", icon:"📋", cat:"Emergency" },
      { name:"Houston Coalition for Homeless", phone:"713-739-7514", note:"Homeless outreach & services", icon:"🏠", cat:"Emergency" },
      { name:"HPD Non-Emergency", phone:"713-884-3131", note:"Non-emergency police", icon:"👮", cat:"Emergency" },
    ],
    programs:[
      { name:"Houston SEARCH Homeless", note:"Rapid rehousing & outreach", icon:"🏠", cat:"Programs" },
      { name:"Star of Hope Transitional", note:"Long-term transitional housing", icon:"🔄", cat:"Programs" },
      { name:"Turning Point Houston", note:"Substance recovery housing", icon:"💊", cat:"Programs" },
    ],
    jobTraining:[
      { name:"Workforce Solutions Houston", phone:"713-688-6890", note:"Career services, free", icon:"💼", cat:"Job Training" },
      { name:"Houston Community College", phone:"713-718-2000", note:"Vocational programs, low cost", icon:"🎓", cat:"Job Training" },
    ],
    quickDests:["Star of Hope Mission","San Jose Clinic","Workforce Solutions","Houston Food Bank","Covenant House"],
    assistantPrompt:"You are Haven Quest AI for Houston, TX. Key resources: Star of Hope (713-227-8900), Houston Food Bank (832-369-9390), San Jose Clinic (713-228-9411), Workforce Solutions (713-688-6890). Crisis: 988, 211 for TX services.",
  },
  "National": {
    city:"Your Area", state:"", zip:"",
    resources:[
      { name:"Local Homeless Shelter", phone:"211", addr:"Call 211 for nearest location", cat:"🏠 Shelter", tags:["Emergency","All"] },
      { name:"Local Food Bank", phone:"211", addr:"Call 211 for nearest location", cat:"🍽️ Food", tags:["Free","Pantry"] },
      { name:"Community Health Center", phone:"800-275-4772", addr:"findahealthcenter.hrsa.gov", cat:"🏥 Medical", tags:["Free","Sliding Scale"] },
      { name:"Salvation Army", phone:"800-728-7825", addr:"National locations", cat:"👕 Clothing", tags:["Free","All Sizes"] },
      { name:"American Job Center", phone:"877-872-5627", addr:"careeronestop.org", cat:"💼 Jobs", tags:["Free","Training"] },
    ],
    emergency:[
      { name:"211 Helpline", phone:"211", note:"Social services nationwide 24/7", icon:"📋", cat:"Emergency" },
      { name:"Local Police Non-Emergency", phone:"311", note:"Non-emergency local line", icon:"👮", cat:"Emergency" },
    ],
    programs:[
      { name:"HUD Local CoC Programs", note:"Find local housing programs at hud.gov", icon:"🏠", cat:"Programs" },
      { name:"VA Homeless Programs", note:"Veterans services nationwide", icon:"🎖️", cat:"Programs" },
      { name:"SAMHSA Treatment Locator", note:"findtreatment.gov", icon:"💊", cat:"Programs" },
    ],
    jobTraining:[
      { name:"American Job Centers", phone:"877-872-5627", note:"Free career services nationwide", icon:"💼", cat:"Job Training" },
      { name:"Goodwill Industries", phone:"800-741-0186", note:"Local job training programs", icon:"🔧", cat:"Job Training" },
    ],
    quickDests:["Nearest Shelter (call 211)","Nearest Food Bank (call 211)","American Job Center","Community Health Center","Nearest Hospital"],
    assistantPrompt:"You are Haven Quest AI Assistant. Help people experiencing homelessness find shelter, food, medical care, job training, and other services. Always recommend calling 211 for local resources. Crisis: 988, Crisis Text 741741. Be warm, helpful, and non-judgmental.",
  },
};

// Match city/region to regional data
const getRegionalData = (city, state) => {
  const key = Object.keys(REGIONAL_DATA).find(k =>
    k !== "National" && (city.includes(k) || k.includes(city) ||
    (REGIONAL_DATA[k].state === state.substring(0,2).toUpperCase() && Math.random() > 0.5))
  );
  return REGIONAL_DATA[key] || REGIONAL_DATA["National"];
};

const getCityRegion = (city) => {
  if (!city || !city.trim()) return REGIONAL_DATA["National"];
  const c = city.toLowerCase().trim();

  // Exact and partial city matching — order matters, more specific first
  if (c.includes("los angeles") || c==="la" || c.includes("hollywood") || c.includes("venice beach") || c.includes("echo park") || c.includes("skid row") || c.includes("koreatown") || c.includes("compton") || c.includes("inglewood") || c.includes("long beach") || c.includes("pasadena") || c.includes("burbank") || c.includes("glendale") || c.includes("santa monica") || c.includes("culver city") || c.includes("torrance") || c.includes("carson") || c.includes("hawthorne") || c.includes("gardena")) return {...REGIONAL_DATA["Los Angeles"], city:"Los Angeles"};
  if (c.includes("san francisco") || c==="sf" || c.includes("tenderloin") || c.includes("soma") || c.includes("mission district") || c.includes("haight") || c.includes("bayview") || c.includes("daly city") || c.includes("south san francisco")) return {...REGIONAL_DATA["San Francisco"], city:"San Francisco"};
  if (c.includes("san diego") || c.includes("chula vista") || c.includes("el cajon") || c.includes("escondido") || c.includes("national city") || c.includes("oceanside") || c.includes("vista")) return {...REGIONAL_DATA["San Diego"], city:"San Diego"};
  if (c.includes("new york") || c==="nyc" || c.includes("brooklyn") || c.includes("manhattan") || c.includes("bronx") || c.includes("queens") || c.includes("staten island") || c.includes("harlem") || c.includes("bowery") || c.includes("newark") || c.includes("jersey city")) return {...REGIONAL_DATA["New York"], city:"New York"};
  if (c.includes("chicago") || c.includes("evanston") || c.includes("oak park") || c.includes("cicero") || c.includes("berwyn")) return {...REGIONAL_DATA["Chicago"], city:"Chicago"};
  if (c.includes("houston") || c.includes("pasadena, tx") || c.includes("sugar land") || c.includes("pearland") || c.includes("baytown")) return {...REGIONAL_DATA["Houston"], city:"Houston"};

  // Bay Area / Silicon Valley — San Jose and surrounding — use SF resources as closest match, relabel
  if (c.includes("san jose") || c.includes("santa clara") || c.includes("sunnyvale") || c.includes("mountain view") || c.includes("palo alto") || c.includes("fremont") || c.includes("hayward") || c.includes("san leandro") || c.includes("oakland") || c.includes("berkeley") || c.includes("richmond") || c.includes("concord") || c.includes("san mateo") || c.includes("redwood city") || c.includes("santa cruz")) {
    return {...REGIONAL_DATA["San Francisco"], city, resources: REGIONAL_DATA["San Francisco"].resources, emergency:[{ name:"211 Santa Clara County", phone:"211", note:"Bay Area social services 24/7", icon:"📋", cat:"Emergency" }, ...REGIONAL_DATA["San Francisco"].emergency.slice(1)], };
  }

  // Other CA cities — use National but label with entered city
  // Other major metros with no specific data — return National labeled with city name
  return { ...REGIONAL_DATA["National"], city: city.trim() };
};

// ─── PARTNER REGISTRATION WIZARD ─────────────────────────────────────────────
const PartnerRegistration = ({ onBack }) => {
  const TOTAL_STEPS = 5;
  const [step, setStep] = useState(1);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState({});
  const [addingTo, setAddingTo] = useState(null);
  const [newItem, setNewItem] = useState({ name:"", phone:"", addr:"", note:"" });
  const [form, setForm] = useState({
    name:"", email:"", phone:"", state:"California", county:"Los Angeles", city:"",
    isCityOfficial:false, officialRole:"", otherRole:"",
    estimatedPeople:"", regionName:"",
  });
  const [regionResources, setRegionResources] = useState(null);

  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  const OFFICIAL_ROLES = ["City Council","Mayor's Office","Consultant","County Representative","Neighborhood Group / Coalition","Other"];
  const ESTIMATES = ["10 – 99","100 – 249","250 – 1,000","More than 1,000"];

  const counties = COUNTIES_BY_STATE[form.state] || [];
  const cities = CITIES_BY_COUNTY[form.county] || [];

  // Build seeded resources when entering step 5
  const buildRegionResources = () => {
    const reg = getCityRegion(form.city);
    return {
      resources: reg.resources.map((r,i) => ({...r, id:i, active:true, source:"auto"})),
      emergency: [...reg.emergency, ...NATIONAL_RESOURCES.emergency].map((r,i) => ({...r, id:i, active:true, source:i<reg.emergency.length?"auto":"national"})),
      programs: [...reg.programs, ...NATIONAL_RESOURCES.programs].map((r,i) => ({...r, id:i, active:true, source:i<reg.programs.length?"auto":"national"})),
      jobTraining: reg.jobTraining.map((r,i) => ({...r, id:i, active:true, source:"auto"})),
      regionLabel: reg.city,
    };
  };

  const validate = () => {
    const e = {};
    if (step===1) { if(!form.name.trim()) e.name="Organization name required"; if(!form.email.trim()) e.email="Email required"; if(!form.phone.trim()) e.phone="Phone required"; }
    if (step===2) { if(!form.state) e.state="State required"; }
    if (step===3) { if(form.isCityOfficial&&!form.officialRole) e.officialRole="Please select your role"; if(form.officialRole==="Other"&&!form.otherRole.trim()) e.otherRole="Please describe your role"; }
    if (step===4) { if(!form.estimatedPeople) e.estimatedPeople="Please select an estimate"; if(!form.regionName.trim()) e.regionName="Region name required"; }
    setErrors(e); return Object.keys(e).length===0;
  };

  const next = () => {
    if(validate()) {
      if(step===4) { setRegionResources(buildRegionResources()); setStep(5); }
      else if(step<TOTAL_STEPS) setStep(s=>s+1);
      else setDone(true);
    }
  };
  const back = () => { if(step>1) setStep(s=>s-1); else onBack(); };
  const Err = ({k}) => errors[k] ? <div style={{ color:G.RED, fontFamily:G.SANS, fontSize:11, marginTop:4 }}>⚠ {errors[k]}</div> : null;

  const toggleItem = (section, id) => setRegionResources(r => ({...r, [section]: r[section].map(x => x.id===id ? {...x, active:!x.active} : x)}));
  const addItem = (section) => {
    if (!newItem.name.trim()) return;
    setRegionResources(r => ({...r, [section]: [...r[section], {...newItem, id:Date.now(), active:true, source:"manual", cat:r[section][0]?.cat||""}]}));
    setNewItem({ name:"", phone:"", addr:"", note:"" });
    setAddingTo(null);
  };

  const CAT_COLORS = { "🏠 Shelter":G.TEAL, "🍽️ Food":G.GOLD, "🏥 Medical":G.GREEN, "👕 Clothing":G.PURPLE, "💼 Jobs":G.BLUE, "Emergency":G.RED, "Programs":G.PURPLE, "Job Training":G.TEAL };

  const ResourceSection = ({ title, sectionKey, icon, color }) => {
    if (!regionResources) return null;
    const items = regionResources[sectionKey] || [];
    const active = items.filter(x=>x.active).length;
    return (
      <div style={{ marginBottom:16 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
          <div style={{ color:color, fontFamily:G.SANS, fontSize:12, fontWeight:"bold", letterSpacing:"0.06em" }}>{icon} {title.toUpperCase()} ({active}/{items.length})</div>
          <button onClick={()=>setAddingTo(addingTo===sectionKey?null:sectionKey)} style={{ background:`${color}22`, border:`1px solid ${color}44`, borderRadius:8, padding:"4px 10px", color, fontSize:11, cursor:"pointer", fontFamily:G.SANS }}>+ Add</button>
        </div>
        {items.map(item=>(
          <div key={item.id} style={{ background:item.active?G.TILE:G.BG, border:`1px solid ${item.active?G.GRAY2:G.GRAY2+"44"}`, borderRadius:10, padding:"10px 12px", marginBottom:6, display:"flex", alignItems:"flex-start", gap:10, opacity:item.active?1:0.45, transition:"all 0.2s" }}>
            <button onClick={()=>toggleItem(sectionKey,item.id)} style={{ width:22, height:22, borderRadius:6, border:`2px solid ${item.active?color:G.GRAY}`, background:item.active?color:"none", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", flexShrink:0, marginTop:1 }}>
              {item.active&&<svg width="11" height="11" viewBox="0 0 12 12"><path d="M2 6l3 3 5-5" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>}
            </button>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap" }}>
                <span style={{ color:G.WHITE, fontFamily:G.SANS, fontSize:13, fontWeight:"bold" }}>{item.name}</span>
                <span style={{ background:item.source==="manual"?`${G.GOLD}22`:item.source==="national"?`${G.PURPLE}22`:`${G.TEAL}22`, color:item.source==="manual"?G.GOLD:item.source==="national"?G.PURPLE:G.TEAL, borderRadius:6, padding:"1px 6px", fontSize:9, fontFamily:G.SANS }}>
                  {item.source==="manual"?"+ Added":item.source==="national"?"National":"Auto"}
                </span>
              </div>
              {item.phone&&<div style={{ color:G.GOLD, fontFamily:G.SANS, fontSize:11, marginTop:2 }}>📞 {item.phone}</div>}
              {(item.addr||item.note)&&<div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, marginTop:1 }}>{item.addr||item.note}</div>}
            </div>
          </div>
        ))}
        {addingTo===sectionKey&&(
          <div style={{ background:`${color}11`, border:`1px dashed ${color}55`, borderRadius:12, padding:"12px", marginTop:4, animation:"fadeInUp 0.2s ease" }}>
            <div style={{ color:color, fontFamily:G.SANS, fontSize:11, fontWeight:"bold", marginBottom:8 }}>Add {title} Resource</div>
            <input value={newItem.name} onChange={e=>setNewItem(n=>({...n,name:e.target.value}))} placeholder="Name *" style={{...fInput(), marginBottom:6, fontSize:12, padding:"8px 12px"}}/>
            <input value={newItem.phone} onChange={e=>setNewItem(n=>({...n,phone:e.target.value}))} placeholder="Phone (optional)" style={{...fInput(), marginBottom:6, fontSize:12, padding:"8px 12px"}}/>
            <input value={newItem.addr||newItem.note} onChange={e=>setNewItem(n=>({...n,addr:e.target.value,note:e.target.value}))} placeholder="Address or note (optional)" style={{...fInput(), marginBottom:8, fontSize:12, padding:"8px 12px"}}/>
            <div style={{ display:"flex", gap:6 }}>
              <button onClick={()=>addItem(sectionKey)} style={{ flex:2, background:color, border:"none", borderRadius:9, padding:"8px", color:"white", fontFamily:G.SANS, fontSize:12, fontWeight:"bold", cursor:"pointer" }}>Add Resource</button>
              <button onClick={()=>{setAddingTo(null);setNewItem({name:"",phone:"",addr:"",note:""}); }} style={{ flex:1, background:"none", border:`1px solid ${G.GRAY2}`, borderRadius:9, padding:"8px", color:G.GRAY, fontFamily:G.SANS, fontSize:12, cursor:"pointer" }}>Cancel</button>
            </div>
          </div>
        )}
      </div>
    );
  };

  if (done) return <ConfirmationScreen
    title="Application Submitted!" color={G.TEAL}
    sub={`Thank you, ${form.name}! Your partner registration is under review. A Haven Quest administrator will contact you at ${form.email} within 2 business days. Your ${regionResources?.resources.filter(r=>r.active).length||0} resources are ready for approval.`}
    onDone={onBack}/>;

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", background:G.BG }}>
      <ScreenHeader title="Partner Registration" onBack={back}/>
      <WizardProgress step={step} total={TOTAL_STEPS} color={G.TEAL}/>
      <div style={{ flex:1, overflowY:"auto", padding:"20px 16px 16px" }}>

        {/* STEP 1 — CONTACT */}
        {step===1&&<div style={{ animation:"fadeInUp 0.3s ease" }}>
          <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:18, fontWeight:"bold", marginBottom:4 }}>Organization Contact</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, marginBottom:20, lineHeight:1.6 }}>Tell us about your organization. We'll use this to verify your partnership with Haven Quest.</div>
          <div style={fField}><label style={fLabel}>ORGANIZATION NAME *</label><input value={form.name} onChange={e=>set("name",e.target.value)} placeholder="Organization or department name" style={fInput()}/><Err k="name"/></div>
          <div style={fField}><label style={fLabel}>EMAIL ADDRESS *</label><input value={form.email} onChange={e=>set("email",e.target.value)} placeholder="contact@organization.org" type="email" style={fInput()}/><Err k="email"/></div>
          <div style={fField}><label style={fLabel}>PHONE NUMBER *</label><input value={form.phone} onChange={e=>set("phone",e.target.value)} placeholder="(213) 555-0000" type="tel" style={fInput()}/><Err k="phone"/></div>
        </div>}

        {/* STEP 2 — LOCATION */}
        {step===2&&<div style={{ animation:"fadeInUp 0.3s ease" }}>
          <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:18, fontWeight:"bold", marginBottom:4 }}>Service Location</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, marginBottom:20, lineHeight:1.6 }}>Where does your organization operate? This seeds your local resource directory.</div>
          <div style={fField}>
            <label style={fLabel}>STATE *</label>
            <div style={{ position:"relative" }}>
              <select value={form.state} onChange={e=>{set("state",e.target.value);set("county","");set("city","");}} style={fSelect()}>
                <option value="">Select state...</option>
                {US_STATES.map(s=><option key={s} value={s}>{s}</option>)}
              </select>
              <div style={{ position:"absolute", right:14, top:"50%", transform:"translateY(-50%)", color:G.GRAY, pointerEvents:"none", fontSize:11 }}>▼</div>
            </div><Err k="state"/>
          </div>
          <div style={fField}>
            <label style={fLabel}>COUNTY</label>
            <div style={{ position:"relative" }}>
              <select value={form.county} onChange={e=>{set("county",e.target.value);set("city","");}} style={fSelect({opacity:form.state?1:0.5})} disabled={!form.state}>
                <option value="">{form.state?"Select county...":"Select state first"}</option>
                {counties.map(c=><option key={c} value={c}>{c}</option>)}
                {counties.length===0&&form.state&&<option value="other">Enter manually</option>}
              </select>
              <div style={{ position:"absolute", right:14, top:"50%", transform:"translateY(-50%)", color:G.GRAY, pointerEvents:"none", fontSize:11 }}>▼</div>
            </div>
          </div>
          <div style={fField}>
            <label style={fLabel}>CITY *</label>
            {cities.length>0?(
              <div style={{ position:"relative" }}>
                <select value={form.city} onChange={e=>set("city",e.target.value)} style={fSelect({opacity:form.county?1:0.5})} disabled={!form.county}>
                  <option value="">{form.county?"Select city...":"Select county first"}</option>
                  {cities.map(c=><option key={c} value={c}>{c}</option>)}
                </select>
                <div style={{ position:"absolute", right:14, top:"50%", transform:"translateY(-50%)", color:G.GRAY, pointerEvents:"none", fontSize:11 }}>▼</div>
              </div>
            ):(
              <input value={form.city} onChange={e=>set("city",e.target.value)} placeholder="Enter city name" style={fInput()}/>
            )}<Err k="city"/>
          </div>
          {form.state&&form.city&&<div style={{ background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:12, padding:"10px 14px", marginTop:4 }}>
            <div style={{ color:G.TEAL, fontFamily:G.SANS, fontSize:12 }}>📍 <strong>{form.city}{form.county?`, ${form.county} Co.`:""}, {form.state}</strong> — resources will be pre-loaded for this region</div>
          </div>}
        </div>}

        {/* STEP 3 — ROLE */}
        {step===3&&<div style={{ animation:"fadeInUp 0.3s ease" }}>
          <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:18, fontWeight:"bold", marginBottom:4 }}>Your Role</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, marginBottom:20, lineHeight:1.6 }}>Are you affiliated with a city or government office?</div>
          <div style={fField}>
            <label style={fLabel}>ARE YOU A CITY OFFICIAL?</label>
            <div style={{ display:"flex", gap:8, marginBottom:16 }}>
              {["Yes","No"].map(v=><button key={v} onClick={()=>set("isCityOfficial",v==="Yes")} style={{ flex:1, background:((v==="Yes"&&form.isCityOfficial)||(v==="No"&&!form.isCityOfficial))?`${G.TEAL}22`:G.TILE, border:`1.5px solid ${((v==="Yes"&&form.isCityOfficial)||(v==="No"&&!form.isCityOfficial))?G.TEAL:G.GRAY2}`, borderRadius:12, padding:"12px", color:((v==="Yes"&&form.isCityOfficial)||(v==="No"&&!form.isCityOfficial))?G.TEAL:G.WHITE, fontFamily:G.SANS, fontSize:14, cursor:"pointer" }}>{v}</button>)}
            </div>
          </div>
          {form.isCityOfficial&&<div style={{ animation:"fadeInUp 0.2s ease" }}>
            <div style={fField}><label style={fLabel}>YOUR ROLE *</label>{OFFICIAL_ROLES.map(r=><RadioOption key={r} label={r} value={r} selected={form.officialRole===r} onSelect={v=>set("officialRole",v)} color={G.TEAL}/>)}<Err k="officialRole"/></div>
            {form.officialRole==="Other"&&<div style={fField}><label style={fLabel}>DESCRIBE YOUR ROLE *</label><input value={form.otherRole} onChange={e=>set("otherRole",e.target.value)} placeholder="Your title or role..." style={fInput()}/><Err k="otherRole"/></div>}
          </div>}
          {!form.isCityOfficial&&<div style={{ background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}44`, borderRadius:12, padding:"12px 14px" }}>
            <div style={{ color:G.GOLD, fontFamily:G.SANS, fontSize:12, fontWeight:"bold", marginBottom:3 }}>Non-government partners welcome</div>
            <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, lineHeight:1.5 }}>Nonprofits, shelters, churches, and community organizations are all eligible Haven Quest partners.</div>
          </div>}
        </div>}

        {/* STEP 4 — SCALE */}
        {step===4&&<div style={{ animation:"fadeInUp 0.3s ease" }}>
          <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:18, fontWeight:"bold", marginBottom:4 }}>Scale & Region</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, marginBottom:20, lineHeight:1.6 }}>This helps us allocate phone pools and resources. Next step will auto-load your local services.</div>
          <div style={fField}><label style={fLabel}>PEOPLE YOU'RE TRYING TO HELP *</label>{ESTIMATES.map(e=><RadioOption key={e} label={e} value={e} selected={form.estimatedPeople===e} onSelect={v=>set("estimatedPeople",v)} color={G.TEAL}/>)}<Err k="estimatedPeople"/></div>
          <div style={fField}>
            <label style={fLabel}>NAME OF SERVICE REGION *</label>
            <input value={form.regionName} onChange={e=>set("regionName",e.target.value)} placeholder="e.g. Skid Row, East Hollywood, Downtown..." style={fInput()}/>
            <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, marginTop:5 }}>Appears on the admin map as your service zone label.</div>
            <Err k="regionName"/>
          </div>
          {form.city&&<div style={{ background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}44`, borderRadius:12, padding:"12px 14px", marginTop:4 }}>
            <div style={{ color:G.GOLD, fontFamily:G.SANS, fontSize:12, fontWeight:"bold", marginBottom:3 }}>⭐ Next: Review Your Resources</div>
            <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, lineHeight:1.5 }}>We'll auto-load shelters, food, medical, jobs, emergency contacts, and programs for <strong style={{color:G.WHITE}}>{form.city}</strong>. You can check, add, or remove any of them.</div>
          </div>}
        </div>}

        {/* STEP 5 — RESOURCE REVIEW */}
        {step===5&&regionResources&&<div style={{ animation:"fadeInUp 0.3s ease" }}>
          <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:18, fontWeight:"bold", marginBottom:4 }}>Review Your Resources</div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, marginBottom:6, lineHeight:1.6 }}>
            These services were auto-loaded for <strong style={{color:G.TEAL}}>{form.city}</strong>. Check ✓ to include, uncheck to remove, or add your own.
          </div>
          <div style={{ display:"flex", gap:6, marginBottom:16, flexWrap:"wrap" }}>
            <span style={{ background:`${G.TEAL}22`, color:G.TEAL, borderRadius:6, padding:"2px 8px", fontSize:10, fontFamily:G.SANS }}>● Auto-loaded</span>
            <span style={{ background:`${G.PURPLE}22`, color:G.PURPLE, borderRadius:6, padding:"2px 8px", fontSize:10, fontFamily:G.SANS }}>● National</span>
            <span style={{ background:`${G.GOLD}22`, color:G.GOLD, borderRadius:6, padding:"2px 8px", fontSize:10, fontFamily:G.SANS }}>● You added</span>
          </div>
          <ResourceSection title="Shelter & Housing" sectionKey="resources" icon="🏠" color={G.TEAL}/>
          <ResourceSection title="Emergency Contacts" sectionKey="emergency" icon="🚨" color={G.RED}/>
          <ResourceSection title="Programs" sectionKey="programs" icon="📋" color={G.PURPLE}/>
          <ResourceSection title="Job Training" sectionKey="jobTraining" icon="💼" color={G.GOLD}/>
          <div style={{ background:`${G.GREEN}22`, border:`1px solid ${G.GREEN}44`, borderRadius:12, padding:"12px 14px", marginTop:4 }}>
            <div style={{ color:G.GREEN, fontFamily:G.SANS, fontSize:12, fontWeight:"bold", marginBottom:3 }}>✓ {[...regionResources.resources,...regionResources.emergency,...regionResources.programs,...regionResources.jobTraining].filter(r=>r.active).length} resources selected</div>
            <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, lineHeight:1.5 }}>Changes after approval require Super Admin review. Submit to finalize your registration.</div>
          </div>
        </div>}
      </div>

      <div style={{ padding:"12px 16px 16px", display:"flex", gap:10, flexShrink:0, borderTop:`1px solid ${G.GRAY2}` }}>
        {step>1&&<button onClick={back} style={{ flex:1, background:G.TILE, border:`1px solid ${G.GRAY2}`, borderRadius:14, padding:"13px", color:G.WHITE, fontFamily:G.SANS, fontSize:14, cursor:"pointer" }}>← Back</button>}
        <button onClick={next} style={{ flex:2, background:`linear-gradient(135deg,${G.TEAL},#0E5C5C)`, border:"none", borderRadius:14, padding:"13px", color:"white", fontFamily:G.SERIF, fontSize:15, fontWeight:"bold", cursor:"pointer" }}>
          {step===TOTAL_STEPS?"Submit Application ✓":step===4?"Review Resources →":"Continue →"}
        </button>
      </div>
    </div>
  );
};

// ─── PARTICIPANT HOME ─────────────────────────────────────────────────────────
const TILES_CONFIG = [
  { id:"Resources",    label:"Resources",    icon:"🏠" },
  { id:"JobTraining",  label:"Job Training", icon:"💼" },
  { id:"Medical",      label:"Medical",      icon:"❤️" },
  { id:"Programs",     label:"Programs",     icon:"📋" },
  { id:"Directions",   label:"Directions",   icon:"🧭" },
  { id:"Weather",      label:"Weather",      icon:"⛅" },
  { id:"Camera",       label:"Camera",       icon:"📷" },
  { id:"Appointments", label:"Appointments", icon:"📅" },
  { id:"Web",          label:"Web",          icon:"🌐" },
  { id:"Settings",     label:"Settings",     icon:"⚙️", gold:true },
  { id:"Emergency",    label:"Emergency",    icon:"🚨", red:true },
  { id:"Music",        label:"Music",        icon:"🎵" },
  { id:"Call",         label:"Call",         icon:"📞" },
  { id:"Text",         label:"Text",         icon:"💬" },
  { id:"Assistant",    label:"Assistant",    icon:"⭐", gold:true },
];

const ParticipantHome = ({ onNavigate, participant }) => {
  const [pressed, setPressed] = useState(null);
  const reg = participant?.regionData;
  const city = participant?.city || reg?.city;
  const firstName = participant?.firstName;

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", background:G.BG, overflowY:"auto" }}>
      <div style={{ display:"flex", justifyContent:"space-between", padding:"10px 18px 4px", fontFamily:G.SANS, fontSize:12, color:G.WHITE }}>
        <span style={{ fontWeight:600 }}>9:41</span>
        <span style={{ fontSize:12 }}>100% ▮</span>
      </div>
      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", padding:"10px 0 12px" }}>
        <HQLogoSVG size={60} showText/>
      </div>

      {/* ── Participant welcome banner (shown after sign up) ── */}
      {participant && city && (
        <div style={{ margin:"0 12px 12px", background:`linear-gradient(135deg,${G.GOLD}22,${G.GOLD}11)`, border:`1px solid ${G.GOLD}44`, borderRadius:16, padding:"12px 16px", animation:"fadeInUp 0.4s ease" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
            <div style={{ color:G.GOLD, fontFamily:G.SERIF, fontSize:14, fontWeight:"bold" }}>
              Welcome{firstName ? `, ${firstName}` : ""}! 👋
            </div>
            <div style={{ background:`${G.GREEN}22`, border:`1px solid ${G.GREEN}44`, borderRadius:8, padding:"2px 8px" }}>
              <span style={{ color:G.GREEN, fontSize:10, fontFamily:G.SANS }}>📍 {city}</span>
            </div>
          </div>
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, lineHeight:1.5, marginBottom:10 }}>
            {reg?.resources?.length||0} shelters · {reg?.jobTraining?.length||0} job programs · {reg?.emergency?.length||0} emergency contacts pre-loaded for your area.
          </div>
          {/* Quick resource strip */}
          <div style={{ display:"flex", gap:6, overflowX:"auto", paddingBottom:2 }}>
            {[
              { label:"🏠 Shelter", screen:"Resources", color:G.TEAL },
              { label:"🏥 Medical", screen:"Medical", color:G.GREEN },
              { label:"💼 Jobs", screen:"JobTraining", color:G.BLUE },
              { label:"📋 Programs", screen:"Programs", color:G.PURPLE },
              { label:"🚨 Emergency", screen:"Emergency", color:G.RED },
            ].map((q,i)=>(
              <button key={i} onClick={()=>onNavigate(q.screen)} style={{ background:`${q.color}22`, border:`1px solid ${q.color}44`, borderRadius:10, padding:"6px 12px", color:q.color, fontFamily:G.SANS, fontSize:11, cursor:"pointer", whiteSpace:"nowrap", flexShrink:0, fontWeight:"bold" }}>
                {q.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Main tile grid ── */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, padding:"0 12px 16px" }}>
        {TILES_CONFIG.map((tile,i)=>(
          <button key={tile.id}
            onMouseDown={()=>setPressed(tile.id)} onMouseUp={()=>setPressed(null)} onMouseLeave={()=>setPressed(null)}
            onClick={()=>onNavigate(tile.id)}
            style={{ background:pressed===tile.id?G.TILE2:G.TILE, borderRadius:18, border:`1px solid ${tile.gold?G.GOLD+"44":tile.red?G.RED+"44":G.GRAY2}`, padding:"18px 8px 12px", display:"flex", flexDirection:"column", alignItems:"center", gap:8, cursor:"pointer", transition:"all 0.12s ease", transform:pressed===tile.id?"scale(0.94)":"scale(1)", boxShadow:tile.gold?`0 0 20px ${G.GOLD}22`:tile.red?`0 0 14px ${G.RED}18`:"none", animation:`fadeInUp 0.35s ${i*0.035}s both` }}>
            <span style={{ fontSize:26 }}>{tile.icon}</span>
            <span style={{ color:tile.red?G.RED:G.WHITE, fontSize:12, fontFamily:G.SANS, textAlign:"center", lineHeight:1.2 }}>{tile.label}</span>
          </button>
        ))}
      </div>

      {/* ── Sign up CTA (only shown when not yet registered) ── */}
      {!participant&&<div style={{ padding:"0 12px 12px" }}>
        <button onClick={()=>onNavigate("SignUp")} style={{ width:"100%", background:`linear-gradient(135deg,${G.GOLD}22,${G.GOLD}11)`, border:`1px solid ${G.GOLD}55`, borderRadius:16, padding:"14px", display:"flex", alignItems:"center", justifyContent:"center", gap:10, cursor:"pointer" }}>
          <span style={{ fontSize:18 }}>✏️</span>
          <span style={{ color:G.GOLD, fontFamily:G.SERIF, fontSize:14, fontWeight:"bold" }}>New? Sign Up for Haven Quest</span>
        </button>
      </div>}

      <div style={{ textAlign:"center", padding:"0 20px 20px", color:G.GRAY, fontSize:11, fontFamily:G.SANS, fontStyle:"italic" }}>
        The journey to housing starts with a connection
      </div>
    </div>
  );
};

// ─── PARTICIPANT APP ──────────────────────────────────────────────────────────
const SettingsScreen = ({ onBack }) => {
  const { apiKey, setApiKey } = useGoogleMaps();
  const [draft, setDraft] = useState(apiKey);
  const [saved, setSaved] = useState(false);
  const save = () => { setApiKey(draft.trim()); setSaved(true); setTimeout(()=>setSaved(false),2500); };
  const clear = () => { setApiKey(""); setDraft(""); };

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", background:G.BG }}>
      <ScreenHeader title="Settings" onBack={onBack}/>
      <div style={{ flex:1, overflowY:"auto", padding:"16px 12px", display:"flex", flexDirection:"column", gap:14 }}>

        {/* Maps API key — primary card */}
        <div style={{ background:G.TILE, borderRadius:18, border:`1px solid ${apiKey?G.GREEN+"44":G.GOLD+"44"}`, padding:"18px 16px", boxShadow:apiKey?`0 0 20px ${G.GREEN}11`:`0 0 20px ${G.GOLD}11` }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
            <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:16, fontWeight:"bold" }}>🗺️ Google Maps</div>
            {apiKey
              ? <span style={{ background:`${G.GREEN}22`, border:`1px solid ${G.GREEN}44`, borderRadius:10, padding:"3px 10px", color:G.GREEN, fontSize:11, fontFamily:G.SANS }}>● Active</span>
              : <span style={{ background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}44`, borderRadius:10, padding:"3px 10px", color:G.GOLD, fontSize:11, fontFamily:G.SANS }}>○ Not set up</span>
            }
          </div>

          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, lineHeight:1.7, marginBottom:14 }}>
            Enables live maps, turn-by-turn directions, and resource location pins on the Directions, Resources, and Appointments screens.
          </div>

          {/* Step-by-step instructions */}
          <div style={{ background:"#111", borderRadius:12, padding:"12px 14px", marginBottom:14 }}>
            <div style={{ color:G.GOLD, fontFamily:G.SANS, fontSize:11, fontWeight:"bold", letterSpacing:"0.06em", marginBottom:8 }}>HOW TO GET YOUR API KEY</div>
            {[
              ["1", "Go to", "console.cloud.google.com", "https://console.cloud.google.com"],
              ["2", "Create a project (or select existing)", null, null],
              ["3", "Enable these 4 APIs:", "Maps JS · Places · Directions · Embed", null],
              ["4", "Go to Credentials → Create Credentials → API Key", null, null],
              ["5", "Copy the key and paste it below", null, null],
            ].map(([n, text, link, href], i) => (
              <div key={i} style={{ display:"flex", gap:10, alignItems:"flex-start", marginBottom:6 }}>
                <div style={{ width:20, height:20, borderRadius:"50%", background:`${G.GOLD}33`, border:`1px solid ${G.GOLD}55`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, marginTop:1 }}>
                  <span style={{ color:G.GOLD, fontSize:10, fontFamily:G.SANS, fontWeight:"bold" }}>{n}</span>
                </div>
                <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, lineHeight:1.5 }}>
                  {text}{" "}
                  {link && href && <a href={href} target="_blank" rel="noreferrer" style={{ color:G.TEAL, textDecoration:"none" }}>{link}</a>}
                  {link && !href && <span style={{ color:G.WHITE }}>{link}</span>}
                </div>
              </div>
            ))}
          </div>

          {/* Key input */}
          <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:11, marginBottom:6 }}>PASTE YOUR API KEY</div>
          <input
            value={draft}
            onChange={e=>setDraft(e.target.value)}
            placeholder="AIza..."
            style={{ width:"100%", background:"#111", border:`1px solid ${draft?G.GOLD:G.GRAY2}`, borderRadius:12, padding:"12px 14px", color:G.WHITE, fontFamily:"monospace", fontSize:13, outline:"none", boxSizing:"border-box", marginBottom:10 }}
          />
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={save} disabled={!draft.trim()} style={{ flex:1, background:draft.trim()?`linear-gradient(135deg,${G.GOLD},#B8860B)`:G.GRAY2, border:"none", borderRadius:12, padding:"12px", color:"white", fontFamily:G.SERIF, fontSize:14, fontWeight:"bold", cursor:draft.trim()?"pointer":"not-allowed" }}>
              {saved ? "✓ Saved! Maps are active" : "Save API Key"}
            </button>
            {apiKey && <button onClick={clear} style={{ background:`${G.RED}22`, border:`1px solid ${G.RED}44`, borderRadius:12, padding:"12px 16px", color:G.RED, fontFamily:G.SANS, fontSize:13, cursor:"pointer" }}>Remove</button>}
          </div>
        </div>

        {/* What unlocks */}
        <div style={{ background:G.TILE, borderRadius:16, border:`1px solid ${G.GRAY2}`, padding:"14px 16px" }}>
          <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:14, fontWeight:"bold", marginBottom:10 }}>What maps unlocks</div>
          {[
            ["🧭", "Directions", "Embedded route maps + walk/bus/ride modes"],
            ["🏠", "Resources", "Map view with color-coded pins by category"],
            ["📅", "Appointments", "Tap any appointment to see it on a map"],
            ["🏢", "Partner Admin", "Live participant location map"],
          ].map(([icon, screen, desc], i) => (
            <div key={i} style={{ display:"flex", gap:12, alignItems:"flex-start", paddingBottom:10, borderBottom:i<3?`1px solid ${G.GRAY2}`:"none", marginBottom:i<3?10:0 }}>
              <span style={{ fontSize:20, flexShrink:0 }}>{icon}</span>
              <div>
                <div style={{ color:G.WHITE, fontFamily:G.SANS, fontSize:13, fontWeight:"bold" }}>{screen}</div>
                <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:12, marginTop:2 }}>{desc}</div>
              </div>
              <div style={{ marginLeft:"auto", width:8, height:8, borderRadius:"50%", background:apiKey?G.GREEN:G.GRAY2, marginTop:6, flexShrink:0 }}/>
            </div>
          ))}
        </div>

        {/* Privacy note */}
        <div style={{ background:`${G.BLUE}11`, border:`1px solid ${G.BLUE}22`, borderRadius:12, padding:"10px 14px" }}>
          <div style={{ color:G.TEAL, fontFamily:G.SANS, fontSize:11, lineHeight:1.6 }}>
            🔒 Your API key is stored in memory only and never saved to a server or database. It will be cleared when you close this tab.
          </div>
        </div>

      </div>
    </div>
  );
};

const ParticipantApp = () => {
  const [screen, setScreen] = useState("home");
  const [participant, setParticipant] = useState(null);

  const handleSignUpComplete = (data) => {
    setParticipant(data);
    setScreen("home");
  };

  const map = {
    Resources:ResourcesScreen, JobTraining:JobTrainingScreen, Medical:MedicalScreen,
    Programs:ProgramsScreen, Directions:DirectionsScreen, Weather:WeatherScreen,
    Appointments:AppointmentsScreen, Assistant:AssistantScreen, Emergency:EmergencyScreen,
    Settings:SettingsScreen,
  };
  const Screen = map[screen];

  if (screen==="SignUp") return <ParticipantSignUp onBack={()=>setScreen("home")} onComplete={handleSignUpComplete}/>;
  if (screen==="home") return <ParticipantHome onNavigate={setScreen} participant={participant}/>;
  if (Screen) return <Screen onBack={()=>setScreen("home")} regionData={participant?.regionData}/>;
  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", background:G.BG }}>
      <ScreenHeader title={screen} onBack={()=>setScreen("home")}/>
      <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:16, padding:24 }}>
        <HQLogoSVG size={48} showText/>
        <div style={{ color:G.GOLD, fontFamily:G.SERIF, fontSize:18 }}>{screen}</div>
        <div style={{ color:G.GRAY, fontFamily:G.SANS, fontSize:13, textAlign:"center", lineHeight:1.6 }}>Coming soon. For immediate help call <strong style={{ color:G.WHITE }}>211</strong>.</div>
      </div>
    </div>
  );
};

// ─── PARTNER ADMIN ────────────────────────────────────────────────────────────
const PartnerAdmin = ({ onSignOut }) => {
  const { apiKey: apiKeyCtx } = useGoogleMaps();
  const [tab, setTab] = useState("map");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [showMapSettings, setShowMapSettings] = useState(false);
  const participants = [
    { id:"P001", name:"Marcus T.", zone:"Downtown", status:"active", lastSeen:"2 hrs ago", phone:"213-555-0101", shelter:"Union Rescue Mission", progress:65, needs:["Medical","Job Training"] },
    { id:"P002", name:"Sarah J.", zone:"Skid Row", status:"active", lastSeen:"30 min ago", phone:"213-555-0102", shelter:"Midnight Mission", progress:40, needs:["Housing","Mental Health"] },
    { id:"P003", name:"David R.", zone:"Hollywood", status:"inactive", lastSeen:"3 days ago", phone:"213-555-0103", shelter:"Unhoused", progress:15, needs:["Emergency Shelter","Food"] },
    { id:"P004", name:"Maria G.", zone:"Westlake", status:"active", lastSeen:"1 hr ago", phone:"213-555-0104", shelter:"PATH Program", progress:80, needs:["Job Placement"] },
    { id:"P005", name:"James W.", zone:"South LA", status:"program", lastSeen:"Today", phone:"213-555-0105", shelter:"Transitional Housing", progress:90, needs:["Permanent Housing"] },
    { id:"P006", name:"Aisha K.", zone:"Koreatown", status:"active", lastSeen:"4 hrs ago", phone:"213-555-0106", shelter:"St. Joseph Center", progress:55, needs:["Childcare","Jobs"] },
  ];
  const statusColor = { active:G.GREEN, inactive:G.RED, program:G.GOLD };
  const filtered = participants.filter(p=>p.name.toLowerCase().includes(search.toLowerCase())||p.phone.includes(search)||p.zone.toLowerCase().includes(search.toLowerCase()));
  const stats = [{label:"Active",val:4,color:G.GREEN},{label:"Inactive",val:1,color:G.RED},{label:"In Program",val:1,color:G.GOLD},{label:"Phones",val:6,color:G.TEAL}];
  return (
    <div style={{ height:"100%", background:"#0D1117", display:"flex", flexDirection:"column", fontFamily:G.SANS }}>
      {showMapSettings && <MapsSettingsPanel onClose={()=>setShowMapSettings(false)}/>}
      <div style={{ background:"#161B22", borderBottom:"1px solid #30363D", padding:"12px 16px", flexShrink:0 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <HQLogoSVG size={32}/>
            <div>
              <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:14, fontWeight:"bold" }}>Partner Admin</div>
              <div style={{ color:G.GRAY, fontSize:11 }}>Service Zone · {participants.length} Participants</div>
            </div>
          </div>
          <div style={{ display:"flex", gap:6, alignItems:"center" }}>
            <button onClick={()=>setShowMapSettings(true)} style={{ background:apiKeyCtx?`${G.GREEN}22`:`${G.GOLD}22`, border:`1px solid ${apiKeyCtx?G.GREEN:G.GOLD}44`, borderRadius:8, padding:"4px 10px", cursor:"pointer" }}>
              <span style={{ color:apiKeyCtx?G.GREEN:G.GOLD, fontSize:11, fontFamily:G.SANS }}>{apiKeyCtx?"🗺️ Live":"🗺️ Setup"}</span>
            </button>
            <button onClick={onSignOut} style={{ background:"none", border:"1px solid #30363D", borderRadius:8, padding:"5px 10px", color:G.GRAY, fontSize:12, cursor:"pointer" }}>Sign Out</button>
          </div>
        </div>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
          {stats.map(s=><div key={s.label} style={{ background:`${s.color}22`, border:`1px solid ${s.color}44`, borderRadius:10, padding:"4px 10px", fontSize:11, color:s.color }}><strong>{s.val}</strong> {s.label}</div>)}
        </div>
      </div>
      <div style={{ display:"flex", background:"#161B22", borderBottom:"1px solid #30363D", flexShrink:0 }}>
        {[{id:"map",l:"🗺️ Map"},{id:"list",l:"👥 Participants"},{id:"phones",l:"📱 Phones"},{id:"alerts",l:"🔔 Alerts"}].map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)} style={{ flex:1, background:"none", border:"none", borderBottom:`2px solid ${tab===t.id?G.GOLD:"transparent"}`, padding:"10px 4px", color:tab===t.id?G.GOLD:G.GRAY, fontSize:11, cursor:"pointer" }}>{t.l}</button>
        ))}
      </div>
      <div style={{ flex:1, overflowY:"auto", position:"relative" }}>
        {tab==="map"&&<div style={{ padding:12 }}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍  Search participants..." style={{ width:"100%", background:"#161B22", border:"1px solid #30363D", borderRadius:10, padding:"9px 12px", color:G.WHITE, fontSize:13, outline:"none", boxSizing:"border-box", marginBottom:10 }}/>
          <GoogleMapEmbed
            center={{ lat:34.0522, lng:-118.2437 }}
            zoom={13}
            height={220}
            markers={participants.map((p,i)=>({
              position:{ lat:34.0522+(Math.sin(i*1.3)*0.018), lng:-118.2437+(Math.cos(i*1.7)*0.022) },
              title:p.name,
              label:`${p.name} · ${p.zone} · ${p.status}`,
              color:statusColor[p.status],
            }))}
            style={{ marginBottom:10, borderRadius:14 }}
          />
          {!apiKeyCtx && (
            <button onClick={()=>setShowMapSettings(true)} style={{ width:"100%", background:`${G.GOLD}11`, border:`1px dashed ${G.GOLD}44`, borderRadius:10, padding:"10px", cursor:"pointer", marginBottom:10 }}>
              <span style={{ color:G.GOLD, fontFamily:G.SANS, fontSize:12, fontWeight:"bold" }}>🗺️ Add Google Maps API Key to enable live participant map →</span>
            </button>
          )}
          {filtered.map((p,i)=><div key={i} onClick={()=>setSelected(p)} style={{ background:"#161B22", borderRadius:12, padding:"10px 14px", border:`1px solid ${selected?.id===p.id?G.GOLD:"#30363D"}`, cursor:"pointer", display:"flex", alignItems:"center", gap:12, marginBottom:8, animation:`fadeInUp 0.3s ${i*0.04}s both` }}>
            <div style={{ width:34, height:34, borderRadius:"50%", background:`${statusColor[p.status]}33`, border:`2px solid ${statusColor[p.status]}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:14 }}>👤</div>
            <div style={{ flex:1 }}>
              <div style={{ color:G.WHITE, fontSize:13, fontWeight:"bold" }}>{p.name}</div>
              <div style={{ color:G.GRAY, fontSize:11 }}>{p.zone} · {p.lastSeen}</div>
            </div>
            <div style={{ textAlign:"right" }}>
              <div style={{ color:statusColor[p.status], fontSize:10 }}>● {p.status}</div>
              <div style={{ color:G.GRAY, fontSize:11, marginTop:2 }}>{p.progress}%</div>
            </div>
          </div>)}
        </div>}
        {selected&&tab==="map"&&<div style={{ position:"absolute", bottom:0, left:0, right:0, background:"#161B22", borderRadius:"20px 20px 0 0", border:`1px solid ${G.GOLD}44`, padding:16, animation:"slideUp 0.3s ease", zIndex:10 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
            <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:17, fontWeight:"bold" }}>{selected.name}</div>
            <button onClick={()=>setSelected(null)} style={{ background:"none", border:"none", color:G.GRAY, fontSize:18, cursor:"pointer" }}>✕</button>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:10 }}>
            {[["Zone",selected.zone],["Phone",selected.phone],["Shelter",selected.shelter],["ID",selected.id]].map(([k,v])=><div key={k}><div style={{ color:G.GRAY, fontSize:10, marginBottom:2 }}>{k}</div><div style={{ color:G.WHITE, fontSize:12 }}>{v}</div></div>)}
          </div>
          <div style={{ background:G.GRAY2, borderRadius:6, height:8, overflow:"hidden", marginBottom:6 }}>
            <div style={{ height:"100%", width:`${selected.progress}%`, background:`linear-gradient(90deg,${G.GOLD},${G.GREEN})`, borderRadius:6 }}/>
          </div>
          <div style={{ color:G.GRAY, fontSize:10, marginBottom:10 }}>{selected.progress}% toward stable housing</div>
          <div style={{ display:"flex", gap:6, marginBottom:10 }}>{selected.needs.map((n,i)=><Tag key={i} label={n} color={G.RED}/>)}</div>
          <div style={{ display:"flex", gap:8 }}>
            <button style={{ flex:1, background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:10, padding:"9px", color:G.TEAL, fontSize:12, cursor:"pointer" }}>💬 Message</button>
            <button style={{ flex:1, background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}44`, borderRadius:10, padding:"9px", color:G.GOLD, fontSize:12, cursor:"pointer" }}>📅 Schedule</button>
            <button style={{ flex:1, background:`${G.PURPLE}22`, border:`1px solid ${G.PURPLE}44`, borderRadius:10, padding:"9px", color:G.PURPLE, fontSize:12, cursor:"pointer" }}>📋 Profile</button>
          </div>
        </div>}
        {tab==="list"&&<div style={{ padding:12 }}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍  Search..." style={{ width:"100%", background:"#161B22", border:"1px solid #30363D", borderRadius:10, padding:"9px 12px", color:G.WHITE, fontSize:13, outline:"none", boxSizing:"border-box", marginBottom:10 }}/>
          {filtered.map((p,i)=><div key={i} style={{ background:"#161B22", borderRadius:12, padding:"12px 14px", border:"1px solid #30363D", marginBottom:8 }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
              <div style={{ color:G.WHITE, fontSize:14, fontWeight:"bold", fontFamily:G.SERIF }}>{p.name}</div>
              <Tag label={p.status} color={statusColor[p.status]}/>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:4, marginBottom:8 }}>
              <div style={{ color:G.GRAY, fontSize:11 }}>📍 {p.zone}</div>
              <div style={{ color:G.GRAY, fontSize:11 }}>📞 {p.phone}</div>
              <div style={{ color:G.GRAY, fontSize:11 }}>🏠 {p.shelter}</div>
              <div style={{ color:G.GRAY, fontSize:11 }}>🕐 {p.lastSeen}</div>
            </div>
            <div style={{ background:G.GRAY2, borderRadius:4, height:6, overflow:"hidden", marginBottom:8 }}>
              <div style={{ height:"100%", width:`${p.progress}%`, background:`linear-gradient(90deg,${G.GOLD},${G.GREEN})` }}/>
            </div>
            <div style={{ display:"flex", gap:6 }}>
              <button style={{ flex:1, background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:8, padding:"6px", color:G.TEAL, fontSize:11, cursor:"pointer" }}>Message</button>
              <button style={{ flex:1, background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}44`, borderRadius:8, padding:"6px", color:G.GOLD, fontSize:11, cursor:"pointer" }}>Profile</button>
            </div>
          </div>)}
        </div>}
        {tab==="phones"&&<div style={{ padding:12 }}>
          <div style={{ background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:12, padding:"10px 14px", marginBottom:10 }}>
            <div style={{ color:G.TEAL, fontSize:12, fontWeight:"bold" }}>📱 Phone Pool: 6 / 10 Assigned</div>
            <div style={{ background:G.GRAY2, borderRadius:4, height:6, marginTop:6, overflow:"hidden" }}><div style={{ height:"100%", width:"60%", background:G.TEAL }}/></div>
          </div>
          {participants.map((p,i)=><div key={i} style={{ background:"#161B22", borderRadius:12, padding:"12px 14px", border:"1px solid #30363D", display:"flex", alignItems:"center", gap:12, marginBottom:8 }}>
            <span style={{ fontSize:20 }}>📱</span>
            <div style={{ flex:1 }}><div style={{ color:G.WHITE, fontSize:13, fontWeight:"bold" }}>{p.name}</div><div style={{ color:G.GRAY, fontSize:11 }}>{p.phone} · {p.lastSeen}</div></div>
            <div style={{ width:8, height:8, borderRadius:"50%", background:p.status==="inactive"?G.RED:G.GREEN }}/>
          </div>)}
          <button style={{ width:"100%", background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}44`, borderRadius:12, padding:"12px", color:G.GOLD, fontSize:13, cursor:"pointer", fontFamily:G.SERIF, marginTop:4 }}>+ Assign New Phone</button>
        </div>}
        {tab==="alerts"&&<div style={{ padding:12 }}>
          {[
            { time:"2 hrs ago", msg:"David R. hasn't checked in for 3 days", color:G.RED },
            { time:"4 hrs ago", msg:"Sarah J. has a medical appointment tomorrow", color:G.GOLD },
            { time:"Today", msg:"Maria G. completed Job Training intake", color:G.GREEN },
            { time:"Yesterday", msg:"James W. moved to transitional housing ✓", color:G.GREEN },
            { time:"2 days ago", msg:"New resource: St. Joseph Center meals added", color:G.TEAL },
          ].map((a,i)=><div key={i} style={{ background:"#161B22", borderRadius:12, padding:"12px 14px", border:`1px solid ${a.color}33`, borderLeft:`3px solid ${a.color}`, marginBottom:8 }}>
            <div style={{ color:a.color, fontSize:10, marginBottom:3 }}>{a.time}</div>
            <div style={{ color:G.WHITE, fontSize:13 }}>{a.msg}</div>
          </div>)}
        </div>}
      </div>
    </div>
  );
};

// ─── SUPER ADMIN ──────────────────────────────────────────────────────────────
const SuperAdmin = ({ onSignOut }) => {
  const [tab, setTab] = useState("overview");
  const [planView, setPlanView] = useState("gantt");

  const partners = [
    { name:"PATH Downtown", region:"Downtown LA", participants:48, phones:42, status:"active" },
    { name:"Union Rescue Mission", region:"Skid Row", participants:124, phones:98, status:"active" },
    { name:"St. Joseph Center", region:"Westside LA", participants:67, phones:55, status:"active" },
    { name:"Chrysalis", region:"Multiple Zones", participants:89, phones:72, status:"active" },
    { name:"New Horizons", region:"South LA", participants:31, phones:25, status:"pending" },
    { name:"Community Bridge", region:"East LA", participants:0, phones:0, status:"pending" },
  ];
  const metrics = [
    { label:"Total Participants", val:"359", icon:"👥", color:G.GOLD, delta:"+12 this week" },
    { label:"Partners Active", val:"4", icon:"🏢", color:G.TEAL, delta:"2 pending" },
    { label:"Phones Deployed", val:"292", icon:"📱", color:G.GREEN, delta:"81% utilization" },
    { label:"Housed This Month", val:"23", icon:"🏠", color:G.PURPLE, delta:"+8 vs last month" },
  ];

  // ── GANTT DATA ──
  const ganttPhases = [
    { phase:"Phase 1 — Foundation", color:G.TEAL, weeks:[1,6], tasks:[
      { name:"MongoDB Atlas + schemas", weeks:[1,2], color:G.TEAL },
      { name:"Firebase Auth + Realtime DB", weeks:[1,2], color:"#E37400" },
      { name:"Node.js API routes", weeks:[2,4], color:"#1A3A6E" },
      { name:"React Native shell", weeks:[1,3], color:G.TEAL },
      { name:"Emergency + AI Assistant", weeks:[3,4], color:G.GOLD },
      { name:"Partner Admin login", weeks:[4,5], color:G.PURPLE },
      { name:"Railway deploy", weeks:[5,6], color:G.RED },
      { name:"Google Maps API setup", weeks:[5,6], color:"#1A7A3E" },
    ]},
    { phase:"Phase 2 — Core Features", color:G.GOLD, weeks:[7,14], tasks:[
      { name:"All 15 participant screens", weeks:[7,10], color:G.GOLD },
      { name:"Web forms engine", weeks:[8,11], color:G.TEAL },
      { name:"Twilio SMS + SendGrid", weeks:[9,10], color:G.RED },
      { name:"Partner Admin map", weeks:[9,11], color:G.PURPLE },
      { name:"Phone pool management", weeks:[10,11], color:"#1A3A6E" },
      { name:"Push notifications FCM", weeks:[11,12], color:"#E37400" },
      { name:"Offline mode + caching", weeks:[11,13], color:"#1A7A3E" },
      { name:"App Store submission", weeks:[13,14], color:G.GOLD },
    ]},
    { phase:"Phase 3 — Integration", color:G.PURPLE, weeks:[15,24], tasks:[
      { name:"HMIS API integration", weeks:[15,18], color:G.PURPLE },
      { name:"USPS Informed Delivery", weeks:[15,17], color:"#1A3A6E" },
      { name:"Super Admin API Engine", weeks:[16,19], color:G.PURPLE },
      { name:"Spreadsheet upload", weeks:[17,19], color:G.TEAL },
      { name:"Mutual Aid connector", weeks:[18,20], color:"#1A7A3E" },
      { name:"Analytics dashboard", weeks:[19,21], color:G.GOLD },
      { name:"Spanish translation", weeks:[20,22], color:"#E37400" },
      { name:"Security audit", weeks:[21,23], color:G.RED },
      { name:"HIPAA review + Launch 🚀", weeks:[23,24], color:G.GOLD },
    ]},
  ];
  const totalWeeks = 24;
  const weeks = Array.from({length:totalWeeks},(_,i)=>i+1);

  // ── ARCH DATA ──
  const archLayers = [
    { label:"USER LAYER", color:G.GOLD, nodes:[{label:"Participant",sub:"Mobile App",icon:"👤"},{label:"Partner Admin",sub:"Web/Mobile",icon:"🏢"},{label:"Super Admin",sub:"Web Dashboard",icon:"⚙️"}] },
    { label:"FRONTEND", color:G.TEAL, nodes:[{label:"React Native",sub:"Expo SDK",icon:"📱"},{label:"React Web",sub:"Admin Dashboard",icon:"🌐"}] },
    { label:"BACKEND API", color:"#1A3A6E", nodes:[{label:"Node.js + Express",sub:"REST API",icon:"⚡"},{label:"Auth Middleware",sub:"JWT + RBAC",icon:"🔐"},{label:"WebSocket",sub:"Realtime",icon:"🔄"}] },
    { label:"SERVICES", color:"#1A7A3E", nodes:[{label:"Firebase",sub:"Auth · DB · FCM",icon:"🔥"},{label:"MongoDB Atlas",sub:"Primary DB",icon:"🍃"},{label:"File Storage",sub:"S3 / Firebase",icon:"🗄️"}] },
    { label:"INTEGRATIONS", color:G.PURPLE, nodes:[{label:"Google Maps",sub:"Directions",icon:"🗺️"},{label:"Claude AI",sub:"Anthropic",icon:"⭐"},{label:"Twilio",sub:"SMS · 2FA",icon:"📲"},{label:"HMIS",sub:"Clarity API",icon:"🏛️"},{label:"USPS",sub:"Mail Alerts",icon:"📬"}] },
    { label:"INFRASTRUCTURE", color:G.RED, nodes:[{label:"Railway/AWS",sub:"Hosting",icon:"☁️"},{label:"GitHub Actions",sub:"CI/CD",icon:"🔧"},{label:"Sentry",sub:"Monitoring",icon:"🛡️"}] },
  ];

  return (
    <div style={{ height:"100%", background:"#080B10", display:"flex", flexDirection:"column", fontFamily:G.SANS }}>
      <div style={{ background:"linear-gradient(135deg,#0D1117,#161B22)", borderBottom:"1px solid #30363D", padding:"12px 16px", flexShrink:0 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <HQLogoSVG size={32}/>
            <div>
              <div style={{ color:G.GOLD, fontFamily:G.SERIF, fontSize:15, fontWeight:"bold" }}>Super Admin</div>
              <div style={{ color:G.GRAY, fontSize:11 }}>Haven Quest Inc. · Los Angeles</div>
            </div>
          </div>
          <button onClick={onSignOut} style={{ background:"none", border:"1px solid #30363D", borderRadius:8, padding:"5px 10px", color:G.GRAY, fontSize:12, cursor:"pointer" }}>Sign Out</button>
        </div>
      </div>
      <div style={{ display:"flex", background:"#0D1117", borderBottom:"1px solid #30363D", overflowX:"auto", flexShrink:0 }}>
        {[{id:"overview",l:"📊 Overview"},{id:"partners",l:"🏢 Partners"},{id:"api",l:"⚙️ API Engine"},{id:"upload",l:"📤 Upload"},{id:"hmis",l:"🏛️ HMIS"},{id:"planning",l:"📅 Planning"}].map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)} style={{ background:"none", border:"none", borderBottom:`2px solid ${tab===t.id?G.GOLD:"transparent"}`, padding:"10px 12px", color:tab===t.id?G.GOLD:G.GRAY, fontSize:11, cursor:"pointer", whiteSpace:"nowrap" }}>{t.l}</button>
        ))}
      </div>

      <div style={{ flex:1, overflowY:"auto" }}>

        {/* OVERVIEW */}
        {tab==="overview"&&<div style={{ padding:12 }}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:12 }}>
            {metrics.map((m,i)=><div key={i} style={{ background:"#161B22", border:`1px solid ${m.color}33`, borderRadius:14, padding:"14px 12px", animation:`fadeInUp 0.3s ${i*0.06}s both` }}>
              <div style={{ fontSize:20, marginBottom:4 }}>{m.icon}</div>
              <div style={{ color:m.color, fontFamily:G.SERIF, fontSize:22, fontWeight:"bold" }}>{m.val}</div>
              <div style={{ color:G.GRAY, fontSize:11, marginTop:2 }}>{m.label}</div>
              <div style={{ color:`${m.color}BB`, fontSize:10, marginTop:3 }}>{m.delta}</div>
            </div>)}
          </div>
          <div style={{ background:"#161B22", border:"1px solid #30363D", borderRadius:14, padding:14, marginBottom:10 }}>
            <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:14, fontWeight:"bold", marginBottom:10 }}>Weekly Activity</div>
            <div style={{ display:"flex", alignItems:"flex-end", gap:4, height:80 }}>
              {[45,62,38,71,58,80,65].map((v,i)=><div key={i} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
                <div style={{ width:"100%", height:`${v}%`, background:`linear-gradient(180deg,${G.GOLD},${G.GOLD}66)`, borderRadius:"4px 4px 0 0" }}/>
                <div style={{ color:G.GRAY, fontSize:9 }}>{["M","T","W","T","F","S","S"][i]}</div>
              </div>)}
            </div>
          </div>
          {[
            { t:"New partner application: Community Bridge", time:"1 hr ago", color:G.GOLD },
            { t:"23 participants housed this month — record high", time:"Today", color:G.GREEN },
            { t:"HMIS sync completed — 359 records updated", time:"6 hrs ago", color:G.TEAL },
          ].map((a,i)=><div key={i} style={{ background:"#161B22", borderRadius:10, padding:"10px 12px", marginBottom:6, borderLeft:`2px solid ${a.color}` }}>
            <div style={{ color:G.WHITE, fontSize:12 }}>{a.t}</div>
            <div style={{ color:G.GRAY, fontSize:10, marginTop:2 }}>{a.time}</div>
          </div>)}
        </div>}

        {/* PARTNERS */}
        {tab==="partners"&&<div style={{ padding:12 }}>
          {partners.map((p,i)=><div key={i} style={{ background:"#161B22", borderRadius:12, padding:"14px", border:`1px solid ${p.status==="pending"?G.GOLD+"44":"#30363D"}`, marginBottom:8 }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
              <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:14, fontWeight:"bold" }}>{p.name}</div>
              <Tag label={p.status} color={p.status==="active"?G.GREEN:G.GOLD}/>
            </div>
            <div style={{ color:G.GRAY, fontSize:11, marginBottom:8 }}>📍 {p.region}</div>
            <div style={{ display:"flex", gap:16, marginBottom:8 }}>
              <div><div style={{ color:G.TEAL, fontSize:16, fontWeight:"bold" }}>{p.participants}</div><div style={{ color:G.GRAY, fontSize:10 }}>Participants</div></div>
              <div><div style={{ color:G.GREEN, fontSize:16, fontWeight:"bold" }}>{p.phones}</div><div style={{ color:G.GRAY, fontSize:10 }}>Phones</div></div>
            </div>
            {p.status==="pending"?<div style={{ display:"flex", gap:6 }}>
              <button style={{ flex:1, background:`${G.GREEN}22`, border:`1px solid ${G.GREEN}44`, borderRadius:8, padding:"7px", color:G.GREEN, fontSize:12, cursor:"pointer" }}>✓ Approve</button>
              <button style={{ flex:1, background:`${G.RED}22`, border:`1px solid ${G.RED}44`, borderRadius:8, padding:"7px", color:G.RED, fontSize:12, cursor:"pointer" }}>✗ Deny</button>
            </div>:<button style={{ width:"100%", background:`${G.BLUE}22`, border:`1px solid ${G.BLUE}44`, borderRadius:8, padding:"7px", color:G.TEAL, fontSize:12, cursor:"pointer" }}>View Dashboard →</button>}
          </div>)}
          <button style={{ width:"100%", background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}44`, borderRadius:12, padding:"12px", color:G.GOLD, fontSize:13, cursor:"pointer", fontFamily:G.SERIF }}>+ Invite New Partner Org</button>
        </div>}

        {/* API ENGINE */}
        {tab==="api"&&<div style={{ padding:12 }}>
          {[
            { name:"WorkSource LA", type:"REST API", status:"Active", sync:"10 min ago", color:G.GREEN },
            { name:"LAHSA Resource Feed", type:"Webhook", status:"Active", sync:"2 hrs ago", color:G.GREEN },
            { name:"211 LA Database", type:"REST API", status:"Active", sync:"1 hr ago", color:G.GREEN },
            { name:"USPS Informed Delivery", type:"REST API", status:"Config needed", sync:"Never", color:G.GOLD },
            { name:"HMIS — Clarity", type:"OAuth 2.0", status:"Active", sync:"6 hrs ago", color:G.GREEN },
          ].map((a,i)=><div key={i} style={{ background:"#161B22", borderRadius:12, padding:"12px 14px", border:"1px solid #30363D", marginBottom:8 }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
              <div style={{ color:G.WHITE, fontSize:14, fontWeight:"bold" }}>{a.name}</div>
              <Tag label={a.status} color={a.color}/>
            </div>
            <div style={{ color:G.GRAY, fontSize:11, marginBottom:8 }}>{a.type} · Last sync: {a.sync}</div>
            <div style={{ display:"flex", gap:6 }}>
              <button style={{ flex:1, background:`${G.TEAL}22`, border:`1px solid ${G.TEAL}44`, borderRadius:8, padding:"6px", color:G.TEAL, fontSize:11, cursor:"pointer" }}>Configure</button>
              <button style={{ flex:1, background:G.GRAY2, border:"1px solid #444", borderRadius:8, padding:"6px", color:G.GRAY, fontSize:11, cursor:"pointer" }}>Sync Now</button>
            </div>
          </div>)}
          <button style={{ width:"100%", background:`${G.PURPLE}22`, border:`1px solid ${G.PURPLE}44`, borderRadius:12, padding:"12px", color:G.PURPLE, fontSize:13, cursor:"pointer", fontFamily:G.SERIF }}>+ Add New API Connection</button>
        </div>}

        {/* UPLOAD */}
        {tab==="upload"&&<div style={{ padding:12 }}>
          <div style={{ background:"#161B22", border:`2px dashed ${G.GOLD}44`, borderRadius:16, padding:"28px", textAlign:"center", marginBottom:12 }}>
            <div style={{ fontSize:32, marginBottom:8 }}>📂</div>
            <div style={{ color:G.WHITE, fontFamily:G.SERIF, fontSize:14, marginBottom:4 }}>Drop file here</div>
            <div style={{ color:G.GRAY, fontSize:12, marginBottom:12 }}>Supports CSV, XLS, XLSX</div>
            <button style={{ background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}`, borderRadius:10, padding:"8px 20px", color:G.GOLD, fontSize:13, cursor:"pointer" }}>Choose File</button>
          </div>
          {["Participant Roster","Resource Directory","Program Listings","Mutual Aid Inventory"].map((t,i)=><div key={i} style={{ background:"#161B22", borderRadius:10, padding:"10px 14px", border:"1px solid #30363D", marginBottom:6, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <div style={{ color:G.WHITE, fontSize:13 }}>📋 {t}</div>
            <button style={{ background:"none", border:`1px solid ${G.TEAL}44`, borderRadius:8, padding:"4px 10px", color:G.TEAL, fontSize:11, cursor:"pointer" }}>⬇ CSV</button>
          </div>)}
        </div>}

        {/* HMIS */}
        {tab==="hmis"&&<div style={{ padding:12 }}>
          <div style={{ background:`${G.BLUE}22`, border:`1px solid ${G.BLUE}44`, borderRadius:12, padding:"10px 14px", marginBottom:10 }}>
            <div style={{ color:G.TEAL, fontSize:12, fontWeight:"bold" }}>🏛️ HMIS Integration</div>
            <div style={{ color:G.GRAY, fontSize:11, marginTop:2, lineHeight:1.5 }}>Connected to LA CoC HMIS via Clarity Human Services. Compliant with HUD Data Standards and 42 CFR Part 2.</div>
          </div>
          {[["HMIS Vendor","BitFocus — Clarity Human Services"],["CoC","Los Angeles CoC (CA-600)"],["Records Synced","359 participants"],["Last Sync","Today, 6:14 AM"],["Compliance","✓ HIPAA Compliant"],["Standard","HUD 2024 HMIS Data Standards"]].map(([k,v],i)=><div key={i} style={{ background:"#161B22", borderRadius:10, padding:"10px 14px", border:"1px solid #30363D", marginBottom:6, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <div style={{ color:G.GRAY, fontSize:11 }}>{k}</div>
            <div style={{ color:G.WHITE, fontSize:12, textAlign:"right", maxWidth:"55%" }}>{v}</div>
          </div>)}
          <button style={{ width:"100%", background:`${G.BLUE}22`, border:`1px solid ${G.BLUE}44`, borderRadius:12, padding:"12px", color:G.TEAL, fontSize:13, cursor:"pointer", fontFamily:G.SERIF, marginTop:6 }}>Force Sync Now</button>
        </div>}

        {/* PLANNING TAB */}
        {tab==="planning"&&<div style={{ padding:12, display:"flex", flexDirection:"column", gap:14 }}>
          {/* Toggle */}
          <div style={{ display:"flex", gap:8 }}>
            {[{id:"gantt",l:"📅 Gantt Chart"},{id:"arch",l:"🏗️ Architecture"}].map(v=>(
              <button key={v.id} onClick={()=>setPlanView(v.id)} style={{ flex:1, background:planView===v.id?G.GOLD:"#161B22", border:`1px solid ${planView===v.id?G.GOLD:"#30363D"}`, borderRadius:10, padding:"9px", color:planView===v.id?"#0D1117":G.GRAY, fontFamily:G.SANS, fontSize:12, fontWeight:planView===v.id?"bold":"normal", cursor:"pointer" }}>{v.l}</button>
            ))}
          </div>

          {/* GANTT */}
          {planView==="gantt"&&<div style={{ overflowX:"auto" }}>
            <div style={{ minWidth:680, background:"#161B22", borderRadius:12, overflow:"hidden", border:"1px solid #30363D" }}>
              {/* Month header */}
              <div style={{ display:"flex", background:"#0D1B2A" }}>
                <div style={{ width:155, flexShrink:0, padding:"8px 10px", borderRight:"1px solid #30363D" }}>
                  <div style={{ color:G.GRAY, fontSize:9, letterSpacing:"0.1em" }}>TASK</div>
                </div>
                {["M1","M2","M3","M4","M5","M6"].map((m,i)=>(
                  <div key={i} style={{ flex:4, textAlign:"center", padding:"8px 2px", borderRight:i<5?"1px solid #30363D":"none" }}>
                    <div style={{ color:G.GOLD, fontSize:10, fontWeight:"bold" }}>{m}</div>
                  </div>
                ))}
              </div>
              {/* Week row */}
              <div style={{ display:"flex", background:G.TILE2, borderBottom:"1px solid #30363D" }}>
                <div style={{ width:155, flexShrink:0, borderRight:"1px solid #30363D" }}/>
                {weeks.map(w=><div key={w} style={{ flex:1, textAlign:"center", padding:"3px 0", borderRight:w<totalWeeks?"1px solid #30363D22":"none" }}>
                  <div style={{ color:G.GRAY, fontSize:8 }}>{w}</div>
                </div>)}
              </div>
              {/* Phases */}
              {ganttPhases.map((ph,pi)=>(
                <div key={pi}>
                  <div style={{ display:"flex", background:`${ph.color}22`, borderBottom:"1px solid #30363D" }}>
                    <div style={{ width:155, flexShrink:0, padding:"7px 10px", borderRight:"1px solid #30363D" }}>
                      <div style={{ color:ph.color, fontSize:10, fontWeight:"bold", lineHeight:1.3 }}>{ph.phase}</div>
                      <div style={{ color:G.GRAY, fontSize:9, marginTop:1 }}>Wks {ph.weeks[0]}–{ph.weeks[1]}</div>
                    </div>
                    <div style={{ flex:1, display:"flex" }}>
                      {weeks.map(w=><div key={w} style={{ flex:1, background:w>=ph.weeks[0]&&w<=ph.weeks[1]?`${ph.color}18`:"transparent", borderRight:w<totalWeeks?"1px solid #30363D22":"none" }}/>)}
                    </div>
                  </div>
                  {ph.tasks.map((task,ti)=>(
                    <div key={ti} style={{ display:"flex", background:ti%2===0?"#161B22":"#0D1117", borderBottom:"1px solid #30363D22" }}>
                      <div style={{ width:155, flexShrink:0, padding:"6px 10px 6px 16px", borderRight:"1px solid #30363D", display:"flex", alignItems:"center" }}>
                        <div style={{ color:G.GRAY, fontSize:10, lineHeight:1.3 }}>{task.name}</div>
                      </div>
                      <div style={{ flex:1, display:"flex", alignItems:"center", height:30 }}>
                        {weeks.map(w=>{
                          const inBar=w>=task.weeks[0]&&w<=task.weeks[1];
                          const isStart=w===task.weeks[0];
                          const isEnd=w===task.weeks[1];
                          return <div key={w} style={{ flex:1, height:"100%", display:"flex", alignItems:"center", borderRight:w<totalWeeks?"1px solid #30363D22":"none", position:"relative" }}>
                            {inBar&&<div style={{ position:"absolute", left:isStart?"15%":0, right:isEnd?"15%":0, top:"22%", bottom:"22%", background:task.color, borderRadius:isStart&&isEnd?6:isStart?"4px 0 0 4px":isEnd?"0 4px 4px 0":0, opacity:0.85 }}/>}
                          </div>;
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
              {/* Legend */}
              <div style={{ display:"flex", gap:12, padding:"8px 12px", background:"#0D1117", flexWrap:"wrap" }}>
                {[{l:"Phase 1",c:G.TEAL},{l:"Phase 2",c:G.GOLD},{l:"Phase 3",c:G.PURPLE}].map((x,i)=>(
                  <span key={i} style={{ display:"flex", alignItems:"center", gap:5, color:G.GRAY, fontSize:10 }}>
                    <span style={{ width:12, height:8, borderRadius:2, background:x.c, display:"inline-block" }}/>
                    {x.l}
                  </span>
                ))}
              </div>
            </div>
          </div>}

          {/* ARCHITECTURE */}
          {planView==="arch"&&<div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {archLayers.map((layer,li)=>(
              <div key={li}>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                  <div style={{ height:1, flex:1, background:`${layer.color}44` }}/>
                  <div style={{ color:layer.color, fontSize:9, fontWeight:"bold", letterSpacing:"0.12em", whiteSpace:"nowrap" }}>{layer.label}</div>
                  <div style={{ height:1, flex:1, background:`${layer.color}44` }}/>
                </div>
                <div style={{ display:"flex", gap:6, justifyContent:"center", flexWrap:"wrap" }}>
                  {layer.nodes.map((node,ni)=>(
                    <div key={ni} style={{ background:"#161B22", border:`1px solid ${layer.color}44`, borderRadius:10, padding:"8px 10px", minWidth:80, textAlign:"center" }}>
                      <div style={{ fontSize:18, marginBottom:3 }}>{node.icon}</div>
                      <div style={{ color:G.WHITE, fontSize:11, fontWeight:"bold" }}>{node.label}</div>
                      <div style={{ color:G.GRAY, fontSize:9, marginTop:1 }}>{node.sub}</div>
                    </div>
                  ))}
                </div>
                {li<archLayers.length-1&&<div style={{ display:"flex", justifyContent:"center", margin:"4px 0" }}>
                  <svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 2v10M5 8l3 5 3-5" stroke={`${layer.color}66`} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </div>}
              </div>
            ))}
            <div style={{ display:"flex", gap:6, justifyContent:"center", flexWrap:"wrap", marginTop:6 }}>
              {["HIPAA","GDPR","TLS 1.3","AES-256","OAuth 2.0","HUD Standards"].map((b,i)=>(
                <div key={i} style={{ background:`${G.GOLD}22`, border:`1px solid ${G.GOLD}44`, borderRadius:20, padding:"3px 9px", fontSize:9, color:G.GOLD }}>✓ {b}</div>
              ))}
            </div>
          </div>}

        </div>}
      </div>
    </div>
  );
};

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [mode, setMode] = useState("splash");
  const [onboarded, setOnboarded] = useState(false);
  const [mapsApiKey, setMapsApiKey] = useState("");

  const handleSplashDone = (type) => {
    if (type === "partner") { setMode("partnerReg"); setOnboarded(true); }
    else { setMode(type); setOnboarded(true); }
  };

  const isDesktop = mode === "partner" || mode === "superadmin" || mode === "partnerReg";

  return (
    <MapsContext.Provider value={{ apiKey:mapsApiKey, setApiKey:setMapsApiKey }}>
    <div style={{ minHeight:"100vh", background: isDesktop?"#050810":"linear-gradient(135deg,#1a1a2e,#16213e,#0f3460)", display:"flex", alignItems: isDesktop?"flex-start":"center", justifyContent:"center", padding: isDesktop?0:20, fontFamily:G.SANS }}>

      {isDesktop ? (
        <div style={{ width:"100%", minHeight:"100vh", display:"flex", flexDirection:"column", paddingBottom:60 }}>
          {mode==="partnerReg"&&<div style={{ maxWidth:480, margin:"0 auto", width:"100%", minHeight:"100vh", display:"flex", flexDirection:"column", background:G.BG }}><PartnerRegistration onBack={()=>{setMode("partner");}}/></div>}
          {mode==="partner"&&<PartnerAdmin onSignOut={()=>{setMode("splash");setOnboarded(false);}}/>}
          {mode==="superadmin"&&<SuperAdmin onSignOut={()=>{setMode("splash");setOnboarded(false);}}/>}
        </div>
      ) : (
        <div style={{ width:375, height:780, background:G.BG, borderRadius:52, border:"2px solid #2A2A2E", boxShadow:"0 0 0 8px #1A1A1A, 0 50px 100px rgba(0,0,0,0.9)", overflow:"hidden", position:"relative", display:"flex", flexDirection:"column" }}>
          <div style={{ position:"absolute", top:0, left:"50%", transform:"translateX(-50%)", width:126, height:30, background:G.BG, borderBottomLeftRadius:18, borderBottomRightRadius:18, zIndex:20 }}>
            <div style={{ width:10, height:10, borderRadius:"50%", background:"#1A1A1A", position:"absolute", top:10, left:"50%", transform:"translateX(-50%)" }}/>
          </div>
          <div style={{ flex:1, overflow:"hidden", marginTop:30, display:"flex", flexDirection:"column" }}>
            {!onboarded&&<SplashScreen onDone={handleSplashDone}/>}
            {onboarded&&mode==="participant"&&<ParticipantApp/>}
          </div>
          <div style={{ height:28, display:"flex", alignItems:"center", justifyContent:"center", background:G.BG, flexShrink:0 }}>
            <div style={{ width:120, height:4, background:"#333", borderRadius:4 }}/>
          </div>
        </div>
      )}

      {/* ── MODE SWITCHER — fixed bottom bar, always visible ── */}
      <div style={{
        position:"fixed", bottom:0, left:0, right:0, zIndex:999,
        display:"flex", justifyContent:"center", gap:8,
        padding:"10px 16px 14px",
        background:"rgba(6,6,10,0.97)",
        borderTop:"1px solid #2A2A2E",
        backdropFilter:"blur(10px)",
      }}>
        {[
          {id:"splash", label:"📱 Participant"},
          {id:"partnerReg", label:"🏢 Partner"},
          {id:"superadmin", label:"⚙️ Super Admin"},
        ].map(m => {
          const isActive = (m.id==="splash" && !onboarded) || (onboarded && (mode===m.id || (m.id==="partnerReg" && mode==="partner")));
          return (
            <button key={m.id} onClick={()=>{
              if(m.id==="splash"){setMode("splash");setOnboarded(false);}
              else{setMode(m.id);setOnboarded(true);}
            }} style={{
              background: isActive?G.GOLD:"#161B22",
              border:`1px solid ${isActive?G.GOLD:"#30363D"}`,
              borderRadius:10, padding:"8px 16px",
              color: isActive?"#0A0A0A":G.GRAY,
              fontFamily:G.SANS, fontSize:12,
              fontWeight: isActive?"bold":"normal",
              cursor:"pointer", transition:"all 0.2s",
              whiteSpace:"nowrap",
            }}>{m.label}</button>
          );
        })}
      </div>

      <style>{`
        @keyframes fadeInUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }
        @keyframes splashPulse { 0%,100%{opacity:0.9;transform:scale(1)} 50%{opacity:1;transform:scale(1.02)} }
        @keyframes hqbounce { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-5px)} }
        @keyframes slideUp { from{transform:translateY(100%)} to{transform:translateY(0)} }
        ::-webkit-scrollbar{width:0;height:0}
        input::placeholder{color:#4A4A4A}
        *{box-sizing:border-box}
      `}</style>
    </div>
    </MapsContext.Provider>
  );
}
