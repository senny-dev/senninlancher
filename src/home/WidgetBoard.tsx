import { AnimatePresence, motion } from 'motion/react';
import { useAppState } from '../state/AppStateContext';
import { useUi } from '../state/UiContext';
import { Icon } from '../components/Controls';
import { WIDGET_META } from '../data/catalog';
import { WIDGET_BODY } from './widgets';
import { WidgetPickerSheet } from '../sheets/Sheets';

export function WidgetBoard({ editing }: { editing: boolean }) {
  const { state, dispatch } = useAppState();
  const { openApp, openSheet } = useUi();

  if (!state.widgets.length && !editing) return null;

  return (
    <section className="widget-board" aria-label="ウィジェット">
      <AnimatePresence mode="popLayout">
        {state.widgets.map((id, index) => {
          const Body = WIDGET_BODY[id];
          const meta = WIDGET_META[id];
          const link = meta.openApp && !editing ? meta.openApp : undefined;
          return (
            <motion.div
              key={id}
              layout
              className={`widget w-${id} ${meta.wide ? 'wide' : ''} ${link ? 'link' : ''}`}
              initial={{ opacity: 0, scale: 0.88, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0, rotate: editing ? [-0.7, 0.7, -0.7] : 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{
                type: 'spring',
                stiffness: 380,
                damping: 30,
                delay: editing ? 0 : index * 0.05,
                rotate: editing ? { duration: 0.3, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' } : { duration: 0.2 },
              }}
              whileTap={link ? { scale: 0.97 } : undefined}
              onClick={link ? () => openApp(link) : undefined}
            >
              <Body />
              {editing && (
                <motion.button
                  type="button"
                  className="widget-remove"
                  aria-label={`${meta.name}を削除`}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  whileTap={{ scale: 0.85 }}
                  onClick={e => {
                    e.stopPropagation();
                    dispatch({ type: 'removeWidget', id });
                  }}
                >
                  <Icon name="close" size={16} />
                </motion.button>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
      {editing && (
        <motion.button type="button" layout className="widget-add" whileTap={{ scale: 0.97 }} onClick={() => openSheet(<WidgetPickerSheet />)}>
          <Icon name="add" />
          ウィジェットを追加
        </motion.button>
      )}
    </section>
  );
}
