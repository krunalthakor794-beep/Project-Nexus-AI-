import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./style.css";

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error) {
    console.error("NEXUS UI crashed:", error);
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
        React.createElement("p", null, "स्क्रीन में एक तकनीकी समस्या आई। पेज Refresh करें। अगर समस्या दोबारा आए, तो स्क्रीनशॉट भेजें।"),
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
