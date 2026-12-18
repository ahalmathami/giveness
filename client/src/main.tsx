// نقطة الدخول الرئيسية للواجهة الأمامية: يُهيئ React ويُثبّت التطبيق في DOM
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// إنشاء جذر React وتصيير مكوّن App داخل عنصر <div id="root"> في index.html
createRoot(document.getElementById("root")!).render(<App />);
