import type { ReactNode } from 'react';
import { router } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import Clock3 from 'lucide-react-native/icons/clock-3';
import ScanLine from 'lucide-react-native/icons/scan-line';
import Settings2 from 'lucide-react-native/icons/settings-2';
import type { LucideIcon } from 'lucide-react-native';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppearance } from './settings/AppearanceProvider';
import { tokens } from './theme';

export function Brand({ size = 37 }: { size?: number }) {
  const { color } = useAppearance();
  return <View style={styles.brand}>
    <View style={[styles.brandMark, { width: size, height: size, borderRadius: size * .28 }]}>
      <Image source={require('../assets/frametrace-logo.png')} style={{ width: size * .77, height: size * .77 }} />
    </View>
    <Text style={[styles.wordmark, { color: color.text }]}>FrameTrace</Text>
  </View>;
}

export function Action({ title, onPress, icon: Icon, variant = 'primary', disabled = false }: {
  title: string;
  onPress: () => void;
  icon?: LucideIcon;
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  disabled?: boolean;
}) {
  const { color } = useAppearance();
  const ink = variant === 'primary' ? color.onButton : variant === 'danger' ? color.danger : color.text;
  const fill = variant === 'primary' ? color.button : variant === 'secondary' ? color.elevated : variant === 'danger' ? color.dangerSurface : 'transparent';
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.action, {
      backgroundColor: fill,
      borderColor: variant === 'secondary' ? color.border : 'transparent',
      opacity: disabled ? .46 : pressed ? .76 : 1,
    }]}>
    {Icon && <Icon size={19} color={ink} strokeWidth={2} />}
    <Text style={[styles.actionText, { color: ink }]}>{title}</Text>
  </Pressable>;
}

export function IconButton({ label, icon: Icon, onPress }: { label: string; icon: LucideIcon; onPress: () => void }) {
  const { color } = useAppearance();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [styles.iconButton, { backgroundColor: color.surface, borderColor: color.border, opacity: pressed ? .7 : 1 }]}>
    <Icon size={20} strokeWidth={1.9} color={color.text} />
  </Pressable>;
}

export function ScreenHeading({ title, description }: { title: string; description?: string }) {
  const { color } = useAppearance();
  return <View style={styles.heading}>
    <Text accessibilityRole="header" style={[styles.title, { color: color.text }]}>{title}</Text>
    {description && <Text style={[styles.description, { color: color.muted }]}>{description}</Text>}
  </View>;
}

export function Card({ children }: { children: ReactNode }) {
  const { color } = useAppearance();
  return <View style={[styles.card, { backgroundColor: color.surface, borderColor: color.border }]}>{children}</View>;
}

export function BackButton() {
  return <IconButton label="Go back" icon={ArrowLeft} onPress={() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }} />;
}

const destinations = [
  { href: '/', label: 'Identify', icon: ScanLine },
  { href: '/account', label: 'History', icon: Clock3 },
  { href: '/settings', label: 'Settings', icon: Settings2 },
] as const;

export function Navigation({ active }: { active: typeof destinations[number]['href'] }) {
  const { color } = useAppearance();
  return <View accessibilityRole="tablist" style={[styles.nav, { backgroundColor: color.background, borderColor: color.border }]}>
    <View style={styles.navInner}>{destinations.map(({ href, label, icon: Icon }) => {
      const selected = href === active;
      const ink = selected ? color.accent : color.muted;
      return <Pressable key={href} accessibilityRole="tab" accessibilityState={{ selected }} onPress={() => {
        if (!selected) router.navigate(href);
      }} style={({ pressed }) => [styles.tab, { opacity: pressed ? .7 : 1 }]}>
        <View style={[styles.tabIcon, { backgroundColor: selected ? color.tint : 'transparent' }]}><Icon size={21} color={ink} strokeWidth={1.9} /></View>
        <Text style={[styles.tabText, { color: ink }]}>{label}</Text>
      </Pressable>;
    })}</View>
  </View>;
}

export const screen = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 28, gap: tokens.gap, width: '100%', maxWidth: tokens.maxWidth, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 4 },
  section: { fontSize: 19, fontWeight: '700', lineHeight: 25, letterSpacing: -.35 },
  body: { fontSize: 15, lineHeight: 23 },
  caption: { fontSize: 13, lineHeight: 19 },
});

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9, flexShrink: 1 },
  brandMark: { backgroundColor: '#080E1D', alignItems: 'center', justifyContent: 'center' },
  wordmark: { fontSize: 23, fontWeight: '800', letterSpacing: -1.1, flexShrink: 1 },
  heading: { gap: 6 },
  title: { fontSize: 39, lineHeight: 44, fontWeight: '800', letterSpacing: -1.85 },
  description: { fontSize: 16, lineHeight: 24 },
  card: { padding: 16, gap: 13, borderWidth: 1, borderRadius: tokens.radius },
  action: { flexDirection: 'row', gap: 9, minHeight: 50, borderRadius: 14, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontSize: 15, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  iconButton: { width: 46, height: 46, borderWidth: 1, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  nav: { borderTopWidth: StyleSheet.hairlineWidth },
  navInner: { flexDirection: 'row', alignSelf: 'center', width: '100%', maxWidth: tokens.maxWidth, paddingHorizontal: 12, paddingTop: 6, paddingBottom: 4 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 54 },
  tabIcon: { minWidth: 50, height: 29, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontSize: 11, fontWeight: '700' },
});
