'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { handleFetch } from '@/lib/api';
import PublicNav from '@/components/public/PublicNav';

export default function Home() {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fallback images in case the DB doesn't have an image path (which it currently doesn't)
  const fallbackImages = [
    "https://images.unsplash.com/photo-1524661135-423995f22d0b?q=80&w=2074&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=2072&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?q=80&w=2070&auto=format&fit=crop"
  ];

  // Static fallback catalog shown when backend is unavailable or empty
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
          // Backend returned empty — show static catalog
          setPrograms(staticPrograms);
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

  // Scroll-dot indicator — independent of programs
  useEffect(() => {
    const sdots = document.querySelectorAll('.scroll-dot');
    const handleScroll = () => {
      const i = Math.min(Math.floor(window.scrollY / window.innerHeight), sdots.length - 1);
      sdots.forEach((d, j) => d.classList.toggle('active', j === i));
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="w-full overflow-x-hidden bg-ink">
      {/* Navigation */}
      <PublicNav />

      {/* Hero Section */}
      <section className="hero-luxury" id="home">
        <div className="hero-photo"></div>
        <div className="hero-grad"></div>
        <div className="hero-grad-b"></div>

        <div className="hero-copy">
          <div className="hero-eyebrow">Space Science &amp; Geospatial Institute</div>
          <h1 className="hero-title">Elevate<br />Your<br /><em>Expertise.</em></h1>
          <p className="hero-sub">A global network of high-precision technological training, space administration, and advanced mapping capabilities.</p>
        </div>

        <div className="hero-social">
          <a href="#">LinkedIn</a>
          <a href="#">YouTube</a>
        </div>

        <div className="hero-card">
          <div className="hero-card-label">Headquarters</div>
          <div className="hero-card-title">Addis Ababa, Ethiopia</div>
          <div className="hero-card-body">Serving governmental and research organisations across Africa and the broader international community.</div>
        </div>

        <div className="hero-stats">
          <div className="hero-stat">
            <div className="hero-stat-num">18<sup>+</sup></div>
            <div className="hero-stat-label">Programs Offered</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">40<sup>+</sup></div>
            <div className="hero-stat-label">Requests Accepted</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">2,500<sup>+</sup></div>
            <div className="hero-stat-label">Daily Visits</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-num">25<sup>yrs</sup></div>
            <div className="hero-stat-label">Years of Excellence</div>
          </div>
        </div>
      </section>

      {/* Programs Section */}
      <section className="programs-section" id="programs">
        <div className="section-top">
          <div>
            <div className="section-eyebrow">What We Offer</div>
            <h2 className="section-heading">Training Programs</h2>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center min-h-96">
            <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="pgrid">
            {programs.map((program, idx) => (
              <Link key={program.id} href={`/apply?program=${program.id}`} className="program-card block hover:scale-[1.02] transition-transform duration-300">
                <div className="pc-iw">
                  <img
                    src={program.image || fallbackImages[idx % fallbackImages.length]}
                    alt={program.title}
                    className="pc-img"
                  />
                </div>
                <div className="pc-body">
                  <div className="pc-cat">{program.field}</div>
                  <h3 className="pc-name">{program.title}</h3>
                  <p className="pc-desc">{program.goal}</p>
                  <div className="pc-foot">
                    <span className="pc-dur">Duration: {program.standard_duration}</span>
                    <span className="pc-req">
                      Request Now <span className="arr"></span>
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* CTA Section */}
      <section className="cta-section" id="about">
        <div>
          <div className="cta-eyebrow">Tailored Education</div>
          <h2 className="cta-heading">Need a Custom<br />Curriculum?</h2>
        </div>
        <div className="cta-right">
          <p className="cta-sub">Work directly with our institute experts to build a tailored educational programme that fits your organisation's exact needs.</p>
          <a href="#" className="hero-cta">Build Custom Programme</a>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer-luxury" id="facilities">
        <div className="ft-grid">
          <div>
            <div className="ft-brand">SSGI</div>
            <p className="ft-tag">Space Science &amp; Geospatial Institute — advancing geospatial expertise globally.</p>
          </div>
          <div className="ft-col">
            <div className="ft-head">Programs</div>
            <ul>
              <li><a href="#">GIS &amp; Mapping</a></li>
              <li><a href="#">Remote Sensing</a></li>
              <li><a href="#">GNSS &amp; Navigation</a></li>
              <li><a href="#">LiDAR Processing</a></li>
              <li><a href="#">Space Policy</a></li>
            </ul>
          </div>
          <div className="ft-col">
            <div className="ft-head">Institute</div>
            <ul>
              <li><a href="#">About Us</a></li>
              <li><a href="#">Facilities</a></li>
              <li><a href="#">My Requests</a></li>
              <li><a href="#">Contact</a></li>
            </ul>
          </div>
          <div className="ft-col">
            <div className="ft-head">Connect</div>
            <ul>
              <li><a href="#">LinkedIn</a></li>
              <li><a href="#">YouTube</a></li>
              <li><a href="#">Twitter / X</a></li>
            </ul>
          </div>
        </div>
        <div className="ft-bottom">
          <p className="ft-copy">© 2025 <span>SSGI</span>. All rights reserved.</p>
          <p className="ft-copy">Addis Ababa, Ethiopia</p>
        </div>
      </footer>

      {/* Scroll Indicator Dots */}
      <div className="scroll-dots">
        <div className="scroll-dot active"></div>
        <div className="scroll-dot"></div>
        <div className="scroll-dot"></div>
      </div>
    </div>
  );
}
