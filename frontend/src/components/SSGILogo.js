export default function SSGILogo() {
  return (
    <div className="absolute inset-0 flex items-center justify-center z-10 p-6 sm:p-10">
      <img
        src="/logo-transparent.png"
        alt="SSGI Logo"
        className="w-full h-full object-contain drop-shadow-2xl"
        onError={(e) => {
          e.target.onerror = null;
          e.target.style.display = 'none';
          document.getElementById('logo-fallback-text').style.display = 'flex';
        }}
      />
      <div id="logo-fallback-text" className="hidden flex-col items-center text-center p-4">
        <span className="text-xl text-red-400 mb-2">⚠️ Missing Image</span>
        <span className="text-sm text-white/80">
          Please ensure <b>logo.png</b> is placed inside the <b>frontend/public/</b> folder.
        </span>
      </div>
    </div>
  );
}
