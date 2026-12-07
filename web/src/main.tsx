import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import { configureAmplify } from "./lib/amplify";
import { AuthProvider } from "./lib/auth";
import { ToastProvider } from "./components/Toast";
import { initTheme } from "./lib/theme";
import "./design/fonts.css";
import "./design/tokens.css";
import "./index.css";
import "./design/components.css";
import { applySpirit } from "./lib/spirit";

configureAmplify();
initTheme();
applySpirit();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <ToastProvider>
            <App />
          </ToastProvider>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
