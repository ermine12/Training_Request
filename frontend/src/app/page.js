'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { handleFetch } from '@/lib/api';
import PublicNav from '@/components/public/PublicNav';
import './landing.css';

  const heroBgs = [
    '/IMG_20260606_231143_297.jpg',
    '/IMG_20260606_231241_351.jpg',
    '/IMG_20260606_231247_336.jpg',
  ];

  const fallbackImages = [
    '/IMG_20260606_231143_297.jpg',
    '/IMG_20260606_231241_351.jpg',
    '/IMG_20260606_231247_336.jpg',
  ];

  const staticPrograms = [
    {
      id: 1,
      field: 'GIS',
      title: 'Advanced GIS & Land Use Mapping',
      goal: 'Training in Geographic Information Systems for structural planning, data analysis, and city infrastructure tracking.',
      standard_duration: '5 Days',
      image: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?q=80&w=2074&auto=format&fit=crop',
    },
    {
      id: 2,
      field: 'Remote Sensing',
      title: 'Remote Sensing Data Processing',
      goal: 'Satellite image analysis for agricultural evaluation, environmental changes, and disaster risk assessment.',
      standard_duration: '5 Days',
      image: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=2072&auto=format&fit=crop',
    },
    {
      id: 3,
      field: 'GNSS',
      title: 'GNSS Data Collection & Processing',
      goal: 'Technical usage of Global Navigation Satellite Systems and CORS networks for high-precision land surveying.',
      standard_duration: '5 Days',
      image: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?q=80&w=2070&auto=format&fit=crop',
    },
    {
      id: 4,
      field: 'Photogrammetry',
      title: 'Drone & Aerial Photogrammetry',
      goal: 'End-to-end UAV flight planning, aerial data capture, and 3D point cloud generation for topographic surveys.',
      standard_duration: '5 Days',
      image: 'https://images.unsplash.com/photo-1473968512647-3e447244af8f?q=80&w=2070&auto=format&fit=crop',
    },
    {
      id: 5,
      field: 'Space Technology',
      title: 'Space Technology & Earth Observation',
      goal: 'Introduction to satellite systems, orbital mechanics, and practical earth observation applications for government agencies.',
      standard_duration: '5 Days',
      image: 'https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?q=80&w=2069&auto=format&fit=crop',
    },
    {
      id: 6,
      field: 'Surveying',
      title: 'Digital Land Surveying & Cadastral Mapping',
      goal: 'Modern total station operations, field data collection, and digital cadastral system integration for land administration.',
      standard_duration: '5 Days',
      image: 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?q=80&w=2126&auto=format&fit=crop',
    },
  ];

export default function Home() {
  const router = useRouter();
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ programCount: null, acceptedCount: null });
  const [currentBgIndex, setCurrentBgIndex] = useState(0);
  const scrollContainerRef = useRef(null);

  const scrollPrograms = (direction) => {
    if (scrollContainerRef.current) {
      const scrollAmount = direction === 'left' ? -400 : 400;
      scrollContainerRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Auto-redirect logged-in internal users to /dashboard
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload.role && payload.role !== 'client') {
          router.push('/dashboard');
        }
      } catch (e) {}
    }
  }, [router]);

  // Static fallback catalog shown when backend is unavailable or empty
  useEffect(() => {
    const fetchPrograms = async () => {
      try {
        const res = await handleFetch('/programs');
        if (res.programs && res.programs.length > 0) {
          // Merge backend data with fallback images
          setPrograms(res.programs.map((p, idx) => ({
            ...p,
            image: staticPrograms[idx % staticPrograms.length].image,
          })));
        } else {
          setPrograms([]);
        }
      } catch (error) {
        console.warn("Backend unavailable, showing static catalog:", error.message);
        // Backend offline — show static catalog so page always works
        setPrograms(staticPrograms);
      } finally {
        setLoading(false);
      }
    };
    fetchPrograms();

    const bgInterval = setInterval(() => {
      setCurrentBgIndex(prev => (prev + 1) % heroBgs.length);
    }, 5000);

    return () => clearInterval(bgInterval);
  }, []);

  // Fetch live public stats
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/programs/stats`);
        if (res.ok) {
          const data = await res.json();
          setStats({ programCount: data.programCount, acceptedCount: data.acceptedCount });
        }
      } catch (e) {
        // Keep nulls — will show fallback
      }
    };
    fetchStats();
  }, []);

  // Re-run this effect whenever programs change so the observer picks up the newly rendered cards
  useEffect(() => {
    if (programs.length === 0) return;

    const cards = document.querySelectorAll('.program-card');
    const ob = new IntersectionObserver(es => {
      es.forEach(e => {
        if (e.isIntersecting) {
          const i = Array.from(cards).indexOf(e.target);
          setTimeout(() => e.target.classList.add('vis'), (i % 3) * 80);
          ob.unobserve(e.target);
        }
      });
    }, { threshold: 0.1 });

    cards.forEach(c => ob.observe(c));
    return () => ob.disconnect();
  }, [programs]);

  return (
    <div className="landing-root w-full overflow-x-hidden">

      {/* Top Bar */}
      <div className="top-bar">
          <div className="top-bar-left">
              <a href="tel:+251116175480" style={{ color: 'inherit', textDecoration: 'none' }}>
                  <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>
                  +251 11 617 5480
              </a>
              <a href="mailto:training@ssgi.gov.et" style={{ color: 'inherit', textDecoration: 'none' }}>
                  <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                  training@ssgi.gov.et
              </a>
              <span>
                  <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                  Addis Ababa, Ethiopia
              </span>
          </div>
          <div className="top-bar-right" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <a href="https://web.facebook.com/esstiethiopia?_rdc=1&_rdr#" target="_blank" rel="noopener noreferrer" style={{ color: 'rgba(255,255,255,0.8)' }} aria-label="Facebook">
                  <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24"><path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z"/></svg>
              </a>
              <a href="https://x.com/ssgi2022" target="_blank" rel="noopener noreferrer" style={{ color: 'rgba(255,255,255,0.8)' }} aria-label="X (Twitter)">
                  <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
              <a href="https://www.youtube.com/channel/UCiFzlJraHEdMPH6FikAMHww" target="_blank" rel="noopener noreferrer" style={{ color: 'rgba(255,255,255,0.8)' }} aria-label="YouTube">
                  <svg width="15" height="15" fill="currentColor" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.5 12 3.5 12 3.5s-7.505 0-9.377.55a3.016 3.016 0 0 0-2.122 2.136C0 8.07 0 12 0 12s0 3.93.501 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.55 9.377.55 9.377.55s7.505 0 9.377-.55a3.016 3.016 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
              </a>
              <a href="https://t.me/spacegeospatial" target="_blank" rel="noopener noreferrer" style={{ color: 'rgba(255,255,255,0.8)' }} aria-label="Telegram">
                  <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24"><path d="M12 24c6.627 0 12-5.373 12-12S18.627 0 12 0 0 5.373 0 12s5.373 12 12 12zm5.894-16.035l-1.968 9.278c-.146.66-.541.821-1.092.51l-3.02-2.227-1.457 1.403c-.161.161-.297.297-.611.297l.216-3.084 5.61-5.069c.244-.216-.053-.337-.378-.12L8.261 13.31l-2.988-.936c-.65-.203-.663-.65.136-.964l11.667-4.498c.541-.19.999.12.818 1.053z"/></svg>
              </a>
          </div>
      </div>

      {/* Navigation wrapper */}
      <div className="navbar-wrapper" style={{ position: 'relative', zIndex: 10 }}>
        <PublicNav />
      </div>

      {/* Hero Section */}
      <section className="hero" style={{ position: 'relative' }}>
          {/* Crossfading background images */}
          {heroBgs.map((bg, idx) => (
            <Image fill sizes="100vw" priority={idx === 0}
              key={bg}
              src={bg}
              alt=""
              aria-hidden="true"
              style={{
                position: 'absolute', inset: 0, width: '100%', height: '100%',
                objectFit: 'cover', objectPosition: 'top center',
                opacity: idx === currentBgIndex ? 1 : 0,
                transition: 'opacity 1.2s ease-in-out',
                zIndex: 0
              }}
            />
          ))}
          {/* Dark overlay — neutral black so photos show true colors */}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.55) 100%)', zIndex: 1 }} />

          <div className="hero-content" style={{ position: 'relative', zIndex: 10 }}>
              <div className="hero-tagline" style={{ textShadow: '0 2px 4px rgba(0,0,0,0.8)', backgroundColor: 'rgba(0,0,0,0.4)', padding: '6px 16px', borderRadius: '4px', width: 'fit-content' }}>Space Science &amp; Geospatial Institute</div>
              <h1 className="hero-title" style={{ textShadow: '0 4px 8px rgba(0,0,0,0.8)' }}>
                  Training <span className="italic-gold">Portal.</span>
              </h1>
              <p className="hero-desc">
                  A global network of high-precision technological training, space administration, and advanced mapping capabilities.
              </p>
          </div>

          <div className="carousel-nav" style={{ position: 'relative', zIndex: 10 }}>
              {heroBgs.map((_, idx) => (
                <div
                  key={idx}
                  className={`carousel-dot ${idx === currentBgIndex ? 'active' : ''}`}
                  onClick={() => setCurrentBgIndex(idx)}
                />
              ))}
          </div>
      </section>

      {/* Stats Bar */}
      <section className="stats-bar">
          <div className="stat-item">
              <div className="stat-num">{stats.programCount !== null ? stats.programCount : '…'}<sup>+</sup></div>
              <div className="stat-label">Programs Offered</div>
          </div>
          <div className="stat-item">
              <div className="stat-num">{stats.acceptedCount !== null ? stats.acceptedCount : '…'}<sup>+</sup></div>
              <div className="stat-label">Requests Accepted</div>
          </div>
          <div className="stat-item">
              <div className="stat-num">2,500<sup>+</sup></div>
              <div className="stat-label">Daily Visits</div>
          </div>
          <div className="stat-item">
              <div className="stat-num">4<sup>yrs</sup></div>
              <div className="stat-label">Years of Excellence</div>
          </div>
      </section>

      {/* Programs Section */}
      <section className="programs-section" id="programs" style={{ backgroundColor: '#ffffff', paddingBottom: '0' }}>
        <div className="programs-container">
          <div className="section-header">
              <div>
                  <div className="section-subtitle">Our Programs</div>
                  <h2 className="section-title serif">Available Training Tracks</h2>
              </div>
          </div>

          {loading ? (
            <div className="flex justify-center items-center min-h-[300px]">
              <div className="w-12 h-12 border-4 border-[#C9822B] border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : programs.length === 0 ? (
            <p>No programs are currently listed. <Link href="/apply">Request custom training</Link></p>
          ) : (
            <div style={{ position: 'relative' }}>
              {/* Left hover zone */}
              <div
                onClick={() => scrollPrograms('left')}
                style={{
                  position: 'absolute', left: 0, top: 0, bottom: 20, width: '60px',
                  zIndex: 10, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
                className="carousel-hover-zone left"
              >
                <div className="carousel-arrow-btn">
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="20" height="20"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
                </div>
              </div>

              <div className="programs-grid" ref={scrollContainerRef} style={{ width: '100%', minWidth: 0 }}>
                  {programs.map((program, idx) => (
                    <Link href={typeof program.id === 'string' ? `/apply?program=${program.id}` : '/apply'} key={program.id} className="program-card" style={{ display: 'block', textDecoration: 'none' }}>
                        <div className="card-img-container">
                            <Image fill sizes="(max-width: 640px) 85vw, 380px" src={program.image || fallbackImages[idx % fallbackImages.length]} alt={program.title} className="card-img" />
                        </div>
                        <div className="card-content">
                            <div className="card-meta">{program.field} &middot; {program.standard_duration}</div>
                            <h3 className="card-title">{program.title}</h3>
                            <p className="card-desc">{program.goal}</p>
                            <span
                              className="card-link"
                              style={{ color: '#C9822B', fontWeight: 700, display: 'inline-block', marginTop: '12px', textDecoration: 'underline' }}
                            >
                              Submit a request &rarr;
                            </span>
                        </div>
                    </Link>
                  ))}
              </div>

              {/* Right hover zone */}
              <div
                onClick={() => scrollPrograms('right')}
                style={{
                  position: 'absolute', right: 0, top: 0, bottom: 20, width: '60px',
                  zIndex: 10, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
                className="carousel-hover-zone right"
              >
                <div className="carousel-arrow-btn">
                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" width="20" height="20"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
                </div>
              </div>
            </div>
            )}
        </div>
      </section>

      {/* Custom Request CTA Section */}
      <section className="programs-section" style={{ backgroundColor: 'var(--bg-cream)' }}>
        <div className="programs-container">
          <div style={{ maxWidth: '700px' }}>
              <div className="section-subtitle">Tailored Education</div>
              <h2 className="section-title serif" style={{ marginBottom: '24px' }}>Need a Custom Curriculum?</h2>
              <p style={{ fontSize: '17px', color: 'var(--text-gray)', lineHeight: '1.8', marginBottom: '40px' }}>
                  Work directly with our institute experts to build a training programme that fits your organisation&apos;s exact needs. We offer cutting-edge instruction in Space Science, GIS, Remote Sensing, and more — customized exclusively for your operations.
              </p>
              <Link href="/apply" className="btn-solid-blue" style={{ display: 'inline-block', fontSize: '16px', padding: '16px 40px' }}>Submit a Custom Request &rarr;</Link>
          </div>
        </div>
      </section>

      {/* About Us Section */}
      <section className="programs-section" id="about" style={{ backgroundColor: 'var(--navy-blue)' }}>
        <div className="programs-container">
          <div className="section-subtitle" style={{ color: 'rgba(201,130,43,0.9)' }}>Who We Are</div>
          <h2 className="section-title serif" style={{ color: '#fff', marginBottom: '32px' }}>
              Space Science <span style={{ fontStyle: 'italic', color: '#C9822B', fontWeight: 300, fontFamily: 'Playfair Display, serif' }}>&amp;</span> Geospatial Institute
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '40px', marginTop: '20px' }}>
              <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '16px', lineHeight: '1.9' }}>
                  <strong style={{ color: '#C9822B', display: 'block', marginBottom: '10px' }}>Our Mission</strong>
                  SSGI is dedicated to advancing Ethiopia&apos;s technological capacities through world-class training in space science, satellite operations, and geospatial analysis.
              </div>
              <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '16px', lineHeight: '1.9' }}>
                  <strong style={{ color: '#C9822B', display: 'block', marginBottom: '10px' }}>What We Offer</strong>
                  We equip government agencies and organizations with the skills to excel through practical, hands-on programs in GIS, Remote Sensing, GNSS, Photogrammetry, and Space Technology.
              </div>
              <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '16px', lineHeight: '1.9' }}>
                  <strong style={{ color: '#C9822B', display: 'block', marginBottom: '10px' }}>Our Impact</strong>
                  With over 4 years of excellence, we have trained thousands of professionals and continue to be Ethiopia&apos;s leading institute for geospatial and space science education.
              </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
          <div className="footer-logo">
              <Image width={501} height={498} sizes="100px" src="/logo-transparent.png" alt="SSGI Logo" style={{ height: '80px', width: 'auto', objectFit: 'contain' }} />
          </div>
          <div className="copyright">&copy; {new Date().getFullYear()} SSGI - Addis Ababa, Ethiopia</div>
          <div className="footer-links">
              <a href="#">Privacy</a>
              <a href="#">Terms</a>
              <a href="#">Contact</a>
          </div>
      </footer>
    </div>
  );
}
