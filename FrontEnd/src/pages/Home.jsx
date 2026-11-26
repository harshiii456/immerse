import { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import CircleBanner from "../components/CircleBanner"; 
import FilterTabs from "../components/FilterTabs";
import ActivityCard from "../components/ActivityCard";
import { getEventImage } from "../config/imageMapping";
import { Plus, PlusCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getAuthToken } from "../utils/session";

export default function Home() {
  const [selectedTab, setSelectedTab] = useState("all");
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const token = getAuthToken();
        const res = await fetch("http://localhost:5050/api/activities", {
          headers: { "Authorization": `Bearer ${token}` }
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          setError(errData.message || `Error ${res.status}`);
          setIsLoading(false);
          return;
        }

        const data = await res.json();
        const formattedActivities = (data || []).map(dbActivity => {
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
            isJoined: !!dbActivity.userJoined,
          };
        });
        setActivities(formattedActivities);
      } catch (err) {
        console.error("Fetch activities err:", err);
        setError("Could not connect to server.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchActivities();
  }, []);

  const activitiesWithImages = activities.map(activity => ({
    ...activity,
    image: getEventImage(activity.title, activity.tags || [])
  }));

  const typeTabs = [...new Set(activitiesWithImages.map(a => a.tag).filter(Boolean))]
    .map((type) => ({
      id: `type:${type}`,
      label: type
    }));

  const tagCounts = activitiesWithImages.reduce((counts, activity) => {
    (activity.tags || []).forEach((tag) => {
      const normalizedTag = String(tag || "").trim();
      if (!normalizedTag) return;
      const tagKey = normalizedTag.toLowerCase();
      counts[tagKey] = {
        label: normalizedTag.startsWith("#") ? normalizedTag : `#${normalizedTag}`,
        count: (counts[tagKey]?.count || 0) + 1
      };
    });
    return counts;
  }, {});

  const duplicateTagTabs = Object.entries(tagCounts)
    .filter(([, tagInfo]) => tagInfo.count > 1)
    .map(([tagKey, tagInfo]) => ({
      id: `tag:${tagKey}`,
      label: tagInfo.label
    }));

  const tabs = [...typeTabs, ...duplicateTagTabs];

  const filteredActivities = selectedTab === "all"
    ? activitiesWithImages
    : selectedTab.startsWith("type:")
      ? activitiesWithImages.filter(a => a.tag === selectedTab.replace("type:", ""))
      : activitiesWithImages.filter(a => 
        (a.tags || []).some(tag => String(tag || "").trim().toLowerCase() === selectedTab.replace("tag:", ""))
      );

  return (
    <div className="flex bg-[#000] min-h-screen">
      <Sidebar />

      <div className="flex-1">
        <Header />

        <div className="p-6">
          <CircleBanner />
          
          {isLoading ? (
            <div className="flex items-center justify-center py-24">
              <div className="w-8 h-8 rounded-full border-2 border-teal-500 border-t-transparent animate-spin" />
            </div>
          ) : error ? (
            <div className="mt-10 text-center py-16 text-gray-500">
              <p className="text-lg font-semibold text-red-400 mb-2">Could not load scenes</p>
              <p className="text-sm">{error}</p>
              {error.includes("circle") && (
                <button
                  onClick={() => navigate("/setup-profile")}
                  className="mt-6 px-6 py-3 bg-teal-500 hover:bg-teal-400 text-white font-semibold rounded-xl transition"
                >
                  Complete Profile Setup
                </button>
              )}
            </div>
          ) : filteredActivities.length === 0 ? (
            <div className="mt-10 text-center py-20 text-gray-500">
              <PlusCircle size={48} className="mx-auto mb-4 text-gray-700" />
              <p className="text-xl font-semibold text-white mb-2">No scenes yet</p>
              <p className="text-sm mb-6">Be the first to create one in your circle!</p>
              <button
                onClick={() => navigate("/create")}
                className="px-6 py-3 bg-teal-500 hover:bg-teal-400 text-white font-semibold rounded-xl transition"
              >
                Create a Scene
              </button>
            </div>
          ) : (
            <>
              <FilterTabs tabs={tabs} selectedTab={selectedTab} onSelectTab={setSelectedTab} />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
                {filteredActivities.map((a, i) => (
                  <ActivityCard key={a.id || i} {...a} />
                ))}
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate("/create")}
          aria-label="Create scene"
          title="Create scene"
          className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-xl shadow-teal-900/30 transition hover:bg-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-300 focus:ring-offset-2 focus:ring-offset-black"
        >
          <Plus size={28} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
