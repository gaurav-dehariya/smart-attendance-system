import { Bot, ClipboardCheck, Home, LogOut, Menu, UserPlus, UsersRound } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

const links = [
  { to: "/", label: "Dashboard", icon: Home },
  { to: "/students/add", label: "Add Student", icon: UserPlus },
  { to: "/attendance/take", label: "Take Attendance", icon: ClipboardCheck },
  { to: "/attendance/view", label: "Records", icon: UsersRound },
  { to: "/chat", label: "AI Chat", icon: Bot }
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2 font-bold text-ink">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-coral text-white">AI</span>
          <span>Smart Attendance</span>
        </Link>

        <button className="btn-secondary px-3 md:hidden" onClick={() => setOpen((value) => !value)}>
          <Menu size={18} />
        </button>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${
                    isActive ? "bg-mint/10 text-emerald-700" : "text-slate-600 hover:bg-slate-100"
                  }`
                }
              >
                <Icon size={16} />
                {link.label}
              </NavLink>
            );
          })}
          <button className="ml-2 rounded-md p-2 text-slate-500 hover:bg-slate-100" onClick={logout} title="Logout">
            <LogOut size={18} />
          </button>
        </nav>
      </div>

      {open && (
        <nav className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="grid gap-2">
            {links.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${
                      isActive ? "bg-mint/10 text-emerald-700" : "text-slate-600 hover:bg-slate-100"
                    }`
                  }
                >
                  <Icon size={16} />
                  {link.label}
                </NavLink>
              );
            })}
            <button className="btn-secondary justify-start" onClick={logout}>
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}

