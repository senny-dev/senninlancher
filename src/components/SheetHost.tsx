import { AnimatePresence, motion } from 'motion/react';
import { useUi } from '../state/UiContext';
import { DUR, EASE } from '../lib/motion';

export function SheetHost() {
  const { sheetNode, sheetOpen, closeSheet } = useUi();
  return (
    <AnimatePresence>
      {sheetOpen && (
        <motion.div
          key="scrim"
          className="scrim"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: DUR.medium } }}
          exit={{ opacity: 0, transition: { duration: DUR.short } }}
          onClick={closeSheet}
        />
      )}
      {sheetOpen && (
        <motion.div
          key="sheet"
          className="sheet"
          role="dialog"
          aria-modal="true"
          initial={{ y: '100%' }}
          animate={{ y: 0, transition: { duration: DUR.long, ease: EASE.standard } }}
          exit={{ y: '100%', transition: { duration: DUR.short, ease: EASE.accelerate } }}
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
