"use client";

import { useState } from "react";

/** Adds a daily "PM workout" event to the learner's own calendar, so the reminder comes from an app they already check. */
export default function Reminder() {
  const [time, setTime] = useState("08:00");
  const [h, m] = time.split(":");
  const link = () => `${window.location.origin}/today`;
  const start = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}T${h}${m}00`;
  };
  const end = () => {
    const mins = Number(h) * 60 + Number(m) + 15;
    return start().slice(0, 9) + String(Math.floor(mins / 60) % 24).padStart(2, "0") + String(mins % 60).padStart(2, "0") + "00";
  };
  const title = "Prodscope: 10-minute PM workout";
  const google = () =>
    `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&details=${encodeURIComponent(`Keep your streak: ${link()}`)}&dates=${start()}/${end()}&recur=${encodeURIComponent("RRULE:FREQ=DAILY")}`;
  const ics = () => {
    const body = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Prodscope//Daily workout//EN",
      "BEGIN:VEVENT",
      `UID:prodscope-daily-${Date.now()}@prodscope`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
      `DTSTART:${start()}`,
      `DTEND:${end()}`,
      "RRULE:FREQ=DAILY",
      `SUMMARY:${title}`,
      `DESCRIPTION:Keep your streak: ${link()}`,
      `URL:${link()}`,
      "BEGIN:VALARM",
      "TRIGGER:PT0M",
      "ACTION:DISPLAY",
      `DESCRIPTION:${title}`,
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
    a.download = "prodscope-daily-workout.ics";
    a.click();
  };
  return (
    <div className="reminder">
      <b>⏰ Get a daily reminder</b>
      <span className="hint">Adds a 15-minute event to your own calendar every day, with a link straight here.</span>
      <div className="sync-row">
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Reminder time" />
        <button className="ghost" onClick={() => window.open(google(), "_blank", "noopener,noreferrer")}>Google Calendar</button>
        <button className="ghost" onClick={ics}>Apple / Outlook</button>
      </div>
    </div>
  );
}
