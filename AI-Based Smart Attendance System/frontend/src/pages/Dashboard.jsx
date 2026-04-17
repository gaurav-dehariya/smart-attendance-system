import { Bot, CalendarCheck, CheckCircle2, Clock3, UserPlus, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

const cards = [
  {
    title: "Add Student",
    text: "Register roll number and face images.",
    to: "/students/add",
    icon: UserPlus
  },
  {
    title: "Take Attendance",
    text: "Capture webcam image and mark presence.",
    to: "/attendance/take",
    icon: CalendarCheck
  },
  {
    title: "View Records",
    text: "Check daily attendance and percentage.",
    to: "/attendance/view",
    icon: Users
  },
  {
    title: "AI Chat",
    text: "Ask questions from uploaded notes.",
    to: "/chat",
    icon: Bot
  }
];

export default function Dashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const [stats, setStats] = useState({
    totalStudents: 0,
    presentToday: 0,
    percentage: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const [studentsResponse, attendanceResponse] = await Promise.all([
          api.get("/students"),
          api.get(`/attendance?date=${localDateString()}`)
        ]);

        setStats({
          totalStudents: studentsResponse.data.length,
          presentToday: attendanceResponse.data.attendance.filter((item) => item.status === "Present").length,
          percentage: attendanceResponse.data.percentage
        });
      } catch (error) {
        setStats({ totalStudents: 0, presentToday: 0, percentage: 0 });
      } finally {
        setLoading(false);
      }
    }

    loadStats();
  }, []);

  return (
    <div className="grid gap-6">
      <section className="overflow-hidden rounded-lg bg-ink text-white">
        <div className="grid gap-6 p-6 lg:grid-cols-[1.4fr_1fr] lg:p-8">
          <div>
            <p className="text-sm text-white/70">Welcome back</p>
            <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{user.name || "Teacher"}</h1>
            <p className="mt-3 max-w-2xl text-white/75">
              Register students, scan classroom faces, review attendance, and answer note-based questions from one
              responsive teacher dashboard.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            <div className="rounded-lg border border-white/10 bg-white/10 p-4">
              <p className="text-xs font-semibold uppercase text-white/60">Students</p>
              <p className="mt-2 text-3xl font-bold">{loading ? "--" : stats.totalStudents}</p>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/10 p-4">
              <p className="text-xs font-semibold uppercase text-white/60">Present Today</p>
              <p className="mt-2 text-3xl font-bold">{loading ? "--" : stats.presentToday}</p>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/10 p-4">
              <p className="text-xs font-semibold uppercase text-white/60">Attendance</p>
              <p className="mt-2 text-3xl font-bold">{loading ? "--" : `${stats.percentage}%`}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.title} to={card.to} className="panel transition hover:-translate-y-1 hover:border-mint">
              <Icon className="text-coral" size={28} />
              <h2 className="mt-4 text-lg font-bold text-ink">{card.title}</h2>
              <p className="mt-2 text-sm text-slate-500">{card.text}</p>
            </Link>
          );
        })}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="panel">
          <CheckCircle2 className="text-mint" size={26} />
          <h2 className="mt-3 font-bold text-ink">Best Demo Flow</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Add 3 students, scan one class image, then show the attendance percentage and AI notes chat.
          </p>
        </div>
        <div className="panel">
          <CameraIcon />
          <h2 className="mt-3 font-bold text-ink">Class Scan Ready</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Webcam, mobile camera upload, and CCTV snapshot scanning are available on the attendance page.
          </p>
        </div>
        <div className="panel">
          <Clock3 className="text-coral" size={26} />
          <h2 className="mt-3 font-bold text-ink">Project Scope</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            This is a strong basic prototype. Live CCTV streams and liveness detection can be future upgrades.
          </p>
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

function CameraIcon() {
  return (
    <div className="grid h-7 w-7 place-items-center rounded-md bg-sky-100 text-sky-700">
      <CalendarCheck size={18} />
    </div>
  );
}
