import { Download, Search } from "lucide-react";
import { useEffect, useState } from "react";
import api from "../api";
import Alert from "../components/Alert";
import LoadingButton from "../components/LoadingButton";

function today() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function ViewAttendance() {
  const [date, setDate] = useState(today());
  const [records, setRecords] = useState([]);
  const [percentage, setPercentage] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadAttendance(selectedDate = date) {
    setLoading(true);
    setError("");

    try {
      const response = await api.get(`/attendance?date=${selectedDate}`);
      setRecords(response.data.attendance);
      setPercentage(response.data.percentage);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load attendance");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAttendance(today());
  }, []);

  const filteredRecords = records.filter((record) => {
    const keyword = search.toLowerCase();
    return record.name.toLowerCase().includes(keyword) || record.rollNumber.toLowerCase().includes(keyword);
  });

  function exportCsv() {
    const header = ["Name", "Roll Number", "Status", "Date"];
    const rows = filteredRecords.map((record) => [record.name, record.rollNumber, record.status, date]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `attendance-${date}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="panel">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-ink">Attendance Records</h1>
          <p className="mt-2 text-sm text-slate-500">Filter by date and check class percentage.</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input className="field" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          <LoadingButton loading={loading} onClick={() => loadAttendance()} className="btn-secondary">
            <Search size={16} />
            Filter
          </LoadingButton>
        </div>
      </div>

      <div className="mt-5">
        <Alert type="error">{error}</Alert>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg bg-mint p-5 text-white">
          <p className="text-sm text-white/75">Attendance Percentage</p>
          <p className="mt-2 text-4xl font-bold">{percentage}%</p>
        </div>
        <div className="rounded-lg bg-slate-100 p-5">
          <p className="text-sm text-slate-500">Present</p>
          <p className="mt-2 text-3xl font-bold text-ink">{records.filter((item) => item.status === "Present").length}</p>
        </div>
        <div className="rounded-lg bg-slate-100 p-5">
          <p className="text-sm text-slate-500">Total Students</p>
          <p className="mt-2 text-3xl font-bold text-ink">{records.length}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-2.5 text-slate-400" size={16} />
          <input
            className="field pl-9"
            placeholder="Search name or roll number"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <button className="btn-secondary" onClick={exportCsv} disabled={filteredRecords.length === 0}>
          <Download size={16} />
          Export CSV
        </button>
      </div>

      <div className="mt-5 hidden overflow-hidden rounded-lg border border-slate-200 md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Roll Number</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredRecords.map((record) => (
              <tr key={record.studentId}>
                <td className="px-4 py-3 font-medium text-ink">{record.name}</td>
                <td className="px-4 py-3 text-slate-600">{record.rollNumber}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-md px-3 py-1 font-semibold ${
                      record.status === "Present" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                    }`}
                  >
                    {record.status}
                  </span>
                </td>
              </tr>
            ))}
            {filteredRecords.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-center text-slate-500" colSpan="3">
                  No matching students found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-5 grid gap-3 md:hidden">
        {filteredRecords.map((record) => (
          <div key={record.studentId} className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-ink">{record.name}</p>
                <p className="text-sm text-slate-500">{record.rollNumber}</p>
              </div>
              <span
                className={`rounded-md px-3 py-1 text-sm font-semibold ${
                  record.status === "Present" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"
                }`}
              >
                {record.status}
              </span>
            </div>
          </div>
        ))}
        {filteredRecords.length === 0 && <p className="text-sm text-slate-500">No matching students found.</p>}
      </div>
    </section>
  );
}
