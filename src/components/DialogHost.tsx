import { AnimatePresence, motion } from 'motion/react';
import { useUi } from '../state/UiContext';
import { Button } from './Controls';
import { DUR, EASE } from '../lib/motion';

export function DialogHost() {
  const { dialog, answer } = useUi();
  return (
    <AnimatePresence>
      {dialog && (
        <motion.div
          key="dialog-wrap"
          className="dialog-wrap"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: DUR.medium } }}
          exit={{ opacity: 0, transition: { duration: DUR.short } }}
          onClick={() => answer(false)}
        >
          <motion.div
            className="dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            aria-describedby="dialog-message"
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: DUR.medium, ease: EASE.decelerate } }}
            exit={{ opacity: 0, scale: 0.94, transition: { duration: DUR.short, ease: EASE.accelerate } }}
            onClick={e => e.stopPropagation()}
          >
            <h2 id="dialog-title" className="dialog-title">{dialog.title}</h2>
            <p id="dialog-message" className="dialog-message">{dialog.message}</p>
            <div className="dialog-actions">
              <Button variant="text" onClick={() => answer(false)}>{dialog.cancelLabel ?? 'キャンセル'}</Button>
              <Button variant="text" className={dialog.danger ? 'danger' : ''} onClick={() => answer(true)}>{dialog.confirmLabel ?? 'OK'}</Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
