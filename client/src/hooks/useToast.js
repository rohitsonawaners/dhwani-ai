import { useCallback, useEffect, useRef, useState } from 'react';

export function useToast(durationMs = 2800) {
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);
  const timerRef = useRef(null);

  const showToast = useCallback(
    (text) => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
      setMessage(text);
      setVisible(true);
      timerRef.current = window.setTimeout(() => {
        setVisible(false);
        timerRef.current = null;
      }, durationMs);
    },
    [durationMs]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return { message, visible, showToast };
}
