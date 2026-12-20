import { useShop } from '../context/ShopContext.jsx';
import { CheckIcon, CloseIcon } from './Icons.jsx';

export default function Toast() {
  const { toast } = useShop();
  if (!toast) return null;

  return (
    <div className={`toast toast-${toast.tone}`} role="status" aria-live="polite" key={toast.id}>
      <span className="toast-icon">
        {toast.tone === 'error' ? <CloseIcon size={16} /> : <CheckIcon size={16} />}
      </span>
      <span>{toast.message}</span>
    </div>
  );
}
