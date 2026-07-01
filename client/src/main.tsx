import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { installErrorBuffer } from "./lib/reportContext";
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";

// Start buffering runtime errors immediately so a bug report can include them.
installErrorBuffer();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
