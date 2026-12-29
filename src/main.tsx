import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import AvailabilityGate from "./AvailabilityGate";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AvailabilityGate>
      <App />
    </AvailabilityGate>
  </React.StrictMode>,
);
