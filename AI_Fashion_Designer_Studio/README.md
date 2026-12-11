# AI Fashion Designer — Smart Outfit Studio

A full-stack starter project with a fashion-studio UI, React + Vite frontend, Express backend, MongoDB persistence, image uploads, fabric colour sampling, fabric requirement estimates, waste suggestions, and Gemini image generation.

## Stack
- Frontend: React, Vite, plain CSS
- Backend: Node.js, Express
- Database: MongoDB + Mongoose (optional for local UI/demo; required for persistent accounts/designs)
- Image processing: Sharp
- AI: Google Gemini API via `@google/genai`

## Requirements
- Node.js 20+
- MongoDB Atlas/local MongoDB (optional for basic UI; recommended for saving users/designs)
- Gemini API key with image-generation model quota

## Run locally

### 1. Backend
```powershell
cd backend
npm install
Copy-Item .env.example .env
```
Edit `backend/.env`:
```env
PORT=4000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=replace_with_a_long_random_secret
GEMINI_API_KEY=your_key_here
GEMINI_IMAGE_MODEL=gemini-3.1-flash-image
FRONTEND_ORIGIN=http://localhost:5173
```
Start:
```powershell
npm run dev
```
Backend: http://localhost:4000

### 2. Frontend (open a second terminal)
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```
Open the Vite URL, usually http://localhost:5173.

## Important notes
- Never put `GEMINI_API_KEY` in the frontend `.env` or React code. Keep it only in `backend/.env`.
- Gemini image generation requires an API project/model quota and may incur API charges. A 429 response means the selected project/model has no available quota; changing UI code will not fix a zero quota.
- The default model is configurable. Change `GEMINI_IMAGE_MODEL` only to an image-generation model enabled for your project.
- If MongoDB is not configured, the backend still starts in demo mode, but account and saved-design endpoints return a clear database configuration error.
- Fabric colour extraction is an approximate image-processing result, not laboratory colour measurement. Selfie colour guidance in this starter is a visual aid and should not be treated as an objective skin-tone assessment.
- Generated designs are stored in `backend/uploads/generated`. Uploaded images are stored in `backend/uploads`.
- This is a development starter. Before public deployment, add production-grade validation, rate limiting, cloud object storage, HTTPS, CSRF/session hardening, and privacy/consent flows for selfies.


## Multi-fabric outfits
The studio now changes the fabric upload fields according to the selected outfit:
- Lehenga: Skirt, Choli, and Dupatta (three separate fabric images)
- Anarkali Suit: Anarkali/Kameez, Bottom, and Dupatta
- Salwar Suit Set: Kameez/Top, Salwar/Bottom, and Dupatta
- Saree: Saree and Blouse
- Other garments: one Main fabric image

Each uploaded fabric is previewed and colour-analysed separately. The generation request sends the labelled images together so the image model can apply each textile to its corresponding garment component.

## Indian-wear catalogue additions
The studio includes Kurta Set, Straight Kurta Set, Palazzo Set, Sharara Set, Gharara Set, Churidar Suit, Dhoti Set, Indo-Western Set, Jacket Suit Set, Co-ord Set, and Crop Top & Skirt. Multi-piece looks request separate fabric references for each component (for example, kurta + palazzo + dupatta).
