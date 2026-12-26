import React, { useLayoutEffect, useRef } from 'react';

export default function SessionDialog({ name, onClose, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} className="geno-session-dialog" aria-label={name}
      onCancel={onClose} onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}>
      {children}
    </dialog>
  );
}
