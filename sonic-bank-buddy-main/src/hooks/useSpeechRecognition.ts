import { useState, useEffect, useRef, useCallback } from 'react';

interface SpeechRecognitionOptions {
  continuous?: boolean;
  interimResults?: boolean;
  lang?: string;
  maxAlternatives?: number;
}

interface SpeechRecognitionResult {
  transcript: string;
  confidence: number;
  isFinal: boolean;
}

export const useSpeechRecognition = (options: SpeechRecognitionOptions = {}) => {
  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [result, setResult] = useState<SpeechRecognitionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const recognitionRef = useRef<any>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Check for browser support
    const SpeechRecognition = 
      (window as any).SpeechRecognition || 
      (window as any).webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      setIsSupported(true);
      recognitionRef.current = new SpeechRecognition();
      
      const recognition = recognitionRef.current;
      
      // Configure recognition for Arabic
      recognition.continuous = options.continuous || true;
      recognition.interimResults = options.interimResults || true;
      recognition.lang = options.lang || 'ar-SA'; // Default to Arabic (Saudi Arabia)
      recognition.maxAlternatives = options.maxAlternatives || 3; // More alternatives for better Arabic recognition

      // Event handlers
      recognition.onstart = () => {
        console.log('Speech recognition started successfully');
        setIsListening(true);
        setError(null);
      };

      recognition.onresult = (event: any) => {
        console.log('Speech recognition result received, results count:', event.results.length);
        
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          console.log(`Result ${i}:`, {
            transcript: result[0].transcript,
            confidence: result[0].confidence,
            isFinal: result.isFinal
          });
        }
        
        const lastResult = event.results[event.results.length - 1];
        const transcript = lastResult[0].transcript;
        const confidence = lastResult[0].confidence;
        const isFinal = lastResult.isFinal;

        // Only update if we have actual content
        if (transcript && transcript.trim().length > 0) {
          setResult({
            transcript: transcript.trim(),
            confidence,
            isFinal
          });
          console.log('Updated speech result:', { transcript: transcript.trim(), confidence, isFinal });
        } else {
          console.log('Empty transcript received, ignoring');
        }

        // Reset timeout for continuous listening
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
        
        // Auto-restart after silence if continuous and final
        if (options.continuous && isFinal && transcript.trim().length > 0) {
          timeoutRef.current = setTimeout(() => {
            if (isListening && recognitionRef.current) {
              try {
                console.log('Auto-restarting recognition after final result');
                recognitionRef.current.start();
              } catch (err) {
                console.log('Recognition already active or failed to restart');
              }
            }
          }, 1000);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setError(event.error);
        setIsListening(false);
        
        // For microphone permission issues, just try to restart silently
        if (event.error === 'not-allowed') {
          console.log('Microphone permission denied - the user needs to allow microphone access in browser settings');
          // Don't restart automatically for permission issues
          return;
        }
        
        // Try to restart on certain errors silently
        if (event.error === 'no-speech' || event.error === 'audio-capture' || event.error === 'network') {
          setTimeout(() => {
            if (options.continuous && recognitionRef.current) {
              try {
                recognitionRef.current.start();
                console.log('Auto-restarted recognition after error:', event.error);
              } catch (err) {
                console.log('Failed to restart after error');
              }
            }
          }, 2000);
        }
      };

      recognition.onend = () => {
        console.log('Speech recognition ended');
        setIsListening(false);
      };
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [options.continuous, options.interimResults, options.lang, options.maxAlternatives]);

  const startListening = useCallback(() => {
    if (recognitionRef.current && !isListening) {
      try {
        setError(null);
        recognitionRef.current.start();
        console.log('Speech recognition start command sent');
      } catch (err: any) {
        console.error('Error starting recognition:', err);
        setError('Failed to start speech recognition');
      }
    } else if (isListening) {
      console.log('Speech recognition already listening');
    } else {
      console.log('Recognition ref not available');
    }
  }, [isListening]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    }
  }, [isListening]);

  const resetResult = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return {
    isSupported,
    isListening,
    result,
    error,
    startListening,
    stopListening,
    resetResult
  };
};