import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle, ArrowRight, ArrowLeft, User, Phone, Tag, Building2 } from "lucide-react";
import { getAuthToken, getCurrentUserEmail, getCurrentUserName } from "../utils/session";

const STEPS = [
  { id: 1, label: "Your Circle", icon: Building2 },
  { id: 2, label: "About You", icon: User },
  { id: 3, label: "Interests", icon: Tag },
];

const INTEREST_SUGGESTIONS = [
  "Machine Learning", "UI/UX Design", "Architecture", "Photography",
  "Entrepreneurship", "Research", "Robotics", "Literature",
  "Music", "Sustainability", "Finance", "Game Dev", "Neuroscience", "Theatre"
];

export default function SetupProfile() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [circleName, setCircleName] = useState(null);
  const [detectingCircle, setDetectingCircle] = useState(true);

  const userEmail = getCurrentUserEmail() || "";
  const userName = getCurrentUserName() || "there";
  const token = getAuthToken();

  const [form, setForm] = useState({
    phone: "",
    bio: "",
    socialHandles: "",
    interests: [],
  });

  // Auto-detect circle by asking the backend to verify the email domain
  useEffect(() => {
    const detectCircle = async () => {
      if (!userEmail || !token) { setDetectingCircle(false); return; }

      try {
        // Hit the profile PUT endpoint with just the institution_email
        // The backend will run findUniversityByDomain and return the collegeName
        const res = await fetch("http://localhost:5050/api/auth/profile", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ institution_email: userEmail }),
        });

        if (res.ok) {
          const data = await res.json();
          setCircleName(data.collegeName || null);
        } else {
          setCircleName(null);
        }
      } catch {
        setCircleName(null);
      } finally {
        setDetectingCircle(false);
      }
    };
    detectCircle();
  }, [userEmail, token]);

  const updateField = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

  const toggleInterest = (tag) => {
    setForm(prev => ({
      ...prev,
      interests: prev.interests.includes(tag)
        ? prev.interests.filter(t => t !== tag)
        : [...prev.interests, tag]
    }));
  };

  const canProceedStep2 = form.bio.trim().length >= 10;
  const canSubmitStep3 = form.interests.length >= 1;

  const handleSkip = () => navigate("/home");

  const handleSubmit = async () => {
    try {
      setLoading(true);
      setError("");

      const payload = {
        institution_email: userEmail, // use Google login email automatically
        phone: form.phone,
        bio: form.bio,
        socialHandles: form.socialHandles,
        interests: form.interests.join(", "),
      };

      const res = await fetch("http://localhost:5050/api/auth/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || "Profile update failed");
      }

      navigate("/home");
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#000] text-white flex items-center justify-center px-4 py-10"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}>

      <div className="w-full max-w-xl">

        {/* Top Header */}
        <div className="text-center mb-10">
          <p className="text-teal-400 text-sm font-bold uppercase tracking-widest mb-3">Welcome, {userName.split(" ")[0]} 👋</p>
          <h1 className="text-4xl font-bold text-white tracking-tight mb-3">
            Set up your profile
          </h1>
          <p className="text-gray-400 text-base font-light">
            A few quick steps and you'll be ready to explore Immerse.
          </p>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-3 mb-10">
          {STEPS.map((s, i) => {
            const done = step > s.id;
            const active = step === s.id;
            return (
              <div key={s.id} className="flex items-center gap-3">
                <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition
                  ${done ? "bg-teal-500/20 text-teal-300 border border-teal-500/30"
                    : active ? "bg-teal-500 text-white shadow-[0_0_15px_rgba(20,184,166,0.3)]"
                      : "bg-[#12181A] text-gray-600 border border-gray-800"}`}>
                  {done ? <CheckCircle size={14} /> : <s.icon size={14} />}
                  {s.label}
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`w-8 h-[1px] ${step > s.id ? "bg-teal-500/50" : "bg-gray-800"}`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Card */}
        <div className="bg-[#12181A] border border-gray-800 rounded-3xl p-8 md:p-10 shadow-2xl">

          {/* ===== STEP 1: Your Circle ===== */}
          {step === 1 && (
            <div className="flex flex-col gap-8">
              <div>
                <h2 className="text-2xl font-bold mb-1">Your Circle</h2>
                <p className="text-gray-500 text-sm">
                  We've automatically detected your institution from the Google account you used to sign in.
                </p>
              </div>

              {/* Email Display */}
              <div className="bg-[#0E1416] rounded-2xl border border-gray-700/50 p-5 flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-teal-900/30 flex items-center justify-center shrink-0 border border-teal-500/20">
                  <span className="text-teal-300 font-bold text-sm">@</span>
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Signed in as</p>
                  <p className="text-white font-semibold">{userEmail}</p>
                </div>
              </div>

              {/* Circle Detection Result */}
              <div className={`rounded-2xl border p-6 flex items-center gap-5 transition
                ${detectingCircle ? "border-gray-700/50 bg-[#0E1416]"
                  : circleName ? "border-teal-500/30 bg-teal-900/10"
                    : "border-yellow-500/20 bg-yellow-900/10"}`}>
                <div className={`p-3 rounded-xl shrink-0
                  ${circleName ? "bg-teal-500/10" : "bg-yellow-500/10"}`}>
                  <Building2 size={24} className={circleName ? "text-teal-400" : "text-yellow-400"} />
                </div>
                <div>
                  {detectingCircle ? (
                    <p className="text-gray-400 text-sm">Detecting your institution...</p>
                  ) : circleName ? (
                    <>
                      <p className="text-xs text-teal-400 font-bold uppercase tracking-wider mb-1">Your Circle</p>
                      <p className="text-white font-bold text-lg">{circleName}</p>
                      <p className="text-gray-500 text-xs mt-1">You'll be connected with everyone from this institution.</p>
                    </>
                  ) : (
                    <>
                      <p className="text-xs text-yellow-400 font-bold uppercase tracking-wider mb-1">Not Detected</p>
                      <p className="text-white font-semibold">Institution not recognized</p>
                      <p className="text-gray-500 text-xs mt-1">
                        Your email domain wasn't matched to a known university. You can still use Immerse — just without a campus circle for now.
                      </p>
                    </>
                  )}
                </div>
              </div>

              <p className="text-xs text-gray-600 text-center leading-relaxed">
                This is automatic — no action needed on your part. Just hit Continue!
              </p>
            </div>
          )}

          {/* ===== STEP 2: About You ===== */}
          {step === 2 && (
            <div className="flex flex-col gap-6">
              <div>
                <h2 className="text-2xl font-bold mb-1">About You</h2>
                <p className="text-gray-500 text-sm">
                  Tell people a little about yourself. This appears on your public profile.
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Bio <span className="text-red-400">*</span></label>
                <textarea
                  value={form.bio}
                  onChange={e => updateField("bio", e.target.value)}
                  placeholder="e.g. Final-year CS student passionate about AI and product design..."
                  rows={4}
                  className="px-4 py-3.5 bg-[#0E1416] border border-gray-700 rounded-xl text-white placeholder-gray-600 focus:outline-none focus:border-teal-500 transition resize-none"
                />
                <p className="text-xs text-gray-600">{form.bio.length} chars — minimum 10 required</p>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Phone Number <span className="text-gray-600">(optional)</span></label>
                <div className="flex items-center gap-3 px-4 py-3.5 bg-[#0E1416] border border-gray-700 rounded-xl focus-within:border-teal-500 transition">
                  <Phone size={16} className="text-gray-600 shrink-0" />
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={e => updateField("phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder="10-digit phone number"
                    className="flex-1 bg-transparent text-white placeholder-gray-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ===== STEP 3: Interests ===== */}
          {step === 3 && (
            <div className="flex flex-col gap-6">
              <div>
                <h2 className="text-2xl font-bold mb-1">Your Interests</h2>
                <p className="text-gray-500 text-sm">
                  Pick at least one. This helps us recommend the right scenes and people for you.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                {INTEREST_SUGGESTIONS.map(tag => {
                  const selected = form.interests.includes(tag);
                  return (
                    <button
                      key={tag}
                      onClick={() => toggleInterest(tag)}
                      className={`px-4 py-2 rounded-full text-sm font-semibold border transition
                        ${selected
                          ? "bg-teal-500 text-white border-teal-500 shadow-[0_0_12px_rgba(20,184,166,0.3)]"
                          : "bg-[#0E1416] text-gray-400 border-gray-700 hover:border-teal-500/50 hover:text-white"
                        }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>

              <div className="text-sm text-gray-500">
                {form.interests.length > 0
                  ? <span className="text-teal-400 font-medium">{form.interests.length} selected: {form.interests.join(", ")}</span>
                  : "No interests selected yet."}
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-xl">
                  {error}
                </div>
              )}
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between mt-10">
            <button
              onClick={step === 1 ? handleSkip : () => setStep(s => s - 1)}
              className="text-gray-500 hover:text-gray-300 text-sm font-medium transition flex items-center gap-2"
            >
              {step === 1 ? "Skip for now" : <><ArrowLeft size={16} /> Back</>}
            </button>

            {step < 3 ? (
              <button
                onClick={() => setStep(s => s + 1)}
                disabled={step === 2 && !canProceedStep2}
                className="flex items-center gap-2 bg-teal-500 hover:bg-teal-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold px-8 py-3 rounded-xl transition shadow-[0_0_15px_rgba(20,184,166,0.2)]"
              >
                Continue <ArrowRight size={16} />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading || !canSubmitStep3}
                className="flex items-center gap-2 bg-teal-500 hover:bg-teal-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold px-8 py-3 rounded-xl transition"
              >
                {loading ? "Saving..." : "Finish Setup"} {!loading && <CheckCircle size={16} />}
              </button>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-gray-700 mt-6">
          You can update all of this anytime from your Profile page.
        </p>

      </div>
    </div>
  );
}
