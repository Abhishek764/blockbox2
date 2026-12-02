import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { setScrollLocked } from "../motion/useSmoothScroll";

/** Modal shell: Esc and backdrop close, focus moved in and restored. */
const Dialog = ({ title, subtitle, onClose, busy = false, children, footer }) => {
  const titleId = useId();
  const panelRef = useRef(null);

  useEffect(() => {
    const prev = document.activeElement;
    panelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.classList.add("modal-open");
    setScrollLocked(true);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("modal-open");
      setScrollLocked(false);
      prev?.focus?.();
    };
  }, [busy, onClose]);

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <header className="dialog-head">
          <div>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p className="muted">{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} disabled={busy} aria-label="Close">
            <X size={18} strokeWidth={1.75} />
          </button>
        </header>
        <div className="dialog-body">{children}</div>
        {footer && <footer className="dialog-foot">{footer}</footer>}
      </div>
    </div>
  );
};

export default Dialog;
