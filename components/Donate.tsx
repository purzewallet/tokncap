"use client";

import { faCheck, faCopy, faHeart, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import qrcode from "qrcode-generator";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useConfig } from "./Providers";

/** Heart button that opens a bottom sheet with the donation QR codes. */
export default function Donate() {
  const { config } = useConfig();
  const dialog = useRef<HTMLDialogElement>(null);
  const [token, setToken] = useState(false);
  const [copied, setCopied] = useState(false);
  const { bchAddress, tokenAddress } = config.donation;
  const address = token ? tokenAddress : bchAddress;
  const label = token ? "CashToken" : "BCH";

  const qr = qrcode(0, "M");
  qr.addData(address);
  qr.make();

  const copy = () =>
    navigator.clipboard.writeText(address).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      },
      () => window.prompt(`${label} address`, address),
    );
  const tab = (value: boolean, text: string) => (
    <button onClick={() => { setToken(value); setCopied(false); }} aria-pressed={token === value} className={`h-10 flex-1 rounded-full text-sm font-semibold ${token === value ? "bg-primary text-background" : "text-textMuted"}`}>
      {text}
    </button>
  );

  return (
    <>
      <button onClick={() => dialog.current?.showModal()} aria-label="Donate" title="Donate" className="h-10 w-10 shrink-0 rounded-lg border border-border text-primary">
        <FontAwesomeIcon icon={faHeart} />
      </button>
      {/* In document.body so the sticky header cannot clip it. */}
      {createPortal(
        <dialog ref={dialog} onClick={(e) => e.target === e.currentTarget && dialog.current?.close()} aria-labelledby="donate-title" className="sheet rounded-t-3xl border border-border bg-card text-text md:rounded-3xl">
          <div className="space-y-3 p-4">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <h2 id="donate-title" className="text-xl font-bold">Support {config.appName}</h2>
                <p className="text-sm text-textMuted">
                  If you enjoy using {config.appName}, a donation helps me continue building and maintaining the app. Thank you for your support.
                </p>
              </div>
              <button onClick={() => dialog.current?.close()} aria-label="Close" className="h-10 w-10 shrink-0 rounded-full bg-background">
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </div>
            <div className="flex rounded-full bg-background p-1">
              {tab(false, "BCH address")}
              {tab(true, "CashToken address")}
            </div>
            {/* Always dark on white so wallets can scan it in either theme. */}
            <div className="mx-auto w-52 rounded-2xl p-1" style={{ background: "#fff", color: "#000" }} role="img" aria-label={`${label} address QR code`} dangerouslySetInnerHTML={{ __html: qr.createSvgTag({ scalable: true, margin: 16, cellSize: 4 }) }} />
            <p className="break-all text-center font-mono text-xs text-textMuted">{address}</p>
            <button onClick={copy} className="h-12 w-full rounded-2xl bg-primary font-semibold text-background">
              <FontAwesomeIcon icon={copied ? faCheck : faCopy} className="mr-2" />
              {copied ? "Address copied" : `Copy ${label} address`}
            </button>
            <p className="text-xs text-textMuted">
              Both addresses point to the same {config.appName} donation wallet. Use the CashToken address when sending CashTokens.
            </p>
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
