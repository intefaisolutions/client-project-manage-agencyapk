import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

export type AppIconName =
  | 'dashboard'
  | 'building'
  | 'briefcase'
  | 'layers'
  | 'settings'
  | 'sliders'
  | 'clock'
  | 'shield'
  | 'message'
  | 'users'
  | 'dollar'
  | 'file-text'
  | 'folder'
  | 'calendar'
  | 'check-circle'
  | 'menu'
  | 'bell'
  | 'search'
  | 'close'
  | 'back'
  | 'chevron-right'
  | 'chevron-down'
  | 'user'
  | 'logout'
  | 'check'
  | 'alert'
  | 'plus'
  | 'edit'
  | 'trash'
  | 'phone'
  | 'mail'
  | 'camera'
  | 'receipt'
  | 'map-pin'
  | 'eye';

interface AppIconProps {
  name: AppIconName;
  size?: number;
  color?: string;
  style?: ViewStyle;
}

export const AppIcon: React.FC<AppIconProps> = ({
  name,
  size = 20,
  color = '#0F172A',
  style,
}) => {
  const s = size;
  const stroke = Math.max(1.5, Math.round(s * 0.085));

  const renderIcon = () => {
    switch (name) {
      // ── Dashboard (4 rounded grid cells - Lucide LayoutDashboard) ──
      case 'dashboard': {
        const gap = Math.round(s * 0.14);
        const cell = Math.round((s - gap) / 2);
        const r = Math.max(2, Math.round(cell * 0.25));
        return (
          <View style={{ width: s, height: s, justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ width: cell, height: cell, borderRadius: r, borderWidth: stroke, borderColor: color }} />
              <View style={{ width: cell, height: cell, borderRadius: r, borderWidth: stroke, borderColor: color }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ width: cell, height: cell, borderRadius: r, borderWidth: stroke, borderColor: color }} />
              <View style={{ width: cell, height: cell, borderRadius: r, borderWidth: stroke, borderColor: color }} />
            </View>
          </View>
        );
      }

      // ── Building / Departments / Agency (Lucide Building2) ──
      case 'building': {
        const bW = Math.round(s * 0.85);
        const bH = Math.round(s * 0.95);
        const win = Math.max(2, Math.round(s * 0.12));
        const doorW = Math.round(s * 0.22);
        const doorH = Math.round(s * 0.3);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'flex-end' }}>
            <View
              style={{
                width: bW,
                height: bH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: Math.max(2, Math.round(s * 0.1)),
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: Math.round(s * 0.1),
                paddingHorizontal: Math.round(s * 0.1),
              }}>
              <View style={{ width: '100%', flexDirection: 'row', justifyContent: 'space-around' }}>
                <View style={{ width: win, height: win, backgroundColor: color, borderRadius: 1 }} />
                <View style={{ width: win, height: win, backgroundColor: color, borderRadius: 1 }} />
              </View>
              <View style={{ width: '100%', flexDirection: 'row', justifyContent: 'space-around' }}>
                <View style={{ width: win, height: win, backgroundColor: color, borderRadius: 1 }} />
                <View style={{ width: win, height: win, backgroundColor: color, borderRadius: 1 }} />
              </View>
              <View
                style={{
                  width: doorW,
                  height: doorH,
                  borderTopLeftRadius: 2,
                  borderTopRightRadius: 2,
                  borderWidth: stroke,
                  borderBottomWidth: 0,
                  borderColor: color,
                }}
              />
            </View>
          </View>
        );
      }

      // ── Briefcase / Services Master (Lucide Briefcase) ──
      case 'briefcase': {
        const bW = Math.round(s * 0.85);
        const bH = Math.round(s * 0.62);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: Math.round(s * 0.38),
                height: Math.round(s * 0.22),
                borderWidth: stroke,
                borderBottomWidth: 0,
                borderColor: color,
                borderTopLeftRadius: 3,
                borderTopRightRadius: 3,
              }}
            />
            <View
              style={{
                width: bW,
                height: bH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 4,
                marginTop: -1,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View style={{ width: '100%', height: stroke, backgroundColor: color, opacity: 0.3 }} />
            </View>
          </View>
        );
      }

      // ── Layers / Service Categories (Lucide Layers) ──
      case 'layers': {
        const lW = Math.round(s * 0.82);
        const lH = Math.round(s * 0.24);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
            <View style={{ width: lW, height: lH, borderWidth: stroke, borderColor: color, borderRadius: 2 }} />
            <View style={{ width: Math.round(lW * 0.85), height: lH, borderWidth: stroke, borderColor: color, borderRadius: 2 }} />
            <View style={{ width: Math.round(lW * 0.7), height: lH, borderWidth: stroke, borderColor: color, borderRadius: 2 }} />
          </View>
        );
      }

      // ── Settings (Gear icon) ──
      case 'settings': {
        const cS = Math.round(s * 0.45);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: s * 0.85, height: s * 0.85, borderWidth: stroke, borderColor: color, borderRadius: (s * 0.85) / 2 }} />
            <View style={{ position: 'absolute', width: cS, height: cS, borderRadius: cS / 2, backgroundColor: color }} />
          </View>
        );
      }

      // ── Sliders / General Settings (Lucide Sliders) ──
      case 'sliders': {
        return (
          <View style={{ width: s, height: s, justifyContent: 'space-around', paddingHorizontal: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1, height: stroke, backgroundColor: color }} />
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color, marginHorizontal: 2 }} />
              <View style={{ flex: 2, height: stroke, backgroundColor: color }} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 2, height: stroke, backgroundColor: color }} />
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color, marginHorizontal: 2 }} />
              <View style={{ flex: 1, height: stroke, backgroundColor: color }} />
            </View>
          </View>
        );
      }

      // ── Clock / TAT Configuration ──
      case 'clock': {
        const cS = Math.round(s * 0.85);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: cS, height: cS, borderRadius: cS / 2, borderWidth: stroke, borderColor: color, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: stroke, height: Math.round(cS * 0.35), backgroundColor: color, position: 'absolute', top: 2 }} />
              <View style={{ width: Math.round(cS * 0.3), height: stroke, backgroundColor: color, position: 'absolute', right: 3 }} />
            </View>
          </View>
        );
      }

      // ── Shield / Roles (Lucide ShieldCheck) ──
      case 'shield': {
        const w = Math.round(s * 0.85);
        const h = Math.round(s * 0.95);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: w,
                height: h,
                borderWidth: stroke,
                borderColor: color,
                borderTopLeftRadius: Math.round(w * 0.4),
                borderTopRightRadius: Math.round(w * 0.4),
                borderBottomLeftRadius: Math.round(w * 0.5),
                borderBottomRightRadius: Math.round(w * 0.5),
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View
                style={{
                  width: Math.round(w * 0.35),
                  height: Math.round(w * 0.2),
                  borderLeftWidth: stroke,
                  borderBottomWidth: stroke,
                  borderColor: color,
                  transform: [{ rotate: '-45deg' }, { translateY: -Math.round(w * 0.05) }],
                }}
              />
            </View>
          </View>
        );
      }

      // ── Message / Communication (Lucide MessageSquare) ──
      case 'message': {
        const mW = Math.round(s * 0.85);
        const mH = Math.round(s * 0.68);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: mW,
                height: mH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 4,
              }}
            />
            <View
              style={{
                position: 'absolute',
                bottom: 1,
                left: Math.round(s * 0.2),
                width: 0,
                height: 0,
                borderLeftWidth: 4,
                borderRightWidth: 4,
                borderTopWidth: 5,
                borderLeftColor: 'transparent',
                borderRightColor: 'transparent',
                borderTopColor: color,
              }}
            />
          </View>
        );
      }

      // ── Users / Clients / Team ──
      case 'users': {
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: Math.round(s * 0.35),
                height: Math.round(s * 0.35),
                borderRadius: Math.round(s * 0.35) / 2,
                borderWidth: stroke,
                borderColor: color,
                marginBottom: 2,
              }}
            />
            <View
              style={{
                width: Math.round(s * 0.72),
                height: Math.round(s * 0.32),
                borderTopLeftRadius: Math.round(s * 0.36),
                borderTopRightRadius: Math.round(s * 0.36),
                borderWidth: stroke,
                borderBottomWidth: 0,
                borderColor: color,
              }}
            />
          </View>
        );
      }

      // ── Dollar / Finance (Lucide DollarSign) ──
      case 'dollar': {
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: stroke, height: s * 0.9, backgroundColor: color, position: 'absolute' }} />
            <View
              style={{
                width: Math.round(s * 0.6),
                height: Math.round(s * 0.7),
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 4,
              }}
            />
          </View>
        );
      }

      // ── File Text / Documents (Lucide FileText) ──
      case 'file-text': {
        const fW = Math.round(s * 0.72);
        const fH = Math.round(s * 0.88);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: fW,
                height: fH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 3,
                padding: 3,
                justifyContent: 'space-around',
              }}>
              <View style={{ width: '80%', height: stroke, backgroundColor: color }} />
              <View style={{ width: '60%', height: stroke, backgroundColor: color }} />
              <View style={{ width: '70%', height: stroke, backgroundColor: color }} />
            </View>
          </View>
        );
      }

      // ── Folder / Projects / Files ──
      case 'folder': {
        const fW = Math.round(s * 0.85);
        const fH = Math.round(s * 0.65);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: Math.round(fW * 0.45), height: 4, backgroundColor: color, borderTopLeftRadius: 2, borderTopRightRadius: 2, alignSelf: 'flex-start', marginLeft: 2 }} />
            <View style={{ width: fW, height: fH, borderWidth: stroke, borderColor: color, borderRadius: 3 }} />
          </View>
        );
      }

      // ── Calendar ──
      case 'calendar': {
        const cW = Math.round(s * 0.8);
        const cH = Math.round(s * 0.75);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: cW,
                height: cH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 3,
                paddingTop: 3,
              }}>
              <View style={{ width: '100%', height: stroke, backgroundColor: color }} />
            </View>
          </View>
        );
      }

      // ── Check Circle / Tasks / Approvals ──
      case 'check-circle': {
        const cS = Math.round(s * 0.85);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: cS, height: cS, borderRadius: cS / 2, borderWidth: stroke, borderColor: color, alignItems: 'center', justifyContent: 'center' }}>
              <View
                style={{
                  width: Math.round(cS * 0.45),
                  height: Math.round(cS * 0.25),
                  borderLeftWidth: stroke,
                  borderBottomWidth: stroke,
                  borderColor: color,
                  transform: [{ rotate: '-45deg' }, { translateY: -1 }],
                }}
              />
            </View>
          </View>
        );
      }

      // ── Menu (Hamburger) ──
      case 'menu': {
        const lineW = Math.round(s * 0.85);
        return (
          <View style={{ width: s, height: s, justifyContent: 'space-around', alignItems: 'center', paddingVertical: Math.round(s * 0.15) }}>
            <View style={{ width: lineW, height: stroke, backgroundColor: color, borderRadius: stroke / 2 }} />
            <View style={{ width: lineW, height: stroke, backgroundColor: color, borderRadius: stroke / 2 }} />
            <View style={{ width: lineW, height: stroke, backgroundColor: color, borderRadius: stroke / 2 }} />
          </View>
        );
      }

      // ── Bell (Notifications) ──
      case 'bell': {
        const bW = Math.round(s * 0.7);
        const bH = Math.round(s * 0.65);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: bW,
                height: bH,
                borderWidth: stroke,
                borderColor: color,
                borderTopLeftRadius: Math.round(bW / 2),
                borderTopRightRadius: Math.round(bW / 2),
                borderBottomLeftRadius: 2,
                borderBottomRightRadius: 2,
              }}
            />
            <View style={{ width: Math.round(s * 0.22), height: stroke, backgroundColor: color, borderRadius: 1, marginTop: 1 }} />
          </View>
        );
      }

      // ── Search (Magnifying Glass) ──
      case 'search': {
        const cS = Math.round(s * 0.65);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: cS,
                height: cS,
                borderRadius: cS / 2,
                borderWidth: stroke,
                borderColor: color,
                position: 'relative',
                top: -Math.round(s * 0.08),
                left: -Math.round(s * 0.08),
              }}
            />
            <View
              style={{
                position: 'absolute',
                bottom: Math.round(s * 0.15),
                right: Math.round(s * 0.18),
                width: Math.round(s * 0.35),
                height: stroke,
                backgroundColor: color,
                borderRadius: stroke / 2,
                transform: [{ rotate: '45deg' }],
              }}
            />
          </View>
        );
      }

      // ── Close / X ──
      case 'close': {
        const l = Math.round(s * 0.75);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: l, height: stroke, backgroundColor: color, borderRadius: stroke / 2, transform: [{ rotate: '45deg' }] }} />
            <View style={{ width: l, height: stroke, backgroundColor: color, borderRadius: stroke / 2, position: 'absolute', transform: [{ rotate: '-45deg' }] }} />
          </View>
        );
      }

      // ── Back (Arrow Left) ──
      case 'back': {
        const cS = Math.round(s * 0.35);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: cS,
                height: cS,
                borderLeftWidth: stroke + 0.5,
                borderBottomWidth: stroke + 0.5,
                borderColor: color,
                transform: [{ rotate: '45deg' }, { translateX: 2 }],
              }}
            />
          </View>
        );
      }

      // ── Chevron Right ──
      case 'chevron-right': {
        const cS = Math.round(s * 0.35);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: cS,
                height: cS,
                borderRightWidth: stroke + 0.5,
                borderBottomWidth: stroke + 0.5,
                borderColor: color,
                transform: [{ rotate: '-45deg' }, { translateX: -2 }],
              }}
            />
          </View>
        );
      }

      // ── Chevron Down ──
      case 'chevron-down': {
        const cS = Math.round(s * 0.35);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: cS,
                height: cS,
                borderLeftWidth: stroke + 0.5,
                borderBottomWidth: stroke + 0.5,
                borderColor: color,
                transform: [{ rotate: '-45deg' }, { translateY: -2 }],
              }}
            />
          </View>
        );
      }

      // ── User / Profile ──
      case 'user': {
        const hS = Math.round(s * 0.38);
        const sW = Math.round(s * 0.7);
        const sH = Math.round(s * 0.35);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: hS,
                height: hS,
                borderRadius: hS / 2,
                borderWidth: stroke,
                borderColor: color,
                marginBottom: 2,
              }}
            />
            <View
              style={{
                width: sW,
                height: sH,
                borderTopLeftRadius: sW / 2,
                borderTopRightRadius: sW / 2,
                borderWidth: stroke,
                borderBottomWidth: 0,
                borderColor: color,
              }}
            />
          </View>
        );
      }

      // ── Logout ──
      case 'logout': {
        const dW = Math.round(s * 0.55);
        const dH = Math.round(s * 0.85);
        return (
          <View style={{ width: s, height: s, justifyContent: 'center' }}>
            <View
              style={{
                width: dW,
                height: dH,
                borderWidth: stroke,
                borderRightWidth: 0,
                borderColor: color,
                borderRadius: 2,
              }}
            />
            <View
              style={{
                position: 'absolute',
                right: 0,
                flexDirection: 'row',
                alignItems: 'center',
              }}>
              <View style={{ width: Math.round(s * 0.45), height: stroke, backgroundColor: color }} />
              <View
                style={{
                  width: Math.round(s * 0.22),
                  height: Math.round(s * 0.22),
                  borderTopWidth: stroke,
                  borderRightWidth: stroke,
                  borderColor: color,
                  transform: [{ rotate: '45deg' }, { translateX: -1 }],
                }}
              />
            </View>
          </View>
        );
      }

      // ── Check ──
      case 'check': {
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: Math.round(s * 0.5),
                height: Math.round(s * 0.3),
                borderLeftWidth: stroke + 0.5,
                borderBottomWidth: stroke + 0.5,
                borderColor: color,
                transform: [{ rotate: '-45deg' }, { translateY: -2 }],
              }}
            />
          </View>
        );
      }

      // ── Alert ──
      case 'alert': {
        const tW = Math.round(s * 0.85);
        const tH = Math.round(s * 0.8);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: tW,
                height: tH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 4,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View style={{ width: stroke, height: Math.round(tH * 0.35), backgroundColor: color, borderRadius: 1 }} />
              <View style={{ width: stroke + 1, height: stroke + 1, borderRadius: 1, backgroundColor: color, marginTop: 2 }} />
            </View>
          </View>
        );
      }

      // ── Plus (+) ──
      case 'plus': {
        const l = Math.round(s * 0.7);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: l, height: stroke, backgroundColor: color, borderRadius: stroke / 2 }} />
            <View style={{ width: stroke, height: l, backgroundColor: color, borderRadius: stroke / 2, position: 'absolute' }} />
          </View>
        );
      }

      // ── Edit ──
      case 'edit': {
        const barL = Math.round(s * 0.6);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: barL,
                height: stroke + 2,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 2,
                transform: [{ rotate: '-45deg' }],
              }}
            />
          </View>
        );
      }

      // ── Trash ──
      case 'trash': {
        const tW = Math.round(s * 0.65);
        const tH = Math.round(s * 0.65);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: Math.round(s * 0.8), height: stroke, backgroundColor: color, borderRadius: stroke / 2, marginBottom: 2 }} />
            <View
              style={{
                width: tW,
                height: tH,
                borderWidth: stroke,
                borderColor: color,
                borderBottomLeftRadius: 3,
                borderBottomRightRadius: 3,
                borderTopWidth: 0,
              }}
            />
          </View>
        );
      }

      // ── Phone ──
      case 'phone': {
        const pW = Math.round(s * 0.55);
        const pH = Math.round(s * 0.85);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: pW,
                height: pH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: Math.round(pW * 0.3),
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 3,
              }}>
              <View style={{ width: Math.round(pW * 0.35), height: 1.5, backgroundColor: color, borderRadius: 1 }} />
              <View style={{ width: 4, height: 4, borderRadius: 2, borderWidth: 1, borderColor: color }} />
            </View>
          </View>
        );
      }

      // ── Mail ──
      case 'mail': {
        const mW = Math.round(s * 0.85);
        const mH = Math.round(s * 0.62);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: mW,
                height: mH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 3,
              }}
            />
          </View>
        );
      }

      // ── Camera ──
      case 'camera': {
        const cW = Math.round(s * 0.85);
        const cH = Math.round(s * 0.65);
        const lensS = Math.round(s * 0.32);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: Math.round(cW * 0.35), height: 3, backgroundColor: color, borderTopLeftRadius: 2, borderTopRightRadius: 2, alignSelf: 'center', marginBottom: -1 }} />
            <View
              style={{
                width: cW,
                height: cH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 4,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View style={{ width: lensS, height: lensS, borderRadius: lensS / 2, borderWidth: stroke, borderColor: color }} />
            </View>
          </View>
        );
      }

      // ── Receipt (GST) ──
      case 'receipt': {
        const rW = Math.round(s * 0.72);
        const rH = Math.round(s * 0.88);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: rW,
                height: rH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: 2,
                padding: 2,
                justifyContent: 'space-around',
              }}>
              <View style={{ width: '75%', height: stroke, backgroundColor: color }} />
              <View style={{ width: '55%', height: stroke, backgroundColor: color }} />
              <View style={{ width: '80%', height: stroke, backgroundColor: color }} />
            </View>
          </View>
        );
      }

      // ── Map Pin (Address) ──
      case 'map-pin': {
        const pS = Math.round(s * 0.55);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: pS,
                height: pS,
                borderRadius: pS / 2,
                borderWidth: stroke,
                borderColor: color,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: color }} />
            </View>
            <View
              style={{
                width: 0,
                height: 0,
                borderLeftWidth: 3,
                borderRightWidth: 3,
                borderTopWidth: 5,
                borderLeftColor: 'transparent',
                borderRightColor: 'transparent',
                borderTopColor: color,
                marginTop: -1,
              }}
            />
          </View>
        );
      }

      // ── Eye (View Details) ──
      case 'eye': {
        const eW = Math.round(s * 0.85);
        const eH = Math.round(s * 0.45);
        const pS = Math.round(s * 0.22);
        return (
          <View style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                width: eW,
                height: eH,
                borderWidth: stroke,
                borderColor: color,
                borderRadius: eH / 2,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View style={{ width: pS, height: pS, borderRadius: pS / 2, backgroundColor: color }} />
            </View>
          </View>
        );
      }

      default:
        return <View style={{ width: s, height: s }} />;
    }
  };

  return (
    <View style={[styles.container, { width: size, height: size }, style]}>
      {renderIcon()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
