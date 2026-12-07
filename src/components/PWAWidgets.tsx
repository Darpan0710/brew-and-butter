import React, { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';
import {
  AnimatedCloseIcon,
  AnimatedDownloadIcon,
  AnimatedWifiOffIcon,
} from './AnimatedIcons';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center gap-2 border border-[#26201B]/25 text-[#26201B] hover:bg-[#26201B] hover:text-[#F5F0E8] transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
        }`}
      >
        <AnimatedDownloadIcon className="w-3.5 h-3.5" />
        Install Café App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center gap-2 border border-[#26201B]/25 text-[#26201B] hover:bg-[#26201B] hover:text-[#F5F0E8] transition-colors whitespace-nowrap shrink-0 ${
            compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'
          }`}
        >
          <AnimatedDownloadIcon className="w-3.5 h-3.5" />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#26201B]/60 p-4">
            <div className="w-full max-w-sm bg-[#FAF7F2] border border-[#26201B]/15 p-6 text-[#26201B]">
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-serif text-xl font-medium">Install Brew &amp; Butter</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close installation guide"
                  className="p-1 text-[#6E6359] hover:text-[#26201B]"
                >
                  <AnimatedCloseIcon className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-3 text-sm text-[#6E6359] leading-relaxed">
                1. Tap the <strong className="text-[#26201B]">Share</strong> icon in Safari&apos;s toolbar.<br />
                2. Scroll down and select <strong className="text-[#26201B]">Add to Home Screen</strong> for quick offline menu access.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full bg-[#3B2E26] text-[#F5F0E8] py-2.5 text-sm font-medium hover:bg-[#26201B] transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-[95] flex items-center gap-2.5 bg-[#26201B] text-[#F5F0E8] border border-[#9E7B56]/40 px-4 py-2.5 text-xs max-w-md shadow-sm"
    >
      <AnimatedWifiOffIcon className="w-4 h-4 text-[#D8B472] shrink-0" />
      <span>
        You are offline — cached menu browsing is available; checkout, payments, and live tracking require internet.
      </span>
    </div>
  );
}
