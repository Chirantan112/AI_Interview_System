// Browser Web Speech API Text-to-Speech Service

export interface SpeechSynthesisOptions {
  voice?: SpeechSynthesisVoice | null;
  rate?: number; // 0.8 to 1.5
  pitch?: number; // 0.8 to 1.2
  lang?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err: any) => void;
}

class BrowserSpeechSynthesisService {
  private synth: SpeechSynthesis | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.loadVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  private loadVoices(): void {
    if (this.synth) {
      this.voices = this.synth.getVoices();
    }
  }

  public isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  public getVoices(): SpeechSynthesisVoice[] {
    if (this.voices.length === 0 && this.synth) {
      this.voices = this.synth.getVoices();
    }
    return this.voices;
  }

  public speak(text: string, options: SpeechSynthesisOptions = {}): boolean {
    if (!this.synth) {
      options.onError?.('Speech synthesis is not supported on this browser.');
      return false;
    }

    // Cancel any currently speaking utterance
    this.stop();

    if (!text.trim()) return false;

    const utterance = new SpeechSynthesisUtterance(text);
    this.currentUtterance = utterance;

    utterance.rate = options.rate || 1.0;
    utterance.pitch = options.pitch || 1.0;
    utterance.lang = options.lang || 'en-IN';

    if (options.voice) {
      utterance.voice = options.voice;
    } else {
      // Pick matching language voice or standard english voice
      const targetLang = options.lang || 'en-IN';
      const matched = this.voices.find(v => v.lang.toLowerCase().replace('_', '-').startsWith(targetLang.toLowerCase().slice(0, 2)));
      if (matched) utterance.voice = matched;
    }

    utterance.onstart = () => {
      options.onStart?.();
    };

    utterance.onend = () => {
      this.currentUtterance = null;
      options.onEnd?.();
    };

    utterance.onerror = (e) => {
      // Ignore canceled error if intentional stop
      if (e.error !== 'canceled' && e.error !== 'interrupted') {
        console.warn('Speech synthesis error:', e);
        options.onError?.(e);
      }
      this.currentUtterance = null;
    };

    try {
      this.synth.speak(utterance);
      return true;
    } catch (err) {
      console.error('Speech speak failed:', err);
      options.onError?.(err);
      return false;
    }
  }

  public pause(): void {
    if (this.synth && this.synth.speaking && !this.synth.paused) {
      this.synth.pause();
    }
  }

  public resume(): void {
    if (this.synth && this.synth.paused) {
      this.synth.resume();
    }
  }

  public stop(): void {
    if (this.synth) {
      this.synth.cancel();
      this.currentUtterance = null;
    }
  }

  public isSpeaking(): boolean {
    return !!(this.synth && this.synth.speaking);
  }

  public isPaused(): boolean {
    return !!(this.synth && this.synth.paused);
  }
}

export const speechSynthesisService = new BrowserSpeechSynthesisService();
