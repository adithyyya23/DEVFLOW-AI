import { useEffect, useRef, useState } from "react";
import {
  Activity, LayoutDashboard, FolderGit2, FileCode2, Settings,
  Sparkles, ArrowUpRight, CheckCircle2, Menu, X, UploadCloud,
  ChevronRight, LoaderCircle, AlertCircle, FileArchive, Database,
  ShieldCheck, AlertTriangle, Info, Bug, RefreshCw, Search, Zap,
  CircleDot, HardDrive, Command, Package, Boxes, FileText,
  Lock, ShieldAlert, MessageCircle, Send, Trash2, Bot, User,
  Bell, Globe2, Cpu, BarChart3, TrendingUp, Clock3, ArrowRight,
  ChevronsLeft, ChevronsRight, Download, CalendarDays, ChevronDown,
  Ellipsis, ExternalLink, CheckCheck, Copy, GitBranch, Target
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000";

function formatSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function Panel({ children, className = "" }) {
  return (
    <div className={`df-panel rounded-xl border border-white/[0.07] ${className}`}>
      {children}
    </div>
  );
}

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="section-heading mb-7 flex flex-col justify-between gap-5 md:flex-row md:items-end">
      <div>
        <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[2px] text-amber-400">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
          {eyebrow}
        </div>
        <h2 className="text-[28px] font-semibold tracking-[-1.1px] text-white md:text-[34px]">{title}</h2>
        <p className="mt-2 max-w-2xl text-[12px] leading-6 text-slate-500">{description}</p>
      </div>
      {action}
    </div>
  );
}

function Metric({ label, value, note, icon: Icon, accent = "amber" }) {
  const colors = {
    amber: "bg-amber-400/[0.08] text-amber-400",
    red: "bg-red-400/[0.08] text-red-400",
    blue: "bg-sky-400/[0.08] text-sky-400"
  };
  const textValue = String(value);
  const isNumeric = /^-?\d+(?:\.\d+)?$/.test(textValue);
  const isSize = /\s?(B|KB|MB|GB)$/i.test(textValue);
  const valueStyle = value == null || textValue === "-" || textValue === "--"
    ? "text-[22px] text-slate-500"
    : isNumeric
      ? "text-[34px] font-semibold tabular-nums"
      : isSize
        ? "text-[23px] font-semibold tabular-nums"
        : textValue.length > 12
          ? "text-[17px] font-semibold leading-6"
          : "text-[21px] font-semibold";

  return (
    <Panel className="metric-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-400/20">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-slate-500">{label}</span>
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${colors[accent] || colors.amber}`}>
          <Icon size={18} strokeWidth={1.8} />
        </div>
      </div>
      <div className={`mt-4 min-h-[40px] break-words tracking-[-1px] text-white ${valueStyle}`}>{value}</div>
      <p className="mt-1 text-[11px] leading-5 text-slate-500">{note}</p>
    </Panel>
  );
}

function Badge({ severity }) {
  const styles = {
    critical: "border-red-400/20 bg-red-400/[0.07] text-red-400",
    high: "border-red-400/20 bg-red-400/[0.07] text-red-400",
    warning: "border-amber-400/20 bg-amber-400/[0.07] text-amber-400",
    medium: "border-amber-400/20 bg-amber-400/[0.07] text-amber-400",
    low: "border-sky-400/20 bg-sky-400/[0.07] text-sky-400",
    info: "border-sky-400/20 bg-sky-400/[0.07] text-sky-400"
  };

  return (
    <span className={`rounded-md border px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wider ${styles[String(severity || "info").toLowerCase()] || styles.info}`}>
      {severity || "info"}
    </span>
  );
}

function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <Panel className="flex flex-col items-center px-6 py-16 text-center">
      <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-4 text-slate-500">
        <Icon size={27} strokeWidth={1.6} />
      </div>
      <h3 className="mt-5 text-[14px] font-semibold text-white">{title}</h3>
      <p className="mt-2 max-w-sm text-[11px] leading-6 text-slate-500">{description}</p>
      {action}
    </Panel>
  );
}

function normalizeDependencies(value) {
  if (Array.isArray(value)) {
    return value.map((item, index) => ({
      ...(typeof item === "object" && item ? item : {}),
      name: typeof item === "string"
        ? item
        : item?.name || item?.package || item?.dependency || item?.title || `Dependency ${index + 1}`,
      version: item?.version || item?.installed_version || "",
      source: item?.source || item?.file || item?.filename || "Detected dependency",
      id: index
    }));
  }

  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([group, items]) => {
      if (Array.isArray(items)) {
        return items.map((item, index) => ({
          ...(typeof item === "object" && item ? item : {}),
          name: typeof item === "string" ? item : item?.name || item?.package || item?.dependency || group,
          version: item?.version || "",
          source: item?.source || item?.file || group,
          id: `${group}-${index}`
        }));
      }
      return [{
        name: items?.name || items?.package || group,
        version: items?.version || (items == null ? "" : String(items)),
        source: items?.source || group,
        id: group
      }];
    });
  }

  return [];
}

function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandSearch, setCommandSearch] = useState("");
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [workspaceTime, setWorkspaceTime] = useState(() => new Date());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState(null);

  const [selectedIssue, setSelectedIssue] = useState(null);
  const [aiExplanation, setAiExplanation] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [search, setSearch] = useState("");

  const [aiUnderstanding, setAiUnderstanding] = useState(null);
  const [aiUnderstandingLoading, setAiUnderstandingLoading] = useState(false);
  const [aiUnderstandingError, setAiUnderstandingError] = useState("");

  const [dependencyReport, setDependencyReport] = useState(null);
  const [dependencyLoading, setDependencyLoading] = useState(false);
  const [dependencyError, setDependencyError] = useState("");

  const [bugReport, setBugReport] = useState(null);
  const [bugLoading, setBugLoading] = useState(false);
  const [bugError, setBugError] = useState("");

  const [securityReport, setSecurityReport] = useState(null);
  const [securityLoading, setSecurityLoading] = useState(false);
  const [securityError, setSecurityError] = useState("");

  // DEVELOPER AI CHAT
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");

  const fileInputRef = useRef(null);

  const navigation = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Repositories", icon: FolderGit2 },
    { name: "Code Analysis", icon: FileCode2 },
    { name: "AI Understanding", icon: Sparkles },
    { name: "Dependencies", icon: Database },
    { name: "Bug Detection", icon: Bug },
    { name: "Security Analysis", icon: ShieldCheck },
    { name: "Developer AI Chat", icon: MessageCircle }
  ];

  const repository = analysis?.analysis || null;
  const qualityReport = analysis?.quality_report || null;
  const languages = repository?.languages || {};
  const files = Array.isArray(repository?.files) ? repository.files : [];
  const issues = Array.isArray(qualityReport?.issues) ? qualityReport.issues : [];
  const summary = qualityReport?.summary || {};

  const criticalCount = summary.critical ?? 0;
  const warningCount = summary.warning ?? 0;
  const infoCount = summary.info ?? 0;
  const totalIssues = qualityReport?.total_issues ?? 0;

  const dependencyItems = normalizeDependencies(dependencyReport?.dependencies);
  const dependencyFiles = Array.isArray(dependencyReport?.detected_files) ? dependencyReport.detected_files : [];
  const dependencyTechnologies = Array.isArray(dependencyReport?.technologies_detected) ? dependencyReport.technologies_detected : [];
  const dependencyErrors = Array.isArray(dependencyReport?.errors) ? dependencyReport.errors : [];

  const bugItems = Array.isArray(bugReport?.bugs) ? bugReport.bugs : [];
  const bugErrors = Array.isArray(bugReport?.errors) ? bugReport.errors : [];

  const securityItems = Array.isArray(securityReport?.vulnerabilities) ? securityReport.vulnerabilities : [];
  const securityErrors = Array.isArray(securityReport?.errors) ? securityReport.errors : [];
  const securitySummary = securityReport?.summary || {};

  const securityCritical = securitySummary.critical ?? securitySummary.high ?? 0;
  const securityWarning = securitySummary.warning ?? securitySummary.medium ?? 0;
  const securityInfo = securitySummary.info ?? securitySummary.low ?? 0;

  const filteredIssues = issues.filter(issue => {
    const term = search.toLowerCase();
    return !term ||
      String(issue.file || "").toLowerCase().includes(term) ||
      String(issue.message || "").toLowerCase().includes(term) ||
      String(issue.rule || "").toLowerCase().includes(term);
  });

  const changePage = page => {
    setActivePage(page);
    setSidebarOpen(false);
  };

  const handleUpload = async event => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");

    if (!file.name.toLowerCase().endsWith(".zip")) {
      setError("Please select a ZIP archive.");
      event.target.value = "";
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setError("The selected file exceeds the 50 MB upload limit.");
      event.target.value = "";
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`${API_URL}/api/repository/upload`, {
        method: "POST",
        body: formData
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.detail || data.message || "Repository upload failed.");
      }

      setAnalysis(data);
      setAiUnderstanding(null);
      setAiUnderstandingError("");
      setDependencyReport(null);
      setDependencyError("");
      setBugReport(null);
      setBugError("");
      setSecurityReport(null);
      setSecurityError("");
      setChatMessages([]);
      setChatInput("");
      setChatError("");
      setSearch("");
      setActivePage("Overview");
    } catch (err) {
      setError(
        err.message.includes("Failed to fetch")
          ? "Cannot connect to the backend. Make sure FastAPI is running."
          : err.message
      );
    } finally {
      setLoading(false);
      event.target.value = "";
    }
  };

  const handleExplainWithAI = async issue => {
    setSelectedIssue(issue);
    setAiExplanation("");
    setAiError("");
    setAiLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/ai/explain`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          file: issue.file || "Unknown file",
          line: issue.line ?? 0,
          severity: issue.severity || "info",
          rule: issue.rule || "GENERAL",
          message: issue.message || "No issue description was provided.",
          code_snippet: ""
        })
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.detail || data.message || "AI explanation failed.");
      if (!data.explanation) throw new Error("Gemini returned an empty explanation.");

      setAiExplanation(data.explanation);
    } catch (err) {
      setAiError(
        err.message.includes("Failed to fetch")
          ? "Cannot connect to DEVFLOW AI. Check whether the backend is running."
          : err.message
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleAIRepositoryUnderstanding = async () => {
    if (!analysis?.repository_path) {
      setAiUnderstandingError("Please upload a repository first.");
      return;
    }

    setAiUnderstandingLoading(true);
    setAiUnderstandingError("");
    setAiUnderstanding(null);

    try {
      const response = await fetch(
        `${API_URL}/api/repository/ai-understanding?repository_path=${encodeURIComponent(analysis.repository_path)}`
      );
      const data = await response.json();

      if (!response.ok) throw new Error(data.detail || "AI repository understanding failed.");
      if (!data.report) throw new Error("The AI analyzer returned an empty report.");

      setAiUnderstanding(data.report);
    } catch (err) {
      setAiUnderstandingError(
        err.message.includes("Failed to fetch")
          ? "Cannot connect to DEVFLOW AI backend."
          : err.message
      );
    } finally {
      setAiUnderstandingLoading(false);
    }
  };

  const handleDependencyAnalysis = async () => {
    if (!analysis?.repository_path) {
      setDependencyError("Please upload a repository first.");
      return;
    }

    setDependencyLoading(true);
    setDependencyError("");
    setDependencyReport(null);

    try {
      const response = await fetch(
        `${API_URL}/api/repository/dependencies?repository_path=${encodeURIComponent(analysis.repository_path)}`
      );
      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.detail || data.message || "Dependency analysis failed.");
      }

      setDependencyReport(data);
    } catch (err) {
      setDependencyError(
        err.message.includes("Failed to fetch")
          ? "Cannot connect to DEVFLOW AI backend."
          : err.message
      );
    } finally {
      setDependencyLoading(false);
    }
  };

  const handleBugAnalysis = async () => {
    if (!analysis?.repository_path) {
      setBugError("Please upload a repository first.");
      return;
    }

    setBugLoading(true);
    setBugError("");
    setBugReport(null);

    try {
      const response = await fetch(
        `${API_URL}/api/repository/bugs?repository_path=${encodeURIComponent(analysis.repository_path)}`
      );
      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.detail || data.message || "Bug detection failed.");
      }

      setBugReport(data);
    } catch (err) {
      setBugError(
        err.message.includes("Failed to fetch")
          ? "Cannot connect to DEVFLOW AI backend."
          : err.message
      );
    } finally {
      setBugLoading(false);
    }
  };

  const handleSecurityAnalysis = async () => {
    if (!analysis?.repository_path) {
      setSecurityError("Please upload a repository first.");
      return;
    }

    setSecurityLoading(true);
    setSecurityError("");
    setSecurityReport(null);

    try {
      const response = await fetch(
        `${API_URL}/api/repository/security?repository_path=${encodeURIComponent(analysis.repository_path)}`
      );

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.detail || data.message || "Security analysis failed.");
      }

      setSecurityReport(data);
    } catch (err) {
      setSecurityError(
        err.message.includes("Failed to fetch")
          ? "Cannot connect to DEVFLOW AI backend."
          : err.message
      );
    } finally {
      setSecurityLoading(false);
    }
  };

  // DEVELOPER AI CHAT API
  const handleDeveloperChat = async (question = chatInput) => {
    const message = question.trim();

    if (!message || chatLoading) return;

    if (!analysis?.repository_path) {
      setChatError("Please upload a repository first.");
      return;
    }

    setChatError("");
    setChatLoading(true);
    setChatInput("");

    setChatMessages(previous => [
      ...previous,
      { role: "user", content: message }
    ]);

    try {
      const response = await fetch(`${API_URL}/api/repository/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          repository_path: analysis.repository_path,
          question: message
        })
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.detail || data.message || "AI chat failed.");
      }

      if (!data.answer) {
        throw new Error("The AI returned an empty response.");
      }

      setChatMessages(previous => [
        ...previous,
        { role: "assistant", content: data.answer }
      ]);
    } catch (err) {
      setChatError(
        err.message.includes("Failed to fetch")
          ? "Cannot connect to DEVFLOW AI backend. Check whether FastAPI is running."
          : err.message
      );
    } finally {
      setChatLoading(false);
    }
  };

  const clearChat = () => {
    if (chatLoading) return;
    setChatMessages([]);
    setChatInput("");
    setChatError("");
  };

  const closeAIExplanation = () => {
    if (aiLoading) return;
    setSelectedIssue(null);
    setAiExplanation("");
    setAiError("");
  };

  const healthScore = repository
    ? Math.max(0, Math.min(100, 100 - (criticalCount * 8) - (warningCount * 3) - (infoCount * 0.5)))
    : 0;
  const healthLabel = !repository ? "Waiting" : healthScore >= 85 ? "Excellent" : healthScore >= 70 ? "Stable" : healthScore >= 50 ? "At risk" : "Critical";
  const issueMaximum = Math.max(1, criticalCount, warningCount, infoCount);

  useEffect(() => {
    const handleShortcut = event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen(previous => !previous);
      }
      if (event.key === "Escape") setCommandOpen(false);
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    const timer = window.setInterval(() => setWorkspaceTime(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleExportReport = () => {
    if (!repository) {
      setToast("Upload a repository before exporting a report.");
      return;
    }

    const report = {
      repository,
      qualityReport,
      dependencyReport,
      bugReport,
      securityReport,
      healthScore,
      exportedAt: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${repository.repository_name || repository.name || "devflow-report"}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setToast("Analysis report exported.");
  };

  const handleCopyRepositoryName = async () => {
    const name = repository?.repository_name || repository?.name || "";
    if (!name) {
      setToast("No repository name is available.");
      return;
    }
    try {
      await navigator.clipboard.writeText(name);
      setToast("Repository name copied.");
    } catch {
      setToast("Unable to access the clipboard.");
    }
  };

  const stats = [
    { label: "Repositories", value: analysis ? "01" : "00", note: "Projects analyzed", icon: FolderGit2 },
    { label: "Files analyzed", value: repository?.total_files ?? "00", note: "Source files inspected", icon: FileCode2 },
    { label: "Code findings", value: totalIssues, note: "Quality observations", icon: ShieldCheck },
    { label: "Languages", value: Object.keys(languages).length || "00", note: "Technologies detected", icon: Database }
  ];

  const quickLinks = [
    { name: "Repositories", detail: "Explore project structure", icon: FolderGit2 },
    { name: "Code Analysis", detail: "Review quality findings", icon: FileCode2 },
    { name: "AI Understanding", detail: "Explore project intelligence", icon: Sparkles },
    { name: "Dependencies", detail: "Inspect project packages", icon: Database },
    { name: "Bug Detection", detail: "Detect potential code defects", icon: Bug },
    { name: "Security Analysis", detail: "Inspect security vulnerabilities", icon: ShieldCheck },
    { name: "Developer AI Chat", detail: "Chat with your repository using Gemini", icon: MessageCircle },
    { name: "Settings", detail: "Application information", icon: Settings }
  ];

  return (
    <div className="dashboard-shell min-h-screen bg-[#080808] font-sans text-slate-200">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}
        <aside className={`df-sidebar fixed inset-y-0 left-0 z-50 flex flex-col border-r border-white/[0.06] transition-[width,transform] duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarCollapsed ? "w-[82px]" : "w-[276px]"} ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className={`flex h-[82px] items-center gap-3 border-b border-white/[0.06] ${sidebarCollapsed ? "justify-center px-3" : "px-6"}`}>
            <div className="brand-mark flex h-11 w-11 items-center justify-center rounded-[14px] border border-amber-400/20 text-amber-300">
              <Activity size={21} strokeWidth={1.9} />
            </div>
            {!sidebarCollapsed && <div>
              <div className="text-[17px] font-bold tracking-[-0.75px] text-white">
                DEVFLOW <span className="text-amber-400">AI</span>
              </div>
              <div className="mt-1 text-[8.5px] font-semibold uppercase tracking-[1.8px] text-slate-600">
                Developer workspace
              </div>
            </div>}
            <button onClick={() => setSidebarOpen(false)} className="ml-auto rounded-lg p-2 text-slate-500 hover:bg-white/[0.05] lg:hidden" aria-label="Close navigation">
              <X size={18} />
            </button>
          </div>

          <div className={`pt-8 ${sidebarCollapsed ? "px-3" : "px-4"}`}>
            {!sidebarCollapsed && <p className="mb-3 px-3 text-[9px] font-semibold uppercase tracking-[1.8px] text-slate-600">Workspace</p>}
            <nav className="space-y-1">
              {navigation.map(item => {
                const Icon = item.icon;
                const active = activePage === item.name;
                return (
                  <button key={item.name} onClick={() => changePage(item.name)} data-active={active}
                    title={sidebarCollapsed ? item.name : undefined}
                    className={`df-nav-button group flex w-full items-center rounded-lg text-left text-[12px] font-medium transition-all ${sidebarCollapsed ? "justify-center px-2 py-3" : "gap-3 px-3.5 py-3"} ${active ? "border border-amber-400/10 bg-amber-400/[0.09] text-amber-300" : "border border-transparent text-slate-500 hover:bg-white/[0.035] hover:text-slate-200"}`}>
                    <Icon size={17} strokeWidth={1.8} className={active ? "text-amber-400" : "text-slate-500 group-hover:text-slate-300"} />
                    {!sidebarCollapsed && <span>{item.name}</span>}
                    {active && !sidebarCollapsed && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-amber-400" />}
                  </button>
                );
              })}
            </nav>

            {!sidebarCollapsed && <p className="mb-3 mt-9 px-3 text-[9px] font-semibold uppercase tracking-[1.8px] text-slate-600">Preferences</p>}
            <button onClick={() => changePage("Settings")}
              title={sidebarCollapsed ? "Settings" : undefined}
              className={`flex w-full items-center rounded-lg border text-left text-[12px] font-medium transition ${sidebarCollapsed ? "justify-center px-2 py-3" : "gap-3 px-3.5 py-3"} ${activePage === "Settings" ? "border-amber-400/10 bg-amber-400/[0.09] text-amber-300" : "border-transparent text-slate-500 hover:bg-white/[0.035] hover:text-slate-200"}`}>
              <Settings size={17} strokeWidth={1.8} />
              {!sidebarCollapsed && <span>Settings</span>}
              {activePage === "Settings" && !sidebarCollapsed && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-amber-400" />}
            </button>
          </div>

          <div className="mt-auto p-4">
            {!sidebarCollapsed && <div className="rounded-xl border border-amber-400/10 bg-[#171714] p-4">
              <div className="flex items-center gap-2 text-amber-300">
                <Sparkles size={15} />
                <span className="text-[11px] font-semibold">AI intelligence</span>
              </div>
              <p className="mt-2 text-[10px] leading-5 text-slate-500">
                Understand complete repositories with Gemini-powered intelligence.
              </p>
            </div>}
            {!sidebarCollapsed && <div className="mt-5 flex items-center justify-between px-1 text-[9px] text-slate-600">
              <span>DEVFLOW AI</span>
              <span>VERSION 1.0</span>
            </div>}
            <button
              onClick={() => setSidebarCollapsed(previous => !previous)}
              className="mx-auto mt-4 hidden h-9 w-9 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.02] text-slate-500 transition hover:border-amber-400/20 hover:text-amber-300 lg:flex"
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
            </button>
          </div>
        </aside>

        {sidebarOpen && (
          <button aria-label="Close sidebar" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-40 bg-black/70 lg:hidden" />
        )}

        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1">
          <header className="df-header sticky top-0 z-30 flex h-[82px] items-center justify-between border-b border-white/[0.06] px-5 backdrop-blur-xl md:px-9">
            <div className="flex items-center gap-4">
              <button onClick={() => setSidebarOpen(true)} className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.05] lg:hidden" aria-label="Open navigation">
                <Menu size={19} />
              </button>
              <div>
                <h1 className="text-[14px] font-semibold tracking-tight text-white">{activePage}</h1>
                <p className="mt-1 text-[10px] text-slate-600">Developer Intelligence Workspace</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setCommandOpen(true)}
                className="hidden h-9 items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 text-[10px] text-slate-500 transition hover:border-amber-400/20 hover:text-slate-300 md:flex"
              >
                <Search size={14} />
                Search workspace
                <span className="rounded border border-white/[0.08] px-1.5 py-0.5 text-[8px] text-slate-600">Ctrl K</span>
              </button>
              <div className="hidden items-center gap-2 rounded-md border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[9px] text-slate-500 sm:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                <span>{workspaceTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                <span className="h-3 w-px bg-white/[0.08]" />
                <span>Workspace active</span>
              </div>
              <div className="relative">
                <button
                  onClick={() => {
                    setNotificationOpen(previous => !previous);
                    setProfileOpen(false);
                  }}
                  className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.02] text-slate-500 transition hover:border-amber-400/20 hover:text-amber-300"
                  aria-label="Notifications"
                >
                  <Bell size={16} />
                  {repository && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full border border-[#080808] bg-amber-400" />}
                </button>
                {notificationOpen && (
                  <div className="absolute right-0 top-12 w-[300px] overflow-hidden rounded-xl border border-white/[0.08] bg-[#151515] shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
                    <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
                      <p className="text-[11px] font-semibold text-white">Notifications</p>
                      <button onClick={() => setNotificationOpen(false)} className="text-[9px] text-slate-500 hover:text-amber-300">Close</button>
                    </div>
                    <div className="p-2">
                      <div className="flex gap-3 rounded-lg px-3 py-3">
                        <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-400/[0.08] text-amber-400">
                          {repository ? <CheckCheck size={15} /> : <Clock3 size={15} />}
                        </span>
                        <div>
                          <p className="text-[10px] font-semibold text-slate-300">{repository ? "Repository analysis complete" : "Workspace ready"}</p>
                          <p className="mt-1 text-[9px] leading-5 text-slate-600">{repository ? "Your latest repository scan is available." : "Upload a repository to begin analysis."}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="relative">
                <button
                  onClick={() => {
                    setProfileOpen(previous => !previous);
                    setNotificationOpen(false);
                  }}
                  className="flex h-9 items-center gap-2 rounded-lg border border-amber-400/20 bg-amber-400/[0.06] px-1.5 pr-2.5 text-[11px] font-semibold text-amber-300"
                  aria-label="Open profile menu"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-400 text-[9px] font-bold text-[#17150f]">D</span>
                  <ChevronDown size={12} />
                </button>
                {profileOpen && (
                  <div className="absolute right-0 top-12 w-[220px] overflow-hidden rounded-xl border border-white/[0.08] bg-[#151515] p-2 shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
                    <div className="border-b border-white/[0.06] px-3 py-3">
                      <p className="text-[11px] font-semibold text-white">Developer workspace</p>
                      <p className="mt-1 text-[9px] text-slate-600">Local intelligence session</p>
                    </div>
                    <button onClick={() => { changePage("Settings"); setProfileOpen(false); }} className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-[10px] text-slate-400 hover:bg-white/[0.035] hover:text-slate-200">
                      <Settings size={14} /> Workspace settings
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <section className="dashboard-content mx-auto max-w-[1380px] px-5 py-9 md:px-8 lg:px-10 lg:py-10">

            {/* OVERVIEW */}
            {activePage === "Overview" && (
              <>
                <SectionHeading
                  eyebrow="Developer intelligence platform"
                  title="Repository command center"
                  description="Monitor project health, inspect code quality and turn repository data into clear engineering decisions."
                  action={
                    <div className="flex items-center gap-2 self-start md:self-auto">
                      <button
                        onClick={handleExportReport}
                        disabled={!repository}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.02] px-3.5 text-[10px] font-semibold text-slate-400 transition hover:border-amber-400/20 hover:text-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Download size={14} />
                        Export
                      </button>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={loading}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-amber-400/20 bg-amber-400/[0.08] px-4 text-[10px] font-bold text-amber-300 transition hover:border-amber-400/35 hover:bg-amber-400/[0.12] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {loading ? <LoaderCircle size={14} className="animate-spin" /> : <UploadCloud size={14} />}
                        {loading ? "Analyzing..." : "Upload repository"}
                      </button>
                    </div>
                  }
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {stats.map(item => <Metric key={item.label} {...item} />)}
                </div>

                <Panel className="command-hero mt-5 overflow-hidden">
                  <div className="grid min-h-[210px] grid-cols-1 lg:grid-cols-[250px_1fr_280px]">
                    <div className="flex items-center gap-5 border-b border-white/[0.06] p-6 lg:border-b-0 lg:border-r">
                      <div
                        className="health-ring flex h-[116px] w-[116px] shrink-0 items-center justify-center rounded-full"
                        style={{ "--health": `${healthScore * 3.6}deg` }}
                      >
                        <div className="flex h-[92px] w-[92px] flex-col items-center justify-center rounded-full bg-[#151515] text-center">
                          <span className="text-[28px] font-semibold tracking-[-1.5px] text-white">{repository ? healthScore : "--"}</span>
                          <span className="mt-0.5 text-[9px] uppercase tracking-[1.4px] text-slate-500">Health</span>
                        </div>
                      </div>
                      <div>
                        <p className="text-[9px] font-semibold uppercase tracking-[1.8px] text-slate-500">Project status</p>
                        <p className="mt-2 text-[14px] font-semibold text-white">{healthLabel}</p>
                        <p className="mt-2 text-[10px] leading-5 text-slate-500">
                          {repository ? "Latest scan results" : "Awaiting repository"}
                        </p>
                      </div>
                    </div>

                    <div className="border-b border-white/[0.06] p-6 lg:border-b-0 lg:border-r">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[9px] font-semibold uppercase tracking-[1.8px] text-slate-500">Repository overview</p>
                          <h3 className="mt-2 text-[15px] font-semibold text-white">
                            {repository?.repository_name || repository?.name || "No repository loaded"}
                          </h3>
                        </div>
                        {repository ? (
                          <button
                            onClick={handleCopyRepositoryName}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.02] text-slate-600 transition hover:border-amber-400/20 hover:text-amber-400"
                            aria-label="Copy repository name"
                            title="Copy repository name"
                          >
                            <Copy size={14} />
                          </button>
                        ) : (
                          <Globe2 size={18} className="text-slate-600" />
                        )}
                      </div>

                      <div className="mt-5 space-y-4">
                        {Object.entries(languages).slice(0, 4).map(([language, count], index) => {
                          const total = Object.values(languages).reduce((sum, value) => sum + Number(value || 0), 0) || 1;
                          const percentage = Math.max(8, Math.round((Number(count) / total) * 100));
                          return (
                            <div key={language}>
                              <div className="mb-1.5 flex items-center justify-between text-[10px]">
                                <span className="text-slate-400">{language}</span>
                                <span className="font-medium text-slate-500">{percentage}%</span>
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
                                <div
                                  className={`h-full rounded-full ${index === 0 ? "bg-amber-400" : "bg-slate-600"}`}
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                        {!repository && (
                          <div className="flex h-[84px] items-center justify-center rounded-lg border border-dashed border-white/[0.06] text-[10px] text-slate-600">
                            Language insights appear after upload
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-6">
                      <div className="flex items-center gap-2">
                        <Cpu size={16} className="text-amber-400" />
                        <h3 className="text-[12px] font-semibold text-white">Analysis readiness</h3>
                      </div>
                      <div className="mt-5 space-y-2.5">
                        {[
                          ["Repository indexed", Boolean(repository)],
                          ["Code quality scan", Boolean(qualityReport)],
                          ["Dependency scan", Boolean(dependencyReport)],
                          ["Security scan", Boolean(securityReport)]
                        ].map(([label, ready]) => (
                          <div key={label} className="flex items-center justify-between rounded-lg border border-white/[0.05] bg-white/[0.015] px-3 py-2.5">
                            <span className="text-[10px] text-slate-400">{label}</span>
                            <span className={`flex items-center gap-1.5 text-[9px] font-semibold ${ready ? "text-amber-300" : "text-slate-600"}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${ready ? "bg-amber-400" : "bg-slate-700"}`} />
                              {ready ? "Ready" : "Pending"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </Panel>

                <div className="overview-grid mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.75fr)]">
                  <Panel className="p-6 md:p-7">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg border border-amber-400/10 bg-amber-400/[0.08] p-2.5 text-amber-400">
                        <FolderGit2 size={19} />
                      </div>
                      <div>
                        <h3 className="text-[13px] font-semibold text-white">Repository analysis</h3>
                        <p className="mt-1 text-[10px] text-slate-500">Import a project to begin inspection</p>
                      </div>
                    </div>

                    <input ref={fileInputRef} type="file" accept=".zip,application/zip" className="hidden" onChange={handleUpload} />

                    <div className="df-upload-zone mt-6 rounded-xl border border-dashed border-amber-400/20 px-5 py-10 text-center hover:border-amber-400/35">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-400/[0.08] text-amber-400">
                        {loading ? <LoaderCircle className="animate-spin" size={23} /> : <UploadCloud size={23} />}
                      </div>
                      <h4 className="mt-4 text-[13px] font-semibold text-white">{loading ? "Analyzing repository..." : "Upload your repository"}</h4>
                      <p className="mx-auto mt-2 max-w-sm text-[10px] leading-6 text-slate-500">
                        Upload your project as a ZIP archive. DEVFLOW AI will inspect its structure and code quality.
                      </p>
                      {loading && (
                        <div className="mx-auto mt-4 h-1 max-w-xs overflow-hidden rounded-full bg-white/[0.05]">
                          <div className="scan-progress h-full w-2/5 rounded-full bg-amber-400" />
                        </div>
                      )}
                      <button disabled={loading} onClick={() => fileInputRef.current?.click()}
                        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-[10px] font-bold text-[#17150f] transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50">
                        {loading ? <LoaderCircle size={14} className="animate-spin" /> : <UploadCloud size={14} />}
                        {loading ? "Please wait" : "Choose repository"}
                      </button>
                      <p className="mt-3 text-[9px] text-slate-600">ZIP archive · Maximum 50 MB</p>
                    </div>

                    {error && (
                      <div className="mt-4 flex items-start gap-3 rounded-lg border border-red-400/20 bg-red-400/[0.06] p-3 text-[11px] leading-5 text-red-300">
                        <AlertCircle size={16} className="mt-0.5 shrink-0" />{error}
                      </div>
                    )}

                    {repository && (
                      <div className="mt-4 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-4">
                        <div className="flex items-center gap-2 text-amber-300">
                          <CheckCircle2 size={16} />
                          <span className="text-[11px] font-semibold">Analysis completed</span>
                        </div>
                        <p className="mt-3 text-[13px] font-semibold text-white">{repository.repository_name || repository.name || "Uploaded repository"}</p>
                        <div className="mt-3 flex flex-wrap gap-5 text-[10px] text-slate-500">
                          <span>{repository.total_files ?? files.length} files</span>
                          <span>{formatSize(repository.total_size_bytes ?? repository.total_size ?? 0)}</span>
                        </div>
                      </div>
                    )}
                  </Panel>

                  <Panel className="quick-access-panel p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-[13px] font-semibold text-white">Quick access</h3>
                        <p className="mt-1 text-[10px] text-slate-500">Workspace navigation</p>
                      </div>
                      <Command size={17} className="text-slate-500" />
                    </div>
                    <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {quickLinks.map(item => {
                        const Icon = item.icon;
                        return (
                          <button key={item.name} onClick={() => changePage(item.name)}
                            className="flex w-full items-center gap-3 rounded-lg border border-white/[0.05] bg-[#111111] p-3.5 text-left transition hover:border-amber-400/20 hover:bg-[#1c1b17]">
                            <Icon size={17} className="text-amber-400" strokeWidth={1.8} />
                            <div className="flex-1">
                              <p className="text-[11px] font-semibold text-slate-200">{item.name}</p>
                              <p className="mt-1 text-[9px] text-slate-600">{item.detail}</p>
                            </div>
                            <ChevronRight size={14} className="text-slate-600" />
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-5 border-t border-white/[0.06] pt-5">
                      <div className="flex items-center gap-2 text-amber-300">
                        <Zap size={15} />
                        <span className="text-[10px] font-semibold">Intelligence engine</span>
                      </div>
                      <p className="mt-2 text-[10px] leading-5 text-slate-500">
                        Static code inspection combined with Gemini-powered explanations.
                      </p>
                    </div>
                  </Panel>
                </div>

                {qualityReport && (
                  <Panel className="mt-5 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-[13px] font-semibold text-white">Code quality overview</h3>
                        <p className="mt-1 text-[10px] text-slate-500">Latest repository inspection results</p>
                      </div>
                      <button onClick={() => changePage("Code Analysis")} className="inline-flex items-center gap-2 text-[10px] font-semibold text-amber-400 hover:text-amber-300">
                        View report <ArrowUpRight size={13} />
                      </button>
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                      <Metric label="Total findings" value={totalIssues} note="Detected observations" icon={Bug} />
                      <Metric label="Critical" value={criticalCount} note="Requires attention" icon={AlertCircle} accent="red" />
                      <Metric label="Warnings" value={warningCount} note="Potential improvements" icon={AlertTriangle} accent="amber" />
                      <Metric label="Information" value={infoCount} note="Code observations" icon={Info} accent="blue" />
                    </div>
                  </Panel>
                )}

                {repository && (
                  <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.45fr_0.75fr]">
                    <Panel className="p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <BarChart3 size={16} className="text-amber-400" />
                            <h3 className="text-[13px] font-semibold text-white">Risk distribution</h3>
                          </div>
                          <p className="mt-1 text-[10px] text-slate-500">Finding severity across the active repository</p>
                        </div>
                        <div className="flex items-center gap-2 rounded-md border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[9px] text-slate-500">
                          <TrendingUp size={13} className="text-amber-400" />
                          {totalIssues} total findings
                        </div>
                      </div>

                      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-[1fr_190px]">
                        <div className="space-y-5">
                          {[
                            ["Critical", criticalCount, "bg-red-400"],
                            ["Warning", warningCount, "bg-amber-400"],
                            ["Information", infoCount, "bg-sky-400"]
                          ].map(([label, count, color]) => (
                            <div key={label}>
                              <div className="mb-2 flex items-center justify-between">
                                <span className="text-[10px] font-medium text-slate-400">{label}</span>
                                <span className="text-[11px] font-semibold text-slate-200">{count}</span>
                              </div>
                              <div className="h-2 overflow-hidden rounded-full bg-white/[0.045]">
                                <div
                                  className={`h-full rounded-full ${color}`}
                                  style={{ width: `${Math.round((Number(count) / issueMaximum) * 100)}%`, minWidth: count ? "8px" : "0" }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-3 gap-2 md:grid-cols-1">
                          <div className="rounded-lg border border-red-400/10 bg-red-400/[0.035] p-3">
                            <p className="text-[9px] text-slate-500">Priority</p>
                            <p className="mt-1 text-[15px] font-semibold text-red-300">{criticalCount ? "Immediate" : "Routine"}</p>
                          </div>
                          <div className="rounded-lg border border-amber-400/10 bg-amber-400/[0.035] p-3">
                            <p className="text-[9px] text-slate-500">Review</p>
                            <p className="mt-1 text-[15px] font-semibold text-amber-300">{warningCount}</p>
                          </div>
                          <div className="rounded-lg border border-sky-400/10 bg-sky-400/[0.035] p-3">
                            <p className="text-[9px] text-slate-500">Observations</p>
                            <p className="mt-1 text-[15px] font-semibold text-sky-300">{infoCount}</p>
                          </div>
                        </div>
                      </div>
                    </Panel>

                    <Panel className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <Clock3 size={16} className="text-amber-400" />
                            <h3 className="text-[13px] font-semibold text-white">Analysis activity</h3>
                          </div>
                          <p className="mt-1 text-[10px] text-slate-500">Current workspace progress</p>
                        </div>
                        <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_12px_rgba(214,180,106,0.5)]" />
                      </div>

                      <div className="mt-5 space-y-1">
                        {[
                          { label: "Repository indexed", detail: "Structure and files collected", ready: Boolean(repository), page: "Repositories" },
                          { label: "Code quality analyzed", detail: `${totalIssues} findings detected`, ready: Boolean(qualityReport), page: "Code Analysis" },
                          { label: "Dependencies inspected", detail: `${dependencyItems.length} packages found`, ready: Boolean(dependencyReport), page: "Dependencies" },
                          { label: "Security review", detail: `${securityItems.length} vulnerabilities found`, ready: Boolean(securityReport), page: "Security Analysis" }
                        ].map((item, index) => (
                          <button
                            key={item.label}
                            onClick={() => changePage(item.page)}
                            className="group flex w-full items-start gap-3 rounded-lg px-2 py-3 text-left transition hover:bg-white/[0.025]"
                          >
                            <div className="relative flex h-7 w-7 shrink-0 items-center justify-center">
                              {index > 0 && <span className="absolute bottom-7 left-1/2 h-3 w-px -translate-x-1/2 bg-white/[0.07]" />}
                              <span className={`flex h-7 w-7 items-center justify-center rounded-full border ${item.ready ? "border-amber-400/20 bg-amber-400/[0.08] text-amber-400" : "border-white/[0.06] bg-white/[0.02] text-slate-600"}`}>
                                {item.ready ? <CheckCircle2 size={13} /> : <CircleDot size={13} />}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-3">
                                <p className="text-[10px] font-semibold text-slate-300">{item.label}</p>
                                <ArrowRight size={12} className="shrink-0 text-slate-700 transition group-hover:text-amber-400" />
                              </div>
                              <p className="mt-1 text-[9px] text-slate-600">{item.detail}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </Panel>
                  </div>
                )}

                {repository && (
                  <Panel className="mt-5 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Target size={16} className="text-amber-400" />
                          <h3 className="text-[13px] font-semibold text-white">Recommended next actions</h3>
                        </div>
                        <p className="mt-1 text-[10px] text-slate-500">Priority actions based on the current workspace state</p>
                      </div>
                      <span className="rounded-md border border-amber-400/10 bg-amber-400/[0.05] px-3 py-1.5 text-[9px] font-semibold text-amber-300">
                        {criticalCount > 0 ? "Action required" : "Review recommended"}
                      </span>
                    </div>
                    <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
                      {[
                        {
                          icon: ShieldAlert,
                          title: criticalCount ? "Investigate critical risks" : "Run security review",
                          detail: criticalCount ? `${criticalCount} critical findings need attention` : "Check for vulnerabilities and unsafe patterns",
                          page: "Security Analysis",
                          accent: "text-red-300"
                        },
                        {
                          icon: Bug,
                          title: "Review code findings",
                          detail: `${totalIssues} quality observations are available`,
                          page: "Code Analysis",
                          accent: "text-amber-300"
                        },
                        {
                          icon: Bot,
                          title: "Ask repository AI",
                          detail: "Explore architecture and implementation guidance",
                          page: "Developer AI Chat",
                          accent: "text-slate-200"
                        }
                      ].map(action => {
                        const ActionIcon = action.icon;
                        return (
                          <button
                            key={action.title}
                            onClick={() => changePage(action.page)}
                            className="group flex min-h-[112px] flex-col items-start rounded-xl border border-white/[0.06] bg-white/[0.015] p-4 text-left transition hover:-translate-y-0.5 hover:border-amber-400/20 hover:bg-amber-400/[0.035]"
                          >
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.025] text-amber-400">
                              <ActionIcon size={15} />
                            </span>
                            <p className={`mt-4 text-[11px] font-semibold ${action.accent}`}>{action.title}</p>
                            <p className="mt-1.5 text-[9px] leading-5 text-slate-600">{action.detail}</p>
                          </button>
                        );
                      })}
                    </div>
                  </Panel>
                )}

                {repository && (
                  <Panel className="mt-5 p-6">
                    <div className="flex items-center gap-2">
                      <Database size={17} className="text-amber-400" />
                      <h3 className="text-[13px] font-semibold text-white">Technology breakdown</h3>
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                      {Object.entries(languages).map(([language, count]) => (
                        <div key={language} className="flex items-center justify-between rounded-lg border border-white/[0.04] bg-[#111111] px-4 py-3">
                          <span className="text-[11px] text-slate-400">{language}</span>
                          <span className="text-[11px] font-semibold text-amber-400">{count}</span>
                        </div>
                      ))}
                    </div>
                  </Panel>
                )}
              </>
            )}

            {/* REPOSITORIES */}
            {activePage === "Repositories" && (
              <>
                <SectionHeading eyebrow="Repository management" title="Your repositories" description="Explore uploaded codebases, detected technologies and repository structure." />
                {!repository ? (
                  <EmptyState icon={FolderGit2} title="No repositories yet" description="Upload a ZIP repository from the Overview page to get started."
                    action={<button onClick={() => changePage("Overview")} className="mt-5 rounded-lg bg-amber-400 px-4 py-2.5 text-[10px] font-bold text-[#17150f]">Go to overview</button>} />
                ) : (
                  <>
                    <Panel className="p-6">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="rounded-lg border border-amber-400/10 bg-amber-400/[0.08] p-3 text-amber-400"><FolderGit2 size={21} /></div>
                          <div>
                            <h3 className="text-[14px] font-semibold text-white">{repository.repository_name || repository.name || "Uploaded repository"}</h3>
                            <p className="mt-1 text-[10px] text-slate-500">Repository analysis completed</p>
                          </div>
                        </div>
                        <span className="flex items-center gap-2 rounded-md border border-amber-400/15 bg-amber-400/[0.05] px-3 py-2 text-[9px] font-semibold text-amber-400"><CircleDot size={12} /> Analyzed</span>
                      </div>
                      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <Metric label="Total files" value={repository.total_files ?? files.length} note="Files discovered" icon={FileCode2} />
                        <Metric label="Repository size" value={formatSize(repository.total_size_bytes ?? repository.total_size ?? 0)} note="Archive content size" icon={HardDrive} />
                        <Metric label="Code findings" value={totalIssues} note="Quality observations" icon={ShieldCheck} />
                      </div>
                    </Panel>
                    <Panel className="mt-5 p-6">
                      <h3 className="text-[13px] font-semibold text-white">Detected technologies</h3>
                      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
                        {Object.entries(languages).map(([language, count]) => (
                          <div key={language} className="flex items-center justify-between rounded-lg border border-white/[0.04] bg-[#111111] p-4">
                            <span className="text-[11px] text-slate-400">{language}</span>
                            <span className="text-[11px] font-semibold text-amber-400">{count}</span>
                          </div>
                        ))}
                      </div>
                    </Panel>
                    <Panel className="mt-5 p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-[13px] font-semibold text-white">Repository files</h3>
                          <p className="mt-1 text-[10px] text-slate-500">Files discovered during inspection</p>
                        </div>
                        <span className="text-[10px] text-slate-500">{files.length} files</span>
                      </div>
                      <div className="mt-4 space-y-1.5">
                        {files.map((file, index) => {
                          const path = typeof file === "string" ? file : file.path || file.name || "Unknown file";
                          const language = typeof file === "string" ? "" : file.language;
                          return (
                            <div key={`${path}-${index}`} className="flex items-center justify-between gap-3 rounded-md px-3 py-2.5 transition hover:bg-white/[0.025]">
                              <div className="flex min-w-0 items-center gap-3">
                                <FileArchive size={14} className="shrink-0 text-slate-500" />
                                <span className="truncate text-[10px] text-slate-400">{path}</span>
                              </div>
                              <span className="shrink-0 text-[9px] text-slate-600">{language || "File"}</span>
                            </div>
                          );
                        })}
                      </div>
                    </Panel>
                  </>
                )}
              </>
            )}

            {/* CODE ANALYSIS */}
            {activePage === "Code Analysis" && (
              <>
                <SectionHeading eyebrow="Static code inspection" title="Code quality analysis" description="Review detected findings, understand their severity and use Gemini to explore practical improvements." />
                {!qualityReport ? (
                  <EmptyState icon={ShieldCheck} title="No quality report available" description="Upload a repository ZIP from Overview to run the code quality analyzer."
                    action={<button onClick={() => changePage("Overview")} className="mt-5 rounded-lg bg-amber-400 px-4 py-2.5 text-[10px] font-bold text-[#17150f]">Upload repository</button>} />
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                      <Metric label="Total findings" value={totalIssues} note={`${qualityReport.analyzed_files ?? 0} files inspected`} icon={Bug} />
                      <Metric label="Critical" value={criticalCount} note="Requires attention" icon={AlertCircle} accent="red" />
                      <Metric label="Warnings" value={warningCount} note="Potential improvements" icon={AlertTriangle} accent="amber" />
                      <Metric label="Information" value={infoCount} note="Additional observations" icon={Info} accent="blue" />
                    </div>
                    <Panel className="mt-5 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="text-[13px] font-semibold text-white">Inspection report</h3>
                          <p className="mt-1 text-[10px] text-slate-500">{qualityReport.analyzed_files ?? 0} supported source files inspected</p>
                        </div>
                        <span className="rounded-md border border-amber-400/15 bg-amber-400/[0.05] px-3 py-2 text-[9px] font-semibold text-amber-400">Analysis complete</span>
                      </div>
                    </Panel>
                    <Panel className="mt-5 overflow-hidden">
                      <div className="flex flex-col gap-3 border-b border-white/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h3 className="text-[13px] font-semibold text-white">Detected issues</h3>
                          <p className="mt-1 text-[10px] text-slate-500">Findings generated by the code quality analyzer</p>
                        </div>
                        <div className="relative w-full sm:w-64">
                          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
                          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search findings..." className="w-full rounded-lg border border-white/[0.07] bg-[#111111] py-2.5 pl-9 pr-3 text-[10px] text-slate-200 outline-none placeholder:text-slate-600 focus:border-amber-400/30" />
                        </div>
                      </div>
                      <div className="flex items-center justify-between px-5 py-3 text-[9px] text-slate-600">
                        <span>{filteredIssues.length} findings displayed</span>
                        <span>AI assistance available</span>
                      </div>
                      {filteredIssues.length === 0 ? (
                        <div className="px-5 py-12 text-center">
                          <CheckCircle2 size={26} className="mx-auto text-amber-400" />
                          <p className="mt-3 text-[12px] font-semibold text-white">No matching findings</p>
                          <p className="mt-1 text-[10px] text-slate-500">Try another search term.</p>
                        </div>
                      ) : (
                        <div className="divide-y divide-white/[0.05]">
                          {filteredIssues.map((issue, index) => (
                            <div key={`${issue.file}-${issue.line}-${issue.rule}-${index}`} className="p-5 transition hover:bg-white/[0.015]">
                              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Badge severity={issue.severity} />
                                    <span className="rounded bg-white/[0.04] px-2 py-1 text-[9px] text-slate-500">{issue.rule}</span>
                                  </div>
                                  <p className="mt-3 break-all text-[11px] font-medium text-slate-300">{issue.file}</p>
                                  <p className="mt-2 text-[11px] leading-6 text-slate-500">{issue.message}</p>
                                  <button onClick={() => handleExplainWithAI(issue)} className="mt-4 inline-flex items-center gap-2 rounded-md border border-amber-400/15 bg-amber-400/[0.05] px-3 py-2 text-[10px] font-semibold text-amber-300 transition hover:border-amber-400/30 hover:bg-amber-400/[0.10]">
                                    <Sparkles size={13} /> Explain with AI <ArrowUpRight size={12} />
                                  </button>
                                </div>
                                <div className="rounded-md border border-white/[0.04] bg-[#111111] px-3 py-2 text-right">
                                  <p className="text-[8px] uppercase tracking-wider text-slate-600">Line</p>
                                  <p className="mt-1 text-[12px] font-semibold text-slate-300">{issue.line ?? "-"}</p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </Panel>
                    <div className="mt-5 flex gap-3 rounded-xl border border-white/[0.06] bg-[#171818] p-4">
                      <Info size={16} className="mt-0.5 shrink-0 text-amber-400" />
                      <p className="text-[10px] leading-6 text-slate-500">
                        This MVP uses static inspection rules to identify selected formatting issues, TODO/FIXME comments, Python syntax errors and JavaScript debugging statements. Findings are indicators for review, not proof of runtime defects.
                      </p>
                    </div>
                  </>
                )}
              </>
            )}

            {/* AI UNDERSTANDING */}
            {activePage === "AI Understanding" && (
              <>
                <SectionHeading eyebrow="Gemini repository intelligence" title="AI Repository Understanding" description="Explore your software project through AI-powered analysis of its purpose, technologies, architecture and important components."
                  action={repository && (
                    <button onClick={handleAIRepositoryUnderstanding} disabled={aiUnderstandingLoading} className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-3 text-[10px] font-bold text-[#17150f] transition hover:bg-amber-300 disabled:opacity-50">
                      {aiUnderstandingLoading ? <LoaderCircle size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                      {aiUnderstanding ? "Analyze again" : "Analyze with Gemini"}
                    </button>
                  )} />

                {!repository ? (
                  <EmptyState icon={Sparkles} title="Upload a repository first" description="AI Understanding needs an analyzed repository before Gemini can inspect its architecture and explain its components."
                    action={<button onClick={() => changePage("Overview")} className="mt-5 rounded-lg bg-amber-400 px-4 py-2.5 text-[10px] font-bold text-[#17150f]">Upload repository</button>} />
                ) : (
                  <>
                    <Panel className="p-6">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg border border-amber-400/10 bg-amber-400/[0.08] p-3 text-amber-400"><Sparkles size={21} /></div>
                        <div>
                          <h3 className="text-[13px] font-semibold text-white">{repository.repository_name || repository.name || "Uploaded repository"}</h3>
                          <p className="mt-1 text-[10px] text-slate-500">AI-powered project understanding</p>
                        </div>
                      </div>
                      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <Metric label="Files inspected" value={repository.total_files ?? files.length} note="Repository files" icon={FileCode2} />
                        <Metric label="Languages" value={Object.keys(languages).length} note="Detected technologies" icon={Database} />
                        <Metric label="AI engine" value="Gemini" note="Project intelligence" icon={Sparkles} />
                      </div>
                    </Panel>

                    {aiUnderstandingLoading && (
                      <Panel className="mt-5 flex flex-col items-center px-6 py-16 text-center">
                        <LoaderCircle size={30} className="animate-spin text-amber-400" />
                        <h3 className="mt-5 text-[13px] font-semibold text-white">Gemini is understanding your repository</h3>
                        <p className="mt-2 max-w-sm text-[10px] leading-6 text-slate-500">Inspecting project context and preparing an explanation of its architecture, technologies and important files.</p>
                      </Panel>
                    )}

                    {aiUnderstandingError && !aiUnderstandingLoading && (
                      <Panel className="mt-5 border-red-400/20 p-5">
                        <div className="flex items-start gap-3">
                          <AlertCircle size={18} className="mt-0.5 text-red-400" />
                          <div>
                            <h3 className="text-[12px] font-semibold text-red-300">AI analysis failed</h3>
                            <p className="mt-2 text-[10px] leading-6 text-slate-400">{aiUnderstandingError}</p>
                            <button onClick={handleAIRepositoryUnderstanding} className="mt-3 flex items-center gap-2 text-[10px] font-semibold text-amber-400"><RefreshCw size={12} /> Try again</button>
                          </div>
                        </div>
                      </Panel>
                    )}

                    {aiUnderstanding && !aiUnderstandingLoading && (
                      <Panel className="mt-5 p-6 md:p-7">
                        <div className="flex items-center gap-2 border-b border-white/[0.06] pb-5">
                          <CheckCircle2 size={17} className="text-amber-400" />
                          <div>
                            <h3 className="text-[13px] font-semibold text-white">Repository intelligence report</h3>
                            <p className="mt-1 text-[10px] text-slate-500">Generated by Gemini</p>
                          </div>
                        </div>
                        <div className="mt-5 whitespace-pre-wrap break-words text-[11px] leading-7 text-slate-300">
                          {typeof aiUnderstanding === "string" ? aiUnderstanding : JSON.stringify(aiUnderstanding, null, 2)}
                        </div>
                      </Panel>
                    )}

                    {!aiUnderstanding && !aiUnderstandingLoading && !aiUnderstandingError && (
                      <Panel className="mt-5 flex flex-col items-center px-6 py-14 text-center">
                        <div className="rounded-xl border border-amber-400/10 bg-amber-400/[0.06] p-4 text-amber-400"><Sparkles size={25} /></div>
                        <h3 className="mt-5 text-[13px] font-semibold text-white">Ready to understand your project?</h3>
                        <p className="mt-2 max-w-md text-[10px] leading-6 text-slate-500">Gemini will analyze the repository context and explain its purpose, technology stack, architecture, important files and potential improvements.</p>
                        <button onClick={handleAIRepositoryUnderstanding} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-3 text-[10px] font-bold text-[#17150f]"><Sparkles size={14} /> Start AI analysis</button>
                      </Panel>
                    )}
                  </>
                )}
              </>
            )}

            {/* DEPENDENCIES */}
            {activePage === "Dependencies" && (
              <>
                <SectionHeading eyebrow="Software dependency intelligence" title="Dependency Analysis" description="Discover external packages, inspect dependency manifests and understand the technologies your repository relies on."
                  action={repository && (
                    <button onClick={handleDependencyAnalysis} disabled={dependencyLoading} className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-3 text-[10px] font-bold text-[#17150f] transition hover:bg-amber-300 disabled:opacity-50">
                      {dependencyLoading ? <LoaderCircle size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                      {dependencyReport ? "Scan again" : "Analyze dependencies"}
                    </button>
                  )} />

                {!repository ? (
                  <EmptyState icon={Database} title="Upload a repository first" description="Dependency Intelligence needs an analyzed repository to discover its packages and dependency files."
                    action={<button onClick={() => changePage("Overview")} className="mt-5 rounded-lg bg-amber-400 px-4 py-2.5 text-[10px] font-bold text-[#17150f]">Upload repository</button>} />
                ) : (
                  <>
                    <Panel className="p-6">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg border border-amber-400/10 bg-amber-400/[0.08] p-3 text-amber-400"><Boxes size={21} /></div>
                        <div>
                          <h3 className="text-[13px] font-semibold text-white">{repository.repository_name || repository.name || "Uploaded repository"}</h3>
                          <p className="mt-1 text-[10px] text-slate-500">Dependency inspection workspace</p>
                        </div>
                      </div>
                      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <Metric label="Dependencies" value={dependencyReport ? dependencyReport.total_dependencies ?? dependencyItems.length : "-"} note="Detected packages" icon={Package} />
                        <Metric label="Manifest files" value={dependencyReport ? dependencyReport.dependency_files_found ?? dependencyFiles.length : "-"} note="Dependency files found" icon={FileText} accent="blue" />
                        <Metric label="Technologies" value={dependencyReport ? dependencyTechnologies.length : "-"} note="Package ecosystems" icon={Database} accent="amber" />
                      </div>
                    </Panel>

                    {dependencyLoading && (
                      <Panel className="mt-5 flex flex-col items-center px-6 py-16 text-center">
                        <LoaderCircle size={30} className="animate-spin text-amber-400" />
                        <h3 className="mt-5 text-[13px] font-semibold text-white">Analyzing project dependencies</h3>
                        <p className="mt-2 max-w-sm text-[10px] leading-6 text-slate-500">Inspecting dependency manifests and identifying packages used by your repository.</p>
                      </Panel>
                    )}

                    {dependencyError && !dependencyLoading && (
                      <Panel className="mt-5 border-red-400/20 p-5">
                        <div className="flex items-start gap-3">
                          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-400" />
                          <div>
                            <h3 className="text-[12px] font-semibold text-red-300">Dependency analysis failed</h3>
                            <p className="mt-2 text-[10px] leading-6 text-slate-400">{dependencyError}</p>
                            <button onClick={handleDependencyAnalysis} className="mt-3 flex items-center gap-2 text-[10px] font-semibold text-amber-400"><RefreshCw size={12} /> Try again</button>
                          </div>
                        </div>
                      </Panel>
                    )}

                    {!dependencyReport && !dependencyLoading && !dependencyError && (
                      <Panel className="mt-5 flex flex-col items-center px-6 py-14 text-center">
                        <div className="rounded-xl border border-amber-400/10 bg-amber-400/[0.06] p-4 text-amber-400"><Package size={25} /></div>
                        <h3 className="mt-5 text-[13px] font-semibold text-white">Ready to inspect dependencies?</h3>
                        <p className="mt-2 max-w-md text-[10px] leading-6 text-slate-500">DEVFLOW AI will inspect supported dependency files such as requirements.txt, package.json and pyproject.toml to identify project packages.</p>
                        <button onClick={handleDependencyAnalysis} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-3 text-[10px] font-bold text-[#17150f]"><Database size={14} /> Start dependency analysis</button>
                      </Panel>
                    )}

                    {dependencyReport && !dependencyLoading && (
                      <>
                        <Panel className="mt-5 p-6">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 size={17} className="text-amber-400" />
                            <h3 className="text-[13px] font-semibold text-white">Dependency analysis completed</h3>
                          </div>
                          <p className="mt-2 text-[10px] leading-6 text-slate-500">DEVFLOW AI inspected the repository's supported dependency manifests.</p>

                          {dependencyFiles.length > 0 && (
                            <div className="mt-5">
                              <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Detected dependency files</p>
                              <div className="flex flex-wrap gap-2">
                                {dependencyFiles.map((file, index) => (
                                  <span key={index} className="inline-flex items-center gap-2 rounded-md border border-amber-400/10 bg-amber-400/[0.05] px-3 py-2 text-[10px] text-amber-300">
                                    <FileText size={12} />
                                    {typeof file === "string" ? file : file.path || file.name || JSON.stringify(file)}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {dependencyTechnologies.length > 0 && (
                            <div className="mt-5 border-t border-white/[0.06] pt-5">
                              <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Detected ecosystems</p>
                              <div className="flex flex-wrap gap-2">
                                {dependencyTechnologies.map((technology, index) => (
                                  <span key={index} className="rounded-md border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-[10px] text-slate-300">
                                    {typeof technology === "string" ? technology : technology.name || technology.technology || JSON.stringify(technology)}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </Panel>

                        <Panel className="mt-5 overflow-hidden">
                          <div className="flex flex-col gap-2 border-b border-white/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <h3 className="text-[13px] font-semibold text-white">Detected packages</h3>
                              <p className="mt-1 text-[10px] text-slate-500">Packages discovered from dependency manifests</p>
                            </div>
                            <span className="rounded-md border border-amber-400/15 bg-amber-400/[0.05] px-3 py-2 text-[9px] font-semibold text-amber-400">{dependencyItems.length} entries</span>
                          </div>

                          {dependencyItems.length === 0 ? (
                            <div className="px-5 py-12 text-center">
                              <Package size={26} className="mx-auto text-slate-500" />
                              <p className="mt-3 text-[12px] font-semibold text-white">No dependencies detected</p>
                              <p className="mt-1 text-[10px] text-slate-500">No supported package entries were found in the inspected dependency files.</p>
                            </div>
                          ) : (
                            <div className="divide-y divide-white/[0.05]">
                              {dependencyItems.map((dependency, index) => (
                                <div key={dependency.id ?? index} className="flex flex-col gap-3 p-4 transition hover:bg-white/[0.015] sm:flex-row sm:items-center sm:justify-between">
                                  <div className="flex min-w-0 items-center gap-3">
                                    <div className="rounded-lg border border-amber-400/10 bg-amber-400/[0.06] p-2 text-amber-400"><Package size={16} /></div>
                                    <div className="min-w-0">
                                      <p className="break-all text-[11px] font-semibold text-slate-200">{dependency.name}</p>
                                      <p className="mt-1 break-all text-[9px] text-slate-600">{dependency.source}</p>
                                    </div>
                                  </div>
                                  <div className="shrink-0">
                                    <span className="rounded-md border border-white/[0.07] bg-white/[0.03] px-3 py-1.5 text-[9px] font-medium text-slate-400">
                                      {dependency.version ? `Version: ${dependency.version}` : "Version unspecified"}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </Panel>

                        {dependencyErrors.length > 0 && (
                          <Panel className="mt-5 border-amber-400/15 p-5">
                            <div className="flex items-center gap-2 text-amber-400"><AlertTriangle size={16} /><h3 className="text-[12px] font-semibold">Analysis notices</h3></div>
                            <div className="mt-3 space-y-2">
                              {dependencyErrors.map((item, index) => (
                                <p key={index} className="text-[10px] leading-6 text-slate-400">{typeof item === "string" ? item : item.message || JSON.stringify(item)}</p>
                              ))}
                            </div>
                          </Panel>
                        )}

                        <div className="mt-5 flex gap-3 rounded-xl border border-white/[0.06] bg-[#171818] p-4">
                          <Info size={16} className="mt-0.5 shrink-0 text-amber-400" />
                          <p className="text-[10px] leading-6 text-slate-500">
                            Dependency analysis identifies packages from supported manifest files. It does not currently verify installed package versions, resolve transitive dependencies or establish whether a package is vulnerable.
                          </p>
                        </div>
                      </>
                    )}
                  </>
                )}
              </>
            )}

            {/* BUG DETECTION */}
            {activePage === "Bug Detection" && (
              <>
                <SectionHeading
                  eyebrow="Intelligent static bug detection"
                  title="Bug Detection"
                  description="Identify suspicious code patterns, potential defects and programming mistakes across your repository."
                  action={repository && (
                    <button onClick={handleBugAnalysis} disabled={bugLoading}
                      className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-3 text-[10px] font-bold text-[#17150f] transition hover:bg-amber-300 disabled:opacity-50">
                      {bugLoading ? <LoaderCircle size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                      {bugReport ? "Scan again" : "Detect bugs"}
                    </button>
                  )}
                />

                {!repository ? (
                  <EmptyState icon={Bug} title="Upload a repository first" description="Bug Detection needs an analyzed repository before it can inspect your source code."
                    action={<button onClick={() => changePage("Overview")} className="mt-5 rounded-lg bg-amber-400 px-4 py-2.5 text-[10px] font-bold text-[#17150f]">Upload repository</button>} />
                ) : (
                  <>
                    <Panel className="p-6">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg border border-amber-400/10 bg-amber-400/[0.08] p-3 text-amber-400"><Bug size={21} /></div>
                        <div>
                          <h3 className="text-[13px] font-semibold text-white">{repository.repository_name || repository.name || "Uploaded repository"}</h3>
                          <p className="mt-1 text-[10px] text-slate-500">Intelligent bug inspection workspace</p>
                        </div>
                      </div>
                      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <Metric label="Potential bugs" value={bugReport ? bugReport.total_bugs ?? bugItems.length : "-"} note="Detected code patterns" icon={Bug} accent="red" />
                        <Metric label="Files inspected" value={bugReport ? bugReport.analyzed_files ?? 0 : "-"} note="Source files inspected" icon={FileCode2} accent="blue" />
                        <Metric label="Analysis status" value={bugReport ? "Done" : "Ready"} note="Bug detection engine" icon={ShieldCheck} />
                      </div>
                    </Panel>

                    {bugLoading && (
                      <Panel className="mt-5 flex flex-col items-center px-6 py-16 text-center">
                        <LoaderCircle size={30} className="animate-spin text-amber-400" />
                        <h3 className="mt-5 text-[13px] font-semibold text-white">Inspecting repository for potential bugs</h3>
                        <p className="mt-2 max-w-sm text-[10px] leading-6 text-slate-500">Analyzing source files and checking for suspicious programming patterns.</p>
                      </Panel>
                    )}

                    {bugError && !bugLoading && (
                      <Panel className="mt-5 border-red-400/20 p-5">
                        <div className="flex items-start gap-3">
                          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-400" />
                          <div>
                            <h3 className="text-[12px] font-semibold text-red-300">Bug detection failed</h3>
                            <p className="mt-2 text-[10px] leading-6 text-slate-400">{bugError}</p>
                            <button onClick={handleBugAnalysis} className="mt-3 flex items-center gap-2 text-[10px] font-semibold text-amber-400"><RefreshCw size={12} /> Try again</button>
                          </div>
                        </div>
                      </Panel>
                    )}

                    {!bugReport && !bugLoading && !bugError && (
                      <Panel className="mt-5 flex flex-col items-center px-6 py-14 text-center">
                        <div className="rounded-xl border border-amber-400/10 bg-amber-400/[0.06] p-4 text-amber-400"><Bug size={25} /></div>
                        <h3 className="mt-5 text-[13px] font-semibold text-white">Ready to detect potential bugs?</h3>
                        <p className="mt-2 max-w-md text-[10px] leading-6 text-slate-500">DEVFLOW AI will inspect your repository for suspicious code patterns, unsafe constructs and potential programming mistakes.</p>
                        <button onClick={handleBugAnalysis} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-3 text-[10px] font-bold text-[#17150f]">
                          <Bug size={14} /> Start bug detection
                        </button>
                      </Panel>
                    )}

                    {bugReport && !bugLoading && (
                      <>
                        <Panel className="mt-5 p-6">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 size={17} className="text-amber-400" />
                            <h3 className="text-[13px] font-semibold text-white">Bug detection completed</h3>
                          </div>
                          <p className="mt-2 text-[10px] leading-6 text-slate-500">The static bug detection engine has finished inspecting the repository.</p>
                        </Panel>

                        <Panel className="mt-5 overflow-hidden">
                          <div className="border-b border-white/[0.06] p-5">
                            <h3 className="text-[13px] font-semibold text-white">Detected potential bugs</h3>
                            <p className="mt-1 text-[10px] text-slate-500">Review suspicious code patterns identified during inspection.</p>
                          </div>

                          {bugItems.length > 0 ? (
                            <div className="divide-y divide-white/[0.05]">
                              {bugItems.map((bug, index) => (
                                <div key={`${bug.file || "file"}-${bug.line ?? index}-${index}`} className="p-5 transition hover:bg-white/[0.015]">
                                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <Badge severity={bug.severity} />
                                        <span className="rounded bg-white/[0.04] px-2 py-1 text-[9px] text-slate-500">{bug.rule || "BUG_DETECTED"}</span>
                                      </div>
                                      <p className="mt-3 break-all text-[11px] font-medium text-slate-300">{bug.file || "Unknown file"}</p>
                                      <p className="mt-2 text-[11px] leading-6 text-slate-500">{bug.message || "Potential issue detected."}</p>
                                    </div>
                                    <div className="rounded-md border border-white/[0.04] bg-[#111111] px-3 py-2 text-right">
                                      <p className="text-[8px] uppercase tracking-wider text-slate-600">Line</p>
                                      <p className="mt-1 text-[12px] font-semibold text-slate-300">{bug.line ?? "-"}</p>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="px-5 py-12 text-center">
                              <CheckCircle2 size={27} className="mx-auto text-amber-400" />
                              <p className="mt-3 text-[12px] font-semibold text-white">No potential bugs detected</p>
                              <p className="mt-1 text-[10px] text-slate-500">No suspicious patterns were identified by the current detection rules.</p>
                            </div>
                          )}
                        </Panel>

                        {bugErrors.length > 0 && (
                          <Panel className="mt-5 border-amber-400/15 p-5">
                            <div className="flex items-center gap-2 text-amber-400">
                              <AlertTriangle size={16} />
                              <h3 className="text-[12px] font-semibold">Analysis notices</h3>
                            </div>
                            <div className="mt-3 space-y-2">
                              {bugErrors.map((item, index) => (
                                <p key={index} className="text-[10px] leading-6 text-slate-400">
                                  {typeof item === "string" ? item : item.message || JSON.stringify(item)}
                                </p>
                              ))}
                            </div>
                          </Panel>
                        )}

                        <div className="mt-5 flex gap-3 rounded-xl border border-white/[0.06] bg-[#171818] p-4">
                          <Info size={16} className="mt-0.5 shrink-0 text-amber-400" />
                          <p className="text-[10px] leading-6 text-slate-500">
                            Bug detection uses static heuristic rules to identify suspicious patterns. These findings are indicators for developer review, not proof of runtime defects.
                          </p>
                        </div>
                      </>
                    )}
                  </>
                )}
              </>
            )}

            {/* SECURITY ANALYSIS */}
            {activePage === "Security Analysis" && (
              <>
                <SectionHeading
                  eyebrow="Repository security intelligence"
                  title="Security Analysis"
                  description="Inspect your repository for potentially unsafe code patterns, exposed credentials and security weaknesses."
                  action={repository && (
                    <button
                      onClick={handleSecurityAnalysis}
                      disabled={securityLoading}
                      className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-3 text-[10px] font-bold text-[#17150f] transition hover:bg-amber-300 disabled:opacity-50"
                    >
                      {securityLoading ? <LoaderCircle size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                      {securityReport ? "Scan again" : "Scan for vulnerabilities"}
                    </button>
                  )}
                />

                {!repository ? (
                  <EmptyState
                    icon={ShieldCheck}
                    title="Upload a repository first"
                    description="Security Analysis needs an analyzed repository before it can inspect source files for potential vulnerabilities."
                    action={
                      <button onClick={() => changePage("Overview")} className="mt-5 rounded-lg bg-amber-400 px-4 py-2.5 text-[10px] font-bold text-[#17150f]">
                        Upload repository
                      </button>
                    }
                  />
                ) : (
                  <>
                    <Panel className="p-6">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg border border-amber-400/10 bg-amber-400/[0.08] p-3 text-amber-400">
                          <ShieldCheck size={21} />
                        </div>
                        <div>
                          <h3 className="text-[13px] font-semibold text-white">
                            {repository.repository_name || repository.name || "Uploaded repository"}
                          </h3>
                          <p className="mt-1 text-[10px] text-slate-500">Repository security inspection workspace</p>
                        </div>
                      </div>

                      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <Metric label="Vulnerabilities" value={securityReport ? securityReport.total_vulnerabilities ?? securityItems.length : "-"} note="Potential security findings" icon={ShieldAlert} accent="red" />
                        <Metric label="Files inspected" value={securityReport ? securityReport.analyzed_files ?? 0 : "-"} note="Source files inspected" icon={FileCode2} accent="blue" />
                        <Metric label="Analysis status" value={securityReport ? "Done" : "Ready"} note="Security inspection engine" icon={Lock} />
                      </div>
                    </Panel>

                    {securityReport && !securityLoading && (
                      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <Metric label="Critical / High" value={securityCritical} note="Prioritize these findings" icon={AlertCircle} accent="red" />
                        <Metric label="Warning / Medium" value={securityWarning} note="Review recommended" icon={AlertTriangle} accent="amber" />
                        <Metric label="Info / Low" value={securityInfo} note="Additional observations" icon={Info} accent="blue" />
                      </div>
                    )}

                    {securityLoading && (
                      <Panel className="mt-5 flex flex-col items-center px-6 py-16 text-center">
                        <LoaderCircle size={30} className="animate-spin text-amber-400" />
                        <h3 className="mt-5 text-[13px] font-semibold text-white">Inspecting repository security</h3>
                        <p className="mt-2 max-w-sm text-[10px] leading-6 text-slate-500">
                          Checking source files for potentially unsafe functions, exposed credentials and suspicious security patterns.
                        </p>
                      </Panel>
                    )}

                    {securityError && !securityLoading && (
                      <Panel className="mt-5 border-red-400/20 p-5">
                        <div className="flex items-start gap-3">
                          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-400" />
                          <div>
                            <h3 className="text-[12px] font-semibold text-red-300">Security analysis failed</h3>
                            <p className="mt-2 text-[10px] leading-6 text-slate-400">{securityError}</p>
                            <button onClick={handleSecurityAnalysis} className="mt-3 flex items-center gap-2 text-[10px] font-semibold text-amber-400">
                              <RefreshCw size={12} /> Try again
                            </button>
                          </div>
                        </div>
                      </Panel>
                    )}

                    {!securityReport && !securityLoading && !securityError && (
                      <Panel className="mt-5 flex flex-col items-center px-6 py-14 text-center">
                        <div className="rounded-xl border border-amber-400/10 bg-amber-400/[0.06] p-4 text-amber-400">
                          <ShieldCheck size={25} />
                        </div>
                        <h3 className="mt-5 text-[13px] font-semibold text-white">Ready to inspect repository security?</h3>
                        <p className="mt-2 max-w-md text-[10px] leading-6 text-slate-500">
                          DEVFLOW AI will inspect your repository for potentially unsafe functions, hardcoded credentials, insecure configurations and other suspicious code patterns.
                        </p>
                        <button onClick={handleSecurityAnalysis} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-3 text-[10px] font-bold text-[#17150f]">
                          <ShieldCheck size={14} /> Start security analysis
                        </button>
                      </Panel>
                    )}

                    {securityReport && !securityLoading && (
                      <>
                        <Panel className="mt-5 p-6">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 size={17} className="text-amber-400" />
                            <h3 className="text-[13px] font-semibold text-white">Security analysis completed</h3>
                          </div>
                          <p className="mt-2 text-[10px] leading-6 text-slate-500">The security analyzer has finished inspecting the repository.</p>
                        </Panel>

                        <Panel className="mt-5 overflow-hidden">
                          <div className="border-b border-white/[0.06] p-5">
                            <h3 className="text-[13px] font-semibold text-white">Detected security findings</h3>
                            <p className="mt-1 text-[10px] text-slate-500">Review potential vulnerabilities identified by static security checks.</p>
                          </div>

                          {securityItems.length > 0 ? (
                            <div className="divide-y divide-white/[0.05]">
                              {securityItems.map((item, index) => (
                                <div key={`${item.file || "file"}-${item.line ?? index}-${index}`} className="p-5 transition hover:bg-white/[0.015]">
                                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <Badge severity={item.severity} />
                                        <span className="rounded bg-white/[0.04] px-2 py-1 text-[9px] text-slate-500">{item.rule || item.type || "SECURITY_FINDING"}</span>
                                      </div>
                                      <p className="mt-3 break-all text-[11px] font-medium text-slate-300">{item.file || item.path || "Unknown file"}</p>
                                      <p className="mt-2 text-[11px] leading-6 text-slate-500">{item.message || item.description || "Potential security issue detected."}</p>
                                    </div>
                                    <div className="rounded-md border border-white/[0.04] bg-[#111111] px-3 py-2 text-right">
                                      <p className="text-[8px] uppercase tracking-wider text-slate-600">Line</p>
                                      <p className="mt-1 text-[12px] font-semibold text-slate-300">{item.line ?? "-"}</p>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="px-5 py-12 text-center">
                              <CheckCircle2 size={27} className="mx-auto text-amber-400" />
                              <p className="mt-3 text-[12px] font-semibold text-white">No potential vulnerabilities detected</p>
                              <p className="mt-1 text-[10px] text-slate-500">The current security rules did not identify any suspicious patterns.</p>
                            </div>
                          )}
                        </Panel>

                        {securityErrors.length > 0 && (
                          <Panel className="mt-5 border-amber-400/15 p-5">
                            <div className="flex items-center gap-2 text-amber-400">
                              <AlertTriangle size={16} />
                              <h3 className="text-[12px] font-semibold">Analysis notices</h3>
                            </div>
                            <div className="mt-3 space-y-2">
                              {securityErrors.map((item, index) => (
                                <p key={index} className="text-[10px] leading-6 text-slate-400">
                                  {typeof item === "string" ? item : item.message || JSON.stringify(item)}
                                </p>
                              ))}
                            </div>
                          </Panel>
                        )}

                        <div className="mt-5 flex gap-3 rounded-xl border border-white/[0.06] bg-[#171818] p-4">
                          <Info size={16} className="mt-0.5 shrink-0 text-amber-400" />
                          <p className="text-[10px] leading-6 text-slate-500">
                            Security analysis uses static heuristic checks to identify potentially unsafe code patterns, such as eval/exec usage, unsafe deserialization, shell execution, SQL injection indicators, insecure TLS settings and hardcoded credentials. Findings require manual review and are not proof of an exploitable vulnerability. This scan does not replace a professional security audit or dynamic testing.
                          </p>
                        </div>
                      </>
                    )}
                  </>
                )}
              </>
            )}

            {/* DEVELOPER AI CHAT */}
            {activePage === "Developer AI Chat" && (
              <>
                <SectionHeading
                  eyebrow="Gemini-powered developer assistant"
                  title="Developer AI Chat"
                  description="Ask questions about your uploaded repository, understand code, explore architecture and get development guidance."
                  action={
                    <button
                      onClick={clearChat}
                      disabled={chatLoading || chatMessages.length === 0}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-[10px] font-semibold text-slate-400 transition hover:border-red-400/20 hover:text-red-300 disabled:opacity-40"
                    >
                      <Trash2 size={13} /> Clear conversation
                    </button>
                  }
                />

                {!repository ? (
                  <EmptyState
                    icon={MessageCircle}
                    title="Upload a repository first"
                    description="Developer AI Chat needs an analyzed repository. Upload your project ZIP from Overview to start asking questions about your codebase."
                    action={
                      <button onClick={() => changePage("Overview")} className="mt-5 rounded-lg bg-amber-400 px-4 py-2.5 text-[10px] font-bold text-[#17150f]">
                        Upload repository
                      </button>
                    }
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_300px]">

                    {/* CHAT WINDOW */}
                    <Panel className="flex min-h-[650px] flex-col overflow-hidden">
                      <div className="flex items-center gap-3 border-b border-white/[0.06] p-5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/15 bg-amber-400/[0.08] text-amber-400">
                          <Bot size={20} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-[12px] font-semibold text-white">DEVFLOW AI Assistant</h3>
                          <p className="mt-1 text-[9px] text-slate-500">
                            <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-400" />
                            Connected to your repository
                          </p>
                        </div>
                        <span className="rounded-md border border-amber-400/15 bg-amber-400/[0.05] px-3 py-1.5 text-[9px] font-semibold text-amber-400">
                          Gemini AI
                        </span>
                      </div>

                      {/* MESSAGES */}
                      <div className="flex-1 space-y-5 overflow-y-auto p-5">
                        {chatMessages.length === 0 && (
                          <div className="flex min-h-[390px] flex-col items-center justify-center text-center">
                            <div className="rounded-2xl border border-amber-400/10 bg-amber-400/[0.06] p-5 text-amber-400">
                              <MessageCircle size={30} />
                            </div>
                            <h3 className="mt-5 text-[15px] font-semibold text-white">How can I help you today?</h3>
                            <p className="mt-2 max-w-sm text-[10px] leading-6 text-slate-500">
                              Ask me anything about your uploaded repository. I can help you understand code, architecture, dependencies and potential improvements.
                            </p>

                            <div className="mt-7 grid w-full max-w-lg grid-cols-1 gap-2 sm:grid-cols-2">
                              {[
                                "Explain this project architecture",
                                "What does this project do?",
                                "Which files are most important?",
                                "How can I improve code quality?"
                              ].map((prompt, index) => (
                                <button
                                  key={index}
                                  disabled={chatLoading}
                                  onClick={() => handleDeveloperChat(prompt)}
                                  className="rounded-lg border border-white/[0.07] bg-[#111111] p-3 text-left text-[10px] text-slate-400 transition hover:border-amber-400/25 hover:bg-amber-400/[0.04] hover:text-amber-300 disabled:opacity-50"
                                >
                                  <Sparkles size={13} className="mb-2 text-amber-400" />
                                  {prompt}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {chatMessages.map((message, index) => {
                          const isUser = message.role === "user";

                          return (
                            <div key={index} className={`flex items-start gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
                              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isUser ? "bg-sky-400/[0.08] text-sky-400" : "bg-amber-400/[0.08] text-amber-400"}`}>
                                {isUser ? <User size={16} /> : <Bot size={16} />}
                              </div>

                              <div className={`max-w-[85%] rounded-xl border p-4 ${isUser ? "border-sky-400/10 bg-sky-400/[0.05]" : "border-white/[0.06] bg-[#111111]"}`}>
                                <p className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                                  {isUser ? "You" : "DEVFLOW AI"}
                                </p>
                                <div className="whitespace-pre-wrap break-words text-[11px] leading-7 text-slate-300">
                                  {message.content}
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {chatLoading && (
                          <div className="flex items-start gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400/[0.08] text-amber-400">
                              <Bot size={16} />
                            </div>
                            <div className="rounded-xl border border-white/[0.06] bg-[#111111] p-4">
                              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                                <LoaderCircle size={14} className="animate-spin text-amber-400" />
                                Gemini is thinking...
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* ERROR */}
                      {chatError && (
                        <div className="mx-5 mb-3 flex items-start gap-3 rounded-lg border border-red-400/20 bg-red-400/[0.05] p-3">
                          <AlertCircle size={15} className="mt-0.5 shrink-0 text-red-400" />
                          <p className="text-[10px] leading-5 text-red-300">{chatError}</p>
                        </div>
                      )}

                      {/* INPUT */}
                      <form
                        onSubmit={event => {
                          event.preventDefault();
                          handleDeveloperChat();
                        }}
                        className="border-t border-white/[0.06] bg-[#111111] p-4"
                      >
                        <div className="flex items-end gap-3 rounded-xl border border-white/[0.08] bg-[#171818] p-2 transition focus-within:border-amber-400/30">
                          <textarea
                            value={chatInput}
                            onChange={event => setChatInput(event.target.value)}
                            onKeyDown={event => {
                              if (event.key === "Enter" && !event.shiftKey) {
                                event.preventDefault();
                                handleDeveloperChat();
                              }
                            }}
                            placeholder="Ask something about your repository..."
                            rows={2}
                            disabled={chatLoading}
                            className="max-h-32 min-h-[48px] flex-1 resize-none bg-transparent px-3 py-2 text-[11px] leading-6 text-slate-200 outline-none placeholder:text-slate-600 disabled:opacity-50"
                          />
                          <button
                            type="submit"
                            disabled={chatLoading || !chatInput.trim()}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-400 text-[#17150f] transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label="Send message"
                          >
                            {chatLoading ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}
                          </button>
                        </div>
                        <p className="mt-2 px-1 text-[9px] text-slate-600">
                          Enter to send · Shift + Enter for a new line
                        </p>
                      </form>
                    </Panel>

                    {/* CHAT SIDEBAR */}
                    <div className="space-y-5">
                      <Panel className="p-5">
                        <div className="flex items-center gap-2">
                          <FolderGit2 size={16} className="text-amber-400" />
                          <h3 className="text-[12px] font-semibold text-white">Active repository</h3>
                        </div>
                        <p className="mt-4 break-all text-[12px] font-semibold text-slate-200">
                          {repository.repository_name || repository.name || "Uploaded repository"}
                        </p>
                        <div className="mt-4 space-y-3 border-t border-white/[0.06] pt-4">
                          <div className="flex justify-between text-[10px]">
                            <span className="text-slate-500">Files</span>
                            <span className="text-slate-300">{repository.total_files ?? files.length}</span>
                          </div>
                          <div className="flex justify-between text-[10px]">
                            <span className="text-slate-500">Languages</span>
                            <span className="text-slate-300">{Object.keys(languages).length}</span>
                          </div>
                          <div className="flex justify-between text-[10px]">
                            <span className="text-slate-500">Messages</span>
                            <span className="text-amber-400">{chatMessages.length}</span>
                          </div>
                        </div>
                      </Panel>

                      <Panel className="p-5">
                        <div className="flex items-center gap-2">
                          <Sparkles size={16} className="text-amber-400" />
                          <h3 className="text-[12px] font-semibold text-white">What can I ask?</h3>
                        </div>
                        <div className="mt-4 space-y-3">
                          {[
                            "Explain the main workflow",
                            "Find important project files",
                            "Explain the technology stack",
                            "Suggest improvements",
                            "Explain how modules connect",
                            "Help me debug my code"
                          ].map((question, index) => (
                            <button
                              key={index}
                              disabled={chatLoading}
                              onClick={() => handleDeveloperChat(question)}
                              className="flex w-full items-center gap-2 text-left text-[10px] leading-5 text-slate-500 transition hover:text-amber-300 disabled:opacity-50"
                            >
                              <ChevronRight size={12} className="shrink-0 text-amber-400" />
                              {question}
                            </button>
                          ))}
                        </div>
                      </Panel>

                      <Panel className="p-5">
                        <div className="flex items-center gap-2 text-amber-300">
                          <ShieldCheck size={15} />
                          <h3 className="text-[11px] font-semibold">Repository-aware AI</h3>
                        </div>
                        <p className="mt-3 text-[10px] leading-6 text-slate-500">
                          Responses are generated using repository context collected by DEVFLOW AI. Always review generated suggestions before applying code changes.
                        </p>
                      </Panel>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* SETTINGS */}
            {activePage === "Settings" && (
              <>
                <SectionHeading eyebrow="Workspace preferences" title="Settings" description="Application information and current environment configuration." />
                <Panel className="max-w-3xl p-6">
                  <div className="flex items-center gap-3 border-b border-white/[0.06] pb-5">
                    <div className="rounded-lg border border-amber-400/10 bg-amber-400/[0.08] p-3 text-amber-400"><Settings size={19} /></div>
                    <div>
                      <h3 className="text-[13px] font-semibold text-white">Workspace configuration</h3>
                      <p className="mt-1 text-[10px] text-slate-500">Application environment details</p>
                    </div>
                  </div>
                  <div className="mt-2 divide-y divide-white/[0.05]">
                    {[
                      ["Application", "DEVFLOW AI"],
                      ["Version", "1.0.0"],
                      ["Frontend", "React + Vite + Tailwind CSS"],
                      ["Backend", "Python + FastAPI"],
                      ["API endpoint", API_URL],
                      ["Upload limit", "50 MB"],
                      ["AI engine", "Gemini AI"],
                      ["Analysis engine", "Static Code Analyzer"]
                    ].map(([label, value]) => (
                      <div key={label} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <span className="text-[10px] text-slate-500">{label}</span>
                        <span className="break-all text-[10px] font-medium text-slate-300">{value}</span>
                      </div>
                    ))}
                  </div>
                </Panel>
              </>
            )}

            {/* FOOTER */}
            <footer className="mt-10 flex flex-col justify-between gap-3 border-t border-white/[0.06] py-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-[9px] text-slate-600">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                DEVFLOW AI · Developer Intelligence Workspace
              </div>
              <span className="text-[9px] text-slate-700">Built for better software engineering.</span>
            </footer>
            {toast && (
              <div className="fixed bottom-6 right-6 z-[130] flex items-center gap-3 rounded-xl border border-amber-400/15 bg-[#171717] px-4 py-3 shadow-[0_16px_50px_rgba(0,0,0,0.45)]">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400/[0.09] text-amber-400">
                  <CheckCheck size={14} />
                </span>
                <p className="text-[10px] font-semibold text-slate-200">{toast}</p>
              </div>
            )}

          </section>

          {commandOpen && (
            <div
              className="fixed inset-0 z-[110] flex items-start justify-center bg-black/75 px-4 pt-[12vh] backdrop-blur-md"
              onMouseDown={event => {
                if (event.target === event.currentTarget) setCommandOpen(false);
              }}
            >
              <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-amber-400/15 bg-[#151515] shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
                <div className="flex items-center gap-3 border-b border-white/[0.07] px-5">
                  <Search size={17} className="shrink-0 text-amber-400" />
                  <input
                    autoFocus
                    value={commandSearch}
                    onChange={event => setCommandSearch(event.target.value)}
                    placeholder="Search pages and workspace actions..."
                    className="h-14 flex-1 bg-transparent text-[12px] text-slate-200 outline-none placeholder:text-slate-600"
                  />
                  <button
                    onClick={() => setCommandOpen(false)}
                    className="rounded-md border border-white/[0.07] px-2 py-1 text-[8px] text-slate-600"
                  >
                    ESC
                  </button>
                </div>

                <div className="max-h-[420px] overflow-y-auto p-2">
                  <p className="px-3 pb-2 pt-2 text-[9px] font-semibold uppercase tracking-[1.8px] text-slate-600">Workspace</p>
                  {navigation
                    .filter(item => item.name.toLowerCase().includes(commandSearch.trim().toLowerCase()))
                    .map(item => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.name}
                          onClick={() => {
                            changePage(item.name);
                            setCommandSearch("");
                            setCommandOpen(false);
                          }}
                          className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-amber-400/[0.07]"
                        >
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.025] text-slate-400 group-hover:border-amber-400/15 group-hover:text-amber-400">
                            <Icon size={16} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-semibold text-slate-200">{item.name}</p>
                            <p className="mt-1 text-[9px] text-slate-600">Open workspace page</p>
                          </div>
                          <ChevronRight size={14} className="text-slate-700 group-hover:text-amber-400" />
                        </button>
                      );
                    })}
                  {navigation.filter(item => item.name.toLowerCase().includes(commandSearch.trim().toLowerCase())).length === 0 && (
                    <div className="py-12 text-center">
                      <Search size={20} className="mx-auto text-slate-700" />
                      <p className="mt-3 text-[11px] text-slate-500">No workspace pages found</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* GEMINI CODE EXPLANATION MODAL */}
          {selectedIssue && (
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
              onMouseDown={event => {
                if (event.target === event.currentTarget && !aiLoading) closeAIExplanation();
              }}
            >
              <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-amber-400/15 bg-[#151515] shadow-2xl">
                <div className="flex items-center justify-between gap-4 border-b border-white/[0.07] px-6 py-5">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-amber-400/[0.09] p-2.5 text-amber-400"><Sparkles size={18} /></div>
                    <div>
                      <p className="text-[9px] font-semibold uppercase tracking-[2px] text-amber-400">Gemini Intelligence</p>
                      <h2 className="mt-1 text-[14px] font-semibold text-white">AI code explanation</h2>
                      <p className="mt-1 text-[9px] text-slate-600">{selectedIssue.file} · Line {selectedIssue.line ?? "-"}</p>
                    </div>
                  </div>
                  <button disabled={aiLoading} onClick={closeAIExplanation} className="rounded-lg p-2 text-slate-500 transition hover:bg-white/[0.05] hover:text-white disabled:opacity-40" aria-label="Close explanation">
                    <X size={18} />
                  </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto p-6">
                  <div className="rounded-lg border border-white/[0.06] bg-[#111111] p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge severity={selectedIssue.severity} />
                      <span className="text-[9px] text-slate-500">{selectedIssue.rule}</span>
                    </div>
                    <p className="mt-3 text-[11px] leading-6 text-slate-400">{selectedIssue.message}</p>
                  </div>

                  {aiLoading && (
                    <div className="flex min-h-[210px] flex-col items-center justify-center text-center">
                      <LoaderCircle size={27} className="animate-spin text-amber-400" />
                      <h3 className="mt-5 text-[12px] font-semibold text-white">Gemini is analyzing your finding</h3>
                      <p className="mt-2 text-[10px] text-slate-500">Preparing an explanation and recommendations...</p>
                    </div>
                  )}

                  {!aiLoading && aiError && (
                    <div className="mt-5 rounded-lg border border-red-400/20 bg-red-400/[0.05] p-4">
                      <div className="flex gap-3">
                        <AlertCircle size={17} className="shrink-0 text-red-400" />
                        <div>
                          <p className="text-[11px] font-semibold text-red-300">Explanation failed</p>
                          <p className="mt-2 text-[10px] leading-6 text-red-200/80">{aiError}</p>
                          <button onClick={() => handleExplainWithAI(selectedIssue)} className="mt-3 flex items-center gap-2 text-[10px] font-semibold text-red-300 hover:text-white"><RefreshCw size={12} /> Try again</button>
                        </div>
                      </div>
                    </div>
                  )}

                  {!aiLoading && !aiError && aiExplanation && (
                    <div className="mt-5 rounded-lg border border-amber-400/10 bg-[#111111] p-5">
                      <div className="mb-4 flex items-center gap-2 text-amber-400">
                        <CheckCircle2 size={15} />
                        <span className="text-[10px] font-semibold">Explanation generated</span>
                      </div>
                      <div className="whitespace-pre-wrap break-words text-[11px] leading-7 text-slate-300">{aiExplanation}</div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-white/[0.06] px-6 py-4">
                  <span className="text-[9px] text-slate-600">Powered by Gemini</span>
                  <button disabled={aiLoading} onClick={closeAIExplanation} className="rounded-md bg-amber-400 px-4 py-2 text-[10px] font-bold text-[#17150f] transition hover:bg-amber-300 disabled:opacity-40">Close</button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;