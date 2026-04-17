import { Navigate, Outlet } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";

export default function App() {
  const token = localStorage.getItem("token");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="page-shell">
        <Outlet />
      </main>
    </div>
  );
}

