import { ImagePlus, Save } from "lucide-react";
import { useEffect, useState } from "react";
import api from "../api";
import Alert from "../components/Alert";
import LoadingButton from "../components/LoadingButton";

export default function AddStudent() {
  const [form, setForm] = useState({ name: "", rollNumber: "" });
  const [images, setImages] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadStudents() {
    const response = await api.get("/students");
    setStudents(response.data);
  }

  useEffect(() => {
    loadStudents().catch(() => setError("Could not load students"));
  }, []);

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const data = new FormData();
      data.append("name", form.name);
      data.append("rollNumber", form.rollNumber);
      images.forEach((image) => data.append("images", image));

      await api.post("/students", data);
      setForm({ name: "", rollNumber: "" });
      setImages([]);
      setMessage("Student added successfully");
      await loadStudents();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || "Could not add student");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <section className="panel">
        <h1 className="text-2xl font-bold text-ink">Add Student</h1>
        <p className="mt-2 text-sm text-slate-500">Upload 1 to 3 clear face images for better recognition.</p>

        <div className="mt-5 grid gap-3">
          <Alert type="success">{message}</Alert>
          <Alert type="error">{error}</Alert>
        </div>

        <form className="mt-5 grid gap-4" onSubmit={submit}>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Name
            <input className="field" name="name" value={form.name} onChange={updateField} required />
          </label>

          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Roll Number
            <input className="field" name="rollNumber" value={form.rollNumber} onChange={updateField} required />
          </label>

          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Face Images
            <input
              className="field"
              type="file"
              accept="image/*"
              multiple
              onChange={(event) => setImages(Array.from(event.target.files).slice(0, 3))}
              required
            />
          </label>

          <div className="rounded-md border border-dashed border-slate-300 p-4 text-sm text-slate-500">
            <div className="flex items-center gap-2 font-medium text-slate-700">
              <ImagePlus size={18} />
              Selected images: {images.length}
            </div>
          </div>

          <LoadingButton loading={loading} type="submit">
            <Save size={16} />
            Save Student
          </LoadingButton>
        </form>
      </section>

      <section className="panel">
        <h2 className="text-xl font-bold text-ink">Registered Students</h2>
        <div className="mt-4 overflow-hidden rounded-lg border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Roll Number</th>
                <th className="px-4 py-3">Faces</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {students.map((student) => (
                <tr key={student._id}>
                  <td className="px-4 py-3 font-medium text-ink">{student.name}</td>
                  <td className="px-4 py-3 text-slate-600">{student.rollNumber}</td>
                  <td className="px-4 py-3 text-slate-600">{student.faceEncodings?.length || 0}</td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr>
                  <td className="px-4 py-6 text-center text-slate-500" colSpan="3">
                    No students added yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

