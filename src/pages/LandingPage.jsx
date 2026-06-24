import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useScrollReveal } from '../hooks/useScrollReveal';
import Cursor from '../components/Cursor';
import Navbar from '../components/Navbar';
import Ticker from '../components/Ticker';
import Hero from '../components/Hero';
import PainSection from '../components/PainSection';
import BodyVisualizer from '../components/BodyVisualizer';
import KpiGrid from '../components/KpiGrid';
import TelemetryHUD from '../components/TelemetryHUD';
import PostureTipWidget from '../components/PostureTipWidget';
import CTASection from '../components/CTASection';
import Footer from '../components/Footer';
import CinematicCanvas from '../components/CinematicCanvas';
import SoundController from '../components/SoundController';

gsap.registerPlugin(ScrollTrigger);

export default function LandingPage() {
  useScrollReveal();

  useEffect(() => {
    // Initialize Lenis smooth scroll
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    // Update ScrollTrigger on scroll
    lenis.on('scroll', ScrollTrigger.update);

    return () => {
      lenis.destroy();
      ScrollTrigger.getAll().forEach(t => t.kill());
    };
  }, []);

  return (
    <>
      <Cursor />
      <Navbar />
      <Ticker />
      <SoundController />
      <CinematicCanvas />
      <main style={{ position: 'relative', zIndex: 10, background: 'transparent' }}>
        <Hero />
        <PainSection />
        <BodyVisualizer />
        <KpiGrid />
        <TelemetryHUD />
        <PostureTipWidget />
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
