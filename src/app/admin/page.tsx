"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { QRCodeCanvas } from "qrcode.react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  FileSpreadsheet,
  HelpCircle,
  Image as ImageIcon,
  Loader2,
  Lock,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  Users,
  X,
} from "lucide-react";
import type { AppSettings, QuizQuestion, QuizSubmission } from "@/lib/types";

type Tab = "participants" | "raffle" | "questions" | "settings" | "qr";

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);

  const [tab, setTab] = useState<Tab>("participants");
  const [submissions, setSubmissions] = useState<QuizSubmission[]>([]);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    conference_name: "Qena Pediatrics Conference",
    conference_topic: "",
    conference_logo: "",
  });
  const [status, setStatus] = useState({
    supabaseConfigured: false,
    sheetsConfigured: false,
  });

  // Participants search & conference filter
  const [search, setSearch] = useState("");
  const [conferenceFilter, setConferenceFilter] = useState("ALL");

  // Reset database modal
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetScope, setResetScope] = useState<"current" | "all">("all");
  const [resetConfirmText, setResetConfirmText] = useState("");
  const [resetting, setResetting] = useState(false);

  // Settings save & Google Sheets test
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [testingSheets, setTestingSheets] = useState(false);
  const [sheetsTestResult, setSheetsTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Raffle draw state
  const [isDrawing, setIsDrawing] = useState(false);
  const [rollingName, setRollingName] = useState<string>("");
  const [winner, setWinner] = useState<QuizSubmission | null>(null);
  const [onlyNonWinners, setOnlyNonWinners] = useState(true);

  // Question modal state
  const [editingQuestion, setEditingQuestion] =
    useState<Partial<QuizQuestion> | null>(null);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [questionError, setQuestionError] = useState("");
  const [aiCorrectAnswer, setAiCorrectAnswer] = useState("");
  const [generatingOptions, setGeneratingOptions] = useState(false);

  // QR state
  const [siteUrl, setSiteUrl] = useState("");
  const qrRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setSiteUrl(window.location.origin);
    }
  }, []);

  const fetchAll = useCallback(async (pwd: string) => {
    setLoading(true);
    try {
      const [subRes, qRes, sRes] = await Promise.all([
        fetch("/api/admin/submissions", {
          headers: { "x-admin-password": pwd },
        }),
        fetch("/api/admin/questions", {
          headers: { "x-admin-password": pwd },
        }),
        fetch("/api/admin/settings", {
          headers: { "x-admin-password": pwd },
        }),
      ]);

      if (subRes.status === 401 || qRes.status === 401 || sRes.status === 401) {
        setAuthError("Incorrect admin password.");
        setAuthed(false);
        return false;
      }

      const subData = await subRes.json();
      const qData = await qRes.json();
      const sData = await sRes.json();

      setSubmissions(subData.submissions || []);
      setStatus({
        supabaseConfigured: Boolean(subData.supabaseConfigured),
        sheetsConfigured: Boolean(subData.sheetsConfigured),
      });
      setQuestions(qData.questions || []);
      if (sData.conference_name) {
        setSettings({
          conference_name: sData.conference_name,
          conference_topic: sData.conference_topic || "",
          conference_logo: sData.conference_logo || "",
        });
      }
      setAuthed(true);
      setAuthError("");
      return true;
    } catch {
      setAuthError("Failed to connect to server.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchAll(password);
  };

  const uniqueConferences = Array.from(
    new Set(
      submissions
        .map((s) => s.conference_name)
        .filter((name) => Boolean(name && name.trim()))
    )
  );

  const filteredSubmissions = submissions.filter((s) => {
    if (
      conferenceFilter !== "ALL" &&
      (s.conference_name || "") !== conferenceFilter
    ) {
      return false;
    }
    const q = search.toLowerCase();
    return (
      s.doctor_name.toLowerCase().includes(q) ||
      s.phone.toLowerCase().includes(q) ||
      s.raffle_code.toLowerCase().includes(q) ||
      (s.conference_name || "").toLowerCase().includes(q) ||
      (s.clinic_address || "").toLowerCase().includes(q) ||
      (s.hospital_address || "").toLowerCase().includes(q)
    );
  });

  const handleExportCSV = () => {
    const headers = [
      "Conference Name",
      "Raffle Code",
      "Doctor Name",
      "Phone",
      "Clinic Address",
      "Hospital Address",
      "Score",
      "Total Questions",
      "Winner",
      "Submitted At",
    ];
    const rows = filteredSubmissions.map((s) => [
      `"${(s.conference_name || "").replace(/"/g, '""')}"`,
      s.raffle_code,
      `"${(s.doctor_name || "").replace(/"/g, '""')}"`,
      `"${s.phone}"`,
      `"${(s.clinic_address || "").replace(/"/g, '""')}"`,
      `"${(s.hospital_address || "").replace(/"/g, '""')}"`,
      s.score,
      s.total_questions,
      s.is_winner ? "YES" : "NO",
      s.created_at,
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hfl-quiz-participants-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteSubmission = async (id: string) => {
    if (!confirm("Delete this participant entry?")) return;
    await fetch(`/api/admin/submissions?id=${id}`, {
      method: "DELETE",
      headers: { "x-admin-password": password },
    });
    setSubmissions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleResetDatabase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetConfirmText.trim().toUpperCase() !== "RESET") return;

    setResetting(true);
    try {
      const res = await fetch("/api/admin/reset", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": password,
        },
        body: JSON.stringify({
          conference_name:
            resetScope === "current" ? settings.conference_name : "",
        }),
      });
      if (res.ok) {
        setShowResetModal(false);
        setResetConfirmText("");
        setWinner(null);
        await fetchAll(password);
      } else {
        const data = await res.json();
        alert(data.error || "Failed to reset database.");
      }
    } finally {
      setResetting(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsFeedback(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": password,
        },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) {
        setSettingsFeedback({
          type: "err",
          text: data.error || "Could not save settings.",
        });
      } else {
        setSettings({
          conference_name: data.conference_name,
          conference_topic: data.conference_topic || "",
          conference_logo: data.conference_logo || "",
        });
        setSettingsFeedback({
          type: "ok",
          text: "Conference settings saved! The quiz page is now updated.",
        });
      }
    } catch {
      setSettingsFeedback({
        type: "err",
        text: "Network error while saving settings.",
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 280;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/png");
        setSettings((prev) => ({ ...prev, conference_logo: compressed }));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleTestSheets = async () => {
    setTestingSheets(true);
    setSheetsTestResult(null);
    try {
      const res = await fetch("/api/admin/test-sheets", {
        method: "POST",
        headers: { "x-admin-password": password },
      });
      const data = await res.json();
      setSheetsTestResult({
        ok: Boolean(data.ok),
        message: data.message || "Unknown response",
      });
    } catch {
      setSheetsTestResult({
        ok: false,
        message: "Network error testing Google Sheets.",
      });
    } finally {
      setTestingSheets(false);
    }
  };

  const handleStartRaffle = () => {
    const pool = onlyNonWinners
      ? filteredSubmissions.filter((s) => !s.is_winner)
      : filteredSubmissions;

    if (pool.length === 0) {
      alert("No eligible participants available for the draw.");
      return;
    }

    setIsDrawing(true);
    setWinner(null);

    let ticks = 0;
    const maxTicks = 28;
    const interval = setInterval(async () => {
      const randomCandidate = pool[Math.floor(Math.random() * pool.length)];
      setRollingName(
        `Dr. ${randomCandidate.doctor_name} (${randomCandidate.raffle_code})`
      );
      ticks += 1;

      if (ticks >= maxTicks) {
        clearInterval(interval);
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        setWinner(chosen);
        setIsDrawing(false);

        confetti({
          particleCount: 140,
          spread: 90,
          origin: { y: 0.55 },
          colors: ["#1d6fb8", "#1d7d3a", "#fbbf24", "#166f7b"],
        });

        try {
          await fetch("/api/admin/submissions", {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              "x-admin-password": password,
            },
            body: JSON.stringify({ id: chosen.id, is_winner: true }),
          });
          setSubmissions((prev) =>
            prev.map((s) =>
              s.id === chosen.id ? { ...s, is_winner: true } : s
            )
          );
        } catch (err) {
          console.error("Failed to mark winner", err);
        }
      }
    }, 90);
  };

  const openNewQuestionModal = () => {
    setQuestionError("");
    setAiCorrectAnswer("");
    setEditingQuestion({
      product_name: "",
      question: "",
      options: ["", "", "", ""],
      correct_index: 0,
      explanation: "",
      sort_order: questions.length + 1,
      is_active: true,
    });
  };

  const handleGenerateOptions = async () => {
    if (!editingQuestion) return;
    if (!editingQuestion.question?.trim() || !aiCorrectAnswer.trim()) {
      setQuestionError(
        "Please enter both the Question Text and the Correct Answer above before generating."
      );
      return;
    }

    setGeneratingOptions(true);
    setQuestionError("");
    try {
      const res = await fetch("/api/admin/generate-options", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": password,
        },
        body: JSON.stringify({
          product_name: editingQuestion.product_name,
          question: editingQuestion.question,
          correct_answer: aiCorrectAnswer,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuestionError(data.error || "Failed to generate options.");
        return;
      }

      setEditingQuestion((prev) =>
        prev
          ? {
              ...prev,
              options: data.options,
              correct_index: data.correct_index,
              explanation: data.explanation || prev.explanation,
            }
          : null
      );
    } catch {
      setQuestionError("Network error calling Gemini API.");
    } finally {
      setGeneratingOptions(false);
    }
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion) return;

    setSavingQuestion(true);
    setQuestionError("");
    const isUpdate = Boolean(editingQuestion.id);

    try {
      const res = await fetch("/api/admin/questions", {
        method: isUpdate ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-password": password,
        },
        body: JSON.stringify(editingQuestion),
      });
      const data = await res.json();

      if (!res.ok) {
        setQuestionError(data.error || "Failed to save question.");
        setSavingQuestion(false);
        return;
      }

      setEditingQuestion(null);
      await fetchAll(password);
    } catch {
      setQuestionError("Network error while saving question.");
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!confirm("Delete this question permanently?")) return;
    const res = await fetch(`/api/admin/questions?id=${id}`, {
      method: "DELETE",
      headers: { "x-admin-password": password },
    });
    if (res.ok) {
      setQuestions((prev) => prev.filter((q) => q.id !== id));
    } else {
      const data = await res.json();
      alert(data.error || "Could not delete question.");
    }
  };

  const handleDownloadQR = () => {
    const canvas = qrRef.current?.querySelector("canvas");
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "hfl-quiz-qr.png";
    a.click();
  };

  if (!authed) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl border border-slate-100 p-6 sm:p-7 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="HFL Logo"
            className="w-16 h-16 mx-auto mb-3 rounded-xl object-contain"
          />
          <h1 className="text-xl font-extrabold text-slate-900">
            Booth Admin Panel
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Health For Life Pharmaceutical
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4 text-left">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Admin Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#1d6fb8]/30 focus:border-[#1d6fb8]"
                />
              </div>
            </div>

            {authError && (
              <p className="text-xs text-red-600 font-medium">{authError}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#1d6fb8] to-[#1d7d3a] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Sign In</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-3.5 py-5 sm:px-8 sm:py-6 max-w-6xl mx-auto">
      {/* Top Bar */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-4 sm:p-5 rounded-3xl shadow-sm border border-slate-100 mb-5">
        <div className="flex items-center gap-3 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="HFL Logo"
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl object-contain shrink-0"
          />
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
              Health For Life — Admin
            </h1>
            <p className="text-xs text-[#1d6fb8] font-semibold truncate">
              Active: {settings.conference_name}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  status.supabaseConfigured
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-amber-50 text-amber-700 border border-amber-200"
                }`}
              >
                <Database className="w-3 h-3" />
                Supabase: {status.supabaseConfigured ? "Connected" : "Not Set"}
              </span>
              <button
                type="button"
                onClick={() => setTab("settings")}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${
                  status.sheetsConfigured
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-amber-50 text-amber-700 border border-amber-200"
                }`}
              >
                <FileSpreadsheet className="w-3 h-3" />
                Sheets: {status.sheetsConfigured ? "Configured" : "Not Set"}
              </button>
            </div>
          </div>
        </div>

        <button
          onClick={() => fetchAll(password)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer w-full sm:w-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh Data</span>
        </button>
      </header>

      {/* Navigation Tabs */}
      <nav className="flex flex-wrap gap-2 mb-5">
        {(
          [
            {
              id: "participants",
              label: `Participants (${submissions.length})`,
              icon: Users,
            },
            { id: "raffle", label: "Raffle Draw", icon: Trophy },
            {
              id: "questions",
              label: `Questions (${questions.length})`,
              icon: HelpCircle,
            },
            { id: "settings", label: "Conference & Sheets", icon: Settings },
            { id: "qr", label: "QR Code", icon: QrCode },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                active
                  ? "bg-gradient-to-r from-[#1d6fb8] to-[#1d7d3a] text-white shadow-md"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* TAB 1: PARTICIPANTS */}
      {tab === "participants" && (
        <section className="bg-white rounded-3xl shadow-sm border border-slate-100 p-4 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-5">
            <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search doctor, phone, conference, code..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1d6fb8]/30"
                />
              </div>

              {uniqueConferences.length > 0 && (
                <select
                  value={conferenceFilter}
                  onChange={(e) => setConferenceFilter(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6fb8]/30"
                >
                  <option value="ALL">All Conferences</option>
                  {uniqueConferences.map((conf) => (
                    <option key={conf} value={conf}>
                      {conf}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleExportCSV}
                disabled={filteredSubmissions.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export CSV</span>
              </button>

              <button
                onClick={() => {
                  setResetConfirmText("");
                  setShowResetModal(true);
                }}
                disabled={submissions.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Conference DB</span>
              </button>
            </div>
          </div>

          {filteredSubmissions.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">
              No participants found.
            </div>
          ) : (
            <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
              <table className="w-full text-left text-sm min-w-[700px]">
                <thead>
                  <tr className="border-b border-slate-100 text-xs text-slate-500 uppercase">
                    <th className="py-3 px-3">Code</th>
                    <th className="py-3 px-3">Conference</th>
                    <th className="py-3 px-3">Doctor</th>
                    <th className="py-3 px-3">Phone</th>
                    <th className="py-3 px-3">Clinic / Hospital</th>
                    <th className="py-3 px-3">Score</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSubmissions.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 font-mono font-bold text-[#1d6fb8]">
                        {s.raffle_code}
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-blue-50 text-[#1d6fb8] text-xs font-semibold">
                          {s.conference_name || "—"}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        Dr. {s.doctor_name}
                      </td>
                      <td className="py-3 px-3 text-slate-600">{s.phone}</td>
                      <td className="py-3 px-3 text-xs text-slate-500">
                        <div>{s.clinic_address || "—"}</div>
                        <div>{s.hospital_address || "—"}</div>
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-800">
                        {s.score}/{s.total_questions}
                      </td>
                      <td className="py-3 px-3">
                        {s.is_winner ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                            <Trophy className="w-3 h-3" /> Winner
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Entered
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => handleDeleteSubmission(s.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          title="Delete entry"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: RAFFLE DRAW */}
      {tab === "raffle" && (
        <section className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5 sm:p-10 text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white shadow-lg mb-4">
            <Trophy className="w-8 h-8" />
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Conference Raffle Draw
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Eligible Doctors: <strong>{filteredSubmissions.length}</strong>
          </p>

          <label className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyNonWinners}
              onChange={(e) => setOnlyNonWinners(e.target.checked)}
              className="rounded"
            />
            <span>Exclude doctors who already won</span>
          </label>

          <div className="my-6 sm:my-8 p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-blue-50 via-white to-emerald-50 border-2 border-dashed border-[#1d6fb8]/30 min-h-[160px] flex flex-col items-center justify-center">
            {isDrawing ? (
              <div className="text-xl sm:text-3xl font-black text-[#1d6fb8] animate-pulse">
                {rollingName}
              </div>
            ) : winner ? (
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold mb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>CONGRATULATIONS!</span>
                </div>
                <div className="text-2xl sm:text-4xl font-black text-slate-900">
                  Dr. {winner.doctor_name}
                </div>
                <div className="mt-2 text-base sm:text-lg font-mono font-bold text-[#1d6fb8]">
                  Ticket: {winner.raffle_code} • {winner.phone}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {winner.clinic_address || winner.hospital_address || ""}{" "}
                  (Score: {winner.score}/{winner.total_questions})
                </div>
              </div>
            ) : (
              <p className="text-slate-400 text-sm">
                Click the button below to draw a random winner live!
              </p>
            )}
          </div>

          <button
            onClick={handleStartRaffle}
            disabled={isDrawing || filteredSubmissions.length === 0}
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-[#1d6fb8] to-[#1d7d3a] text-white font-extrabold text-base shadow-xl shadow-blue-500/20 hover:opacity-95 disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            <span>{isDrawing ? "Drawing..." : "Draw Random Winner"}</span>
          </button>
        </section>
      )}

      {/* TAB 3: QUESTIONS MANAGER */}
      {tab === "questions" && (
        <section className="bg-white rounded-3xl shadow-sm border border-slate-100 p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Manage Quiz Questions
              </h2>
              <p className="text-xs text-slate-500">
                Add, edit, or remove questions anytime. Changes apply
                immediately.
              </p>
            </div>
            <button
              onClick={openNewQuestionModal}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#1d6fb8] to-[#1d7d3a] text-white text-xs font-bold cursor-pointer w-full sm:w-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add Question</span>
            </button>
          </div>

          <div className="space-y-3">
            {questions.map((q, idx) => (
              <div
                key={q.id}
                className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-slate-400">
                      #{idx + 1}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#1d7d3a] border border-emerald-200 text-[11px] font-bold">
                      {q.product_name}
                    </span>
                    {!q.is_active && (
                      <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[11px] font-bold">
                        Hidden
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    {q.question}
                  </h3>
                  <ul className="mt-2 space-y-1 text-xs text-slate-600">
                    {q.options.map((opt, oIdx) => (
                      <li
                        key={oIdx}
                        className={`flex items-start gap-1.5 ${
                          oIdx === q.correct_index
                            ? "text-emerald-700 font-bold"
                            : ""
                        }`}
                      >
                        {oIdx === q.correct_index && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        )}
                        <span>
                          {String.fromCharCode(65 + oIdx)}. {opt}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      setQuestionError("");
                      setEditingQuestion(q);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: CONFERENCE SETTINGS & GOOGLE SHEETS DIAGNOSTICS */}
      {tab === "settings" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Conference Branding */}
          <section className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5 sm:p-6">
            <h2 className="text-lg font-extrabold text-slate-900 mb-1">
              Conference Branding
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              Customize the conference name and optional conference logo. If no
              conference logo is set, only your company logo will be shown.
            </p>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Conference Name
                </label>
                <input
                  type="text"
                  required
                  value={settings.conference_name}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      conference_name: e.target.value,
                    })
                  }
                  placeholder="e.g. Qena Pediatrics Conference 2026"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-base sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Conference Topic (Optional)
                </label>
                <input
                  type="text"
                  value={settings.conference_topic}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      conference_topic: e.target.value,
                    })
                  }
                  placeholder="e.g. Pediatric Nutrition & GI Care"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-base sm:text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Conference Logo (Optional)
                </label>

                <div className="flex flex-wrap items-center gap-3 mb-2.5">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 text-[#1d6fb8] border border-blue-200 text-xs font-bold cursor-pointer hover:bg-blue-100">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Logo Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoFileUpload}
                      className="hidden"
                    />
                  </label>

                  {settings.conference_logo && (
                    <button
                      type="button"
                      onClick={() =>
                        setSettings({ ...settings, conference_logo: "" })
                      }
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-bold cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Remove Conference Logo</span>
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  value={settings.conference_logo}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      conference_logo: e.target.value,
                    })
                  }
                  placeholder="Or paste image URL (leave empty for company logo only)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono text-slate-600"
                />
              </div>

              {/* Live Logo Preview */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo.png"
                  alt="Company Logo"
                  className="w-14 h-14 object-contain rounded-xl bg-white p-1 border border-slate-200"
                />
                {settings.conference_logo ? (
                  <>
                    <span className="text-slate-400 font-bold">×</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={settings.conference_logo}
                      alt="Conference Logo Preview"
                      className="w-14 h-14 object-contain rounded-xl bg-white p-1 border border-slate-200"
                    />
                  </>
                ) : (
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <ImageIcon className="w-4 h-4" /> Company logo only
                  </span>
                )}
              </div>

              {settingsFeedback && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold ${
                    settingsFeedback.type === "ok"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-red-50 text-red-700 border border-red-200"
                  }`}
                >
                  {settingsFeedback.text}
                </div>
              )}

              <button
                type="submit"
                disabled={savingSettings}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#1d6fb8] to-[#1d7d3a] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {savingSettings && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Save Conference Settings</span>
              </button>
            </form>
          </section>

          {/* Google Sheets Diagnostics */}
          <section className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 mb-1">
                Google Sheets Sync Diagnostics
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                If submissions appear in Supabase but not in Google Sheets, run
                this test to see the exact error from Google.
              </p>

              <button
                type="button"
                onClick={handleTestSheets}
                disabled={testingSheets}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer w-full sm:w-auto"
              >
                {testingSheets ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileSpreadsheet className="w-4 h-4" />
                )}
                <span>Test Google Sheets Connection</span>
              </button>

              {sheetsTestResult && (
                <div
                  className={`mt-4 p-4 rounded-2xl text-xs leading-relaxed break-words ${
                    sheetsTestResult.ok
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-red-50 text-red-800 border border-red-200"
                  }`}
                >
                  <div className="font-bold mb-1">
                    {sheetsTestResult.ok ? "Success" : "Connection Failed"}
                  </div>
                  {sheetsTestResult.message}
                </div>
              )}
            </div>

            <div className="mt-6 p-4 rounded-2xl bg-blue-50/70 border border-blue-100 text-xs text-slate-700 space-y-1.5">
              <div className="font-bold text-[#1d6fb8]">
                Common Checklist for Google Sheets:
              </div>
              <p>
                1. Share your Google Sheet with{" "}
                <code className="bg-white px-1 rounded">client_email</code> as{" "}
                <strong>Editor</strong>.
              </p>
              <p>
                2. Enable <strong>Google Sheets API</strong> in Google Cloud
                Console.
              </p>
              <p>
                3. In Vercel, paste{" "}
                <code className="bg-white px-1 rounded">
                  GOOGLE_PRIVATE_KEY
                </code>{" "}
                and redeploy after adding env vars.
              </p>
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: BOOTH QR CODE */}
      {tab === "qr" && (
        <section className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5 sm:p-10 text-center">
          <h2 className="text-xl font-extrabold text-slate-900">
            Booth Printable QR Code
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Doctors scan this code with their phone camera to open the quiz
            directly.
          </p>

          <div className="mt-5 max-w-md mx-auto">
            <label className="block text-left text-xs font-semibold text-slate-600 mb-1">
              Quiz URL
            </label>
            <input
              type="text"
              value={siteUrl}
              onChange={(e) => setSiteUrl(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-center font-mono"
            />
          </div>

          <div
            ref={qrRef}
            className="mt-6 inline-block p-5 sm:p-6 bg-white rounded-3xl border-2 border-slate-200 shadow-md max-w-full"
          >
            <QRCodeCanvas
              value={siteUrl || "https://healthforlife-quiz.vercel.app"}
              size={220}
              level="H"
              includeMargin={true}
            />
            <div className="mt-2 text-xs font-bold text-[#1d6fb8]">
              Health For Life • {settings.conference_name}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={handleDownloadQR}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#1d6fb8] to-[#1d7d3a] text-white font-bold text-sm cursor-pointer shadow-lg"
            >
              <Download className="w-4 h-4" />
              <span>Download QR Code (PNG)</span>
            </button>
            <a
              href="/qr"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-lg"
            >
              <QrCode className="w-4 h-4" />
              <span>Open Display Page (/qr)</span>
            </a>
          </div>
        </section>
      )}

      {/* RESET DATABASE MODAL */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center gap-3 text-red-600 mb-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Reset Conference Database
                </h3>
                <p className="text-xs text-slate-500">
                  This permanently deletes participant records from Supabase.
                </p>
              </div>
            </div>

            <form onSubmit={handleResetDatabase} className="space-y-4 mt-4">
              <div className="space-y-2 text-sm">
                <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 cursor-pointer">
                  <input
                    type="radio"
                    name="resetScope"
                    checked={resetScope === "current"}
                    onChange={() => setResetScope("current")}
                  />
                  <span>
                    Only current conference (
                    <strong>{settings.conference_name}</strong>)
                  </span>
                </label>
                <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 cursor-pointer">
                  <input
                    type="radio"
                    name="resetScope"
                    checked={resetScope === "all"}
                    onChange={() => setResetScope("all")}
                  />
                  <span>All conferences (clear entire submissions table)</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Type <strong>RESET</strong> to confirm
                </label>
                <input
                  type="text"
                  required
                  value={resetConfirmText}
                  onChange={(e) => setResetConfirmText(e.target.value)}
                  placeholder="RESET"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    resetting || resetConfirmText.trim().toUpperCase() !== "RESET"
                  }
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer inline-flex items-center gap-1.5"
                >
                  {resetting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Confirm Reset</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT / ADD QUESTION MODAL */}
      {editingQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingQuestion.id ? "Edit Question" : "Add New Question"}
              </h3>
              <button
                onClick={() => setEditingQuestion(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuestion} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Product Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editingQuestion.product_name || ""}
                    onChange={(e) =>
                      setEditingQuestion({
                        ...editingQuestion,
                        product_name: e.target.value,
                      })
                    }
                    placeholder="e.g. Mandsolex"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Order
                  </label>
                  <input
                    type="number"
                    value={editingQuestion.sort_order ?? 1}
                    onChange={(e) =>
                      setEditingQuestion({
                        ...editingQuestion,
                        sort_order: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Question Text
                </label>
                <textarea
                  required
                  rows={2}
                  value={editingQuestion.question || ""}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      question: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              {/* Gemini AI Auto-Generate Options */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-blue-50/80 to-emerald-50/80 border border-blue-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1d6fb8] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Auto-Generate 4 Options with Gemini AI</span>
                  </span>
                </div>
                <input
                  type="text"
                  value={aiCorrectAnswer}
                  onChange={(e) => setAiCorrectAnswer(e.target.value)}
                  placeholder="Type only the Correct Answer here (e.g. 150 ml - 110 EGP)"
                  className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-white text-sm"
                />
                <button
                  type="button"
                  onClick={handleGenerateOptions}
                  disabled={generatingOptions}
                  className="w-full py-2 px-3 rounded-xl bg-[#1d6fb8] hover:bg-[#185d9b] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {generatingOptions ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Generating 4 Options...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Generate 4 Options &amp; Medical Note</span>
                    </>
                  )}
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Options (Select the radio button for the correct answer)
                </label>
                <div className="space-y-2">
                  {(editingQuestion.options || ["", "", "", ""]).map(
                    (opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="correct_index"
                          checked={editingQuestion.correct_index === idx}
                          onChange={() =>
                            setEditingQuestion({
                              ...editingQuestion,
                              correct_index: idx,
                            })
                          }
                        />
                        <input
                          type="text"
                          required
                          value={opt}
                          placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                          onChange={(e) => {
                            const nextOpts = [
                              ...(editingQuestion.options || ["", "", "", ""]),
                            ];
                            nextOpts[idx] = e.target.value;
                            setEditingQuestion({
                              ...editingQuestion,
                              options: nextOpts,
                            });
                          }}
                          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
                        />
                      </div>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Medical Note / Explanation (shown after answer)
                </label>
                <textarea
                  rows={2}
                  value={editingQuestion.explanation || ""}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      explanation: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingQuestion.is_active !== false}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      is_active: e.target.checked,
                    })
                  }
                />
                <span>Active (visible in quiz)</span>
              </label>

              {questionError && (
                <p className="text-xs text-red-600 font-medium">
                  {questionError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingQuestion(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingQuestion}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1d6fb8] to-[#1d7d3a] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  {savingQuestion && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>Save Question</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
