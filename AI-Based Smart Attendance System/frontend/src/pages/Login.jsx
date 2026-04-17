import { GraduationCap, LogIn } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import Alert from "../components/Alert";
import LoadingButton from "../components/LoadingButton";

export default function Login() {
  const [isSignup, setIsSignup] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const endpoint = isSignup ? "/auth/signup" : "/auth/login";
      const payload = isSignup
        ? form
        : {
            email: form.email,
            password: form.password
          };

      const response = await api.post(endpoint, payload);
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4 py-10">
      <section className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-soft">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-md bg-coral text-white">
            <GraduationCap size={26} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink">Smart Attendance</h1>
            <p className="text-sm text-slate-500">Teacher portal</p>
          </div>
        </div>

        <Alert type="error">{error}</Alert>

        <form className="mt-5 grid gap-4" onSubmit={submit}>
          {isSignup && (
            <label className="grid gap-1 text-sm font-medium text-slate-700">
              Name
              <input className="field" name="name" value={form.name} onChange={updateField} required />
            </label>
          )}

          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Email
            <input className="field" type="email" name="email" value={form.email} onChange={updateField} required />
          </label>

          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Password
            <input
              className="field"
              type="password"
              name="password"
              value={form.password}
              onChange={updateField}
              minLength={6}
              required
            />
          </label>

          <LoadingButton loading={loading} type="submit">
            <LogIn size={16} />
            {isSignup ? "Create Account" : "Login"}
          </LoadingButton>
        </form>

        <button className="mt-5 w-full text-sm font-medium text-emerald-700" onClick={() => setIsSignup(!isSignup)}>
          {isSignup ? "Already have an account? Login" : "New teacher? Create an account"}
        </button>
      </section>
    </main>
  );
}

