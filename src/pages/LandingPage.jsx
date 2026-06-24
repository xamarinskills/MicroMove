import { useScrollReveal } from '../hooks/useScrollReveal';
import Cursor from '../components/Cursor';
import Navbar from '../components/Navbar';
import Ticker from '../components/Ticker';
import Hero from '../components/Hero';
import PainSection from '../components/PainSection';
import HowItWorks from '../components/HowItWorks';
import ExerciseCarousel from '../components/ExerciseCarousel';
import FeaturesGrid from '../components/FeaturesGrid';
import AudienceSection from '../components/AudienceSection';
import PostureTipWidget from '../components/PostureTipWidget';
import CTASection from '../components/CTASection';
import Footer from '../components/Footer';
import CinematicCanvas from '../components/CinematicCanvas';
import SoundController from '../components/SoundController';

export default function LandingPage() {
  useScrollReveal();

  return (
    <>
      <Cursor />
      <Navbar />
      <Ticker />
      <SoundController />
      <CinematicCanvas />
      <main style={{ position: 'relative', zIndex: 10, background: 'transparent' }}>
        <Hero />
        {/* PostureChecker will be integrated in page3_exercise_library */}
        {/* <PostureChecker /> */}
        <PainSection />
        <HowItWorks />
        <ExerciseCarousel />
        <FeaturesGrid />
        <AudienceSection />
        <PostureTipWidget />
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
