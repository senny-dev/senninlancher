import { AnimatePresence, motion } from 'motion/react';
import { useUi } from '../state/UiContext';

export function SheetHost() {
  const { sheetNode, sheetOpen, closeSheet } = useUi();
  return (
    <AnimatePresence>
      {sheetOpen && (
        <motion.div key="scrim" className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closeSheet} />
      )}
      {sheetOpen && (
        <motion.div
          key="sheet"
          className="sheet"
          role="dialog"
          aria-modal="true"
          initial={{ y: '105%' }}
          animate={{ y: 0 }}
          exit={{ y: '105%' }}
          transition={{ type: 'spring', stiffness: 380, damping: 38, mass: 0.9 }}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.05, bottom: 1 }}
          onDragEnd={(_, info) => {
            if (info.offset.y > 120 || info.velocity.y > 650) closeSheet();
          }}
        >
          <div className="sheet-grabber">
            <span />
          </div>
          <div className="sheet-body">{sheetNode}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
