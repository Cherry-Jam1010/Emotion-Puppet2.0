import { useRef, useEffect } from "react";

interface ViewerVideoPlayerProps {
  src: string;
  onTimeUpdate: (time: number) => void;
  onEnded: () => void;
  initialTime?: number;
}

export default function ViewerVideoPlayer({
  src,
  onTimeUpdate,
  onEnded,
  initialTime,
}: ViewerVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && initialTime !== undefined && initialTime > 0) {
      videoRef.current.currentTime = initialTime;
    }
  }, [initialTime]);

  return (
    <div className="viewer-video-container">
      <video
        ref={videoRef}
        className="viewer-video"
        src={src}
        controls
        playsInline
        onTimeUpdate={() => {
          if (videoRef.current) {
            onTimeUpdate(videoRef.current.currentTime);
          }
        }}
        onEnded={onEnded}
      />
    </div>
  );
}
