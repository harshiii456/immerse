import { useState, useEffect } from "react";
import { Users } from "lucide-react";
import { getAuthToken } from "../utils/session";

export default function CircleBanner() {
  const [circleName, setCircleName] = useState(null);

  useEffect(() => {
    const fetchCircleInfo = async () => {
      try {
        const token = getAuthToken();
        const res = await fetch("http://localhost:5050/api/auth/profile", {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setCircleName(data.collegeName || null);
        }
      } catch (err) {
        console.error("CircleBanner fetch error:", err);
      }
    };
    fetchCircleInfo();
  }, []);

  return (
    <div className="relative bg-[#0B0F10] p-6 rounded-2xl overflow-hidden border border-teal-600/20">

      {/* ===== PAPER CUT CIRCLES (TOP-RIGHT) ===== */}
      <svg 
        className="absolute -top-[320px] -right-[320px] w-[800px] h-[800px] pointer-events-none"
        viewBox="0 0 800 800"
      >
        <circle cx="400" cy="400" r="400" fill="#072e3bff" />
        <circle cx="400" cy="400" r="350" fill="#07485E" />
        <circle cx="400" cy="400" r="300" fill="#055F6B" />
        <circle cx="400" cy="400" r="250" fill="#05867B" />
        <circle cx="400" cy="400" r="190" fill="#2F9C8F" />
        <circle cx="400" cy="400" r="130" fill="#4BAFA6" />
        <circle cx="400" cy="400" r="60" fill="#FFBE21" />
      </svg>

      {/* ===== CONTENT ===== */}
      <div className="relative z-10 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div className="bg-teal-600/20 p-4 rounded-full border border-teal-500/30">
            <Users size={32} className="text-teal-400" />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-teal-300">
              {circleName || "Your Circle"}
            </h2>
            <p className="text-sm text-gray-400">
              {circleName ? "Your campus community" : "Complete profile setup to join a circle"}
            </p>
          </div>
        </div>

        <button className="relative z-20 px-4 py-2 rounded-lg 
          bg-[#0B0F05]/80 backdrop-blur-md 
          text-teal-200 font-medium
          hover:bg-[#0B0F10] hover:border-teal-300 hover:text-white
          transition">
          Explore Trends
        </button>
      </div>
    </div>
  );
}
