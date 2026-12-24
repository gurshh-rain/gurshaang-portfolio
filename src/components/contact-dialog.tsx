"use client";

import { MouseEvent, useEffect, useRef, useState } from "react";

const EMAIL = "gurshaan1124@gmail.com";

/**
 * The "get in touch" window. It opens from the email icon in any page's header; without
 * javascript, or with a modifier key held, the icon is still an ordinary mailto link.
 */
export function ContactDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const address = useRef<HTMLAnchorElement>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const open = (event: globalThis.MouseEvent) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;
      if (!event.target.closest('.site-header a[href^="mailto:"]')) return;
      event.preventDefault();
      setMessage("");
      if (!dialog.current?.open) dialog.current?.showModal();
    };
    const close = () => dialog.current?.close();
    document.addEventListener("click", open);
    window.addEventListener("popstate", close);
    return () => {
      document.removeEventListener("click", open);
      window.removeEventListener("popstate", close);
    };
  }, []);

  // a click on the dimmed page also lands on the dialog element, but outside its box
  const closeOutside = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target !== event.currentTarget) return;
    const box = event.currentTarget.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right &&
      event.clientY >= box.top && event.clientY <= box.bottom;
    if (!inside) event.currentTarget.close();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setMessage("email copied");
    } catch {
      // copying was blocked: select the address so it can be copied by hand
      if (address.current) getSelection()?.selectAllChildren(address.current);
      setMessage("couldn't copy, but it's selected for you");
    }
  };

  return (
    <dialog ref={dialog} className="contact" aria-labelledby="contact-title" onClick={closeOutside}>
      <button type="button" className="contact-close" aria-label="close" onClick={() => dialog.current?.close()}>
        [close]
      </button>
      <h2 id="contact-title">get in touch</h2>
      <p>i&apos;m looking for summer 2027 internships. send me a message, i&apos;d love to chat.</p>
      <div className="contact-email">
        <a ref={address} href={`mailto:${EMAIL}`}>{EMAIL}</a>
        <button type="button" aria-label="copy email address" onClick={copy}>[copy]</button>
      </div>
      <div className="contact-links">
        <a href="https://www.linkedin.com/in/gurshaan-gill-5b48603a4/" target="_blank" rel="noreferrer">linkedin</a>
        <a href="https://github.com/gurshh-rain" target="_blank" rel="noreferrer">github</a>
      </div>
      <p className="contact-status" role="status">{message}</p>
    </dialog>
  );
}
