import { useState, useRef } from "react";

interface VideoUploaderProps {
  onUpload: (file: File) => void;
}

export default function VideoUploader({ onUpload }: VideoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped && dropped.type.startsWith("video/")) {
      handleFile(dropped);
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (selected) {
      handleFile(selected);
    }
  }

  function handleFile(f: File) {
    setFile(f);
    onUpload(f);
    const url = URL.createObjectURL(f);
    setPreview(url);
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div
        className={`video-uploader ${dragOver ? 'drag-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept="video/*"
          style={{ display: "none" }}
          onChange={handleChange}
        />

        {file ? (
          <div className="file-preview">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
              <span style={{ fontSize: 28 }}>🎬</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 2 }}>{file.name}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>{(file.size / 1024 / 1024).toFixed(2)} MB</div>
              </div>
            </div>
            <button
              className="file-change-btn"
              onClick={() => inputRef.current?.click()}
            >
              更换文件
            </button>
          </div>
        ) : (
          <div className="upload-placeholder" onClick={() => inputRef.current?.click()}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📤</div>
            <p style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>拖拽视频文件到这里</p>
            <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}>或点击选择文件</p>
            <p style={{ fontSize: 11, color: 'var(--muted)' }}>支持 MP4、MOV、AVI，最大 500MB</p>
          </div>
        )}
      </div>

      {preview && (
        <div style={{
          borderRadius: 'var(--radius)', overflow: 'hidden',
          border: '1px solid var(--line)', background: '#000',
          aspectRatio: '16/9', position: 'relative',
        }}>
          <video
            src={preview}
            controls
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          />
        </div>
      )}
    </div>
  );
}
