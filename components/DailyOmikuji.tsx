import React, { useEffect, useRef, useState } from 'react';

import {
  Animated,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Stop
} from 'react-native-svg';

import { HEISEI, Product, TempKey } from '../theme';
import { OraclePaperModal } from './HeiseiUI';

// ==============================
// 1. 場合設定
// ==============================

type OccasionKey = 'work' | 'date' | 'hangout' | 'chill';

const OCCASIONS: {
  val: OccasionKey;
  label: string;
}[] = [
  { val: 'work', label: '上班通勤' },
  { val: 'date', label: '浪漫約會' },
  { val: 'hangout', label: '朋友出遊' },
  { val: 'chill', label: '慵懶宅家' }
];

// ==============================
// 2. 溫度設定
// ==============================

const TEMPS: {
  val: TempKey;
  label: string;
  preferTone: '暖色調' | '冷色調';
}[] = [
  { val: 'cold', label: '15度以下', preferTone: '暖色調' },
  { val: 'cool', label: '16 - 22度', preferTone: '暖色調' },
  { val: 'warm', label: '23 - 28度', preferTone: '冷色調' },
  { val: 'hot', label: '29度以上', preferTone: '冷色調' }
];

// ==============================
// 3. 配色資料型別
// ==============================

type Outfit = {
  palette: {
    name: string;
    hex: string;
    role: string;
  }[];
  tip: string;
};

// ==============================
// 4. 16 組場合 × 氣溫配色資料庫
// ==============================

const OUTFITS: Record<
  OccasionKey,
  Record<TempKey, Outfit>
> = {
  work: {
    cold: {
      palette: [
        { name: '美拉德焦糖棕', hex: '#9C6B43', role: '主色調' },
        { name: '燕麥暖奶白', hex: '#F5ECE2', role: '內搭襯色' },
        { name: '復古酒紅', hex: '#803F4B', role: '配件點綴' }
      ],
      tip: '寒冷天氣適合沉穩的大地色系，以焦糖棕搭配燕麥白，加入酒紅色細節，展現成熟俐落的通勤氣質。'
    },
    cool: {
      palette: [
        { name: '霧感灰藍', hex: '#8299AA', role: '主色調' },
        { name: '珍珠米白', hex: '#F5F0E7', role: '下身平衡' },
        { name: '奶茶棕', hex: '#B69A80', role: '配件點綴' }
      ],
      tip: '微涼天氣適合柔和的中性色，以灰藍搭配米白，再用奶茶棕增添層次，呈現知性又不失溫柔的感覺。'
    },
    warm: {
      palette: [
        { name: '鼠尾草綠', hex: '#A4B9A0', role: '主色調' },
        { name: '奶油亞麻白', hex: '#FAF4E8', role: '下身平衡' },
        { name: '淺灰褐', hex: '#B8AA9B', role: '配件點綴' }
      ],
      tip: '溫暖天氣適合清爽柔和的配色，鼠尾草綠搭配亞麻白，帶出乾淨、自然又有質感的上班風格。'
    },
    hot: {
      palette: [
        { name: '冰川灰藍', hex: '#A9C8D6', role: '主色調' },
        { name: '純淨雲朵白', hex: '#FFFFFF', role: '下身平衡' },
        { name: '淡銀灰', hex: '#D5DDE0', role: '配件點綴' }
      ],
      tip: '炎熱天氣適合輕盈的冷色系，利用灰藍與白色營造清爽感，搭配銀灰色細節，讓通勤造型更加俐落。'
    }
  },
  date: {
    cold: {
      palette: [
        { name: '莓果酒紅', hex: '#934B59', role: '主色調' },
        { name: '暖奶茶色', hex: '#D6BCA6', role: '內搭襯色' },
        { name: '香檳米白', hex: '#F3E8D8', role: '配件點綴' }
      ],
      tip: '寒冷天氣適合濃郁又溫暖的浪漫色系，以莓果酒紅營造氣質，再用奶茶色和香檳白柔化整體氛圍。'
    },
    cool: {
      palette: [
        { name: '溫柔霧霾粉', hex: '#E5B8C2', role: '主色調' },
        { name: '靜謐海鹽灰', hex: '#B8C2C7', role: '下身平衡' },
        { name: '珍珠米白', hex: '#FFFDF7', role: '配件點綴' }
      ],
      tip: '微涼天氣適合柔和的粉色系，霧霾粉搭配海鹽灰，呈現溫柔又不過於甜膩的約會氣質。'
    },
    warm: {
      palette: [
        { name: '粉玫瑰', hex: '#E8BFC1', role: '主色調' },
        { name: '奶油白', hex: '#F1DFD0', role: '下身平衡' },
        { name: '淡豆沙', hex: '#C99A9A', role: '配件點綴' }
      ],
      tip: '舒適的氣溫適合柔美的粉彩色，以粉玫瑰搭配奶油白，再用淡豆沙增加細節，營造溫柔浪漫的氛圍。'
    },
    hot: {
      palette: [
        { name: '淺珊瑚粉', hex: '#F2D9D5', role: '主色調' },
        { name: '香草白', hex: '#F6EBDD', role: '下身平衡' },
        { name: '淡藕紫', hex: '#D9C1C5', role: '配件點綴' }
      ],
      tip: '炎熱天氣適合輕透的粉彩色，淺珊瑚粉搭配香草白，加入淡藕紫點綴，讓約會造型清新又甜美。'
    }
  },
  hangout: {
    cold: {
      palette: [
        { name: '楓糖橘棕', hex: '#BD7954', role: '主色調' },
        { name: '奶油燕麥', hex: '#F0E5D5', role: '下身平衡' },
        { name: '森林墨綠', hex: '#506C5B', role: '配件點綴' }
      ],
      tip: '寒冷天氣適合有活力的暖色搭配，以楓糖橘棕帶出熱情，再用燕麥色和森林綠平衡，適合輕鬆出遊。'
    },
    cool: {
      palette: [
        { name: '牛仔霧藍', hex: '#8DAFC2', role: '主色調' },
        { name: '奶油黃', hex: '#F2E2A9', role: '下身平衡' },
        { name: '淺卡其', hex: '#C5B49B', role: '配件點綴' }
      ],
      tip: '微涼天氣適合輕快的藍黃色系，霧藍搭配奶油黃，增添青春活力，又不會顯得過於鮮豔。'
    },
    warm: {
      palette: [
        { name: '幸運草薄荷綠', hex: '#A5D696', role: '主色調' },
        { name: '奶油亞麻白', hex: '#FAF4E8', role: '下身平衡' },
        { name: '淺木蜜桃駝', hex: '#DFBD99', role: '配件點綴' }
      ],
      tip: '溫暖天氣適合清新自然的色彩，薄荷綠搭配奶油白，再加入蜜桃駝色，讓出遊造型顯得輕鬆有朝氣。'
    },
    hot: {
      palette: [
        { name: '蘇打薄荷藍', hex: '#8CCCE0', role: '主色調' },
        { name: '純淨雲朵白', hex: '#FFFFFF', role: '下身平衡' },
        { name: '檸檬奶黃', hex: '#F3E7A5', role: '配件點綴' }
      ],
      tip: '炎熱天氣適合明亮清透的顏色，以薄荷藍與雲朵白為主，再用檸檬奶黃增添活力，非常適合夏日出遊。'
    }
  },
  chill: {
    cold: {
      palette: [
        { name: '可可奶茶棕', hex: '#987B6B', role: '主色調' },
        { name: '燕麥奶白', hex: '#F2E8DB', role: '下身平衡' },
        { name: '灰調藕紫', hex: '#B7A1AC', role: '配件點綴' }
      ],
      tip: '寒冷天氣適合溫暖柔軟的色系，可可棕搭配燕麥白，再以藕紫點綴，營造舒適放鬆的居家氛圍。'
    },
    cool: {
      palette: [
        { name: '奶霜灰紫', hex: '#C3B8CE', role: '主色調' },
        { name: '柔霧米白', hex: '#F5F0E9', role: '下身平衡' },
        { name: '灰粉棕', hex: '#B99FA0', role: '配件點綴' }
      ],
      tip: '微涼天氣適合低飽和的柔和色彩，灰紫搭配米白，帶來安靜、溫柔又舒服的居家感。'
    },
    warm: {
      palette: [
        { name: '奶油杏黃', hex: '#EBD6A8', role: '主色調' },
        { name: '柔霧白', hex: '#FAF7F0', role: '下身平衡' },
        { name: '淺燕麥灰', hex: '#C9C0B3', role: '配件點綴' }
      ],
      tip: '舒適的氣溫適合溫柔明亮的配色，奶油杏黃搭配柔霧白，讓日常居家時光也充滿療癒感。'
    },
    hot: {
      palette: [
        { name: '冰沙薄荷綠', hex: '#B8DCD0', role: '主色調' },
        { name: '雲朵白', hex: '#FFFFFF', role: '下身平衡' },
        { name: '淡水藍', hex: '#B9D8E5', role: '配件點綴' }
      ],
      tip: '炎熱天氣適合清涼淡雅的色彩，薄荷綠搭配雲朵白，再以淡水藍點綴，讓整體感覺更加輕盈自在。'
    }
  }
};

// ==============================
// 5. 籤詩資料
// ==============================

const LUCKS = [
  {
    luck: '大吉',
    poem: '好運如同蘇打汽水裡的氣泡般湧現，今天的色彩搭配將為你帶來滿滿好人緣。'
  },
  {
    luck: '中吉',
    poem: '溫柔而輕快的步調，細節裡的粉彩質感會讓身邊的人忍不住多看你一眼。'
  },
  {
    luck: '吉',
    poem: '恰到好處的鬆弛感，順著今天的直覺出門，所有小事都會順利展開。'
  }
];

const STICK_NUMS = [
  '第壹番',
  '第柒番',
  '第拾參番',
  '第貳拾壹番'
];

// ==============================
// 6. 靈籤主元件
// ==============================

export const DailyOmikuji = ({
  cosmetics,
  onOpenProduct,
  onGoAdd
}: {
  cosmetics: Product[];
  onOpenProduct: (p: Product) => void;
  onGoAdd: () => void;
}) => {
  const [stage, setStage] = useState<'closed' | 'select' | 'shake' | 'paper'>('closed');
  const [occ, setOcc] = useState<OccasionKey>('work');
  const [temp, setTemp] = useState<TempKey>('cool');
  const [stickNum, setStickNum] = useState('第壹番');
  const [result, setResult] = useState<{
    luck: string;
    poem: string;
    contextTag: string;
    outfit: Outfit;
    makeup: Product[];
  } | null>(null);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearAllTimers = () => {
    timersRef.current.forEach(t => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const lidAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const stickAnim = useRef(new Animated.Value(0)).current;

  const eggSize = 132;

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

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 0.94, useNativeDriver: true }),
      Animated.spring(lidAnim, { toValue: 1, friction: 5, tension: 45, useNativeDriver: true }),
      Animated.timing(glowAnim, { toValue: 1, duration: 280, useNativeDriver: true })
    ]).start();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, friction: 4, useNativeDriver: true }),
      Animated.spring(lidAnim, { toValue: 0, friction: 6, useNativeDriver: true }),
      Animated.timing(glowAnim, { toValue: 0, duration: 250, useNativeDriver: true })
    ]).start();
  };

  const handleDraw = () => {
    clearAllTimers();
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

    const t1 = setTimeout(() => {
      setStickNum(STICK_NUMS[Math.floor(Math.random() * STICK_NUMS.length)]);
    }, 1050);

    const t2 = setTimeout(() => {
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
        outfit: OUTFITS[occ][temp],
        makeup: picked
      });
      setStage('paper');
    }, 1850);

    timersRef.current = [t1, t2];
  };

  const lidRotate = lidAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-14deg'] });
  const lidY = lidAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -18] });
  const sparkTranslateY = glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -14] });
  const boxRotate = shakeAnim.interpolate({ inputRange: [-1, 1], outputRange: ['-12deg', '12deg'] });
  const boxY = shakeAnim.interpolate({ inputRange: [-1, 0, 1], outputRange: [-10, 0, 2] });

  return (
    <>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={() => setStage('select')}
        style={om.eggBtn}
      >
        <Animated.View
          style={[
            om.eggVisual,
            { width: eggSize, height: eggSize, transform: [{ scale: scaleAnim }] }
          ]}
        >
          <Svg width={eggSize} height={eggSize} viewBox="0 0 200 200" style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="omEggGradBottom" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#FFFBF5" />
                <Stop offset="100%" stopColor="#F3E6D3" />
              </LinearGradient>
              <LinearGradient id="omCloudGradBottom" x1="0%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                <Stop offset="100%" stopColor="#E4D2BA" stopOpacity="0.85" />
              </LinearGradient>
              <ClipPath id="omBottomEggClip">
                <Path d="M 50 112 L 85 102 L 98 111 L 110 105 L 124 112 L 150 104 C 150 144, 128 168, 100 168 C 72 168, 50 144, 50 112 Z" />
              </ClipPath>
            </Defs>

            <Path
              d="M 102 10 C 154 9, 191 49, 190 101 C 189 152, 150 191, 99 190 C 48 189, 10 151, 11 98 C 12 47, 50 11, 102 10 Z"
              fill="#FFFDF8"
              stroke="#8B6F4E"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            <G>
              <Path
                d="M 50 112 L 85 102 L 98 111 L 110 105 L 124 112 L 150 104 C 150 144, 128 168, 100 168 C 72 168, 50 144, 50 112 Z"
                fill="url(#omEggGradBottom)"
              />
              <G clipPath="url(#omBottomEggClip)">
                <Path
                  d="M 46 138 C 46 126, 58 120, 68 124 C 72 114, 88 114, 93 125 C 102 123, 110 130, 109 138 Z"
                  fill="url(#omCloudGradBottom)"
                  stroke="#C5AE91"
                  strokeWidth="1.5"
                />
                <Circle cx="76" cy="148" r="3.5" fill="#B59876" opacity="0.8" />
                <Circle cx="94" cy="155" r="2" fill="#B59876" opacity="0.7" />
                <Ellipse cx="126" cy="144" rx="6" ry="4.5" transform="rotate(-35 126 144)" fill="#B59876" opacity="0.85" />
                <Circle cx="116" cy="122" r="2.2" fill="#B59876" opacity="0.75" />
              </G>
              <Path
                d="M 50 112 L 85 102 L 98 111 L 110 105 L 124 112 L 150 104 C 150 144, 128 168, 100 168 C 72 168, 50 144, 50 112 Z"
                fill="none"
                stroke="#6E5239"
                strokeWidth="3.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </G>
          </Svg>

          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { opacity: glowAnim, transform: [{ translateY: sparkTranslateY }] }]}
          >
            <Svg width={eggSize} height={eggSize} viewBox="0 0 200 200">
              <Circle cx="82" cy="96" r="3" fill="#E8B87D" />
              <Circle cx="105" cy="90" r="4.5" fill="#F4D092" />
              <Circle cx="122" cy="98" r="2.5" fill="#D9A066" />
            </Svg>
          </Animated.View>

          <Animated.View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { transform: [{ translateY: lidY }, { rotate: lidRotate }] }]}
          >
            <Svg width={eggSize} height={eggSize} viewBox="0 0 200 200">
              <Defs>
                <LinearGradient id="omEggGradTop" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#FFFBF5" />
                  <Stop offset="100%" stopColor="#F3E6D3" />
                </LinearGradient>
                <LinearGradient id="omCloudGradTop" x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                  <Stop offset="100%" stopColor="#E4D2BA" stopOpacity="0.85" />
                </LinearGradient>
                <ClipPath id="omTopEggClip">
                  <Path d="M 100 32 C 128 32, 146 68, 150 96 L 123 105 L 108 98 L 97 104 L 84 94 L 50 104 C 54 68, 72 32, 100 32 Z" />
                </ClipPath>
              </Defs>

              <G>
                <Path
                  d="M 100 32 C 128 32, 146 68, 150 96 L 123 105 L 108 98 L 97 104 L 84 94 L 50 104 C 54 68, 72 32, 100 32 Z"
                  fill="url(#omEggGradTop)"
                />
                <G clipPath="url(#omTopEggClip)">
                  <Path
                    d="M 101 82 C 101 74, 110 71, 116 74 C 120 65, 134 65, 139 74 C 146 73, 154 77, 153 84 Z"
                    fill="url(#omCloudGradTop)"
                    stroke="#C5AE91"
                    strokeWidth="1.5"
                  />
                  <Ellipse cx="82" cy="58" rx="4" ry="3" transform="rotate(-25 82 58)" fill="#B59876" opacity="0.85" />
                  <Circle cx="67" cy="82" r="2.8" fill="#B59876" opacity="0.75" />
                  <Circle cx="92" cy="80" r="2" fill="#B59876" opacity="0.7" />
                  <Circle cx="118" cy="92" r="2.5" fill="#B59876" opacity="0.75" />
                  <Circle cx="98" cy="48" r="2" fill="#B59876" opacity="0.65" />
                </G>
                <Path
                  d="M 100 32 C 128 32, 146 68, 150 96 L 123 105 L 108 98 L 97 104 L 84 94 L 50 104 C 54 68, 72 32, 100 32 Z"
                  fill="none"
                  stroke="#6E5239"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </G>
            </Svg>
          </Animated.View>
        </Animated.View>

        <View style={om.eggBtnLabel}>
          <Text style={om.eggBtnLabelTxt}>妝容籤</Text>
        </View>
      </Pressable>

      <Modal
        visible={stage === 'select' || stage === 'shake'}
        transparent
        animationType="fade"
        onRequestClose={() => {
          clearAllTimers();
          setStage('closed');
        }}
      >
        <View style={om.overlay}>
          {stage === 'select' ? (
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
                  <Pressable
                    key={o.val}
                    onPress={() => setOcc(o.val)}
                    style={[om.chip, occ === o.val && om.chipActive]}
                  >
                    <Text style={[om.chipTxt, occ === o.val && om.chipTxtActive]}>{o.label}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={om.sectionLabel}>今天體感溫度</Text>
              <View style={om.chipGroup}>
                {TEMPS.map(t => (
                  <Pressable
                    key={t.val}
                    onPress={() => setTemp(t.val)}
                    style={[om.chip, temp === t.val && om.chipActive]}
                  >
                    <Text style={[om.chipTxt, temp === t.val && om.chipTxtActive]}>{t.label}</Text>
                  </Pressable>
                ))}
              </View>

              <Pressable onPress={handleDraw} style={om.confirmBtn}>
                <Text style={om.confirmBtnTxt}>開始求籤</Text>
              </Pressable>
            </View>
          ) : (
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
        </View>
      </Modal>

      {result && (
        <OraclePaperModal
          visible={stage === 'paper'}
          onClose={() => setStage('closed')}
          sub="NOVERDUE DAILY ORACLE"
          title={result.luck}
          tag={result.contextTag}
          maxWidth={365}
          maxHeight="90%"
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={om.poemBox}>
              <Text style={om.poemTxt}>{result.poem}</Text>
            </View>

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

              <View style={om.outfitTip}>
                <Text style={om.outfitTipTxt}>{result.outfit.tip}</Text>
              </View>
            </View>

            <View style={{ marginBottom: 16 }}>
              <View style={om.blockTitleRow}>
                <View style={om.blockDot} />
                <Text style={om.blockTitle}>化妝包欽點單品</Text>
              </View>

              {result.makeup.length ? (
                result.makeup.map(m => (
                  <Pressable
                    key={m.id}
                    onPress={() => {
                      setStage('closed');
                      onOpenProduct(m);
                    }}
                    style={om.makeupCard}
                  >
                    {m.photo ? (
                      <Image source={{ uri: m.photo }} style={om.makeupPill} />
                    ) : (
                      <View
                        style={[
                          om.makeupPill,
                          {
                            backgroundColor: m.tone === '冷色調' ? '#E2C8FB' : '#F6B4C8',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }
                        ]}
                      >
                        <Text style={{ color: HEISEI.colors.ink, fontWeight: '800', fontSize: 11 }}>
                          {m.brand.slice(0, 2).toUpperCase()}
                        </Text>
                      </View>
                    )}

                    <View style={{ flex: 1 }}>
                      <Text style={om.makeupCat}>
                        今日欽點{m.category} / {m.tone}
                      </Text>
                      <Text style={om.makeupName}>
                        {m.brand} {m.name}
                      </Text>
                      <View style={om.makeupTex}>
                        <Text style={om.makeupTexTxt}>
                          收納：{m.zone}
                          {m.expiry ? ` / 效期 ${m.expiry}` : ''}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                ))
              ) : (
                <Pressable
                  onPress={() => {
                    setStage('closed');
                    onGoAdd();
                  }}
                  style={om.emptyMakeup}
                >
                  <Text
                    style={{
                      color: HEISEI.colors.textMuted,
                      fontSize: 12,
                      fontWeight: '600',
                      textAlign: 'center',
                      lineHeight: 19
                    }}
                  >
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
        </OraclePaperModal>
      )}
    </>
  );
};

// ==============================
// 樣式（燕麥奶白＋深焙咖啡棕）
// ==============================

const om = StyleSheet.create({
  eggBtn: {
    alignSelf: 'center',
    alignItems: 'center',
    gap: 10,
    padding: 8
  },
  eggVisual: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8B6F4E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4
  },
  eggBtnLabel: {
    backgroundColor: '#EFE8DC',
    paddingVertical: 6,
    paddingHorizontal: 18,
    borderRadius: 14,
    ...HEISEI.shadow
  },
  eggBtnLabelTxt: {
    fontSize: 14,
    fontWeight: '700',
    color: HEISEI.colors.ink,
    letterSpacing: 1
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(62, 50, 40, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  selectCard: {
    width: '100%',
    maxWidth: 375,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    ...HEISEI.shadow
  },
  selectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18
  },
  selectTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: HEISEI.colors.text
  },
  closeBtn: {
    backgroundColor: '#F5EFE6',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 12
  },
  closeBtnTxt: {
    fontSize: 12,
    fontWeight: '600',
    color: HEISEI.colors.textMuted
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: HEISEI.colors.text,
    marginBottom: 10
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    marginBottom: 18
  },
  chip: {
    width: '48.2%',
    backgroundColor: '#F5EFE6',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: 'center'
  },
  chipActive: {
    backgroundColor: HEISEI.colors.ink
  },
  chipTxt: {
    fontSize: 13,
    fontWeight: '600',
    color: HEISEI.colors.text
  },
  chipTxtActive: {
    color: '#FFFFFF'
  },
  confirmBtn: {
    width: '100%',
    backgroundColor: HEISEI.colors.ink,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    ...HEISEI.shadow
  },
  confirmBtnTxt: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.4
  },
  boxWrapper: {
    width: 120,
    height: 210,
    alignItems: 'center',
    justifyContent: 'flex-end'
  },
  woodenStick: {
    position: 'absolute',
    top: 32,
    width: 18,
    height: 112,
    backgroundColor: '#FAF5EE',
    borderWidth: 1.5,
    borderColor: '#C4AA8D',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    alignItems: 'center',
    paddingTop: 10
  },
  stickTxt: {
    fontSize: 10,
    fontWeight: '700',
    color: HEISEI.colors.ink,
    lineHeight: 13,
    textAlign: 'center'
  },
  cylinder: {
    width: 90,
    height: 168,
    backgroundColor: '#E5D3BE',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#C4AA8D',
    zIndex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...HEISEI.shadow
  },
  cylinderTop: {
    position: 'absolute',
    top: -6,
    width: 72,
    height: 11,
    backgroundColor: '#8B6F4E',
    borderRadius: 99
  },
  cylinderLabel: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#D6C9B8',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 8
  },
  cylinderTxt: {
    fontWeight: '700',
    fontSize: 15,
    color: HEISEI.colors.ink,
    lineHeight: 20,
    textAlign: 'center'
  },
  shakerHint: {
    backgroundColor: HEISEI.colors.ink,
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 20,
    marginTop: 22,
    ...HEISEI.shadow
  },
  shakerHintTxt: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.4
  },
  poemBox: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginBottom: 16,
    ...HEISEI.shadow
  },
  poemTxt: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 21,
    color: HEISEI.colors.text
  },
  blockTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8
  },
  blockDot: {
    width: 7,
    height: 7,
    backgroundColor: HEISEI.colors.ink,
    borderRadius: 4
  },
  blockTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: HEISEI.colors.text
  },
  paletteRow: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#FFFFFF',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: 16,
    ...HEISEI.shadow
  },
  swatchItem: {
    flex: 1,
    alignItems: 'center'
  },
  swatchCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    marginBottom: 6,
    ...HEISEI.shadow
  },
  swatchName: {
    fontSize: 11,
    fontWeight: '700',
    color: HEISEI.colors.text,
    textAlign: 'center'
  },
  swatchRole: {
    fontSize: 10,
    color: HEISEI.colors.textMuted,
    marginTop: 2
  },
  outfitTip: {
    backgroundColor: '#EFE8DC',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginTop: 8
  },
  outfitTipTxt: {
    fontSize: 12,
    lineHeight: 18,
    color: HEISEI.colors.text
  },
  makeupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...HEISEI.shadow
  },
  makeupPill: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F3ECE0'
  },
  makeupCat: {
    fontSize: 11,
    color: HEISEI.colors.textMuted,
    fontWeight: '600'
  },
  makeupName: {
    fontSize: 14,
    fontWeight: '700',
    color: HEISEI.colors.text,
    marginVertical: 2
  },
  makeupTex: {
    backgroundColor: '#F5EFE6',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignSelf: 'flex-start'
  },
  makeupTexTxt: {
    fontSize: 11,
    color: HEISEI.colors.textMuted,
    fontWeight: '600'
  },
  emptyMakeup: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#D6C9B8',
    borderRadius: 14,
    padding: 16
  },
  paperActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12
  },
  btnSub: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: '#EFE8DC',
    alignItems: 'center'
  },
  btnSubTxt: {
    fontSize: 13,
    fontWeight: '600',
    color: HEISEI.colors.text
  },
  btnMain: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: HEISEI.colors.ink,
    alignItems: 'center'
  },
  btnMainTxt: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF'
  }
});