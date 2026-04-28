export default function StarryBackground() {
  return (
    <div
      className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage: "url('https://images.unsplash.com/photo-1475274047050-1d0c0975c63e?q=90&w=2560&auto=format&fit=crop')"
      }}
    >
      {/* Calibrated overlay — dark enough for contrast, light enough to see the galaxy */}
      <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(8,4,24,0.82) 0%, rgba(15,8,40,0.75) 50%, rgba(8,4,24,0.85) 100%)' }} />
    </div>
  );
}
