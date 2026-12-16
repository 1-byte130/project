import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HEISEI, PX, Tab, Tone, TONE_BG } from '../theme';

export type AnimalKind = 'bunny' | 'cat' | 'dog' | 'fox' | 'hamster' | 'owl' | 'bird' | 'fish' | 'pig' | 'crab' | 'sheep';

// 1. 像素階梯邊框
export const PixelStepFrame = ({ color = HEISEI.colors.border }: { color?: string }) => (
  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <View style={{ position: 'absolute', top: 0, left: PX * 2, right: PX * 2, height: PX, backgroundColor: color }} />
    <View style={{ position: 'absolute', bottom: 0, left: PX * 2, right: PX * 2, height: PX, backgroundColor: color }} />
    <View style={{ position: 'absolute', left: 0, top: PX * 2, bottom: PX * 2, width: PX, backgroundColor: color }} />
    <View style={{ position: 'absolute', right: 0, top: PX * 2, bottom: PX * 2, width: PX, backgroundColor: color }} />
    <View style={{ position: 'absolute', top: PX, left: PX, width: PX, height: PX, backgroundColor: color }} />
    <View style={{ position: 'absolute', top: PX, right: PX, width: PX, height: PX, backgroundColor: color }} />
    <View style={{ position: 'absolute', bottom: PX, left: PX, width: PX, height: PX, backgroundColor: color }} />
    <View style={{ position: 'absolute', bottom: PX, right: PX, width: PX, height: PX, backgroundColor: color }} />
  </View>
);

// 2. 平成復古粉彩背景
export const HeiseiBackdrop = () => (
  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '42%', backgroundColor: HEISEI.colors.bg }} />
    <View style={{ position: 'absolute', top: '34%', left: 0, right: 0, height: '38%', backgroundColor: HEISEI.colors.bgMid, opacity: 0.85 }} />
    <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '42%', backgroundColor: HEISEI.colors.bgSoft, opacity: 0.9 }} />
    <View style={{ position: 'absolute', top: 90, left: -30, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(246, 180, 200, 0.22)' }} />
    <View style={{ position: 'absolute', top: 240, right: -40, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(226, 200, 251, 0.24)' }} />
    <View style={{ position: 'absolute', bottom: 140, left: -20, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(248, 234, 150, 0.24)' }} />
  </View>
);

// 3. 粉彩玻璃卡片
export const PastelCard = ({ children, style, tone = 'cream' }: { children: React.ReactNode; style?: any; tone?: Tone }) => {
  const { width, flex, marginBottom, marginTop, marginHorizontal, alignSelf, ...innerStyle } = StyleSheet.flatten(style) || {};
  return (
    <View style={[{ position: 'relative', width, flex, marginBottom, marginTop, marginHorizontal, alignSelf }, HEISEI.shadow]}>
      <View style={[{ margin: PX, borderRadius: 6, backgroundColor: TONE_BG[tone] }, innerStyle]}>{children}</View>
      <PixelStepFrame />
    </View>
  );
};

// 4. 糖果膠囊按鈕
export const CandyButton = ({
  label, onPress, tone = 'melon', small = false, disabled = false, style
}: {
  label: string; onPress: () => void; tone?: Tone; small?: boolean; disabled?: boolean; style?: any;
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    style={({ pressed }) => [
      ui.candyBtn,
      small && ui.candyBtnSmall,
      { backgroundColor: HEISEI.colors[tone], opacity: disabled ? 0.6 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] },
      style
    ]}
  >
    <Text style={[ui.candyBtnText, small && { fontSize: 11 }]}>{label}</Text>
  </Pressable>
);

// 5. 導覽列向量圖示
export const NavGlyph = ({ id, active }: { id: Tab; active: boolean }) => {
  const color = active ? HEISEI.colors.text : HEISEI.colors.cream;
  const iconMap: Record<Tab, keyof typeof Ionicons.glyphMap> = {
    dashboard: active ? 'home' : 'home-outline',
    products: active ? 'grid' : 'grid-outline',
    stats: active ? 'ribbon' : 'ribbon-outline',
    records: active ? 'chatbubbles' : 'chatbubbles-outline',
    profile: active ? 'person' : 'person-outline'
  };
  return <Ionicons name={iconMap[id]} size={22} color={color} />;
};

// 6. 共用搜尋膠囊列
export const SearchPill = ({
  value, onChangeText, placeholder
}: {
  value: string; onChangeText: (t: string) => void; placeholder: string;
}) => (
  <View style={ui.searchPill}>
    <Ionicons name="search" size={16} color={HEISEI.colors.text} />
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={HEISEI.colors.textMuted}
      style={ui.searchInput}
    />
    {!!value && (
      <Pressable onPress={() => onChangeText('')}>
        <Text style={{ color: HEISEI.colors.textMuted, fontSize: 11, fontWeight: '800' }}>清除</Text>
      </Pressable>
    )}
  </View>
);

// 7. 電子雞螢幕內的像素小動物
const ScreenAnimal = ({ animal }: { animal: AnimalKind }) => {
  const ink = HEISEI.colors.text;

  if (animal === 'cat') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 9, marginBottom: -3 }}>
          <View style={[ui.triEar, { backgroundColor: '#F6E7C1', borderColor: ink }]} />
          <View style={[ui.triEar, { backgroundColor: '#F6E7C1', borderColor: ink }]} />
        </View>
        <View style={[ui.petHead, { backgroundColor: '#F6E7C1', width: 24, height: 17 }]}>
          <View style={{ flexDirection: 'row', gap: 7, marginTop: 4 }}><View style={ui.eye} /><View style={ui.eye} /></View>
          <View style={{ width: 3, height: 2, borderRadius: 1, backgroundColor: '#F29AB0', marginTop: 1 }} />
          <View style={{ position: 'absolute', left: -3, top: 8, width: 5, height: 1, backgroundColor: ink }} />
          <View style={{ position: 'absolute', right: -3, top: 8, width: 5, height: 1, backgroundColor: ink }} />
        </View>
      </View>
    );
  }

  if (animal === 'dog') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={[ui.petHead, { backgroundColor: '#E8C59E', width: 23, height: 18 }]}>
          <View style={{ position: 'absolute', left: -4, top: 2, width: 5, height: 11, borderRadius: 3, backgroundColor: '#B58456', borderWidth: 1, borderColor: ink }} />
          <View style={{ position: 'absolute', right: -4, top: 2, width: 5, height: 11, borderRadius: 3, backgroundColor: '#B58456', borderWidth: 1, borderColor: ink }} />
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 5 }}><View style={ui.eye} /><View style={ui.eye} /></View>
          <View style={{ width: 4, height: 3, borderRadius: 2, backgroundColor: ink, marginTop: 1 }} />
        </View>
      </View>
    );
  }

  if (animal === 'fox') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 9, marginBottom: -3 }}>
          <View style={[ui.triEar, { backgroundColor: '#F59B56', borderColor: ink }]} />
          <View style={[ui.triEar, { backgroundColor: '#F59B56', borderColor: ink }]} />
        </View>
        <View style={[ui.petHead, { backgroundColor: '#F59B56', width: 24, height: 17, overflow: 'hidden' }]}>
          <View style={{ position: 'absolute', bottom: -2, left: -2, width: 10, height: 8, borderRadius: 4, backgroundColor: '#FFFDF7' }} />
          <View style={{ position: 'absolute', bottom: -2, right: -2, width: 10, height: 8, borderRadius: 4, backgroundColor: '#FFFDF7' }} />
          <View style={{ flexDirection: 'row', gap: 7, marginTop: 4 }}><View style={ui.eye} /><View style={ui.eye} /></View>
          <View style={{ width: 3, height: 2.5, borderRadius: 2, backgroundColor: ink, marginTop: 2 }} />
        </View>
      </View>
    );
  }

  if (animal === 'hamster') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 11, marginBottom: -4 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#F6C28B', borderWidth: 1, borderColor: ink }} />
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#F6C28B', borderWidth: 1, borderColor: ink }} />
        </View>
        <View style={[ui.petHead, { backgroundColor: '#F6C28B', width: 26, height: 17, borderRadius: 10 }]}>
          <View style={{ flexDirection: 'row', gap: 7, marginTop: 4 }}><View style={ui.eye} /><View style={ui.eye} /></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 1 }}>
            <View style={{ width: 4, height: 3, borderRadius: 2, backgroundColor: '#F79EB1' }} />
            <View style={{ width: 2.5, height: 2, borderRadius: 1, backgroundColor: HEISEI.colors.danger }} />
            <View style={{ width: 4, height: 3, borderRadius: 2, backgroundColor: '#F79EB1' }} />
          </View>
        </View>
      </View>
    );
  }

  if (animal === 'owl') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={[ui.petHead, { backgroundColor: '#B8A2D6', width: 23, height: 20, borderRadius: 10 }]}>
          <View style={{ flexDirection: 'row', gap: 2, marginTop: 3 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#FFFDF7', borderWidth: 1, borderColor: ink, alignItems: 'center', justifyContent: 'center' }}>
              <View style={ui.eye} />
            </View>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#FFFDF7', borderWidth: 1, borderColor: ink, alignItems: 'center', justifyContent: 'center' }}>
              <View style={ui.eye} />
            </View>
          </View>
          <View style={{ width: 4, height: 4, backgroundColor: '#F4C64E', transform: [{ rotate: '45deg' }], marginTop: -1 }} />
        </View>
      </View>
    );
  }

  if (animal === 'bird') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: 5, height: 4, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: '#8ED6EE', borderWidth: 1, borderColor: ink, marginBottom: -2 }} />
        <View style={[ui.petHead, { backgroundColor: '#8ED6EE', width: 22, height: 18, borderRadius: 11 }]}>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}><View style={ui.eye} /><View style={ui.eye} /></View>
          <View style={{ width: 5, height: 3.5, borderRadius: 2, backgroundColor: '#F4C64E', borderWidth: 0.8, borderColor: ink, marginTop: 1 }} />
        </View>
      </View>
    );
  }

  if (animal === 'fish') {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={[ui.petHead, { backgroundColor: '#7CCCE5', width: 22, height: 16, borderRadius: 9, flexDirection: 'row', justifyContent: 'flex-start', paddingLeft: 5 }]}>
          <View style={[ui.eye, { marginTop: 5 }]} />
        </View>
        <View style={{ width: 7, height: 10, backgroundColor: '#7CCCE5', borderWidth: 1, borderColor: ink, borderTopRightRadius: 4, borderBottomRightRadius: 4, marginLeft: -2 }} />
      </View>
    );
  }

  if (animal === 'pig') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 9, marginBottom: -3 }}>
          <View style={{ width: 6, height: 5, borderRadius: 2, backgroundColor: '#F7B2C4', borderWidth: 1, borderColor: ink, transform: [{ rotate: '-18deg' }] }} />
          <View style={{ width: 6, height: 5, borderRadius: 2, backgroundColor: '#F7B2C4', borderWidth: 1, borderColor: ink, transform: [{ rotate: '18deg' }] }} />
        </View>
        <View style={[ui.petHead, { backgroundColor: '#F7B2C4', width: 24, height: 18, borderRadius: 10 }]}>
          <View style={{ flexDirection: 'row', gap: 7, marginTop: 3 }}><View style={ui.eye} /><View style={ui.eye} /></View>
          <View style={{ width: 9, height: 6, borderRadius: 3, backgroundColor: '#F28AA6', borderWidth: 0.8, borderColor: ink, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginTop: 1 }}>
            <View style={{ width: 1.5, height: 2, backgroundColor: ink }} />
            <View style={{ width: 1.5, height: 2, backgroundColor: ink }} />
          </View>
        </View>
      </View>
    );
  }

  if (animal === 'crab') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 6, marginBottom: -2 }}>
          <View style={{ width: 3, height: 5, backgroundColor: '#F27D72', borderWidth: 0.8, borderColor: ink }} />
          <View style={{ width: 3, height: 5, backgroundColor: '#F27D72', borderWidth: 0.8, borderColor: ink }} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#F27D72', borderWidth: 1, borderColor: ink, marginRight: -2 }} />
          <View style={[ui.petHead, { backgroundColor: '#F27D72', width: 22, height: 14, borderRadius: 8 }]}>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}><View style={ui.eye} /><View style={ui.eye} /></View>
          </View>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#F27D72', borderWidth: 1, borderColor: ink, marginLeft: -2 }} />
        </View>
      </View>
    );
  }

  if (animal === 'sheep') {
    return (
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: 24, height: 7, borderRadius: 4, backgroundColor: '#FFFDF7', borderWidth: 1, borderColor: ink, marginBottom: -3, zIndex: 2 }} />
        <View style={[ui.petHead, { backgroundColor: '#F5E4D3', width: 22, height: 16, borderRadius: 9 }]}>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 5 }}><View style={ui.eye} /><View style={ui.eye} /></View>
          <View style={{ width: 3, height: 2, borderRadius: 1, backgroundColor: '#E59AA8', marginTop: 1 }} />
        </View>
      </View>
    );
  }

  // 預設：小兔精靈 (bunny)
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 5 }}>
        <View style={ui.bunnyEar} />
        <View style={ui.bunnyEar} />
      </View>
      <View style={[ui.petHead, { backgroundColor: HEISEI.colors.peach, width: 22, height: 16, marginTop: -2 }]}>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}><View style={ui.eye} /><View style={ui.eye} /></View>
        <View style={{ width: 3, height: 2, borderRadius: 1, backgroundColor: HEISEI.colors.danger, marginTop: 1 }} />
      </View>
    </View>
  );
};

// 8. 電子雞掌機本體（支援多種小動物、三種比例與主題色）
export const TamagotchiDevice = ({
  tone = 'pink',
  animal = 'bunny',
  scale = 1,
  dim = false
}: {
  tone?: Tone;
  animal?: AnimalKind;
  scale?: number;
  dim?: boolean;
}) => {
  const w = 72 * scale;
  const h = 82 * scale;
  return (
    <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center', opacity: dim ? 0.45 : 1 }}>
      <View style={[ui.tamaShell, { backgroundColor: HEISEI.colors[tone], transform: [{ scale }] }]}>
        <View style={ui.tamaScreen}>
          <ScreenAnimal animal={animal} />
        </View>
        <View style={{ flexDirection: 'row', gap: 5, marginTop: 5 }}>
          {(['yellow', 'sky', 'melon'] as const).map(c => (
            <View key={c} style={[ui.tamaBtnDot, { backgroundColor: HEISEI.colors[c] }]} />
          ))}
        </View>
      </View>
    </View>
  );
};

// 9. 電子雞精靈小工具（首頁）
export const TamagotchiWidget = ({
  lv, title, exp, checked, onCheckIn
}: {
  lv: number; title: string; exp: number; checked: boolean; onCheckIn: () => void;
}) => (
  <PastelCard tone="cream" style={ui.tamaWrap}>
    <TamagotchiDevice tone="pink" animal="bunny" scale={1} />
    <View style={{ flex: 1 }}>
      <View style={ui.row}>
        <Text style={ui.title}>Lv.{lv} {title}</Text>
        <View style={ui.creamPill}><Text style={{ color: HEISEI.colors.text, fontSize: 10, fontWeight: '800' }}>{exp % 100}/100</Text></View>
      </View>
      <Text style={[ui.sub, { marginTop: 2 }]}>Good Luck // 美妝精靈育成中</Text>
      <View style={ui.barTrack}><View style={[ui.barFill, { width: `${exp % 100}%` }]} /></View>
      <View style={{ alignItems: 'flex-end', marginTop: 9 }}>
        <CandyButton small tone={checked ? 'cream' : 'melon'} label={checked ? '今日已餵養' : '每日簽到 +20'} onPress={onCheckIn} />
      </View>
    </View>
  </PastelCard>
);

const ui = StyleSheet.create({
  candyBtn: {
    borderRadius: HEISEI.radius.pill,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    ...HEISEI.shadow
  },
  candyBtnSmall: { paddingVertical: 7, paddingHorizontal: 13 },
  candyBtnText: { fontSize: 13, fontWeight: '800', color: HEISEI.colors.text },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 253, 247, 0.86)',
    borderRadius: HEISEI.radius.pill,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginBottom: 10,
    ...HEISEI.shadow
  },
  searchInput: { flex: 1, color: HEISEI.colors.text, fontSize: 13, fontWeight: '700', padding: 0 },
  tamaWrap: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, marginBottom: 14 },
  tamaShell: {
    width: 72, height: 82, borderRadius: 34, backgroundColor: HEISEI.colors.pink,
    borderWidth: 2.5, borderColor: HEISEI.colors.border, alignItems: 'center', justifyContent: 'center', padding: 6, ...HEISEI.shadow
  },
  tamaScreen: {
    width: 48, height: 44, borderRadius: 14, backgroundColor: '#F3FCFA',
    borderWidth: 2, borderColor: HEISEI.colors.border, alignItems: 'center', justifyContent: 'center'
  },
  petHead: { borderRadius: 9, borderWidth: 1, borderColor: HEISEI.colors.text, alignItems: 'center' },
  triEar: { width: 6, height: 6, borderTopLeftRadius: 2, borderTopRightRadius: 2, borderWidth: 1, transform: [{ rotate: '45deg' }] },
  bunnyEar: { width: 5, height: 11, borderRadius: 3, backgroundColor: HEISEI.colors.peach, borderWidth: 1, borderColor: HEISEI.colors.text },
  eye: { width: 2.5, height: 2.5, borderRadius: 2, backgroundColor: HEISEI.colors.text },
  tamaBtnDot: { width: 7, height: 7, borderRadius: 4, borderWidth: 1, borderColor: HEISEI.colors.border },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 4 },
  title: { fontSize: 14, color: HEISEI.colors.text, fontWeight: '800' },
  sub: { fontSize: 11, color: HEISEI.colors.textMuted, fontWeight: '600' },
  creamPill: { backgroundColor: HEISEI.colors.cream, borderWidth: 1.5, borderColor: HEISEI.colors.border, borderRadius: HEISEI.radius.pill, paddingHorizontal: 9, paddingVertical: 3 },
  barTrack: { height: 11, backgroundColor: HEISEI.colors.cream, borderRadius: HEISEI.radius.pill, borderWidth: 2, borderColor: HEISEI.colors.border, overflow: 'hidden', marginTop: 7 },
  barFill: { height: '100%', backgroundColor: HEISEI.colors.melon, borderRadius: HEISEI.radius.pill }
});