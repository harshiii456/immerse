import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Sidebar from "./Sidebar";
import { LogOut, X, Save, Loader } from "lucide-react";
import { getEventImage } from "../config/imageMapping";
import { clearSession, getAuthToken, getCurrentUserId } from "../utils/session";
import UserAvatar from "./UserAvatar";

// ================= ACTIVITY CARD =================
function ActivityCard({ title, status, description, meta, tags, onClick }) {
  const statusColor = {
    OPEN: "bg-teal-600",
    FULL: "bg-yellow-600",
    COMPLETED: "bg-purple-600",
    CANCELLED: "bg-red-600"
  };

  const bgImage = getEventImage(title, tags || []);

  // Dynamic image alignment based on title to keep key details in view
  let imgPosition = "center";
  const lowerTitle = String(title || "").toLowerCase();
  if (lowerTitle.includes("foosball")) {
    imgPosition = "62% center";
  }

  return (
    <div onClick={onClick} className="relative p-6 rounded-2xl hover:scale-[1.02] transition cursor-pointer overflow-hidden border border-gray-700/50 min-h-[160px] flex flex-col justify-end">
      {/* Background Image */}
      <img 
        src={bgImage} 
        alt={title} 
        className="absolute inset-0 w-full h-full object-cover opacity-60 rounded-2xl" 
        style={{ objectPosition: imgPosition }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F10] via-[#0B0F10]/80 to-transparent"></div>
      
      {/* Content */}
      <div className="relative z-10 flex flex-col items-start mt-auto">
        <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded-sm shadow-sm ${statusColor[status] || "bg-gray-600"} mb-2`}>
          {status || "OPEN"}
        </span>

        <h2 className="text-lg font-bold text-white leading-tight drop-shadow-md">{title || "Untitled"}</h2>
        <p className="text-gray-300 text-xs mt-1 drop-shadow-md line-clamp-1">{description || "No description"}</p>
        <p className="text-[10px] text-gray-400 font-medium mt-3 drop-shadow-md">{meta || ""}</p>
      </div>
    </div>
  );
}

// ================= STAT CARD =================
function StatCard({ value, label }) {
  const colorMap = {
    Created: "#055F6B",
    Joined: "#2F9C8F",
    Circle: "#FFBE21"
  };

  const bgColor = colorMap[label] || "#07485E";

  return (
    <div
      className="px-6 py-4 rounded-xl text-center border border-white/10"
      style={{ backgroundColor: bgColor }}
    >
      <p className="text-xl font-semibold text-white">{value}</p>
      <p className="text-xs text-white/80">{label}</p>
    </div>
  );
}

// ================= EDIT PROFILE MODAL =================
function EditProfileModal({ user, onClose, onSaved }) {
  const token = getAuthToken();
  const [saving, setSaving] = useState(false);

  // Parse existing socialHandles
  let existingSocial = {};
  try {
    existingSocial = typeof user?.socialHandles === "string"
      ? JSON.parse(user.socialHandles || "{}")
      : (user?.socialHandles || {});
  } catch {
    existingSocial = {};
  }

  const [form, setForm] = useState({
    bio: user?.bio || "",
    phone: user?.phone || "",
    interests: user?.interests || "",
    instagram: existingSocial.instagram || "",
    linkedin: existingSocial.linkedin || "",
    twitter: existingSocial.twitter || "",
  });

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const trimmedInstagram = form.instagram.trim();
      const trimmedLinkedin = form.linkedin.trim();
      const trimmedTwitter = form.twitter.trim();
      const socialHandles = JSON.stringify({
        ...(trimmedInstagram && { instagram: trimmedInstagram }),
        ...(trimmedLinkedin && { linkedin: trimmedLinkedin }),
        ...(trimmedTwitter && { twitter: trimmedTwitter }),
      });

      const res = await fetch("http://localhost:5050/api/auth/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          bio: form.bio,
          phone: form.phone,
          interests: form.interests,
          socialHandles
        })
      });

      if (res.ok) {
        const updated = await res.json();
        onSaved(updated);
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.message || "Failed to update profile");
      }
    } catch {
      alert("Network error. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass = "w-full bg-[#0E1416] border border-gray-700 focus:border-teal-500/50 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 outline-none transition";
  const labelClass = "block text-[11px] text-gray-500 font-bold uppercase tracking-wider mb-2";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-[#12181A] w-full max-w-lg rounded-2xl border border-gray-700/50 shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-800">
          <h2 className="text-lg font-bold text-white">Edit Profile</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition"><X size={20} /></button>
        </div>

        {/* Form */}
        <div className="px-6 py-6 flex flex-col gap-5 max-h-[60vh] overflow-y-auto">
          <div>
            <label className={labelClass}>Bio</label>
            <textarea
              className={`${inputClass} resize-none h-24`}
              placeholder="Tell people about yourself..."
              value={form.bio}
              onChange={e => handleChange("bio", e.target.value)}
            />
          </div>

          <div>
            <label className={labelClass}>Phone</label>
            <input
              className={inputClass}
              placeholder="Your phone number"
              value={form.phone}
              onChange={e => handleChange("phone", e.target.value)}
            />
          </div>

          <div>
            <label className={labelClass}>Interests (comma separated)</label>
            <input
              className={inputClass}
              placeholder="Machine Learning, Photography, Music"
              value={form.interests}
              onChange={e => handleChange("interests", e.target.value)}
            />
          </div>

          <div className="border-t border-gray-800 pt-4">
            <p className={labelClass}>Social Handles</p>
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="text-gray-600 text-sm font-bold w-8">IG</span>
                <input className={inputClass} placeholder="@handle" value={form.instagram} onChange={e => handleChange("instagram", e.target.value)} />
              </div>
              <div className="flex items-center gap-3">
                <span className="text-gray-600 text-sm font-bold w-8">IN</span>
                <input className={inputClass} placeholder="linkedin-username" value={form.linkedin} onChange={e => handleChange("linkedin", e.target.value)} />
              </div>
              <div className="flex items-center gap-3">
                <span className="text-gray-600 text-sm font-bold w-8">TW</span>
                <input className={inputClass} placeholder="@handle" value={form.twitter} onChange={e => handleChange("twitter", e.target.value)} />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-800">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-sm font-medium text-gray-400 border border-gray-700 hover:text-white transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-teal-500 hover:bg-teal-400 transition disabled:opacity-50"
          >
            {saving ? <Loader size={14} className="animate-spin" /> : <Save size={14} />}
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ================= MAIN COMPONENT =================
export default function ProfilePage() {
  const navigate = useNavigate();
  const { userId } = useParams();
  const [user, setUser] = useState(null);
  const [createdActivities, setCreatedActivities] = useState([]);
  const [joinedActivities, setJoinedActivities] = useState([]);
  const [selectedTab, setSelectedTab] = useState("Hosted Scenes");
  const [sceneFilter, setSceneFilter] = useState("Active");
  const [isLoading, setIsLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);

  const token = getAuthToken();
  const loggedInUserId = getCurrentUserId();
  const isCurrentUser = !userId || userId === loggedInUserId;

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch profile
        const profileUrl = isCurrentUser
          ? "http://localhost:5050/api/auth/profile"
          : `http://localhost:5050/api/auth/user/${userId}`;
        const profileRes = await fetch(profileUrl, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (profileRes.ok) {
          const data = await profileRes.json();
          setUser(data);
        }

        if (isCurrentUser) {
          const actRes = await fetch("http://localhost:5050/api/activities/me", {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (actRes.ok) {
            const data = await actRes.json();
            setCreatedActivities(data.created || []);
            setJoinedActivities(data.joined || []);
          }
        } else {
          const actRes = await fetch("http://localhost:5050/api/activities", {
            headers: { Authorization: `Bearer ${token}` }
          });

          if (actRes.ok) {
            const activities = await actRes.json();
            const hosted = activities.filter(a => String(a.createdBy?._id) === userId);

            const joinedList = [];
            await Promise.all(activities.map(async (activity) => {
              try {
                const detailRes = await fetch(`http://localhost:5050/api/activities/${activity._id}`, {
                  headers: { Authorization: `Bearer ${token}` }
                });
                if (!detailRes.ok) return;
                const detailData = await detailRes.json();
                const joinedByUser = detailData.participants.some(p => String(p.userId?._id) === userId);
                if (joinedByUser && String(detailData.activity.createdBy?._id) !== userId) {
                  joinedList.push(detailData.activity);
                }
              } catch (error) {
                console.error("Error fetching activity details:", error);
              }
            }));

            setCreatedActivities(hosted);
            setJoinedActivities(joinedList);
          }
        }
      } catch (err) {
        console.error("Profile page fetch error:", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [token, userId, isCurrentUser]);



  if (isLoading) {
    return (
      <div className="flex bg-[#000] min-h-screen">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-teal-500 border-t-transparent animate-spin" />
        </div>
      </div>
    );
  }

  // ---- Map real backend data ----
  const name = user?.name || "User";
  const avatar = user?.profilePhoto || "";
  const collegeName = user?.collegeName || "";
  const bio = String(user?.bio || "").trim();
  const circle = user?.circle_id || {};
  const circleName = circle?.name || circle?.circleName || collegeName;
  const tabActivities = selectedTab === "Hosted Scenes" ? createdActivities : joinedActivities;
  const displayedActivities = tabActivities.filter((activity) =>
    sceneFilter === "Past" ? activity.status === "COMPLETED" : activity.status !== "COMPLETED"
  );

  const interests = user?.interests
    ? user.interests.split(",").map(s => s.trim()).filter(Boolean)
    : [];

  let socialHandles = {};
  try {
    socialHandles = typeof user?.socialHandles === "string"
      ? JSON.parse(user.socialHandles || "{}")
      : (user?.socialHandles || {});
  } catch {
    socialHandles = {};
  }

  socialHandles = Object.fromEntries(
    Object.entries(socialHandles).filter(([, value]) => String(value || "").trim())
  );
  const hasContactDetails = Boolean(
    socialHandles.instagram ||
    socialHandles.linkedin ||
    socialHandles.twitter ||
    user?.personal_email ||
    user?.institution_email ||
    user?.phone
  );

  return (
    <div className="flex bg-[#000] min-h-screen">
      <Sidebar />

      <div className="flex-1 text-white p-8 pb-24 overflow-y-auto">

        {/* ================= HEADER ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] items-start gap-8 lg:gap-10 mb-12">

          {/* LEFT: User Info Block */}
          <div className="flex min-w-0 flex-col sm:flex-row items-start gap-6 md:gap-8">
             <div className="flex shrink-0 flex-col items-center gap-3">
               <div className="relative">
                 <UserAvatar
                   src={avatar}
                   alt="profile"
                   className="w-24 h-24 md:w-32 md:h-32 border-[3px] border-teal-500/80 object-cover shadow-lg bg-[#12181A]"
                   iconClassName="h-10 w-10 md:h-12 md:w-12"
                 />
                 <div className="absolute inset-0 rounded-full ring-1 ring-white/10"></div>
               </div>

               {isCurrentUser && (
                 <button
                   onClick={() => setShowEditModal(true)}
                   className="border border-gray-600 hover:border-teal-500/50 text-gray-400 hover:text-teal-300 bg-[#12181A] px-4 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition shadow-sm"
                 >
                   Edit Profile
                 </button>
               )}
             </div>

             <div className="flex min-w-0 flex-col justify-center">
                
                {/* Name */}
                <h1 className="mb-2 text-3xl md:text-4xl font-bold text-white tracking-tight">{name}</h1>

                {/* Circle + Verification */}
                {(circleName || user?.verificationStatus) && (
                  <div className="mb-4 flex items-center gap-3 flex-wrap">
                  {circleName && (
                    <span className="px-3 py-1.5 text-xs font-semibold bg-[#1A2326] text-gray-200 border border-gray-600/60 rounded-lg tracking-wide shadow-sm">
                      {circleName}
                    </span>
                  )}
                  {user?.verificationStatus && (
                    <span className="px-3 py-1.5 text-xs font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-400/30 rounded-lg tracking-wide">
                      ✓ Verified
                    </span>
                  )}
                  </div>
                )}
              
                {/* Interest Tags */}
                {interests.length > 0 && (
                  <div className="flex gap-2 flex-wrap max-w-lg mb-4">
                    {interests.slice(0, 5).map((tag) => (
                    <span 
                      key={tag} 
                      className="px-3 py-1 text-[11px] font-bold rounded-full border border-teal-500/10 bg-teal-900/20 text-teal-400 tracking-wider uppercase"
                    >
                       {tag}
                    </span>
                    ))}
                  </div>
                )}

                {/* Bio */}
                {bio && (
                  <p className="text-gray-300 text-base md:text-lg max-w-xl mb-4 font-light leading-relaxed">
                    {bio}
                  </p>
                )}

                {/* SOCIAL */}
                {hasContactDetails && (
                  <div className="flex flex-wrap gap-5 text-sm text-gray-400 font-medium">
                    {socialHandles.instagram && <p className="flex items-center gap-1 hover:text-white transition cursor-pointer"><span className="text-gray-600 font-bold">IG:</span> {socialHandles.instagram}</p>}
                    {socialHandles.linkedin && <p className="flex items-center gap-1 hover:text-white transition cursor-pointer"><span className="text-gray-600 font-bold">IN:</span> {socialHandles.linkedin}</p>}
                    {socialHandles.twitter && <p className="flex items-center gap-1 hover:text-white transition cursor-pointer"><span className="text-gray-600 font-bold">TW:</span> {socialHandles.twitter}</p>}
                    {user?.personal_email && <p className="flex items-center gap-1 hover:text-white transition cursor-pointer"><span className="text-gray-600 font-bold">✉</span> {user.personal_email}</p>}
                    {user?.institution_email && <p className="flex items-center gap-1 hover:text-white transition cursor-pointer"><span className="text-gray-600 font-bold">🏛</span> {user.institution_email}</p>}
                    {user?.phone && <p className="flex items-center gap-1 hover:text-white transition cursor-pointer"><span className="text-gray-600 font-bold">☏</span> {user.phone}</p>}
                  </div>
                )}
             </div>
          </div>

          {/* ================= STATS ================= */}
          <div className="grid w-full grid-cols-3 gap-3 sm:w-auto md:gap-4 shrink-0">
            <StatCard value={createdActivities.length} label="Created" />
            <StatCard value={joinedActivities.length} label="Joined" />
            <StatCard value={circle?.members_count || 0} label="Circle" />
          </div>
        </div>


        {/* ================= TABS ================= */}
        <div className="flex gap-6 border-b border-gray-700 mb-8">
          {["Hosted Scenes", "Joined Scenes"].map(tab => (
            <button 
              key={tab}
              onClick={() => setSelectedTab(tab)}
              className={`pb-2 transition-all ${
                selectedTab === tab 
                  ? "border-b-2 border-teal-500 font-semibold text-white" 
                  : "text-gray-400 hover:text-gray-300"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="mb-8 flex gap-3">
          {["Active", "Past"].map(filter => (
            <button
              key={filter}
              type="button"
              onClick={() => setSceneFilter(filter)}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                sceneFilter === filter
                  ? "border-teal-500/40 bg-teal-500/10 text-teal-300"
                  : "border-gray-700 bg-[#12181A] text-gray-400 hover:text-white"
              }`}
            >
              {filter} (
              {tabActivities.filter((activity) =>
                filter === "Past" ? activity.status === "COMPLETED" : activity.status !== "COMPLETED"
              ).length}
              )
            </button>
          ))}
        </div>

        {/* ================= CONTENT ================= */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedActivities.length > 0 ? (
            displayedActivities.map((a) => {
              const dateStr = a.time
                ? new Date(a.time).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                : "";
              return (
                <ActivityCard
                  key={a._id}
                  title={a.title}
                  status={a.status || "OPEN"}
                  description={a.description}
                  tags={a.tags || []}
                  meta={`${dateStr}${a.location ? " • " + a.location : ""}`}
                  onClick={() => navigate(`/scene/${a._id}`)}
                />
              );
            })
          ) : (
            <div className="text-gray-400 col-span-full">
              {sceneFilter === "Past"
                ? `No past ${selectedTab.toLowerCase()} yet`
                : `No ${selectedTab.toLowerCase()} yet`}
            </div>
          )}
        </div>

        {/* Logout */}
        {isCurrentUser && (
          <button
            onClick={() => { clearSession(); navigate("/"); }}
            className="fixed bottom-8 right-8 z-40 flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:text-red-400 border border-gray-800 hover:border-red-500/30 bg-[#12181A]/85 backdrop-blur-sm shadow-xl hover:scale-105 active:scale-95 transition-all duration-200"
          >
            <LogOut size={15} /> Log out
          </button>
        )}

      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <EditProfileModal
          user={user}
          onClose={() => setShowEditModal(false)}
          onSaved={(updatedUser) => {
            setUser(updatedUser);
            setShowEditModal(false);
          }}
        />
      )}
    </div>
  );
}
