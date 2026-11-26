import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import { ArrowLeft, Calendar, MapPin, ChevronRight, Pencil, Lock, Globe, Clock, Minus, Plus, Loader, X, MessageCircle } from "lucide-react";
import { getEventImage } from "../config/imageMapping";
import { getAuthToken, getCurrentUserId, getCurrentUserName } from "../utils/session";
import UserAvatar from "../components/UserAvatar";

function getCurrentDateTimeInputValue() {
  const now = new Date();
  const timezoneOffset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - timezoneOffset).toISOString().slice(0, 16);
}

function toDateTimeLocalValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const timezoneOffset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - timezoneOffset).toISOString().slice(0, 16);
}

function EditSceneModal({ scene, participantCount, onClose, onSaved }) {
  const [title, setTitle] = useState(scene.title || "");
  const [description, setDescription] = useState(scene.description || "");
  const [time, setTime] = useState(toDateTimeLocalValue(scene.time));
  const [joinBy, setJoinBy] = useState(toDateTimeLocalValue(scene.join_by));
  const [location, setLocation] = useState(scene.location || "");
  const [activityType, setActivityType] = useState(scene.activity_type || "PUBLIC");
  const [tags, setTags] = useState((scene.tags || []).map((tag) => (tag.startsWith("#") ? tag : `#${tag}`)));
  const [participants, setParticipants] = useState(scene.maxParticipants || Math.max(participantCount, 1));
  const [isAddingTag, setIsAddingTag] = useState(false);
  const [newTagInputValue, setNewTagInputValue] = useState("");
    const [isSaving, setIsSaving] = useState(false);

  const nowInputValue = getCurrentDateTimeInputValue();
  const minParticipants = Math.max(participantCount, 1);
  const maxParticipants = 999;

  const handleAddTag = () => {
    const trimmed = newTagInputValue.trim();
    if (!trimmed) {
      setIsAddingTag(false);
      return;
    }

    const formattedTag = (trimmed.startsWith("#") ? trimmed : `#${trimmed}`).slice(0, 50);
    if (!tags.includes(formattedTag)) {
      setTags((current) => [...current, formattedTag]);
    }
    setNewTagInputValue("");
    setIsAddingTag(false);
  };

  const handleParticipantsInputChange = (e) => {
    const rawValue = e.target.value;
    if (rawValue === "") {
      setParticipants("");
      return;
    }

    const numericValue = Number(rawValue);
    if (Number.isNaN(numericValue)) return;
    setParticipants(Math.min(maxParticipants, Math.max(minParticipants, numericValue)));
  };

  const handleParticipantsBlur = () => {
    if (participants === "") {
      setParticipants(Math.max(scene.maxParticipants || 12, minParticipants));
      return;
    }

    setParticipants((current) => Math.min(maxParticipants, Math.max(minParticipants, Number(current) || minParticipants)));
  };

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim() || !location.trim() || !time) {
      alert("Please fill in all required fields.");
      return;
    }

    if (participants === "" || Number.isNaN(Number(participants)) || Number(participants) < minParticipants) {
      alert(`Max participants must be at least ${minParticipants}.`);
      return;
    }

    const scheduledTime = new Date(time);
    const joinDeadline = joinBy ? new Date(joinBy) : null;
    const now = new Date();

    if (Number.isNaN(scheduledTime.getTime()) || scheduledTime < now) {
      alert("Scheduled time cannot be in the past.");
      return;
    }

    if (joinDeadline && (Number.isNaN(joinDeadline.getTime()) || joinDeadline < now)) {
      alert("Join-by deadline cannot be in the past.");
      return;
    }

    if (joinDeadline && joinDeadline > scheduledTime) {
      alert("Join-by deadline must be before the scheduled time.");
      return;
    }

    setIsSaving(true);
    try {
      const token = getAuthToken();
      const res = await fetch(`http://localhost:5050/api/activities/${scene._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          activity_type: activityType,
          time: new Date(time).toISOString(),
          join_by: joinBy ? new Date(joinBy).toISOString() : null,
          location: location.trim(),
          maxParticipants: Number(participants),
          tags: tags.map((tag) => tag.replace("#", "").trim())
        })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.message || "Failed to update scene.");
        return;
      }

      const updated = await res.json();
      onSaved(updated);
    } catch (error) {
      console.error("Update scene error:", error);
      alert("Network error. Try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-3xl rounded-3xl border border-gray-700/50 bg-[#12181A] shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-gray-800 px-6 py-5">
          <div>
            <h2 className="text-xl font-bold text-white">Edit Scene</h2>
            <p className="mt-1 text-sm text-gray-400">Update the event details visible to your circle.</p>
          </div>
          <button type="button" onClick={onClose} className="text-gray-500 transition hover:text-white">
            <X size={20} />
          </button>
        </div>

        <div className="max-h-[80vh] overflow-y-auto px-6 py-6">
          <div className="mb-6">
            <label className="mb-3 block text-xs font-bold uppercase tracking-widest text-gray-500">Scene Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={50} className="w-full rounded-xl border border-gray-700/50 bg-[#1A2326] p-4 text-white outline-none transition focus:border-teal-500" />
          </div>

          <div className="mb-6">
            <label className="mb-3 block text-xs font-bold uppercase tracking-widest text-gray-500">Description</label>
            <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full resize-none rounded-xl border border-gray-700/50 bg-[#1A2326] p-4 text-white outline-none transition focus:border-teal-500" />
          </div>

          <div className="mb-6">
            <label className="mb-3 block text-xs font-bold uppercase tracking-widest text-gray-500">Visibility</label>
            <div className="flex gap-3">
              <button type="button" onClick={() => setActivityType("PUBLIC")} className={`flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition ${activityType === "PUBLIC" ? "border-teal-500/30 bg-teal-500/10 text-teal-300" : "border-gray-700/50 bg-[#1A2326] text-gray-500 hover:text-white"}`}>
                <Globe size={16} /> Public
              </button>
              <button type="button" onClick={() => setActivityType("PRIVATE")} className={`flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition ${activityType === "PRIVATE" ? "border-amber-500/30 bg-amber-500/10 text-amber-300" : "border-gray-700/50 bg-[#1A2326] text-gray-500 hover:text-white"}`}>
                <Lock size={16} /> Private
              </button>
            </div>
          </div>

          <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <label className="mb-3 block text-xs font-bold uppercase tracking-widest text-gray-500">Scheduled Time</label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-5">
                  <Clock size={20} className="text-teal-500" />
                </div>
                <input type="datetime-local" value={time} onChange={(e) => setTime(e.target.value)} min={nowInputValue} className="w-full rounded-xl border border-gray-700/50 bg-[#1A2326] py-4 pl-14 pr-4 text-white outline-none transition focus:border-teal-500" />
              </div>
            </div>

            <div>
              <label className="mb-3 block text-xs font-bold uppercase tracking-widest text-gray-500">Max Participants</label>
              <div className="flex h-[58px] items-center justify-between rounded-xl border border-gray-700/50 bg-[#1A2326] p-2">
                <button type="button" onClick={() => setParticipants((current) => Math.max(minParticipants, (Number(current) || minParticipants) - 1))} className="flex h-full w-12 items-center justify-center rounded-lg text-teal-400 transition hover:bg-[#253236]">
                  <Minus size={20} />
                </button>
                <input type="number" inputMode="numeric" min={minParticipants} max={maxParticipants} value={participants} onChange={handleParticipantsInputChange} onBlur={handleParticipantsBlur} className="h-full w-20 border-0 bg-transparent px-2 text-center text-lg font-bold text-white outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
                <button type="button" onClick={() => setParticipants((current) => Math.min(maxParticipants, (Number(current) || minParticipants) + 1))} className="flex h-full w-12 items-center justify-center rounded-lg text-teal-400 transition hover:bg-[#253236]">
                  <Plus size={20} />
                </button>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <label className="mb-3 block text-xs font-bold uppercase tracking-widest text-gray-500">Join By Deadline</label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-5">
                <Clock size={20} className="text-gray-600" />
              </div>
              <input type="datetime-local" value={joinBy} onChange={(e) => setJoinBy(e.target.value)} min={nowInputValue} max={time || undefined} className="w-full rounded-xl border border-gray-700/50 bg-[#1A2326] py-4 pl-14 pr-4 text-white outline-none transition focus:border-teal-500" />
            </div>
          </div>

          <div className="mb-6">
            <label className="mb-3 block text-xs font-bold uppercase tracking-widest text-gray-500">Location</label>
            <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={50} className="w-full rounded-xl border border-gray-700/50 bg-[#1A2326] p-4 text-white outline-none transition focus:border-teal-500" />
          </div>

          <div>
            <label className="mb-3 block text-xs font-bold uppercase tracking-widest text-gray-500">Tags</label>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <button key={tag} type="button" onClick={() => setTags((current) => current.filter((item) => item !== tag))} className="rounded-full border border-teal-500/20 bg-teal-500/10 px-3 py-1 text-xs font-semibold text-teal-300 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-200">
                  {tag}
                </button>
              ))}
              {isAddingTag ? (
                <input
                  autoFocus
                  value={newTagInputValue}
                  onChange={(e) => setNewTagInputValue(e.target.value)}
                  onBlur={handleAddTag}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  className="rounded-full border border-gray-700 bg-[#1A2326] px-3 py-1 text-xs font-semibold text-white outline-none transition focus:border-teal-500"
                />
              ) : (
                <button type="button" onClick={() => setIsAddingTag(true)} className="rounded-full border border-dashed border-gray-700 px-3 py-1 text-xs font-semibold text-gray-400 transition hover:border-teal-500/40 hover:text-teal-300">
                  + Add Tag
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-800 px-6 py-4">
          <button type="button" onClick={onClose} className="rounded-xl border border-gray-700 px-5 py-3 text-sm font-semibold text-gray-300 transition hover:border-gray-500 hover:text-white">Cancel</button>
          <button type="button" onClick={handleSubmit} disabled={isSaving} className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-500 disabled:cursor-not-allowed disabled:opacity-50">
            {isSaving ? <Loader size={16} className="animate-spin" /> : <Pencil size={16} />}
            {isSaving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SceneDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [scene, setScene] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [userRequestStatus, setUserRequestStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    const fetchScene = async () => {
      try {
        const token = getAuthToken();
        const res = await fetch(`http://localhost:5050/api/activities/${id}`, {
          headers: { "Authorization": `Bearer ${token}` }
        });

        if (!res.ok) {
          console.warn("Fetch scene returned status:", res.status);
          setIsLoading(false);
          return;
        }

        const data = await res.json();
        setScene(data.activity);
        setParticipants(data.participants || []);
        setUserRequestStatus(data.userRequestStatus || null);
      } catch (err) {
        console.error("Error fetching scene detail:", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchScene();
  }, [id]);

  if (isLoading) return <div className="min-h-screen bg-[#000] text-white flex items-center justify-center">Loading Scene...</div>;
  if (!scene) return <div className="min-h-screen bg-[#000] text-white flex items-center justify-center">Scene not found</div>;

  const parsedTime = new Date(scene.time);
  const dateStr = parsedTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const timeStr = parsedTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const imageUrl = getEventImage(scene.title, scene.tags || []);

  const locationParts = (scene.location || "").split(",").map(part => part.trim());
  const locationHeadline = locationParts[0] || "Unknown location";
  const locationSub = locationParts[1] || "Building";
  const descriptionParagraphs = scene.description
    ? scene.description.split("\n").map((paragraph) => paragraph.trim()).filter(Boolean)
    : ["No description provided."];

  const loggedInUserId = getCurrentUserId();
  const meAsParticipant = participants.find(p => p.userId && p.userId._id === loggedInUserId);
  const isMember = !!meAsParticipant;
  const isHost = isMember && meAsParticipant.role === 'HOST';
  const statusStyles = {
    OPEN: "bg-teal-900/60 text-teal-200 border-teal-500/30",
    FULL: "bg-amber-900/60 text-amber-200 border-amber-500/30",
    COMPLETED: "bg-violet-900/60 text-violet-200 border-violet-500/30",
    CANCELLED: "bg-red-900/60 text-red-200 border-red-500/30"
  };

  const handleJoin = async () => {
    setIsJoining(true);
    try {
      const token = getAuthToken();

      if (scene.activity_type === "PUBLIC") {
        const res = await fetch(`http://localhost:5050/api/activities/${id}/join`, {
          method: "POST",
          headers: { "Authorization": `Bearer ${token}` }
        });

        if (res.ok) {
           await res.json();
           // Just add a dummy participant state to trigger UI update, or refetch
           setParticipants(prev => [...prev, { userId: { _id: loggedInUserId, name: getCurrentUserName() }, role: "MEMBER" }]);
           alert("Successfully joined the scene!");
        } else {
           const err = await res.json();
           alert(err.message || "Failed to join");
        }
      } else {
        const res = await fetch(`http://localhost:5050/api/requests`, {
          method: "POST",
          headers: { 
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ activityId: id })
        });

        if (res.ok) {
           setUserRequestStatus("PENDING");
           alert("Join request sent successfully!");
        } else {
           const err = await res.json();
           alert(err.message || "Failed to send request");
        }
      }
    } catch (err) {
      console.error(err);
      alert("Network error. Try again.");
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="flex bg-[#000] min-h-screen text-white font-sans">
      <Sidebar />
      <div className="flex-1 overflow-y-auto pb-16">
        <Header />
        
        <div className="max-w-6xl mx-auto px-6 py-6 lg:px-10">
          <button 
            onClick={() => navigate(-1)} 
            className="flex items-center gap-2 text-gray-400 hover:text-white transition mb-8 font-medium"
          >
            <ArrowLeft size={18} /> Back to Hub
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* MAIN CARD */}
            <div className="lg:col-span-2 flex flex-col">
              <div className="bg-[#12181A] rounded-[2rem] border border-gray-500/10 overflow-hidden shadow-2xl">
                
                {/* Hero Image */}
                <div className="relative h-64 md:h-[280px] w-full bg-gray-900 border-b border-gray-800">
                  <img src={imageUrl} alt={scene.title} className="w-full h-full object-cover opacity-[0.80]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#12181A] via-[#12181A]/20 to-transparent"></div>
                  
                  {/* Tags */}
                  <div className="absolute top-6 left-8 flex flex-wrap gap-3">
                    {(scene.tags || [scene.activity_type || "ACTIVITY"]).map(tag => (
                      <span key={tag} className="bg-[#1A2326]/70 backdrop-blur-md border border-gray-500/20 text-gray-300 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase shadow-lg">
                        {tag}
                      </span>
                    ))}
                    <span className={`backdrop-blur-md border px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase shadow-lg ${statusStyles[scene.status] || "bg-[#1A2326]/70 text-gray-300 border-gray-500/20"}`}>
                      {scene.status || "OPEN"}
                    </span>
                  </div>
                  
                  {/* Title */}
                  <div className="absolute bottom-8 left-8 right-8">
                    <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight leading-tight" style={{ fontFamily: "Inter, system-ui, sans-serif" }}>
                      {scene.title}
                    </h1>
                  </div>
                </div>

                {/* Info & Action Row */}
                <div className="p-6 md:px-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-8 border-b border-gray-800">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full md:w-auto">
                    
                    {/* Date/Time */}
                    <div className="flex items-center gap-5">
                      <div className="p-4 bg-[#1A2326] rounded-2xl shadow-inner border border-gray-700/50">
                        <Calendar className="text-teal-500" size={28} />
                      </div>
                      <div>
                        <p className="text-[11px] text-gray-500 font-bold tracking-widest uppercase mb-1">Date & Time</p>
                        <p className="font-semibold text-white text-lg">{dateStr},</p>
                        <p className="font-medium text-gray-300 text-sm">{timeStr}</p>
                      </div>
                    </div>
                    
                    {/* Location */}
                    <div className="flex items-center gap-5">
                      <div className="p-4 bg-[#1A2326] rounded-2xl shadow-inner border border-gray-700/50">
                        <MapPin className="text-teal-500" size={28} />
                      </div>
                      <div>
                        <p className="text-[11px] text-gray-500 font-bold tracking-widest uppercase mb-1">Location</p>
                        <p className="font-semibold text-white text-lg">{locationHeadline}</p>
                        <p className="font-medium text-gray-300 text-sm">{locationSub}</p>
                      </div>
                    </div>
                  </div>

                  {/* Join Button */}
                  {isHost ? (
                    scene.status !== "COMPLETED" && scene.status !== "CANCELLED" && (
                      <button
                        type="button"
                        onClick={() => setShowEditModal(true)}
                        className="flex w-full items-center justify-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-10 py-5 text-lg font-bold text-teal-300 transition hover:bg-teal-500/20 md:w-auto"
                      >
                        <Pencil size={18} /> Edit Scene
                      </button>
                    )
                  ) : (
                    <>
                      {isMember ? (
                         <div className="w-full md:w-auto px-10 py-5 rounded-full font-bold text-lg text-teal-400 bg-teal-900/20 border border-teal-500/20 text-center cursor-not-allowed">
                           Joined
                         </div>
                      ) : userRequestStatus === 'PENDING' ? (
                         <div className="w-full md:w-auto px-10 py-5 rounded-full font-bold text-lg text-amber-400 bg-amber-900/20 border border-amber-500/20 text-center cursor-not-allowed tracking-wide shadow-md">
                           Request Pending
                         </div>
                      ) : (
                        <button 
                          onClick={handleJoin}
                          disabled={isJoining || (scene.maxParticipants && participants.length >= scene.maxParticipants)}
                          className="w-full md:w-auto px-10 py-5 rounded-full font-bold text-lg text-white bg-teal-500 hover:bg-teal-400 transition shadow-[0_0_20px_rgba(20,184,166,0.25)] hover:shadow-[0_0_30px_rgba(20,184,166,0.4)] tracking-wide disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isJoining ? "Processing..." : (scene.maxParticipants && participants.length >= scene.maxParticipants) ? "Scene Full" : scene.activity_type === "PUBLIC" ? "Join Scene" : "Request to Join"}
                        </button>
                      )}
                    </>
                  )}
                </div>

                {/* Description */}
                <div className="p-6 md:p-8">
                  <h2 className="text-2xl font-bold mb-6 text-white tracking-tight">Description</h2>
                  <div className="space-y-4">
                    {descriptionParagraphs.map((paragraph, index) => (
                      <p key={index} className="text-gray-300 leading-relaxed text-lg font-light">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </div>

                {/* Chat CTA — only for participants */}
                {(isMember || isHost) && (
                  <div className="mx-6 mb-6 md:mx-8 flex items-center justify-between gap-4 rounded-2xl border border-teal-500/15 bg-teal-500/5 px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-teal-500/10">
                        <MessageCircle size={18} className="text-teal-400" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-white">Scene Group Chat</p>
                        <p className="text-xs text-gray-500 mt-0.5">Chat with everyone in this scene</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/messages?event=${id}`)}
                      className="flex-shrink-0 rounded-xl border border-teal-500/25 bg-teal-500/10 px-4 py-2 text-sm font-semibold text-teal-300 transition hover:bg-teal-500/20 hover:border-teal-500/40"
                    >
                      Open Chat →
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* SIDEBAR CARD */}
            <div className="lg:col-span-1 lg:self-start lg:sticky lg:top-6">
              <div className="bg-[#12181A] rounded-[2rem] border border-gray-500/10 p-6 shadow-2xl flex flex-col h-fit">
                
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-2xl font-bold text-white tracking-tight">Participants</h2>
                  <span className="bg-teal-900/30 text-teal-400 text-[13px] font-bold px-4 py-1.5 rounded-full border border-teal-500/20">
                    {participants.length} / {scene.maxParticipants}
                  </span>
                </div>

                <div className="flex flex-col gap-6">
                  {participants.length === 0 ? (
                    <p className="text-gray-500 text-sm text-center py-4">No participants yet.</p>
                  ) : participants.slice(0, 5).map((p, idx) => {
                    const user = p.userId || {};
                    const name = user.name || "Unknown";
                    const img = user.profilePhoto || "";
                    return (
                      <div 
                        key={idx} 
                        onClick={() => navigate(`/profile/${user._id}`)}
                        className="flex items-center justify-between group cursor-pointer hover:bg-[#1A2326] p-3 -mx-3 rounded-2xl transition duration-300 border border-transparent hover:border-gray-700/50"
                      >
                        <div className="flex items-center gap-4">
                          <UserAvatar
                            src={img}
                            alt={name}
                            className="w-14 h-14 object-cover shadow-md border-2 border-transparent group-hover:border-teal-400 transition"
                            iconClassName="h-6 w-6"
                          />
                          <div>
                            <p className="font-semibold text-white text-[15px]">{name}</p>
                            <p className="text-xs text-gray-500 font-medium mt-0.5">{p.role || "Member"}</p>
                          </div>
                        </div>
                        <ChevronRight className="text-gray-600 group-hover:text-teal-400 transition" size={20} />
                      </div>
                    );
                  })}
                </div>

                <div className="mt-8 pt-6 border-t border-gray-800">
                  <button className="w-full font-bold text-[15px] text-teal-400 hover:text-white transition tracking-wide text-center">
                    View All Members
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && scene && (
        <EditSceneModal
          scene={scene}
          participantCount={participants.length}
          onClose={() => setShowEditModal(false)}
          onSaved={(updatedScene) => {
            setScene(updatedScene);
            setShowEditModal(false);
          }}
        />
      )}
    </div>
  );
}
