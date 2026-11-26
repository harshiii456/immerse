import { useState } from "react";
import { User } from "lucide-react";

export default function UserAvatar({ src, alt, className = "", iconClassName = "" }) {
  const [failedSrc, setFailedSrc] = useState(null);

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt={alt}
        className={`rounded-full overflow-hidden ${className}`}
        onError={() => setFailedSrc(src)}
      />
    );
  }

  return (
    <div
      aria-label={alt}
      className={`flex items-center justify-center rounded-full overflow-hidden bg-[#1A2326] text-gray-400 ${className}`}
    >
      <User className={iconClassName} />
    </div>
  );
}
