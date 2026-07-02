// src/services/ai/speechEngine.ts

class SpeechEngine {
  private muted: boolean = false;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private pauseTimeout: any = null;
  private speakTimeout: any = null;
  private isSpeakingStep: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ep-voice-enabled');
      this.muted = saved === 'false';

      // Warm up the voices list on load for Chromium-based browsers
      if (window.speechSynthesis) {
        window.speechSynthesis.getVoices();
        window.speechSynthesis.onvoiceschanged = () => {
          window.speechSynthesis.getVoices();
        };
      }
    }
  }

  isBrave(): boolean {
    return typeof navigator !== 'undefined' && (navigator as any).brave !== undefined;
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

  cancel() {
    if (this.pauseTimeout) {
      clearTimeout(this.pauseTimeout);
      this.pauseTimeout = null;
    }
    if (this.speakTimeout) {
      clearTimeout(this.speakTimeout);
      this.speakTimeout = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    this.currentUtterance = null;
    this.isSpeakingStep = false;
  }

  // Helper to find the best neural or natural sounding voice
  private getBestVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !window.speechSynthesis) return null;
    const voices = window.speechSynthesis.getVoices();
    
    // Sort / filter for high quality English voices, avoiding Siri voices which are restricted on macOS for 3rd-party browsers
    const enVoices = voices.filter(v => 
      v.lang.startsWith('en') && 
      !v.name.toLowerCase().includes('siri')
    );
    
    // Look for Google Neural, Apple Premium, Microsoft Natural, or premium/neural voices
    const premiumKeywords = ['neural', 'natural', 'google', 'premium', 'samantha', 'daniel', 'david', 'hazel', 'zira'];
    for (const kw of premiumKeywords) {
      const match = enVoices.find(v => v.name.toLowerCase().includes(kw));
      if (match) return match;
    }
    
    return enVoices[0] || null;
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
        window.speechSynthesis.speak(instructionUtterance);
      }, 500);
    };

    stepLabelUtterance.onerror = () => {
      this.isSpeakingStep = false;
      if (onEnd) onEnd();
    };

    this.currentUtterance = stepLabelUtterance;

    // Crucial: Wait 150ms after cancel() before speaking to avoid the Chromium engine hang bug
    this.speakTimeout = setTimeout(() => {
      if (this.muted || !this.isSpeakingStep) return;
      window.speechSynthesis.speak(stepLabelUtterance);
    }, 150);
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

    if (this.speakTimeout) {
      clearTimeout(this.speakTimeout);
      this.speakTimeout = null;
    }

    // Cancel past coaching messages
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }
    
    const utterance = new SpeechSynthesisUtterance(cleanMsg);
    utterance.rate = 0.95;
    utterance.pitch = 1.0;
    
    const voice = this.getBestVoice();
    if (voice) {
      utterance.voice = voice;
    }

    this.currentUtterance = utterance;

    // Crucial: Wait 150ms after cancel() to avoid the Chromium engine hang bug
    this.speakTimeout = setTimeout(() => {
      if (this.muted || this.isSpeakingStep) return;
      window.speechSynthesis.speak(utterance);
    }, 150);
  }
}

export const speechEngine = new SpeechEngine();
