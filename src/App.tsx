import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Navbar } from './components/Navbar';
import { PreRegisterSection } from './components/PreRegisterSection';
import { CompactFAQ } from './components/CompactFAQ';
import { Footer } from './components/Footer';
import { ScrollProgressBar } from './components/ScrollHUD';
import { SmoothScrollProvider } from './components/SmoothScrollProvider';
import { Global3DBackground } from './components/Global3DBackground';
import { ContinuousScrollStory } from './components/ContinuousScrollStory';
import { FeatureDeckSection } from './components/FeatureDeckSection';
import { ECGRevealLoader } from './components/ECGRevealLoader';
import { PageCounter } from './components/PageCounter';
import { SectionCarousel } from './components/SectionCarousel';
import { DigitalCardModal } from './components/DigitalCardModal';
import {
  subscribeToUserEnrollment,
  type EnrollmentReceipt,
} from './lib/enrollment';
import { signInWithGoogle, signOutUser, subscribeToAuth } from './lib/auth';

export function App() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [userReceipt, setUserReceipt] = useState<EnrollmentReceipt | null>(null);

  useEffect(() => {
    return subscribeToAuth((user) => {
      setAuthUser(user);
      if (!user) {
        setUserReceipt(null);
        setCardModalOpen(false);
      }
    });
  }, []);

  useEffect(() => {
    const email = authUser?.email;
    if (!email) return;
    return subscribeToUserEnrollment(email, (receipt) => {
      setUserReceipt(receipt);
    });
  }, [authUser?.email]);

  const handleSignIn = async () => {
    try {
      const user = await signInWithGoogle();
      if (!user && typeof window !== 'undefined') {
        const { getFirebaseAuth } = await import('./lib/firebase');
        if (!getFirebaseAuth()) {
          window.alert('Firebase Auth is not configured in this build.');
        }
      }
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Google sign-in failed. Check Firebase settings.';
      window.alert(message);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
    } catch {
      // Ignore sign-out errors
    }
  };

  const handleViewCard = () => {
    if (!authUser) {
      void handleSignIn();
      return;
    }
    setCardModalOpen(true);
  };

  const scrollToPreRegister = () => {
    const el = document.getElementById('pre-register');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <SmoothScrollProvider>
      <div className="relative min-h-screen bg-[#050509] text-[#F5F6FA] flex flex-col font-sans selection:bg-[#FF5500] selection:text-[#F5F6FA]">
        {/* Heartbeat ECG Reveal Loader */}
        <ECGRevealLoader />

        {/* Persistent Full-Viewport 3D Scene */}
        <Global3DBackground />

        <ScrollProgressBar />

        {/* Centered Flying Page Counter */}
        <PageCounter />

        <Navbar
          onOpenWaitlist={scrollToPreRegister}
          authUser={authUser}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
        />

        {/* Clean, balanced 3D scroll journey */}
        <main className="relative z-10 flex-1">
          <ContinuousScrollStory
            onJoinWaitlist={scrollToPreRegister}
            onViewCard={handleViewCard}
          />
          <FeatureDeckSection />
          <PreRegisterSection
            key={authUser?.email ?? 'anon'}
            defaultEmail={authUser?.email ?? ''}
            onEnrolled={(receipt) => setUserReceipt(receipt)}
            onViewCard={authUser ? handleViewCard : undefined}
          />
          <CompactFAQ />
        </main>

        <DigitalCardModal
          isOpen={cardModalOpen}
          onClose={() => setCardModalOpen(false)}
          receipt={userReceipt}
          onJoinWaitlist={scrollToPreRegister}
        />

        {/* Main Page Section Carousel with Glitch Reveal */}
        <SectionCarousel />

        <div className="relative z-10">
          <Footer />
        </div>
      </div>
    </SmoothScrollProvider>
  );
}

export default App;
