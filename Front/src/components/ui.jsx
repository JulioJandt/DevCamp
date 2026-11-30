import { useCallback, useEffect, useState } from 'react';

// Carrega dados de uma ou mais chamadas da API e expõe reload()
export function useLoad(loader, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await loader());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { reload(); }, [reload]);

  return { data, loading, error, reload, setError };
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      <div className="actions">{children}</div>
    </div>
  );
}

export function Alert({ children, type = 'error', onClose }) {
  if (!children) return null;
  return (
    <div className={`alert alert-${type}`}>
      <span>{children}</span>
      {onClose && <button className="link" onClick={onClose} aria-label="Fechar">×</button>}
    </div>
  );
}

export function Loading() {
  return <div className="loading">Carregando…</div>;
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="link" onClick={onClose} aria-label="Fechar">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Formulário genérico dentro de modal: cuida de submit, loading e erro
export function FormModal({ title, onClose, onSubmit, submitLabel = 'Salvar', children }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handle = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSubmit();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handle} className="form">
        <Alert onClose={() => setError('')}>{error}</Alert>
        {children}
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Salvando…' : submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function StatusBadge({ status }) {
  const s = (status || '').toLowerCase();
  let cls = 'badge';
  if (s.includes('conclu') || s.includes('finaliz') || s.includes('encerr')) cls += ' badge-done';
  else if (s.includes('andamento')) cls += ' badge-live';
  else if (s.includes('aberto') || s.includes('pendente')) cls += ' badge-open';
  return <span className={cls}>{status}</span>;
}
