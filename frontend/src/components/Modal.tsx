import { useEffect, useRef, type ReactNode } from 'react';

interface ModalProps {
  title: string;
  labelledBy: string;
  onClose(): void;
  children: ReactNode;
}

export function Modal({ title, labelledBy, onClose, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby={labelledBy}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="dialog-heading">
        <div>
          <p className="eyebrow">CareerOS applications</p>
          <h2 id={labelledBy}>{title}</h2>
        </div>
        <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}>×</button>
      </div>
      {children}
    </dialog>
  );
}
