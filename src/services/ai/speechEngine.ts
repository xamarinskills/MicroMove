// src/services/ai/speechEngine.ts

class SpeechEngine {
  private muted: boolean = false;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private pauseTimeout: any = null;
  private isSpeakingStep: boolean = false;
  private preferredLang: string = 'en-US';
  private volumeScale: number = 0.6;

  constructor() {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ep-voice-enabled');
      this.muted = saved === 'false';
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    localStorage.setItem('ep-voice-enabled', muted ? 'false' : 'true');
    if (muted) {
      this.cancel();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVoicePreference(audioVoice: string, volumePreference: number) {
    let lang = 'en-US';
    if (audioVoice) {
      if (audioVoice.includes('EN-GB')) lang = 'en-GB';
      else if (audioVoice.includes('EN-AU')) lang = 'en-AU';
    }
    this.preferredLang = lang;
    this.volumeScale = (volumePreference ?? 60) / 100;
  }

  cancel() {
    if (this.pauseTimeout) {
      clearTimeout(this.pauseTimeout);
      this.pauseTimeout = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      // Resume first to ensure cancel succeeds in all browsers
      try { window.speechSynthesis.resume(); } catch {}
      try { window.speechSynthesis.cancel(); } catch {}

      // Retry cancel 50ms later to clear any race condition queued items in browser
      setTimeout(() => {
        try { window.speechSynthesis.resume(); } catch {}
        try { window.speechSynthesis.cancel(); } catch {}
      }, 50);
    }
    this.currentUtterance = null;
    this.isSpeakingStep = false;
  }

  // Helper to find the best neural or natural sounding voice matching preferredLang
  private getBestVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !window.speechSynthesis) return null;
    const voices = window.speechSynthesis.getVoices();
    
    // Filter for voices matching preferred language prefix
    const matchingVoices = voices.filter(v => 
      v.lang.toLowerCase().replace('_', '-').startsWith(this.preferredLang.toLowerCase())
    );
    
    // Look for Google Neural, Apple Premium, Microsoft Natural, or premium/neural voices
    const premiumKeywords = ['neural', 'natural', 'google', 'premium', 'samantha', 'daniel', 'david', 'hazel', 'zira'];
    for (const kw of premiumKeywords) {
      const match = matchingVoices.find(v => v.name.toLowerCase().includes(kw));
      if (match) return match;
    }
    
    return matchingVoices[0] || voices.filter(v => v.lang.startsWith('en'))[0] || null;
  }

  private cleanText(text: string): string {
    return text
      .replace(/[\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD00-\uDFFF]/g, '') // Emojis
      .replace(/[#*`_]/g, '') // Markdown
      .trim();
  }

  /**
   * Speaks the step number, pauses for 0.5s, then speaks the step instruction.
   */
  speakStep(stepNum: number, instruction: string, onEnd?: () => void) {
    this.cancel();
    if (this.muted) {
      if (onEnd) onEnd();
      return;
    }

    this.isSpeakingStep = true;
    const cleanInstruction = this.cleanText(instruction);

    if (typeof window === 'undefined' || !window.speechSynthesis) {
      if (onEnd) onEnd();
      return;
    }

    // Step number speech utterance
    const stepLabelUtterance = new SpeechSynthesisUtterance(`Step ${stepNum}`);
    stepLabelUtterance.rate = 0.90; // Balanced, natural pacing
    stepLabelUtterance.pitch = 1.0;
    stepLabelUtterance.volume = this.volumeScale;
    
    const voice = this.getBestVoice();
    if (voice) {
      stepLabelUtterance.voice = voice;
    }

    stepLabelUtterance.onend = () => {
      if (this.muted || !this.isSpeakingStep) return;

      // 0.5 second pause between step number and instruction
      this.pauseTimeout = setTimeout(() => {
        if (this.muted || !this.isSpeakingStep) return;

        const instructionUtterance = new SpeechSynthesisUtterance(cleanInstruction);
        instructionUtterance.rate = 0.95; // encouraging wellness coach pacing
        instructionUtterance.pitch = 1.0;
        instructionUtterance.volume = this.volumeScale;
        if (voice) {
          instructionUtterance.voice = voice;
        }

        instructionUtterance.onend = () => {
          this.isSpeakingStep = false;
          if (onEnd) onEnd();
        };

        instructionUtterance.onerror = () => {
          this.isSpeakingStep = false;
          if (onEnd) onEnd();
        };

        this.currentUtterance = instructionUtterance;
        try { window.speechSynthesis.resume(); } catch {}
        window.speechSynthesis.speak(instructionUtterance);
      }, 500);
    };

    stepLabelUtterance.onerror = () => {
      this.isSpeakingStep = false;
      if (onEnd) onEnd();
    };

    this.currentUtterance = stepLabelUtterance;
    try { window.speechSynthesis.resume(); } catch {}
    window.speechSynthesis.speak(stepLabelUtterance);
  }

  /**
   * Speaks live AI coaching corrections. Does NOT interrupt if the step instruction is actively speaking,
   * to ensure instructions are never truncated.
   */
  speakCoaching(message: string) {
    if (this.muted || this.isSpeakingStep) {
      // Don't interrupt step instructions or speak if muted
      return;
    }

    const cleanMsg = this.cleanText(message);
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    // Cancel past coaching messages
    if (window.speechSynthesis.speaking) {
      try { window.speechSynthesis.resume(); } catch {}
      try { window.speechSynthesis.cancel(); } catch {}
    }
    
    const utterance = new SpeechSynthesisUtterance(cleanMsg);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    utterance.volume = this.volumeScale;
    
    const voice = this.getBestVoice();
    if (voice) {
      utterance.voice = voice;
    }

    this.currentUtterance = utterance;
    try { window.speechSynthesis.resume(); } catch {}
    window.speechSynthesis.speak(utterance);
  }
}

export const speechEngine = new SpeechEngine();
