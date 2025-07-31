import { useState, useEffect, useRef } from 'react';

interface TTSOptions {
  rate?: number;
  pitch?: number;
  volume?: number;
  voice?: SpeechSynthesisVoice | null;
}

export const useTTS = () => {
  const [isSupported, setIsSupported] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    // Always check and set TTS support status
    const checkTTSSupport = () => {
      if ('speechSynthesis' in window) {
        console.log('TTS: speechSynthesis available, setting supported to true');
        setIsSupported(true);
        
        const loadVoices = () => {
          const availableVoices = window.speechSynthesis.getVoices();
          console.log('TTS: Loading voices, count:', availableVoices.length);
          setVoices(availableVoices);
        };

        // Load voices immediately
        loadVoices();
        
        // Also load voices when they change (for browsers that load voices asynchronously)
        window.speechSynthesis.addEventListener('voiceschanged', loadVoices);

        // Fallback: try loading voices after a short delay for browsers that need it
        setTimeout(loadVoices, 100);
        setTimeout(loadVoices, 500); // Additional fallback

        return () => {
          window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
        };
      } else {
        console.log('TTS: speechSynthesis not available');
        setIsSupported(false);
      }
    };

    // Initial check
    checkTTSSupport();

    // Recheck TTS support periodically to handle edge cases
    const recheckInterval = setInterval(() => {
      if ('speechSynthesis' in window && !isSupported) {
        console.log('TTS: Rechecking support - speechSynthesis found');
        setIsSupported(true);
      }
    }, 1000);

    return () => {
      clearInterval(recheckInterval);
    };
  }, []); // Empty dependency array to run only once

  const speak = (text: string, options: TTSOptions = {}) => {
    console.log('TTS speak called with:', text);
    console.log('TTS isSupported:', isSupported);
    console.log('TTS speechSynthesis in window:', 'speechSynthesis' in window);
    
    // Force check if TTS is available even if isSupported is false
    if (!('speechSynthesis' in window)) {
      console.log('TTS: speechSynthesis not in window, cannot speak');
      return;
    }

    if (!text.trim()) {
      console.log('TTS: empty text, returning');
      return;
    }

    // Force set supported if speechSynthesis exists but isSupported is false
    if (!isSupported && 'speechSynthesis' in window) {
      console.log('TTS: Force setting isSupported to true');
      setIsSupported(true);
    }

    // Cancel any current speech
    window.speechSynthesis.cancel();
    console.log('TTS cancelled previous speech');

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Set options with defaults optimized for Arabic
    utterance.rate = options.rate || 0.8; // Slower rate for Arabic clarity
    utterance.pitch = options.pitch || 1;
    utterance.volume = options.volume || 1;
    utterance.lang = 'ar-SA'; // Set Arabic language
    
    // Try to use an Arabic voice
    if (options.voice) {
      utterance.voice = options.voice;
    } else {
      // Prefer Arabic voices for better pronunciation
      const arabicVoice = voices.find(voice => 
        voice.lang.startsWith('ar') && 
        (voice.name.includes('Google') || voice.name.includes('Microsoft') || voice.name.includes('Zayed'))
      ) || voices.find(voice => voice.lang.startsWith('ar'));
      
      // If no Arabic voice found, use any available voice but still set language
      if (arabicVoice) {
        utterance.voice = arabicVoice;
        console.log('Using Arabic voice:', arabicVoice.name);
      } else {
        console.log('No Arabic voice found, using default with ar-SA language');
        // Even with English voice, setting language helps pronunciation
        utterance.lang = 'ar-SA';
      }
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
      console.log('TTS started:', text);
    };
    
    utterance.onend = () => {
      setIsSpeaking(false);
      console.log('TTS ended');
    };
    
    utterance.onerror = (event) => {
      setIsSpeaking(false);
      console.error('TTS error:', event);
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const stop = () => {
    if (isSupported) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const pause = () => {
    if (isSupported && isSpeaking) {
      window.speechSynthesis.pause();
    }
  };

  const resume = () => {
    if (isSupported) {
      window.speechSynthesis.resume();
    }
  };

  return {
    isSupported,
    isSpeaking,
    voices,
    speak,
    stop,
    pause,
    resume
  };
};