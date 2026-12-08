import { Button, Modal } from './ui';

/** Forma ichidagi modal: Enter bilan yuboriladi, yuborilayotganda tugma bloklanadi. */
export default function FormModal({ open, onClose, title, onSubmit, busy, submitText = 'Saqlash', danger, disabled, width = 460, children }) {
  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      title={title}
      width={width}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Bekor qilish</Button>
          <Button variant={danger ? 'danger' : 'primary'} type="submit" form="form-modal" loading={busy} disabled={disabled}>{submitText}</Button>
        </>
      }
    >
      <form id="form-modal" className="stack" onSubmit={(e) => { e.preventDefault(); if (!busy && !disabled) onSubmit(); }}>
        {children}
      </form>
    </Modal>
  );
}
