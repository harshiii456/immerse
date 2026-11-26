import { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import { Check, X, Loader } from "lucide-react";
import { getAuthToken } from "../utils/session";
import UserAvatar from "../components/UserAvatar";

export default function RequestsPage() {
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null); // id of request being actioned
  const token = getAuthToken();

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const res = await fetch("http://localhost:5050/api/requests/host", {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          setError(err.message || `Error ${res.status}`);
          return;
        }
        const data = await res.json();
        setRequests(data || []);
      } catch (err) {
        console.error("Requests fetch error:", err);
        setError("Could not connect to server.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchRequests();
  }, [token]);

  const updateRequest = async (reqId, status) => {
    setActionLoading(reqId);
    try {
      const res = await fetch(`http://localhost:5050/api/requests/${reqId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        setRequests(prev => prev.filter(r => r._id !== reqId));
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.message || "Action failed");
      }
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="flex bg-[#000] min-h-screen text-white font-sans">
      <Sidebar />

      <div className="flex-1 overflow-y-auto pb-10">
        <Header />

        <div className="px-6 py-8 md:px-10 max-w-5xl mx-auto">
          {/* Page Header */}
          <div className="mb-10">
            <h1 className="text-3xl font-bold text-white mb-2 tracking-tight" style={{ fontFamily: "Inter, system-ui, sans-serif" }}>Join Requests</h1>
            <p className="text-gray-400 font-medium">Review and manage pending requests for your scenes.</p>
          </div>

          {/* Content Card */}
          <div className="bg-[#12181A] rounded-[2rem] border border-gray-500/10 p-6 md:p-10 shadow-2xl">
            
            {isLoading ? (
              <div className="flex items-center justify-center py-20 gap-3 text-gray-400">
                <Loader size={22} className="animate-spin" />
                <span>Loading requests...</span>
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                <p className="text-red-400 font-semibold mb-2">Failed to load requests</p>
                <p className="text-sm">{error}</p>
              </div>
            ) : requests.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                <div className="w-20 h-20 bg-[#1A2326] rounded-full flex items-center justify-center mb-4 border border-gray-700/50">
                  <Check size={32} className="text-teal-900" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">You're all caught up!</h3>
                <p>No pending join requests.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {requests.map((req) => {
                  const requester = req.userId || {};
                  const activity = req.activityId || {};
                  const name = requester.name || "Unknown User";
                  const avatar = requester.profilePhoto || "";
                  const sceneTitle = activity.title || "Unknown Scene";
                  const timeAgo = req.createdAt
                    ? new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
                        Math.round((new Date(req.createdAt) - Date.now()) / 3600000),
                        "hour"
                      )
                    : "";

                  return (
                    <div key={req._id} className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-[#1A2326] p-6 rounded-2xl border border-gray-700/50 hover:border-gray-600 transition shadow-lg">
                      
                      {/* User & Request Info */}
                      <div className="flex items-start gap-4 md:gap-6">
                        <UserAvatar
                          src={avatar}
                          alt={name}
                          className="w-16 h-16 object-cover shadow-md border-2 border-gray-700"
                          iconClassName="h-7 w-7"
                        />
                        <div className="flex flex-col justify-center">
                          <div className="flex items-baseline gap-2 mb-1">
                            <h3 className="font-semibold text-lg text-white">{name}</h3>
                            {timeAgo && <span className="text-xs text-gray-500 font-medium">&bull; {timeAgo}</span>}
                          </div>
                          <p className="text-sm text-gray-400 mb-2">{requester.bio || "No bio"}</p>
                          <p className="text-sm">
                            Requested to join <span className="font-semibold text-teal-300">"{sceneTitle}"</span>
                          </p>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-3 md:w-auto w-full border-t border-gray-700/50 md:border-none pt-4 md:pt-0 mt-2 md:mt-0">
                        <button 
                          onClick={() => updateRequest(req._id, "REJECTED")}
                          disabled={actionLoading === req._id}
                          className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold text-gray-400 bg-[#12181A] hover:text-white hover:bg-red-500/20 hover:border-red-500/30 border border-gray-700/50 transition disabled:opacity-50"
                        >
                          <X size={18} /> Reject
                        </button>
                        <button 
                          onClick={() => updateRequest(req._id, "APPROVED")}
                          disabled={actionLoading === req._id}
                          className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-bold text-teal-900 bg-teal-400 hover:bg-teal-300 transition shadow-[0_0_15px_rgba(20,184,166,0.3)] disabled:opacity-50"
                        >
                          {actionLoading === req._id ? <Loader size={18} className="animate-spin" /> : <Check size={18} />} Approve
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
