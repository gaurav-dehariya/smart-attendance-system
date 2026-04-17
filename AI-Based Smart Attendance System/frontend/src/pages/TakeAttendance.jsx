import { Camera, CheckCircle2, ImageUp, StopCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import api from "../api";
import Alert from "../components/Alert";
import LoadingButton from "../components/LoadingButton";

export default function TakeAttendance() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState([]);
  const [recognized, setRecognized] = useState([]);
  const [facesDetected, setFacesDetected] = useState(0);
  const [classImage, setClassImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function chooseClassImage(file) {
    setClassImage(file || null);
    setPreviewUrl(file ? URL.createObjectURL(file) : "");
  }

  async function startCamera() {
    setError("");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      setCameraOn(true);
    } catch (err) {
      setError("Camera permission was denied or no camera was found");
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
    setCameraOn(false);
  }

  function captureBlob() {
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.9);
    });
  }

  async function sendAttendanceImage(imageBlob, fileName = "attendance.jpg") {
    setLoading(true);
    setError("");

    try {
      const data = new FormData();
      data.append("image", imageBlob, fileName);
      data.append("date", localDateString());

      const response = await api.post("/attendance/mark", data);
      setRecords(response.data.records);
      setRecognized(response.data.recognized);
      setFacesDetected(response.data.facesDetected || 0);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || "Could not mark attendance");
    } finally {
      setLoading(false);
    }
  }

  async function markFromCamera() {
    const blob = await captureBlob();
    await sendAttendanceImage(blob, "camera-attendance.jpg");
  }

  async function markFromUploadedImage() {
    if (!classImage) {
      setError("Please choose a class photo or CCTV snapshot first");
      return;
    }

    await sendAttendanceImage(classImage, classImage.name || "class-attendance.jpg");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <section className="panel">
        <h1 className="text-2xl font-bold text-ink">Take Attendance</h1>
        <p className="mt-2 text-sm text-slate-500">
          Scan the class using a webcam, phone camera photo, or CCTV snapshot.
        </p>

        <div className="mt-5">
          <Alert type="error">{error}</Alert>
        </div>

        <div className="mt-5 aspect-video overflow-hidden rounded-lg bg-slate-900">
          <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          {!cameraOn ? (
            <button className="btn-primary" onClick={startCamera}>
              <Camera size={16} />
              Start Camera
            </button>
          ) : (
            <button className="btn-secondary" onClick={stopCamera}>
              <StopCircle size={16} />
              Stop Camera
            </button>
          )}

          <LoadingButton loading={loading} onClick={markFromCamera} disabled={!cameraOn}>
            <CheckCircle2 size={16} />
            Capture & Mark
          </LoadingButton>
        </div>

        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-2 font-semibold text-ink">
            <ImageUp size={18} />
            Upload Class / CCTV Image
          </div>
          <p className="mt-1 text-sm text-slate-500">
            On mobile, choose camera to take a class photo. For CCTV, upload a clear snapshot image.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
            <input
              className="field"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(event) => chooseClassImage(event.target.files[0] || null)}
            />
            <LoadingButton loading={loading} onClick={markFromUploadedImage} disabled={!classImage}>
              <CheckCircle2 size={16} />
              Scan Image
            </LoadingButton>
          </div>

          {previewUrl && (
            <img
              src={previewUrl}
              alt="Selected class snapshot"
              className="mt-4 aspect-video w-full rounded-lg border border-slate-200 object-cover"
            />
          )}
        </div>
      </section>

      <section className="panel">
        <h2 className="text-xl font-bold text-ink">Today&apos;s Result</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-md bg-sky-50 p-4 text-sm text-sky-800">Faces detected: {facesDetected}</div>
          <div className="rounded-md bg-emerald-50 p-4 text-sm text-emerald-800">
            Recognized students: {recognized.length}
          </div>
        </div>

        {recognized.length > 0 && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-sm font-semibold text-emerald-800">Matched Faces</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {recognized.map((student) => (
                <span key={student.id} className="rounded-md bg-white px-3 py-1 text-sm font-medium text-emerald-700">
                  {student.name} ({Math.round((1 - student.distance) * 100)}%)
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 grid gap-3">
          {records.map((record) => (
            <div key={record._id} className="flex items-center justify-between rounded-md border border-slate-200 p-3">
              <div>
                <p className="font-semibold text-ink">{record.student.name}</p>
                <p className="text-sm text-slate-500">{record.student.rollNumber}</p>
              </div>
              <span
                className={`rounded-md px-3 py-1 text-sm font-semibold ${
                  record.status === "Present" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                }`}
              >
                {record.status}
              </span>
            </div>
          ))}
          {records.length === 0 && <p className="text-sm text-slate-500">No attendance captured yet.</p>}
        </div>
      </section>
    </div>
  );
}

function localDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
