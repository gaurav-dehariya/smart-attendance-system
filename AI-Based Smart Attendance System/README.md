# AI-Based Smart Attendance System (Basic Version)

Beginner-friendly B.Tech minor project with:

- React + Vite + Tailwind CSS frontend
- Node.js + Express backend
- MongoDB database
- Python + FastAPI AI service
- Face recognition attendance
- Basic RAG chatbot for uploaded notes

## Project Structure

```text
project-root/
├── frontend/
├── backend/
└── ai-service/
```

## Prerequisites

Install these first:

- Node.js 18+
- Python 3.10 to 3.12 recommended
- MongoDB running locally or a MongoDB Atlas connection string
- CMake/dlib build tools if `face_recognition` needs to compile on your machine

## 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Edit `backend/.env`:

```env
PORT=5051
MONGO_URI=mongodb://127.0.0.1:27017/smart-attendance
JWT_SECRET=change_this_secret
AI_SERVICE_URL=http://localhost:8000
```

## 2. AI Service Setup

Recommended on Mac, especially Apple Silicon:

```bash
cd ai-service
conda env create -f environment.yml
conda activate smart-attendance-ai
uvicorn app.main:app --reload --port 8000
```

If you do not use Conda:

```bash
cd ai-service
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

The first run may take time because `sentence-transformers` downloads the embedding model.

## 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open the Vite URL shown in the terminal, usually:

```text
http://localhost:5173
```

## Sample Test Data

Create a teacher account:

- Name: Teacher One
- Email: teacher@example.com
- Password: password123

Add students:

| Name | Roll Number |
| --- | --- |
| Aarav Sharma | BT001 |
| Nisha Verma | BT002 |
| Rohan Mehta | BT003 |

Upload 1 to 3 clear face images for each student. For best results, use front-facing images with only one face in each image.

## How To Test End To End

1. Start MongoDB.
2. Start the AI service on port `8000`.
3. Start the backend on port `5051`.
4. Start the frontend on port `5173`.
5. Sign up or log in.
6. Add students with face images.
7. Go to Take Attendance, start the camera, and capture an image.
8. View attendance records by date.
9. Upload notes on the AI Chat page and ask questions from those notes.

## Mobile Camera / CCTV Snapshot Attendance

The Take Attendance page supports two simple scanning modes:

- Laptop/webcam: click Start Camera, then Capture & Mark.
- Mobile camera or CCTV snapshot: upload a full-class image and click Scan Image.

For mobile use, open the frontend URL on a phone connected to the same Wi-Fi network. In a real deployment, camera access works best over HTTPS. For a beginner local demo, the easiest method is to use the upload option and choose the phone camera when selecting an image.

For CCTV, export or capture a clear snapshot image from the CCTV system, upload it on the Take Attendance page, and scan it. Direct RTSP CCTV streaming is possible, but it is more advanced and needs OpenCV/video-stream processing.

## Important Notes

- The chatbot is intentionally extractive and answers only from uploaded content.
- This is a basic learning project, not a production biometric system.
- Face recognition accuracy depends heavily on lighting, image quality, and camera angle.

## Advanced Features Added

- Dynamic dashboard with total students, today's present count, and attendance percentage.
- Whole-class attendance scanning using webcam capture, mobile photo upload, or CCTV snapshot upload.
- Face detection count and recognized-student confidence display.
- Searchable attendance records.
- CSV export for attendance reports.
- Mobile-friendly attendance record cards.

## Good Future Upgrades

- Manual attendance correction with teacher remarks.
- Subject-wise and class-wise attendance.
- Monthly report charts.
- Parent/student notification by email.
- Liveness detection to prevent photo spoofing.
- Direct CCTV RTSP stream processing with OpenCV.
- Admin roles for HOD, teacher, and student accounts.
