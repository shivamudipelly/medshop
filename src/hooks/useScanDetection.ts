import { useEffect, useRef } from 'react';

type ScanCallback = (barcode: string) => void;

interface ScanOptions {
    minLength?: number;
    timeOut?: number; // Max time between keystrokes in ms
}

export const useScanDetection = (
    onScan: ScanCallback,
    options: ScanOptions = {}
) => {
    const { minLength = 3, timeOut = 50 } = options;
    const buffer = useRef<string>('');
    const lastKeyTime = useRef<number>(0);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const currentTime = Date.now();

            // If time between keys is too long, reset buffer (it's likely manual typing)
            if (currentTime - lastKeyTime.current > timeOut) {
                buffer.current = '';
            }

            lastKeyTime.current = currentTime;

            // Ignore special keys except Enter
            if (e.key.length > 1 && e.key !== 'Enter') {
                return;
            }

            if (e.key === 'Enter') {
                if (buffer.current.length >= minLength) {
                    e.preventDefault(); // Prevent form submission if inside a form
                    onScan(buffer.current);
                    buffer.current = '';
                }
            } else {
                buffer.current += e.key;
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [onScan, minLength, timeOut]);
};
