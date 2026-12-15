'use client';

import { useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import { BottomSheet } from './ui/BottomSheet';
import { roundLabels } from '@/lib/roundLanguage';
import { Button } from './ui/Button';

const QRCode = dynamic(() => import('react-qr-code'), {
  ssr: false,
  loading: () => <div aria-hidden="true" style={{ width: 180, height: 180 }} />,
});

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
    <BottomSheet title={roundLabels.invite} description="Scan to join this round, or send the invite link." onClose={onClose} initialFocusRef={closeButtonRef}>
      <div className="space-y-5">
        <div className="invite-ticket">
          <div className="font-display mb-4 text-lg">PUB GOLF</div>
          <QRCode size={180} value={getShareLink()} style={{ height: 'auto', maxWidth: '100%' }}
            bgColor="#f4ead9" fgColor="#14271c" />
          <p className="eyebrow pt-4 mt-5 border-t border-dashed">{roundLabels.gameCode}</p>
          <p className="font-display text-3xl tracking-[0.08em]">{gameCode.toUpperCase()}</p>
        </div>

        <div className="space-y-3">
          <Button
            onClick={handleCopy}
            ariaLabel={copied ? 'Link copied to clipboard' : 'Copy invite link to clipboard'}
            size="lg"
            className="w-full"
          >
            {copied ? 'Link copied' : 'Copy invite link'}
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
