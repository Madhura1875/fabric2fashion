import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import sharp from "sharp";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import { User, Measurement, Design } from "./models.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;
const uploadRoot = path.join(__dirname, "uploads");
const generatedDir = path.join(uploadRoot, "generated");
fs.mkdirSync(generatedDir, { recursive: true });
fs.mkdirSync(uploadRoot, { recursive: true });

app.use(cors({ origin: process.env.FRONTEND_ORIGIN?.split(",") || "http://localhost:5173" }));
app.use(express.json({ limit: "3mb" }));
app.use("/uploads", express.static(uploadRoot));

const storage = multer.diskStorage({
  destination: (_req, file, cb) => cb(null, uploadRoot),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random()*1e9)}${path.extname(file.originalname).toLowerCase()}`)
});
const imageUpload = multer({
  storage, limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, /^image\/(png|jpe?g|webp)$/i.test(file.mimetype))
});

let dbReady = false;
if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI)
    .then(() => { dbReady = true; console.log("MongoDB connected"); })
    .catch(err => console.error("MongoDB connection failed:", err.message));
} else {
  console.warn("MONGODB_URI not set — starting in demo mode; persistence/auth are unavailable.");
}

const requireDb = (_req, res, next) => dbReady ? next() : res.status(503).json({ error: "Database is not connected. Configure MONGODB_URI in backend/.env." });
const auth = (req, res, next) => {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ error: "Please log in first." });
  try { req.user = jwt.verify(token, process.env.JWT_SECRET || "dev_only_secret"); next(); }
  catch { return res.status(401).json({ error: "Session expired. Please log in again." }); }
};
const publicFile = filename => `/uploads/${filename}`;

app.get("/api/health", (_req, res) => res.json({ ok: true, database: dbReady ? "connected" : "demo-mode", geminiConfigured: Boolean(process.env.GEMINI_API_KEY) }));

app.post("/api/auth/register", requireDb, async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name?.trim() || !email?.trim() || !password || password.length < 8) return res.status(400).json({ error: "Enter your name, email and a password of at least 8 characters." });
    if (await User.findOne({ email })) return res.status(409).json({ error: "An account with this email already exists." });
    const user = await User.create({ name: name.trim(), email, passwordHash: await bcrypt.hash(password, 12) });
    const token = jwt.sign({ id: user._id, name: user.name }, process.env.JWT_SECRET || "dev_only_secret", { expiresIn: "7d" });
    res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (e) { res.status(500).json({ error: "Registration failed.", detail: e.message }); }
});

app.post("/api/auth/login", requireDb, async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body?.email });
    if (!user || !(await bcrypt.compare(req.body?.password || "", user.passwordHash))) return res.status(401).json({ error: "Invalid email or password." });
    const token = jwt.sign({ id: user._id, name: user.name }, process.env.JWT_SECRET || "dev_only_secret", { expiresIn: "7d" });
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (e) { res.status(500).json({ error: "Login failed.", detail: e.message }); }
});

app.get("/api/measurements", requireDb, auth, async (req, res) => {
  const doc = await Measurement.findOne({ userId: req.user.id });
  res.json(doc || {});
});
app.put("/api/measurements", requireDb, auth, async (req, res) => {
  const allowed = ["height","bust","waist","hips","shoulder","sleeve","unit"];
  const values = Object.fromEntries(allowed.filter(k => req.body?.[k] !== undefined).map(k => [k, req.body[k]]));
  const doc = await Measurement.findOneAndUpdate({ userId: req.user.id }, { $set: values, $setOnInsert: { userId: req.user.id } }, { upsert: true, new: true });
  res.json(doc);
});

app.post("/api/uploads/fabric", imageUpload.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Choose a PNG, JPG or WEBP image." });
  try {
    const { data, info } = await sharp(req.file.path).resize(64, 64, { fit: "cover" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const counts = new Map();
    for (let i = 0; i < data.length; i += info.channels) {
      const r = Math.round(data[i] / 32) * 32, g = Math.round(data[i+1] / 32) * 32, b = Math.round(data[i+2] / 32) * 32;
      const key = `#${[r,g,b].map(v => Math.min(255,v).toString(16).padStart(2,"0")).join("")}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const palette = [...counts.entries()].sort((a,b) => b[1]-a[1]).slice(0,5).map(([hex]) => hex);
    res.json({ imageUrl: publicFile(path.basename(req.file.path)), filename: path.basename(req.file.path), palette, dominantColor: palette[0] });
  } catch (e) { res.status(500).json({ error: "Could not analyse this image.", detail: e.message }); }
});

app.post("/api/uploads/selfie", imageUpload.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Choose a selfie image." });
  // Deliberately offers only an approximate colour sample; it is not identity or medical analysis.
  try {
    const { data, info } = await sharp(req.file.path).resize(48,48,{fit:"cover"}).removeAlpha().raw().toBuffer({resolveWithObject:true});
    let r=0,g=0,b=0,n=0;
    for(let i=0;i<data.length;i+=info.channels){ r+=data[i]; g+=data[i+1]; b+=data[i+2]; n++; }
    const sample = [r/n,g/n,b/n].map(v=>Math.round(v));
    res.json({ imageUrl: publicFile(path.basename(req.file.path)), sampleRgb: sample, note: "This is a rough whole-image colour sample, not a reliable skin-tone classification. Use it only as a visual aid." });
  } catch(e) { res.status(500).json({error:"Could not process selfie.",detail:e.message}); }
});

app.post("/api/fabric/estimate", (req, res) => {
  const { garment = "Dress", height=160, bust=90, waist=75, hips=95, unit="cm" } = req.body || {};
  const factor = unit === "in" ? 2.54 : 1;
  const h=Number(height)*factor, b=Number(bust)*factor, w=Number(waist)*factor, hip=Number(hips)*factor;
  if (![h,b,w,hip].every(v => Number.isFinite(v) && v > 0 && v < 300)) return res.status(400).json({error:"Enter valid positive measurements."});
  const base = ({ "A-line Dress":2.6, "Frock":2.3, "Kurti":2.1, "Shirt":1.6, "Skirt":1.7, "Palazzo":2.2, "Gown":3.8, "Lehenga":5.5, "Saree":5.5, "Anarkali Suit":4.2, "Salwar Suit Set":4.0, "Kurta Set":3.8, "Straight Kurta Set":3.2, "Palazzo Set":3.8, "Sharara Set":4.4, "Gharara Set":4.5, "Churidar Suit":3.5, "Dhoti Set":3.4, "Indo-Western Set":4.0, "Jacket Suit Set":4.2, "Co-ord Set":2.8, "Crop Top & Skirt":3.2 })[garment] || 2.2;
  const sizeFactor = Math.max(0.82, Math.min(1.35, (h/160)*0.45 + (b/90)*0.3 + (hip/95)*0.25));
  const required = Math.round(base*sizeFactor*100)/100;
  const waste = Math.round(required*0.12*100)/100;
  res.json({ garment, fabricMeters: required, wasteMeters: waste, totalMeters: Math.round((required+waste)*100)/100, unit:"metres", tip:"Estimate assumes standard fabric width and a conventional pattern layout. Confirm with a tailor before purchasing." });
});

app.post("/api/designs/generate", imageUpload.fields([{name:"fabric",maxCount:1},{name:"fabrics",maxCount:8},{name:"template",maxCount:1}]), async (req, res) => {
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: "Gemini is not configured. Add GEMINI_API_KEY to backend/.env." });
  const fabricFiles = req.files?.fabrics?.length ? req.files.fabrics : (req.files?.fabric || []);
  const template = req.files?.template?.[0];
  const { garment="A-line Dress", notes="", fabricColor="", fabricName="", measurements="{}" } = req.body || {};
  let fabricParts = [];
  try { fabricParts = JSON.parse(req.body?.fabricParts || "[]"); } catch { fabricParts = []; }
  if (!fabricFiles.length) return res.status(400).json({ error: "Upload at least one fabric image." });
  if (fabricParts.length && fabricParts.length !== fabricFiles.length) return res.status(400).json({ error: "Fabric labels do not match the uploaded fabric images." });
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const assignments = fabricFiles.map((file, index) => ({ file, label: fabricParts[index]?.part || (fabricFiles.length === 1 ? "main garment" : `fabric part ${index + 1}`) }));
    const assignmentText = assignments.map(({file,label},index) => `${label}: image ${index + 1}, filename ${file.originalname}; ${fabricParts[index]?.dominantColor ? `dominant colour ${fabricParts[index].dominantColor}` : ""}`).join("\n");
    const parts = [{ text: `Create a photorealistic fashion product visualization of a ${garment}. The user has supplied separate textile references for specific garment components. Apply each fabric ONLY to its assigned component and preserve its exact colours, print, weave and texture. Fabric assignments:\n${assignmentText}\nDo not swap, blend, or reuse fabrics across components. For a Lehenga, use the Skirt fabric on the full lehenga skirt, the Choli fabric on the fitted blouse, and the Dupatta fabric on the draped dupatta. For other multi-piece outfits, follow the named component assignments precisely. The complete outfit should be shown full-length on a neutral, faceless dress form/mannequin, front three-quarter view, centered, studio lighting, warm cream background, premium editorial fashion catalogue aesthetic. Do not add text, logos, watermark, or accessories that obscure the garment. Measurements context: ${measurements}. Styling notes: ${notes}. If a garment template/reference image is attached, follow its silhouette and construction closely while applying the assigned fabrics. Output one finished outfit image only.` }];
    for (const {file} of assignments) parts.push({ inlineData: { mimeType: file.mimetype, data: fs.readFileSync(file.path).toString("base64") } });
    if (template) parts.push({ inlineData: { mimeType: template.mimetype, data: fs.readFileSync(template.path).toString("base64") } });
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image",
      contents: [{ role: "user", parts }],
      config: { responseModalities: ["TEXT", "IMAGE"] }
    });
    const outputParts = response.candidates?.[0]?.content?.parts || [];
    const imagePart = outputParts.find(p => p.inlineData?.data);
    if (!imagePart) {
      const message = outputParts.map(p=>p.text).filter(Boolean).join("\n") || "The model did not return an image.";
      return res.status(502).json({ error: message });
    }
    const filename = `design-${Date.now()}.png`;
    fs.writeFileSync(path.join(generatedDir, filename), Buffer.from(imagePart.inlineData.data, "base64"));
    res.json({ imageUrl: `/uploads/generated/${filename}`, filename, message: "Your design is ready." });
  } catch (e) {
    const status = e.status || e.code || 500;
    if (String(e.message).includes("429") || String(e.message).includes("RESOURCE_EXHAUSTED")) {
      return res.status(429).json({ error: "Gemini quota exceeded for this project/model. Check AI Studio billing and model rate limits; retrying later will not fix a free-tier quota of zero.", detail: e.message });
    }
    res.status(500).json({ error: "Gemini generation failed.", detail: e.message, status });
  }
});

app.post("/api/designs", requireDb, auth, async (req,res) => {
  try { const doc = await Design.create({ ...req.body, userId:req.user.id }); res.status(201).json(doc); }
  catch(e) { res.status(400).json({error:"Could not save design.",detail:e.message}); }
});
app.get("/api/designs", requireDb, auth, async (req,res) => {
  const docs = await Design.find({userId:req.user.id}).sort({createdAt:-1}).limit(50);
  res.json(docs);
});

app.use((err,_req,res,_next) => {
  if (err instanceof multer.MulterError) return res.status(400).json({error: err.code === "LIMIT_FILE_SIZE" ? "Image must be 8 MB or smaller." : err.message});
  console.error(err);
  res.status(500).json({error:"Unexpected server error."});
});

app.listen(PORT, () => console.log(`Fashion Designer API running at http://localhost:${PORT}`));
