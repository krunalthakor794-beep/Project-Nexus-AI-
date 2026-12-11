import { useEffect, useRef, useState } from "react";
import { Activity, AudioLines, BrainCircuit, Camera, Check, CheckCircle2, Command, Cpu, ListTodo, Mic, MicOff, Plus, Send, ShieldCheck, Sparkles, Trash2, Wifi, WifiOff } from "lucide-react";

function parseTaskFromChat(text) {
  const explicitIntent = /\b(add|save|create|remind me|remember|schedule|task|todo|to-do)\b|टास्क|काम जोड़|याद दिला|याद रखना/i.test(text);
  const naturalIntent = /(?:कल|आज|tomorrow|today|सुबह|शाम|रात|दोपहर|\d{1,2}(?::\d{2})?\s*(?:am|pm|बजे))/.test(text) && /(?:करना है|करना होगा|भरना है|जाना है|देना है|लेना है|भेजना है|कॉल करना है|मिलना है|finish|complete|pay|submit|visit)/i.test(text);
  if (!explicitIntent && !naturalIntent) return null;
  if (/^(?:add|save|create|schedule)?\s*(?:a\s+)?(?:task|todo|to-do)?\s*$/i.test(text.trim()) || /^(?:टास्क|काम जोड़ो|काम जोड़ दो)$/i.test(text.trim())) return { needsDetails: true };

  let title = text
    .replace(/^(please\s+)?(add|save|create|schedule)\s+(a\s+)?(new\s+)?(task|todo|to-do)[:\s-]*/i, "")
    .replace(/^(मेरा\s+)?(टास्क|काम)\s*(जोड़ो|जोड़ दो|लिखो)?[:\s-]*/i, "")
    .replace(/^(?:कल|आज|tomorrow|today)\s*/i, "")
    .replace(/^(?:सुबह|शाम|दोपहर|रात)?\s*\d{1,2}(?::\d{2})?\s*(?:am|pm|बजे)?\s*/i, "")
    .replace(/\b(remind me to|remember to)\b/i, "")
    .replace(/\s*(?:कल|आज|tomorrow|today)?\s*(?:सुबह|शाम|दोपहर|रात)?\s*\d{1,2}(?::\d{2})?\s*(?:am|pm|बजे)\s*/i, " ")
    .replace(/\s*(?:करना है|करना होगा|भरना है|जाना है|देना है|लेना है|भेजना है)$/i, "")
    .trim();
  if (!title) return { needsDetails: true };

  const due = new Date();
  let hasDate = false;
  if (/\btomorrow\b|कल/i.test(text)) { due.setDate(due.getDate() + 1); hasDate = true; }
  else if (/\btoday\b|आज/i.test(text)) hasDate = true;
  const tm = text.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (tm && (hasDate || /बजे|am|pm|सुबह|शाम|रात/i.test(text))) {
    let h = Number(tm[1]); const m = Number(tm[2] || 0); const ap = (tm[3] || "").toLowerCase();
    if (ap === "pm" && h < 12) h += 12;
    if (ap === "am" && h === 12) h = 0;
    if (!ap && /शाम|रात/i.test(text) && h < 12) h += 12;
    due.setHours(h, m, 0, 0); hasDate = true;
  }
  return { title, due: hasDate ? new Date(due.getTime() - due.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "" };
}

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
  const [voiceReply, setVoiceReply] = useState(true);
  const [profileName, setProfileName] = useState(() => { try { return localStorage.getItem("nexus-profile-name") || "Krunal"; } catch { return "Krunal"; } });
  const [busy, setBusy] = useState(false);
  const [activeModule, setActiveModule] = useState("brain");
  const [clock, setClock] = useState(new Date());
  const [apiReady, setApiReady] = useState(false);
  const [googleClientId, setGoogleClientId] = useState("");
  const [authUser, setAuthUser] = useState(null);
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [notificationPermission, setNotificationPermission] = useState(() => typeof Notification === "undefined" ? "unsupported" : Notification.permission);
  const [tasks, setTasks] = useState(() => {
    try {
      const saved = localStorage.getItem("nexus-tasks-v1");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const recognition = useRef(null);
  const bottomRef = useRef(null);


  useEffect(() => {
    fetch("/api/config").then(r => r.json()).then(data => setGoogleClientId(data.googleClientId || "")).catch(() => setAuthError("Google sign-in setup could not be loaded."));
    fetch("/api/auth/me", { credentials: "same-origin" }).then(r => r.json()).then(data => {
      if (data.authenticated && data.user) { setAuthUser(data.user); if (data.user.name) setProfileName(data.user.name); }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!googleClientId || authUser) return;
    let cancelled = false;
    const setup = () => {
      if (cancelled || !window.google?.accounts?.id) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async response => {
          setAuthBusy(true); setAuthError("");
          try {
            const result = await fetch("/api/auth/google", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ credential: response.credential }) });
            const data = await result.json();
            if (!result.ok) throw new Error(data.error || "Google sign-in failed.");
            setAuthUser(data.user); if (data.user?.name) setProfileName(data.user.name);
          } catch (error) { setAuthError(error.message); }
          finally { setAuthBusy(false); }
        }
      });
      const target = document.getElementById("nexus-google-signin");
      if (target) window.google.accounts.id.renderButton(target, { theme: "filled_black", size: "large", shape: "pill", text: "continue_with", width: 250 });
    };
    if (window.google?.accounts?.id) setup();
    else {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client"; script.async = true; script.defer = true;
      script.onload = setup; script.onerror = () => setAuthError("Google sign-in could not load. Check your internet connection.");
      document.head.appendChild(script);
    }
    return () => { cancelled = true; };
  }, [googleClientId, authUser]);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }).catch(() => {});
    setAuthUser(null); setAuthError("");
    window.google?.accounts?.id?.disableAutoSelect();
  }

  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    fetch("/api/health").then(r => r.json()).then(d => setApiReady(Boolean(d.ok && d.aiConfigured))).catch(() => setApiReady(false));
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    try { localStorage.setItem("nexus-profile-name", profileName); } catch { /* Keep profile for this session. */ }
  }, [profileName]);

  useEffect(() => {
    try {
      localStorage.setItem("nexus-tasks-v1", JSON.stringify(tasks));
    } catch {
      // Keep tasks available for the current session if storage is unavailable.
    }
  }, [tasks]);

  useEffect(() => {
    if (notificationPermission !== "granted" || !("serviceWorker" in navigator)) return;
    let active = true;
    const checkDueTasks = async () => {
      const dueTasks = tasks.filter(task =>
        !task.done && task.due && !task.notifiedAt &&
        new Date(task.due).getTime() <= Date.now()
      );
      if (!dueTasks.length) return;
      try {
        const registration = await navigator.serviceWorker.ready;
        if (!active) return;
        await Promise.all(dueTasks.map(task =>
          registration.showNotification("NEXUS Reminder", {
            body: task.title,
            tag: `nexus-${task.id}`,
            icon: "/favicon.ico"
          })
        ));
        const notifiedIds = new Set(dueTasks.map(task => task.id));
        setTasks(current => current.map(task =>
          notifiedIds.has(task.id) ? { ...task, notifiedAt: Date.now() } : task
        ));
      } catch (error) {
        console.error("NEXUS reminder notification failed:", error);
      }
    };
    checkDueTasks();
    const timer = setInterval(checkDueTasks, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [notificationPermission, tasks]);

  useEffect(() => {
    // Never return the scrollIntoView result from an effect. React treats
    // every effect return value as a cleanup function.
    const element = bottomRef.current;
    if (element && typeof element.scrollIntoView === "function") {
      element.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages]);

  function speakReply(text) {
    if (!voiceReply || !("speechSynthesis" in window) || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = /[\\u0900-\\u097F]/.test(text) ? "hi-IN" : "en-US";
    utterance.rate = 0.95;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  }

  async function sendMessage(value = input) {
    const text = value.trim();
    if (!text || busy) return;
    const nameMatch = text.match(/(?:मेरा नाम|मुझे)\s*([\p{L}][\p{L}\s]{0,30}?)(?:\s+है|$)|my name is\s+([a-z][a-z ]{0,30})/i);
    if (nameMatch) {
      const name = (nameMatch[1] || nameMatch[2] || "").trim();
      if (name) {
        setProfileName(name);
        setInput("");
        const confirmation = `ठीक है ${name}! मैंने आपका नाम इस डिवाइस पर NEXUS में सेव कर लिया है।`;
        setMessages(old => [...old, { role: "user", text }, { role: "assistant", text: confirmation }]);
        speakReply(confirmation);
        return;
      }
    }
    const taskRequest = parseTaskFromChat(text);
    if (taskRequest) {
      setInput("");
      if (taskRequest.needsDetails) {
        setMessages(old => [...old, { role: "user", text }, { role: "assistant", text: "ज़रूर! कौन सा काम जोड़ना है? काम का नाम लिखें। समय या डेडलाइन हो तो वह भी बताएं।" }]);
        return;
      }
      const newTask = { id: Date.now() + "-" + Math.random().toString(36).slice(2, 7), title: taskRequest.title, due: taskRequest.due, done: false, createdAt: Date.now() };
      setTasks(old => [newTask, ...old]);
      const dueText = taskRequest.due ? " डेडलाइन: " + new Date(taskRequest.due).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) + "." : "";
      const confirmation = "हो गया! " + taskRequest.title + " आपका NEXUS Tasks में जोड़ दिया है।" + dueText;
      setMessages(old => [...old, { role: "user", text }, { role: "assistant", text: confirmation }]);
      speakReply(confirmation);
      return;
    }
    const history = [...messages, { role: "user", text }];
    setMessages(history);
    setInput("");
    setBusy(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-12).map(m => ({ role: m.role, content: m.text })), profile: { name: profileName } }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "AI service unavailable");
      setMessages(old => [...old, { role: "assistant", text: data.reply }]);
      speakReply(data.reply);
      setApiReady(true);
    } catch (error) {
      setMessages(old => [...old, { role: "assistant", text: `कनेक्शन में समस्या: ${error.message}. अगर Gemini सर्वर व्यस्त है (503), तो थोड़ी देर बाद दोबारा कोशिश करें।` }]);
    } finally {
      setBusy(false);
    }
  }

  async function enableNotifications() {
    if (typeof Notification === "undefined") {
      setNotificationPermission("unsupported");
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
    } catch {
      setNotificationPermission("denied");
    }
  }

  function addTask(event) {
    event.preventDefault();
    const title = taskTitle.trim();
    if (!title) return;
    setTasks(old => [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, title, due: taskDue, done: false, createdAt: Date.now() }, ...old]);
    setTaskTitle("");
    setTaskDue("");
  }

  function toggleTask(id) {
    setTasks(old => old.map(task => task.id === id ? { ...task, done: !task.done } : task));
  }

  function deleteTask(id) {
    setTasks(old => old.filter(task => task.id !== id));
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
          <div className="hero-actions"><button className="primary-btn" onClick={() => document.getElementById("command-input")?.focus()}><Command size={17}/> OPEN NEXUS</button><span className="secure-note"><ShieldCheck size={15}/> YOU STAY IN CONTROL</span><span className="secure-note">MEMORY: {profileName}</span></div>
        </div>
        <div className="orb-stage" aria-label="NEXUS animated core">
          <div className="orb-ring ring-a"/><div className="orb-ring ring-b"/><div className="orb-ring ring-c"/>
          <div className="orb-core"><div className="orb-inner"><span>N</span></div></div>
          <div className="orb-caption"><span className="pulse-dot"/> NEXUS CORE <small>AWAITING INPUT</small></div>
          <div className="orbit-label label-left"><Cpu size={14}/> NEURAL CORE</div><div className="orbit-label label-right"><Activity size={14}/> ACTIVE LINK</div>
        </div>
      </section>

      <section className="account-section">
        <div className="account-copy">
          <span className="eyebrow"><ShieldCheck size={14}/> NEXUS IDENTITY</span>
          <h2>{authUser ? "Account connected" : "Connect your Google account."}</h2>
          <p>{authUser ? "Signed in as " + authUser.email + ". Your verified identity is ready for private cloud memory." : "Sign in securely so NEXUS can associate future saved memories with your account."}</p>
        </div>
        <div className="account-action">
          {authUser ? <><strong>{authUser.name}</strong><button type="button" className="account-signout" onClick={signOut}>SIGN OUT</button></> : googleClientId ? <div id="nexus-google-signin" /> : <span className="account-setup">Google sign-in setup pending</span>}
          {authBusy && <small>Connecting account...</small>}
          {authError && <small className="account-error">{authError}</small>}
        </div>
      </section>

      <section className="module-section">
        <div className="section-heading"><div><span className="eyebrow">CAPABILITIES</span><h2>One system. Four dimensions.</h2></div><span className="section-count">01 — 04</span></div>
        <div className="module-grid">
          {modules.map(({id,name,detail,icon:Icon}, index) => <button key={id} className={`module-card ${activeModule===id?"selected":""}`} onClick={() => setActiveModule(id)}><span className="module-index">0{index+1}</span><span className="module-icon"><Icon size={22}/></span><strong>{name}</strong><small>{detail}</small><span className="module-arrow">↗</span></button>)}
        </div>
        <p className="module-status"><span className="pulse-dot"/> SELECTED MODULE: <b>{modules.find(m=>m.id===activeModule)?.name}</b> <span className="muted">— FOUNDATION MODE</span></p>
      </section>

      <section className="tasks-section" id="nexus-tasks">
        <div className="section-heading">
          <div><span className="eyebrow"><ListTodo size={14}/> NEXUS AGENT</span><h2>Tasks & reminders.</h2></div>
          <span className="section-count">{tasks.filter(task => !task.done).length} OPEN</span>
        </div>
        <div className="tasks-panel">
          <form className="task-form" onSubmit={addTask}>
            <input aria-label="Task name" value={taskTitle} onChange={event => setTaskTitle(event.target.value)} placeholder="अपना काम लिखें... / Add a task" maxLength={120} />
            <input aria-label="Optional due date and time" type="datetime-local" value={taskDue} onChange={event => setTaskDue(event.target.value)} />
            <button className="task-add-btn" type="submit" disabled={!taskTitle.trim()}><Plus size={17}/> ADD TASK</button>
          </form>
          <div className="task-notification-control">
            <button className="task-add-btn" type="button" onClick={enableNotifications} disabled={notificationPermission === "granted" || notificationPermission === "unsupported"}>
              {notificationPermission === "granted" ? "NOTIFICATIONS ENABLED" : "ENABLE REMINDERS"}
            </button>
            <small>{notificationPermission === "granted" ? "समय आने पर, जब NEXUS पेज खुला होगा, notification आएगा।" : notificationPermission === "denied" ? "Notification permission बंद है। Browser settings में इसे अनुमति दें।" : notificationPermission === "unsupported" ? "इस browser में notifications उपलब्ध नहीं हैं।" : "Reminder notification की अनुमति दें।"}</small>
          </div>
          <div className="task-list">
            {tasks.length === 0 ? <p className="task-empty">अभी कोई task नहीं है। ऊपर अपना पहला काम जोड़ें।</p> : tasks.map(task => (
              <div className={`task-row ${task.done ? "completed" : ""}`} key={task.id}>
                <button className="task-check" type="button" onClick={() => toggleTask(task.id)} aria-label={task.done ? "Mark task incomplete" : "Mark task complete"}>{task.done ? <Check size={16}/> : <span/>}</button>
                <div className="task-copy"><strong>{task.title}</strong>{task.due && <small><Activity size={12}/> {new Date(task.due).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</small>}</div>
                <button className="task-delete" type="button" onClick={() => deleteTask(task.id)} aria-label="Delete task"><Trash2 size={16}/></button>
              </div>
            ))}
          </div>
          <p className="task-footnote"><CheckCircle2 size={13}/> Tasks इस browser/device में save होते हैं। Reminder तभी check होगा जब यह NEXUS पेज खुला रहेगा; पेज बंद होने पर alarm नहीं बजेगा।</p>
        </div>
      </section>

      <section className="console-section">
        <div className="console-head"><div><span className="eyebrow">NEXUS INTERFACE</span><h2>Talk to your system.</h2></div><div className="connection">{apiReady ? <Wifi size={15}/> : <WifiOff size={15}/>} {apiReady ? "AI BRAIN CONNECTED" : "WAITING FOR AI KEY"}</div></div>
        <div className="chat-window">
          <div className="chat-top"><span><span className="pulse-dot"/> NEXUS CONSOLE</span><button type="button" className={`voice-reply-toggle ${voiceReply ? "enabled" : ""}`} onClick={() => { setVoiceReply(value => !value); window.speechSynthesis?.cancel(); }}>{voiceReply ? "🔊 VOICE ON" : "🔇 VOICE OFF"}</button><small>{busy ? "THINKING..." : "SESSION 001"}</small></div>
          <div className="chat-messages">{messages.map((message,index)=><div key={index} className={`message ${message.role}`}><span className="message-tag">{message.role==="user"?"YOU":"NEXUS"}</span><p>{message.text}</p></div>)}<div ref={bottomRef}/></div>
          <form className="composer" onSubmit={(event)=>{event.preventDefault();sendMessage();}}><button type="button" className={`mic-btn ${listening?"listening":""}`} onClick={toggleVoice} aria-label="Voice input">{listening?<MicOff size={19}/>:<Mic size={19}/>}</button><input id="command-input" value={input} onChange={e=>setInput(e.target.value)} placeholder="Type in Hindi or English..." /><button className="send-btn" type="button" disabled={busy || !input.trim()} onClick={() => sendMessage()} aria-label="Send message"><Send size={18}/></button></form>
          {!voiceSupported&&<p className="voice-warning">Voice input is not supported in this browser. Try Chrome on Android.</p>}
        </div>
        <p className="demo-note"><WifiOff size={13}/> Camera analysis is not active yet. Tasks are available above.</p>
      </section>

      <footer><div className="footer-brand">NEXUS<span>.</span></div><p>BUILT FOR YOUR NEXT</p><span className="footer-version">VERSION 0.2.0 · AI BACKEND</span></footer>
    </main>
  );
}