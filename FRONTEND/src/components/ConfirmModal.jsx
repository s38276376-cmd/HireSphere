export const ConfirmModal = ({
  open,
  title = 'Confirm Action',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  bodyContent = null,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div className="hs-modal-backdrop" role="dialog" aria-modal="true">
      <div className="hs-modal-dialog" style={{ maxWidth: '460px' }}>
        <h4 className="mb-2">{title}</h4>
        <p className="mb-3">{message}</p>
        {bodyContent && <div className="mb-4">{bodyContent}</div>}
        <div className="d-flex justify-content-end gap-2 mt-3">
          <button
            type="button"
            className="hs-btn-outline"
            disabled={loading}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={variant === 'primary' ? 'hs-btn-primary' : 'btn btn-danger'}
            disabled={loading}
            onClick={onConfirm}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
