// Browser Web Speech API Speech-to-Text Service

export interface SpeechRecognitionCallbacks {
  onResult: (transcript: string, isFinal: boolean) => void;
  onError: (error: string) => void;
  onEnd: () => void;
  onStart?: () => void;
}

class BrowserSpeechRecognitionService {
  private recognition: any = null;
  private isListening: boolean = false;
  private intentionalStop: boolean = false;
  private currentLanguage: string = 'en-IN';

  constructor() {
    this.initRecognition();
  }

  private initRecognition() {
    if (typeof window === 'undefined') return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 1;
    }
  }

  public isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }

  public start(callbacks: SpeechRecognitionCallbacks, lang: string = 'en-IN'): boolean {
    if (!this.recognition) {
      this.initRecognition();
    }
    if (!this.recognition) {
      callbacks.onError('Web Speech Recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.');
      return false;
    }

    if (this.isListening) {
      this.stop();
    }

    this.intentionalStop = false;
    this.currentLanguage = lang;
    this.recognition.lang = lang;

    this.recognition.onstart = () => {
      this.isListening = true;
      callbacks.onStart?.();
    };

    this.recognition.onresult = (event: any) => {
      let fullFinalTranscript = '';
      let interimTranscript = '';
      let hasNewFinal = false;

      // Accumulate all results in the current recognition session so earlier sentences are never lost
      for (let i = 0; i < event.results.length; ++i) {
        const item = event.results[i];
        const piece = item[0]?.transcript || '';
        if (item.isFinal) {
          fullFinalTranscript += piece + ' ';
          if (i >= event.resultIndex) {
            hasNewFinal = true;
          }
        } else {
          interimTranscript += piece;
        }
      }

      const combined = (fullFinalTranscript + interimTranscript).replace(/\s+/g, ' ').trim();
      callbacks.onResult(combined, hasNewFinal);
    };

    this.recognition.onerror = (event: any) => {
      // Suppress errors caused by intentional stop/abort
      if (this.intentionalStop && (event.error === 'aborted' || event.error === 'no-speech')) {
        this.isListening = false;
        return;
      }

      let errorMsg = 'Speech recognition error.';
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        errorMsg = 'Microphone permission was denied. Please allow microphone access in your browser settings.';
      } else if (event.error === 'audio-capture') {
        errorMsg = 'No microphone was found or it is currently in use by another app.';
      } else if (event.error === 'no-speech') {
        errorMsg = 'No speech detected. Click the microphone again when you are ready to speak.';
      } else if (event.error === 'network') {
        errorMsg = 'Network error during browser speech recognition. Check your internet connection or type your answer below.';
      } else if (event.error === 'aborted') {
        this.isListening = false;
        return;
      }
      this.isListening = false;
      callbacks.onError(errorMsg);
    };

    this.recognition.onend = () => {
      this.isListening = false;
      callbacks.onEnd();
    };

    try {
      this.recognition.start();
      return true;
    } catch (err: any) {
      console.warn('Failed to start speech recognition:', err);
      // Reinitialize once if recognition instance got into a stale state
      try {
        this.initRecognition();
        this.recognition.lang = this.currentLanguage;
        this.recognition.start();
        return true;
      } catch (retryErr: any) {
        callbacks.onError('Could not start microphone listener: ' + (retryErr.message || err.message || 'Unknown error'));
        return false;
      }
    }
  }

  public stop(): void {
    this.intentionalStop = true;
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch {
        // Ignored
      }
    }
    this.isListening = false;
  }

  public abort(): void {
    this.intentionalStop = true;
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch {
        // Ignored
      }
    }
    this.isListening = false;
  }

  public getIsListening(): boolean {
    return this.isListening;
  }
}

export const speechRecognitionService = new BrowserSpeechRecognitionService();
