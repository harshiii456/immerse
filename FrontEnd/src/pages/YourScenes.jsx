import { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import ActivityCard from "../components/ActivityCard";
import { getEventImage } from "../config/imageMapping";
import { AlertTriangle, PlusCircle, Users, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getAuthToken } from "../utils/session";

export default function YourScenes() {
  const [selectedTab, setSelectedTab] = useState("Created"); // "Created" | "Joined"
  const [createdActivities, setCreatedActivities] = useState([]);
  const [joinedActivities, setJoinedActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingSceneId, setDeletingSceneId] = useState(null);
  const [pendingDeleteScene, setPendingDeleteScene] = useState(null);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchMyActivities = async () => {
      try {
        const token = getAuthToken();
        const res = await fetch("http://localhost:5050/api/activities/me", {
          headers: { "Authorization": `Bearer ${token}` }
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          setError(errData.message || `Error ${res.status}`);
          setIsLoading(false);
          return;
        }

        const data = await res.json();
        const mapActivity = dbActivity => {
          const parsedDate = new Date(dbActivity.time);
          const timeStr = isNaN(parsedDate)
            ? dbActivity.time
            : parsedDate.toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

          return {
            id: dbActivity._id,
            title: dbActivity.title || "Untitled",
            time: timeStr,
            location: dbActivity.location || "TBA",
            progress: dbActivity.participantCount || 0,
            capacity: dbActivity.maxParticipants || 10,
            tag: dbActivity.activity_type || "PUBLIC",
            tags: dbActivity.tags || [],
            image: getEventImage(dbActivity.title, dbActivity.tags || []),
            isJoined: true,
            status: dbActivity.status || "OPEN"
          };
        };

        setCreatedActivities((data.created || []).map(mapActivity));
        setJoinedActivities((data.joined || []).map(mapActivity));
      } catch (err) {
        console.error("Fetch activities err:", err);
        setError("Could not connect to server.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchMyActivities();
  }, []);

  useEffect(() => {
    if (!notice) return undefined;

    const timeout = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timeout);
  }, [notice]);

  const handleDeleteScene = (activityId) => {
    const activity = createdActivities.find((scene) => scene.id === activityId);
    if (activity) {
      setPendingDeleteScene(activity);
    }
  };

  const confirmDeleteScene = async () => {
    if (!pendingDeleteScene) return;

    const activityId = pendingDeleteScene.id;
    setDeletingSceneId(activityId);
    try {
      const token = getAuthToken();
      const res = await fetch(`http://localhost:5050/api/activities/${activityId}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setNotice({
          type: "error",
          message: errData.message || `Failed to delete scene. Status: ${res.status}`
        });
        return;
      }

      setCreatedActivities((activities) => activities.filter((activity) => activity.id !== activityId));
      setPendingDeleteScene(null);
      setNotice({ type: "success", message: "Scene deleted successfully." });
    } catch (err) {
      console.error("Delete scene err:", err);
      setNotice({ type: "error", message: "Could not connect to server." });
    } finally {
      setDeletingSceneId(null);
    }
  };

  const activeCreatedActivities = createdActivities.filter((activity) => activity.status !== "COMPLETED");
  const activeJoinedActivities = joinedActivities.filter((activity) => activity.status !== "COMPLETED");
  const displayedActivities = selectedTab === "Created" ? activeCreatedActivities : activeJoinedActivities;

  return (
    <div className="flex bg-[#000] min-h-screen font-sans">
      <Sidebar />
      <div className="flex-1 overflow-y-auto">
        <Header />

        <div className="p-6 md:p-10 max-w-7xl mx-auto">
          {notice && (
            <div
              className={`fixed right-6 top-6 z-50 flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl ${
                notice.type === "success"
                  ? "border-teal-500/30 bg-teal-950 text-teal-100"
                  : "border-red-500/30 bg-red-950 text-red-100"
              }`}
            >
              <p className="flex-1 text-sm font-medium">{notice.message}</p>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-current opacity-70 transition hover:opacity-100"
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {pendingDeleteScene && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-2xl border border-red-500/20 bg-[#12181A] p-6 shadow-2xl">
                <div className="mb-5 flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-300">
                    <AlertTriangle size={22} />
                  </span>
                  <div>
                    <h2 className="text-xl font-bold text-white">Delete scene?</h2>
                    <p className="mt-2 text-sm leading-6 text-gray-400">
                      This will permanently remove "{pendingDeleteScene.title}" for everyone in your circle.
                    </p>
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setPendingDeleteScene(null)}
                    disabled={deletingSceneId === pendingDeleteScene.id}
                    className="rounded-xl border border-gray-700 px-5 py-3 text-sm font-semibold text-gray-300 transition hover:border-gray-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={confirmDeleteScene}
                    disabled={deletingSceneId === pendingDeleteScene.id}
                    className="rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deletingSceneId === pendingDeleteScene.id ? "Deleting..." : "Delete Scene"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Header Area */}
          <div className="mb-8">
            <h1 className="text-3xl lg:text-4xl font-bold text-white tracking-tight flex items-center gap-3">
              <Users className="text-teal-500" size={32} />
              Your Scenes
            </h1>
            <p className="text-gray-400 mt-2 text-lg">Manage the activities you're hosting and attending.</p>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-24">
              <div className="w-8 h-8 rounded-full border-2 border-teal-500 border-t-transparent animate-spin" />
            </div>
          ) : error ? (
            <div className="mt-10 text-center py-16 bg-[#12181A] rounded-2xl border border-red-500/20">
              <p className="text-lg font-semibold text-red-400 mb-2">Could not load scenes</p>
              <p className="text-gray-400">{error}</p>
            </div>
          ) : (
            <>
              {/* Custom Tabs */}
              <div className="flex gap-4 mb-8 border-b border-gray-800 pb-2">
                {["Created", "Joined"].map(tab => (
                  <button 
                    key={tab}
                    onClick={() => setSelectedTab(tab)}
                    className={`pb-2 px-4 font-semibold text-lg transition-all border-b-2 ${
                      selectedTab === tab 
                        ? "border-teal-500 text-teal-400" 
                        : "border-transparent text-gray-500 hover:text-gray-300"
                    }`}
                  >
                    {tab} ({tab === "Created" ? activeCreatedActivities.length : activeJoinedActivities.length})
                  </button>
                ))}
              </div>

              {/* Feed Content */}
              {displayedActivities.length === 0 ? (
                <div className="mt-10 text-center py-24 bg-[#12181A] rounded-2xl border border-gray-800/50 shadow-inner">
                  <div className="flex justify-center mb-6">
                     <span className="p-5 bg-teal-900/20 rounded-full">
                       {selectedTab === "Created" ? <PlusCircle size={48} className="text-teal-500" /> : <Users size={48} className="text-teal-500" />}
                     </span>
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">
                    {selectedTab === "Created" ? "You haven't created any scenes yet" : "You haven't joined any scenes"}
                  </h3>
                  <p className="text-gray-400 mb-8 max-w-md mx-auto">
                    {selectedTab === "Created"
                      ? "Start hosting events, study sessions, and hangouts in your circle."
                      : "Explore the Home page to find exciting upcoming activities."}
                  </p>
                  
                  <button
                    onClick={() => navigate(selectedTab === "Created" ? "/create" : "/home")}
                    className="px-8 py-4 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl transition shadow-[0_0_20px_rgba(20,184,166,0.2)]"
                  >
                    {selectedTab === "Created" ? "Create a Scene" : "Explore Scenes"}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {displayedActivities.map((a, i) => (
                    <ActivityCard
                      key={a.id || i}
                      {...a}
                      onDelete={selectedTab === "Created" ? handleDeleteScene : undefined}
                      isDeleting={deletingSceneId === a.id}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
