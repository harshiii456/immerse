import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import {
  ArrowLeft, ArrowRight, Clock, MapPin, X, Minus, Plus,
  Loader, Lock, Globe, CheckCircle2, Sparkles, Users, Tag
} from "lucide-react";
import { getAuthToken } from "../utils/session";

function getCurrentDateTimeInputValue() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

const STEPS = [
  { id: 1, label: "Identity",  icon: Sparkles,  desc: "Name your scene" },
  { id: 2, label: "Schedule",  icon: Clock,      desc: "Pick a time" },
  { id: 3, label: "Audience",  icon: Users,      desc: "Who can join" },
  { id: 4, label: "Tags",      icon: Tag,        desc: "Categorise it" },
];

export default function CreateScene() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [animating, setAnimating] = useState(false);

  // Form fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [activityType, setActivityType] = useState("PUBLIC");
  const [time, setTime] = useState("");
  const [joinBy, setJoinBy] = useState("");
  const [location, setLocation] = useState("");
  const [participants, setParticipants] = useState(12);
  const [tags, setTags] = useState([]);
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [newTag, setNewTag] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nowInputValue = getCurrentDateTimeInputValue();
  const MIN_P = 1, MAX_P = 999;

  /* ── navigation ── */
  const goTo = (target) => {
    if (animating) return;
    setAnimating(true);
    setTimeout(() => {
      setStep(target);
      setAnimating(false);
    }, 220);
  };
  const next = () => step < 4 && goTo(step + 1);
  const back = () => step > 1 && goTo(step - 1);

  /* ── tag helpers ── */
  const addTag = () => {
    const t = newTag.trim();
    if (!t) { setIsAddingTag(false); return; }
    const fmt = (t.startsWith("#") ? t : `#${t}`).slice(0, 50);
    if (!tags.includes(fmt)) setTags([...tags, fmt]);
    setNewTag("");
    setIsAddingTag(false);
  };
  const removeTag = (t) => setTags(tags.filter(x => x !== t));

  /* ── step 1 valid ── */
  const step1Valid = title.trim().length > 0 && description.trim().length > 0;
  const step2Valid = !!time;

  /* ── submit ── */
  const handleSubmit = async () => {
    if (!title.trim() || !description.trim() || !location.trim() || !time) {
      alert("Please fill in all required fields.");
      return;
    }
    const scheduledTime = new Date(time);
    const joinDeadline = joinBy ? new Date(joinBy) : null;
    const now = new Date();
    if (scheduledTime < now) { alert("Scheduled time cannot be in the past."); return; }
    if (joinDeadline && joinDeadline < now) { alert("Join-by deadline cannot be in the past."); return; }
    if (joinDeadline && joinDeadline > scheduledTime) { alert("Join-by deadline must be before the scene time."); return; }

    setIsSubmitting(true);
    try {
      const token = getAuthToken();
      const res = await fetch("http://localhost:5050/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: title.trim(), description: description.trim(),
          activity_type: activityType,
          time: scheduledTime.toISOString(), location: location.trim(),
          maxParticipants: Number(participants),
          tags: tags.map(t => t.replace("#", "").trim()),
          ...(joinBy && { join_by: new Date(joinBy).toISOString() }),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.message || `Failed (${res.status})`);
        return;
      }
      const created = await res.json();
      navigate(`/scene/${created._id}`);
    } catch {
      alert("An error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ── step content ── */
  const stepContent = {
    1: (
      <div className="flex flex-col gap-5 w-full">
        <div>
          <label className="wizard-label">Scene Title <span className="text-red-400">*</span></label>
          <input
            type="text" value={title} maxLength={60}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g., Advanced Semiotics Workshop"
            className="wizard-input"
            autoFocus
          />
        </div>
        <div>
          <label className="wizard-label">Description <span className="text-red-400">*</span></label>
          <textarea
            rows={5} value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Describe the flow, goals, and intended audience…"
            className="wizard-input resize-none"
          />
        </div>
      </div>
    ),
    2: (
      <div className="flex flex-col gap-5 w-full">
        <div>
          <label className="wizard-label">Scheduled Time <span className="text-red-400">*</span></label>
          <div className="icon-input-row">
            <span className="icon-cell"><Clock size={16} className="text-teal-400" /></span>
            <input
              type="datetime-local" value={time} min={nowInputValue}
              onChange={e => setTime(e.target.value)}
              className="wizard-input-bare"
            />
          </div>
        </div>
        <div>
          <label className="wizard-label">Join-By Deadline <span className="text-[11px] text-gray-600 normal-case font-normal">(optional)</span></label>
          <div className="icon-input-row">
            <span className="icon-cell"><Clock size={16} className="text-gray-500" /></span>
            <input
              type="datetime-local" value={joinBy} min={nowInputValue} max={time || undefined}
              onChange={e => setJoinBy(e.target.value)}
              className="wizard-input-bare"
            />
          </div>
        </div>
        <div>
          <label className="wizard-label">Location <span className="text-red-400">*</span></label>
          <div className="icon-input-row">
            <span className="icon-cell"><MapPin size={16} className="text-teal-400" /></span>
            <input
              type="text" value={location} maxLength={60}
              onChange={e => setLocation(e.target.value)}
              placeholder="Campus Building, Room, or Virtual Link"
              className="wizard-input-bare"
            />
          </div>
        </div>
      </div>
    ),
    3: (
      <div className="flex flex-col gap-6 w-full">
        <div>
          <label className="wizard-label">Visibility</label>
          <div className="grid grid-cols-2 gap-3 mt-1">
            {[
              { val: "PUBLIC",  Icon: Globe, label: "Public",  sub: "Anyone in your circle can join directly.", active: "teal" },
              { val: "PRIVATE", Icon: Lock,  label: "Private", sub: "Members must request to join.", active: "amber" },
            ].map((option) => {
              const OptionIcon = option.Icon;

              return (
                <button
                  key={option.val}
                  onClick={() => setActivityType(option.val)}
                  className={`flex flex-col items-start gap-1 p-5 rounded-2xl border text-left transition
                    ${activityType === option.val
                      ? option.active === "teal"
                        ? "bg-teal-500/10 border-teal-500/40 text-teal-300"
                        : "bg-amber-500/10 border-amber-500/40 text-amber-300"
                      : "bg-[#111a1d] border-gray-700/50 text-gray-500 hover:text-white hover:border-gray-500"
                    }`}
                >
                  <OptionIcon size={22} className="mb-1" />
                  <span className="font-semibold text-sm">{option.label}</span>
                  <span className="text-[11px] leading-tight opacity-70">{option.sub}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="wizard-label">Max Participants</label>
          <div className="flex items-center gap-4 mt-1">
            <button
              type="button"
              onClick={() => setParticipants(p => Math.max(MIN_P, Number(p || 12) - 1))}
              className="w-11 h-11 flex items-center justify-center rounded-xl bg-[#111a1d] border border-gray-700/50 text-teal-400 hover:bg-[#1a2a2e] transition"
            >
              <Minus size={18} />
            </button>
            <input
              type="number" min={MIN_P} max={MAX_P} value={participants}
              onChange={e => {
                if (e.target.value === "") { setParticipants(""); return; }
                const n = Number(e.target.value);
                if (!isNaN(n)) setParticipants(Math.min(MAX_P, Math.max(MIN_P, n)));
              }}
              onBlur={() => setParticipants(p => Math.min(MAX_P, Math.max(MIN_P, Number(p) || 12)))}
              className="w-24 text-center text-2xl font-bold bg-[#111a1d] text-white rounded-xl border border-gray-700/50 py-2 focus:outline-none focus:border-teal-500 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={() => setParticipants(p => Math.min(MAX_P, Number(p || 12) + 1))}
              className="w-11 h-11 flex items-center justify-center rounded-xl bg-[#111a1d] border border-gray-700/50 text-teal-400 hover:bg-[#1a2a2e] transition"
            >
              <Plus size={18} />
            </button>
            <span className="text-gray-500 text-sm">people max</span>
          </div>
        </div>
      </div>
    ),
    4: (
      <div className="flex flex-col gap-6 w-full">
        <div>
          <label className="wizard-label">Tags &amp; Categories <span className="text-[11px] text-gray-600 normal-case font-normal">(optional)</span></label>
          <div className="flex flex-wrap gap-2 mt-2 min-h-[44px]">
            {tags.map(tag => (
              <span key={tag} className="flex items-center gap-1.5 bg-teal-900/30 text-teal-300 px-3 py-1.5 rounded-full border border-teal-500/20 text-xs font-medium">
                {tag}
                <button onClick={() => removeTag(tag)} className="text-teal-400 hover:text-white transition">
                  <X size={12} />
                </button>
              </span>
            ))}
            {isAddingTag ? (
              <input
                type="text" value={newTag} maxLength={50} autoFocus
                onChange={e => setNewTag(e.target.value)}
                onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addTag())}
                onBlur={addTag}
                placeholder="Type & press Enter…"
                className="bg-[#111a1d] text-white px-4 py-1.5 rounded-full border border-teal-500/40 outline-none text-xs w-44"
              />
            ) : (
              <button
                onClick={() => setIsAddingTag(true)}
                className="flex items-center gap-1.5 text-xs px-4 py-1.5 rounded-full border border-dashed border-gray-600 text-gray-500 hover:text-white hover:border-gray-400 transition"
              >
                <Plus size={13} /> Add Tag
              </button>
            )}
          </div>
        </div>

        {/* Summary card */}
        <div className="mt-2 rounded-2xl border border-gray-800 bg-[#0d1517] p-5 space-y-3">
          <p className="text-[11px] font-bold text-gray-500 tracking-widest uppercase mb-3">Scene Summary</p>
          <Row label="Title"       value={title || "—"} />
          <Row label="Type"        value={activityType} accent />
          <Row label="Time"        value={time ? new Date(time).toLocaleString([], { month:"short", day:"numeric", hour:"2-digit", minute:"2-digit" }) : "—"} />
          <Row label="Location"    value={location || "—"} />
          <Row label="Capacity"    value={`${participants} people`} />
          {tags.length > 0 && <Row label="Tags" value={tags.join("  ")} />}
        </div>
      </div>
    ),
  };

  const canNext = step === 1 ? step1Valid : step === 2 ? step2Valid && !!location.trim() : true;

  return (
    <div
      className="flex bg-[#000] h-screen text-white overflow-hidden"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <Sidebar />

      {/* Main wizard area */}
      <div className="flex-1 flex flex-col items-center justify-center relative px-6">

        {/* Back to home */}
        <button
          onClick={() => navigate("/home")}
          className="absolute top-6 left-8 flex items-center gap-2 text-xs text-gray-500 hover:text-white transition"
        >
          <ArrowLeft size={14} /> Back to Home
        </button>

        {/* Step progress */}
        <div className="w-full max-w-xl mb-8">
          <div className="flex items-center justify-between mb-3">
            {STEPS.map((s, i) => {
              const done = step > s.id;
              const active = step === s.id;
              return (
                <div key={s.id} className="flex items-center gap-0 flex-1">
                  <button
                    onClick={() => done && goTo(s.id)}
                    className={`flex flex-col items-center gap-1 cursor-default transition
                      ${done ? "cursor-pointer" : ""}`}
                  >
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all duration-300
                      ${done
                        ? "bg-teal-500 border-teal-500 text-white"
                        : active
                          ? "bg-transparent border-teal-400 text-teal-400 shadow-[0_0_14px_rgba(20,184,166,0.5)]"
                          : "bg-transparent border-gray-700 text-gray-600"
                      }`}
                    >
                      {done
                        ? <CheckCircle2 size={16} />
                        : <s.icon size={15} />
                      }
                    </div>
                    <span className={`text-[10px] font-semibold tracking-wide transition ${active ? "text-teal-300" : done ? "text-gray-400" : "text-gray-600"}`}>
                      {s.label}
                    </span>
                  </button>

                  {/* connector line */}
                  {i < STEPS.length - 1 && (
                    <div className="flex-1 h-px mx-2 relative top-[-9px] overflow-hidden rounded-full bg-gray-800">
                      <div
                        className="h-full bg-teal-500 transition-all duration-500 rounded-full"
                        style={{ width: step > s.id ? "100%" : "0%" }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Card */}
        <div className="w-full max-w-xl">
          {/* Step header */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-white">
              {step === 1 && "What's your scene?"}
              {step === 2 && "When & where?"}
              {step === 3 && "Who can join?"}
              {step === 4 && "Final touches"}
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              {step === 1 && "Give your scene a name and describe what it's about."}
              {step === 2 && "Set the schedule and pick a location."}
              {step === 3 && "Control visibility and set a participant limit."}
              {step === 4 && "Add tags, review, and post your scene."}
            </p>
          </div>

          {/* Animated step body */}
          <div
            key={step}
            style={{
              animation: `stepIn 0.22s ease both`,
            }}
          >
            {stepContent[step]}
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between mt-8">
            <button
              onClick={back}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition border border-gray-700/60 text-gray-400 hover:text-white hover:border-gray-500
                ${step === 1 ? "opacity-0 pointer-events-none" : ""}`}
            >
              <ArrowLeft size={15} /> Back
            </button>

            {step < 4 ? (
              <button
                onClick={next}
                disabled={!canNext}
                className="flex items-center gap-2 px-7 py-2.5 rounded-xl text-sm font-semibold text-white bg-teal-500 hover:bg-teal-400 transition shadow-[0_0_20px_rgba(20,184,166,0.25)] hover:shadow-[0_0_28px_rgba(20,184,166,0.4)] disabled:opacity-30 disabled:cursor-not-allowed disabled:shadow-none"
              >
                Continue <ArrowRight size={15} />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={isSubmitting || !title.trim() || !location.trim() || !time}
                className="flex items-center gap-2 px-8 py-2.5 rounded-xl text-sm font-semibold text-white bg-teal-500 hover:bg-teal-400 transition shadow-[0_0_20px_rgba(20,184,166,0.25)] hover:shadow-[0_0_28px_rgba(20,184,166,0.4)] disabled:opacity-30 disabled:cursor-not-allowed disabled:shadow-none"
              >
                {isSubmitting && <Loader size={14} className="animate-spin" />}
                {isSubmitting ? "Posting…" : "Post Scene"}
              </button>
            )}
          </div>
        </div>

        {/* Step counter */}
        <p className="absolute bottom-6 text-[11px] text-gray-700 tracking-widest font-medium">
          STEP {step} OF {STEPS.length}
        </p>
      </div>

      {/* Ambient glow */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div
          className="absolute rounded-full blur-[120px] opacity-[0.07] bg-teal-400 transition-all duration-700"
          style={{ width: 500, height: 500, top: "50%", left: "55%", transform: "translate(-50%,-50%)" }}
        />
      </div>

      <style>{`
        @keyframes stepIn {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .wizard-label {
          display: block;
          font-size: 11px;
          font-weight: 700;
          color: #6b7280;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          margin-bottom: 10px;
        }
        .wizard-input {
          width: 100%;
          background: #0f1719;
          color: white;
          padding: 12px 16px;
          border-radius: 14px;
          border: 1px solid rgba(75,85,99,0.4);
          font-size: 14px;
          outline: none;
          transition: border-color 0.2s;
          font-family: inherit;
        }
        .wizard-input::placeholder { color: rgba(107,114,128,0.6); }
        .wizard-input:focus { border-color: #14b8a6; }

        /* Icon + input row — icon lives outside the input */
        .icon-input-row {
          display: flex;
          align-items: center;
          background: #0f1719;
          border: 1px solid rgba(75,85,99,0.4);
          border-radius: 14px;
          overflow: hidden;
          transition: border-color 0.2s;
        }
        .icon-input-row:focus-within { border-color: #14b8a6; }
        .icon-cell {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0 14px;
          border-right: 1px solid rgba(75,85,99,0.3);
          height: 46px;
          flex-shrink: 0;
        }
        .wizard-input-bare {
          flex: 1;
          background: transparent;
          color: white;
          padding: 12px 14px;
          font-size: 14px;
          outline: none;
          border: none;
          font-family: inherit;
          min-width: 0;
        }
        .wizard-input-bare::placeholder { color: rgba(107,114,128,0.6); }
        input[type="datetime-local"]::-webkit-calendar-picker-indicator { filter: invert(0.5); cursor: pointer; }
      `}</style>
    </div>
  );
}

function Row({ label, value, accent }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-[11px] text-gray-600 uppercase tracking-wide font-semibold flex-shrink-0">{label}</span>
      <span className={`text-xs text-right ${accent ? "text-teal-400 font-semibold" : "text-gray-300"}`}>{value}</span>
    </div>
  );
}
