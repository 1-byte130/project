import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, Image, Modal, Platform, Pressable, ScrollView, Share,
  StatusBar, StyleSheet, Text, TextInput, View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';

export interface Product {
  id: string;
  brand: string;
  name: string;
  category: string;
  tone: string;
  zone: string;
  expiry: string;
  photo: string;
  notes: string;
  status: 'using' | 'finished';
  collections: string[];
  rating?: number;
  review?: string;
  createdAt: string;
}

type Tab = 'dashboard' | 'products' | 'stats' | 'records' | 'profile' | 'add';
type Post = { id: string; user: string; brand: string; name: string; rating: number; text: string; likes: number; liked: boolean };

// ============================================================================
// 1. 內嵌 Data URI 手繪粉蠟筆圖片（免資料夾、免安裝套件、1:1 還原參考圖筆觸）
// ============================================================================
const svgToUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

const CRAYON_IMAGES = {
  // 1. 奶油白粉蠟筆空心愛心（還原 Dock 第 1 顆）
  heart: svgToUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs>
        <filter id="crayon" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="3" result="noise"/>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.6"/>
        </filter>
      </defs>
      <path d="M50 84 C20 65 10 47 12 31 C14 17 26 12 37 16 C44 19 48 25 50 29 C52 25 56 19 63 16 C74 12 86 17 88 31 C90 47 80 65 50 84 Z"
        fill="rgba(255,253,247,0.12)" stroke="#FFFDF7" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" filter="url(#crayon)"/>
    </svg>
  `),

  // 2. 檸檬黃手繪粉蠟筆星星（還原 Dock 第 2 顆）
  starYellow: svgToUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs>
        <filter id="crayon" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" result="noise"/>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.8"/>
        </filter>
      </defs>
      <path d="M50 10 C54 10 58 29 62 32 C66 35 87 34 89 39 C91 44 74 55 72 60 C70 65 78 84 74 87 C69 90 55 77 50 77 C45 77 31 90 26 87 C22 84 30 65 28 60 C26 55 9 44 11 39 C13 34 34 35 38 32 C42 29 46 10 50 10 Z"
        fill="#F6E683" stroke="#FFF9D2" stroke-width="3" stroke-linejoin="round" filter="url(#crayon)"/>
    </svg>
  `),

  // 3. 蜜桃粉手繪同心螺旋（還原 Dock 第 3 顆）
  spiralPink: svgToUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs>
        <filter id="crayon" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="3" result="noise"/>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.5"/>
        </filter>
      </defs>
      <path d="M52 50 C52 46 47 45 45 49 C42 54 48 61 55 59 C64 57 67 45 61 38 C53 29 38 31 33 42 C26 55 35 72 50 74 C69 76 82 59 79 40 C75 20 54 11 35 18 C16 25 10 49 19 68 C27 83 47 90 65 84"
        fill="none" stroke="#F4A8BF" stroke-width="7.5" stroke-linecap="round" filter="url(#crayon)"/>
    </svg>
  `),

  // 4. 薰衣草紫手繪粉蠟筆星星（還原 Dock 第 4 顆）
  starPurple: svgToUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs>
        <filter id="crayon" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" result="noise"/>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.8"/>
        </filter>
      </defs>
      <path d="M50 10 C54 10 58 29 62 32 C66 35 87 34 89 39 C91 44 74 55 72 60 C70 65 78 84 74 87 C69 90 55 77 50 77 C45 77 31 90 26 87 C22 84 30 65 28 60 C26 55 9 44 11 39 C13 34 34 35 38 32 C42 29 46 10 50 10 Z"
        fill="#DEC0FA" stroke="#F2E4FF" stroke-width="3" stroke-linejoin="round" filter="url(#crayon)"/>
    </svg>
  `),

  // 5. 哈密瓜薄荷綠四葉幸運草（還原參考圖右上角幸運草）
  clover: svgToUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs>
        <filter id="crayon" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" result="noise"/>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4"/>
        </filter>
      </defs>
      <g fill="#8BE0B5" stroke="#DDF9EA" stroke-width="2.5" filter="url(#crayon)">
        <path d="M50 48 C34 34 22 18 35 12 C45 8 50 22 50 32 C50 22 55 8 65 12 C78 18 66 34 50 48 Z"/>
        <path d="M50 52 C34 66 22 82 35 88 C45 92 50 78 50 68 C50 78 55 92 65 88 C78 82 66 66 50 52 Z"/>
        <path d="M48 50 C34 34 18 22 12 35 C8 45 22 50 32 50 C22 50 8 55 12 65 C18 78 34 66 48 50 Z"/>
        <path d="M52 50 C66 34 82 22 88 35 C92 45 78 50 68 50 C78 50 92 55 88 65 C82 78 66 66 52 50 Z"/>
      </g>
    </svg>
  `),

  // 6. 背景右下角「哈密瓜冰淇淋汽水＋小兔＋星點」手繪插畫（免資料夾內嵌版）
  sodaArt: svgToUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 280">
      <!-- 光芒線 -->
      <g stroke="#F6E683" stroke-width="3" stroke-linecap="round">
        <line x1="58" y1="36" x2="46" y2="20"/>
        <line x1="95" y1="24" x2="95" y2="8"/>
        <line x1="134" y1="36" x2="146" y2="20"/>
      </g>
      <!-- 斜插吸管 -->
      <rect x="64" y="26" width="9" height="75" rx="4" transform="rotate(-24 64 26)" fill="#8BE0B5" stroke="#FFFDF7" stroke-width="2"/>
      <!-- 蓬鬆香草冰淇淋球 -->
      <path d="M52 106 C42 106 38 92 48 86 C48 72 68 62 95 62 C122 62 142 72 142 86 C152 92 148 106 138 106 Z"
        fill="#FFF8E6" stroke="#FFFDF7" stroke-width="3"/>
      <!-- 紅櫻桃 -->
      <circle cx="116" cy="58" r="13" fill="#F2859C" stroke="#FFFDF7" stroke-width="2.5"/>
      <circle cx="112" cy="54" r="3.5" fill="#FFFDF7"/>
      <!-- 趴在杯緣的蜜桃小兔 -->
      <g transform="translate(136, 94)">
        <ellipse cx="14" cy="14" rx="5" ry="14" fill="#F8C89E" stroke="#FFFDF7" stroke-width="2"/>
        <ellipse cx="26" cy="14" rx="5" ry="14" fill="#F8C89E" stroke="#FFFDF7" stroke-width="2"/>
        <rect x="4" y="22" width="32" height="52" rx="16" fill="#F8C89E" stroke="#FFFDF7" stroke-width="2.5"/>
        <circle cx="15" cy="34" r="2.2" fill="#3A6B7A"/>
        <circle cx="25" cy="34" r="2.2" fill="#3A6B7A"/>
        <ellipse cx="2" cy="46" rx="8" ry="6" fill="#F8C89E" stroke="#FFFDF7" stroke-width="2"/>
      </g>
      <!-- 高腳透明玻璃杯 -->
      <path d="M44 102 L146 102 L140 164 C138 188 118 202 95 202 C72 202 52 188 50 164 Z"
        fill="rgba(255,253,247,0.45)" stroke="#FFFDF7" stroke-width="4"/>
      <!-- 哈密瓜汽水液體 -->
      <path d="M50 116 L140 116 L135 162 C133 182 115 195 95 195 C75 195 57 182 55 162 Z"
        fill="#66CFAF"/>
      <!-- 漂浮冰塊 -->
      <rect x="64" y="124" width="24" height="22" rx="5" transform="rotate(-12 64 124)" fill="rgba(235,252,248,0.68)" stroke="#FFFDF7" stroke-width="2"/>
      <rect x="102" y="130" width="24" height="22" rx="5" transform="rotate(14 102 130)" fill="rgba(235,252,248,0.68)" stroke="#FFFDF7" stroke-width="2"/>
      <rect x="82" y="156" width="24" height="22" rx="5" transform="rotate(6 82 156)" fill="rgba(235,252,248,0.68)" stroke="#FFFDF7" stroke-width="2"/>
      <!-- 玻璃反光 -->
      <rect x="54" y="114" width="6" height="54" rx="3" fill="rgba(255,253,247,0.75)"/>
      <!-- 高腳杯柱與底座 -->
      <rect x="88" y="202" width="14" height="28" fill="rgba(255,253,247,0.75)" stroke="#FFFDF7" stroke-width="2"/>
      <ellipse cx="95" cy="233" rx="36" ry="8" fill="rgba(255,253,247,0.85)" stroke="#FFFDF7" stroke-width="2.5"/>
    </svg>
  `)
};

// ============================================================================
// 2. HEISEI RETRO 粉蠟筆色彩系統
// ============================================================================
const HEISEI = {
  colors: {
    bg: '#A4D8E3',              // 參考圖水藍天空底色
    bgSoft: '#CBECE4',          // 薄荷粉彩柔光
    cream: '#FFFDF7',           // 奶油白描邊
    glass: 'rgba(255, 253, 247, 0.78)',
    glassBlue: 'rgba(235, 249, 252, 0.85)',
    dock: 'rgba(104, 148, 164, 0.46)', // 參考圖底部半透明灰藍 Dock
    melon: '#8BE0B5',           // 哈密瓜薄荷綠
    pink: '#F4A8BF',            // 蜜桃粉
    yellow: '#F6E683',          // 檸檬黃
    peach: '#F8C89E',           // 小兔蜜桃橘
    lilac: '#DEC0FA',           // 薰衣草紫
    sky: '#A6DCF0',             // 晴空粉藍
    text: '#2F6272',            // 深水鴨藍主字
    textMuted: '#5C8B99',       // 柔和灰藍副字
    border: '#FFFDF7',
    danger: '#E37A8E'
  },
  radius: { xl: 26, lg: 20, pill: 999 },
  shadow: Platform.select({
    ios: { shadowColor: '#3A7485', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 8 },
    android: { elevation: 2 }
  })
};

// 背景層：水彩漸層 + 粉彩星點 + 內嵌冰淇淋汽水原圖
const HeiseiBackdrop = () => (
  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '56%', backgroundColor: HEISEI.colors.bg }} />
    <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '50%', backgroundColor: HEISEI.colors.bgSoft, opacity: 0.78 }} />

    {/* 散落粉彩點點 */}
    {[
      { top: 76, left: 26, size: 7, color: '#F6E683' },
      { top: 102, right: 32, size: 6, color: '#F4A8BF' },
      { top: 158, left: 52, size: 5, color: '#FFFDF7' },
      { top: 215, right: 24, size: 8, color: '#8BE0B5' },
      { top: 285, left: 22, size: 7, color: '#DEC0FA' },
      { bottom: 255, left: 26, size: 8, color: '#F6E683' },
      { bottom: 195, left: 64, size: 5, color: '#FFFDF7' },
      { bottom: 135, left: 30, size: 7, color: '#8BE0B5' }
    ].map((dot, idx) => (
      <View
        key={idx}
        style={{
          position: 'absolute',
          top: dot.top,
          bottom: dot.bottom,
          left: dot.left,
          right: dot.right,
          width: dot.size,
          height: dot.size,
          borderRadius: dot.size / 2,
          backgroundColor: dot.color,
          opacity: 0.9
        }}
      />
    ))}

    {/* 內嵌哈密瓜冰淇淋汽水＋小兔插畫 */}
    <Image
      source={{ uri: CRAYON_IMAGES.sodaArt }}
      style={{ position: 'absolute', right: 8, bottom: 78, width: 145, height: 185, opacity: 0.68 }}
      resizeMode="contain"
    />
  </View>
);

const PastelCard = ({
  children,
  style,
  tone = 'cream'
}: {
  children: React.ReactNode;
  style?: any;
  tone?: 'cream' | 'melon' | 'pink' | 'yellow' | 'lilac' | 'sky';
}) => {
  const bgMap = {
    cream: HEISEI.colors.glass,
    melon: 'rgba(139, 224, 181, 0.46)',
    pink: 'rgba(244, 168, 191, 0.46)',
    yellow: 'rgba(246, 230, 131, 0.54)',
    lilac: 'rgba(222, 192, 250, 0.46)',
    sky: 'rgba(166, 220, 240, 0.52)'
  };
  return <View style={[ds.pastelCard, { backgroundColor: bgMap[tone] }, style]}>{children}</View>;
};

const CandyButton = ({
  label,
  onPress,
  tone = 'melon',
  small = false,
  style
}: {
  label: string;
  onPress: () => void;
  tone?: 'melon' | 'pink' | 'yellow' | 'lilac' | 'sky' | 'cream';
  small?: boolean;
  style?: any;
}) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [
      ds.candyBtn,
      small && ds.candyBtnSmall,
      { backgroundColor: HEISEI.colors[tone], transform: [{ scale: pressed ? 0.96 : 1 }] },
      style
    ]}
  >
    <Text style={[ds.candyBtnText, small && { fontSize: 11 }]}>{label}</Text>
  </Pressable>
);

// 電子雞掌上機元件
const TamagotchiWidget = ({ lv, title, exp, checked, onCheckIn }: { lv: number; title: string; exp: number; checked: boolean; onCheckIn: () => void }) => (
  <PastelCard tone="cream" style={s.tamaWrap}>
    <View style={s.tamaShell}>
      <Image source={{ uri: CRAYON_IMAGES.starYellow }} style={{ position: 'absolute', top: -7, left: -6, width: 20, height: 20 }} />
      <Image source={{ uri: CRAYON_IMAGES.clover }} style={{ position: 'absolute', top: -6, right: -6, width: 19, height: 19 }} />
      <View style={s.tamaScreen}>
        <View style={{ flexDirection: 'row', gap: 5 }}>
          <View style={s.bunnyEar} />
          <View style={s.bunnyEar} />
        </View>
        <View style={s.bunnyFace}>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
            <View style={s.bunnyEye} />
            <View style={s.bunnyEye} />
          </View>
          <View style={s.bunnyNose} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 5, marginTop: 5 }}>
        <View style={[s.tamaBtnDot, { backgroundColor: HEISEI.colors.yellow }]} />
        <View style={[s.tamaBtnDot, { backgroundColor: HEISEI.colors.sky }]} />
        <View style={[s.tamaBtnDot, { backgroundColor: HEISEI.colors.melon }]} />
      </View>
    </View>

    <View style={{ flex: 1 }}>
      <View style={s.row}>
        <Text style={s.title}>Lv.{lv} {title}</Text>
        <View style={s.creamPill}>
          <Text style={{ color: HEISEI.colors.text, fontSize: 10, fontWeight: '800' }}>{exp % 100}/100</Text>
        </View>
      </View>
      <Text style={[s.sub, { marginTop: 2 }]}>Good Luck // 美妝精靈育成中</Text>
      <View style={s.barTrack}>
        <View style={[s.barFill, { width: `${exp % 100}%` }]} />
      </View>
      <View style={{ alignItems: 'flex-end', marginTop: 9 }}>
        <CandyButton
          small
          tone={checked ? 'cream' : 'melon'}
          label={checked ? '今日已餵養' : '每日簽到 +20'}
          onPress={onCheckIn}
        />
      </View>
    </View>
  </PastelCard>
);

const blank = (): Omit<Product, 'id' | 'createdAt'> => ({
  brand: '', name: '', category: '粉底液', tone: '暖色調', zone: 'A區',
  expiry: '', photo: '', notes: '', status: 'using', collections: ['日常必備'],
  rating: undefined, review: ''
});

// ============================================================================
// 3. 主應用程式（完整 8 大頁面 + Data URI 原圖手繪粉蠟筆導覽列）
// ============================================================================
export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [collections, setCollections] = useState<string[]>(['全部', '日常必備', '底妝精選', '晚間修護']);
  const [newCol, setNewCol] = useState<string>('');
  const [tab, setTab] = useState<Tab>('dashboard');
  const [form, setForm] = useState<Omit<Product, 'id' | 'createdAt'>>(blank());
  const [editing, setEditing] = useState<string | null>(null);
  const [detail, setDetail] = useState<Product | null>(null);
  const [sub, setSub] = useState<{ prod: 'all' | 'using' | 'finished'; stat: 'badges' | 'charts'; rec: 'mine' | 'community' }>({ prod: 'all', stat: 'badges', rec: 'mine' });
  const [bonus, setBonus] = useState<number>(0);
  const [checked, setChecked] = useState<boolean>(false);
  const [filter, setFilter] = useState<string>('全部');
  const [search, setSearch] = useState<string>('');
  const [tone, setTone] = useState<'暖色調' | '冷色調'>('暖色調');
  const [posts, setPosts] = useState<Post[]>([
    { id: '1', user: 'Claire.L', brand: 'CHANEL', name: '微滴水粉底', rating: 5, text: '偽素顏水光感，帶妝整天不暗沉。', likes: 24, liked: false }
  ]);
  const [postText, setPostText] = useState<string>('');
  const [reviewTarget, setReviewTarget] = useState<Product | null>(null);
  const [rating, setRating] = useState<number>(5);
  const [review, setReview] = useState<string>('');

  const [auth, setAuth] = useState({ logged: false, isReg: false, name: '', email: '', pass: '', api: 'http://192.168.1.100:3000', showApi: false });

  useEffect(() => {
    (async () => {
      try {
        const AS = require('@react-native-async-storage/async-storage').default;
        const raw = await AS.getItem('NOVERDUE_DATA');
        if (raw) {
          const d = JSON.parse(raw);
          if (Array.isArray(d.products)) setProducts(d.products);
          if (Array.isArray(d.collections)) setCollections(d.collections);
        }
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const AS = require('@react-native-async-storage/async-storage').default;
        await AS.setItem('NOVERDUE_DATA', JSON.stringify({ products, collections }));
      } catch {}
    })();
  }, [products, collections]);

  const syncBackend = async (path: '/api/sync' | '/api/test-notify', targetEmail = auth.email, list = products, silent = false) => {
    try {
      const r = await fetch(`${auth.api.replace(/\/$/, '')}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
    if (!provider && (!mail.includes('@') || auth.pass.length < 4)) {
      Alert.alert('帳號或密碼格式錯誤', '請輸入有效 Email 與至少 4 碼密碼');
      return;
    }
    const nick = auth.name.trim() || mail.split('@')[0];
    setAuth(a => ({ ...a, logged: true, email: mail, name: nick }));
    syncBackend('/api/sync', mail, products, false);
  };

  const days = (d: string): number => {
    if (!d) return 9999;
    const t = new Date();
    t.setHours(0, 0, 0, 0);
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
    const foundation = products.filter(p => p.category === '粉底液').length;
    const lipstick = products.filter(p => p.category === '口紅').length;
    const blush = products.filter(p => p.category === '腮紅' || /腮紅|頰彩|blush/i.test(`${p.name || ''} ${p.notes || ''}`)).length;
    const eyeshadow = products.filter(p => p.category === '眼影盤').length;
    const reviewed = products.filter(p => Number(p.rating) > 0 && String(p.review || '').trim()).length;
    const customColCount = collections.filter(c => c !== '全部').length;

    return [
      { img: CRAYON_IMAGES.heart, name: '初入美妝', desc: '收藏第 1 件商品', value: total, target: 1, tone: 'pink' as const, badgeBg: HEISEI.colors.pink },
      { img: CRAYON_IMAGES.clover, name: '底妝研究員', desc: '收藏 5 件底妝', value: foundation, target: 5, tone: 'melon' as const, badgeBg: HEISEI.colors.melon },
      { img: CRAYON_IMAGES.heart, name: '唇彩控', desc: '收藏 5 件口紅', value: lipstick, target: 5, tone: 'pink' as const, badgeBg: HEISEI.colors.pink },
      { img: CRAYON_IMAGES.starYellow, name: '腮紅收藏家', desc: '收藏 5 件腮紅', value: blush, target: 5, tone: 'yellow' as const, badgeBg: HEISEI.colors.yellow },
      { img: CRAYON_IMAGES.starPurple, name: '眼妝玩家', desc: '收藏 5 盤眼影', value: eyeshadow, target: 5, tone: 'lilac' as const, badgeBg: HEISEI.colors.lilac },
      { img: CRAYON_IMAGES.spiralPink, name: '心得編輯', desc: '完成 5 筆評分與心得', value: reviewed, target: 5, tone: 'sky' as const, badgeBg: HEISEI.colors.sky },
      { img: CRAYON_IMAGES.clover, name: '整理達人', desc: '建立 3 個自訂分類', value: customColCount, target: 3, tone: 'melon' as const, badgeBg: HEISEI.colors.melon },
      { img: CRAYON_IMAGES.starYellow, name: '美妝典藏家', desc: '收藏總數達 30 件', value: total, target: 30, tone: 'yellow' as const, badgeBg: HEISEI.colors.yellow }
    ].map(b => ({
      ...b,
      isUnlocked: b.value >= b.target,
      progress: Math.min(100, Math.round((b.value / b.target) * 100))
    }));
  }, [products, collections]);

  const unlocked = badges.filter(b => b.isUnlocked).length;
  const exp = products.length * 15 + finished.length * 30 + unlocked * 25 + bonus;
  const lv = Math.floor(exp / 100) + 1;
  const lvTitle = ['哈密瓜汽水兔', '四葉草幸運兔', '粉彩星星兔', '平成美妝女王'][Math.min(lv - 1, 3)];

  const visible = products.filter(p =>
    (sub.prod === 'all' || p.status === sub.prod) &&
    (filter === '全部' || p.collections.includes(filter)) &&
    (!search || `${p.brand}${p.name}${p.category}`.toLowerCase().includes(search.toLowerCase()))
  );

  const aiPicks = ['粉底液', '眼影盤', '口紅', '腮紅'].map(cat => ({
    cat,
    item: using.filter(p => p.category === cat).sort((a, b) => ((b.tone === tone ? 100 : 0) - days(b.expiry)) - ((a.tone === tone ? 100 : 0) - days(a.expiry)))[0] || null
  }));

  const saveProduct = () => {
    if (!form.brand.trim() || !form.name.trim()) {
      Alert.alert('請填寫品牌與品名');
      return;
    }
    const next: Product[] = editing
      ? products.map(p => (p.id === editing ? { ...p, ...form } : p))
      : [{ ...form, id: Date.now().toString(), createdAt: new Date().toISOString() }, ...products];
    setProducts(next);
    if (auth.logged) syncBackend('/api/sync', auth.email, next, true);
    setForm(blank());
    setEditing(null);
    setTab('products');
  };

  const pickPhoto = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
      if (!r.canceled && r.assets && r.assets[0]) {
        setForm(prev => ({ ...prev, photo: r.assets[0].uri }));
      }
    } catch {
      Alert.alert('無法開啟相簿');
    }
  };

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

  const ProductCard = ({ p }: { p: Product }) => {
    const isUrgent = days(p.expiry) <= 30;
    return (
      <Pressable onPress={() => setDetail(p)} style={{ marginBottom: 10 }}>
        <PastelCard style={s.card}>
          <View style={s.photoFrame}>
            {p.photo ? (
              <Image source={{ uri: p.photo }} style={s.thumb} />
            ) : (
              <View style={[s.thumb, s.center]}>
                <Text style={{ color: HEISEI.colors.text, fontWeight: '800', fontSize: 12 }}>{p.brand.slice(0, 2).toUpperCase() || 'HR'}</Text>
              </View>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.sub}>{p.brand} · {p.zone}</Text>
            <Text style={s.title}>{p.name}</Text>
            <Text style={s.sub}>{p.category} · {p.tone}</Text>
          </View>
          <View style={[s.statusPill, isUrgent && { backgroundColor: HEISEI.colors.pink }]}>
            <Text style={{ color: HEISEI.colors.text, fontSize: 10, fontWeight: '800' }}>
              {p.expiry || '無期限'}
            </Text>
          </View>
        </PastelCard>
      </Pressable>
    );
  };

  const titles: Record<Tab, string> = {
    dashboard: 'heisei retro',
    products: '我的化妝櫃',
    stats: '使用紀錄與徽章',
    records: '評價與靈感',
    profile: '我的通行證',
    add: editing ? '編輯商品' : '商品建檔'
  };

  const DOCK_ITEMS: { id: Exclude<Tab, 'add'>; uri: string }[] = [
    { id: 'dashboard', uri: CRAYON_IMAGES.heart },
    { id: 'products', uri: CRAYON_IMAGES.starYellow },
    { id: 'stats', uri: CRAYON_IMAGES.spiralPink },
    { id: 'records', uri: CRAYON_IMAGES.starPurple },
    { id: 'profile', uri: CRAYON_IMAGES.clover }
  ];

  return (
    <SafeAreaProvider>
      <View style={s.safe}>
        <HeiseiBackdrop />
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
          <StatusBar barStyle="dark-content" backgroundColor={HEISEI.colors.bg} />

          {/* 頂部標題列 */}
          <View style={s.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Image source={{ uri: CRAYON_IMAGES.starYellow }} style={{ width: 18, height: 18 }} />
              <Text style={s.brand}>NOVERDUE</Text>
            </View>
            <Text style={s.headerTitle}>{titles[tab]}</Text>
            <Pressable
              onPress={() => { setEditing(null); setForm(blank()); setTab('add'); }}
              style={({ pressed }) => [s.plusBtn, { transform: [{ scale: pressed ? 0.94 : 1 }] }]}
            >
              <Text style={{ color: HEISEI.colors.text, fontSize: 20, fontWeight: '800', lineHeight: 22 }}>＋</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 42 }}>
            {/* PAGE 1: 首頁 */}
            {tab === 'dashboard' && (
              <>
                <TamagotchiWidget
                  lv={lv}
                  title={lvTitle}
                  exp={exp}
                  checked={checked}
                  onCheckIn={() => {
                    if (!checked) {
                      setChecked(true);
                      setBonus(b => b + 20);
                      Alert.alert('+20 EXP', '小兔精靈餵養完成！');
                    }
                  }}
                />

                <View style={s.grid}>
                  {([
                    ['使用中', using.length, 'melon', CRAYON_IMAGES.clover],
                    ['30天到期', pending.length, 'pink', CRAYON_IMAGES.heart],
                    ['已空瓶', finished.length, 'yellow', CRAYON_IMAGES.starYellow],
                    ['平均評分', avg, 'lilac', CRAYON_IMAGES.starPurple]
                  ] as [string, string | number, 'melon' | 'pink' | 'yellow' | 'lilac', string][]).map(([k, v, t, iconUri]) => (
                    <PastelCard key={k} tone={t} style={s.statBox}>
                      <View style={s.row}>
                        <Text style={s.sub}>{k}</Text>
                        <Image source={{ uri: iconUri }} style={{ width: 22, height: 22 }} />
                      </View>
                      <Text style={s.num}>{v}</Text>
                    </PastelCard>
                  ))}
                </View>

                <View style={s.row}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Image source={{ uri: CRAYON_IMAGES.starYellow }} style={{ width: 16, height: 16 }} />
                    <Text style={s.sec}>今日粉彩妝容搭配（{tone}）</Text>
                  </View>
                  <CandyButton
                    small
                    tone="yellow"
                    label="切換 ⇄"
                    onPress={() => setTone(t => (t === '暖色調' ? '冷色調' : '暖色調'))}
                  />
                </View>
                <PastelCard style={s.box}>
                  {aiPicks.map(({ cat, item }, i) => (
                    <Pressable
                      key={cat}
                      onPress={() => (item ? setDetail(item) : setTab('add'))}
                      style={[s.aiRow, i === aiPicks.length - 1 && { borderBottomWidth: 0 }]}
                    >
                      <View style={s.catBadge}>
                        <Text style={{ fontSize: 10, fontWeight: '800', color: HEISEI.colors.text }}>{cat}</Text>
                      </View>
                      <Text style={[s.txt, { flex: 1 }]}>
                        {item ? `${item.brand} ${item.name} (${item.zone})` : '點擊新增單品'}
                      </Text>
                      <Text style={{ color: HEISEI.colors.textMuted, fontWeight: '800' }}>›</Text>
                    </Pressable>
                  ))}
                </PastelCard>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Image source={{ uri: CRAYON_IMAGES.clover }} style={{ width: 16, height: 16 }} />
                  <Text style={s.sec}>30天內到期提醒</Text>
                </View>
                {pending.length ? (
                  pending.map(p => <ProductCard key={p.id} p={p} />)
                ) : (
                  <PastelCard style={s.box}>
                    <Text style={s.muted}>目前無即將過期商品，狀態滿分</Text>
                  </PastelCard>
                )}
              </>
            )}

            {/* PAGE 2, 4, 6: 商品搜尋 / 我的商品 / 商品收藏分類 */}
            {tab === 'products' && (
              <>
                <Seg k="prod" opts={[['all', '全部商品'], ['using', '使用中'], ['finished', '已空瓶']]} />

                <View style={s.searchWrap}>
                  <Text style={{ color: HEISEI.colors.text, fontWeight: '800', fontSize: 13 }}>⌕</Text>
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="搜尋品牌、品名或類別..."
                    placeholderTextColor={HEISEI.colors.textMuted}
                    style={s.searchInput}
                  />
                  {!!search && (
                    <Pressable onPress={() => setSearch('')}>
                      <Text style={{ color: HEISEI.colors.textMuted, fontWeight: '800' }}>✕</Text>
                    </Pressable>
                  )}
                </View>

                <Text style={s.sec}>商品收藏分類</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                  {collections.map(c => {
                    const active = filter === c;
                    return (
                      <Pressable key={c} onPress={() => setFilter(c)} style={[s.chip, active && s.chipOn]}>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: HEISEI.colors.text }}>{c}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                  <TextInput
                    value={newCol}
                    onChangeText={setNewCol}
                    placeholder="新增收藏分類名稱..."
                    placeholderTextColor={HEISEI.colors.textMuted}
                    style={[s.input, { flex: 1, paddingVertical: 10, fontSize: 12 }]}
                  />
                  <CandyButton
                    small
                    tone="melon"
                    label="＋ 分類"
                    style={{ justifyContent: 'center', paddingHorizontal: 14 }}
                    onPress={() => {
                      const trimmed = newCol.trim();
                      if (trimmed && !collections.includes(trimmed)) {
                        setCollections([...collections, trimmed]);
                        setNewCol('');
                      }
                    }}
                  />
                </View>

                {visible.length ? (
                  visible.map(p => <ProductCard key={p.id} p={p} />)
                ) : (
                  <PastelCard style={s.box}>
                    <Text style={s.muted}>尚無符合條件的商品，點擊右上角「＋」開始建檔</Text>
                  </PastelCard>
                )}
              </>
            )}

            {/* PAGE 7: 使用紀錄與成就徽章 */}
            {tab === 'stats' && (
              <>
                <Seg k="stat" opts={[['badges', `幸運成就徽章 (${unlocked}/${badges.length})`], ['charts', '使用紀錄分析']]} />
                {sub.stat === 'badges' ? (
                  <View style={s.grid}>
                    {badges.map(b => (
                      <PastelCard key={b.name} tone={b.isUnlocked ? b.tone : 'cream'} style={[s.badgeCard, !b.isUnlocked && { opacity: 0.72 }]}>
                        <View style={s.row}>
                          <View style={[s.badgeSquircle, { backgroundColor: b.isUnlocked ? b.badgeBg : '#EDF6F8' }]}>
                            <Image source={{ uri: b.img }} style={{ width: 24, height: 24, opacity: b.isUnlocked ? 1 : 0.35 }} />
                          </View>
                          <View style={s.creamPill}>
                            <Text style={{ fontSize: 9, letterSpacing: 0.5, color: HEISEI.colors.text, fontWeight: '800' }}>
                              {b.isUnlocked ? 'UNLOCKED' : `${Math.min(b.value, b.target)}/${b.target}`}
                            </Text>
                          </View>
                        </View>
                        <Text style={[s.title, { marginTop: 10 }]}>{b.name}</Text>
                        <Text style={[s.sub, { marginTop: 3, minHeight: 28, lineHeight: 14 }]}>{b.desc}</Text>
                        <View style={s.barTrack}>
                          <View style={[s.barFill, { width: `${b.progress}%`, backgroundColor: b.isUnlocked ? HEISEI.colors.melon : '#D2E4E9' }]} />
                        </View>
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
                      ] as [string, string | number, 'sky' | 'melon' | 'pink' | 'yellow'][]).map(([k, v, t]) => (
                        <PastelCard key={k} tone={t} style={s.statBox}>
                          <Text style={s.sub}>{k}</Text>
                          <Text style={s.num}>{v}</Text>
                        </PastelCard>
                      ))}
                    </View>
                    <Text style={s.sec}>已空瓶使用紀錄</Text>
                    {finished.length ? (
                      finished.map(p => <ProductCard key={p.id} p={p} />)
                    ) : (
                      <PastelCard style={s.box}>
                        <Text style={s.muted}>尚未有空瓶紀錄，可在商品詳細資料中標記空瓶</Text>
                      </PastelCard>
                    )}
                  </>
                )}
              </>
            )}

            {/* PAGE 8: 商品評價與社群實測 */}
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
                          <Pressable
                            onPress={() => { setReviewTarget(p); setRating(p.rating || 5); setReview(p.review || ''); }}
                            style={s.reviewStrip}
                          >
                            <Text style={{ color: HEISEI.colors.text, fontSize: 12, fontWeight: '800' }}>
                              {'★'.repeat(p.rating || 0)}{'☆'.repeat(5 - (p.rating || 0))} · {p.review || '點擊撰寫使用評價'}
                            </Text>
                          </Pressable>
                        </View>
                      ))
                    ) : (
                      <PastelCard style={s.box}>
                        <Text style={s.muted}>點擊任一商品的「心得」按鈕即可建立個人評價紀錄</Text>
                      </PastelCard>
                    )}
                  </>
                ) : (
                  <>
                    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                      <TextInput
                        value={postText}
                        onChangeText={setPostText}
                        placeholder="分享一句美妝實測心得..."
                        placeholderTextColor={HEISEI.colors.textMuted}
                        style={[s.input, { flex: 1 }]}
                      />
                      <CandyButton
                        tone="melon"
                        label="發佈"
                        style={{ paddingHorizontal: 18, justifyContent: 'center' }}
                        onPress={() => {
                          if (postText.trim()) {
                            setPosts([{
                              id: Date.now().toString(),
                              user: auth.logged ? auth.name : 'Heisei_Bunny',
                              brand: 'REVIEW',
                              name: '實測單品',
                              rating: 5,
                              text: postText,
                              likes: 1,
                              liked: true
                            }, ...posts]);
                            setPostText('');
                          }
                        }}
                      />
                    </View>
                    {posts.map(c => (
                      <PastelCard key={c.id} style={s.box}>
                        <View style={s.row}>
                          <Text style={s.title}>{c.user} · {c.brand}</Text>
                          <View style={s.creamPill}>
                            <Text style={{ color: HEISEI.colors.text, fontWeight: '800', fontSize: 11 }}>★ {c.rating}.0</Text>
                          </View>
                        </View>
                        <Text style={[s.sub, { marginTop: 6, lineHeight: 18 }]}>{c.text}</Text>
                        <Pressable
                          onPress={() => setPosts(l => l.map(x => (x.id === c.id ? { ...x, liked: !x.liked, likes: x.liked ? x.likes - 1 : x.likes + 1 } : x)))}
                          style={[s.statusPill, c.liked && { backgroundColor: HEISEI.colors.pink }, { alignSelf: 'flex-end', marginTop: 8 }]}
                        >
                          <Text style={{ color: HEISEI.colors.text, fontSize: 11, fontWeight: '800' }}>
                            {c.liked ? '♥' : '♡'} {c.likes}
                          </Text>
                        </Pressable>
                      </PastelCard>
                    ))}
                  </>
                )}
              </>
            )}

            {/* PAGE: 帳號登入與雲端設定 */}
            {tab === 'profile' && (!auth.logged ? (
              <PastelCard style={{ padding: 20, marginTop: 4 }}>
                <View style={{ alignItems: 'center', marginBottom: 18 }}>
                  <View style={[s.badgeSquircle, { width: 64, height: 64, borderRadius: 22, backgroundColor: HEISEI.colors.yellow, marginBottom: 10 }]}>
                    <Image source={{ uri: CRAYON_IMAGES.starYellow }} style={{ width: 38, height: 38 }} />
                  </View>
                  <Text style={{ fontSize: 20, fontWeight: '800', letterSpacing: 2, color: HEISEI.colors.text }}>NOVERDUE</Text>
                  <Text style={[s.sub, { marginTop: 4, textAlign: 'center' }]}>登入開啟雲端化妝櫃與 30 天到期自動寄信提醒</Text>
                </View>

                {auth.isReg && (
                  <TextInput
                    value={auth.name}
                    onChangeText={v => setAuth({ ...auth, name: v })}
                    placeholder="顯示暱稱"
                    placeholderTextColor={HEISEI.colors.textMuted}
                    style={[s.input, { marginBottom: 10 }]}
                  />
                )}
                <TextInput
                  value={auth.email}
                  onChangeText={v => setAuth({ ...auth, email: v })}
                  placeholder="Gmail 信箱（接收到期提醒）"
                  placeholderTextColor={HEISEI.colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={[s.input, { marginBottom: 10 }]}
                />
                <TextInput
                  value={auth.pass}
                  onChangeText={v => setAuth({ ...auth, pass: v })}
                  placeholder="密碼（至少 4 碼）"
                  placeholderTextColor={HEISEI.colors.textMuted}
                  secureTextEntry
                  style={s.input}
                />

                <CandyButton
                  tone="melon"
                  label={auth.isReg ? '註冊並登入' : '登入帳號'}
                  style={{ marginTop: 14 }}
                  onPress={() => handleLogin()}
                />

                <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 16 }}>
                  <View style={{ flex: 1, height: 1.5, backgroundColor: HEISEI.colors.cream }} />
                  <Text style={[s.sub, { marginHorizontal: 12 }]}>快速登入</Text>
                  <View style={{ flex: 1, height: 1.5, backgroundColor: HEISEI.colors.cream }} />
                </View>

                <CandyButton tone="cream" label="  透過 Apple 帳號繼續" style={{ marginBottom: 8 }} onPress={() => handleLogin('Apple')} />
                <CandyButton tone="pink" label="G  透過 Google 帳號繼續" onPress={() => handleLogin('Google')} />

                <Pressable onPress={() => setAuth({ ...auth, isReg: !auth.isReg })} style={{ marginTop: 18, alignItems: 'center' }}>
                  <Text style={s.sub}>
                    {auth.isReg ? '已經有帳號了？ ' : '還沒有帳號嗎？ '}
                    <Text style={{ color: HEISEI.colors.text, fontWeight: '800', textDecorationLine: 'underline' }}>
                      {auth.isReg ? '立即登入' : '註冊新帳號'}
                    </Text>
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
                  <Text style={s.sub}>{auth.email} · Lv.{lv} {lvTitle}</Text>
                </PastelCard>

                <PastelCard style={s.box}>
                  <Pressable style={s.aiRow} onPress={() => syncBackend('/api/sync')}><Text style={s.txt}>立即同步化妝櫃至雲端</Text></Pressable>
                  <Pressable style={s.aiRow} onPress={() => syncBackend('/api/test-notify')}><Text style={[s.txt, { color: HEISEI.colors.text }]}>發送 30 天到期提醒測試信</Text></Pressable>
                  <Pressable style={s.aiRow} onPress={() => Share.share({ message: JSON.stringify({ email: auth.email, products, collections }) })}><Text style={s.txt}>匯出備份 JSON</Text></Pressable>
                  <Pressable style={s.aiRow} onPress={() => setAuth({ ...auth, showApi: !auth.showApi })}><Text style={s.sub}>設定後端伺服器 IP（目前 {auth.api}）</Text></Pressable>
                  {auth.showApi && (
                    <TextInput
                      value={auth.api}
                      onChangeText={v => setAuth({ ...auth, api: v })}
                      placeholder="http://192.168.1.100:3000"
                      placeholderTextColor={HEISEI.colors.textMuted}
                      autoCapitalize="none"
                      style={[s.input, { marginTop: 8 }]}
                    />
                  )}
                  <Pressable style={[s.aiRow, { borderBottomWidth: 0 }]} onPress={() => setAuth({ ...auth, logged: false })}>
                    <Text style={{ color: HEISEI.colors.danger, fontSize: 13, fontWeight: '800' }}>登出帳號</Text>
                  </Pressable>
                </PastelCard>
              </>
            ))}

            {/* PAGE 3: 商品建檔與編輯 */}
            {tab === 'add' && (
              <PastelCard style={{ padding: 16 }}>
                <Pressable onPress={pickPhoto} style={s.viewfinder}>
                  {form.photo ? (
                    <Image source={{ uri: form.photo }} style={{ width: '100%', height: '100%' }} />
                  ) : (
                    <View style={{ alignItems: 'center' }}>
                      <Text style={{ fontSize: 22, color: HEISEI.colors.text, fontWeight: '800' }}>＋</Text>
                      <Text style={[s.title, { marginTop: 4 }]}>加入商品照片</Text>
                      <Text style={s.sub}>保留商品原始色彩</Text>
                    </View>
                  )}
                </Pressable>

                <TextInput value={form.brand} onChangeText={v => setForm({ ...form, brand: v })} placeholder="品牌（例如 CHANEL / NARS）" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginTop: 12 }]} />
                <TextInput value={form.name} onChangeText={v => setForm({ ...form, name: v })} placeholder="品名" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginTop: 10 }]} />
                <TextInput value={form.expiry} onChangeText={v => setForm({ ...form, expiry: v })} placeholder="有效期限 YYYY-MM-DD" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginTop: 10 }]} />
                <TextInput value={form.notes} onChangeText={v => setForm({ ...form, notes: v })} placeholder="備註" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginTop: 10 }]} />

                <Text style={s.sec}>品項分類</Text>
                <View style={s.wrap}>
                  {['粉底液', '眼影盤', '口紅', '腮紅'].map(o => {
                    const on = form.category === o;
                    return (
                      <Pressable key={o} onPress={() => setForm({ ...form, category: o })} style={[s.chip, on && s.chipOn]}>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: HEISEI.colors.text }}>{o}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={s.sec}>色彩調性</Text>
                <View style={s.wrap}>
                  {['暖色調', '冷色調'].map(o => {
                    const on = form.tone === o;
                    return (
                      <Pressable key={o} onPress={() => setForm({ ...form, tone: o })} style={[s.chip, on && s.chipOn]}>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: HEISEI.colors.text }}>{o}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={s.sec}>收納分區</Text>
                <View style={s.wrap}>
                  {['A區', 'B區', 'C區'].map(o => {
                    const on = form.zone === o;
                    return (
                      <Pressable key={o} onPress={() => setForm({ ...form, zone: o })} style={[s.chip, on && s.chipOn]}>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: HEISEI.colors.text }}>{o}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                <CandyButton tone="melon" label="儲存商品" style={{ marginTop: 18 }} onPress={saveProduct} />
              </PastelCard>
            )}
          </ScrollView>

          {/* 底部半透明灰藍 Dock（內嵌手繪粉蠟筆圖片，免資料夾） */}
          <View style={s.navDock}>
            {DOCK_ITEMS.map(({ id, uri }) => {
              const active = tab === id;
              return (
                <Pressable
                  key={id}
                  onPress={() => setTab(id)}
                  style={({ pressed }) => [
                    s.navItem,
                    active && s.navItemActive,
                    pressed && { transform: [{ scale: 0.92 }] }
                  ]}
                >
                  <Image source={{ uri }} style={s.dockIconImg} resizeMode="contain" />
                </Pressable>
              );
            })}
          </View>

          {/* PAGE 5: 商品詳細資料彈窗 */}
          <Modal visible={!!detail} transparent animationType="slide" onRequestClose={() => setDetail(null)}>
            <View style={s.overlay}>
              <View style={s.sheet}>
                {detail && (
                  <>
                    <View style={s.row}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.brand}>{detail.brand} · {detail.zone}</Text>
                        <Text style={s.h1}>{detail.name}</Text>
                      </View>
                      <CandyButton small tone="pink" label="✕" onPress={() => setDetail(null)} />
                    </View>

                    {!!detail.photo && (
                      <View style={[s.photoFrame, { width: '100%', height: 150, marginVertical: 10 }]}>
                        <Image source={{ uri: detail.photo }} style={{ width: '100%', height: '100%' }} />
                      </View>
                    )}

                    <View style={s.specGrid}>
                      <View style={s.specItem}><Text style={s.sub}>分類</Text><Text style={s.txt}>{detail.category}</Text></View>
                      <View style={s.specItem}><Text style={s.sub}>色調</Text><Text style={s.txt}>{detail.tone}</Text></View>
                      <View style={s.specItem}><Text style={s.sub}>效期</Text><Text style={s.txt}>{detail.expiry || '無期限'}</Text></View>
                      <View style={s.specItem}><Text style={s.sub}>狀態</Text><Text style={s.txt}>{detail.status === 'finished' ? '已空瓶' : '使用中'}</Text></View>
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

          {/* 商品評價彈窗 */}
          <Modal visible={!!reviewTarget} transparent animationType="fade" onRequestClose={() => setReviewTarget(null)}>
            <View style={s.overlay}>
              <View style={s.sheet}>
                <View style={s.row}>
                  <Text style={s.h1}>商品評分與心得</Text>
                  <CandyButton small tone="pink" label="✕" onPress={() => setReviewTarget(null)} />
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginVertical: 14 }}>
                  {[1, 2, 3, 4, 5].map(n => {
                    const active = n <= rating;
                    return (
                      <Pressable
                        key={n}
                        onPress={() => setRating(n)}
                        style={[s.starSquircle, active && { backgroundColor: HEISEI.colors.yellow }]}
                      >
                        <Image
                          source={{ uri: CRAYON_IMAGES.starYellow }}
                          style={{ width: 26, height: 26, opacity: active ? 1 : 0.35 }}
                        />
                      </Pressable>
                    );
                  })}
                </View>
                <TextInput
                  value={review}
                  onChangeText={setReview}
                  placeholder="寫下使用心得..."
                  placeholderTextColor={HEISEI.colors.textMuted}
                  style={s.input}
                />
                <CandyButton
                  tone="melon"
                  label="儲存心得"
                  style={{ marginTop: 14 }}
                  onPress={() => {
                    if (reviewTarget) {
                      setProducts(v => v.map(p => (p.id === reviewTarget.id ? { ...p, rating, review } : p)));
                      setReviewTarget(null);
                    }
                  }}
                />
              </View>
            </View>
          </Modal>
        </SafeAreaView>
      </View>
    </SafeAreaProvider>
  );
}

const ds = StyleSheet.create({
  pastelCard: {
    borderRadius: HEISEI.radius.xl,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    ...HEISEI.shadow
  },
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
  candyBtnText: { fontSize: 13, fontWeight: '800', color: HEISEI.colors.text }
});

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: HEISEI.colors.bg },
  header: {
    marginHorizontal: 14,
    marginTop: 6,
    height: 56,
    paddingHorizontal: 18,
    borderRadius: HEISEI.radius.pill,
    backgroundColor: HEISEI.colors.glassBlue,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...HEISEI.shadow
  },
  brand: { fontSize: 10, letterSpacing: 1.5, color: HEISEI.colors.textMuted, fontWeight: '800' },
  headerTitle: { fontSize: 17, color: HEISEI.colors.text, fontWeight: '800' },
  plusBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: HEISEI.colors.yellow,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },

  h1: { fontSize: 20, color: HEISEI.colors.text, fontWeight: '800' },
  title: { fontSize: 14, color: HEISEI.colors.text, fontWeight: '800' },
  txt: { fontSize: 13, color: HEISEI.colors.text, fontWeight: '700' },
  sub: { fontSize: 11, color: HEISEI.colors.textMuted, fontWeight: '600' },
  muted: { fontSize: 12, color: HEISEI.colors.textMuted, fontWeight: '600' },

  tamaWrap: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, marginBottom: 14 },
  tamaShell: {
    width: 72,
    height: 82,
    borderRadius: 34,
    backgroundColor: HEISEI.colors.pink,
    borderWidth: 2.5,
    borderColor: HEISEI.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    ...HEISEI.shadow
  },
  tamaScreen: {
    width: 48,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#F3FCFA',
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  bunnyEar: { width: 5, height: 11, borderRadius: 3, backgroundColor: HEISEI.colors.peach, borderWidth: 1, borderColor: HEISEI.colors.text },
  bunnyFace: { width: 22, height: 16, borderRadius: 9, backgroundColor: HEISEI.colors.peach, borderWidth: 1, borderColor: HEISEI.colors.text, alignItems: 'center', marginTop: -2 },
  bunnyEye: { width: 2.5, height: 2.5, borderRadius: 2, backgroundColor: HEISEI.colors.text },
  bunnyNose: { width: 3, height: 2, borderRadius: 1, backgroundColor: HEISEI.colors.danger, marginTop: 1 },
  tamaBtnDot: { width: 7, height: 7, borderRadius: 4, borderWidth: 1, borderColor: HEISEI.colors.border },

  creamPill: {
    backgroundColor: HEISEI.colors.cream,
    borderWidth: 1.5,
    borderColor: HEISEI.colors.border,
    borderRadius: HEISEI.radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3
  },
  barTrack: {
    height: 11,
    backgroundColor: HEISEI.colors.cream,
    borderRadius: HEISEI.radius.pill,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    overflow: 'hidden',
    marginTop: 7
  },
  barFill: { height: '100%', backgroundColor: HEISEI.colors.melon, borderRadius: HEISEI.radius.pill },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  statBox: { width: '48%', padding: 15 },
  num: { fontSize: 26, color: HEISEI.colors.text, fontWeight: '800', marginTop: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 4 },
  sec: { fontSize: 12, color: HEISEI.colors.text, marginTop: 8, marginBottom: 8, fontWeight: '800' },
  box: { padding: 14, marginBottom: 12 },
  aiRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 11, borderBottomWidth: 1.5, borderColor: 'rgba(255, 253, 247, 0.8)' },
  catBadge: {
    backgroundColor: HEISEI.colors.yellow,
    borderWidth: 1.5,
    borderColor: HEISEI.colors.border,
    borderRadius: HEISEI.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3
  },

  seg: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 253, 247, 0.65)',
    borderRadius: HEISEI.radius.pill,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    padding: 4,
    marginBottom: 12
  },
  segBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: HEISEI.radius.pill },
  segOn: { backgroundColor: HEISEI.colors.yellow, borderWidth: 1.5, borderColor: HEISEI.colors.border },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: HEISEI.colors.glass,
    borderRadius: HEISEI.radius.pill,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginBottom: 8
  },
  searchInput: { flex: 1, color: HEISEI.colors.text, fontSize: 13, fontWeight: '700', padding: 0 },

  badgeCard: { width: '48%', padding: 13 },
  badgeSquircle: {
    width: 40,
    height: 40,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },

  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 11 },
  photoFrame: {
    width: 52,
    height: 52,
    borderRadius: 16,
    padding: 3,
    backgroundColor: HEISEI.colors.cream,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    overflow: 'hidden'
  },
  thumb: { width: '100%', height: '100%', borderRadius: 12 },
  center: { backgroundColor: HEISEI.colors.melon, alignItems: 'center', justifyContent: 'center' },
  statusPill: {
    borderRadius: HEISEI.radius.pill,
    backgroundColor: HEISEI.colors.cream,
    borderWidth: 1.5,
    borderColor: HEISEI.colors.border,
    paddingHorizontal: 10,
    paddingVertical: 4
  },

  chip: {
    borderRadius: HEISEI.radius.pill,
    backgroundColor: HEISEI.colors.glass,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    paddingVertical: 7,
    paddingHorizontal: 14,
    marginRight: 8,
    marginTop: 4
  },
  chipOn: { backgroundColor: HEISEI.colors.melon },

  reviewStrip: {
    backgroundColor: 'rgba(246, 230, 131, 0.65)',
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    borderRadius: HEISEI.radius.lg,
    paddingVertical: 9,
    paddingHorizontal: 14,
    marginTop: -4
  },

  input: {
    backgroundColor: HEISEI.colors.glass,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    borderRadius: HEISEI.radius.lg,
    padding: 12,
    color: HEISEI.colors.text,
    fontSize: 13,
    fontWeight: '700'
  },
  viewfinder: {
    height: 132,
    borderRadius: HEISEI.radius.xl,
    backgroundColor: 'rgba(255, 253, 247, 0.85)',
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden'
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },

  specGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  specItem: {
    width: '48%',
    backgroundColor: HEISEI.colors.glass,
    borderRadius: HEISEI.radius.lg,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    padding: 10
  },

  starSquircle: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: HEISEI.colors.glass,
    borderWidth: 2,
    borderColor: HEISEI.colors.border,
    alignItems: 'center',
    justifyContent: 'center'
  },

  // 底部半透明霧感灰藍 Dock
  navDock: {
    marginHorizontal: 18,
    marginBottom: 10,
    height: 66,
    borderRadius: 24,
    backgroundColor: HEISEI.colors.dock,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 10
  },
  navItem: {
    width: 48,
    height: 48,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center'
  },
  navItemActive: {
    backgroundColor: 'rgba(255, 253, 247, 0.28)',
    transform: [{ translateY: -3 }]
  },
  dockIconImg: {
    width: 36,
    height: 36
  },

  overlay: { flex: 1, backgroundColor: 'rgba(47, 98, 114, 0.35)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: HEISEI.colors.bgSoft,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderTopWidth: 2.5,
    borderColor: HEISEI.colors.border,
    padding: 22
  }
});