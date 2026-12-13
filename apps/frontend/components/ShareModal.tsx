'use client';

import { useState, useRef } from 'react';
import QRCode from 'react-qr-code';
import { BottomSheet } from './ui/BottomSheet';
import { Button } from './ui/Button';

interface ShareModalProps {
  gameCode: string;
  onClose: () => void;
}

export function ShareModal({ gameCode, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const getShareLink = () => {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/play?gameCode=${gameCode.toUpperCase()}`;
    }
    return '';
  };

  const handleCopy = async () => {
    const link = getShareLink();
    const markCopied = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };
    try {
      await navigator.clipboard.writeText(link);
      markCopied();
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = link;
      document.body.appendChild(textArea);
      textArea.select();
      const success = document.execCommand('copy');
      document.body.removeChild(textArea);
      if (success) markCopied();
    }
  };

  return (
    <BottomSheet title="Rally Your Crew" onClose={onClose} initialFocusRef={closeButtonRef}>
      <div className="space-y-5">
        <div className="flex justify-center">
          <div className="bg-[var(--color-text)] p-[18px] rounded-[20px] shadow-[0_0_40px_rgba(201,162,75,0.25)]">
            <QRCode
              size={180}
              value={getShareLink()}
              style={{ height: 'auto', maxWidth: '100%', width: '100%' }}
              viewBox="0 0 180 180"
              bgColor="#f4ead9"
              fgColor="#1c1404"
            />
          </div>
        </div>

        <div className="flex flex-col items-center space-y-1">
          <p className="eyebrow text-[var(--color-text-muted)]">Game Code</p>
          <p className="font-display text-4xl tracking-[0.08em] text-[var(--color-accent)]">
            {gameCode.toUpperCase()}
          </p>
        </div>

        <div className="space-y-3">
          <Button
            onClick={handleCopy}
            ariaLabel={copied ? 'Link copied to clipboard' : 'Copy invite link to clipboard'}
            size="lg"
            className="w-full"
          >
            {copied ? 'COPIED!' : 'COPY INVITE LINK'}
          </Button>
          <Button
            ref={closeButtonRef}
            onClick={onClose}
            variant="secondary"
            ariaLabel="Close share modal"
            className="w-full font-bold"
          >
            Done
          </Button>
        </div>
      </div>
    </BottomSheet>
  );
}
