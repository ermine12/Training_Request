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

  return (
    <div className="font-sans text-brand-navy antialiased min-h-screen bg-[#f8f9fa] w-full absolute top-0 left-0">
      
      {/* Navigation Bar */}
      <PublicNav />

      {/* Hero Section */}
      <section className="relative h-[85vh] w-full hero-overlay flex flex-col justify-center items-center text-center px-4">
        <div className="max-w-4xl mx-auto mt-20">
          <h1 className="font-serif text-5xl md:text-7xl text-white font-semibold leading-tight mb-6 mt-10">
            Elevate your expertise <br /> in geospatial science.
          </h1>
          <p className="font-sans text-lg md:text-xl text-gray-200 font-light max-w-2xl mx-auto mb-10">
            A global network of high-precision technological training, space administration, and advanced mapping capabilities.
          </p>
          <div className="flex items-center justify-center space-x-4 border border-white/30 backdrop-blur-sm p-2 w-fit mx-auto cursor-pointer hover:bg-white/20 transition">
            <span className="text-white text-xs font-semibold tracking-widest uppercase px-6 py-2">Explore Our Programs</span>
          </div>
        </div>
      </section>

      {/* Programs Catalog */}
      <section className="w-full max-w-7xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <h2 className="font-serif text-4xl mb-4 text-brand-navy font-semibold tracking-tight">Professional Capacity Building</h2>
          <p className="text-brand-accent max-w-2xl mx-auto text-lg leading-relaxed font-light">
            Discover our specialized technical certificates designed for advanced professionals, engineers, and geospatial authorities.
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center items-center min-h-[300px]">
            <div className="w-10 h-10 border-4 border-brand-navy border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {programs.map((program, idx) => (
              <div key={program.id} className="bg-white border border-gray-200 course-card flex flex-col shadow-sm">
                <div className="h-64 overflow-hidden relative">
                  <Image 
                    src={program.image || fallbackImages[idx % fallbackImages.length]} 
                    alt={program.title} 
                    fill 
                    className="object-cover" 
                  />
                </div>
                <div className="p-8 flex flex-col flex-grow">
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-[0.18em] mb-3">{program.field}</p>
                  <h3 className="font-serif text-2xl text-brand-navy font-semibold mb-4 leading-snug">
                    {program.title}
                  </h3>
                  <p className="text-brand-accent font-light leading-relaxed mb-8 flex-grow">
                    {program.goal}
                  </p>
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mb-6 border-b pb-4">
                    Duration: {program.standard_duration}
                  </p>
                  <Link href={`/apply?program=${program.id}`} className="btn-outline w-full py-4 text-xs font-bold uppercase tracking-[0.15em]">
                    Request Now <span className="ml-3 text-lg font-normal">→</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bottom Action CTA */}
      <section className="w-full bg-brand-navy text-white py-20">
        <div className="max-w-4xl mx-auto text-center px-6">
          <h2 className="font-serif text-4xl mb-6 font-semibold">Need a Custom Curriculum?</h2>
          <p className="text-gray-300 font-light text-lg mb-10 max-w-2xl mx-auto">
            Work directly with our institute experts to build a tailored educational program that fits your organization's exact needs.
          </p>
          <Link href="/apply" className="bg-white text-brand-navy border border-white px-8 py-4 text-xs font-bold tracking-[0.1em] uppercase hover:bg-transparent hover:text-white transition-colors duration-300 inline-block">
            Build Custom Program
          </Link>
        </div>
      </section>

    </div>
  );
}
