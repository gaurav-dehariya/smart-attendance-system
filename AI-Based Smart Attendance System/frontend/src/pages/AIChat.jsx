import { BookOpenCheck, Brain, FileQuestion, FileUp, GraduationCap, Lightbulb, Send } from "lucide-react";
import { useState } from "react";
import api from "../api";
import Alert from "../components/Alert";
import LoadingButton from "../components/LoadingButton";

const modes = [
  {
    id: "answer",
    label: "Tutor Answer",
    icon: GraduationCap,
    prompt: "Example: Define business intelligence",
    helper: "Clean explanation, key terms, and exam tip."
  },
  {
    id: "quiz",
    label: "Make Quiz",
    icon: Brain,
    prompt: "Example: Make a quiz from these notes",
    helper: "Practice questions with answers from notes."
  },
  {
    id: "important",
    label: "Important Q&A",
    icon: FileQuestion,
    prompt: "Example: Generate important questions",
    helper: "Likely viva/exam questions with answers."
  }
];

export default function AIChat() {
  const [document, setDocument] = useState(null);
  const [question, setQuestion] = useState("");
  const [mode, setMode] = useState("answer");
  const [answer, setAnswer] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);

  const activeMode = modes.find((item) => item.id === mode);

  async function uploadDocument(event) {
    event.preventDefault();
    setUploading(true);
    setMessage("");
    setError("");

    try {
      const data = new FormData();
      data.append("document", document);
      const response = await api.post("/chat/upload", data);
      setAnswer("");
      setMessage(`${response.data.fileName || "Document"} uploaded. Chunks created: ${response.data.chunks}`);
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function askQuestion(event) {
    event.preventDefault();
    setAsking(true);
    setAnswer("");
    setError("");

    try {
      const finalQuestion = question || activeMode.prompt;
      const response = await api.post("/chat/ask", { question: finalQuestion, mode });
      setAnswer(response.data.answer);
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || "Question failed");
    } finally {
      setAsking(false);
    }
  }

  function quickAsk(nextMode, nextQuestion) {
    setMode(nextMode);
    setQuestion(nextQuestion);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[0.82fr_1.18fr]">
      <section className="grid gap-5">
        <div className="panel">
          <div className="flex items-start gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-lg bg-mint/10 text-emerald-700">
              <BookOpenCheck size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-ink">AI Tutor</h1>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                Upload notes and get answers, quizzes, and important questions only from that content.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3">
            <Alert type="success">{message}</Alert>
            <Alert type="error">{error}</Alert>
          </div>

          <form className="mt-5 grid gap-4" onSubmit={uploadDocument}>
            <label className="grid gap-1 text-sm font-medium text-slate-700">
              Upload PDF or text notes
              <input
                className="field"
                type="file"
                accept=".pdf,.txt,.md"
                onChange={(event) => setDocument(event.target.files[0])}
                required
              />
            </label>

            <LoadingButton loading={uploading} type="submit" disabled={!document}>
              <FileUp size={16} />
              Upload Notes
            </LoadingButton>
          </form>
        </div>

        <div className="panel">
          <h2 className="font-bold text-ink">Quick Tools</h2>
          <div className="mt-4 grid gap-3">
            {modes.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  className={`rounded-lg border p-4 text-left transition ${
                    mode === item.id ? "border-mint bg-emerald-50" : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                  onClick={() => quickAsk(item.id, item.prompt)}
                  type="button"
                >
                  <div className="flex items-center gap-2 font-semibold text-ink">
                    <Icon size={18} className={mode === item.id ? "text-emerald-700" : "text-slate-500"} />
                    {item.label}
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{item.helper}</p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase text-emerald-700">{activeMode.label}</p>
            <h2 className="mt-1 text-2xl font-bold text-ink">Study Assistant</h2>
            <p className="mt-2 text-sm text-slate-500">The response is grounded in your uploaded notes.</p>
          </div>
          <div className="rounded-lg bg-slate-100 p-3 text-sm text-slate-600">
            <Lightbulb size={16} className="mb-1 text-coral" />
            Ask short, direct questions for best results.
          </div>
        </div>

        <form className="mt-5 grid gap-4" onSubmit={askQuestion}>
          <div className="grid gap-2 sm:grid-cols-3">
            {modes.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold transition ${
                    mode === item.id ? "border-mint bg-mint text-white" : "border-slate-300 bg-white text-slate-700"
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </button>
              );
            })}
          </div>

          <textarea
            className="field min-h-32 resize-none"
            placeholder={activeMode.prompt}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
          />

          <LoadingButton loading={asking} type="submit">
            <Send size={16} />
            Generate
          </LoadingButton>
        </form>

        <div className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
          <div className="border-b border-slate-200 bg-white px-4 py-3">
            <p className="text-sm font-semibold text-slate-600">Tutor Output</p>
          </div>
          <div className="max-h-[520px] overflow-auto p-4">
            <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-7 text-ink">
              {answer || "Upload notes, choose a mode, and click Generate."}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
