import { useState, useEffect } from "react";
import { Home, PlusCircle, Users, User, MessageCircle, Bell, ChevronDown } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import logo from "../assets/Immerse_Logo_1.png";
import { getCurrentUserEmail, getCurrentUserName, getAuthToken } from "../utils/session";
import UserAvatar from "./UserAvatar";

export default function Sidebar() {
  const navigate = useNavigate();
  const [profilePhoto, setProfilePhoto] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = getAuthToken();
        const res = await fetch("http://localhost:5050/api/auth/profile", {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setProfilePhoto(data.profilePhoto || "");
        }
      } catch (err) {
        console.error("Failed to load user profile photo:", err);
      }
    };
    fetchProfile();
  }, []);

  return (
    <div className="w-64 h-screen sticky top-0 z-20 bg-[#0E1416] text-gray-300 flex flex-col justify-between px-4 py-6 border-r border-gray-800/40">
      
      {/* Top Section */}
      <div>
        
        {/* Logo + Title */}
        <div className="flex items-center gap-3 mb-3 px-1">
          <img src={logo} alt="Immerse" className="w-8 h-10 object-contain" />
          <h1
            className="text-3xl font-extrabold tracking-tight text-transparent bg-[#44b2aa] bg-clip-text"
            style={{ fontFamily: '"Nunito", sans-serif' }}
          >
            Immerse
          </h1>
        </div>

        <div className="w-full border-t border-gray-800 my-2" />

        {/* Menu */}
        <div className="space-y-1.5 mt-5">
          <SidebarItem icon={<Home size={18} />} label="Home" path="/home" />
          <SidebarItem icon={<PlusCircle size={18} />} label="Create a Scene" path="/create" />
          <SidebarItem icon={<Users size={18} />} label="Your Scenes" path="/scene" />
          <SidebarItem icon={<Bell size={18} />} label="Requests" path="/requests" />
          <SidebarItem icon={<MessageCircle size={18} />} label="Messages" path="/messages" />
          <SidebarItem icon={<User size={18} />} label="Profile" path="/profile" />
        </div>
      </div>

      {/* Bottom Profile */}
      <div 
        className="bg-[#12181A]/60 p-4 rounded-2xl border border-gray-800 cursor-pointer flex items-center justify-between gap-3 hover:border-gray-700/80 transition duration-300"
        onClick={() => navigate("/profile")}
      >
        {/* Avatar */}
        <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 border border-gray-800/80">
          <UserAvatar
            src={profilePhoto}
            alt={getCurrentUserName()}
            className="w-10 h-10 object-cover"
            iconClassName="h-5 w-5"
          />
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-white uppercase tracking-wider truncate leading-tight">
            {getCurrentUserName() || "User"}
          </p>
          <p className="text-[10px] text-gray-500 mt-1 truncate">
            {getCurrentUserEmail() || ""}
          </p>
        </div>

        {/* Arrow / Chevron */}
        <ChevronDown size={14} className="text-gray-400 flex-shrink-0" />
      </div>
    </div>
  );
}

function SidebarItem({ icon, label, path, badge }) {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = location.pathname === path;

  return (
    <div
      onClick={() => navigate(path)}
      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer transition duration-300
        ${isActive 
          ? "bg-[#121E20]/60 text-[#39A4A6] border border-[#057A73]/70 shadow-[0_0_15px_rgba(5,122,115,0.12)] font-semibold" 
          : "hover:bg-[#12181A] hover:text-white text-gray-400 border border-transparent"
        }`}
    >
      {icon}
      <span className="text-[14px] flex-1 font-medium">{label}</span>
      {badge && (
        <span className="w-5 h-5 bg-[#00E5C9] text-black text-[10px] font-bold rounded-full flex items-center justify-center">
          {badge}
        </span>
      )}
    </div>
  );
}

