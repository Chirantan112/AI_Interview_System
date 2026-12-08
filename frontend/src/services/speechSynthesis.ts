// Browser Web Speech API Text-to-Speech Service

export interface SpeechSynthesisOptions {
  voice?: SpeechSynthesisVoice | null;
  rate?: number; // 0.8 to 1.5
  pitch?: number; // 0.8 to 1.2
  lang?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onError?: (err: any) => void;
}

class BrowserSpeechSynthesisService {
  private synth: SpeechSynthesis | null = null;
  private voices: SpeechSynthesisVoice[] = [];
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private voiceListeners: Set<(voices: SpeechSynthesisVoice[]) => void> = new Set();

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.loadVoices();
      if (typeof this.synth.addEventListener === 'function') {
        this.synth.addEventListener('voiceschanged', () => this.loadVoices());
      } else if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  private loadVoices(): void {
    if (this.synth) {
      this.voices = this.synth.getVoices();
      this.voiceListeners.forEach((cb) => cb(this.voices));
    }
  }

  public onVoicesChanged(listener: (voices: SpeechSynthesisVoice[]) => void): () => void {
    this.voiceListeners.add(listener);
    if (this.voices.length > 0) {
      listener(this.voices);
    }
    return () => {
      this.voiceListeners.delete(listener);
    };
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

  public findBestVoiceForLanguage(lang: string): SpeechSynthesisVoice | null {
    const allVoices = this.getVoices();
    if (allVoices.length === 0) return null;

    const normalized = lang.toLowerCase().replace('_', '-');
    const exactMatch = allVoices.find((v) => v.lang.toLowerCase().replace('_', '-') === normalized);
    if (exactMatch) return exactMatch;

    const prefix = normalized.split('-')[0];
    const prefixMatch = allVoices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (prefixMatch) return prefixMatch;

    return allVoices[0];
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
      const matched = this.findBestVoiceForLanguage(utterance.lang);
      if (matched) utterance.voice = matched;
    }

    utterance.onstart = () => {
      options.onStart?.();
    };

    utterance.onpause = () => {
      options.onPause?.();
    };

    utterance.onresume = () => {
      options.onResume?.();
    };

    utterance.onend = () => {
      this.currentUtterance = null;
      options.onEnd?.();
    };

    utterance.onerror = (e) => {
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
