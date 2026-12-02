"use client";

import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { AppSettings } from "@/lib/types";

export default function QrDisplayPage() {
  const [settings, setSettings] = useState<AppSettings>({
    conference_name: "Qena Pediatrics Conference",
    conference_topic: "",
    conference_logo: "",
  });
  const [quizUrl, setQuizUrl] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setQuizUrl(window.location.origin);
    }

    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data?.conference_name) {
          setSettings({
            conference_name: data.conference_name,
            conference_topic: data.conference_topic || "",
            conference_logo: data.conference_logo || "",
          });
        }
      })
      .catch(() => {});
  }, []);

  return (
    <main className="min-h-screen w-full flex flex-col items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-3xl bg-white rounded-[2rem] shadow-2xl shadow-slate-200/80 border border-slate-100 p-6 sm:p-10 flex flex-col items-center text-center">
        {/* Header: Company Logo + Name alongside Conference Name + Topic */}
        <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10 pb-6 border-b border-slate-100">
          {/* Company */}
          <div className="flex items-center gap-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Health For Life Pharmaceutical Logo"
              className="w-16 h-16 sm:w-20 sm:h-20 object-contain rounded-2xl border border-slate-100 p-1 bg-white shadow-xs"
            />
            <div className="text-left">
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">
                Health For Life
                <span className="block text-sm sm:text-base font-bold text-[#1d7d3a]">
                  Pharmaceutical
                </span>
              </h1>
            </div>
          </div>

          <div className="hidden sm:block h-14 w-px bg-slate-200" />

          {/* Conference Name & Topic */}
          <div className="flex items-center gap-3.5">
            {settings.conference_logo && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={settings.conference_logo}
                alt={settings.conference_name}
                className="w-14 h-14 sm:w-16 sm:h-16 object-contain rounded-2xl border border-slate-100 p-1 bg-white shadow-xs"
              />
            )}
            <div className="text-center sm:text-left">
              <h2 className="text-lg sm:text-2xl font-extrabold text-[#1d6fb8] leading-snug">
                {settings.conference_name}
              </h2>
              {settings.conference_topic && (
                <p className="mt-1 text-sm sm:text-base font-semibold text-slate-600">
                  {settings.conference_topic}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Large Clear QR Code */}
        <div className="mt-8 p-5 sm:p-7 bg-white rounded-3xl border-4 border-[#1d6fb8]/15 shadow-lg">
          <QRCodeSVG
            value={quizUrl || "https://healthforlife-quiz.vercel.app"}
            size={360}
            level="H"
            includeMargin={false}
            className="w-64 h-64 sm:w-80 sm:h-80 md:w-96 md:h-96"
          />
        </div>
      </div>
    </main>
  );
}
