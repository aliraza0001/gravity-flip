/**
 * HapticsManager — expo-haptics wrapper with graceful fallback
 */
import * as Haptics from 'expo-haptics';

let _enabled = true;

export const HapticsManager = {
    setEnabled(v: boolean): void { _enabled = v; },
    get enabled(): boolean { return _enabled; },
    async light(): Promise<void> { if (!_enabled) return; try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch { } },
    async medium(): Promise<void> { if (!_enabled) return; try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch { } },
    async heavy(): Promise<void> { if (!_enabled) return; try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); } catch { } },
    async success(): Promise<void> { if (!_enabled) return; try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch { } },
    async error(): Promise<void> { if (!_enabled) return; try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); } catch { } },
    async warning(): Promise<void> { if (!_enabled) return; try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); } catch { } },
    async selection(): Promise<void> { if (!_enabled) return; try { await Haptics.selectionAsync(); } catch { } },
};