"use client";

import React, { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Gift,
  Hospital,
  Loader2,
  Phone,
  Sparkles,
  Stethoscope,
  Ticket,
  User,
  XCircle,
} from "lucide-react";
import type { AppSettings, DoctorInfo, QuizQuestion } from "@/lib/types";

type Step = "register" | "quiz" | "result";

interface AnswerRecord {
  question_id: string;
  selected_index: number;
}

export default function QuizHomePage() {
  const [step, setStep] = useState<Step>("register");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    conference_name: "Qena Pediatrics Conference",
    conference_topic: "",
    conference_logo: "",
  });
  const [loadingQuestions, setLoadingQuestions] = useState(true);

  // Doctor registration state
  const [doctor, setDoctor] = useState<DoctorInfo>({
    doctor_name: "",
    phone: "",
    clinic_address: "",
    hospital_address: "",
  });
  const [regError, setRegError] = useState("");
  const [checkingPhone, setCheckingPhone] = useState(false);

  // Quiz state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Result state
  const [result, setResult] = useState<{
    raffle_code: string;
    score: number;
    total_questions: number;
  } | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const [qRes, sRes] = await Promise.all([
          fetch("/api/questions"),
          fetch("/api/settings"),
        ]);
        const qData = await qRes.json();
        if (Array.isArray(qData.questions)) {
          setQuestions(qData.questions);
        }
        if (sRes.ok) {
          const sData = await sRes.json();
          if (sData.conference_name) {
            setSettings({
              conference_name: sData.conference_name,
              conference_topic: sData.conference_topic || "",
              conference_logo: sData.conference_logo || "",
            });
          }
        }
      } catch (e) {
        console.error("Failed to load quiz data", e);
      } finally {
        setLoadingQuestions(false);
      }
    }
    load();
  }, []);

  const handleStartQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError("");

    const cleanName = doctor.doctor_name.trim();
    const cleanPhone = doctor.phone.replace(/\s+/g, "").trim();

    if (cleanName.length < 2) {
      setRegError("Please enter your full name (اسم الطبيب).");
      return;
    }

    if (!/^[0-9+]{8,15}$/.test(cleanPhone)) {
      setRegError("Please enter a valid phone number (رقم التليفون).");
      return;
    }

    if (questions.length === 0) {
      setRegError("No quiz questions are available right now.");
      return;
    }

    setCheckingPhone(true);
    try {
      const res = await fetch("/api/check-phone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleanPhone }),
      });
      const data = await res.json();

      if (data.exists) {
        setRegError(
          `Dr. ${data.doctor_name}, this phone number is already registered in the raffle (Ticket: ${data.raffle_code}).`
        );
        setCheckingPhone(false);
        return;
      }

      setDoctor((prev) => ({
        ...prev,
        doctor_name: cleanName,
        phone: cleanPhone,
      }));
      setStep("quiz");
    } catch {
      setStep("quiz");
    } finally {
      setCheckingPhone(false);
    }
  };

  const currentQuestion = questions[currentIndex];
  const isAnswered = selectedOption !== null;

  const handleSelectOption = (optionIdx: number) => {
    if (isAnswered) return;
    setSelectedOption(optionIdx);
  };

  const handleNextQuestion = async () => {
    if (selectedOption === null || !currentQuestion) return;

    const updatedAnswers: AnswerRecord[] = [
      ...answers,
      { question_id: currentQuestion.id, selected_index: selectedOption },
    ];
    setAnswers(updatedAnswers);

    if (currentIndex + 1 < questions.length) {
      setSelectedOption(null);
      setCurrentIndex((prev) => prev + 1);
      return;
    }

    // Last question -> submit
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...doctor,
          answers: updatedAnswers,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setSubmitError(data.error || "Could not submit your answers.");
        setSubmitting(false);
        return;
      }

      setResult({
        raffle_code: data.raffle_code,
        score: data.score,
        total_questions: data.total_questions,
      });
      setStep("result");

      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#1d6fb8", "#1d7d3a", "#166f7b", "#fbbf24"],
      });
    } catch {
      setSubmitError("Network error. Please check connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-between px-4 py-6 sm:py-10">
      {/* Main Container */}
      <main className="w-full max-w-xl">
        {/* Header Brand Card */}
        <header className="flex flex-col items-center text-center mb-5 sm:mb-6">
          <div className="flex items-center justify-center gap-3 mb-3">
            <div className="bg-white p-2 rounded-2xl shadow-md border border-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="Health For Life Pharmaceutical Logo"
                className="w-16 h-16 sm:w-20 sm:h-20 object-contain rounded-xl"
              />
            </div>
            {settings.conference_logo && (
              <>
                <span className="text-slate-300 font-bold text-lg">×</span>
                <div className="bg-white p-2 rounded-2xl shadow-md border border-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={settings.conference_logo}
                    alt={`${settings.conference_name} Logo`}
                    className="w-16 h-16 sm:w-20 sm:h-20 object-contain rounded-xl"
                  />
                </div>
              </>
            )}
          </div>
          <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-900">
            Health For Life Pharmaceutical
          </h1>
          <div className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-[#1d6fb8] text-xs font-semibold max-w-full">
            <Stethoscope className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {settings.conference_name} • Booth Quiz &amp; Raffle
            </span>
          </div>
          {settings.conference_topic && (
            <p className="mt-1 text-xs font-medium text-slate-600 max-w-md">
              {settings.conference_topic}
            </p>
          )}
        </header>

        {/* STEP 1: DOCTOR REGISTRATION */}
        {step === "register" && (
          <section className="bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-100 p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1d6fb8] to-[#1d7d3a] flex items-center justify-center text-white">
                <Gift className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Doctor Registration
                </h2>
                <p className="text-xs text-slate-500">
                  Fill in your details to unlock the quiz &amp; enter the raffle
                </p>
              </div>
            </div>

            <form onSubmit={handleStartQuiz} className="mt-5 space-y-4">
              {/* Doctor Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Doctor Name / اسم الطبيب{" "}
                  <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="Dr. Ahmed Mohamed"
                    value={doctor.doctor_name}
                    onChange={(e) =>
                      setDoctor({ ...doctor, doctor_name: e.target.value })
                    }
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6fb8]/30 focus:border-[#1d6fb8] transition"
                  />
                </div>
              </div>

              {/* Phone Number */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Phone Number / رقم التليفون{" "}
                  <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    inputMode="tel"
                    placeholder="01012345678"
                    value={doctor.phone}
                    onChange={(e) =>
                      setDoctor({ ...doctor, phone: e.target.value })
                    }
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6fb8]/30 focus:border-[#1d6fb8] transition"
                  />
                </div>
              </div>

              {/* Clinic Address */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Clinic Address / عنوان العيادة
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="e.g. Qena - El Mahatta St."
                    value={doctor.clinic_address}
                    onChange={(e) =>
                      setDoctor({ ...doctor, clinic_address: e.target.value })
                    }
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6fb8]/30 focus:border-[#1d6fb8] transition"
                  />
                </div>
              </div>

              {/* Hospital Address */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Hospital Address / عنوان المستشفى
                </label>
                <div className="relative">
                  <Hospital className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="e.g. Qena General Hospital"
                    value={doctor.hospital_address}
                    onChange={(e) =>
                      setDoctor({ ...doctor, hospital_address: e.target.value })
                    }
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6fb8]/30 focus:border-[#1d6fb8] transition"
                  />
                </div>
              </div>

              {regError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                  {regError}
                </div>
              )}

              <button
                type="submit"
                disabled={loadingQuestions || checkingPhone}
                className="w-full mt-2 py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#1d6fb8] to-[#1d7d3a] hover:opacity-95 text-white font-bold text-sm shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
              >
                {checkingPhone || loadingQuestions ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      {loadingQuestions ? "Loading Quiz..." : "Checking..."}
                    </span>
                  </>
                ) : (
                  <>
                    <span>
                      Start Quiz ({questions.length} Questions) &amp; Enter
                      Raffle
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </section>
        )}

        {/* STEP 2: QUIZ */}
        {step === "quiz" && currentQuestion && (
          <section className="bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-100 p-6 sm:p-8">
            {/* Progress Header */}
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
              <span>
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#1d7d3a] border border-emerald-200 font-bold">
                {currentQuestion.product_name}
              </span>
            </div>

            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-6">
              <div
                className="h-full bg-gradient-to-r from-[#1d6fb8] to-[#1d7d3a] transition-all duration-300"
                style={{
                  width: `${((currentIndex + 1) / questions.length) * 100}%`,
                }}
              />
            </div>

            {/* Question Text */}
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug mb-5">
              {currentQuestion.question}
            </h2>

            {/* Options */}
            <div className="space-y-3">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === currentQuestion.correct_index;

                let cardStyle =
                  "border-slate-200 bg-slate-50/60 hover:border-[#1d6fb8] hover:bg-blue-50/40 text-slate-800";

                if (isAnswered) {
                  if (isCorrect) {
                    cardStyle =
                      "border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/20";
                  } else if (isSelected && !isCorrect) {
                    cardStyle =
                      "border-red-400 bg-red-50 text-red-950 ring-2 ring-red-400/20";
                  } else {
                    cardStyle =
                      "border-slate-200 bg-slate-50/40 text-slate-400 opacity-75";
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleSelectOption(idx)}
                    className={`w-full text-left p-4 rounded-2xl border-2 transition flex items-start gap-3 cursor-pointer disabled:cursor-default ${cardStyle}`}
                  >
                    <span className="mt-0.5 w-6 h-6 shrink-0 rounded-full border border-current/25 flex items-center justify-center text-xs font-bold">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="text-sm font-medium leading-relaxed flex-1">
                      {opt}
                    </span>
                    {isAnswered && isCorrect && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    )}
                    {isAnswered && isSelected && !isCorrect && (
                      <XCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Feedback Explanation */}
            {isAnswered && currentQuestion.explanation && (
              <div className="mt-4 p-3.5 rounded-2xl bg-blue-50/80 border border-blue-100 text-xs text-slate-700 leading-relaxed">
                <span className="font-bold text-[#1d6fb8]">Medical Note: </span>
                {currentQuestion.explanation}
              </div>
            )}

            {submitError && (
              <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {submitError}
              </div>
            )}

            {isAnswered && (
              <button
                type="button"
                disabled={submitting}
                onClick={handleNextQuestion}
                className="w-full mt-5 py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#1d6fb8] to-[#1d7d3a] text-white font-bold text-sm shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Your Raffle Entry...</span>
                  </>
                ) : currentIndex + 1 < questions.length ? (
                  <>
                    <span>Next Question</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <span>Finish &amp; Get Raffle Ticket</span>
                    <Sparkles className="w-4 h-4" />
                  </>
                )}
              </button>
            )}
          </section>
        )}

        {/* STEP 3: RESULT & RAFFLE TICKET */}
        {step === "result" && result && (
          <section className="bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-100 p-6 sm:p-8 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#1d6fb8] to-[#1d7d3a] flex items-center justify-center text-white shadow-lg mb-4">
              <Award className="w-9 h-9" />
            </div>

            <h2 className="text-2xl font-extrabold text-slate-900">
              Thank You, Dr. {doctor.doctor_name}!
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              You have successfully entered the Health For Life Raffle Draw.
            </p>

            {/* Score Pill */}
            <div className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-[#1d7d3a] font-bold text-sm">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                Quiz Score: {result.score} / {result.total_questions}
              </span>
            </div>

            {/* Raffle Ticket Card */}
            <div className="mt-6 p-5 rounded-2xl border-2 border-dashed border-[#1d6fb8]/40 bg-gradient-to-br from-blue-50/70 to-emerald-50/70">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1d6fb8]">
                <Ticket className="w-4 h-4" />
                <span>Your Raffle Ticket Code</span>
              </div>
              <div className="mt-2 text-3xl sm:text-4xl font-black tracking-widest text-slate-900">
                {result.raffle_code}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Please keep a screenshot of this code for the booth draw.
              </p>
            </div>
          </section>
        )}
      </main>

      {/* Subtle Footer */}
      <footer className="mt-8 text-center text-xs text-slate-400">
        <p>© {new Date().getFullYear()} Health For Life Pharmaceutical</p>
      </footer>
    </div>
  );
}
