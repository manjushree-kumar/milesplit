import { useState, useRef, useMemo } from "react";
import Papa from "papaparse";

// ── WA 2025 Scoring Tables ──────────────────────────────────────────────────
// Track: floor(A * (B - seconds)^C)   Field: floor(A * (cm_or_m - B)^C)
// 2025 edition: marathon/road params updated; all standard track+field unchanged.
const WA = {
  "100m_M":    { A:25.4347,  B:18,    C:1.81,  unit:"s",  type:"track" },
  "100m_F":    { A:17.857,   B:21,    C:1.81,  unit:"s",  type:"track" },
  "200m_M":    { A:5.8425,   B:38,    C:1.81,  unit:"s",  type:"track" },
  "200m_F":    { A:4.084,    B:42,    C:1.81,  unit:"s",  type:"track" },
  "400m_M":    { A:1.53775,  B:82,    C:1.81,  unit:"s",  type:"track" },
  "400m_F":    { A:1.16286,  B:91.7,  C:1.81,  unit:"s",  type:"track" },
  "800m_M":    { A:0.11193,  B:254,   C:1.88,  unit:"s",  type:"track" },
  "800m_F":    { A:0.07208,  B:322,   C:1.88,  unit:"s",  type:"track" },
  "1000m_M":   { A:0.08023,  B:320,   C:1.85,  unit:"s",  type:"track" },
  "1000m_F":   { A:0.05481,  B:380,   C:1.85,  unit:"s",  type:"track" },
  "1500m_M":   { A:0.03768,  B:480,   C:1.85,  unit:"s",  type:"track" },
  "1500m_F":   { A:0.02318,  B:540,   C:1.85,  unit:"s",  type:"track" },
  "Mile_M":    { A:0.03628,  B:500,   C:1.85,  unit:"s",  type:"track" },
  "Mile_F":    { A:0.02318,  B:555,   C:1.85,  unit:"s",  type:"track" },
  "3000m_M":   { A:0.01783,  B:1050,  C:1.85,  unit:"s",  type:"track" },
  "3000m_F":   { A:0.01078,  B:1200,  C:1.85,  unit:"s",  type:"track" },
  "5000m_M":   { A:0.01392,  B:1500,  C:1.85,  unit:"s",  type:"track" },
  "5000m_F":   { A:0.00803,  B:1800,  C:1.85,  unit:"s",  type:"track" },
  "10000m_M":  { A:0.00538,  B:3420,  C:1.85,  unit:"s",  type:"track" },
  "10000m_F":  { A:0.00349,  B:4200,  C:1.85,  unit:"s",  type:"track" },
  "110mH_M":   { A:5.74352,  B:28.5,  C:1.92,  unit:"s",  type:"track" },
  "100mH_F":   { A:9.2376,   B:26.7,  C:1.835, unit:"s",  type:"track" },
  "400mH_M":   { A:0.46416,  B:111,   C:1.80,  unit:"s",  type:"track" },
  "400mH_F":   { A:0.30571,  B:130,   C:1.80,  unit:"s",  type:"track" },
  "3000mSC_M": { A:0.00657,  B:1200,  C:1.85,  unit:"s",  type:"track" },
  "3000mSC_F": { A:0.00389,  B:1350,  C:1.85,  unit:"s",  type:"track" },
  "60m_M":     { A:58.463,   B:13,    C:1.81,  unit:"s",  type:"track" },
  "60m_F":     { A:46.0735,  B:15,    C:1.81,  unit:"s",  type:"track" },
  "60mH_M":    { A:20.5173,  B:17,    C:1.92,  unit:"s",  type:"track" },
  "60mH_F":    { A:20.0479,  B:20,    C:1.84,  unit:"s",  type:"track" },
  "HJ_M":      { A:0.8465,   B:75,    C:1.42,  unit:"cm", type:"field" },
  "HJ_F":      { A:1.84523,  B:75,    C:1.348, unit:"cm", type:"field" },
  "PV_M":      { A:0.2797,   B:100,   C:1.35,  unit:"cm", type:"field" },
  "PV_F":      { A:0.44125,  B:100,   C:1.35,  unit:"cm", type:"field" },
  "LJ_M":      { A:0.14354,  B:220,   C:1.40,  unit:"cm", type:"field" },
  "LJ_F":      { A:0.188807, B:210,   C:1.41,  unit:"cm", type:"field" },
  "TJ_M":      { A:0.04869,  B:600,   C:1.40,  unit:"cm", type:"field" },
  "TJ_F":      { A:0.05469,  B:570,   C:1.40,  unit:"cm", type:"field" },
  "SP_M":      { A:51.39,    B:1.5,   C:1.05,  unit:"m",  type:"field" },
  "SP_F":      { A:56.0211,  B:1.5,   C:1.05,  unit:"m",  type:"field" },
  "DT_M":      { A:12.91,    B:4,     C:1.10,  unit:"m",  type:"field" },
  "DT_F":      { A:12.3311,  B:3,     C:1.10,  unit:"m",  type:"field" },
  "HT_M":      { A:14.0092,  B:4,     C:1.09,  unit:"m",  type:"field" },
  "HT_F":      { A:17.3045,  B:4,     C:1.09,  unit:"m",  type:"field" },
  "JT_M":      { A:10.14,    B:7,     C:1.08,  unit:"m",  type:"field" },
  "JT_F":      { A:15.9803,  B:3.8,   C:1.04,  unit:"m",  type:"field" },
};

// ── Indoor conversion factors (multiply indoor time × factor → flat equivalent)
// Source: USTF/USATF Indoor Conversion Chart
// trackType: "undersized" | "flat" | "banked"
const INDOOR_CONV = {
  M: {
    "200m":  { undersized:0.9872, flat:1.0,    banked:1.0179 },
    "400m":  { undersized:0.9901, flat:1.0,    banked:1.0160 },
    "800m":  { undersized:0.9923, flat:1.0,    banked:1.0143 },
    "1000m": { undersized:0.9929, flat:1.0,    banked:1.0138 },
    "Mile":  { undersized:0.9941, flat:1.0,    banked:1.0128 },
    "3000m": { undersized:0.9953, flat:1.0,    banked:1.0116 },
    "5000m": { undersized:0.9961, flat:1.0,    banked:1.0107 },
  },
  F: {
    "200m":  { undersized:0.9900, flat:1.0,    banked:1.0155 },
    "400m":  { undersized:0.9929, flat:1.0,    banked:1.0133 },
    "800m":  { undersized:0.9951, flat:1.0,    banked:1.0115 },
    "Mile":  { undersized:0.9969, flat:1.0,    banked:1.0099 },
    "3000m": { undersized:0.9981, flat:1.0,    banked:1.0086 },
    "5000m": { undersized:0.9989, flat:1.0,    banked:1.0077 },
  },
};

// ── Wind-adjustment formulas (WA official)
// Returns wind-adjusted mark (seconds for track, metres for field)
// w = wind reading in m/s (positive = tailwind, negative = headwind)
// P = original mark in seconds (track) or metres (field)
function applyWindAdj(eventBase, mark, windMps) {
  const w = parseFloat(windMps);
  if (isNaN(w) || w === 0) return mark;
  const P = parseFloat(mark);
  if (isNaN(P)) return mark;
  let adj;
  const ev = eventBase.toLowerCase();
  if      (ev === "100m")                   adj = P - 0.0449*w + 0.009459*P*w - 0.0042*w*w;
  else if (ev === "200m")                   adj = P + 0.090*w  - 0.010*w*w;
  else if (ev === "100mh" || ev === "110mh") adj = P + 0.093*w  - 0.010*w*w;
  else if (ev === "lj")                     adj = P - 0.029*w;
  else if (ev === "tj")                     adj = P - 0.069*w   + 0.009*w*w;
  else return mark;
  return Math.round(adj * 10000) / 10000;
}

const ALIASES = {
  // outdoor standard
  "100":"100m","100m":"100m","200":"200m","200m":"200m",
  "400":"400m","400m":"400m","800":"800m","800m":"800m",
  "1000":"1000m","1000m":"1000m",
  "1500":"1500m","1500m":"1500m",
  "mile":"Mile","1 mile":"Mile","1mile":"Mile",
  "3000":"3000m","3000m":"3000m",
  "5000":"5000m","5000m":"5000m","5k":"5000m",
  "10000":"10000m","10000m":"10000m","10k":"10000m",
  "110h":"110mH","110mh":"110mH","110m hurdles":"110mH","110 hurdles":"110mH",
  "100h":"100mH","100mh":"100mH","100m hurdles":"100mH","100 hurdles":"100mH",
  "400h":"400mH","400mh":"400mH","400m hurdles":"400mH","400 hurdles":"400mH",
  "3000sc":"3000mSC","steeplechase":"3000mSC","3000m steeplechase":"3000mSC",
  "hj":"HJ","high jump":"HJ","highjump":"HJ",
  "pv":"PV","pole vault":"PV","polevault":"PV",
  "lj":"LJ","long jump":"LJ","longjump":"LJ",
  "tj":"TJ","triple jump":"TJ","triplejump":"TJ",
  "sp":"SP","shot put":"SP","shotput":"SP","shot":"SP",
  "dt":"DT","discus":"DT","discus throw":"DT",
  "ht":"HT","hammer":"HT","hammer throw":"HT",
  "jt":"JT","javelin":"JT","javelin throw":"JT",
  // indoor SH (short-track) variants
  "60":"60m","60m":"60m","60m sh":"60m","60msh":"60m",
  "55":"55m","55m":"55m",
  "200m sh":"200mSH","200msh":"200mSH","200 sh":"200mSH",
  "400m sh":"400mSH","400msh":"400mSH","400 sh":"400mSH",
  "800m sh":"800mSH","800msh":"800mSH","800 sh":"800mSH",
  "1000m sh":"1000mSH","1000msh":"1000mSH",
  "mile sh":"MileSH","milesh":"MileSH",
  "3000m sh":"3000mSH","3000msh":"3000mSH","3000 sh":"3000mSH",
  "5000m sh":"5000mSH","5000msh":"5000mSH","5000 sh":"5000mSH",
  "60mh":"60mH","60m hurdles":"60mH","60mh sh":"60mHSH","60mhsh":"60mHSH",
  "hj sh":"HJSH","hjsh":"HJSH",
  "pv sh":"PVSH","pvsh":"PVSH",
  "lj sh":"LJSH","ljsh":"LJSH",
  "tj sh":"TJSH","tjsh":"TJSH",
  "sp sh":"SPSH","spsh":"SPSH",
};

// Resolve an SH event to its base outdoor event name
function resolveShBase(event) {
  const shBases = {
    "200mSH":"200m","400mSH":"400m","800mSH":"800m","1000mSH":"1000m",
    "MileSH":"Mile","3000mSH":"3000m","5000mSH":"5000m",
    "60mHSH":"60mH","HJSH":"HJ","PVSH":"PV","LJSH":"LJ","TJSH":"TJ","SPSH":"SP",
  };
  return shBases[event] || null;
}

const WIND_EVENTS = new Set(["100m","200m","110mH","100mH","LJ","TJ"]);

const ALL_COLS  = ["Athlete Name","Gender","Event","Mark","Wind (m/s)","Track Type","School","City","State","Country","Date","Meet","Is PR"];
const REQ_COLS  = ["Athlete Name","Gender","Event","Mark","Date"];
const BADGE_CFG = {
  WL:    { bg:"#FAEEDA", color:"#633806", label:"World leader" },
  PR:    { bg:"#EAF3DE", color:"#27500A", label:"PR" },
  TOP10: { bg:"#EEEDFE", color:"#3C3489", label:"Top 10" },
  NAT:   { bg:"#E1F5EE", color:"#085041", label:"Nat. leader" },
  IND:   { bg:"#E8F4FD", color:"#0C447C", label:"Indoor" },
  WIND:  { bg:"#F0F4F0", color:"#2E5E2E", label:"Wind adj." },
};

const SAMPLE_CSV = `Athlete Name,Gender,Event,Mark,Wind (m/s),Track Type,School,City,State,Country,Date,Meet,Is PR
Sha'Carri Richardson,F,100m,10.65,+1.2,,Nike,Dallas,TX,USA,2026-05-10,Prefontaine Classic,Y
Fred Kerley,M,100m,9.82,+0.8,,Unattached,Jacksonville,FL,USA,2026-04-28,Penn Relays,N
Christian Coleman,M,100m,9.85,0.0,,Nike,Nashville,TN,USA,2026-05-10,Prefontaine Classic,Y
Dafne Schippers,F,100m,10.79,-0.3,,Adidas,Utrecht,,NED,2026-04-30,Hengelo,N
Emmanuel Korir,M,800m,1:42.58,,,Nike,Kapsabet,,KEN,2026-05-08,Doha DL,N
Marco Arop,M,800mSH,1:43.50,,undersized,Nike,Edmonton,,CAN,2026-03-15,NCAA Indoor,N
Djamel Sedjati,M,800m,1:43.55,,,Nike,Oran,,ALG,2026-05-04,Prefontaine,Y
Gianmarco Tamberi,M,HJ,2.39,,,Fiamme Oro,Ancona,,ITA,2026-05-07,Roma Golden Gala,N
JuVaughn Harrison,M,HJ,2.36,,,Nike,Monroe,LA,USA,2026-04-27,SEC Championships,Y
Malaika Mihambo,F,LJ,7.22,+1.8,,Adidas,Heidelberg,,GER,2026-05-06,Berlin Meeting,N
Tara Davis-Woodhall,F,LJ,7.09,+2.1,,Nike,Houston,TX,USA,2026-04-25,Clyde Hart Invitational,Y
Katie Moon,F,PV,4.93,,,Nike,Doylestown,PA,USA,2026-05-11,Prefontaine Classic,Y
Alysha Newman,F,PVSH,4.81,,flat,Puma,London,,CAN,2026-03-08,World Indoor,N
`;

// ── Helpers ─────────────────────────────────────────────────────────────────
function normEvent(r) { return ALIASES[r.trim().toLowerCase()] || r.trim(); }

// Apply indoor track-type conversion to a raw time string, returns adjusted seconds
function applyIndoorConv(event, gender, markSecs, trackType) {
  const shBase = resolveShBase(event);
  if (!shBase) return markSecs; // not an SH event
  const tt = (trackType || "flat").toLowerCase().replace(/[^a-z]/g,"");
  const tKey = tt === "banked" || tt === "oversized" || tt === "bankedoversized" ? "banked"
             : tt === "undersized" ? "undersized"
             : "flat";
  const table = INDOOR_CONV[gender] || INDOOR_CONV["M"];
  const factors = table[shBase];
  if (!factors) return markSecs;
  // Convert to flat-track equivalent: indoorTime * factor = outdoorTime
  return markSecs * factors[tKey];
}

// Format seconds back to time string (mm:ss.xx or ss.xx)
function secsToStr(secs) {
  if (isNaN(secs)) return String(secs);
  if (secs >= 60) {
    const m = Math.floor(secs / 60);
    const s = (secs - m * 60).toFixed(2).padStart(5,"0");
    return `${m}:${s}`;
  }
  return secs.toFixed(2);
}

function toSecs(m) {
  const s = String(m).trim().replace(/['"m ]/gi, "");
  if (s.includes(":")) {
    const p = s.split(":").map(Number);
    if (p.length === 2) return p[0]*60 + p[1];
    if (p.length === 3) return p[0]*3600 + p[1]*60 + p[2];
  }
  return parseFloat(s) || NaN;
}

function calcWA(mark, event, gender) {
  const p = WA[`${event}_${gender}`];
  if (!p) return null;
  let v = toSecs(mark);
  if (isNaN(v)) return null;
  if (p.unit === "cm") v = v * 100;
  const diff = p.type === "track" ? p.B - v : v - p.B;
  if (diff <= 0) return 0;
  return Math.floor(p.A * Math.pow(diff, p.C));
}

function fmtMark(mark, event) {
  const p = WA[`${event}_M`] || WA[`${event}_F`];
  if (p && p.type === "field") {
    const v = parseFloat(String(mark).replace(/[m'"]/g, ""));
    return isNaN(v) ? mark : `${v.toFixed(2)}m`;
  }
  return mark;
}

function fmtDate(d) {
  if (!d) return "";
  const dt = new Date(d + "T00:00:00");
  return isNaN(dt) ? d : dt.toLocaleDateString("en-US", { month:"short", day:"numeric", year:"numeric" });
}

// ── Main component ───────────────────────────────────────────────────────────
export default function App() {
  const [step, setStep]               = useState("import");
  const [headers, setHeaders]         = useState([]);
  const [rawRows, setRawRows]         = useState([]);
  const [colMap, setColMap]           = useState({});
  const [useKyle, setUseKyle]         = useState(false);
  const [kyleCfg, setKyleCfg]         = useState({
    url:        import.meta.env.VITE_KYLE_URL         || "https://your-kyle-calculator.milesplit.com/api/convert",
    method:     import.meta.env.VITE_KYLE_METHOD      || "POST",
    authType:   import.meta.env.VITE_KYLE_AUTH_TYPE   || "none",
    authHeader: import.meta.env.VITE_KYLE_AUTH_HEADER || "Authorization",
    authValue:  import.meta.env.VITE_KYLE_AUTH_VALUE  || "",
    reqEvent:   import.meta.env.VITE_KYLE_REQ_EVENT   || "event",
    reqGender:  import.meta.env.VITE_KYLE_REQ_GENDER  || "gender",
    reqMark:    import.meta.env.VITE_KYLE_REQ_MARK    || "mark",
    resPoints:  import.meta.env.VITE_KYLE_RES_POINTS  || "points",
  });
  const [kyleTestStatus, setKyleTestStatus] = useState(null); // null | testing | ok | error
  const [kyleTestMsg,    setKyleTestMsg]    = useState("");
  const [kyleShowAdv,    setKyleShowAdv]    = useState(false);
  const [processLog, setProcessLog]   = useState([]);
  const [athletes, setAthletes]       = useState([]);
  const [filters, setFilters]         = useState({ gender:"all", event:"all", type:"all", badge:"all" });
  const [sponsors, setSponsors]       = useState({});
  const [premiums, setPremiums]       = useState({});
  const [editSpons, setEditSpons]     = useState(null);  // eventKey being edited
  const [editSponsVal, setEditSponsVal] = useState("");
  const [editPrem, setEditPrem]       = useState(null);
  const [editPremVal, setEditPremVal] = useState("");
  const [dragging, setDragging]       = useState(false);
  const fileRef = useRef();

  // ── Kyle's calculator helpers ────────────────────────────────────────────
  const kyleHeaders = (cfg) => {
    const h = { "Content-Type": "application/json" };
    if (cfg.authType === "bearer") h["Authorization"] = `Bearer ${cfg.authValue}`;
    if (cfg.authType === "apikey") h["x-api-key"] = cfg.authValue;
    if (cfg.authType === "custom") h[cfg.authHeader] = cfg.authValue;
    return h;
  };

  const kyleBody = (cfg, event, gender, mark) => ({
    [cfg.reqEvent]:  event,
    [cfg.reqGender]: gender,
    [cfg.reqMark]:   mark,
  });

  const testKyle = async () => {
    setKyleTestStatus("testing"); setKyleTestMsg("");
    try {
      const res = await fetch(kyleCfg.url, {
        method: kyleCfg.method,
        headers: kyleHeaders(kyleCfg),
        body: JSON.stringify(kyleBody(kyleCfg, "100m", "M", "9.85")),
      });
      if (!res.ok) { setKyleTestStatus("error"); setKyleTestMsg(`HTTP ${res.status} — ${res.statusText}`); return; }
      const data = await res.json();
      const pts = data[kyleCfg.resPoints] ?? data.points ?? data.wa_points ?? data.score;
      if (pts === undefined) {
        setKyleTestStatus("error");
        setKyleTestMsg(`Connected but response field "${kyleCfg.resPoints}" not found. Got: ${JSON.stringify(data).slice(0,120)}`);
      } else {
        setKyleTestStatus("ok");
        setKyleTestMsg(`Success — 100m M 9.85 → ${pts} pts (field: "${kyleCfg.resPoints}")`);
      }
    } catch (err) {
      setKyleTestStatus("error");
      setKyleTestMsg(err.message || "Network error — check URL and CORS settings");
    }
  };

  const setCfg = (key, val) => setKyleCfg(p => ({ ...p, [key]: val }));


  const handleFile = file => {
    Papa.parse(file, {
      header: true, skipEmptyLines: true,
      complete: ({ data, meta }) => {
        const hdrs = meta.fields || [];
        setHeaders(hdrs); setRawRows(data);
        const map = {};
        ALL_COLS.forEach(col => {
          const m = hdrs.find(h => h.toLowerCase().replace(/\W/g,"") === col.toLowerCase().replace(/\W/g,""));
          if (m) map[col] = m;
        });
        setColMap(map);
      }
    });
  };

  const dlTemplate = () => {
    const a = Object.assign(document.createElement("a"), {
      href: "data:text/csv;charset=utf-8," + encodeURIComponent(SAMPLE_CSV),
      download: "milesplit_import_template.csv"
    });
    a.click();
  };

  const loadSample = () => {
    Papa.parse(SAMPLE_CSV, {
      header: true, skipEmptyLines: true,
      complete: ({ data, meta }) => {
        const hdrs = meta.fields || [];
        setHeaders(hdrs); setRawRows(data);
        const map = {};
        ALL_COLS.forEach(col => {
          const m = hdrs.find(h => h.toLowerCase().replace(/\W/g,"") === col.toLowerCase().replace(/\W/g,""));
          if (m) map[col] = m;
        });
        setColMap(map);
      }
    });
  };

  // ── Processing ───────────────────────────────────────────────────────────
  const processData = async () => {
    setStep("process");
    const log = []; const raw = [];
    for (let i = 0; i < rawRows.length; i++) {
      const row = rawRows[i];
      const g = k => (row[colMap[k]] || row[k] || "").trim();
      const name      = g("Athlete Name");
      const gender    = g("Gender").toUpperCase() || "M";
      const rawEvent  = normEvent(g("Event"));
      const mark      = g("Mark");
      const windRaw   = g("Wind (m/s)");
      const trackType = g("Track Type") || "flat";
      const school    = g("School");
      const city      = g("City");
      const state     = g("State");
      const country   = g("Country") || "USA";
      const date      = g("Date");
      const meet      = g("Meet");
      const isPR      = g("Is PR").toUpperCase() === "Y";
      const place     = [city, state].filter(Boolean).join(", ") || country;

      // ── Is this an indoor SH mark?
      const shBase    = resolveShBase(rawEvent);
      const isIndoor  = !!shBase;
      const baseEvent = shBase || rawEvent; // the outdoor equivalent event name

      // ── Step 1: parse raw mark to seconds/metres
      let markVal = toSecs(mark); // works for both time + field (returns NaN for bad input)

      // ── Step 2: indoor conversion (SH → flat-track equivalent)
      let convMark = mark;   // human-readable converted mark
      if (isIndoor && !isNaN(markVal)) {
        const p = WA[`${baseEvent}_${gender}`] || WA[`${baseEvent}_M`];
        if (p && p.type === "track") {
          const adjSecs = applyIndoorConv(rawEvent, gender, markVal, trackType);
          convMark = secsToStr(adjSecs);
          markVal  = adjSecs;
        }
      }

      // ── Step 3: wind adjustment (100m, 200m, LJ, TJ, 100H, 110H)
      let windAdj = false;
      const windVal = parseFloat(windRaw);
      if (!isNaN(windVal) && windVal !== 0 && WIND_EVENTS.has(baseEvent)) {
        const p = WA[`${baseEvent}_${gender}`] || WA[`${baseEvent}_M`];
        const isFieldEv = p && p.type === "field";
        const raw2 = isFieldEv ? markVal : (isNaN(markVal) ? toSecs(convMark) : markVal);
        const adjVal = applyWindAdj(baseEvent, raw2, windVal);
        if (!isNaN(adjVal)) {
          markVal  = adjVal;
          convMark = isFieldEv ? `${adjVal.toFixed(2)}m` : secsToStr(adjVal);
          windAdj  = true;
        }
      }

      // ── Step 4: WA 2025 scoring
      // Send the converted/adjusted mark to Kyle or built-in tables
      const markForScoring = isIndoor || windAdj ? convMark : mark;
      let waPoints = null, src = "built-in";

      if (useKyle && kyleCfg.url) {
        try {
          const r = await fetch(kyleCfg.url, {
            method: kyleCfg.method,
            headers: kyleHeaders(kyleCfg),
            body: JSON.stringify(kyleBody(kyleCfg, baseEvent, gender, markForScoring)),
          });
          if (r.ok) {
            const d = await r.json();
            waPoints = d[kyleCfg.resPoints] ?? d.points ?? d.wa_points ?? d.score ?? null;
            if (waPoints !== null) src = "kyle";
          }
        } catch (_) {}
      }
      if (waPoints === null) {
        waPoints = calcWA(markForScoring, baseEvent, gender);
        src = waPoints !== null ? "built-in" : "unknown";
      }

      const displayMark = fmtMark(mark, baseEvent); // always show original mark for display
      const pipeline = [
        isIndoor ? `Indoor (${trackType || "flat"}) → ${convMark}` : null,
        windAdj  ? `Wind ${windVal > 0 ? "+" : ""}${windVal} m/s → ${convMark}` : null,
        `WA pts: ${waPoints ?? "—"}`,
      ].filter(Boolean);

      log.push({ name, event: rawEvent, baseEvent, gender, mark: displayMark,
                 convMark, waPoints, src, ok: waPoints !== null,
                 isIndoor, windAdj, pipeline });
      raw.push({ name, gender, event: baseEvent, eventKey:`${baseEvent}_${gender}`,
                 mark: displayMark, convMark, waPoints: waPoints ?? 0,
                 school, place, country, date, meet, isPR, src,
                 isIndoor, windRaw: windRaw || null, windAdj, trackType, pipeline });

      if (i % 3 === 0) { setProcessLog([...log]); await new Promise(r => setTimeout(r, 0)); }
    }

    // Rank per event group, assign badges
    const byEvent = {};
    raw.forEach(a => { if (!byEvent[a.eventKey]) byEvent[a.eventKey] = []; byEvent[a.eventKey].push(a); });
    const final = [];
    Object.values(byEvent).forEach(grp => {
      grp.sort((a, b) => b.waPoints - a.waPoints);
      const countryBests = {};
      grp.forEach((a, i) => {
        const rank = i + 1;
        const badges = [];
        if (a.isPR)    badges.push("PR");
        if (rank === 1) badges.push("WL");
        if (rank <= 10) badges.push("TOP10");
        if (!countryBests[a.country]) { countryBests[a.country] = true; badges.push("NAT"); }
        if (a.isIndoor) badges.push("IND");
        if (a.windAdj)  badges.push("WIND");
        final.push({ ...a, rank, badges });
      });
    });

    setAthletes(final); setProcessLog(log);
    await new Promise(r => setTimeout(r, 200));
    setStep("report");
  };

  // ── Computed ─────────────────────────────────────────────────────────────
  const allEvents = useMemo(() => [...new Set(athletes.map(a => a.event))].sort(), [athletes]);

  const groups = useMemo(() => {
    const filt = athletes.filter(a => {
      if (filters.gender !== "all" && a.gender !== filters.gender) return false;
      if (filters.event  !== "all" && a.event  !== filters.event)  return false;
      if (filters.type   !== "all") {
        const p = WA[a.eventKey] || WA[`${a.event}_M`] || WA[`${a.event}_F`];
        if (p && p.type !== filters.type) return false;
      }
      if (filters.badge !== "all" && !(a.badges || []).includes(filters.badge)) return false;
      return true;
    });
    const map = {};
    filt.forEach(a => {
      if (!map[a.eventKey]) map[a.eventKey] = { event:a.event, gender:a.gender, athletes:[] };
      map[a.eventKey].athletes.push(a);
    });
    return Object.entries(map).sort(([a],[b]) => a.localeCompare(b));
  }, [athletes, filters]);

  const stats = useMemo(() => ({
    total:    athletes.length,
    prs:      athletes.filter(a => a.isPR).length,
    events:   [...new Set(athletes.map(a => a.event))].length,
    countries:[...new Set(athletes.map(a => a.country))].length,
    wl:       athletes.filter(a => (a.badges||[]).includes("WL")).length,
  }), [athletes]);

  // ── Export ───────────────────────────────────────────────────────────────
  const exportCSV = () => {
    const rows = [["Rank","Athlete","Gender","Event","Original Mark","Converted Mark","Wind (m/s)","Track Type","WA Points","School","Place","Country","Date","Meet","Badges","PR","WA Source","Pipeline"]];
    athletes.forEach(a => rows.push([
      a.rank, a.name, a.gender, a.event, a.mark, a.convMark || a.mark,
      a.windRaw || "", a.trackType || "", a.waPoints, a.school,
      a.place, a.country, a.date, a.meet, (a.badges||[]).join(";"),
      a.isPR?"Y":"N", a.src, (a.pipeline||[]).join(" → ")
    ]));
    const csv = rows.map(r => r.map(c => `"${String(c||"").replace(/"/g,'""')}"`).join(",")).join("\n");
    Object.assign(document.createElement("a"), {
      href: "data:text/csv;charset=utf-8," + encodeURIComponent(csv),
      download: `milesplit_report_${new Date().toISOString().slice(0,10)}.csv`
    }).click();
  };

  // ── Design tokens ────────────────────────────────────────────────────────
  const red = "#E4002B";
  const T = {
    wrap:      { padding:"1.5rem 0", fontFamily:"var(--font-sans)" },
    topBar:    { display:"flex", alignItems:"center", gap:10, marginBottom:"1.5rem", flexWrap:"wrap" },
    logo:      { background:red, color:"#fff", fontSize:11, fontWeight:500, padding:"4px 10px", borderRadius:6, letterSpacing:"0.05em", flexShrink:0 },
    h1:        { fontSize:18, fontWeight:500, color:"var(--color-text-primary)" },
    muted:     { fontSize:13, color:"var(--color-text-secondary)" },
    card:      { background:"var(--color-background-primary)", border:"0.5px solid var(--color-border-tertiary)", borderRadius:12, overflow:"hidden", marginBottom:"1.25rem" },
    cardPad:   { padding:"1rem 1.25rem" },
    statGrid:  { display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(110px,1fr))", gap:10, marginBottom:"1.5rem" },
    statCard:  { background:"var(--color-background-secondary)", borderRadius:8, padding:"0.75rem 1rem" },
    statLabel: { fontSize:12, color:"var(--color-text-secondary)", marginBottom:4 },
    statVal:   { fontSize:22, fontWeight:500, color:"var(--color-text-primary)" },
    dropzone:  (drag) => ({ border:`0.5px dashed ${drag?red:"var(--color-border-primary)"}`, borderRadius:12, padding:"2.5rem 1.5rem", textAlign:"center", cursor:"pointer", background:drag?"#FAECE7":"var(--color-background-secondary)", transition:"background 0.15s" }),
    btn:       { fontSize:13, padding:"7px 14px", borderRadius:8, cursor:"pointer", border:"0.5px solid var(--color-border-secondary)", background:"var(--color-background-primary)", color:"var(--color-text-primary)" },
    btnPrimary:{ fontSize:13, padding:"8px 18px", borderRadius:8, cursor:"pointer", border:"none", background:red, color:"#fff", fontWeight:500 },
    input:     { fontSize:13, padding:"7px 10px", borderRadius:8, border:"0.5px solid var(--color-border-secondary)", background:"var(--color-background-primary)", color:"var(--color-text-primary)" },
    genderPill:(g) => ({ display:"inline-flex", alignItems:"center", fontSize:11, fontWeight:500, padding:"2px 9px", borderRadius:20, background:g==="M"?"#B5D4F4":"#F4C0D1", color:g==="M"?"#0C447C":"#72243E" }),
    sponsBtn:  (active) => ({ display:"inline-flex", alignItems:"center", gap:4, fontSize:11, fontWeight:500, padding:"3px 10px", borderRadius:20, cursor:"pointer", background:active?"#FAEEDA":"var(--color-background-secondary)", color:active?"#633806":"var(--color-text-secondary)", border:`0.5px solid ${active?"#FAC775":"var(--color-border-tertiary)"}` }),
    premBtn:   (active) => ({ display:"inline-flex", alignItems:"center", gap:4, fontSize:11, fontWeight:500, padding:"3px 10px", borderRadius:20, cursor:"pointer", background:active?"#EEEDFE":"var(--color-background-secondary)", color:active?"#3C3489":"var(--color-text-secondary)", border:`0.5px solid ${active?"#AFA9EC":"var(--color-border-tertiary)"}` }),
    banner:    (t) => ({ display:"flex", alignItems:"flex-start", gap:10, padding:"10px 14px", margin:"0.75rem 0", borderRadius:"0 8px 8px 0", borderLeft:`2px solid ${t==="spons"?"#EF9F27":"#534AB7"}`, background:t==="spons"?"#FAEEDA":"#EEEDFE" }),
    bannerTxt: (t) => ({ fontSize:12, color:t==="spons"?"#633806":"#3C3489", flex:1 }),
    cta:       { fontSize:11, fontWeight:500, color:"#534AB7", cursor:"pointer", textDecoration:"underline", whiteSpace:"nowrap" },
    th:        { fontSize:11, fontWeight:500, color:"var(--color-text-secondary)", textTransform:"uppercase", letterSpacing:"0.05em", padding:"6px 10px", borderBottom:"0.5px solid var(--color-border-tertiary)", textAlign:"left", background:"var(--color-background-secondary)" },
    td:        { padding:"8px 10px", borderBottom:"0.5px solid var(--color-border-tertiary)", verticalAlign:"middle", color:"var(--color-text-primary)" },
    mark:      { fontSize:14, fontWeight:500, fontFamily:"var(--font-mono)", color:"var(--color-text-primary)" },
    pill:      (b) => ({ display:"inline-flex", alignItems:"center", fontSize:10, fontWeight:500, padding:"2px 7px", borderRadius:20, marginRight:3, background:BADGE_CFG[b]?.bg, color:BADGE_CFG[b]?.color }),
    logRow:    { display:"flex", gap:8, fontSize:12, padding:"4px 0", borderBottom:"0.5px solid var(--color-border-tertiary)", alignItems:"center" },
    editInline:{ background:"var(--color-background-secondary)", border:"0.5px solid var(--color-border-secondary)", borderRadius:8, padding:"10px 12px", margin:"4px 0 2px", display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" },
  };

  const stepNav = (current) => (
    <div style={{ display:"flex", marginBottom:"1.5rem" }}>
      {[["1","Import CSV","import"],["2","Process","process"],["3","Report","report"]].map(([n,l,k],i) => (
        <div key={k} style={{ display:"flex", alignItems:"center" }}>
          <div style={{ display:"flex", alignItems:"center", gap:6, padding:"5px 14px", background:k===current?"var(--color-background-info)":"var(--color-background-secondary)", border:"0.5px solid var(--color-border-tertiary)", borderRadius:i===0?"8px 0 0 8px":i===2?"0 8px 8px 0":"0" }}>
            <span style={{ fontSize:12, fontWeight:500, color:k===current?"var(--color-text-info)":"var(--color-text-tertiary)" }}>{n}</span>
            <span style={{ fontSize:12, color:k===current?"var(--color-text-info)":"var(--color-text-secondary)" }}>{l}</span>
          </div>
        </div>
      ))}
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════
  // STEP 1 — IMPORT
  // ═══════════════════════════════════════════════════════════════════════
  if (step === "import") return (
    <div style={T.wrap}>
      <div style={T.topBar}>
        <span style={T.logo}>MILESPLIT</span>
        <span style={T.h1}>Global performance report</span>
      </div>
      {stepNav("import")}

      {/* Drop zone */}
      <div style={T.card}>
        <div style={T.cardPad}>
          <div
            style={T.dropzone(dragging)}
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => { e.preventDefault(); setDragging(false); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); }}
            onClick={() => fileRef.current.click()}
          >
            <i className="ti ti-table-import" style={{ fontSize:28, color:"var(--color-text-tertiary)", display:"block", marginBottom:10 }} aria-hidden="true"/>
            <p style={{ fontSize:14, fontWeight:500, marginBottom:5, color:"var(--color-text-primary)" }}>Drop your CSV here or click to browse</p>
            <p style={{ fontSize:12, color:"var(--color-text-secondary)" }}>
              Columns: Athlete Name · Gender · Event · Mark · School · City · State · Country · Date · Meet · Is PR
            </p>
            <input ref={fileRef} type="file" accept=".csv" style={{ display:"none" }} onChange={e => handleFile(e.target.files[0])}/>
          </div>
          <div style={{ display:"flex", gap:8, marginTop:12, justifyContent:"flex-end" }}>
            <button style={T.btn} onClick={dlTemplate}>
              <i className="ti ti-download" style={{ fontSize:13, verticalAlign:-2, marginRight:5 }} aria-hidden="true"/>Download template
            </button>
            <button style={T.btn} onClick={loadSample}>
              <i className="ti ti-database" style={{ fontSize:13, verticalAlign:-2, marginRight:5 }} aria-hidden="true"/>Load sample data
            </button>
          </div>
        </div>
      </div>

      {/* Column mapping */}
      {rawRows.length > 0 && (
        <div style={T.card}>
          <div style={T.cardPad}>
            <p style={{ fontSize:14, fontWeight:500, marginBottom:3 }}>Column mapping</p>
            <p style={{ ...T.muted, marginBottom:14 }}>Auto-detected from your headers — adjust if needed</p>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px 20px" }}>
              {ALL_COLS.map(col => (
                <div key={col} style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <span style={{ fontSize:13, color:REQ_COLS.includes(col)?"var(--color-text-primary)":"var(--color-text-secondary)", width:130, flexShrink:0 }}>
                    {col}{REQ_COLS.includes(col) && <span style={{ color:red, marginLeft:2 }}>*</span>}
                  </span>
                  <select
                    value={colMap[col]||""}
                    onChange={e => setColMap(p => ({ ...p, [col]:e.target.value }))}
                    style={{ flex:1, fontSize:12, padding:"4px 8px", borderRadius:6, border:"0.5px solid var(--color-border-secondary)", background:"var(--color-background-primary)", color:"var(--color-text-primary)" }}
                  >
                    <option value="">— unmapped —</option>
                    {headers.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* WA Conversion engine */}
      {rawRows.length > 0 && (() => {
        const statusColor  = kyleTestStatus==="ok" ? "#27500A" : kyleTestStatus==="error" ? "#993C1D" : "var(--color-text-secondary)";
        const statusBg     = kyleTestStatus==="ok" ? "#EAF3DE" : kyleTestStatus==="error" ? "#FAECE7" : "var(--color-background-secondary)";
        const inputStyle   = { ...T.input, width:"100%", marginBottom:0 };
        const labelStyle   = { fontSize:12, color:"var(--color-text-secondary)", marginBottom:4, display:"block" };
        const fieldGrid    = { display:"grid", gridTemplateColumns:"1fr 1fr", gap:"10px 16px" };
        const sectionHead  = { fontSize:12, fontWeight:500, color:"var(--color-text-secondary)", textTransform:"uppercase", letterSpacing:"0.05em", margin:"14px 0 8px", borderTop:"0.5px solid var(--color-border-tertiary)", paddingTop:14 };
        return (
          <div style={T.card}>
            <div style={T.cardPad}>

              {/* Header row */}
              <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
                <i className="ti ti-calculator" style={{ fontSize:16, color:"var(--color-text-secondary)" }} aria-hidden="true"/>
                <p style={{ fontSize:14, fontWeight:500 }}>WA conversion engine</p>
                <span style={{ fontSize:11, padding:"2px 9px", borderRadius:20, background:useKyle ? statusBg : "var(--color-background-secondary)", color:useKyle ? (kyleTestStatus ? statusColor : "#27500A") : "var(--color-text-secondary)" }}>
                  {useKyle
                    ? kyleTestStatus === "ok"      ? "Connected — Kyle's calculator"
                      : kyleTestStatus === "error"  ? "Connection error"
                      : kyleTestStatus === "testing"? "Testing…"
                      : "Kyle's calculator"
                    : "Built-in WA 2025 tables"}
                </span>
              </div>

              {/* Toggle */}
              <label style={{ display:"flex", alignItems:"center", gap:8, fontSize:13, cursor:"pointer", marginBottom:12 }}>
                <input type="checkbox" checked={useKyle} onChange={e => { setUseKyle(e.target.checked); setKyleTestStatus(null); setKyleTestMsg(""); }}/>
                Route conversions through Kyle's calculator
              </label>

              {!useKyle && (
                <p style={{ fontSize:12, color:"var(--color-text-secondary)" }}>
                  Using built-in WA 2025 scoring tables for all events. Indoor (SH) conversion and wind adjustment are applied first regardless of which engine scores the result.
                </p>
              )}

              {useKyle && (<>

                {/* Endpoint + method */}
                <p style={sectionHead}>Endpoint</p>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 90px", gap:8, marginBottom:10 }}>
                  <div>
                    <label style={labelStyle}>URL</label>
                    <input style={inputStyle} value={kyleCfg.url} onChange={e => setCfg("url", e.target.value)} placeholder="https://kyle-calculator.milesplit.com/api/convert"/>
                  </div>
                  <div>
                    <label style={labelStyle}>Method</label>
                    <select value={kyleCfg.method} onChange={e => setCfg("method", e.target.value)}
                      style={{ width:"100%", fontSize:13, padding:"7px 8px", borderRadius:8, border:"0.5px solid var(--color-border-secondary)", background:"var(--color-background-primary)", color:"var(--color-text-primary)" }}>
                      <option>POST</option>
                      <option>GET</option>
                    </select>
                  </div>
                </div>

                {/* Auth */}
                <p style={sectionHead}>Authentication</p>
                <div style={{ ...fieldGrid, marginBottom:10 }}>
                  <div>
                    <label style={labelStyle}>Auth type</label>
                    <select value={kyleCfg.authType} onChange={e => setCfg("authType", e.target.value)}
                      style={{ width:"100%", fontSize:13, padding:"7px 8px", borderRadius:8, border:"0.5px solid var(--color-border-secondary)", background:"var(--color-background-primary)", color:"var(--color-text-primary)" }}>
                      <option value="none">None</option>
                      <option value="bearer">Bearer token</option>
                      <option value="apikey">API key (x-api-key)</option>
                      <option value="custom">Custom header</option>
                    </select>
                  </div>
                  {kyleCfg.authType === "custom" && (
                    <div>
                      <label style={labelStyle}>Header name</label>
                      <input style={inputStyle} value={kyleCfg.authHeader} onChange={e => setCfg("authHeader", e.target.value)} placeholder="X-Custom-Header"/>
                    </div>
                  )}
                  {kyleCfg.authType !== "none" && (
                    <div style={kyleCfg.authType === "custom" ? { gridColumn:"1 / -1" } : {}}>
                      <label style={labelStyle}>{kyleCfg.authType === "bearer" ? "Token" : kyleCfg.authType === "apikey" ? "API key" : "Value"}</label>
                      <input style={inputStyle} type="password" value={kyleCfg.authValue} onChange={e => setCfg("authValue", e.target.value)} placeholder="Paste your key or token"/>
                    </div>
                  )}
                </div>

                {/* Advanced: field mapping — collapsed by default */}
                <button
                  style={{ fontSize:12, color:"var(--color-text-secondary)", background:"none", border:"none", cursor:"pointer", padding:0, marginTop:4, display:"flex", alignItems:"center", gap:4 }}
                  onClick={() => setKyleShowAdv(p => !p)}
                >
                  <i className={`ti ${kyleShowAdv ? "ti-chevron-down" : "ti-chevron-right"}`} style={{ fontSize:13 }} aria-hidden="true"/>
                  {kyleShowAdv ? "Hide" : "Show"} advanced field mapping
                </button>

                {kyleShowAdv && (<>
                  <p style={sectionHead}>Request field names</p>
                  <p style={{ fontSize:11, color:"var(--color-text-secondary)", marginBottom:10 }}>
                    Map what field names Kyle's calculator expects in the POST body.
                  </p>
                  <div style={{ ...fieldGrid, marginBottom:10 }}>
                    {[["Event field","reqEvent","event"],["Gender field","reqGender","gender"],["Mark field","reqMark","mark"]].map(([lbl,key,ph]) => (
                      <div key={key}>
                        <label style={labelStyle}>{lbl}</label>
                        <input style={inputStyle} value={kyleCfg[key]} onChange={e => setCfg(key, e.target.value)} placeholder={ph}/>
                      </div>
                    ))}
                  </div>

                  <p style={sectionHead}>Response field names</p>
                  <p style={{ fontSize:11, color:"var(--color-text-secondary)", marginBottom:10 }}>
                    Which field in the JSON response holds the WA points value.
                  </p>
                  <div style={{ maxWidth:220 }}>
                    <label style={labelStyle}>Points field</label>
                    <input style={inputStyle} value={kyleCfg.resPoints} onChange={e => setCfg("resPoints", e.target.value)} placeholder="points"/>
                  </div>

                  {/* Request preview */}
                  <p style={sectionHead}>Request preview</p>
                  <pre style={{ fontSize:11, padding:"10px 12px", borderRadius:8, background:"var(--color-background-secondary)", color:"var(--color-text-secondary)", overflowX:"auto", marginBottom:0 }}>{`${kyleCfg.method} ${kyleCfg.url || "[url]"}\nContent-Type: application/json${kyleCfg.authType==="bearer"?`\nAuthorization: Bearer ${kyleCfg.authValue?"[token]":"[empty]"}`:kyleCfg.authType==="apikey"?`\nx-api-key: ${kyleCfg.authValue?"[key]":"[empty]"}`:kyleCfg.authType==="custom"?`\n${kyleCfg.authHeader}: ${kyleCfg.authValue?"[value]":"[empty]"}`:""}\n\n${JSON.stringify({[kyleCfg.reqEvent]:"100m",[kyleCfg.reqGender]:"M",[kyleCfg.reqMark]:"9.85"},null,2)}`}</pre>
                </>)}

                {/* Test connection */}
                <div style={{ marginTop:14, display:"flex", alignItems:"flex-start", gap:10, flexWrap:"wrap" }}>
                  <button
                    style={{ ...T.btn, display:"flex", alignItems:"center", gap:6 }}
                    onClick={testKyle}
                    disabled={kyleTestStatus === "testing"}
                  >
                    {kyleTestStatus === "testing"
                      ? <><i className="ti ti-loader" style={{ fontSize:13, animation:"spin 1s linear infinite" }} aria-hidden="true"/>Testing…</>
                      : <><i className="ti ti-plug" style={{ fontSize:13, verticalAlign:-1 }} aria-hidden="true"/>Test connection</>}
                  </button>
                  {kyleTestMsg && (
                    <div style={{ flex:1, fontSize:12, padding:"6px 10px", borderRadius:8, background:statusBg, color:statusColor, display:"flex", alignItems:"flex-start", gap:6 }}>
                      <i className={`ti ${kyleTestStatus==="ok"?"ti-check":"ti-alert-triangle"}`} style={{ fontSize:14, flexShrink:0, marginTop:1 }} aria-hidden="true"/>
                      {kyleTestMsg}
                    </div>
                  )}
                </div>

                <p style={{ fontSize:11, color:"var(--color-text-secondary)", marginTop:10 }}>
                  Falls back to built-in WA 2022 tables automatically if the endpoint is unreachable or returns an error.
                </p>

              </>)}
            </div>

            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        );
      })()}

      {rawRows.length > 0 && (
        <div style={{ display:"flex", justifyContent:"flex-end", alignItems:"center", gap:12 }}>
          <span style={T.muted}>{rawRows.length} row{rawRows.length !== 1 ? "s" : ""} loaded</span>
          <button style={T.btnPrimary} onClick={processData}>
            Process {rawRows.length} performances →
          </button>
        </div>
      )}
    </div>
  );

  // ═══════════════════════════════════════════════════════════════════════
  // STEP 2 — PROCESSING
  // ═══════════════════════════════════════════════════════════════════════
  if (step === "process") {
    const pct = rawRows.length ? Math.round(processLog.length / rawRows.length * 100) : 0;
    return (
      <div style={T.wrap}>
        <div style={T.topBar}>
          <span style={T.logo}>MILESPLIT</span>
          <span style={T.h1}>Processing performances…</span>
        </div>
        {stepNav("process")}
        <div style={T.card}>
          <div style={T.cardPad}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:8 }}>
              <div style={{ flex:1, background:"var(--color-background-secondary)", borderRadius:6, height:6, overflow:"hidden" }}>
                <div style={{ height:"100%", background:red, borderRadius:6, width:`${pct}%`, transition:"width 0.2s" }}/>
              </div>
              <span style={{ fontSize:13, fontWeight:500, color:"var(--color-text-primary)", minWidth:40 }}>{pct}%</span>
            </div>
            <p style={{ ...T.muted, marginBottom:12 }}>{processLog.length} / {rawRows.length} performances converted</p>
            <div style={{ maxHeight:340, overflow:"auto" }}>
              {[...processLog].reverse().map((l, i) => (
                <div key={i} style={{ ...T.logRow, flexWrap:"wrap" }}>
                  <i className={`ti ${l.ok ? "ti-check" : "ti-alert-triangle"}`} style={{ fontSize:14, color:l.ok?"#3B6D11":"#993C1D", flexShrink:0 }} aria-hidden="true"/>
                  <span style={{ flex:1, color:"var(--color-text-primary)", fontSize:13, minWidth:120 }}>{l.name}</span>
                  <span style={{ color:"var(--color-text-secondary)", fontSize:12 }}>{l.gender === "M" ? "Men" : "Women"} · {l.baseEvent || l.event}</span>
                  {l.isIndoor && <span style={{ background:"#E8F4FD", color:"#0C447C", borderRadius:20, fontSize:10, padding:"1px 7px" }}>Indoor</span>}
                  {l.windAdj  && <span style={{ background:"#F0F4F0", color:"#2E5E2E", borderRadius:20, fontSize:10, padding:"1px 7px" }}>Wind adj.</span>}
                  <span style={{ fontFamily:"var(--font-mono)", fontSize:12, minWidth:60, textAlign:"right" }}>{l.mark}</span>
                  {(l.isIndoor || l.windAdj) && l.convMark && l.convMark !== l.mark &&
                    <span style={{ fontFamily:"var(--font-mono)", fontSize:11, color:"var(--color-text-secondary)" }}>→ {l.convMark}</span>}
                  <span style={{ background:"#EEEDFE", color:"#3C3489", borderRadius:20, fontSize:10, padding:"1px 7px", minWidth:60, textAlign:"center" }}>
                    {l.waPoints !== null ? `${l.waPoints.toLocaleString()} pts` : "—"}
                  </span>
                  <span style={{ fontSize:10, color:"var(--color-text-tertiary)", minWidth:50 }}>{l.src}</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop:12, padding:"8px 12px", borderRadius:8, background:"#FFF8E6", border:"0.5px solid #F0C040", fontSize:11, color:"#7A5C00" }}>
              <strong>Coming soon — Elevation adjustment:</strong> College marks will be adjusted via TFRRS elevation calculator (<a href="https://tfrrs.org/conversion" target="_blank" rel="noreferrer" style={{ color:"#7A5C00" }}>tfrrs.org/conversion</a>). This step will be added once TFRRS API access is configured.
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // STEP 3 — REPORT
  // ═══════════════════════════════════════════════════════════════════════
  const resultCount = groups.reduce((s, [,g]) => s + g.athletes.length, 0);

  return (
    <div style={T.wrap}>
      <div style={T.topBar}>
        <span style={T.logo}>MILESPLIT</span>
        <span style={T.h1}>Global performance report</span>
        <div style={{ marginLeft:"auto", display:"flex", gap:6, flexWrap:"wrap" }}>
          <button style={T.btn} onClick={exportCSV}>
            <i className="ti ti-download" style={{ fontSize:13, verticalAlign:-2, marginRight:4 }} aria-hidden="true"/>Export CSV
          </button>
          <button style={T.btn} onClick={() => window.print()}>
            <i className="ti ti-printer" style={{ fontSize:13, verticalAlign:-2, marginRight:4 }} aria-hidden="true"/>Print / PDF
          </button>
          <button style={{ ...T.btn, color:"var(--color-text-secondary)" }} onClick={() => { setStep("import"); setAthletes([]); setRawRows([]); setHeaders([]); setProcessLog([]); }}>
            <i className="ti ti-refresh" style={{ fontSize:13, verticalAlign:-2, marginRight:4 }} aria-hidden="true"/>New import
          </button>
        </div>
      </div>

      {/* Summary stats */}
      <div style={T.statGrid}>
        {[["Athletes",stats.total],["Events",stats.events],["PRs",stats.prs],["Countries",stats.countries],["World leaders",stats.wl]].map(([l,v]) => (
          <div key={l} style={T.statCard}>
            <div style={T.statLabel}>{l}</div>
            <div style={T.statVal}>{v}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display:"flex", gap:8, marginBottom:"1.25rem", flexWrap:"wrap", alignItems:"center" }}>
        <span style={T.muted}>Filter:</span>
        {[
          ["gender", "All genders",  [["all","All genders"],["M","Men"],["F","Women"]]],
          ["type",   "All types",    [["all","All types"],["track","Track"],["field","Field"]]],
          ["event",  "All events",   [["all","All events"],...allEvents.map(e=>[e,e])]],
          ["badge",  "All badges",   [["all","All badges"],["PR","PRs only"],["WL","World leaders"],["TOP10","Top 10"],["NAT","Nat. leaders"]]],
        ].map(([key,,opts]) => (
          <select key={key} value={filters[key]} onChange={e => setFilters(p => ({ ...p, [key]:e.target.value }))}
            style={{ fontSize:13, padding:"5px 10px", borderRadius:8, border:"0.5px solid var(--color-border-secondary)", background:"var(--color-background-primary)", color:"var(--color-text-primary)", cursor:"pointer" }}>
            {opts.map(([v,l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        ))}
        <span style={{ ...T.muted, marginLeft:"auto" }}>{resultCount.toLocaleString()} result{resultCount !== 1 ? "s" : ""}</span>
      </div>

      {/* No results */}
      {groups.length === 0 && (
        <div style={{ textAlign:"center", padding:"3rem 1rem", color:"var(--color-text-secondary)" }}>
          <i className="ti ti-search" style={{ fontSize:28, display:"block", margin:"0 auto 10px" }} aria-hidden="true"/>
          No results match the current filters.
        </div>
      )}

      {/* Event groups */}
      {groups.map(([key, { event, gender, athletes:grpAthletes }]) => {
        const spons    = sponsors[key];
        const prem     = premiums[key];
        const typeInfo = WA[key] || WA[`${event}_M`] || WA[`${event}_F`];
        const isField  = typeInfo?.type === "field";

        return (
          <div key={key}>
            {/* Section header */}
            <div style={{ display:"flex", alignItems:"center", gap:8, margin:"1.5rem 0 0.5rem", flexWrap:"wrap" }}>
              <i className={`ti ${isField ? "ti-arrows-up-down" : "ti-player-play"}`}
                 style={{ fontSize:15, color:"var(--color-text-secondary)" }} aria-hidden="true"/>
              <span style={T.genderPill(gender)}>{gender === "M" ? "Men" : "Women"}</span>
              <span style={{ fontSize:15, fontWeight:500, color:"var(--color-text-primary)" }}>{event}</span>
              <div style={{ marginLeft:"auto", display:"flex", gap:6 }}>
                <button style={T.sponsBtn(!!spons)} onClick={() => { setEditSpons(editSpons===key?null:key); setEditSponsVal(spons||""); setEditPrem(null); }}>
                  <i className="ti ti-star" style={{ fontSize:12 }} aria-hidden="true"/>
                  {spons ? spons : "Add sponsor"}
                </button>
                <button style={T.premBtn(!!prem)} onClick={() => { setEditPrem(editPrem===key?null:key); setEditPremVal(prem||""); setEditSpons(null); }}>
                  <i className="ti ti-lock" style={{ fontSize:12 }} aria-hidden="true"/>
                  {prem ? "Premium" : "Add premium"}
                </button>
              </div>
            </div>

            {/* Inline sponsor edit */}
            {editSpons === key && (
              <div style={T.editInline}>
                <i className="ti ti-star" style={{ fontSize:16, color:"#BA7517" }} aria-hidden="true"/>
                <input
                  autoFocus
                  style={{ ...T.input, flex:1, minWidth:180 }}
                  value={editSponsVal}
                  onChange={e => setEditSponsVal(e.target.value)}
                  placeholder="Sponsor name, e.g. Nike Speed Series"
                  onKeyDown={e => { if (e.key==="Enter") { setSponsors(p=>({...p,[key]:editSponsVal})); setEditSpons(null); } }}
                />
                <button style={T.btnPrimary} onClick={() => { setSponsors(p=>({...p,[key]:editSponsVal})); setEditSpons(null); }}>Save</button>
                {spons && <button style={{ ...T.btn, color:"#993C1D" }} onClick={() => { setSponsors(p=>{const n={...p};delete n[key];return n;}); setEditSpons(null); }}>Remove</button>}
                <button style={T.btn} onClick={() => setEditSpons(null)}>Cancel</button>
              </div>
            )}

            {/* Inline premium edit */}
            {editPrem === key && (
              <div style={T.editInline}>
                <i className="ti ti-lock" style={{ fontSize:16, color:"#534AB7" }} aria-hidden="true"/>
                <input
                  autoFocus
                  style={{ ...T.input, flex:1, minWidth:200 }}
                  value={editPremVal}
                  onChange={e => setEditPremVal(e.target.value)}
                  placeholder="Premium article title or idea"
                  onKeyDown={e => { if (e.key==="Enter") { setPremiums(p=>({...p,[key]:editPremVal})); setEditPrem(null); } }}
                />
                <button style={T.btnPrimary} onClick={() => { setPremiums(p=>({...p,[key]:editPremVal})); setEditPrem(null); }}>Save</button>
                {prem && <button style={{ ...T.btn, color:"#993C1D" }} onClick={() => { setPremiums(p=>{const n={...p};delete n[key];return n;}); setEditPrem(null); }}>Remove</button>}
                <button style={T.btn} onClick={() => setEditPrem(null)}>Cancel</button>
              </div>
            )}

            {/* Card */}
            <div style={T.card}>
              {(spons || prem) && (
                <div style={{ padding:"0.75rem 1.25rem 0" }}>
                  {spons && (
                    <div style={T.banner("spons")}>
                      <i className="ti ti-star" style={{ fontSize:16, color:"#BA7517", marginTop:1 }} aria-hidden="true"/>
                      <span style={T.bannerTxt("spons")}>
                        <strong>Sponsored by {spons}</strong> — active sponsored content slot for this event.
                      </span>
                      <span style={T.cta} onClick={() => { const t=`Draft a sponsored content brief for ${spons} covering ${gender==="M"?"Men's":"Women's"} ${event} based on the top ranked performances.`; navigator.clipboard?.writeText(t).catch(()=>{}); window.open(`https://claude.ai/new?q=${encodeURIComponent(t)}`,'_blank'); }}>Draft brief ↗</span>
                    </div>
                  )}
                  {prem && (
                    <div style={T.banner("prem")}>
                      <i className="ti ti-lock" style={{ fontSize:16, color:"#534AB7", marginTop:1 }} aria-hidden="true"/>
                      <span style={T.bannerTxt("prem")}>
                        <strong>Premium content idea:</strong> {prem}
                      </span>
                      <span style={T.cta} onClick={() => { const t=`Write a premium content outline for MileSplit: "${prem}"`; navigator.clipboard?.writeText(t).catch(()=>{}); window.open(`https://claude.ai/new?q=${encodeURIComponent(t)}`,'_blank'); }}>Outline ↗</span>
                    </div>
                  )}
                </div>
              )}

              <div style={{ overflowX:"auto" }}>
                <table style={{ width:"100%", borderCollapse:"collapse", fontSize:13, tableLayout:"fixed" }}>
                  <thead>
                    <tr>
                      <th style={{ ...T.th, width:38, textAlign:"center" }}>#</th>
                      <th style={{ ...T.th, width:"26%" }}>Athlete</th>
                      <th style={{ ...T.th, width:"13%" }}>Mark</th>
                      <th style={{ ...T.th, width:"9%" }}>WA pts</th>
                      <th style={{ ...T.th, width:"24%" }}>Badges</th>
                      <th style={{ ...T.th, width:"14%" }}>Date / meet</th>
                      <th style={{ ...T.th, width:"9%" }}>Country</th>
                      <th style={{ ...T.th, width:36, textAlign:"center" }}>
                        <i className="ti ti-star" style={{ fontSize:13 }} aria-hidden="true"/>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {grpAthletes.map((a, i) => (
                      <tr key={i} style={{ background:i%2===0?"transparent":"var(--color-background-secondary)" }}>
                        <td style={{ ...T.td, textAlign:"center" }}>
                          {a.rank===1 ? <span style={{ color:"#BA7517" }}>🥇</span>
                           : a.rank===2 ? <span style={{ color:"#888" }}>🥈</span>
                           : a.rank===3 ? <span style={{ color:"#854F0B" }}>🥉</span>
                           : <span style={{ color:"var(--color-text-secondary)" }}>{a.rank}</span>}
                        </td>
                        <td style={T.td}>
                          <div style={{ fontWeight:500, fontSize:13 }}>{a.name}</div>
                          <div style={{ fontSize:11, color:"var(--color-text-secondary)" }}>
                            {[a.school, a.place].filter(Boolean).join(" · ")}
                          </div>
                        </td>
                        <td style={T.td}>
                          <span style={T.mark}>{a.mark}</span>
                          {(a.isIndoor || a.windAdj) && a.convMark && a.convMark !== a.mark && (
                            <div style={{ fontSize:10, color:"var(--color-text-secondary)", marginTop:2 }}>
                              → {a.convMark}
                            </div>
                          )}
                          {a.windRaw && <div style={{ fontSize:10, color:"#2E5E2E", marginTop:1 }}>w: {a.windRaw}</div>}
                        </td>
                        <td style={{ ...T.td, fontSize:12, color:"var(--color-text-secondary)" }}>
                          {a.waPoints ? a.waPoints.toLocaleString() : "—"}
                        </td>
                        <td style={T.td}>
                          {(a.badges||[]).filter(b => BADGE_CFG[b]).map(b => (
                            <span key={b} style={T.pill(b)}>{BADGE_CFG[b].label}</span>
                          ))}
                        </td>
                        <td style={T.td}>
                          <a href="#" onClick={e => e.preventDefault()}
                             style={{ fontSize:12, color:"var(--color-text-info)", textDecoration:"none" }}>
                            {fmtDate(a.date)}
                          </a>
                          <div style={{ fontSize:11, color:"var(--color-text-secondary)", marginTop:1 }}>{a.meet}</div>
                        </td>
                        <td style={{ ...T.td, fontSize:13, fontWeight:500 }}>{a.country}</td>
                        <td style={{ ...T.td, textAlign:"center" }}>
                          {a.isPR && <i className="ti ti-star" style={{ fontSize:14, color:"#BA7517" }} aria-hidden="true"/>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })}

      <div style={{ marginTop:"1rem", paddingTop:"1rem", borderTop:"0.5px solid var(--color-border-tertiary)", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span style={{ fontSize:11, color:"var(--color-text-tertiary)" }}>
          WA points: {athletes.some(a=>a.src==="kyle") ? `Kyle's calculator — ${kyleCfg.url}` : "Built-in WA 2025 tables"}
          {" · "}Indoor conversion: USTF chart{" · "}Wind adj: WA official formulas{" · "}
          Generated {new Date().toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}
        </span>
        <div style={{ display:"flex", gap:6 }}>
          <button style={T.btn} onClick={exportCSV}>
            <i className="ti ti-download" style={{ fontSize:13, verticalAlign:-2, marginRight:4 }} aria-hidden="true"/>Export CSV
          </button>
        </div>
      </div>
    </div>
  );
}
