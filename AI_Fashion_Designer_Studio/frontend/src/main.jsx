import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import axios from "axios";
import { Sparkles, Scissors, Ruler, Palette, Camera, Shirt, Upload, WandSparkles, LayoutDashboard, Heart, Settings, Menu, X, Check, ChevronRight, Plus, Save, RefreshCw, Image as ImageIcon, Leaf, UserRound, LogIn, LogOut, AlertCircle } from "lucide-react";
import "./styles.css";

const API = import.meta.env.VITE_API_BASE || "http://localhost:4000";
const garments = [
  {name:"A-line Dress",kind:"DRESSES",shape:"dress",desc:"A timeless, softly flared silhouette",fabric:2.6},
  {name:"Frock",kind:"DRESSES",shape:"frock",desc:"Playful volume with a defined waist",fabric:2.3},
  {name:"Kurti",kind:"ETHNIC",shape:"kurti",desc:"Easy elegance for everyday dressing",fabric:2.1},
  {name:"Kurta Set",kind:"ETHNIC",shape:"kurti",desc:"Kurta, bottom and dupatta, styled together",fabric:3.8},
  {name:"Straight Kurta Set",kind:"ETHNIC",shape:"kurti",desc:"A clean, versatile straight-cut set",fabric:3.2},
  {name:"Palazzo Set",kind:"ETHNIC",shape:"palazzo",desc:"Flowy palazzo with a coordinated kurta",fabric:3.8},
  {name:"Sharara Set",kind:"ETHNIC",shape:"palazzo",desc:"Flared sharara with kurta and dupatta",fabric:4.4},
  {name:"Gharara Set",kind:"ETHNIC",shape:"palazzo",desc:"Traditional gharara with kurta and dupatta",fabric:4.5},
  {name:"Lehenga",kind:"ETHNIC",shape:"dress",desc:"A celebration-ready three-piece ensemble",fabric:5.5},
  {name:"Saree",kind:"ETHNIC",shape:"dress",desc:"A timeless draped silhouette with blouse",fabric:5.5},
  {name:"Anarkali Suit",kind:"ETHNIC",shape:"dress",desc:"A flowing traditional silhouette",fabric:4.2},
  {name:"Salwar Suit Set",kind:"ETHNIC",shape:"kurti",desc:"A coordinated three-piece classic",fabric:4.0},
  {name:"Churidar Suit",kind:"ETHNIC",shape:"kurti",desc:"Fitted churidar with a graceful kurta",fabric:3.5},
  {name:"Dhoti Set",kind:"ETHNIC",shape:"palazzo",desc:"Contemporary draped dhoti with kurta",fabric:3.4},
  {name:"Indo-Western Set",kind:"ETHNIC",shape:"dress",desc:"A modern fusion silhouette",fabric:4.0},
  {name:"Jacket Suit Set",kind:"ETHNIC",shape:"kurti",desc:"Layered ethnic jacket with coordinated separates",fabric:4.2},
  {name:"Co-ord Set",kind:"ETHNIC",shape:"shirt",desc:"An easy matching top-and-bottom set",fabric:2.8},
  {name:"Crop Top & Skirt",kind:"ETHNIC",shape:"skirt",desc:"A festive two-piece fusion look",fabric:3.2},
  {name:"Shirt",kind:"TOPS",shape:"shirt",desc:"A crisp tailored essential",fabric:1.6},
  {name:"Skirt",kind:"BOTTOMS",shape:"skirt",desc:"A graceful movement-led silhouette",fabric:1.7},
  {name:"Palazzo",kind:"BOTTOMS",shape:"palazzo",desc:"Fluid, relaxed wide-leg tailoring",fabric:2.2},
  {name:"Gown",kind:"OCCASION",shape:"gown",desc:"An occasion-ready statement piece",fabric:3.8}
];
const moneyless = n => `${Number(n||0).toFixed(2)} m`;
const fabricPartsFor = garment => ({
  "Lehenga": ["Skirt", "Choli", "Dupatta"],
  "Anarkali Suit": ["Anarkali / Kameez", "Bottom", "Dupatta"],
  "Salwar Suit Set": ["Kameez / Top", "Salwar / Bottom", "Dupatta"],
  "Kurta Set": ["Kurta", "Bottom", "Dupatta"],
  "Straight Kurta Set": ["Kurta", "Bottom", "Dupatta"],
  "Palazzo Set": ["Kurta", "Palazzo", "Dupatta"],
  "Sharara Set": ["Kurta", "Sharara", "Dupatta"],
  "Gharara Set": ["Kurta", "Gharara", "Dupatta"],
  "Churidar Suit": ["Kurta", "Churidar", "Dupatta"],
  "Dhoti Set": ["Kurta", "Dhoti", "Dupatta"],
  "Indo-Western Set": ["Top", "Bottom", "Dupatta / Cape"],
  "Jacket Suit Set": ["Inner / Kurta", "Bottom", "Jacket", "Dupatta"],
  "Co-ord Set": ["Top", "Bottom"],
  "Crop Top & Skirt": ["Crop Top", "Skirt", "Dupatta"],
  "Saree": ["Saree", "Blouse"]
}[garment] || ["Main fabric"]);
function App(){
  const [active,setActive]=useState("studio"), [selected,setSelected]=useState(garments[0]), [fabric,setFabric]=useState(null), [fabricInfo,setFabricInfo]=useState(null), [fabricUploads,setFabricUploads]=useState({}), [selfie,setSelfie]=useState(null), [measure,setMeasure]=useState({height:"160",bust:"90",waist:"75",hips:"95",shoulder:"38",sleeve:"58",unit:"cm"}), [estimate,setEstimate]=useState(null), [notes,setNotes]=useState("Elegant, flattering fit with clean finishing"), [generated,setGenerated]=useState(""), [busy,setBusy]=useState(false), [message,setMessage]=useState(""), [error,setError]=useState(""), [saved,setSaved]=useState(false), [user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem("atelierUser"))}catch{return null}}), [token,setToken]=useState(()=>localStorage.getItem("atelierToken")||""), [authOpen,setAuthOpen]=useState(false), [authMode,setAuthMode]=useState("login"), [authForm,setAuthForm]=useState({name:"",email:"",password:""}), [filter,setFilter]=useState("ALL"), [mobileOpen,setMobileOpen]=useState(false);
  const http=axios.create({baseURL:API,headers:token?{Authorization:`Bearer ${token}`}:{}}); 
  const filtered=useMemo(()=>garments.filter(g=>filter==="ALL"||g.kind===filter),[filter]);
  const updateMeasure=(k,v)=>setMeasure(m=>({...m,[k]:v}));
  const upload=async(file,type,part="Main fabric")=>{
    if(!file)return;
    const fd=new FormData();fd.append("image",file);
    try{const {data}=await axios.post(`${API}/api/uploads/${type}`,fd);if(type==="fabric"){const item={file,url:`${API}${data.imageUrl}`,info:data};setFabricUploads(prev=>({...prev,[part]:item}));if(!fabric||part===fabricPartsFor(selected.name)[0]){setFabric(item);setFabricInfo(data);}setMessage(`${part} fabric image analysed successfully.`);}else{setSelfie({file,url:`${API}${data.imageUrl}`});setMessage("Selfie uploaded. Colour sample is approximate.");}}
    catch(e){setError(e.response?.data?.error||"Upload failed.");}
  };
  const calc=async()=>{
    setError("");setMessage("");
    try{const {data}=await axios.post(`${API}/api/fabric/estimate`,{...measure,garment:selected.name});setEstimate(data);setMessage("Fabric estimate calculated.");}
    catch(e){setError(e.response?.data?.error||"Could not calculate fabric.");}
  };
  const requiredFabricParts=fabricPartsFor(selected.name);
  const uploadedFabricParts=requiredFabricParts.filter(part=>fabricUploads[part]);
  const allFabricsUploaded=uploadedFabricParts.length===requiredFabricParts.length;
  const generate=async()=>{
    if(!allFabricsUploaded){setError(`Please upload fabric for: ${requiredFabricParts.filter(part=>!fabricUploads[part]).join(", ")}.`);return;}
    setBusy(true);setError("");setMessage("");setSaved(false);
    try{
      const fd=new FormData();
      requiredFabricParts.forEach(part=>fd.append("fabrics",fabricUploads[part].file));
      fd.append("fabricParts",JSON.stringify(requiredFabricParts.map(part=>({part,name:fabricUploads[part].file.name,dominantColor:fabricUploads[part].info?.dominantColor||""}))));
      fd.append("garment",selected.name);fd.append("fabricColor",uploadedFabricParts.map(part=>`${part}: ${fabricUploads[part].info?.dominantColor||"unknown"}`).join("; "));fd.append("fabricName",uploadedFabricParts.map(part=>`${part}: ${fabricUploads[part].file.name}`).join("; "));fd.append("measurements",JSON.stringify(measure));fd.append("notes",notes);
      const {data}=await axios.post(`${API}/api/designs/generate`,fd,{timeout:180000});
      setGenerated(`${API}${data.imageUrl}`);setMessage("Your design is ready.");
    }catch(e){setError(e.response?.data?.error||"Generation failed. Check backend and API configuration.");}
    finally{setBusy(false);}
  };
  const saveDesign=async()=>{
    if(!generated){setError("Generate a design first.");return;}
    if(!token){setAuthOpen(true);setMessage("Log in to save your design.");return;}
    try{await http.post("/api/designs",{title:`${selected.name} — ${new Date().toLocaleDateString()}`,garment:selected.name,fabricColor:uploadedFabricParts.map(part=>`${part}: ${fabricUploads[part]?.info?.dominantColor||""}`).join("; "),fabricName:uploadedFabricParts.map(part=>`${part}: ${fabricUploads[part]?.file.name||""}`).join("; "),fabricParts:requiredFabricParts.map(part=>({part,name:fabricUploads[part]?.file.name||"",image:fabricUploads[part]?.url||"",dominantColor:fabricUploads[part]?.info?.dominantColor||""})),measurements:measure,generatedImage:generated,fabricImage:fabric?.url||"",fabricMeters:estimate?.fabricMeters||0,wasteMeters:estimate?.wasteMeters||0,notes});setSaved(true);setMessage("Design saved to your account.");}
    catch(e){setError(e.response?.data?.error||"Could not save design.");}
  };
  const submitAuth=async(e)=>{
    e.preventDefault();setError("");
    try{const {data}=await axios.post(`${API}/api/auth/${authMode}`,authForm);setToken(data.token);setUser(data.user);localStorage.setItem("atelierToken",data.token);localStorage.setItem("atelierUser",JSON.stringify(data.user));setAuthOpen(false);setMessage(`Welcome${data.user.name?`, ${data.user.name}`:""}!`);}
    catch(e){setError(e.response?.data?.error||"Authentication failed.");}
  };
  const logout=()=>{setToken("");setUser(null);localStorage.removeItem("atelierToken");localStorage.removeItem("atelierUser");setMessage("You have been logged out.");};
  const nav=[["studio","Studio",LayoutDashboard],["measurements","Measurements",Ruler],["colour","Colour Lab",Palette],["saved","My Designs",Heart]];
  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen?"open":""}`}>
      <div className="brand"><div className="brand-mark"><Scissors size={20}/></div><div><b>ATELIER</b><span>AI FASHION STUDIO</span></div><button className="mobile-close" onClick={()=>setMobileOpen(false)}><X/></button></div>
      <div className="side-label">WORKSPACE</div>
      <nav>{nav.map(([id,label,Icon])=><button key={id} className={`nav-item ${active===id?"active":""}`} onClick={()=>{setActive(id);setMobileOpen(false)}}><Icon size={18}/>{label}{id==="saved"&&<span className="nav-dot"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="side-note"><Sparkles size={17}/><div><b>Your style, reimagined.</b><span>Thoughtful design starts here.</span></div></div><button className="profile" onClick={()=>user?logout():setAuthOpen(true)}><div className="avatar">{user?.name?.[0]?.toUpperCase()||<UserRound size={17}/>}</div><div className="profile-copy"><b>{user?.name||"Guest Designer"}</b><span>{user?.email||"Sign in to save work"}</span></div>{user?<LogOut size={16}/>:<LogIn size={16}/>}</button></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="menu-btn" onClick={()=>setMobileOpen(true)}><Menu/></button><div className="breadcrumb">WORKSPACE <ChevronRight size={13}/> <b>{nav.find(n=>n[0]===active)?.[1].toUpperCase()||"STUDIO"}</b></div><div className="top-actions"><span className="status"><i/> Studio is ready</span><button className="top-avatar" onClick={()=>user?logout():setAuthOpen(true)}>{user?.name?.[0]?.toUpperCase()||"G"}</button></div></header>
      {active==="studio"&&<div className="page">
        <section className="hero"><div><div className="eyebrow"><span/> THE ART OF PERSONAL STYLE</div><h1>Design a look<br/><em>that feels like you.</em></h1><p>Choose your silhouette, explore your fabric, and let a little AI magic bring your vision to life.</p><button className="primary-btn" onClick={()=>document.getElementById("design-workspace")?.scrollIntoView({behavior:"smooth"})}>Start creating <ChevronRight size={17}/></button></div><div className="hero-art"><div className="hero-circle"></div><div className="hero-caption"><span>THE ATELIER EDIT</span><b>01 / MADE TO INSPIRE</b></div><div className="hero-flower">✳</div></div></section>
        <div className="section-heading" id="design-workspace"><div><span className="eyebrow">YOUR CREATIVE WORKSPACE</span><h2>Let's make something beautiful.</h2></div><span className="step-count">01 — 04</span></div>
        <div className="workspace-grid">
          <section className="panel garment-panel"><div className="panel-head"><div><span className="step-tag">01</span><h3>Choose your silhouette</h3><p>Start with a shape you love.</p></div><Shirt className="head-icon"/></div>
            <div className="filters">{["ALL","DRESSES","ETHNIC","TOPS","BOTTOMS","OCCASION"].map(f=><button key={f} className={filter===f?"selected":""} onClick={()=>setFilter(f)}>{f}</button>)}</div>
            <div className="garment-grid">{filtered.map(g=><button key={g.name} className={`garment-card ${selected.name===g.name?"chosen":""}`} onClick={()=>{setSelected(g);setEstimate(null);setFabricUploads({});setFabric(null);setFabricInfo(null);setGenerated("");setError("");}}><div className={`garment-art ${g.shape}`}><GarmentSketch type={g.shape}/></div><div className="garment-meta"><div><b>{g.name}</b><span>{g.desc}</span></div>{selected.name===g.name?<span className="check"><Check size={13}/></span>:<Plus size={16}/>}</div></button>)}</div>
          </section>
          <section className="panel measure-panel"><div className="panel-head"><div><span className="step-tag">02</span><h3>Your measurements</h3><p>A little detail makes it yours.</p></div><Ruler className="head-icon"/></div>
            <div className="unit-toggle"><span>MEASUREMENT UNIT</span><div><button className={measure.unit==="cm"?"on":""} onClick={()=>updateMeasure("unit","cm")}>CM</button><button className={measure.unit==="in"?"on":""} onClick={()=>updateMeasure("unit","in")}>IN</button></div></div>
            <div className="measure-fields">{[["height","Height"],["bust","Bust"],["waist","Waist"],["hips","Hips"],["shoulder","Shoulder"],["sleeve","Sleeve"]].map(([k,l])=><label key={k}>{l}<div className="number-input"><input type="number" min="1" value={measure[k]} onChange={e=>updateMeasure(k,e.target.value)}/><span>{measure.unit}</span></div></label>)}</div>
            <div className="measure-foot"><span><Check size={14}/> Your measurements stay private</span><button className="text-btn" onClick={calc}>Calculate fabric <ChevronRight size={14}/></button></div>
            {estimate&&<div className="estimate-box"><div><span>ESTIMATED FABRIC</span><b>{moneyless(estimate.fabricMeters)}</b></div><div><span>WASTE ALLOWANCE</span><b>{moneyless(estimate.wasteMeters)}</b></div><div><span>TOTAL TO BUY</span><b>{moneyless(estimate.totalMeters)}</b></div><small>{estimate.tip}</small></div>}
          </section>
          <section className="panel upload-panel"><div className="panel-head"><div><span className="step-tag">03</span><h3>Explore your fabric</h3><p>Bring your favourite texture into the studio.</p></div><Palette className="head-icon"/></div>
            <div className="fabric-parts-grid">{requiredFabricParts.map((part,index)=>{const item=fabricUploads[part];return <div className="fabric-part-card" key={part}><div className="fabric-part-heading"><b>{part} fabric</b><span>{String(index+1).padStart(2,"0")}</span></div><label className={`upload-zone ${item?"has-file":""}`}><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>upload(e.target.files?.[0],"fabric",part)}/>{item?<><img src={item.url} alt={`${part} fabric preview`}/><div className="upload-overlay"><Check size={17}/> Uploaded · Change image</div></>:<><div className="upload-icon"><Upload/></div><b>Upload {part.toLowerCase()} fabric</b><span>PNG, JPG, WEBP · 8 MB max</span></>}</label>{item&&<div className="palette-row"><div><b>{item.info?.dominantColor||"Colour detected"}</b><span>Dominant colour</span></div><div className="swatches">{item.info?.palette?.map(c=><i key={c} style={{background:c}} title={c}/>)}</div></div>}</div>})}</div>
            <div className="selfie-row"><div className="selfie-icon"><Camera/></div><div><b>Personal colour inspiration</b><span>Optional selfie upload for a visual reference.</span></div><label className="small-upload">{selfie?"Replace":"Upload"}<input type="file" accept="image/*" onChange={e=>upload(e.target.files?.[0],"selfie")}/></label></div>
            {selfie&&<div className="selfie-preview"><img src={selfie.url}/><span>Selfie uploaded · Colour sample is approximate</span></div>}
          </section>
          <section className="panel notes-panel"><div className="panel-head"><div><span className="step-tag">04</span><h3>Make it yours</h3><p>Tell the studio what you have in mind.</p></div><WandSparkles className="head-icon"/></div>
            <label className="notes-label">DESIGN NOTES<textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="e.g. puff sleeves, sweetheart neckline, minimal detailing..."/></label>
            <div className="generation-tip"><Sparkles size={17}/><span>For the best result, upload a clear fabric photo with good lighting.</span></div>
            <button className="generate-btn" disabled={busy||!allFabricsUploaded} onClick={generate}>{busy?<><RefreshCw className="spin" size={17}/> Creating your design...</>:<><Sparkles size={17}/> Generate with AI <ChevronRight size={17}/></>}</button>
            {!allFabricsUploaded&&<small className="hint">Upload {requiredFabricParts.filter(part=>!fabricUploads[part]).join(", ")} fabric to enable generation.</small>}
          </section>
        </div>
        {(error||message)&&<div className={`notice ${error?"error":"success"}`}><AlertCircle size={16}/><span>{error||message}</span><button onClick={()=>{setError("");setMessage("")}}><X size={15}/></button></div>}
        <section className="result-section"><div className="result-heading"><div><span className="eyebrow">THE FINAL LOOK</span><h2>Your design preview</h2><p>A first glimpse of something uniquely yours.</p></div>{generated&&<button className="outline-btn" onClick={saveDesign}><Save size={16}/>{saved?"Saved":"Save design"}</button>}</div>
          <div className={`preview-stage ${generated?"has-result":""}`}>{generated?<><img src={generated} alt="AI generated garment preview"/><div className="preview-info"><span>ATELIER · DESIGN PREVIEW</span><b>{selected.name}</b><small>{fabricInfo?.dominantColor||"Custom fabric"} · Made to inspire</small></div></>:<div className="empty-preview"><div className="empty-icon"><ImageIcon size={28}/></div><span>YOUR CANVAS AWAITS</span><h3>Beautiful things take shape here.</h3><p>Your AI-generated garment will appear here once you bring together a silhouette and fabric.</p><div className="preview-steps"><span><i>01</i> Choose a shape</span><span><i>02</i> Add your fabric</span><span><i>03</i> Generate your look</span></div></div>}</div>
        </section>
      </div>}
      {active==="measurements"&&<div className="page simple-page"><span className="eyebrow">YOUR FIT PROFILE</span><h1>Measurements,<br/><em>made personal.</em></h1><p>Update your fit details in the studio workspace. Your measurements help estimate fabric needs and guide garment proportions.</p><button className="primary-btn" onClick={()=>setActive("studio")}>Open measurement workspace <ChevronRight size={17}/></button></div>}
      {active==="colour"&&<div className="page simple-page"><span className="eyebrow">COLOUR & TEXTURE</span><h1>Find your <em>palette.</em></h1><p>Upload a fabric image in the studio to extract an approximate dominant colour palette. Add a selfie as an optional visual reference.</p><button className="primary-btn" onClick={()=>setActive("studio")}>Open colour lab <ChevronRight size={17}/></button></div>}
      {active==="saved"&&<div className="page simple-page"><span className="eyebrow">YOUR CREATIONS</span><h1>A wardrobe of <em>possibilities.</em></h1><p>{token?"Your saved designs are stored in your account.":"Sign in and save generated looks to build your personal design collection."}</p><button className="primary-btn" onClick={()=>token?setActive("studio"):setAuthOpen(true)}>{token?"Back to studio":"Sign in to continue"} <ChevronRight size={17}/></button></div>}
      <footer className="footer"><span>ATELIER © 2026</span><span>DESIGNED WITH INTENTION · MADE WITH YOU</span><span>PRIVACY FIRST</span></footer>
    </main>
    {authOpen&&<div className="modal-backdrop" onClick={()=>setAuthOpen(false)}><form className="auth-modal" onSubmit={submitAuth} onClick={e=>e.stopPropagation()}><button type="button" className="modal-x" onClick={()=>setAuthOpen(false)}><X/></button><div className="brand-mark"><Scissors/></div><span className="eyebrow">WELCOME TO ATELIER</span><h2>{authMode==="login"?"Welcome back.":"Create your account."}</h2><p>Save your ideas and return to your designs whenever inspiration strikes.</p>{authMode==="register"&&<label>Your name<input required value={authForm.name} onChange={e=>setAuthForm({...authForm,name:e.target.value})}/></label>}<label>Email address<input type="email" required value={authForm.email} onChange={e=>setAuthForm({...authForm,email:e.target.value})}/></label><label>Password<input type="password" minLength="8" required value={authForm.password} onChange={e=>setAuthForm({...authForm,password:e.target.value})}/></label><button className="primary-btn full">{authMode==="login"?"Sign in":"Create account"} <ChevronRight size={17}/></button><button type="button" className="switch-auth" onClick={()=>setAuthMode(authMode==="login"?"register":"login")}>{authMode==="login"?"New to Atelier? Create an account":"Already have an account? Sign in"}</button></form></div>}
  </div>;
}
function GarmentSketch({type}){
  const paths={lehenga:"M39 20 L61 20 L82 96 Q50 108 18 96Z",anarkali:"M43 18 L57 18 L64 30 L58 43 Q76 63 84 98 Q50 106 16 98 Q24 63 42 43Z",salwar:"M40 18 L60 18 L66 50 L61 94 L51 94 L48 56 L39 94 L29 94 L34 50Z",dress:"M45 18 Q50 25 55 18 L63 25 L58 40 L73 91 Q50 103 27 91 L42 40 L37 25Z",frock:"M45 18 Q50 25 55 18 L63 25 L58 39 Q72 47 78 90 Q50 103 22 90 Q28 47 42 39Z",kurti:"M43 18 L57 18 L64 29 L59 43 L66 94 L34 94 L41 43 L36 29Z",shirt:"M39 18 L50 25 L61 18 L76 31 L65 45 L61 40 L62 92 L38 92 L39 40 L35 45 L24 31Z",skirt:"M39 24 L61 24 L76 93 Q50 100 24 93Z",palazzo:"M38 20 L62 20 L65 42 L60 95 L50 95 L47 50 L40 95 L30 95 L35 42Z",saree:"M42 18 L58 18 L65 40 Q80 64 76 96 L22 96 Q32 69 35 42Z",gown:"M43 18 L57 18 L65 30 L59 42 Q73 60 84 96 Q50 106 16 96 Q27 60 41 42 L35 30Z"};
  const shape=paths[type]||paths.dress;
  return <svg viewBox="0 0 100 112" aria-hidden="true"><path d={shape} fill="currentColor" opacity=".22" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="M50 25V91" stroke="currentColor" opacity=".28" strokeDasharray="2 3"/><path d="M41 42 Q50 47 59 42" fill="none" stroke="currentColor" opacity=".5"/></svg>;
}
createRoot(document.getElementById("root")).render(<App/>);
