import { useState, useEffect, useRef, useCallback } from "react";
import { Send, MessageCircle, Loader, Phone, MoreHorizontal, Plus, Smile, Paperclip, ArrowLeft, Lock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getAuthToken, getCurrentUserId } from "../utils/session";
import { connectSocket } from "../services/socketService";
import { getEventImage } from "../config/imageMapping";
import UserAvatar from "./UserAvatar";

function formatTime(dateStr) {
  const date = new Date(dateStr);
  let hours = date.getHours();
  let minutes = date.getMinutes();
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'
  minutes = minutes < 10 ? "0" + minutes : minutes;
  return `${hours}:${minutes} ${ampm}`;
}

// Deterministic Name Color Hashing for Uppercase usernames
function getNameColor(name) {
  if (!name) return "text-[#00E5C9]";
  const colors = [
    "text-[#00C9FF]", // Cyan
    "text-[#D383FF]", // Neon Purple
    "text-[#FFA825]", // Orange/Gold
    "text-[#FF5B84]", // Neon Pink
    "text-[#00E5C9]", // Teal Green
    "text-[#5CE6E6]",
    "text-[#FFD25C]",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % colors.length;
  return colors[index];
}

export default function EventChat({ activity, activityId, isMember, hostId, onNewMessage, onBack }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [socketError, setSocketError] = useState(null);
  const [showMenu, setShowMenu] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const currentUserId = getCurrentUserId();
  const navigate = useNavigate();

  // Scroll to bottom
  const scrollToBottom = useCallback((behavior = "smooth") => {
    bottomRef.current?.scrollIntoView({ behavior });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Load message history + connect socket
  useEffect(() => {
    if (!isMember || !activityId) {
      setIsLoadingHistory(false);
      return;
    }

    const token = getAuthToken();

    // Fetch history via REST
    (async () => {
      try {
        const res = await fetch(`http://localhost:5050/api/messages/${activityId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          
          setMessages(data);
        }
      } catch (err) {
        console.error("Failed to load message history:", err);
      } finally {
        setIsLoadingHistory(false);
      }
    })();

    // Connect socket
    const socket = connectSocket(token);
    socket.emit("joinRoom", activityId);

    socket.on("newMessage", (msg) => {
      setMessages((prev) => {
        if (prev.some((m) => m._id === msg._id)) return prev;
        onNewMessage?.();
        return [...prev, msg];
      });
    });

    socket.on("error", ({ message }) => {
      setSocketError(message);
    });

    return () => {
      socket.emit("leaveRoom", activityId);
      socket.off("newMessage");
      socket.off("error");
    };
  }, [activityId, isMember, currentUserId, activity.title, onNewMessage]);

  // Send message
  const handleSend = useCallback(() => {
    const text = inputText.trim();
    if (!text || isSending) return;

    const token = getAuthToken();
    const socket = connectSocket(token);

    setIsSending(true);
    socket.emit("sendMessage", { activityId, text });

    setInputText("");
    setIsSending(false);
    setTimeout(() => scrollToBottom(), 50);
    inputRef.current?.focus();
  }, [activityId, inputText, isSending, scrollToBottom]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Access check
  if (!isMember) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-6 bg-[#080C0D]">
        <div className="w-16 h-16 rounded-full bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
          <MessageCircle size={28} className="text-teal-400" />
        </div>
        <div>
          <p className="text-white font-semibold text-lg">Join to chat</p>
          <p className="text-gray-500 text-sm mt-1">Only participants can read and send messages.</p>
        </div>
      </div>
    );
  }

  // Get category illustration for the header avatar
  const eventAvatar = getEventImage(activity.title, activity.tags || []);
  const participants = activity.participants || [];

  return (
    <div
      className="flex flex-col h-full overflow-hidden relative select-none"
      style={{
        background: "radial-gradient(circle at 75% 30%, rgba(6, 78, 74, 0.16) 0%, rgba(10, 14, 15, 0) 65%), #0A0E0F"
      }}
    >
      {/* CSS Animations injector for Bouncing Typing dots physics */}
      <style>{`
        @keyframes typingBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        .typing-dot {
          animation: typingBounce 1s infinite ease-in-out;
        }
        .typing-dot:nth-child(1) { animation-delay: 0ms; }
        .typing-dot:nth-child(2) { animation-delay: 150ms; }
        .typing-dot:nth-child(3) { animation-delay: 300ms; }
      `}</style>

      {/* ── 1. Premium Viewport Header ── */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800/40 bg-[#0E1416]/50 backdrop-blur-md z-10 flex-shrink-0">
        <div className="flex items-center gap-3.5 min-w-0">
          {/* Back button (Mobile only) */}
          <button
            type="button"
            onClick={onBack}
            className="lg:hidden text-gray-400 hover:text-white transition p-1"
          >
            <ArrowLeft size={20} />
          </button>

          {/* Category illustration Circle Avatar */}
          <div className="w-11 h-11 rounded-full overflow-hidden border border-[#00E5C9]/40 flex-shrink-0 flex items-center justify-center bg-teal-900/10">
            <img src={eventAvatar} alt={activity.title} className="w-full h-full object-cover" />
          </div>

          <div className="min-w-0">
            <p className="font-bold text-[14px] text-white truncate leading-tight">{activity.title}</p>
            <div className="flex items-center gap-1.5 mt-1">
              <span className={`w-1.5 h-1.5 rounded-full ${activity.status === 'COMPLETED' ? "bg-gray-500" : "bg-[#00E5C9] animate-pulse"}`} />
              <span className="text-[10px] font-semibold text-gray-400">
                {activity.status === 'COMPLETED' ? "Archived Memory" : `${activity.participantCount || participants.length || 1} members online`}
              </span>
            </div>
          </div>
        </div>

        {/* Right Header: Overlapping Avatars & Actions Capsules */}
        <div className="flex items-center gap-3">
          {/* Avatar stack */}
          {participants.length > 0 && (
            <div className="flex items-center bg-[#131A1C]/50 px-2 py-1 rounded-full border border-gray-800/60 shadow-[0_2px_8px_rgba(0,0,0,0.15)] select-none">
              <div className={`flex -space-x-1.5 ${participants.length > 4 ? "mr-2.5" : ""}`}>
                {participants.slice(0, 4).map((p, idx) => (
                  <img
                    key={p._id || idx}
                    className="inline-block h-6 w-6 rounded-full ring-2 ring-[#0E1416] object-cover"
                    src={p.profilePhoto}
                    alt={p.name}
                    onError={(e) => {
                      e.target.src = `https://api.dicebear.com/7.x/initials/svg?seed=${p.name}`;
                    }}
                  />
                ))}
              </div>
              {participants.length > 4 && (
                <span className="text-[9px] font-bold text-gray-400 bg-gray-800/80 px-2 py-0.5 rounded-full select-none">
                  +{participants.length - 4}
                </span>
              )}
            </div>
          )}

          {/* Action: Options Menu Capsule */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMenu((prev) => !prev)}
              className="border border-gray-800 bg-[#12181A] p-2.5 rounded-xl cursor-pointer hover:bg-[#1A2326] transition shadow-md focus:outline-none flex items-center justify-center"
            >
              <MoreHorizontal size={15} className="text-gray-400" />
            </button>

            {showMenu && (
              <>
                {/* Backdrop overlay to close when clicking outside */}
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowMenu(false)}
                />
                
                {/* Sleek premium dropdown list */}
                <div className="absolute right-0 mt-2 w-48 rounded-xl bg-[#12181A]/95 border border-gray-800/80 shadow-[0_10px_30px_rgba(0,0,0,0.5)] backdrop-blur-md z-50 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setShowMenu(false);
                      navigate(`/scene/${activityId}`);
                    }}
                    className="w-full text-left px-4 py-3 text-xs text-gray-200 hover:bg-[#39A4A6]/10 hover:text-[#39A4A6] transition duration-150 font-medium"
                  >
                    View Scene Details
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Error banner */}
      {socketError && (
        <div className="mx-4 mt-3 px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
          {socketError}
        </div>
      )}

      {/* ── 2. Message Viewport List ── */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5 z-0" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
        {isLoadingHistory ? (
          <div className="flex justify-center items-center h-full">
            <Loader size={20} className="animate-spin text-teal-400" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
            <MessageCircle size={32} className="text-gray-600" />
            <p className="text-gray-500 text-sm">No messages yet. Say hello! 👋</p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMe = msg.sender?._id === currentUserId || msg.sender?.name === "YOU";
            const showAvatar = idx === 0 || messages[idx - 1]?.sender?._id !== msg.sender?._id;

            // Highlight Host messages subtly if configured
            const isHostMessage = msg.sender?._id && hostId && msg.sender._id === hostId;

            // Capitalized formatted Sender Name
            const displayName = msg.sender?.name?.toUpperCase() || "UNKNOWN USER";

            // Real database reactions if any
            const reactions = msg.reactions || null;

            return (
              <div key={msg._id || idx} className="space-y-1">

                <div className={`flex items-start gap-3.5 ${isMe ? "justify-end" : "justify-start"}`}>
                  {/* Left Avatar for other users */}
                  {!isMe && (
                    <div className="w-9 h-9 flex-shrink-0 select-none">
                      {showAvatar ? (
                        <UserAvatar
                          src={msg.sender?.profilePhoto}
                          alt={msg.sender?.name}
                          className="w-9 h-9 object-cover border border-gray-800"
                          iconClassName="h-4.5 w-4.5"
                        />
                      ) : (
                        <div className="w-9 h-9" />
                      )}
                    </div>
                  )}

                  {/* Message bubble core details */}
                  <div className={`flex flex-col max-w-[62%] ${isMe ? "items-end" : "items-start"}`}>
                    
                    {/* Username tag */}
                    {!isMe && showAvatar && (
                      <span className={`text-[10px] uppercase font-bold mb-1.5 ml-1 tracking-wider leading-tight ${getNameColor(msg.sender?.name)}`}>
                        {displayName}
                      </span>
                    )}

                    {/* Chat Bubble Body */}
                    <div className="relative group">
                      <div
                        className={`px-4 py-2.5 text-[13px] leading-relaxed break-words shadow-md ${
                          isMe
                            ? "bg-gradient-to-r from-[#005F59] to-[#004B46] text-white rounded-2xl rounded-tr-none border border-teal-500/10"
                            : `bg-[#1A2022] text-gray-100 rounded-2xl rounded-tl-none border ${isHostMessage ? "border-teal-500/30" : "border-gray-800/40"}`
                        }`}
                      >
                        {msg.text}
                      </div>

                      {/* Micro interaction reaction tray on hover */}
                      <div className={`absolute -top-3.5 opacity-0 group-hover:opacity-100 transition duration-200 z-10 flex items-center bg-[#172023] border border-gray-850 rounded-full px-1.5 py-0.5 gap-1.5 shadow-md ${
                        isMe ? "right-2" : "left-2"
                      }`}>
                        {["🔥", "❤️", "👍", "💡"].map((emoji) => (
                          <span
                            key={emoji}
                            className="cursor-pointer text-xs hover:scale-130 transition select-none"
                            onClick={() => {
                              // Dynamically append reactions
                              setMessages((prev) =>
                                prev.map((m) =>
                                  m._id === msg._id
                                    ? {
                                        ...m,
                                        reactions: [...(m.reactions || []), { emoji, count: 1 }]
                                      }
                                    : m
                                )
                              );
                            }}
                          >
                            {emoji}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Reactions Pill Display under bubble */}
                    {(reactions || msg.reactions) && (
                      <div className="flex items-center gap-1 mt-1.5 ml-1">
                        {(reactions || msg.reactions).map((r, rIdx) => (
                          <div
                            key={rIdx}
                            className="flex items-center gap-1 bg-[#131A1C] border border-[#1A2528] rounded-full px-2 py-0.5 text-[10px] font-bold text-gray-400 select-none shadow-[0_1px_4px_rgba(0,0,0,0.1)]"
                          >
                            <span>{r.emoji}</span>
                            <span>{r.count}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Timestamp + Double teal checks for Self */}
                    <div className="flex items-center gap-1 mt-1 px-1">
                      <span className="text-[9px] text-gray-600 font-medium">
                        {formatTime(msg.createdAt)}
                      </span>
                      {isMe && (
                        <span className="text-[#00E5C9] font-bold text-[10px] select-none leading-none">
                          ✓✓
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* Real-time typing indicators could be rendered here if the backend socket emits them */}
        <div ref={bottomRef} />
      </div>

      {/* ── 4. Floating Capsule Input Bar or Read-Only Banner ── */}
      <div className="px-5 pb-5 pt-2 z-10 flex-shrink-0">
        {activity.status === "COMPLETED" ? (
          <div className="flex items-center justify-center gap-2.5 bg-[#12181A]/70 border border-gray-800/60 rounded-full px-6 py-4 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] backdrop-blur-md">
            <Lock size={13} className="text-gray-500 animate-pulse" />
            <span className="text-[11px] font-bold text-gray-400 tracking-wider uppercase">
              This scene has completed. Chat is now in read-only archive mode.
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-3 bg-[#131A1C] rounded-full border border-[#1A2528] pl-5 pr-2 py-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.3)] focus-within:border-[#39A4A6]/45 transition duration-300">
            {/* Text Input textarea */}
            <textarea
              ref={inputRef}
              rows={1}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message…"
              maxLength={1000}
              className="flex-1 bg-transparent text-white text-[13px] placeholder-gray-500 outline-none resize-none py-2 max-h-20 overflow-y-auto w-full border-none focus:outline-none focus:ring-0"
              style={{ lineHeight: "1.4" }}
            />

            {/* Right: Functional Emoji popover */}
            <div className="relative flex items-center flex-shrink-0 text-gray-400 select-none px-1">
              <button
                type="button"
                onClick={() => setShowEmojiPicker((prev) => !prev)}
                className="hover:text-white cursor-pointer transition duration-200 focus:outline-none flex items-center justify-center"
              >
                <Smile size={18} />
              </button>

              {showEmojiPicker && (
                <>
                  {/* Backdrop to close picker when clicking outside */}
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowEmojiPicker(false)}
                  />
                  
                  {/* Glassmorphic premium emoji grid */}
                  <div className="absolute right-0 bottom-full mb-3.5 bg-[#12181A]/95 border border-gray-800/80 rounded-2xl p-3.5 shadow-[0_10px_30px_rgba(0,0,0,0.6)] backdrop-blur-md z-50 w-56 animate-in fade-in slide-in-from-bottom-2 duration-200">
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2 select-none">
                      Express Yourself
                    </p>
                    <div className="grid grid-cols-5 gap-2">
                      {["😀", "😂", "🔥", "❤️", "👍", "🙌", "🎉", "✨", "💡", "😮", "💯", "🚀", "👀", "👏", "⚡"].map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => {
                            setInputText((prev) => prev + emoji);
                            setShowEmojiPicker(false);
                            inputRef.current?.focus();
                          }}
                          className="w-8 h-8 flex items-center justify-center text-lg hover:bg-[#39A4A6]/20 rounded-lg hover:scale-120 transition duration-150 active:scale-95"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Send Action vibrant circle button */}
            <button
              type="button"
              onClick={handleSend}
              disabled={!inputText.trim() || isSending}
              className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full bg-[#00A896] text-white hover:bg-[#00B4A2] hover:scale-105 active:scale-95 disabled:opacity-30 disabled:hover:scale-100 disabled:cursor-not-allowed transition duration-300 shadow-[0_0_12px_rgba(0,168,150,0.35)]"
            >
              <Send size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
