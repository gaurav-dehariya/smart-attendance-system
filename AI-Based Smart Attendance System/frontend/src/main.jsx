import React from "react";
import ReactDOM from "react-dom/client";
import { Navigate, RouterProvider, createBrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import AddStudent from "./pages/AddStudent.jsx";
import TakeAttendance from "./pages/TakeAttendance.jsx";
import ViewAttendance from "./pages/ViewAttendance.jsx";
import AIChat from "./pages/AIChat.jsx";
import "./index.css";

const router = createBrowserRouter([
  {
    path: "/login",
    element: <Login />
  },
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "students/add", element: <AddStudent /> },
      { path: "attendance/take", element: <TakeAttendance /> },
      { path: "attendance/view", element: <ViewAttendance /> },
      { path: "chat", element: <AIChat /> }
    ]
  },
  {
    path: "*",
    element: <Navigate to="/" replace />
  }
]);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);

