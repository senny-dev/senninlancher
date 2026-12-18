import { AnimatePresence, motion } from 'motion/react';
import { useUi } from '../state/UiContext';

export function Toaster() {
  const { toast, clearToast, appOpen } = useUi();
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          className={`snack ${appOpen ? 'in-app' : ''}`}
          role="status"
          initial={{ opacity: 0, y: 28, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        >
          <span>{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              className="snack-act"
              onClick={() => {
                toast.action?.run();
                clearToast();
              }}
            >
              {toast.action.label}
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
