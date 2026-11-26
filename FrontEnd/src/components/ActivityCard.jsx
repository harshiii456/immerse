import { useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

const TEXT_LIMIT = 50;

function limitText(value, maxLength = TEXT_LIMIT) {
  const text = String(value || "").trim();
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd();
}

function OverflowReader({
  value,
  className = "",
  buttonClassName = "",
  contentClassName = "",
  maxLength,
  lines = 1,
  canExpand = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const textRef = useRef(null);
  const [isVisuallyOverflowing, setIsVisuallyOverflowing] = useState(false);
  const originalText = String(value || "").trim();
  const displayText = maxLength ? limitText(originalText, maxLength) : originalText;
  const isCharacterLimited = originalText.length > displayText.length;
  const shouldShowReader = canExpand ? isVisuallyOverflowing : isCharacterLimited;

  useEffect(() => {
    if (!canExpand || !textRef.current) return undefined;

    const checkOverflow = () => {
      const element = textRef.current;
      setIsVisuallyOverflowing(element.scrollWidth > element.clientWidth);
    };

    checkOverflow();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", checkOverflow);
      return () => window.removeEventListener("resize", checkOverflow);
    }

    const resizeObserver = new ResizeObserver(checkOverflow);
    resizeObserver.observe(textRef.current);
    return () => resizeObserver.disconnect();
  }, [canExpand, originalText]);

  if (!originalText) return null;

  if (canExpand) {
    return (
      <span className={`relative block h-full min-w-0 ${className}`}>
        <span className={`flex h-full min-w-0 items-baseline overflow-hidden ${contentClassName}`}>
          <span
            ref={textRef}
            className="min-w-0 overflow-hidden whitespace-nowrap"
          >
            {displayText}
          </span>
          {shouldShowReader && (
            <button
              type="button"
              aria-label="Read full title"
              onClick={(event) => {
                event.stopPropagation();
                setIsOpen((current) => !current);
              }}
              className={`m-0 inline-flex shrink-0 items-baseline p-0 leading-[inherit] text-teal-300 hover:text-teal-200 font-semibold ${buttonClassName}`}
            >
              ...
            </button>
          )}
        </span>

        {isOpen && shouldShowReader && (
          <span className="absolute inset-0 z-30 block overflow-y-auto rounded-lg bg-[#12181A] pr-2 text-lg font-semibold leading-7 text-white">
            <span className="block whitespace-pre-wrap break-words">{originalText}</span>
          </span>
        )}
      </span>
    );
  }

  return (
    <span className={`relative block min-w-0 ${className}`}>
      <span
        className={`block min-w-0 break-words ${contentClassName}`}
        style={{
          display: "-webkit-box",
          WebkitLineClamp: lines,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        }}
      >
        {displayText}
        {isCharacterLimited && !canExpand ? "..." : ""}
      </span>
    </span>
  );
}

export default function ActivityCard({
  id = "mock",
  title,
  time,
  location,
  progress,
  capacity,
  tag,
  tags = [],
  image,
  isJoined,
  status,
  onDelete,
  isDeleting = false
}) {
  const percent = capacity > 0 ? (progress / capacity) * 100 : 0;
  const navigate = useNavigate();
  const tagList = (tags.length ? tags : [tag]).filter(Boolean);
  const canDelete = onDelete && status !== "COMPLETED";
  const statusStyles = {
    OPEN: "bg-teal-900/80 text-teal-200 border border-teal-500/30",
    FULL: "bg-amber-900/80 text-amber-200 border border-amber-500/30",
    COMPLETED: "bg-violet-900/80 text-violet-200 border border-violet-500/30",
    CANCELLED: "bg-red-900/80 text-red-200 border border-red-500/30"
  };

  // Dynamic image alignment based on title or image path to keep key details in view
  let imgPosition = "center";
  const lowerTitle = String(title || "").toLowerCase();
  const lowerImage = String(image || "").toLowerCase();
  if (lowerImage.includes("fooseball") || lowerImage.includes("foosball") || lowerTitle.includes("foosball")) {
    imgPosition = "62% center";
  }

  return (
    <div className="relative bg-[#12181A] rounded-2xl 
      border border-gray-800 hover:border-teal-600 transition overflow-hidden h-full min-h-[350px] flex flex-col">

      {/* Top Section - Image with top rounded corners and centered fit */}
      {image && (
        <div className="relative h-44 w-full overflow-hidden rounded-t-2xl">
          <img 
            src={image} 
            alt="activity background"
            className="w-full h-full object-cover rounded-t-2xl"
            style={{ objectPosition: imgPosition }}
          />
        </div>
      )}

      {/* Bottom Section - Content with Fade Effect from Image */}
      <div className="relative -mt-8 flex flex-1 flex-col">
        {/* Gradient Overlay - Fade Effect (blends image with content area) */}
        {image && (
          <div className="absolute -top-12 inset-x-0 h-20 bg-gradient-to-b from-transparent via-[#12181A]/40 to-[#12181A] pointer-events-none" />
        )}
        
        {/* Content Container */}
        <div className="relative z-10 bg-[#12181A] p-[14px] pt-3 flex flex-1 flex-col">
          {/* Header */}
          <div className="mb-1.5 flex h-7 items-start justify-between gap-2 overflow-visible">
            <div className="flex min-w-0 items-start gap-2">
              {tagList.slice(0, 3).map((tagItem) => (
                <span
                  key={tagItem}
                  className="max-w-full rounded-full bg-teal-900 px-2 py-1 text-xs text-teal-300"
                >
                  <OverflowReader
                    value={tagItem}
                    maxLength={TEXT_LIMIT}
                    buttonClassName="ml-0.5 text-[10px]"
                  />
                </span>
              ))}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {status && (
                <span className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-wide ${statusStyles[status] || "bg-gray-800 text-gray-200 border border-gray-600/40"}`}>
                  {status}
                </span>
              )}

              {canDelete && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onDelete(id);
                  }}
                  disabled={isDeleting}
                  aria-label="Delete scene"
                  title="Delete scene"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10 text-red-300 transition hover:border-red-400/40 hover:bg-red-500/20 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Title */}
          <h3 className="relative mb-2 h-7 overflow-hidden text-lg font-semibold leading-7 text-white">
            <OverflowReader
              value={title || "Untitled"}
              canExpand
            />
          </h3>

          {/* Meta */}
          <p className="flex min-h-8 items-start gap-2 text-sm text-gray-400">
            <span className="shrink-0">{time}</span>
            <span className="shrink-0 text-gray-600">•</span>
            <OverflowReader
              value={location || "TBA"}
              maxLength={TEXT_LIMIT}
              lines={1}
              className="flex-1"
            />
          </p>

          {/* Progress */}
          <div className="mt-auto pt-3">
            <div className="h-2 bg-gray-700 rounded-full">
              <div
                className="h-2 bg-teal-500 rounded-full"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {progress}/{capacity} filled
            </p>
          </div>

          {/* Button */}
          <button 
            onClick={() => navigate(`/scene/${id}`)}
            className={`mt-3 w-full rounded-xl py-2.5 font-medium text-white transition shadow-lg ${
              isJoined 
                ? "bg-gray-700 hover:bg-gray-600 shadow-gray-700/20 border border-gray-600" 
                : "bg-teal-700 hover:bg-teal-600 shadow-teal-700/20"
            }`}
          >
            {isJoined ? "View Details" : "Join Session"}
          </button>
        </div>
      </div>
    </div>
  );
}
