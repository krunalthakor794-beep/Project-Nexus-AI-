import { useEffect, useRef, useState } from "react";
import { Activity, AudioLines, BrainCircuit, Camera, Command, Cpu, Mic, MicOff, Send, ShieldCheck, Sparkles, Wifi, WifiOff } from "lucide-react";

const modules = [
  { id: "brain", name: "NEXUS BRAIN", detail: "AI CORE", icon: BrainCircuit },
  { id: "voice", name: "NEXUS VOICE", detail: "HINDI + ENGLISH", icon: AudioLines },
  { id: "vision", name: "NEXUS VISION", detail: "CAMERA INTELLIGENCE", icon: Camera },
  { id: "agent", name: "NEXUS AGENT", detail: "PERMISSION-FIRST", icon: ShieldCheck },
];

export default function App() {
  const [messages, setMessages] = useState([{ role: "assistant", text: "NEXUS systems online. नमस्ते! मैं आपका AI assistant हूँ। पूछिए, आज क्या करना है?" }]);
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(true);
  const [busy, setBusy] = useState(false);
  const [activeModule, setActiveModule] = useState("brain");
  const [clock, setClock] = useState(new Date());
  const [apiReady, setApiReady] = useState(false);
  const recognition = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    fetch("/api/health").then(r => r.json()).then(d => setApiReady(Boolean(d.ok && d.aiConfigured))).catch(() => setApiReady(false));
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    // Never return the scrollIntoView result from an effect. React treats
    // every effect return value as a cleanup function.
    const element = bottomRef.current;
    if (element && typeof element.scrollIntoView === "function") {
      element.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages]);

  async function sendMessage(value = input) {
    const text = value.trim();
    if (!text || busy) return;
    const history = [...messages, { role: "user", text }];
    setMessages(history);
    setInput("");
    setBusy(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-12).map(m => ({ role: m.role, content: m.text })) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "AI service unavailable");
      setMessages(old => [...old, { role: "assistant", text: data.reply }]);
      setApiReady(true);
    } catch (error) {
      setMessages(old => [...old, { role: "assistant", text: `कनेक्शन में समस्या: ${error.message}. Render में GEMINI_API_KEY सेट है या नहीं, जाँचें।` }]);
    } finally {
      setBusy(false);
    }
  }

  function toggleVoice() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceSupported(false);
      return;
    }
    if (listening) {
      recognition.current?.stop();
      setListening(false);
      return;
    }
    const engine = new SpeechRecognition();
    engine.lang = "hi-IN";
    engine.interimResults = false;
    engine.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      setListening(false);
    };
    engine.onerror = () => setListening(false);
    engine.onend = () => setListening(false);
    recognition.current = engine;
    setListening(true);
    engine.start();
  }

  return (
    <main className="shell">
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><Command size={21}/></span><span>PROJECT <b>NEXUS</b><small>PERSONAL AI SYSTEM</small></span></a>
        <div className="system-state"><span className="pulse-dot" /> SYSTEM ONLINE <span className="state-divider"/> <span className="muted">{apiReady ? "AI BRAIN CONNECTED" : "AI SETUP REQUIRED"}</span></div>
        <div className="top-time">{clock.toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"})}<small>{clock.toLocaleDateString([], {day:"2-digit", month:"short", year:"numeric"})}</small></div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={14}/> THE NEXT PERSONAL INTELLIGENCE</div>
          <h1>Your world.<br/><span>Connected.</span></h1>
          <p>A personal AI interface designed to think, listen, see and help you act — with your permission.</p>
          <div className="hero-actions"><button className="primary-btn" onClick={() => document.getElementById("command-input")?.focus()}><Command size={17}/> OPEN NEXUS</button><span className="secure-note"><ShieldCheck size={15}/> YOU STAY IN CONTROL</span></div>
        </div>
        <div className="orb-stage" aria-label="NEXUS animated core">
          <div className="orb-ring ring-a"/><div className="orb-ring ring-b"/><div className="orb-ring ring-c"/>
          <div className="orb-core"><div className="orb-inner"><span>N</span></div></div>
          <div className="orb-caption"><span className="pulse-dot"/> NEXUS CORE <small>AWAITING INPUT</small></div>
          <div className="orbit-label label-left"><Cpu size={14}/> NEURAL CORE</div><div className="orbit-label label-right"><Activity size={14}/> ACTIVE LINK</div>
        </div>
      </section>

      <section className="module-section">
        <div className="section-heading"><div><span className="eyebrow">CAPABILITIES</span><h2>One system. Four dimensions.</h2></div><span className="section-count">01 — 04</span></div>
        <div className="module-grid">
          {modules.map(({id,name,detail,icon:Icon}, index) => <button key={id} className={`module-card ${activeModule===id?"selected":""}`} onClick={() => setActiveModule(id)}><span className="module-index">0{index+1}</span><span className="module-icon"><Icon size={22}/></span><strong>{name}</strong><small>{detail}</small><span className="module-arrow">↗</span></button>)}
        </div>
        <p className="module-status"><span className="pulse-dot"/> SELECTED MODULE: <b>{modules.find(m=>m.id===activeModule)?.name}</b> <span className="muted">— FOUNDATION MODE</span></p>
      </section>

      <section className="console-section">
        <div className="console-head"><div><span className="eyebrow">NEXUS INTERFACE</span><h2>Talk to your system.</h2></div><div className="connection">{apiReady ? <Wifi size={15}/> : <WifiOff size={15}/>} {apiReady ? "AI BRAIN CONNECTED" : "WAITING FOR AI KEY"}</div></div>
        <div className="chat-window">
          <div className="chat-top"><span><span className="pulse-dot"/> NEXUS CONSOLE</span><small>{busy ? "THINKING..." : "SESSION 001"}</small></div>
          <div className="chat-messages">{messages.map((message,index)=><div key={index} className={`message ${message.role}`}><span className="message-tag">{message.role==="user"?"YOU":"NEXUS"}</span><p>{message.text}</p></div>)}<div ref={bottomRef}/></div>
          <form className="composer" onSubmit={(event)=>{event.preventDefault();sendMessage();}}><button type="button" className={`mic-btn ${listening?"listening":""}`} onClick={toggleVoice} aria-label="Voice input">{listening?<MicOff size={19}/>:<Mic size={19}/>}</button><input id="command-input" value={input} onChange={e=>setInput(e.target.value)} placeholder="Type in Hindi or English..." /><button className="send-btn" type="button" disabled={busy || !input.trim()} onClick={() => sendMessage()} aria-label="Send message"><Send size={18}/></button></form>
          {!voiceSupported&&<p className="voice-warning">Voice input is not supported in this browser. Try Chrome on Android.</p>}
        </div>
        <p className="demo-note"><WifiOff size={13}/> Camera analysis and task automation are not active yet.</p>
      </section>

      <footer><div className="footer-brand">NEXUS<span>.</span></div><p>BUILT FOR YOUR NEXT</p><span className="footer-version">VERSION 0.2.0 · AI BACKEND</span></footer>
    </main>
  );
}