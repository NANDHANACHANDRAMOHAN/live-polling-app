
import { useEffect, useState } from "react";

import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:8080";

function App() {
  // =========================================================
  // AUTH
  // =========================================================

  const [isLoggedIn, setIsLoggedIn] = useState(
    localStorage.getItem("isLoggedIn") === "true" &&
      !!localStorage.getItem("token")
  );

  // AUTH MODE - PERSIST AFTER REFRESH
  const [authMode, setAuthMode] = useState(
    localStorage.getItem("authMode") || "login"
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMessage, setAuthMessage] = useState("");

  // =========================================================
  // POLL
  // =========================================================

  const [question, setQuestion] = useState(
    "Which programming language do you like?"
  );

  const [options, setOptions] = useState([
    {
      id: "opt_1",
      text: "Python",
      votes: 0,
    },
    {
      id: "opt_2",
      text: "Java",
      votes: 0,
    },
  ]);

  const [pollId, setPollId] = useState("");

  // =========================================================
  // CREATE POLL
  // =========================================================

  const [newQuestion, setNewQuestion] = useState("");
  const [newOption1, setNewOption1] = useState("");
  const [newOption2, setNewOption2] = useState("");

  // =========================================================
  // UI
  // =========================================================

  const [voted, setVoted] = useState(false);
  const [message, setMessage] = useState("");
  const [connected, setConnected] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [messageError, setMessageError] = useState(false);
  const [authError, setAuthError] = useState(false);
  const [busy, setBusy] = useState(false);
  const notify = (text, error = false) => { setMessage(text); setMessageError(error); };
  const authNotify = (text, error = false) => { setAuthMessage(text); setAuthError(error); };

  // =========================================================
  // JWT TOKEN
  // =========================================================

  const getToken = () => {
    return localStorage.getItem("token");
  };

  // =========================================================
  // LOGIN
  // =========================================================

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthMessage("");

    if (!email || !password) {
      authNotify("Please enter email and password.", true);
      return;
    }

    try {
      const response = await fetch(`${API}/api/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed");
      }

      // =====================================================
      // SAVE JWT TOKEN
      // =====================================================

      if (!data.token) {
        throw new Error("Authentication token was not received.");
      }

      localStorage.setItem("token", data.token);

      // =====================================================
      // SAVE USER
      // =====================================================

      if (data.user) {
        localStorage.setItem(
          "user",
          JSON.stringify(data.user)
        );
      }

      // Save login state
      localStorage.setItem("isLoggedIn", "true");
      localStorage.setItem("userEmail", email);

      setIsLoggedIn(true);
      setAuthMessage("");

      setEmail("");
      setPassword("");


    } catch (error) {
      console.log("Login error:", error);
      authNotify(error.message, true);
    }
  };

  // =========================================================
  // SIGN UP
  // =========================================================

  const handleSignup = async (e) => {
    e.preventDefault();
    setAuthMessage("");

    if (!name || !email || !password) {
      authNotify("Please fill all fields.", true);
      return;
    }

    try {
      const response = await fetch(`${API}/api/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: name,
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Signup failed");
      }

      authNotify(
        "Account created successfully! Please login."
      );

      setName("");
      setEmail("");
      setPassword("");

      setAuthMode("login");
      localStorage.setItem("authMode", "login");
    } catch (error) {
      console.log("Signup error:", error);
      authNotify(error.message, true);
    }
  };

  // =========================================================
  // LOGOUT
  // =========================================================

  const logout = () => {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("userEmail");

    // REMOVE JWT TOKEN
    localStorage.removeItem("token");

    // REMOVE USER
    localStorage.removeItem("user");

    // RESET AUTH MODE
    localStorage.removeItem("authMode");

    setIsLoggedIn(false);
    setMessage("");
    setAuthMessage("");

    setAuthMode("login");
  };

  // =========================================================
  // HANDLE UNAUTHORIZED
  // =========================================================

  const handleUnauthorized = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("user");

    setIsLoggedIn(false);
    setMessage("");
    authNotify(
      "Session expired. Please login again.", true
    );
  };

  // =========================================================
  // LOAD LATEST POLL
  // =========================================================

  const loadLatestPoll = async () => {
    try {
      const sharedPollId = window.location.pathname.match(
  /^\/poll\/([^/]+)\/?$/
)?.[1];

const response = await fetch(
  sharedPollId
    ? `${API}/api/polls/${encodeURIComponent(sharedPollId)}`
    : `${API}/api/polls`
);

      if (!response.ok) {
        return;
      }

      const data = await response.json();

      if (data.poll) {
        setQuestion(data.poll.question);
        setOptions(data.poll.options);
        setPollId(data.poll.id);
      }
    } catch (error) {
      console.log("Poll loading error:", error);
    }
  };

  const loadLatestPollForId = async (id) => {
    try {
      const response = await fetch(`${API}/api/polls/${encodeURIComponent(id)}`);
      if (!response.ok) return;
      const data = await response.json();
      if (data.poll?.id === id) setOptions(previous => previous.map(option => {
        const fresh = data.poll.options.find(item => item.id === option.id);
        return fresh && fresh.votes >= option.votes ? fresh : option;
      }));
    } catch (error) { console.error(error); }
  };
  useEffect(() => { setVoted(false); }, [pollId, isLoggedIn]);

  // =========================================================
  // LOAD POLL AFTER LOGIN
  // =========================================================

  useEffect(() => {
    if (!isLoggedIn || !getToken()) {
      return;
    }

    loadLatestPoll();
  }, [isLoggedIn]);

  // =========================================================
  // REDIS + SSE REAL-TIME UPDATES
  // =========================================================

  useEffect(() => {
    if (!isLoggedIn || !pollId) {
      return;
    }

    console.log(
      "Connecting to live poll stream:",
      pollId
    );

    const eventSource = new EventSource(
      `${API}/api/polls/${pollId}/stream`
    );

    eventSource.addEventListener(
      "connected",
      () => {
        setConnected(true);
        loadLatestPollForId(pollId);
      }
    );

    eventSource.addEventListener(
      "poll",
      (event) => {
        try {
          const updatedPoll = JSON.parse(event.data);

          console.log(
            "Live poll update received:",
            updatedPoll
          );

          if (updatedPoll.question) {
            setQuestion(updatedPoll.question);
          }

          if (updatedPoll.options) {
            setOptions(updatedPoll.options);
          }

          if (updatedPoll.id) {
            setPollId(updatedPoll.id);
          }
        } catch (error) {
          console.log(
            "SSE data parsing error:",
            error
          );
        }
      }
    );

    eventSource.onerror = (error) => {
      setConnected(false);
      console.log(
        "SSE connection error:",
        error
      );
    };

    return () => {
      setConnected(false);
      eventSource.close();
    };
  }, [isLoggedIn, pollId]);

  // =========================================================
// REDIS + SSE NEW POLL NOTIFICATIONS
// =========================================================

useEffect(() => {
  if (!isLoggedIn || window.location.pathname.startsWith("/poll/")) {
    return;
  }

  const eventSource = new EventSource(
    `${API}/api/polls/stream`
  );

  eventSource.addEventListener("connected", () => {
    console.log("New poll stream connected");
  });

  eventSource.addEventListener("new_poll", (event) => {
    try {
      const newPoll = JSON.parse(event.data);

      setQuestion(newPoll.question);
      setOptions(newPoll.options);
      setPollId(newPoll.id);
      setVoted(false);
      notify("New live poll available! 🎉");

      console.log("New poll received:", newPoll);
    } catch (error) {
      console.error("New poll error:", error);
    }
  });

  eventSource.onerror = (error) => {
    console.error("New poll stream error:", error);
  };

  return () => {
    eventSource.close();
  };
}, [isLoggedIn]);

  // =========================================================
  // SYNC LOGIN BETWEEN TABS
  // =========================================================

  useEffect(() => {
    const syncLogin = (event) => {
      if (event.key === "isLoggedIn") {
        setIsLoggedIn(
          event.newValue === "true" &&
            !!localStorage.getItem("token")
        );
      }

      // SYNC JWT TOKEN BETWEEN TABS
      if (event.key === "token") {
        if (!event.newValue) {
          setIsLoggedIn(false);
        } else if (
          localStorage.getItem("isLoggedIn") === "true"
        ) {
          setIsLoggedIn(true);
        }
      }

      // SYNC AUTH MODE BETWEEN TABS
      if (event.key === "authMode") {
        if (event.newValue) {
          setAuthMode(event.newValue);
        }
      }
    };

    window.addEventListener("storage", syncLogin);

    return () => {
      window.removeEventListener(
        "storage",
        syncLogin
      );
    };
  }, []);

  // =========================================================
  // TOTAL VOTES
  // =========================================================

  const totalVotes = options.reduce(
    (total, option) => total + option.votes,
    0
  );

  // =========================================================
  // PERCENTAGE
  // =========================================================

  const percentage = (votes) => {
    if (totalVotes === 0) {
      return 0;
    }

    return Math.round(
      (votes / totalVotes) * 100
    );
  };

  // =========================================================
  // CREATE POLL
  // =========================================================

  const createPoll = async (e) => {
    e.preventDefault();

    if (
      !newQuestion ||
      !newOption1 ||
      !newOption2
    ) {
      notify("Please fill all fields.", true);
      return;
    }

    const token = getToken();

    if (!token) {
      handleUnauthorized();
      return;
    }

    const pollData = {
      question: newQuestion,
      options: [
        {
          id: "opt_1",
          text: newOption1,
          votes: 0,
        },
        {
          id: "opt_2",
          text: newOption2,
          votes: 0,
        },
      ],
    };

    try {
      const response = await fetch(
        `${API}/api/polls`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(pollData),
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.error ||
            "Poll creation failed"
        );
      }

      if (window.location.pathname.startsWith("/poll/")) window.location.assign(`/poll/${data.poll.id}`);
      // Update current tab immediately
      setQuestion(data.poll.question);
      setOptions(data.poll.options);
      setPollId(data.poll.id);

      // Reset form
      setNewQuestion("");
      setNewOption1("");
      setNewOption2("");
      setVoted(false);

      notify(
        "New poll created successfully! 🎉"
      );
    } catch (error) {
      console.log(
        "Create poll error:",
        error
      );
      notify(error.message, true);
    }
  };

  // =========================================================
  // VOTE
  // =========================================================

  const vote = async (optionId) => {
    if (voted || busy) {
      return;
    }

    if (!pollId) {
      setMessage(
        "Please create a poll first."
      );
      return;
    }

    const token = getToken();

    if (!token) {
      handleUnauthorized();
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(
        `${API}/api/polls/${pollId}/vote`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            optionId,
          }),
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.error || "Vote failed"
        );
      }

      setVoted(true);
      loadLatestPollForId(pollId);

      notify(
        "Your vote has been recorded! 🎉"
      );
    } catch (error) {
      console.log(
        "Vote error:",
        error
      );
      notify(error.message, true);
    } finally { setBusy(false); }
  };

  // =========================================================
  // SHARE
  // =========================================================

  const sharePoll = async () => {
    try {
      const pollLink = `${window.location.origin}/poll/${pollId}`;

      await navigator.clipboard.writeText(
        pollLink
      );

      notify(
        "Poll link copied successfully! 🔗"
      );
    } catch (error) {
      notify(
        "Could not copy the link. Select the share URL below.", true
      );
    }
  };

  // =========================================================
  // LOGIN / SIGNUP PAGE
  // =========================================================

  const shared = window.location.pathname.startsWith("/poll/");
  const brand = <div className="brand"><span className="mark"><i/><i/><i/></span><span>PulsePoll<small>REAL-TIME WORKSPACE</small></span></div>;
  const switchMode = () => { const mode = authMode === "login" ? "signup" : "login"; setAuthMode(mode); localStorage.setItem("authMode", mode); setAuthMessage(""); };
  if (!isLoggedIn) return <div className="auth-layout">
    <aside className="auth-hero">{brand}<div><span className="eyebrow">LIVE ENGAGEMENT / 01</span><h1>Every voice.<br/>Every vote.<br/><em>In real time.</em></h1><p>Turn questions into conversations and opinions into instant insights.</p><div className="hero-chart" aria-hidden="true">{[28,48,36,70,55,90,76,100].map((n,i)=><i key={i} style={{height:`${n}%`}}/>)}</div></div><small>REACT / GO / MONGODB / REDIS</small></aside>
    <main className="auth-main"><form className="auth-form" onSubmit={authMode === "login" ? handleLogin : handleSignup}><span className="eyebrow">YOUR WORKSPACE</span><h2>{authMode === "login" ? "Welcome back" : "Create your account"}</h2><p>Join the conversation with PulsePoll.</p>{authMode === "signup" && <label>Full name<input required value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></label>}<label>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com"/></label><label>Password<div className="password"><input required type={showPassword ? "text" : "password"} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={authMode === "login" ? "current-password" : "new-password"}/><button type="button" onClick={()=>setShowPassword(!showPassword)}>{showPassword ? "Hide" : "Show"}</button></div></label><button className="primary">{authMode === "login" ? "Sign in" : "Create account"} →</button>{authMessage && <div role="status" className={`notice ${authError ? "error" : ""}`}>{authMessage}</div>}<button type="button" className="text-button" onClick={switchMode}>{authMode === "login" ? "New here? Create an account" : "Already registered? Sign in"}</button></form></main></div>;
  return <div className="workspace"><aside className="sidebar">{brand}<span className="eyebrow">WORKSPACE</span><a href="/" className="nav-active">◫ &nbsp; Overview</a><a href="#create">＋ &nbsp; Create poll</a><a href="#results">▥ &nbsp; Live results</a><div className="side-bottom"><small>SECURE WORKSPACE</small><button onClick={logout}>↪ &nbsp; Sign out</button></div></aside><main className="dashboard"><div className="topline"><span>Workspace / {shared ? "Shared poll" : "Overview"}</span><button className="secondary" onClick={logout}>Sign out</button></div><div className="heading"><div><span className="eyebrow">POLLING WORKSPACE</span><h1>Make every vote count.</h1><p>Create, share and track opinions in real time.</p></div><span className={`connection ${connected ? "online" : ""}`}><i/>{connected ? "Live connected" : pollId ? "Connecting…" : "No active poll"}</span></div><div className="stats">{[["Total votes",pollId ? totalVotes : 0,"Across this poll"],["Poll options",pollId ? options.length : 0,"Available choices"],["Leading vote",`${pollId && options.length ? Math.max(...options.map(o=>percentage(o.votes))) : 0}%`,"Highest vote share"]].map(([label,value,detail])=><article key={label}><span>{label}</span><strong>{value}</strong><small>{detail}</small></article>)}</div><div className="dashboard-grid"><section className="panel" id="create"><span className="eyebrow">01 / CREATE</span><h2>New poll</h2><p>Ask a question and give your audience two choices.</p><form onSubmit={createPoll}><label>Poll question<input required value={newQuestion} onChange={e=>setNewQuestion(e.target.value)} placeholder="What would you like to ask?"/></label><label>Option A<input required value={newOption1} onChange={e=>setNewOption1(e.target.value)} placeholder="First choice"/></label><label>Option B<input required value={newOption2} onChange={e=>setNewOption2(e.target.value)} placeholder="Second choice"/></label><button className="primary">＋ Publish poll</button></form></section><section className="panel" id="results"><span className="eyebrow">02 / LIVE RESULTS</span><h2>{pollId ? question : "No poll yet"}</h2>{pollId ? <><p>{voted ? "Your vote has been submitted." : "Choose an option to cast your vote."}</p><div className="choices">{options.map((o,i)=><button className="choice" key={o.id} disabled={voted || busy} onClick={()=>vote(o.id)}><span className="letter">{String.fromCharCode(65+i)}</span><span>{o.text}</span><strong>{percentage(o.votes)}%</strong></button>)}</div><div className="results"><h3>Vote distribution</h3>{options.map(o=><div className="result" key={o.id}><div><span>{o.text}</span><span>{o.votes} votes · {percentage(o.votes)}%</span></div><div className="track"><i style={{width:`${percentage(o.votes)}%`}}/></div></div>)}</div><button className="secondary share" onClick={sharePoll}>↗ Copy share link</button><input className="share-url" aria-label="Poll share URL" readOnly value={`${window.location.origin}/poll/${pollId}`} onFocus={e=>e.target.select()}/></> : <p>Create a poll to get started.</p>}{message && <div role="status" className={`notice ${messageError ? "error" : ""}`}>{message}</div>}</section></div><footer>PulsePoll / Real-time polling platform</footer></main></div>;
}
export default App;
