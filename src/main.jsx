import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./style.css";

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((error) => {
      console.error("NEXUS service worker registration failed:", error);
    });
  });
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "", errorStack: "", componentStack: "" };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || "Unknown React error" };
  }
  componentDidCatch(error, errorInfo) {
    console.error("NEXUS UI crashed:", error, errorInfo);
    this.setState({ errorStack: error?.stack || "", componentStack: errorInfo?.componentStack || "" });
  }
  render() {
    if (this.state.hasError) {
      return React.createElement(
        "main",
        {
          style: {
            minHeight: "100vh",
            background: "#050914",
            color: "#eaf3ff",
            display: "grid",
            placeContent: "center",
            padding: "24px",
            fontFamily: "system-ui, sans-serif",
            textAlign: "center"
          }
        },
        React.createElement("h2", null, "NEXUS को फिर से शुरू करें"),
        React.createElement("p", null, "स्क्रीन में एक तकनीकी समस्या आई। नीचे error का संदेश है:"),
        React.createElement("pre", { style: { maxWidth: "min(90vw, 560px)", whiteSpace: "pre-wrap", overflowWrap: "anywhere", padding: "12px", background: "#101d31", borderRadius: "8px", color: "#ffb6a4", textAlign: "left" } }, this.state.errorMessage + (this.state.errorStack ? "\\n\\n" + this.state.errorStack : "") + (this.state.componentStack ? "\\n\\nCOMPONENTS:\\n" + this.state.componentStack : "")),
        React.createElement("button", {
          onClick: () => window.location.reload(),
          style: { padding: "12px 20px", borderRadius: "8px", border: 0, background: "#168be8", color: "white", fontWeight: 700 }
        }, "RELOAD NEXUS")
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>
);
