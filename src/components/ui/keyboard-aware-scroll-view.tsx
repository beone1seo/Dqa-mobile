import { createContext, use, useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import {
  Dimensions,
  Keyboard,
  Platform,
  ScrollView,
  TextInput,
  type KeyboardEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type ScrollViewProps,
} from 'react-native';

/** Space kept between the focused field and the top of the keyboard (room for its error line). */
const REVEAL_MARGIN = 36;
/** Lets the keyboard padding / new layout settle before measuring. */
const REVEAL_DELAY_MS = 80;

const RevealContext = createContext<(() => void) | null>(null);

/**
 * Inside a KeyboardAwareScrollView: scrolls the focused input above the keyboard. TextField calls
 * it on focus, so moving between fields while the keyboard stays open keeps the field visible.
 */
export function useRevealFocusedInput(): (() => void) | null {
  return use(RevealContext);
}

/**
 * ScrollView that keeps the focused text input visible above the software keyboard.
 *
 * The app is edge-to-edge on Android (gradle `edgeToEdgeEnabled=true`), so the window is no longer
 * resized by `adjustResize` and a KeyboardAvoidingView without a behavior leaves the keyboard
 * covering the lower fields (password / confirm password on Register). Instead, this view:
 *  - adds the keyboard height as bottom padding, so the last fields can scroll above it;
 *  - scrolls the focused input into the visible area when the keyboard opens and on every focus.
 * It measures the real overlap, so it also behaves when the OS does resize the window (no
 * double adjustment), and it works the same on iOS. `scrollRef` lets a screen scroll it itself.
 */
export function KeyboardAwareScrollView({
  children,
  contentContainerStyle,
  onScroll,
  scrollEventThrottle,
  scrollRef: outerRef,
  ...props
}: ScrollViewProps & { scrollRef?: RefObject<ScrollViewInstance | null> }) {
  const ownRef = useRef<ScrollViewInstance>(null);
  const scrollRef = outerRef ?? ownRef;
  const offsetY = useRef(0);
  /** Window y of the keyboard's top edge while it is shown, otherwise null. */
  const keyboardTop = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const reveal = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      const top = keyboardTop.current;
      // No software keyboard shown (always the case on web): nothing to reveal. Checked first because
      // react-native-web's TextInput.State has no currentlyFocusedInput (calling it threw on web).
      if (top === null) return;
      const input = TextInput.State.currentlyFocusedInput?.();
      if (!input) return;
      input.measureInWindow((_x, y, _width, height) => {
        const overlap = y + height + REVEAL_MARGIN - top;
        if (overlap > 0) scrollRef.current?.scrollTo({ y: offsetY.current + overlap, animated: true });
      });
    }, REVEAL_DELAY_MS);
  }, [scrollRef]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = (event: KeyboardEvent) => {
      const { height, screenY } = event.endCoordinates;
      keyboardTop.current = screenY > 0 ? screenY : Dimensions.get('window').height - height;
      setKeyboardHeight(height);
      reveal();
    };
    const onHide = () => {
      keyboardTop.current = null;
      setKeyboardHeight(0);
    };
    const show = Keyboard.addListener(showEvent, onShow);
    const hide = Keyboard.addListener(hideEvent, onHide);
    return () => {
      show.remove();
      hide.remove();
      if (timer.current) clearTimeout(timer.current);
    };
  }, [reveal]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      offsetY.current = event.nativeEvent.contentOffset.y;
      onScroll?.(event);
    },
    [onScroll],
  );

  return (
    <RevealContext value={reveal}>
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        {...props}
        onScroll={handleScroll}
        scrollEventThrottle={scrollEventThrottle ?? 16}
        contentContainerStyle={[contentContainerStyle, keyboardHeight > 0 && { paddingBottom: keyboardHeight }]}>
        {children}
      </ScrollView>
    </RevealContext>
  );
}
