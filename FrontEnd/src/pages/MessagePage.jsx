import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import EventChat from "../components/EventChat";
import { getAuthToken } from "../utils/session";
import { MessageCircle, Search, SlidersHorizontal, SquarePen, Calendar, MapPin, ChevronDown, ChevronRight } from "lucide-react";
import { getEventImage } from "../config/imageMapping";

function formatRelativeTime(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function MessagePage() {
  const [events, setEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isActiveCollapsed, setIsActiveCollapsed] = useState(false);
  const [isPastCollapsed, setIsPastCollapsed] = useState(true);
  const [searchParams] = useSearchParams();

  const fetchMyEvents = async () => {
    try {
      const token = getAuthToken();
      const res = await fetch("http://localhost:5050/api/activities/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const all = [...(data.created || []), ...(data.joined || [])];
        // Sort events by event time descending
        all.sort((a, b) => new Date(a.time) - new Date(b.time));
        setEvents(all);
      }
    } catch (err) {
      console.error("Failed to load events:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMyEvents();
  }, []);

  // Auto-select event when coming from a deep-link (?event=<id>)
  useEffect(() => {
    const eventId = searchParams.get("event");
    if (eventId && events.length > 0 && !selectedEvent) {
      const match = events.find((e) => e._id === eventId);
      if (match) setSelectedEvent(match);
    }
  }, [events, searchParams, selectedEvent]);

  // Filter events based on search query
  const filteredEvents = events.filter((e) =>
    e.title?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeEvents = filteredEvents.filter((e) => e.status !== "COMPLETED");
  const completedEvents = filteredEvents.filter((e) => e.status === "COMPLETED");

  const renderEventCard = (event, isPast = false) => {
    const isSelected = selectedEvent?._id === event._id;
    const bgImage = getEventImage(event.title, event.tags || []);

    let lastMsgName = "";
    let lastMsgText = "No messages yet";
    let msgTime = "";
    const unreadCount = 0;

    if (event.latestMessage) {
      lastMsgName = event.latestMessage.sender?.name?.split(" ")[0] || "";
      lastMsgText = event.latestMessage.text;
      msgTime = formatRelativeTime(event.latestMessage.createdAt);
    } else {
      const baseTime = event.time || event.createdAt;
      if (baseTime && !isNaN(Date.parse(baseTime))) {
        msgTime = formatRelativeTime(baseTime);
      }
    }

    return (
      <button
        key={event._id}
        type="button"
        onClick={() => setSelectedEvent(event)}
        className={`w-full text-left relative flex items-center gap-3.5 px-4 py-4 rounded-2xl border transition duration-300 ${
          isSelected
            ? "bg-gradient-to-r from-[#0E201F] to-[#0D1517] border-[#057A73]/70 shadow-[inset_0_0_12px_rgba(5,122,115,0.15)] shadow-[0_0_15px_rgba(5,122,115,0.06)]"
            : "bg-transparent border-transparent hover:bg-[#12181A]/50 hover:border-gray-800/20"
        } ${isPast ? "opacity-60 hover:opacity-90" : ""}`}
      >
        {/* Glowing Left Indicator Line for selected item */}
        {isSelected && (
          <span className="absolute left-0 top-3.5 bottom-3.5 w-[3px] bg-[#00E5C9] rounded-r-md" />
        )}

        {/* Circular Category Icon with illustration image */}
        <div className={`w-12 h-12 flex-shrink-0 rounded-full overflow-hidden flex items-center justify-center border ${
          isSelected ? "border-[#00E5C9]/50" : "border-gray-850"
        }`}>
          <img src={bgImage} alt={event.title} className="w-full h-full object-cover" />
        </div>

        {/* Middle Info Block */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <p className={`font-bold text-[13px] truncate ${isSelected ? "text-[#39A4A6]" : "text-white"}`}>
              {event.title}
            </p>
            <span className={`text-[10px] flex-shrink-0 font-medium ${isPast ? "text-gray-600" : "text-gray-500"}`}>
              {isPast ? "Ended" : msgTime}
            </span>
          </div>
          <p className="text-[11px] text-gray-400 truncate mt-1 leading-normal">
            {lastMsgName && <span className="font-semibold text-gray-300">{lastMsgName}: </span>}
            {lastMsgText}
          </p>
        </div>

        {/* Right side Status - unread counts only */}
        {unreadCount > 0 && (
          <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
            <span className="w-5 h-5 bg-[#00E5C9] text-black text-[9px] font-bold rounded-full flex items-center justify-center shadow-[0_0_8px_rgba(0,229,201,0.2)]">
              {unreadCount}
            </span>
          </div>
        )}
      </button>
    );
  };

  return (
    <div className="flex h-screen bg-[#080C0D] overflow-hidden select-none">
      {/* 1. Left Sidebar */}
      <Sidebar />

      {/* Main content grid: 2 remaining columns (Inbox + Chat) */}
      <div className="flex-1 flex overflow-hidden h-full">
        
        {/* 2. Middle Inbox List Column */}
        <div
          className={`flex flex-col border-r border-gray-800/40 bg-[#0E1416] w-full lg:w-96 flex-shrink-0 transition-all duration-300 ${
            selectedEvent ? "hidden lg:flex" : "flex"
          }`}
        >
          {/* Messages Header */}
          <div className="px-5 pt-6 pb-4">
            <h2 className="text-2xl font-bold text-white tracking-tight">Messages</h2>
            <p className="text-xs text-gray-500 mt-0.5 font-medium">Your event group chats</p>
          </div>

          {/* Search Row */}
          <div className="px-5 pb-5">
            {/* Search Capsule */}
            <div className="flex items-center bg-[#131A1C] border border-[#1A2528] rounded-xl px-3 py-2.5 focus-within:border-[#39A4A6]/40 transition duration-300">
              <Search size={16} className="text-gray-500 mr-2 flex-shrink-0" />
              <input
                type="text"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent text-white text-xs placeholder-gray-500 outline-none w-full border-none"
              />
            </div>
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto px-3 space-y-3 pb-4 no-scrollbar">
            {isLoading ? (
              <div className="flex items-center justify-center h-40">
                <div className="w-5 h-5 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 px-6 text-center py-16">
                <div className="w-12 h-12 rounded-full bg-teal-500/5 border border-teal-500/10 flex items-center justify-center">
                  <MessageCircle size={20} className="text-teal-500/60" />
                </div>
                <p className="text-gray-400 font-medium text-sm">No conversations</p>
                <p className="text-gray-600 text-xs">Try searching a different event title.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Active Category */}
                <div>
                  <button
                    onClick={() => setIsActiveCollapsed(!isActiveCollapsed)}
                    className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-bold text-gray-500 uppercase tracking-wider hover:text-gray-300 transition select-none"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00E5C9]" />
                      <span>Active Scenes ({activeEvents.length})</span>
                    </div>
                    {isActiveCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                  </button>
                  
                  {!isActiveCollapsed && (
                    <div className="space-y-1 mt-2">
                      {activeEvents.length > 0 ? (
                        activeEvents.map((event) => renderEventCard(event, false))
                      ) : (
                        <p className="text-[11px] text-gray-650 px-2 py-1.5 italic">No active scene chats found.</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Collapsible Divider line */}
                <div className="w-full border-t border-gray-850/50 my-1" />

                {/* Past Scenes Category */}
                <div>
                  <button
                    onClick={() => setIsPastCollapsed(!isPastCollapsed)}
                    className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-bold text-gray-500 uppercase tracking-wider hover:text-gray-300 transition select-none"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-gray-650" />
                      <span>Past Scenes ({completedEvents.length})</span>
                    </div>
                    {isPastCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                  </button>

                  {!isPastCollapsed && (
                    <div className="space-y-1 mt-2">
                      {completedEvents.length > 0 ? (
                        completedEvents.map((event) => renderEventCard(event, true))
                      ) : (
                        <p className="text-[11px] text-gray-650 px-2 py-1.5 italic">No completed scenes found.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 3. Right Chat Viewport Column */}
        <div className={`flex-1 flex flex-col overflow-hidden h-full ${!selectedEvent ? "hidden lg:flex" : "flex"}`}>
          {selectedEvent ? (
            <EventChat
              activity={selectedEvent}
              activityId={selectedEvent._id}
              isMember={true}
              hostId={selectedEvent.createdBy?._id || selectedEvent.createdBy}
              onNewMessage={fetchMyEvents}
              onBack={() => setSelectedEvent(null)}
            />
          ) : (
            /* Mockup empty state */
            <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center px-8 bg-[#080C0D]">
              <div className="w-20 h-20 rounded-full bg-[#12181A] border border-gray-800 flex items-center justify-center">
                <MessageCircle size={36} className="text-gray-600" />
              </div>
              <div>
                <p className="text-white font-semibold text-lg">Select a scene</p>
                <p className="text-gray-500 text-sm mt-1">Choose an event from the left to open its group chat.</p>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
