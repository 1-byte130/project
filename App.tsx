import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Animated, Image, Modal, Platform, Pressable, ScrollView, Share,
  StatusBar, StyleSheet, Text, TextInput, View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';

export interface Product {
  id: string; brand: string; name: string; category: string; tone: string;
  zone: string; expiry: string; photo: string; notes: string;
  status: 'using' | 'finished'; collections: string[];
  liked?: boolean; rating?: number; review?: string; createdAt: string;
}

type Tab = 'dashboard' | 'products' | 'stats' | 'records' | 'profile' | 'add';
type Tone = 'cream' | 'melon' | 'pink' | 'yellow' | 'lilac' | 'sky';
type TempKey = 'cold' | 'cool' | 'warm' | 'hot';
type Post = { id: string; user: string; brand: string; name: string; rating: number; text: string; likes: number; liked: boolean };

const DEFAULT_CATEGORIES = ['口紅', '粉底液', '眼影盤', '腮紅', '保養', '其他'];
const CAT_TONES: Tone[] = ['pink', 'melon', 'yellow', 'lilac', 'sky', 'cream'];

const getTodayStr = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const HEISEI = {
  colors: {
    bg: '#9ED6E6', bgMid: '#B9E5E8', bgSoft: '#D6F3EC', cream: '#FFFDF7',
    glass: 'rgba(255, 253, 247, 0.72)', glassBlue: 'rgba(235, 249, 252, 0.78)',
    dock: 'rgba(104, 152, 168, 0.44)', melon: '#95E4BC', pink: '#F6B4C8',
    yellow: '#F8EA96', peach: '#F9CFA8', lilac: '#E2C8FB', sky: '#AEE1F4',
    text: '#2E6273', textMuted: '#5D8D9C', border: '#FFFDF7', danger: '#E57F93',
    ink: '#1E3F4B'
  },
  radius: { xl: 20, lg: 16, pill: 999 },
  shadow: Platform.select({
    ios: { shadowColor: '#3D7B8E', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.11, shadowRadius: 7 },
    android: { elevation: 2 }
  })
};

const TONE_BG: Record<Tone, string> = {
  cream: HEISEI.colors.glass,
  melon: 'rgba(149, 228, 188, 0.44)',
  pink: 'rgba(246, 180, 200, 0.44)',
  yellow: 'rgba(248, 234, 150, 0.52)',
  lilac: 'rgba(226, 200, 251, 0.44)',
  sky: 'rgba(174, 225, 244, 0.48)'
};

const PX = 3;
const PixelStepFrame = ({ color = HEISEI.colors.border }: { color?: string }) => (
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

const PastelIcon = ({ kind, size = 18, dim = false }: { kind: 'heart' | 'starY' | 'starP' | 'clover' | 'spiral'; size?: number; dim?: boolean }) => {
  const op = dim ? 0.35 : 1;
  const map = {
    heart: { bg: '#F6B4C8', r: size * 0.22, rot: '45deg' },
    starY: { bg: '#F8EA96', r: 4, rot: '45deg' },
    starP: { bg: '#E2C8FB', r: 4, rot: '45deg' },
    clover: { bg: '#95E4BC', r: size * 0.36, rot: '0deg' },
    spiral: { bg: '#AEE1F4', r: size * 0.36, rot: '0deg' }
  }[kind];
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', opacity: op }}>
      <View style={{ width: size * 0.7, height: size * 0.7, backgroundColor: map.bg, borderRadius: map.r, transform: [{ rotate: map.rot }], borderWidth: 1.5, borderColor: '#FFFDF7' }} />
    </View>
  );
};

// 純幾何極簡線條圖示（無顏文字）
const SparkleGlyph = ({ size = 13, color = HEISEI.colors.text }: { size?: number; color?: string }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: size * 0.68, height: size * 0.68, backgroundColor: color, borderRadius: 2, transform: [{ rotate: '45deg' }] }} />
  </View>
);

const SearchGlyph = ({ size = 16, color = HEISEI.colors.text }: { size?: number; color?: string }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: size * 0.66, height: size * 0.66, borderRadius: size * 0.33, borderWidth: 2, borderColor: color, marginLeft: -2, marginTop: -2 }} />
    <View style={{ width: 6, height: 2, backgroundColor: color, borderRadius: 1, transform: [{ rotate: '45deg' }], marginLeft: 7, marginTop: -2 }} />
  </View>
);

const HeartGlyph = ({ filled = false, size = 13 }: { filled?: boolean; size?: number }) => (
  <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{
      width: size * 0.64,
      height: size * 0.64,
      borderRadius: 3,
      transform: [{ rotate: '45deg' }],
      backgroundColor: filled ? HEISEI.colors.danger : 'transparent',
      borderWidth: 1.8,
      borderColor: filled ? HEISEI.colors.danger : HEISEI.colors.text
    }} />
  </View>
);

// 簡約線條導覽圖標（純圖示無文字、無點點）
const NavGlyph = ({ id, active }: { id: Exclude<Tab, 'add'>; active: boolean }) => {
  const c = active ? HEISEI.colors.text : HEISEI.colors.cream;
  const w = 2;

  if (id === 'dashboard') {
    return (
      <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 13, height: 13, borderTopWidth: w, borderLeftWidth: w, borderColor: c, transform: [{ rotate: '45deg' }], marginTop: 4 }} />
        <View style={{ width: 14, height: 10, borderLeftWidth: w, borderRightWidth: w, borderBottomWidth: w, borderColor: c, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, marginTop: -6, alignItems: 'center', justifyContent: 'flex-end' }}>
          <View style={{ width: 4, height: 5, borderTopWidth: 1.5, borderLeftWidth: 1.5, borderRightWidth: 1.5, borderColor: c, borderTopLeftRadius: 1, borderTopRightRadius: 1 }} />
        </View>
      </View>
    );
  }

  if (id === 'products') {
    return (
      <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 3 }}>
          <View style={{ width: 7, height: 7, borderWidth: w, borderColor: c, borderRadius: 2 }} />
          <View style={{ width: 7, height: 7, borderWidth: w, borderColor: c, borderRadius: 2 }} />
        </View>
        <View style={{ flexDirection: 'row', gap: 3, marginTop: 3 }}>
          <View style={{ width: 7, height: 7, borderWidth: w, borderColor: c, borderRadius: 2 }} />
          <View style={{ width: 7, height: 7, borderWidth: w, borderColor: c, borderRadius: 2 }} />
        </View>
      </View>
    );
  }

  if (id === 'stats') {
    return (
      <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: w, borderColor: c, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: c }} />
        </View>
        <View style={{ flexDirection: 'row', gap: 3, marginTop: -2 }}>
          <View style={{ width: 4, height: 6, borderLeftWidth: 1.8, borderBottomWidth: 1.8, borderColor: c, transform: [{ rotate: '15deg' }] }} />
          <View style={{ width: 4, height: 6, borderRightWidth: 1.8, borderBottomWidth: 1.8, borderColor: c, transform: [{ rotate: '-15deg' }] }} />
        </View>
      </View>
    );
  }

  if (id === 'records') {
    return (
      <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 18, height: 14, borderWidth: w, borderColor: c, borderRadius: 5, justifyContent: 'center', paddingHorizontal: 3, gap: 2 }}>
          <View style={{ width: 9, height: 1.8, backgroundColor: c, borderRadius: 1 }} />
          <View style={{ width: 6, height: 1.8, backgroundColor: c, borderRadius: 1 }} />
        </View>
        <View style={{ width: 5, height: 5, borderRightWidth: w, borderBottomWidth: w, borderColor: c, transform: [{ rotate: '45deg' }], marginTop: -3, marginLeft: -6 }} />
      </View>
    );
  }

  return (
    <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, borderWidth: w, borderColor: c, marginBottom: 2 }} />
      <View style={{ width: 16, height: 8, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderTopWidth: w, borderLeftWidth: w, borderRightWidth: w, borderColor: c }} />
    </View>
  );
};

const HeiseiBackdrop = () => (
  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '42%', backgroundColor: HEISEI.colors.bg }} />
    <View style={{ position: 'absolute', top: '34%', left: 0, right: 0, height: '38%', backgroundColor: HEISEI.colors.bgMid, opacity: 0.85 }} />
    <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '42%', backgroundColor: HEISEI.colors.bgSoft, opacity: 0.9 }} />
    <View style={{ position: 'absolute', top: 90, left: -30, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(246, 180, 200, 0.22)' }} />
    <View style={{ position: 'absolute', top: 240, right: -40, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(226, 200, 251, 0.24)' }} />
    <View style={{ position: 'absolute', bottom: 140, left: -20, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(248, 234, 150, 0.24)' }} />
    {[
      { top: 76, left: 26, size: 7, color: '#F8EA96' }, { top: 102, right: 32, size: 6, color: '#F6B4C8' },
      { top: 158, left: 52, size: 5, color: '#FFFDF7' }, { top: 215, right: 24, size: 8, color: '#95E4BC' },
      { top: 285, left: 22, size: 7, color: '#E2C8FB' }, { bottom: 255, left: 26, size: 8, color: '#F8EA96' },
      { bottom: 195, left: 64, size: 5, color: '#FFFDF7' }, { bottom: 135, left: 30, size: 7, color: '#95E4BC' }
    ].map((d, i) => (
      <View key={i} style={{ position: 'absolute', top: d.top, bottom: d.bottom, left: d.left, right: d.right, width: d.size, height: d.size, borderRadius: d.size / 2, backgroundColor: d.color, opacity: 0.92 }} />
    ))}
  </View>
);

const PastelCard = ({ children, style, tone = 'cream' }: { children: React.ReactNode; style?: any; tone?: Tone }) => {
  const { width, flex, marginBottom, marginTop, marginHorizontal, alignSelf, ...innerStyle } = StyleSheet.flatten(style) || {};
  return (
    <View style={[ds.cardOuter, { width, flex, marginBottom, marginTop, marginHorizontal, alignSelf }, HEISEI.shadow]}>
      <View style={[ds.cardFill, { backgroundColor: TONE_BG[tone] }, innerStyle]}>{children}</View>
      <PixelStepFrame />
    </View>
  );
};

const CandyButton = ({ label, onPress, tone = 'melon', small = false, style }: { label: string; onPress: () => void; tone?: Tone; small?: boolean; style?: any }) => (
  <Pressable onPress={onPress} style={({ pressed }) => [ds.candyBtn, small && ds.candyBtnSmall, { backgroundColor: HEISEI.colors[tone], transform: [{ scale: pressed ? 0.96 : 1 }] }, style]}>
    <Text style={[ds.candyBtnText, small && { fontSize: 11 }]}>{label}</Text>
  </Pressable>
);

const TamagotchiWidget = ({ lv, title, exp, checked, onCheckIn }: { lv: number; title: string; exp: number; checked: boolean; onCheckIn: () => void }) => (
  <PastelCard tone="cream" style={s.tamaWrap}>
    <View style={s.tamaShell}>
      <View style={s.tamaScreen}>
        <View style={{ flexDirection: 'row', gap: 5 }}><View style={s.bunnyEar} /><View style={s.bunnyEar} /></View>
        <View style={s.bunnyFace}>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}><View style={s.bunnyEye} /><View style={s.bunnyEye} /></View>
          <View style={s.bunnyNose} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 5, marginTop: 5 }}>
        {(['yellow', 'sky', 'melon'] as const).map(c => <View key={c} style={[s.tamaBtnDot, { backgroundColor: HEISEI.colors[c] }]} />)}
      </View>
    </View>
    <View style={{ flex: 1 }}>
      <View style={s.row}>
        <Text style={s.title}>Lv.{lv} {title}</Text>
        <View style={s.creamPill}><Text style={{ color: HEISEI.colors.text, fontSize: 10, fontWeight: '800' }}>{exp % 100}/100</Text></View>
      </View>
      <Text style={[s.sub, { marginTop: 2 }]}>Good Luck // 美妝精靈育成中</Text>
      <View style={s.barTrack}><View style={[s.barFill, { width: `${exp % 100}%` }]} /></View>
      <View style={{ alignItems: 'flex-end', marginTop: 9 }}>
        <CandyButton small tone={checked ? 'cream' : 'melon'} label={checked ? '今日已餵養' : '每日簽到 +20'} onPress={onCheckIn} />
      </View>
    </View>
  </PastelCard>
);

const OCCASIONS = [
  { val: 'work', label: '上班通勤' },
  { val: 'date', label: '浪漫約會' },
  { val: 'hangout', label: '朋友出遊' },
  { val: 'chill', label: '慵懶宅家' }
];

const TEMPS: { val: TempKey; label: string; preferTone: '暖色調' | '冷色調' }[] = [
  { val: 'cold', label: '15度以下', preferTone: '暖色調' },
  { val: 'cool', label: '16 - 22度', preferTone: '暖色調' },
  { val: 'warm', label: '23 - 28度', preferTone: '冷色調' },
  { val: 'hot', label: '29度以上', preferTone: '冷色調' }
];

const OUTFITS: Record<TempKey, { palette: { name: string; hex: string; role: string }[]; tip: string }> = {
  cold: {
    palette: [
      { name: '美拉德焦糖棕', hex: '#9C6B43', role: '主色調' },
      { name: '燕麥暖奶白', hex: '#F5ECE2', role: '內搭襯色' },
      { name: '復古漿果紅', hex: '#B3535C', role: '配件點綴' }
    ],
    tip: '低溫適合層次疊穿。建議以燕麥白高領針織打底，外搭焦糖棕毛呢外套，用漿果紅色配件提亮氣色。'
  },
  cool: {
    palette: [
      { name: '溫柔霧霾粉', hex: '#E5B8C2', role: '主色調' },
      { name: '靜謐海鹽灰', hex: '#B8C2C7', role: '下身平衡' },
      { name: '珍珠米白', hex: '#FFFDF7', role: '鞋履飾品' }
    ],
    tip: '微涼天氣適合針織開襟衫或西裝外套。霧霾粉搭配中性灰能中和甜膩感，知性又顯白。'
  },
  warm: {
    palette: [
      { name: '幸運草薄荷綠', hex: '#A5D696', role: '主色調' },
      { name: '奶油亞麻白', hex: '#FAF4E8', role: '下身裙裝' },
      { name: '淺木蜜桃駝', hex: '#DFBD99', role: '編織皮件' }
    ],
    tip: '舒適溫暖的氣溫，推薦選擇透氣棉麻或垂墜感襯衫，粉彩綠色系能帶來清爽的視覺感。'
  },
  hot: {
    palette: [
      { name: '蘇打薄荷藍', hex: '#8CCCE0', role: '主色調' },
      { name: '純淨雲朵白', hex: '#FFFFFF', role: '主體搭配' },
      { name: '碎銀光澤', hex: '#D8E0E5', role: '金屬飾品' }
    ],
    tip: '高溫日以輕薄純棉、天絲無袖或短袖為主，蘇打藍白配色自帶清涼感，搭配銀飾更顯俐落。'
  }
};

const LUCKS = [
  { luck: '大吉', poem: '好運如同蘇打汽水裡的氣泡般湧現，今天的色彩搭配將為你帶來滿滿好人緣。' },
  { luck: '中吉', poem: '溫柔而輕快的步調，細節裡的粉彩質感會讓身邊的人忍不住多看你一眼。' },
  { luck: '吉', poem: '恰到好處的鬆弛感，順著今天的直覺出門，所有小事都會順利展開。' }
];

const STICK_NUMS = ['第壹番', '第柒番', '第拾參番', '第貳拾壹番'];

const DailyOmikuji = ({ cosmetics, onOpenProduct, onGoAdd }: { cosmetics: Product[]; onOpenProduct: (p: Product) => void; onGoAdd: () => void }) => {
  const [stage, setStage] = useState<'closed' | 'select' | 'shake' | 'paper'>('closed');
  const [occ, setOcc] = useState('work');
  const [temp, setTemp] = useState<TempKey>('cool');
  const [stickNum, setStickNum] = useState('第壹番');
  const [result, setResult] = useState<{
    luck: string; poem: string; contextTag: string;
    outfit: { palette: { name: string; hex: string; role: string }[]; tip: string };
    makeup: Product[];
  } | null>(null);

  const lidAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const stickAnim = useRef(new Animated.Value(0)).current;

  const pickBest = (category: string) => {
    const candidates = cosmetics.filter(c => c.category === category);
    if (!candidates.length) return null;
    const targetTone = TEMPS.find(t => t.val === temp)?.preferTone || '暖色調';
    return [...candidates].sort((a, b) => {
      const scoreA = (a.tone === targetTone ? 2 : 0) + (a.rating || 0) * 0.2 + Math.random() * 0.5;
      const scoreB = (b.tone === targetTone ? 2 : 0) + (b.rating || 0) * 0.2 + Math.random() * 0.5;
      return scoreB - scoreA;
    })[0];
  };

  const handlePressIn = () => Animated.spring(lidAnim, { toValue: 1, friction: 6, useNativeDriver: true }).start();
  const handlePressOut = () => Animated.spring(lidAnim, { toValue: 0, friction: 6, useNativeDriver: true }).start();

  const handleDraw = () => {
    setStage('shake');
    shakeAnim.setValue(0);
    stickAnim.setValue(0);

    Animated.sequence([
      Animated.loop(
        Animated.sequence([
          Animated.timing(shakeAnim, { toValue: 1, duration: 95, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: -1, duration: 95, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: 0, duration: 95, useNativeDriver: true })
        ]),
        { iterations: 3 }
      ),
      Animated.spring(stickAnim, { toValue: -62, friction: 6, useNativeDriver: true })
    ]).start();

    setTimeout(() => setStickNum(STICK_NUMS[Math.floor(Math.random() * STICK_NUMS.length)]), 1050);

    setTimeout(() => {
      const luckObj = LUCKS[Math.floor(Math.random() * LUCKS.length)];
      const occLabel = OCCASIONS.find(o => o.val === occ)?.label;
      const tempLabel = TEMPS.find(t => t.val === temp)?.label;
      const picked = ['口紅', '腮紅', '粉底液', '眼影盤']
        .map(cat => pickBest(cat))
        .filter((x): x is Product => Boolean(x))
        .slice(0, 3);

      setResult({
        ...luckObj,
        contextTag: `${occLabel} / ${tempLabel}`,
        outfit: OUTFITS[temp],
        makeup: picked
      });
      setStage('paper');
    }, 1850);
  };

  const lidRotate = lidAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-14deg'] });
  const lidX = lidAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -3] });
  const lidY = lidAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const boxRotate = shakeAnim.interpolate({ inputRange: [-1, 1], outputRange: ['-12deg', '12deg'] });
  const boxY = shakeAnim.interpolate({ inputRange: [-1, 0, 1], outputRange: [-10, 0, 2] });

  return (
    <>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={() => setStage('select')}
        style={({ pressed }) => [om.eggBtn, pressed && { transform: [{ scale: 0.95 }] }]}
      >
        <View style={om.eggVisual}>
          <View style={om.yolkOval}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#F6AE72' }} />
            <View style={{ position: 'absolute', left: 10, top: 14, width: 5, height: 5, borderRadius: 3, backgroundColor: '#F2A2B4' }} />
            <View style={{ position: 'absolute', right: 10, top: 13, width: 5, height: 5, borderRadius: 3, backgroundColor: '#9ED670' }} />
          </View>

          <Animated.View style={[om.eggTopWrap, { transform: [{ rotate: lidRotate }, { translateX: lidX }, { translateY: lidY }] }]}>
            <View style={om.eggTopShell}>
              <View style={[om.shellSpot, { top: 14, left: 22, width: 8, height: 8, backgroundColor: '#E9F7EC' }]} />
              <View style={[om.shellSpot, { top: 20, right: 20, width: 6, height: 6, backgroundColor: '#FDE5D0' }]} />
            </View>
            <View style={om.zigRow}>
              {[0, 1, 2, 3, 4].map(i => (
                <View key={i} style={[om.toothDown, i % 2 === 1 && { marginTop: -3 }]} />
              ))}
            </View>
          </Animated.View>

          <View style={om.eggBotWrap}>
            <View style={[om.zigRow, { zIndex: 2, marginBottom: -6 }]}>
              {[0, 1, 2, 3, 4].map(i => (
                <View key={i} style={[om.toothUp, i % 2 === 0 && { marginTop: -2 }]} />
              ))}
            </View>
            <View style={om.eggBotShell}>
              <View style={[om.shellSpot, { top: 18, left: 16, width: 9, height: 9, backgroundColor: '#FDE5D0' }]} />
              <View style={[om.shellSpot, { top: 14, right: 16, width: 7, height: 7, backgroundColor: '#E3F3F6' }]} />
              <View style={[om.shellSpot, { bottom: 10, left: 38, width: 6, height: 6, backgroundColor: '#FCE4EC' }]} />
            </View>
          </View>
        </View>

        <View style={om.eggBtnLabel}>
          <Text style={om.eggBtnLabelTxt}>妝容籤</Text>
        </View>
      </Pressable>

      <Modal visible={stage !== 'closed'} transparent animationType="fade" onRequestClose={() => setStage('closed')}>
        <View style={om.overlay}>
          {stage === 'select' && (
            <View style={om.selectCard}>
              <View style={om.selectHeader}>
                <Text style={om.selectTitle}>設定今日條件</Text>
                <Pressable onPress={() => setStage('closed')} style={om.closeBtn}>
                  <Text style={om.closeBtnTxt}>取消</Text>
                </Pressable>
              </View>

              <Text style={om.sectionLabel}>今天要去哪裡</Text>
              <View style={om.chipGroup}>
                {OCCASIONS.map(o => (
                  <Pressable key={o.val} onPress={() => setOcc(o.val)} style={[om.chip, occ === o.val && om.chipActive]}>
                    <Text style={[om.chipTxt, occ === o.val && om.chipTxtActive]}>{o.label}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={om.sectionLabel}>今天體感溫度</Text>
              <View style={om.chipGroup}>
                {TEMPS.map(t => (
                  <Pressable key={t.val} onPress={() => setTemp(t.val)} style={[om.chip, temp === t.val && om.chipActive]}>
                    <Text style={[om.chipTxt, temp === t.val && om.chipTxtActive]}>{t.label}</Text>
                  </Pressable>
                ))}
              </View>

              <Pressable onPress={handleDraw} style={om.confirmBtn}>
                <Text style={om.confirmBtnTxt}>開始求籤</Text>
              </Pressable>
            </View>
          )}

          {stage === 'shake' && (
            <View style={{ alignItems: 'center' }}>
              <View style={om.boxWrapper}>
                <Animated.View style={[om.woodenStick, { transform: [{ translateY: stickAnim }] }]}>
                  <Text style={om.stickTxt}>{stickNum}</Text>
                </Animated.View>
                <Animated.View style={[om.cylinder, { transform: [{ rotate: boxRotate }, { translateY: boxY }] }]}>
                  <View style={om.cylinderTop} />
                  <View style={om.cylinderLabel}>
                    <Text style={om.cylinderTxt}>御{'\n'}神{'\n'}籤</Text>
                  </View>
                </Animated.View>
              </View>
              <View style={om.shakerHint}>
                <Text style={om.shakerHintTxt}>正在為你匹配今日靈感</Text>
              </View>
            </View>
          )}

          {stage === 'paper' && result && (
            <View style={om.paperOuter}>
              <View style={om.paperInner}>
                <ScrollView showsVerticalScrollIndicator={false}>
                  <View style={om.paperHeader}>
                    <Text style={om.paperSub}>NOVERDUE DAILY ORACLE</Text>
                    <Text style={om.paperLuck}>{result.luck}</Text>
                    <View style={om.paperTag}><Text style={om.paperTagTxt}>{result.contextTag}</Text></View>
                  </View>

                  <View style={om.poemBox}><Text style={om.poemTxt}>{result.poem}</Text></View>

                  <View style={{ marginBottom: 16 }}>
                    <View style={om.blockTitleRow}>
                      <View style={om.blockDot} />
                      <Text style={om.blockTitle}>今日幸運穿搭色票</Text>
                    </View>
                    <View style={om.paletteRow}>
                      {result.outfit.palette.map(sw => (
                        <View key={sw.name} style={om.swatchItem}>
                          <View style={[om.swatchCircle, { backgroundColor: sw.hex }]} />
                          <Text style={om.swatchName}>{sw.name}</Text>
                          <Text style={om.swatchRole}>{sw.role}</Text>
                        </View>
                      ))}
                    </View>
                    <View style={om.outfitTip}><Text style={om.outfitTipTxt}>{result.outfit.tip}</Text></View>
                  </View>

                  <View style={{ marginBottom: 16 }}>
                    <View style={om.blockTitleRow}>
                      <View style={om.blockDot} />
                      <Text style={om.blockTitle}>化妝包欽點單品</Text>
                    </View>
                    {result.makeup.length ? (
                      result.makeup.map(m => (
                        <Pressable key={m.id} onPress={() => { setStage('closed'); onOpenProduct(m); }} style={om.makeupCard}>
                          {m.photo ? (
                            <Image source={{ uri: m.photo }} style={om.makeupPill} />
                          ) : (
                            <View style={[om.makeupPill, { backgroundColor: m.tone === '冷色調' ? '#E2C8FB' : '#F6B4C8', alignItems: 'center', justifyContent: 'center' }]}>
                              <Text style={{ color: '#2E6273', fontWeight: '800', fontSize: 11 }}>{m.brand.slice(0, 2).toUpperCase()}</Text>
                            </View>
                          )}
                          <View style={{ flex: 1 }}>
                            <Text style={om.makeupCat}>今日欽點{m.category} / {m.tone}</Text>
                            <Text style={om.makeupName}>{m.brand} {m.name}</Text>
                            <View style={om.makeupTex}>
                              <Text style={om.makeupTexTxt}>收納：{m.zone}{m.expiry ? ` / 效期 ${m.expiry}` : ''}</Text>
                            </View>
                          </View>
                        </Pressable>
                      ))
                    ) : (
                      <Pressable onPress={() => { setStage('closed'); onGoAdd(); }} style={om.emptyMakeup}>
                        <Text style={{ color: '#5D8D9C', fontSize: 12, fontWeight: '700', textAlign: 'center' }}>
                          目前化妝櫃裡還沒有使用中的單品{'\n'}點擊這裡前往新增第一件化妝品
                        </Text>
                      </Pressable>
                    )}
                  </View>

                  <View style={om.paperActions}>
                    <Pressable onPress={() => setStage('select')} style={om.btnSub}>
                      <Text style={om.btnSubTxt}>重新選擇條件</Text>
                    </Pressable>
                    <Pressable onPress={() => setStage('closed')} style={om.btnMain}>
                      <Text style={om.btnMainTxt}>收下今日靈感</Text>
                    </Pressable>
                  </View>
                </ScrollView>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </>
  );
};

const blank = (): Omit<Product, 'id' | 'createdAt'> => ({
  brand: '', name: '', category: '口紅', tone: '暖色調', zone: 'A區',
  expiry: '', photo: '', notes: '', status: 'using', collections: ['日常必備'], liked: false, rating: undefined, review: ''
});

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [collections, setCollections] = useState<string[]>(['全部', '日常必備', '底妝精選', '晚間修護']);
  const [newCol, setNewCol] = useState('');
  const [addCatOpen, setAddCatOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('dashboard');
  const [form, setForm] = useState(blank());
  const [editing, setEditing] = useState<string | null>(null);
  const [detail, setDetail] = useState<Product | null>(null);
  const [expiryModalOpen, setExpiryModalOpen] = useState(false);
  const [sub, setSub] = useState<{ prod: 'all' | 'using' | 'finished'; stat: 'badges' | 'charts'; rec: 'mine' | 'community' }>({ prod: 'all', stat: 'badges', rec: 'mine' });
  const [bonus, setBonus] = useState(0);
  const [lastCheckInDate, setLastCheckInDate] = useState('');
  const [activeCat, setActiveCat] = useState('全部');
  const [search, setSearch] = useState('');
  const [posts, setPosts] = useState<Post[]>([
    { id: '1', user: 'Claire.L', brand: 'CHANEL', name: '微滴水粉底', rating: 5, text: '偽素顏水光感，帶妝整天不暗沉。', likes: 24, liked: false }
  ]);
  const [postText, setPostText] = useState('');
  const [reviewTarget, setReviewTarget] = useState<Product | null>(null);
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState('');
  const [auth, setAuth] = useState({ logged: false, isReg: false, name: '', email: '', pass: '', api: 'http://192.168.1.100:3000', showApi: false });

  const checked = lastCheckInDate === getTodayStr();

  useEffect(() => {
    (async () => {
      try {
        const AS = require('@react-native-async-storage/async-storage').default;
        const raw = await AS.getItem('NOVERDUE_DATA');
        if (raw) {
          const d = JSON.parse(raw);
          if (Array.isArray(d.products)) setProducts(d.products);
          if (Array.isArray(d.collections)) setCollections(d.collections);
          if (Array.isArray(d.categories) && d.categories.length) setCategories(d.categories);
          if (typeof d.bonus === 'number') setBonus(d.bonus);
          if (typeof d.lastCheckInDate === 'string') setLastCheckInDate(d.lastCheckInDate);
        }
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const AS = require('@react-native-async-storage/async-storage').default;
        await AS.setItem(
          'NOVERDUE_DATA',
          JSON.stringify({ products, collections, categories, bonus, lastCheckInDate })
        );
      } catch {}
    })();
  }, [products, collections, categories, bonus, lastCheckInDate]);

  const syncBackend = async (path: '/api/sync' | '/api/test-notify', targetEmail = auth.email, list = products, silent = false) => {
    try {
      const r = await fetch(`${auth.api.replace(/\/$/, '')}${path}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail.trim(), products: list })
      });
      const d = await r.json();
      if (!silent) Alert.alert(d.success ? '完成' : '提示', d.message || '雲端同步完成');
    } catch {
      if (!silent) Alert.alert('已登入本機模式', '若需自動寄信提醒，請確認電腦後端已啟動並設定正確 IP。');
    }
  };

  const handleLogin = (provider?: string) => {
    const mail = provider ? `${provider.toLowerCase()}_user@gmail.com` : auth.email.trim();
    if (!provider && (!mail.includes('@') || auth.pass.length < 4)) return Alert.alert('帳號或密碼格式錯誤', '請輸入有效 Email 與至少 4 碼密碼');
    setAuth(a => ({ ...a, logged: true, email: mail, name: a.name.trim() || mail.split('@')[0] }));
    syncBackend('/api/sync', mail, products, false);
  };

  const days = (d: string) => {
    if (!d) return 9999;
    const t = new Date(); t.setHours(0, 0, 0, 0);
    const diff = new Date(d).getTime() - t.getTime();
    return Number.isNaN(diff) ? 9999 : Math.ceil(diff / 86400000);
  };

  const using = products.filter(p => p.status === 'using');
  const finished = products.filter(p => p.status === 'finished');
  const pending = using.filter(p => days(p.expiry) <= 30);
  const rated = products.filter(p => typeof p.rating === 'number');
  const avg = rated.length ? (rated.reduce((sum, p) => sum + (p.rating || 0), 0) / rated.length).toFixed(1) : '0.0';

  const badges = useMemo(() => {
    const total = products.length;
    return [
      { kind: 'heart' as const, name: '初入美妝', desc: '收藏第 1 件商品', value: total, target: 1, tone: 'pink' as const, badgeBg: HEISEI.colors.pink },
      { kind: 'clover' as const, name: '底妝研究員', desc: '收藏 5 件底妝', value: products.filter(p => p.category === '粉底液').length, target: 5, tone: 'melon' as const, badgeBg: HEISEI.colors.melon },
      { kind: 'heart' as const, name: '唇彩控', desc: '收藏 5 件口紅', value: products.filter(p => p.category === '口紅').length, target: 5, tone: 'pink' as const, badgeBg: HEISEI.colors.pink },
      { kind: 'starY' as const, name: '腮紅收藏家', desc: '收藏 5 件腮紅', value: products.filter(p => p.category === '腮紅' || /腮紅|頰彩|blush/i.test(`${p.name} ${p.notes}`)).length, target: 5, tone: 'yellow' as const, badgeBg: HEISEI.colors.yellow },
      { kind: 'starP' as const, name: '眼妝玩家', desc: '收藏 5 盤眼影', value: products.filter(p => p.category === '眼影盤').length, target: 5, tone: 'lilac' as const, badgeBg: HEISEI.colors.lilac },
      { kind: 'spiral' as const, name: '心得編輯', desc: '完成 5 筆評分與心得', value: products.filter(p => Number(p.rating) > 0 && String(p.review || '').trim()).length, target: 5, tone: 'sky' as const, badgeBg: HEISEI.colors.sky },
      { kind: 'clover' as const, name: '整理達人', desc: '建立 3 個自訂分類', value: collections.filter(c => c !== '全部').length, target: 3, tone: 'melon' as const, badgeBg: HEISEI.colors.melon },
      { kind: 'starY' as const, name: '美妝典藏家', desc: '收藏總數達 30 件', value: total, target: 30, tone: 'yellow' as const, badgeBg: HEISEI.colors.yellow }
    ].map(b => ({ ...b, isUnlocked: b.value >= b.target, progress: Math.min(100, Math.round((b.value / b.target) * 100)) }));
  }, [products, collections]);

  const unlocked = badges.filter(b => b.isUnlocked).length;
  const exp = products.length * 15 + finished.length * 30 + unlocked * 25 + bonus;
  const lv = Math.floor(exp / 100) + 1;
  const lvTitle = ['哈密瓜汽水兔', '四葉草幸運兔', '粉彩星星兔', '平成美妝女王'][Math.min(lv - 1, 3)];

  const visible = products.filter(p =>
    (sub.prod === 'all' || p.status === sub.prod) &&
    (activeCat === '全部' || p.category === activeCat) &&
    (!search || `${p.brand}${p.name}${p.category}`.toLowerCase().includes(search.toLowerCase()))
  );

  const saveProduct = (closeModalAfter = false) => {
    if (!form.brand.trim() || !form.name.trim()) return Alert.alert('請填寫品牌與品名');
    const next: Product[] = editing
      ? products.map(p => (p.id === editing ? { ...p, ...form } : p))
      : [{ ...form, id: Date.now().toString(), createdAt: new Date().toISOString() }, ...products];
    setProducts(next);
    if (auth.logged) syncBackend('/api/sync', auth.email, next, true);
    setForm(blank());
    setEditing(null);
    if (closeModalAfter) {
      setQuickAddOpen(false);
    } else {
      setTab('products');
    }
  };

  const toggleFavorite = (id: string) => {
    setProducts(prev => prev.map(p => (p.id === id ? { ...p, liked: !p.liked } : p)));
  };

  const handleAddCategory = () => {
    const trimmed = newCol.trim();
    if (!trimmed) return;
    if (!categories.includes(trimmed)) {
      setCategories([...categories, trimmed]);
    }
    if (!collections.includes(trimmed)) {
      setCollections([...collections, trimmed]);
    }
    setActiveCat(trimmed);
    setNewCol('');
    setAddCatOpen(false);
  };

  const capturePhoto = async (mode: 'camera' | 'library') => {
    try {
      const perm = mode === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== 'granted') {
        return Alert.alert(mode === 'camera' ? '需要相機權限' : '需要相簿權限', '請至手機設定允許存取權限後再試');
      }
      const res = mode === 'camera'
        ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
      if (!res.canceled && res.assets?.[0]) setForm(prev => ({ ...prev, photo: res.assets[0].uri }));
    } catch {
      Alert.alert(mode === 'camera' ? '無法開啟相機' : '無法開啟相簿');
    }
  };

  const selectPhotoSource = () => Alert.alert('加入商品照片', '請選擇照片來源', [
    { text: '相機拍照', onPress: () => capturePhoto('camera') },
    { text: '從相簿選擇', onPress: () => capturePhoto('library') },
    { text: '取消', style: 'cancel' }
  ]);

  const Seg = ({ opts, k }: { opts: [string, string][]; k: 'prod' | 'stat' | 'rec' }) => (
    <View style={s.seg}>
      {opts.map(([id, lbl]) => {
        const active = sub[k] === id;
        return (
          <Pressable key={id} onPress={() => setSub({ ...sub, [k]: id })} style={[s.segBtn, active && s.segOn]}>
            <Text style={{ fontSize: 12, color: HEISEI.colors.text, fontWeight: active ? '800' : '600' }}>{lbl}</Text>
          </Pressable>
        );
      })}
    </View>
  );

  const ChipGroup = ({ label, options, value, onSelect }: { label: string; options: string[]; value: string; onSelect: (v: string) => void }) => (
    <>
      <Text style={s.sec}>{label}</Text>
      <View style={s.wrap}>
        {options.map(o => (
          <Pressable key={o} onPress={() => onSelect(o)} style={[s.chip, value === o && s.chipOn]}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: HEISEI.colors.text }}>{o}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );

  const ProductCard = ({ p }: { p: Product }) => (
    <Pressable onPress={() => setDetail(p)} style={{ marginBottom: 10 }}>
      <PastelCard style={s.card}>
        <View style={s.photoFrame}>
          {p.photo ? <Image source={{ uri: p.photo }} style={s.thumb} /> : (
            <View style={[s.thumb, s.center]}><Text style={{ color: HEISEI.colors.text, fontWeight: '800', fontSize: 12 }}>{p.brand.slice(0, 2).toUpperCase() || 'HR'}</Text></View>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.sub}>{p.brand} / {p.zone}</Text>
          <Text style={s.title}>{p.name}</Text>
          <Text style={s.sub}>{p.category} / {p.tone}</Text>
        </View>
        <View style={[s.statusPill, days(p.expiry) <= 30 && { backgroundColor: HEISEI.colors.pink }]}>
          <Text style={{ color: HEISEI.colors.text, fontSize: 10, fontWeight: '800' }}>{p.expiry || '無期限'}</Text>
        </View>
      </PastelCard>
    </Pressable>
  );

  const titles: Record<Tab, string> = {
    dashboard: 'heisei retro', products: '我的化妝櫃', stats: '使用紀錄與徽章',
    records: '評價與靈感', profile: '我的通行證', add: editing ? '編輯商品' : '商品建檔'
  };

  return (
    <SafeAreaProvider>
      <View style={s.safe}>
        <HeiseiBackdrop />
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
          <StatusBar barStyle="dark-content" backgroundColor={HEISEI.colors.bg} />

          <View style={s.headerOuter}>
            <View style={s.headerInner}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <PastelIcon kind="starY" size={16} />
                <Text style={s.brand}>NOVERDUE</Text>
              </View>
              <Text style={s.headerTitle}>{titles[tab]}</Text>
              <Pressable
                onPress={() => {
                  setEditing(null);
                  setForm(blank());
                  if (tab === 'products') {
                    setQuickAddOpen(true);
                  } else {
                    setTab('add');
                  }
                }}
                style={({ pressed }) => [s.plusBtn, { transform: [{ scale: pressed ? 0.94 : 1 }] }]}
              >
                <Text style={{ color: HEISEI.colors.text, fontSize: 18, fontWeight: '800', lineHeight: 20 }}>+</Text>
              </Pressable>
            </View>
            <PixelStepFrame />
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: tab === 'products' ? 96 : 42 }}>
            {tab === 'dashboard' && (
              <>
                <TamagotchiWidget
                  lv={lv}
                  title={lvTitle}
                  exp={exp}
                  checked={checked}
                  onCheckIn={() => {
                    if (!checked) {
                      setLastCheckInDate(getTodayStr());
                      setBonus(b => b + 20);
                      Alert.alert('+20 EXP', '小兔精靈餵養完成！');
                    }
                  }}
                />

                <View style={s.grid}>
                  {([
                    ['使用中', using.length, 'melon', 'clover', () => { setSub(v => ({ ...v, prod: 'using' })); setTab('products'); }],
                    ['30天到期', pending.length, 'pink', 'heart', () => setExpiryModalOpen(true)],
                    ['已空瓶', finished.length, 'yellow', 'starY', () => { setSub(v => ({ ...v, prod: 'finished' })); setTab('products'); }],
                    ['平均評分', avg, 'lilac', 'starP', () => setTab('records')]
                  ] as [string, string | number, Tone, 'heart' | 'starY' | 'starP' | 'clover', () => void][]).map(([k, v, t, kind, onTap]) => (
                    <Pressable key={k} onPress={onTap} style={({ pressed }) => [{ width: '48%' }, pressed && { transform: [{ scale: 0.96 }] }]}>
                      <PastelCard tone={t} style={[s.statBox, { width: '100%' }]}>
                        <View style={s.row}><Text style={s.sub}>{k}</Text><PastelIcon kind={kind} size={18} /></View>
                        <Text style={s.num}>{v}</Text>
                      </PastelCard>
                    </Pressable>
                  ))}
                </View>

                <View style={{ marginTop: 4 }}>
                  <DailyOmikuji
                    cosmetics={using}
                    onOpenProduct={p => setDetail(p)}
                    onGoAdd={() => { setEditing(null); setForm(blank()); setTab('add'); }}
                  />
                </View>
              </>
            )}

            {tab === 'products' && (
              <>
                {/* 1. 圓角搜尋膠囊列 */}
                <View style={p2.searchPill}>
                  <SearchGlyph size={16} color={HEISEI.colors.text} />
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="搜尋商品或分類..."
                    placeholderTextColor={HEISEI.colors.textMuted}
                    style={p2.searchInput}
                  />
                  {!!search && (
                    <Pressable onPress={() => setSearch('')}>
                      <Text style={{ color: HEISEI.colors.textMuted, fontSize: 11, fontWeight: '800' }}>清除</Text>
                    </Pressable>
                  )}
                </View>

                {/* 2. 狀態篩選膠囊 */}
                <View style={p2.statusRow}>
                  {([['all', '全部'], ['using', '使用中'], ['finished', '已空瓶']] as const).map(([id, lbl]) => {
                    const active = sub.prod === id;
                    return (
                      <Pressable
                        key={id}
                        onPress={() => setSub(v => ({ ...v, prod: id }))}
                        style={[p2.statusChip, active && p2.statusChipActive]}
                      >
                        <Text style={[p2.statusChipTxt, active && p2.statusChipTxtActive]}>{lbl}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* 3. 我的分類小巧粉彩網格（主畫面風格 + 純文字） */}
                <View style={p2.secHeader}>
                  <View style={p2.secTitleWrap}>
                    <SparkleGlyph size={12} color={HEISEI.colors.text} />
                    <Text style={p2.secTitle}>我的分類</Text>
                  </View>
                  <Pressable
                    onPress={() => { setNewCol(''); setAddCatOpen(true); }}
                    style={({ pressed }) => [p2.addCatPill, pressed && { transform: [{ scale: 0.96 }] }]}
                  >
                    <Text style={p2.addCatTxt}>+ 新增分類</Text>
                  </Pressable>
                </View>

                <View style={p2.catGrid}>
                  {categories.map((cat, idx) => {
                    const count = products.filter(p => p.category === cat).length;
                    const isSelected = activeCat === cat;
                    const tone = CAT_TONES[idx % CAT_TONES.length];
                    return (
                      <Pressable
                        key={cat}
                        onPress={() => setActiveCat(prev => (prev === cat ? '全部' : cat))}
                        style={({ pressed }) => [
                          p2.catOuter,
                          HEISEI.shadow,
                          isSelected && { transform: [{ translateY: -2 }] },
                          pressed && { transform: [{ scale: 0.96 }] }
                        ]}
                      >
                        <View style={[
                          p2.catFill,
                          { backgroundColor: isSelected ? HEISEI.colors.cream : TONE_BG[tone] }
                        ]}>
                          <Text style={[p2.catName, isSelected && p2.catNameActive]} numberOfLines={1}>{cat}</Text>
                          <Text style={[p2.catCount, isSelected && p2.catCountActive]}>({count})</Text>
                        </View>
                        <PixelStepFrame />
                      </Pressable>
                    );
                  })}
                </View>

                {/* 4. 當前分類標題 + 雙欄商品卡片網格 */}
                <View style={p2.secHeader}>
                  <View style={p2.secTitleWrap}>
                    <SparkleGlyph size={12} color={HEISEI.colors.text} />
                    <Text style={p2.secTitle}>{activeCat === '全部' ? '全部單品' : activeCat}</Text>
                  </View>
                  {activeCat !== '全部' && (
                    <Pressable onPress={() => setActiveCat('全部')}>
                      <Text style={p2.viewAllTxt}>查看全部</Text>
                    </Pressable>
                  )}
                </View>

                {visible.length ? (
                  <View style={p2.prodGrid}>
                    {visible.map(p => {
                      const isFinished = p.status === 'finished';
                      const isSoon = !isFinished && days(p.expiry) <= 30;
                      return (
                        <Pressable
                          key={p.id}
                          onPress={() => setDetail(p)}
                          style={({ pressed }) => [p2.prodCard, pressed && { transform: [{ scale: 0.97 }] }]}
                        >
                          <View style={p2.prodImgBox}>
                            {p.photo ? (
                              <Image source={{ uri: p.photo }} style={p2.prodImg} />
                            ) : (
                              <View style={[p2.prodImgPlaceholder, { backgroundColor: p.tone === '冷色調' ? HEISEI.colors.lilac : HEISEI.colors.melon }]}>
                                <Text style={p2.prodInitial}>{p.brand.slice(0, 2).toUpperCase() || 'HR'}</Text>
                              </View>
                            )}
                            <Pressable
                              onPress={(e) => { e.stopPropagation?.(); toggleFavorite(p.id); }}
                              style={p2.favCircle}
                            >
                              <HeartGlyph filled={!!p.liked} size={13} />
                            </Pressable>
                          </View>

                          <Text style={p2.prodBrand} numberOfLines={1}>{p.brand} / {p.category}</Text>
                          <Text style={p2.prodName} numberOfLines={1}>{p.name}</Text>

                          <View style={p2.prodFooter}>
                            <Text style={p2.prodZone}>{p.zone}</Text>
                            <View style={[
                              p2.prodStatusBadge,
                              isFinished && { backgroundColor: HEISEI.colors.yellow },
                              isSoon && { backgroundColor: HEISEI.colors.pink }
                            ]}>
                              <Text style={p2.prodStatusTxt}>
                                {isFinished ? '已空瓶' : (p.expiry || '使用中')}
                              </Text>
                            </View>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <PastelCard style={s.box}>
                    <Text style={[s.muted, { textAlign: 'center', paddingVertical: 14 }]}>
                      尚無符合條件的商品，點擊右下角 + 新增單品
                    </Text>
                  </PastelCard>
                )}
              </>
            )}

            {tab === 'stats' && (
              <>
                <Seg k="stat" opts={[['badges', `幸運成就徽章 (${unlocked}/${badges.length})`], ['charts', '使用紀錄分析']]} />
                {sub.stat === 'badges' ? (
                  <View style={s.grid}>
                    {badges.map(b => (
                      <PastelCard key={b.name} tone={b.isUnlocked ? b.tone : 'cream'} style={[s.badgeCard, !b.isUnlocked && { opacity: 0.72 }]}>
                        <View style={s.row}>
                          <View style={[s.badgeSquircle, { backgroundColor: b.isUnlocked ? b.badgeBg : '#EDF6F8' }]}>
                            <PastelIcon kind={b.kind} size={22} dim={!b.isUnlocked} />
                          </View>
                          <View style={s.creamPill}>
                            <Text style={{ fontSize: 9, letterSpacing: 0.5, color: HEISEI.colors.text, fontWeight: '800' }}>{b.isUnlocked ? 'UNLOCKED' : `${Math.min(b.value, b.target)}/${b.target}`}</Text>
                          </View>
                        </View>
                        <Text style={[s.title, { marginTop: 10 }]}>{b.name}</Text>
                        <Text style={[s.sub, { marginTop: 3, minHeight: 28, lineHeight: 14 }]}>{b.desc}</Text>
                        <View style={s.barTrack}><View style={[s.barFill, { width: `${b.progress}%`, backgroundColor: b.isUnlocked ? HEISEI.colors.melon : '#D2E4E9' }]} /></View>
                      </PastelCard>
                    ))}
                  </View>
                ) : (
                  <>
                    <View style={s.grid}>
                      {([
                        ['建檔總數', products.length, 'sky'],
                        ['空瓶率', `${products.length ? Math.round((finished.length / products.length) * 100) : 0}%`, 'melon'],
                        ['到期提醒', pending.length, 'pink'],
                        ['均分', avg, 'yellow']
                      ] as [string, string | number, Tone][]).map(([k, v, t]) => (
                        <PastelCard key={k} tone={t} style={s.statBox}><Text style={s.sub}>{k}</Text><Text style={s.num}>{v}</Text></PastelCard>
                      ))}
                    </View>
                    <Text style={s.sec}>已空瓶使用紀錄</Text>
                    {finished.length ? finished.map(p => <ProductCard key={p.id} p={p} />) : (
                      <PastelCard style={s.box}><Text style={s.muted}>尚未有空瓶紀錄，可在商品詳細資料中標記空瓶</Text></PastelCard>
                    )}
                  </>
                )}
              </>
            )}

            {tab === 'records' && (
              <>
                <Seg k="rec" opts={[['mine', '我的商品評價'], ['community', '好友實測牆']]} />
                {sub.rec === 'mine' ? (
                  <>
                    <Text style={s.sec}>已評價與空瓶單品（點擊編輯評價）</Text>
                    {products.filter(p => p.status === 'finished' || !!p.rating || !!p.review).length ? (
                      products.filter(p => p.status === 'finished' || !!p.rating || !!p.review).map(p => (
                        <View key={p.id} style={{ marginBottom: 10 }}>
                          <ProductCard p={p} />
                          <Pressable onPress={() => { setReviewTarget(p); setRating(p.rating || 5); setReview(p.review || ''); }} style={s.reviewStrip}>
                            <Text style={{ color: HEISEI.colors.text, fontSize: 12, fontWeight: '800' }}>評分 {p.rating || 0}/5 / {p.review || '點擊撰寫使用評價'}</Text>
                          </Pressable>
                        </View>
                      ))
                    ) : (
                      <PastelCard style={s.box}><Text style={s.muted}>點擊任一商品的「心得」按鈕即可建立個人評價紀錄</Text></PastelCard>
                    )}
                  </>
                ) : (
                  <>
                    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                      <TextInput value={postText} onChangeText={setPostText} placeholder="分享一句美妝實測心得..." placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { flex: 1 }]} />
                      <CandyButton tone="melon" label="發佈" style={{ paddingHorizontal: 18, justifyContent: 'center' }} onPress={() => {
                        if (postText.trim()) {
                          setPosts([{ id: Date.now().toString(), user: auth.logged ? auth.name : 'Heisei_Bunny', brand: 'REVIEW', name: '實測單品', rating: 5, text: postText, likes: 1, liked: true }, ...posts]);
                          setPostText('');
                        }
                      }} />
                    </View>
                    {posts.map(c => (
                      <PastelCard key={c.id} style={s.box}>
                        <View style={s.row}>
                          <Text style={s.title}>{c.user} / {c.brand}</Text>
                          <View style={s.creamPill}><Text style={{ color: HEISEI.colors.text, fontWeight: '800', fontSize: 11 }}>{c.rating}.0 分</Text></View>
                        </View>
                        <Text style={[s.sub, { marginTop: 6, lineHeight: 18 }]}>{c.text}</Text>
                        <Pressable onPress={() => setPosts(l => l.map(x => (x.id === c.id ? { ...x, liked: !x.liked, likes: x.liked ? x.likes - 1 : x.likes + 1 } : x)))} style={[s.statusPill, c.liked && { backgroundColor: HEISEI.colors.pink }, { alignSelf: 'flex-end', marginTop: 8 }]}>
                          <Text style={{ color: HEISEI.colors.text, fontSize: 11, fontWeight: '800' }}>{c.liked ? '已讚' : '讚'} {c.likes}</Text>
                        </Pressable>
                      </PastelCard>
                    ))}
                  </>
                )}
              </>
            )}

            {tab === 'profile' && (!auth.logged ? (
              <PastelCard style={{ padding: 20, marginTop: 4 }}>
                <View style={{ alignItems: 'center', marginBottom: 18 }}>
                  <View style={[s.badgeSquircle, { width: 64, height: 64, borderRadius: 22, backgroundColor: HEISEI.colors.yellow, marginBottom: 10 }]}>
                    <PastelIcon kind="starY" size={32} />
                  </View>
                  <Text style={{ fontSize: 20, fontWeight: '800', letterSpacing: 2, color: HEISEI.colors.text }}>NOVERDUE</Text>
                  <Text style={[s.sub, { marginTop: 4, textAlign: 'center' }]}>登入開啟雲端化妝櫃與 30 天到期自動寄信提醒</Text>
                </View>

                {auth.isReg && <TextInput value={auth.name} onChangeText={v => setAuth({ ...auth, name: v })} placeholder="顯示暱稱" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginBottom: 10 }]} />}
                <TextInput value={auth.email} onChangeText={v => setAuth({ ...auth, email: v })} placeholder="Gmail 信箱（接收到期提醒）" placeholderTextColor={HEISEI.colors.textMuted} keyboardType="email-address" autoCapitalize="none" style={[s.input, { marginBottom: 10 }]} />
                <TextInput value={auth.pass} onChangeText={v => setAuth({ ...auth, pass: v })} placeholder="密碼（至少 4 碼）" placeholderTextColor={HEISEI.colors.textMuted} secureTextEntry style={s.input} />
                <CandyButton tone="melon" label={auth.isReg ? '註冊並登入' : '登入帳號'} style={{ marginTop: 14 }} onPress={() => handleLogin()} />

                <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 16 }}>
                  <View style={{ flex: 1, height: 1.5, backgroundColor: HEISEI.colors.cream }} />
                  <Text style={[s.sub, { marginHorizontal: 12 }]}>快速登入</Text>
                  <View style={{ flex: 1, height: 1.5, backgroundColor: HEISEI.colors.cream }} />
                </View>

                <CandyButton tone="cream" label="透過 Apple 帳號繼續" style={{ marginBottom: 8 }} onPress={() => handleLogin('Apple')} />
                <CandyButton tone="pink" label="透過 Google 帳號繼續" onPress={() => handleLogin('Google')} />

                <Pressable onPress={() => setAuth({ ...auth, isReg: !auth.isReg })} style={{ marginTop: 18, alignItems: 'center' }}>
                  <Text style={s.sub}>
                    {auth.isReg ? '已經有帳號了？ ' : '還沒有帳號嗎？ '}
                    <Text style={{ color: HEISEI.colors.text, fontWeight: '800', textDecorationLine: 'underline' }}>{auth.isReg ? '立即登入' : '註冊新帳號'}</Text>
                  </Text>
                </Pressable>
              </PastelCard>
            ) : (
              <>
                <PastelCard tone="yellow" style={{ padding: 16, marginBottom: 14 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                    <View style={[s.badgeSquircle, { width: 60, height: 60, borderRadius: 20, backgroundColor: HEISEI.colors.cream }]}>
                      <Text style={{ color: HEISEI.colors.text, fontSize: 18, fontWeight: '800' }}>{auth.name.slice(0, 2).toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-around' }}>
                      {([[products.length, '單品'], [finished.length, '空瓶'], [unlocked, '徽章']] as [number, string][]).map(([n, l]) => (
                        <View key={l} style={{ alignItems: 'center' }}>
                          <Text style={{ color: HEISEI.colors.text, fontSize: 20, fontWeight: '800' }}>{n}</Text>
                          <Text style={s.sub}>{l}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                  <Text style={[s.title, { fontSize: 16, marginTop: 12 }]}>{auth.name}</Text>
                  <Text style={s.sub}>{auth.email} / Lv.{lv} {lvTitle}</Text>
                </PastelCard>

                <PastelCard style={s.box}>
                  <Pressable style={s.aiRow} onPress={() => syncBackend('/api/sync')}><Text style={s.txt}>立即同步化妝櫃至雲端</Text></Pressable>
                  <Pressable style={s.aiRow} onPress={() => syncBackend('/api/test-notify')}><Text style={[s.txt, { color: HEISEI.colors.text }]}>發送 30 天到期提醒測試信</Text></Pressable>
                  <Pressable style={s.aiRow} onPress={() => Share.share({ message: JSON.stringify({ email: auth.email, products, collections, categories }) })}><Text style={s.txt}>匯出備份 JSON</Text></Pressable>
                  <Pressable style={s.aiRow} onPress={() => setAuth({ ...auth, showApi: !auth.showApi })}><Text style={s.sub}>設定後端伺服器 IP（目前 {auth.api}）</Text></Pressable>
                  {auth.showApi && <TextInput value={auth.api} onChangeText={v => setAuth({ ...auth, api: v })} placeholder="http://192.168.1.100:3000" placeholderTextColor={HEISEI.colors.textMuted} autoCapitalize="none" style={[s.input, { marginTop: 8 }]} />}
                  <Pressable style={[s.aiRow, { borderBottomWidth: 0 }]} onPress={() => setAuth({ ...auth, logged: false })}>
                    <Text style={{ color: HEISEI.colors.danger, fontSize: 13, fontWeight: '800' }}>登出帳號</Text>
                  </Pressable>
                </PastelCard>
              </>
            ))}

            {tab === 'add' && (
              <PastelCard style={{ padding: 16 }}>
                <Pressable onPress={selectPhotoSource} style={s.viewfinder}>
                  {form.photo ? <Image source={{ uri: form.photo }} style={{ width: '100%', height: '100%' }} /> : (
                    <View style={{ alignItems: 'center' }}>
                      <Text style={{ fontSize: 22, color: HEISEI.colors.text, fontWeight: '800' }}>+</Text>
                      <Text style={[s.title, { marginTop: 4 }]}>加入商品照片</Text>
                      <Text style={s.sub}>保留商品原始色彩</Text>
                    </View>
                  )}
                </Pressable>

                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <CandyButton small tone="sky" label="相機拍照" style={{ flex: 1 }} onPress={() => capturePhoto('camera')} />
                  <CandyButton small tone="yellow" label="從相簿選擇" style={{ flex: 1 }} onPress={() => capturePhoto('library')} />
                </View>

                <TextInput value={form.brand} onChangeText={v => setForm({ ...form, brand: v })} placeholder="品牌（例如 CHANEL / NARS）" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginTop: 12 }]} />
                <TextInput value={form.name} onChangeText={v => setForm({ ...form, name: v })} placeholder="品名" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginTop: 10 }]} />
                <TextInput value={form.expiry} onChangeText={v => setForm({ ...form, expiry: v })} placeholder="有效期限 YYYY-MM-DD" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginTop: 10 }]} />
                <TextInput value={form.notes} onChangeText={v => setForm({ ...form, notes: v })} placeholder="備註" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginTop: 10 }]} />

                <ChipGroup label="品項分類" options={categories} value={form.category} onSelect={category => setForm({ ...form, category })} />
                <ChipGroup label="色彩調性" options={['暖色調', '冷色調']} value={form.tone} onSelect={tone => setForm({ ...form, tone })} />
                <ChipGroup label="收納分區" options={['A區', 'B區', 'C區']} value={form.zone} onSelect={zone => setForm({ ...form, zone })} />

                <CandyButton tone="melon" label="儲存商品" style={{ marginTop: 18 }} onPress={() => saveProduct(false)} />
              </PastelCard>
            )}
          </ScrollView>

          {/* 第二頁右下角懸浮圓形新增按鈕 */}
          {tab === 'products' && (
            <Pressable
              onPress={() => {
                setEditing(null);
                setForm({
                  ...blank(),
                  category: activeCat !== '全部' ? activeCat : categories[0] || '口紅'
                });
                setQuickAddOpen(true);
              }}
              style={({ pressed }) => [p2.fabAdd, pressed && { transform: [{ scale: 0.93 }] }]}
            >
              <Text style={p2.fabAddTxt}>+</Text>
            </Pressable>
          )}

          {/* 簡約線條圖標導覽列（無點點、無文字） */}
          <View style={s.navDockOuter}>
            <View style={s.navDockInner}>
              {(['dashboard', 'products', 'stats', 'records', 'profile'] as Exclude<Tab, 'add'>[]).map(id => {
                const active = tab === id;
                return (
                  <Pressable
                    key={id}
                    onPress={() => setTab(id)}
                    style={({ pressed }) => [s.navItem, active && s.navItemActive, pressed && { transform: [{ scale: 0.92 }] }]}
                  >
                    <NavGlyph id={id} active={active} />
                  </Pressable>
                );
              })}
            </View>
            <PixelStepFrame />
          </View>

          {/* 第二頁底部快速新增商品抽屜 */}
          <Modal visible={quickAddOpen} transparent animationType="slide" onRequestClose={() => setQuickAddOpen(false)}>
            <View style={s.overlay}>
              <View style={p2.quickSheet}>
                <View style={p2.grabber} />
                <View style={s.row}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <SparkleGlyph size={14} color={HEISEI.colors.text} />
                    <Text style={s.h1}>新增商品</Text>
                  </View>
                  <Pressable onPress={() => setQuickAddOpen(false)} style={om.closeBtn}>
                    <Text style={om.closeBtnTxt}>關閉</Text>
                  </Pressable>
                </View>

                <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                  <Pressable onPress={selectPhotoSource} style={p2.photoDrop}>
                    {form.photo ? (
                      <Image source={{ uri: form.photo }} style={{ width: '100%', height: '100%' }} />
                    ) : (
                      <View style={{ alignItems: 'center' }}>
                        <Text style={{ fontSize: 22, color: HEISEI.colors.text, fontWeight: '800' }}>+</Text>
                        <Text style={[s.sub, { marginTop: 4 }]}>上傳照片</Text>
                      </View>
                    )}
                  </Pressable>

                  <View style={{ flex: 1, gap: 8 }}>
                    <TextInput
                      value={form.brand}
                      onChangeText={v => setForm({ ...form, brand: v })}
                      placeholder="品牌（如 CHANEL）"
                      placeholderTextColor={HEISEI.colors.textMuted}
                      style={[s.input, { paddingVertical: 10 }]}
                    />
                    <TextInput
                      value={form.name}
                      onChangeText={v => setForm({ ...form, name: v })}
                      placeholder="商品名稱..."
                      placeholderTextColor={HEISEI.colors.textMuted}
                      style={[s.input, { paddingVertical: 10 }]}
                    />
                    <TextInput
                      value={form.expiry}
                      onChangeText={v => setForm({ ...form, expiry: v })}
                      placeholder="效期 YYYY-MM-DD（選填）"
                      placeholderTextColor={HEISEI.colors.textMuted}
                      style={[s.input, { paddingVertical: 10 }]}
                    />
                  </View>
                </View>

                <Text style={s.sec}>選擇分類</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
                  {categories.map(c => (
                    <Pressable key={c} onPress={() => setForm({ ...form, category: c })} style={[s.chip, form.category === c && s.chipOn]}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: HEISEI.colors.text }}>{c}</Text>
                    </Pressable>
                  ))}
                </ScrollView>

                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                  {(['A區', 'B區', 'C區'] as const).map(z => (
                    <Pressable key={z} onPress={() => setForm({ ...form, zone: z })} style={[s.chip, form.zone === z && s.chipOn]}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: HEISEI.colors.text }}>{z}</Text>
                    </Pressable>
                  ))}
                  {(['暖色調', '冷色調'] as const).map(t => (
                    <Pressable key={t} onPress={() => setForm({ ...form, tone: t })} style={[s.chip, form.tone === t && s.chipOn]}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: HEISEI.colors.text }}>{t}</Text>
                    </Pressable>
                  ))}
                </View>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
                  <Pressable onPress={() => setQuickAddOpen(false)} style={p2.btnCancel}>
                    <Text style={p2.btnCancelTxt}>取消</Text>
                  </Pressable>
                  <Pressable onPress={() => saveProduct(true)} style={p2.btnConfirm}>
                    <Text style={p2.btnConfirmTxt}>新增</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </Modal>

          {/* 新增分類彈窗 */}
          <Modal visible={addCatOpen} transparent animationType="fade" onRequestClose={() => setAddCatOpen(false)}>
            <View style={om.overlay}>
              <View style={om.selectCard}>
                <View style={om.selectHeader}>
                  <Text style={om.selectTitle}>新增商品分類</Text>
                  <Pressable onPress={() => setAddCatOpen(false)} style={om.closeBtn}>
                    <Text style={om.closeBtnTxt}>取消</Text>
                  </Pressable>
                </View>
                <TextInput
                  value={newCol}
                  onChangeText={setNewCol}
                  placeholder="輸入分類名稱（例如：香氛、防曬）"
                  placeholderTextColor={HEISEI.colors.textMuted}
                  style={[s.input, { marginBottom: 14 }]}
                />
                <CandyButton tone="melon" label="確認新增" onPress={handleAddCategory} />
              </View>
            </View>
          </Modal>

          <Modal visible={expiryModalOpen} transparent animationType="fade" onRequestClose={() => setExpiryModalOpen(false)}>
            <View style={om.overlay}>
              <View style={om.selectCard}>
                <View style={om.selectHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <PastelIcon kind="heart" size={16} />
                    <Text style={om.selectTitle}>30天內到期提醒 ({pending.length})</Text>
                  </View>
                  <Pressable onPress={() => setExpiryModalOpen(false)} style={om.closeBtn}>
                    <Text style={om.closeBtnTxt}>關閉</Text>
                  </Pressable>
                </View>

                <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
                  {pending.length ? pending.map(p => {
                    const left = days(p.expiry);
                    return (
                      <Pressable
                        key={p.id}
                        onPress={() => { setExpiryModalOpen(false); setDetail(p); }}
                        style={om.makeupCard}
                      >
                        {p.photo ? (
                          <Image source={{ uri: p.photo }} style={om.makeupPill} />
                        ) : (
                          <View style={[om.makeupPill, { backgroundColor: '#F6B4C8', alignItems: 'center', justifyContent: 'center' }]}>
                            <Text style={{ color: '#2E6273', fontWeight: '800', fontSize: 11 }}>{p.brand.slice(0, 2).toUpperCase()}</Text>
                          </View>
                        )}
                        <View style={{ flex: 1 }}>
                          <Text style={om.makeupCat}>{left < 0 ? `已過期 ${Math.abs(left)} 天` : `剩餘 ${left} 天到期`} / {p.zone}</Text>
                          <Text style={om.makeupName}>{p.brand} {p.name}</Text>
                          <View style={[om.makeupTex, { backgroundColor: '#FCE4EC' }]}>
                            <Text style={[om.makeupTexTxt, { color: '#DF7589' }]}>有效期限：{p.expiry}</Text>
                          </View>
                        </View>
                      </Pressable>
                    );
                  }) : (
                    <View style={om.emptyMakeup}>
                      <Text style={{ color: '#5D8D9C', fontSize: 12, fontWeight: '700', textAlign: 'center' }}>
                        目前無 30 天內即將過期的商品{'\n'}所有美妝單品都在最佳狀態
                      </Text>
                    </View>
                  )}
                </ScrollView>

                <Pressable onPress={() => setExpiryModalOpen(false)} style={[om.confirmBtn, { marginTop: 14 }]}>
                  <Text style={om.confirmBtnTxt}>我知道了</Text>
                </Pressable>
              </View>
            </View>
          </Modal>

          <Modal visible={!!detail} transparent animationType="slide" onRequestClose={() => setDetail(null)}>
            <View style={s.overlay}>
              <View style={s.sheet}>
                {detail && (
                  <>
                    <View style={s.row}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.brand}>{detail.brand} / {detail.zone}</Text>
                        <Text style={s.h1}>{detail.name}</Text>
                      </View>
                      <CandyButton small tone="pink" label="關閉" onPress={() => setDetail(null)} />
                    </View>
                    {!!detail.photo && (
                      <View style={[s.photoFrame, { width: '100%', height: 150, marginVertical: 10 }]}>
                        <Image source={{ uri: detail.photo }} style={{ width: '100%', height: '100%' }} />
                      </View>
                    )}
                    <View style={s.specGrid}>
                      {([['分類', detail.category], ['色調', detail.tone], ['效期', detail.expiry || '無期限'], ['狀態', detail.status === 'finished' ? '已空瓶' : '使用中']] as [string, string][]).map(([k, v]) => (
                        <View key={k} style={s.specItem}><Text style={s.sub}>{k}</Text><Text style={s.txt}>{v}</Text></View>
                      ))}
                    </View>
                    {!!detail.notes && <Text style={[s.sub, { marginTop: 8 }]}>備註：{detail.notes}</Text>}
                    <View style={s.wrap}>
                      <CandyButton small tone="sky" label="編輯" onPress={() => { setEditing(detail.id); setForm({ ...detail }); setDetail(null); setTab('add'); }} />
                      <CandyButton small tone="yellow" label="心得" onPress={() => { setReviewTarget(detail); setRating(detail.rating || 5); setReview(detail.review || ''); }} />
                      <CandyButton small tone="melon" label="空瓶 +30EXP" onPress={() => { setProducts(v => v.map(x => (x.id === detail.id ? { ...x, status: 'finished' } : x))); setDetail(null); }} />
                      <CandyButton small tone="pink" label="刪除" onPress={() => { setProducts(v => v.filter(x => x.id !== detail.id)); setDetail(null); }} />
                    </View>
                  </>
                )}
              </View>
            </View>
          </Modal>

          <Modal visible={!!reviewTarget} transparent animationType="fade" onRequestClose={() => setReviewTarget(null)}>
            <View style={s.overlay}>
              <View style={s.sheet}>
                <View style={s.row}>
                  <Text style={s.h1}>商品評分與心得</Text>
                  <CandyButton small tone="pink" label="關閉" onPress={() => setReviewTarget(null)} />
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginVertical: 14 }}>
                  {[1, 2, 3, 4, 5].map(n => (
                    <Pressable key={n} onPress={() => setRating(n)} style={[s.starSquircle, n <= rating && { backgroundColor: HEISEI.colors.yellow }]}>
                      <Text style={{ color: HEISEI.colors.text, fontWeight: '800', fontSize: 14 }}>{n}</Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput value={review} onChangeText={setReview} placeholder="寫下使用心得..." placeholderTextColor={HEISEI.colors.textMuted} style={s.input} />
                <CandyButton tone="melon" label="儲存心得" style={{ marginTop: 14 }} onPress={() => {
                  if (reviewTarget) { setProducts(v => v.map(p => (p.id === reviewTarget.id ? { ...p, rating, review } : p))); setReviewTarget(null); }
                }} />
              </View>
            </View>
          </Modal>
        </SafeAreaView>
      </View>
    </SafeAreaProvider>
  );
}

const p2 = StyleSheet.create({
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
  searchInput: {
    flex: 1,
    color: HEISEI.colors.text,
    fontSize: 13,
    fontWeight: '700',
    padding: 0
  },
  statusRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14
  },
  statusChip: {
    paddingVertical: 7,
    paddingHorizontal: 15,
    borderRadius: HEISEI.radius.pill,
    backgroundColor: HEISEI.colors.glass,
    borderWidth: 2,
    borderColor: HEISEI.colors.border
  },
  statusChipActive: {
    backgroundColor: HEISEI.colors.ink,
    borderColor: HEISEI.colors.ink
  },
  statusChipTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: HEISEI.colors.text
  },
  statusChipTxtActive: {
    color: HEISEI.colors.cream
  },
  secHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  secTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  secTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: HEISEI.colors.text
  },
  addCatPill: {
    backgroundColor: HEISEI.colors.yellow,
    borderRadius: HEISEI.radius.pill,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    paddingVertical: 4,
    paddingHorizontal: 11,
    ...HEISEI.shadow
  },
  addCatTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: HEISEI.colors.text
  },
  viewAllTxt: {
    fontSize: 12,
    fontWeight: '700',
    color: HEISEI.colors.textMuted
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 16
  },
  catOuter: {
    width: '31.6%',
    position: 'relative'
  },
  catFill: {
    margin: PX,
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4
  },
  catName: {
    fontSize: 12,
    fontWeight: '800',
    color: HEISEI.colors.text
  },
  catNameActive: {
    color: HEISEI.colors.ink
  },
  catCount: {
    fontSize: 10,
    fontWeight: '700',
    color: HEISEI.colors.textMuted
  },
  catCountActive: {
    color: HEISEI.colors.text
  },
  prodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10
  },
  prodCard: {
    width: '48.2%',
    backgroundColor: 'rgba(255, 253, 247, 0.88)',
    borderRadius: 18,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    padding: 8,
    ...HEISEI.shadow
  },
  prodImgBox: {
    width: '100%',
    height: 112,
    borderRadius: 13,
    backgroundColor: '#F1F8FA',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 8,
    position: 'relative'
  },
  prodImg: {
    width: '100%',
    height: '100%'
  },
  prodImgPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  prodInitial: {
    fontSize: 16,
    fontWeight: '800',
    color: HEISEI.colors.text
  },
  favCircle: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 253, 247, 0.94)',
    borderWidth: 1.5,
    borderColor: HEISEI.colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  prodBrand: {
    fontSize: 10,
    fontWeight: '800',
    color: HEISEI.colors.textMuted
  },
  prodName: {
    fontSize: 13,
    fontWeight: '800',
    color: HEISEI.colors.text,
    marginTop: 2,
    marginBottom: 7
  },
  prodFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 'auto'
  },
  prodZone: {
    fontSize: 11,
    fontWeight: '800',
    color: HEISEI.colors.text
  },
  prodStatusBadge: {
    backgroundColor: '#E6F5F8',
    borderRadius: HEISEI.radius.pill,
    paddingVertical: 3,
    paddingHorizontal: 8
  },
  prodStatusTxt: {
    fontSize: 10,
    fontWeight: '800',
    color: HEISEI.colors.text
  },
  fabAdd: {
    position: 'absolute',
    right: 20,
    bottom: 84,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: HEISEI.colors.ink,
    borderWidth: 2.5,
    borderColor: HEISEI.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...HEISEI.shadow
  },
  fabAddTxt: {
    color: HEISEI.colors.cream,
    fontSize: 26,
    fontWeight: '600',
    lineHeight: 28
  },
  quickSheet: {
    backgroundColor: HEISEI.colors.cream,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 2.5,
    borderColor: HEISEI.colors.border,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 26
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D2E4E9',
    alignSelf: 'center',
    marginBottom: 10
  },
  photoDrop: {
    width: 110,
    height: 126,
    borderRadius: 18,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#B5D5DE',
    backgroundColor: '#F4FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden'
  },
  btnCancel: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: HEISEI.radius.pill,
    borderWidth: 2,
    borderColor: '#CBDCE2',
    backgroundColor: HEISEI.colors.cream,
    alignItems: 'center'
  },
  btnCancelTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: HEISEI.colors.text
  },
  btnConfirm: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: HEISEI.radius.pill,
    backgroundColor: HEISEI.colors.ink,
    alignItems: 'center'
  },
  btnConfirmTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: HEISEI.colors.cream
  }
});

const ds = StyleSheet.create({
  cardOuter: { position: 'relative' },
  cardFill: { margin: PX, borderRadius: 6 },
  candyBtn: { borderRadius: HEISEI.radius.pill, borderWidth: 2, borderColor: HEISEI.colors.border, paddingVertical: 13, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', ...HEISEI.shadow },
  candyBtnSmall: { paddingVertical: 7, paddingHorizontal: 13 },
  candyBtnText: { fontSize: 13, fontWeight: '800', color: HEISEI.colors.text }
});

const om = StyleSheet.create({
  eggBtn: { alignSelf: 'center', alignItems: 'center', gap: 10, padding: 8 },
  eggVisual: { width: 112, height: 120, alignItems: 'center', justifyContent: 'center', ...HEISEI.shadow },
  yolkOval: { position: 'absolute', top: 43, width: 58, height: 34, borderRadius: 29, backgroundColor: '#FFF3B0', alignItems: 'center', justifyContent: 'center' },
  eggTopWrap: { alignItems: 'center', zIndex: 3, marginBottom: -4 },
  eggTopShell: { width: 72, height: 42, backgroundColor: '#FFFDF7', borderTopLeftRadius: 38, borderTopRightRadius: 38, borderWidth: 3, borderBottomWidth: 0, borderColor: '#F6AE72', overflow: 'hidden' },
  eggBotWrap: { alignItems: 'center', zIndex: 2 },
  eggBotShell: { width: 76, height: 48, backgroundColor: '#FFFDF7', borderBottomLeftRadius: 40, borderBottomRightRadius: 40, borderWidth: 3, borderTopWidth: 0, borderColor: '#F6AE72', overflow: 'hidden' },
  zigRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  toothDown: { width: 13, height: 9, backgroundColor: '#FFFDF7', borderBottomWidth: 2.5, borderRightWidth: 2.5, borderColor: '#F6AE72', transform: [{ rotate: '45deg' }], marginTop: -5 },
  toothUp: { width: 13, height: 9, backgroundColor: '#FFFDF7', borderTopWidth: 2.5, borderLeftWidth: 2.5, borderColor: '#F6AE72', transform: [{ rotate: '45deg' }] },
  shellSpot: { position: 'absolute', borderRadius: 6 },
  eggBtnLabel: { backgroundColor: '#FDE5D0', borderWidth: 2, borderColor: '#FFF', paddingVertical: 5, paddingHorizontal: 16, borderRadius: 16, ...HEISEI.shadow },
  eggBtnLabelTxt: { fontSize: 14, fontWeight: '800', color: '#C77434', letterSpacing: 1 },

  overlay: { flex: 1, backgroundColor: 'rgba(84, 142, 154, 0.55)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  selectCard: { width: '100%', maxWidth: 375, backgroundColor: '#FFFDF7', borderRadius: 30, borderWidth: 3, borderColor: '#FFF', padding: 24, ...HEISEI.shadow },
  selectHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  selectTitle: { fontSize: 17, fontWeight: '800', color: '#5496A4' },
  closeBtn: { backgroundColor: '#E6F5F8', borderRadius: 12, paddingVertical: 5, paddingHorizontal: 10 },
  closeBtnTxt: { fontSize: 12, fontWeight: '700', color: '#7C8D96' },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: '#4B5B63', marginBottom: 10 },
  chipGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 18 },
  chip: { width: '48%', backgroundColor: '#F1F8FA', borderWidth: 2, borderColor: 'transparent', borderRadius: 16, paddingVertical: 11, paddingHorizontal: 12, alignItems: 'center' },
  chipActive: { backgroundColor: '#FDE5D0', borderColor: '#F6AE72' },
  chipTxt: { fontSize: 13, fontWeight: '700', color: '#4B5B63' },
  chipTxtActive: { color: '#C77434' },
  confirmBtn: { width: '100%', backgroundColor: '#F6AE72', borderWidth: 2.5, borderColor: '#FFF', borderRadius: 22, padding: 14, alignItems: 'center', ...HEISEI.shadow },
  confirmBtnTxt: { color: '#FFF', fontSize: 15, fontWeight: '700' },

  boxWrapper: { width: 120, height: 210, alignItems: 'center', justifyContent: 'flex-end' },
  woodenStick: { position: 'absolute', top: 32, width: 18, height: 112, backgroundColor: '#FFF9EB', borderWidth: 2, borderColor: '#F0C68E', borderTopLeftRadius: 8, borderTopRightRadius: 8, alignItems: 'center', paddingTop: 10 },
  stickTxt: { fontSize: 10, fontWeight: '700', color: '#E07A8C', lineHeight: 13, textAlign: 'center' },
  cylinder: { width: 90, height: 168, backgroundColor: '#F7C794', borderRadius: 22, borderWidth: 3, borderColor: '#FFF', zIndex: 2, alignItems: 'center', justifyContent: 'center', ...HEISEI.shadow },
  cylinderTop: { position: 'absolute', top: -6, width: 72, height: 11, backgroundColor: '#C98249', borderRadius: 99, borderWidth: 2, borderColor: '#FFF' },
  cylinderLabel: { backgroundColor: '#FFFDF7', borderWidth: 2, borderColor: '#F2A2B4', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 8 },
  cylinderTxt: { fontWeight: '700', fontSize: 15, color: '#DF7589', lineHeight: 20, textAlign: 'center' },
  shakerHint: { backgroundColor: 'rgba(123, 194, 206, 0.88)', borderWidth: 2, borderColor: '#FFF', paddingVertical: 6, paddingHorizontal: 18, borderRadius: 20, marginTop: 22 },
  shakerHintTxt: { color: '#FFF', fontSize: 14, fontWeight: '700' },

  paperOuter: { width: '100%', maxWidth: 365, maxHeight: '90%', backgroundColor: '#FFFDF7', borderRadius: 28, borderWidth: 3, borderColor: '#FFF', padding: 8, ...HEISEI.shadow },
  paperInner: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#BCE0E6', borderRadius: 22, paddingVertical: 18, paddingHorizontal: 16, backgroundColor: 'rgba(255, 255, 255, 0.78)' },
  paperHeader: { alignItems: 'center', borderBottomWidth: 2, borderStyle: 'dashed', borderColor: '#D3ECEF', paddingBottom: 12, marginBottom: 14 },
  paperSub: { fontSize: 11, color: '#6BB4C1', letterSpacing: 2, fontWeight: '700' },
  paperLuck: { fontSize: 28, fontWeight: '700', color: '#E3788B', marginVertical: 4, letterSpacing: 4 },
  paperTag: { backgroundColor: '#E9F7EC', borderWidth: 1.5, borderColor: '#BEE5B3', paddingVertical: 3, paddingHorizontal: 12, borderRadius: 14 },
  paperTagTxt: { color: '#5D9C4B', fontSize: 11, fontWeight: '700' },
  poemBox: { backgroundColor: '#FFF7EB', paddingVertical: 10, paddingHorizontal: 12, borderRadius: 16, marginBottom: 16, borderWidth: 1.5, borderColor: '#FBE0BD' },
  poemTxt: { fontSize: 13, textAlign: 'center', lineHeight: 20, color: '#4B5B63' },

  blockTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  blockDot: { width: 8, height: 8, backgroundColor: '#9ED670', borderRadius: 4 },
  blockTitle: { fontSize: 14, fontWeight: '700', color: '#5496A4' },
  paletteRow: { flexDirection: 'row', gap: 10, backgroundColor: '#FFF', borderWidth: 2, borderColor: '#E3F3F6', paddingVertical: 12, paddingHorizontal: 10, borderRadius: 18 },
  swatchItem: { flex: 1, alignItems: 'center' },
  swatchCircle: { width: 36, height: 36, borderRadius: 18, borderWidth: 2.5, borderColor: '#FFF', marginBottom: 6, ...HEISEI.shadow },
  swatchName: { fontSize: 11, fontWeight: '700', color: '#4B5B63', textAlign: 'center' },
  swatchRole: { fontSize: 10, color: '#7C8D96' },
  outfitTip: { backgroundColor: '#F4FAFB', paddingVertical: 9, paddingHorizontal: 12, borderRadius: 14, marginTop: 8 },
  outfitTipTxt: { fontSize: 12, lineHeight: 18, color: '#4B5B63' },

  makeupCard: { backgroundColor: '#FFF', borderWidth: 2, borderColor: '#FCE4EC', borderRadius: 18, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
  makeupPill: { width: 38, height: 38, borderRadius: 14, borderWidth: 2, borderColor: '#FFF', ...HEISEI.shadow },
  makeupCat: { fontSize: 10, color: '#DF7589', fontWeight: '700' },
  makeupName: { fontSize: 13, fontWeight: '700', color: '#4B5B63', marginVertical: 2 },
  makeupTex: { backgroundColor: '#EEF8EA', paddingVertical: 2, paddingHorizontal: 8, borderRadius: 8, alignSelf: 'flex-start' },
  makeupTexTxt: { fontSize: 11, color: '#6B8E5E', fontWeight: '700' },
  emptyMakeup: { backgroundColor: '#F4FAFB', borderWidth: 2, borderStyle: 'dashed', borderColor: '#BCE0E6', borderRadius: 18, padding: 14 },

  paperActions: { flexDirection: 'row', gap: 8, marginTop: 16 },
  btnSub: { flex: 1, padding: 11, borderRadius: 16, borderWidth: 2, borderColor: '#FFF', backgroundColor: '#E4F3F6', alignItems: 'center' },
  btnSubTxt: { fontSize: 13, fontWeight: '700', color: '#5496A4' },
  btnMain: { flex: 1, padding: 11, borderRadius: 16, borderWidth: 2, borderColor: '#FFF', backgroundColor: '#F6AE72', alignItems: 'center' },
  btnMainTxt: { fontSize: 13, fontWeight: '700', color: '#FFF' }
});

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: HEISEI.colors.bg },
  headerOuter: { marginHorizontal: 14, marginTop: 6, height: 56, position: 'relative', ...HEISEI.shadow },
  headerInner: { flex: 1, margin: PX, paddingHorizontal: 14, borderRadius: 6, backgroundColor: HEISEI.colors.glassBlue, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { fontSize: 10, letterSpacing: 1.5, color: HEISEI.colors.textMuted, fontWeight: '800' },
  headerTitle: { fontSize: 17, color: HEISEI.colors.text, fontWeight: '800' },
  plusBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: HEISEI.colors.yellow, borderWidth: 2, borderColor: HEISEI.colors.border, alignItems: 'center', justifyContent: 'center' },
  h1: { fontSize: 20, color: HEISEI.colors.text, fontWeight: '800' },
  title: { fontSize: 14, color: HEISEI.colors.text, fontWeight: '800' },
  txt: { fontSize: 13, color: HEISEI.colors.text, fontWeight: '700' },
  sub: { fontSize: 11, color: HEISEI.colors.textMuted, fontWeight: '600' },
  muted: { fontSize: 12, color: HEISEI.colors.textMuted, fontWeight: '600' },
  tamaWrap: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, marginBottom: 14 },
  tamaShell: { width: 72, height: 82, borderRadius: 34, backgroundColor: HEISEI.colors.pink, borderWidth: 2.5, borderColor: HEISEI.colors.border, alignItems: 'center', justifyContent: 'center', padding: 6, ...HEISEI.shadow },
  tamaScreen: { width: 48, height: 44, borderRadius: 14, backgroundColor: '#F3FCFA', borderWidth: 2, borderColor: HEISEI.colors.border, alignItems: 'center', justifyContent: 'center' },
  bunnyEar: { width: 5, height: 11, borderRadius: 3, backgroundColor: HEISEI.colors.peach, borderWidth: 1, borderColor: HEISEI.colors.text },
  bunnyFace: { width: 22, height: 16, borderRadius: 9, backgroundColor: HEISEI.colors.peach, borderWidth: 1, borderColor: HEISEI.colors.text, alignItems: 'center', marginTop: -2 },
  bunnyEye: { width: 2.5, height: 2.5, borderRadius: 2, backgroundColor: HEISEI.colors.text },
  bunnyNose: { width: 3, height: 2, borderRadius: 1, backgroundColor: HEISEI.colors.danger, marginTop: 1 },
  tamaBtnDot: { width: 7, height: 7, borderRadius: 4, borderWidth: 1, borderColor: HEISEI.colors.border },
  creamPill: { backgroundColor: HEISEI.colors.cream, borderWidth: 1.5, borderColor: HEISEI.colors.border, borderRadius: HEISEI.radius.pill, paddingHorizontal: 9, paddingVertical: 3 },
  barTrack: { height: 11, backgroundColor: HEISEI.colors.cream, borderRadius: HEISEI.radius.pill, borderWidth: 2, borderColor: HEISEI.colors.border, overflow: 'hidden', marginTop: 7 },
  barFill: { height: '100%', backgroundColor: HEISEI.colors.melon, borderRadius: HEISEI.radius.pill },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  statBox: { width: '48%', padding: 15 },
  num: { fontSize: 26, color: HEISEI.colors.text, fontWeight: '800', marginTop: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 4 },
  sec: { fontSize: 12, color: HEISEI.colors.text, marginTop: 8, marginBottom: 8, fontWeight: '800' },
  box: { padding: 14, marginBottom: 12 },
  aiRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 11, borderBottomWidth: 1.5, borderColor: 'rgba(255, 253, 247, 0.8)' },
  seg: { flexDirection: 'row', backgroundColor: 'rgba(255, 253, 247, 0.65)', borderRadius: HEISEI.radius.pill, borderWidth: 2, borderColor: HEISEI.colors.border, padding: 4, marginBottom: 12 },
  segBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: HEISEI.radius.pill },
  segOn: { backgroundColor: HEISEI.colors.yellow, borderWidth: 1.5, borderColor: HEISEI.colors.border },
  badgeCard: { width: '48%', padding: 13 },
  badgeSquircle: { width: 40, height: 40, borderRadius: 15, borderWidth: 2, borderColor: HEISEI.colors.border, alignItems: 'center', justifyContent: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 11 },
  photoFrame: { width: 52, height: 52, borderRadius: 16, padding: 3, backgroundColor: HEISEI.colors.cream, borderWidth: 2, borderColor: HEISEI.colors.border, overflow: 'hidden' },
  thumb: { width: '100%', height: '100%', borderRadius: 12 },
  center: { backgroundColor: HEISEI.colors.melon, alignItems: 'center', justifyContent: 'center' },
  statusPill: { borderRadius: HEISEI.radius.pill, backgroundColor: HEISEI.colors.cream, borderWidth: 1.5, borderColor: HEISEI.colors.border, paddingHorizontal: 10, paddingVertical: 4 },
  chip: { borderRadius: HEISEI.radius.pill, backgroundColor: HEISEI.colors.glass, borderWidth: 2, borderColor: HEISEI.colors.border, paddingVertical: 7, paddingHorizontal: 14, marginRight: 8, marginTop: 4 },
  chipOn: { backgroundColor: HEISEI.colors.melon },
  reviewStrip: { backgroundColor: 'rgba(248, 234, 150, 0.65)', borderWidth: 2, borderColor: HEISEI.colors.border, borderRadius: HEISEI.radius.lg, paddingVertical: 9, paddingHorizontal: 14, marginTop: -4 },
  input: { backgroundColor: HEISEI.colors.glass, borderWidth: 2, borderColor: HEISEI.colors.border, borderRadius: HEISEI.radius.lg, padding: 12, color: HEISEI.colors.text, fontSize: 13, fontWeight: '700' },
  viewfinder: { height: 132, borderRadius: HEISEI.radius.xl, backgroundColor: 'rgba(255, 253, 247, 0.85)', borderWidth: 2, borderColor: HEISEI.colors.border, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  specGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  specItem: { width: '48%', backgroundColor: HEISEI.colors.glass, borderRadius: HEISEI.radius.lg, borderWidth: 2, borderColor: HEISEI.colors.border, padding: 10 },
  starSquircle: { width: 44, height: 44, borderRadius: 16, backgroundColor: HEISEI.colors.glass, borderWidth: 2, borderColor: HEISEI.colors.border, alignItems: 'center', justifyContent: 'center' },
  navDockOuter: { marginHorizontal: 18, marginBottom: 10, height: 62, position: 'relative' },
  navDockInner: { flex: 1, margin: PX, borderRadius: 6, backgroundColor: HEISEI.colors.dock, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 10 },
  navItem: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  navItemActive: { backgroundColor: 'rgba(255, 253, 247, 0.88)', transform: [{ translateY: -2 }] },
  overlay: { flex: 1, backgroundColor: 'rgba(46, 98, 115, 0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: HEISEI.colors.bgSoft, borderTopLeftRadius: 30, borderTopRightRadius: 30, borderTopWidth: 2.5, borderColor: HEISEI.colors.border, padding: 22 }
});