import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import AvailabilityGate from "./AvailabilityGate";
import { installRuntimeAvailabilitySignal } from "./runtime-recovery";
import "./styles.css";
import "./availability-motion.css";
import "./availability-admin.css";

installRuntimeAvailabilitySignal();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AvailabilityGate>
      <App />
    </AvailabilityGate>
  </React.StrictMode>,
);
