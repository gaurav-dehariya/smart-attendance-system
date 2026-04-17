export default function Alert({ type = "info", children }) {
  const styles = {
    info: "border-sky-200 bg-sky-50 text-sky-800",
    error: "border-red-200 bg-red-50 text-red-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-700"
  };

  if (!children) {
    return null;
  }

  return <div className={`rounded-md border px-4 py-3 text-sm ${styles[type]}`}>{children}</div>;
}

