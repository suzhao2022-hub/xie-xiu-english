import { createRoot } from "react-dom/client";
import "./index.css";
import { AdminApp } from "./pages/admin/AdminApp";

createRoot(document.getElementById("admin-root")!).render(<AdminApp />);
