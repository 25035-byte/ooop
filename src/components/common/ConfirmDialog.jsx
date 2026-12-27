import Modal from './Modal'

export default function ConfirmDialog({ title, message, confirmLabel = 'Supprimer', onConfirm, onClose }) {
  return (
    <Modal
      size="sm" title={title} onClose={onClose}
      footer={<>
        <button type="button" className="btn-outline" onClick={onClose}>Annuler</button>
        <button type="button" className="btn-danger" onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</button>
      </>}
    >
      <div className="text-slate-600 leading-relaxed">{message}</div>
    </Modal>
  )
}
