import { AnimalKind } from './components/HeiseiUI';
type BadgeItem = {
  animal: AnimalKind;
  name: string;
  desc: string;
  value: number;
  target: number;
  tone: Tone;
  isUnlocked: boolean;
  progress: number;
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Image, KeyboardAvoidingView, Modal, PanResponder,
  Platform, Pressable, ScrollView, Share, StatusBar, StyleSheet, Text, TextInput, View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, onValue, set } from 'firebase/database';

import {
  CAT_TONES, COMMUNITY_API_URL, CommunityPost, DEFAULT_CATEGORIES,
  getDaysLeft, getTodayStr, HEISEI, PERSONA_OPTIONS, Product,
  REVIEW_TAGS, Tab, Tone, TONE_BG
} from './theme';
import {
  CandyButton, CenterModal, HeiseiBackdrop, NavGlyph, OraclePaperModal,
  PastelCard, PixelBox, SearchPill, SheetModal, TamagotchiDevice, TamagotchiWidget
} from './components/HeiseiUI';
import EggBadgeButton from './components/EggBadgeButton';
import { DailyOmikuji } from './components/DailyOmikuji';
import { OnboardingModal } from './components/OnboardingModal';

// 擴充 Product 型別以支援使用次數
type AppProduct = Product & { useCount?: number };
type ModalType = 'none' | 'productForm' | 'addCat' | 'expiry' | 'community';

// ================= Firebase 智慧收納盒設定 =================
const LAST_SYNCED_CYCLES_KEY = 'NOVERDUE_BOX_SYNCED_CYCLES_V1';
const firebaseConfig = {
  apiKey: "AIzaSyDpHdAnfcEkRnFZ-h2frqOy2ERCY5e2L9M",
  authDomain: "project-12428-d41b9.firebaseapp.com",
  databaseURL: "https://project-12428-d41b9-default-rtdb.firebaseio.com",
  projectId: "project-12428",
  storageBucket: "project-12428-d41b9.firebasestorage.app",
  messagingSenderId: "869399173572",
  appId: "1:869399173572:web:bfdd483b16eeb823906c91",
};
const firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const rtdb = getDatabase(firebaseApp);

// 堆疊彩條專用粉彩配色
const CAT_BAR_COLORS = [
  HEISEI.colors.pink,
  HEISEI.colors.melon,
  HEISEI.colors.yellow,
  HEISEI.colors.lilac,
  HEISEI.colors.sky,
  '#F5B994',
  '#B7C9D3',
];

const formatDateStr = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

// 將 "1區"、"zone_1"、"A區" 統一轉為 "1區"~"20區"
const normalizeZone = (zoneStr?: string): string => {
  const s = String(zoneStr || '').trim().toUpperCase();
  if (/^[A-T]區?$/.test(s)) {
    const num = s.charCodeAt(0) - 64;
    return `${num}區`;
  }
  const num = parseInt(s.replace(/\D/g, ''), 10);
  return num >= 1 && num <= 20 ? `${num}區` : '1區';
};

const isProductExpired = (p: AppProduct) => (p.expiry ? getDaysLeft(p.expiry) < 0 : false);

// 判斷商品是否屬於某個分類（同時相容主分類 category 與額外加入的 collections 標籤）
const isInCategory = (p: AppProduct, cat: string) =>
  cat === '全部' || p.category === cat || (Array.isArray(p.collections) && p.collections.includes(cat));

// 只保留近 90 天的 usageLogs，避免本機儲存空間膨脹
const pruneUsageLogs = (logs: Record<string, string[]>) => {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 90);
  const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
  const next: Record<string, string[]> = {};
  Object.keys(logs).forEach((dateKey) => {
    if (dateKey >= cutoffStr && Array.isArray(logs[dateKey])) {
      next[dateKey] = logs[dateKey];
    }
  });
  return next;
};

const blankProduct = (cat = '口紅'): Omit<AppProduct, 'id' | 'createdAt'> => ({
  brand: '', name: '', category: cat, tone: '暖色調', zone: '1區',
  expiry: '', photo: '', notes: '', status: 'using', collections: ['日常必備'], liked: false, useCount: 0
});

const blankReview = (productId = '') => ({
  productId, anonName: '', persona: '混肌代表', rating: 5, tags: [] as string[], text: ''
});

const formatPostTime = (iso: string) => {
  const d = new Date(iso);
  return !iso || Number.isNaN(d.getTime())
    ? '剛剛'
    : `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const ProductRowCard = ({ p, onPress }: { p: AppProduct; onPress: (p: AppProduct) => void }) => (
  <Pressable onPress={() => onPress(p)} style={{ marginBottom: 10 }}>
    <PastelCard style={s.card}>
      <View style={s.photoFrame}>
        {p.photo ? <Image source={{ uri: p.photo }} style={s.thumb} /> : (
          <View style={[s.thumb, s.center]}><Text style={s.title}>{p.brand.slice(0, 2).toUpperCase() || 'HR'}</Text></View>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.sub}>{p.brand} / {p.zone}</Text>
        <Text style={s.title}>{p.name}</Text>
        <Text style={s.sub}>{p.category} / {p.tone} · 已用 {p.useCount || 0} 次</Text>
      </View>
      <View style={[s.statusPill, getDaysLeft(p.expiry) <= 30 && { backgroundColor: HEISEI.colors.pink }]}>
        <Text style={s.pillTxt}>{p.expiry || '無期限'}</Text>
      </View>
    </PastelCard>
  </Pressable>
);

const FlatTabs = <T extends string>({
  items, current, onChange
}: {
  items: readonly [T, string][]; current: T; onChange: (v: T) => void;
}) => (
  <View style={s.flatTabRow}>
    {items.map(([id, lbl]) => {
      const active = current === id;
      return (
        <Pressable key={id} onPress={() => onChange(id)} style={s.flatTabItem}>
          <Text style={[s.flatTabTxt, active && s.flatTabTxtActive]}>{lbl}</Text>
          {active && <View style={s.flatTabIndicator} />}
        </Pressable>
      );
    })}
  </View>
);

const PlusButton = ({ onPress }: { onPress: () => void }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [s.plusBtn, pressed && { opacity: 0.6 }]}
  >
    <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="9.5" stroke={HEISEI.colors.text} strokeWidth={1.8} />
      <Path
        d="M12 8v8M8 12h8"
        stroke={HEISEI.colors.text}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  </Pressable>
);

export default function App() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [products, setProducts] = useState<AppProduct[]>([]);
  const [usageLogs, setUsageLogs] = useState<Record<string, string[]>>({});
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [collections, setCollections] = useState<string[]>(['全部', '日常必備', '底妝精選', '晚間修護']);
  const [tab, setTab] = useState<Tab>('dashboard');
  const [sub, setSub] = useState<{ prod: 'all' | 'using' | 'finished'; stat: 'badges' | 'charts'; rec: 'mine' | 'community' }>({
    prod: 'all', stat: 'badges', rec: 'mine'
  });

  const [modal, setModal] = useState<ModalType>('none');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);
  const [form, setForm] = useState(blankProduct());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newCol, setNewCol] = useState('');
  const [detailId, setDetailId] = useState<string | null>(null);

  // 日曆選擇器狀態（支援直接點選年份／月份）
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [calMode, setCalMode] = useState<'day' | 'year' | 'month'>('day');
  const [calCursor, setCalCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const yearOptions = useMemo(() => {
    const startYear = Math.min(2020, calCursor.year - 4);
    const endYear = Math.max(new Date().getFullYear() + 10, calCursor.year + 6);
    const list: number[] = [];
    for (let y = startYear; y <= endYear; y++) list.push(y);
    return list;
  }, [calCursor.year]);

  const openDatePicker = () => {
    const base = form.expiry && /^\d{4}-\d{2}-\d{2}$/.test(form.expiry)
      ? new Date(`${form.expiry}T00:00:00`)
      : new Date();
    setCalCursor({ year: base.getFullYear(), month: base.getMonth() });
    setCalMode('day');
    setShowDatePicker(true);
  };

  const calendarCells = useMemo(() => {
    const { year, month } = calCursor;
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (number | null)[] = Array(firstDay).fill(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [calCursor]);

  const detail = useMemo(
    () => products.find(p => p.id === detailId) || null,
    [products, detailId]
  );

  // 管理頁商品清單：依照加入先後順序排序（新到舊）
  const manageProducts = useMemo(() => {
    return [...products].sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  }, [products]);

  const [reviewTarget, setReviewTarget] = useState<AppProduct | null>(null);
  const [localReview, setLocalReview] = useState({ rating: 5, text: '' });
  const [selectedBadge, setSelectedBadge] = useState<BadgeItem | null>(null);

  const [activeCat, setActiveCat] = useState('全部');

  // 獨立管理新頁面（原生 Modal 由下方滑入）＋ 批次勾選與返回管理頁狀態
  const [showManagePage, setShowManagePage] = useState(false);
  const [returnToManage, setReturnToManage] = useState(false);
  const [manageSelectMode, setManageSelectMode] = useState(false);
  const [selectedManageIds, setSelectedManageIds] = useState<string[]>([]);
  const [showMoveCatModal, setShowMoveCatModal] = useState(false);

  // 獨立「分類編輯」頁面狀態（一排兩個相簿格子、新增／重新命名／刪除、點進查看商品）
  const [showCatEditPage, setShowCatEditPage] = useState(false);
  const [returnToCatEdit, setReturnToCatEdit] = useState(false);
  const [catEditDetailName, setCatEditDetailName] = useState<string | null>(null);
  const [catEditSelectMode, setCatEditSelectMode] = useState(false);
  const [selectedCatEditIds, setSelectedCatEditIds] = useState<string[]>([]);
  const [catModalMode, setCatModalMode] = useState<'none' | 'add' | 'rename'>('none');
  const [catInputText, setCatInputText] = useState('');
  const [renamingCatName, setRenamingCatName] = useState<string | null>(null);

  const openCatEditPage = () => {
    setCatEditDetailName(null);
    setCatEditSelectMode(false);
    setSelectedCatEditIds([]);
    setShowCatEditPage(true);
  };

  const closeCatEditPage = () => {
    setShowCatEditPage(false);
    setCatEditDetailName(null);
    setCatEditSelectMode(false);
    setSelectedCatEditIds([]);
    setCatModalMode('none');
  };

  // 分類內頁的商品清單（新到舊）
  const catEditDetailProducts = useMemo(() => {
    if (!catEditDetailName) return [];
    return manageProducts.filter(p => isInCategory(p, catEditDetailName));
  }, [manageProducts, catEditDetailName]);

  const toggleCatEditSelect = (id: string) => {
    setSelectedCatEditIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  // 新增分類（在分類編輯頁內）
  const handleAddCategoryInPage = () => {
    const t = catInputText.trim();
    if (!t) return;
    if (categories.includes(t)) {
      Alert.alert('分類已存在', `「${t}」已經在分類清單中囉！`);
      return;
    }
    setCategories(prev => [...prev, t]);
    if (!collections.includes(t)) setCollections(prev => [...prev, t]);
    setCatInputText('');
    setCatModalMode('none');
    showToast(`已新增分類「${t}」`);
  };

  // 重新命名分類（同步更新商品的 category 與 collections）
  const handleRenameCategoryInPage = () => {
    const oldName = renamingCatName;
    const newName = catInputText.trim();
    if (!oldName || !newName) return;
    if (oldName === newName) {
      setCatModalMode('none');
      return;
    }
    if (categories.includes(newName)) {
      Alert.alert('名稱重複', `「${newName}」已經存在，請換一個名稱！`);
      return;
    }
    setCategories(prev => prev.map(c => (c === oldName ? newName : c)));
    setCollections(prev => prev.map(c => (c === oldName ? newName : c)));
    setProducts(prev => {
      const next = prev.map(p => ({
        ...p,
        category: p.category === oldName ? newName : p.category,
        collections: Array.isArray(p.collections)
          ? p.collections.map(c => (c === oldName ? newName : c))
          : p.collections
      }));
      if (auth.logged) syncBackend('/api/sync', auth.email, next, true);
      return next;
    });
    if (activeCat === oldName) setActiveCat(newName);
    if (catEditDetailName === oldName) setCatEditDetailName(newName);
    setRenamingCatName(null);
    setCatInputText('');
    setCatModalMode('none');
    showToast(`已將「${oldName}」更名為「${newName}」`);
  };

  // 刪除分類（只移除分類與標籤，商品保留在「全部」）
  const handleDeleteCategory = (catName: string) => {
    Alert.alert(
      '刪除分類',
      `確定要刪除「${catName}」嗎？分類內的商品會保留在「全部」中，不會被刪除。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '刪除',
          style: 'destructive',
          onPress: () => {
            setCategories(prev => prev.filter(c => c !== catName));
            setCollections(prev => prev.filter(c => c !== catName));
            setProducts(prev => {
              const next = prev.map(p => ({
                ...p,
                collections: Array.isArray(p.collections)
                  ? p.collections.filter(c => c !== catName)
                  : p.collections
              }));
              if (auth.logged) syncBackend('/api/sync', auth.email, next, true);
              return next;
            });
            if (activeCat === catName) setActiveCat('全部');
            if (catEditDetailName === catName) setCatEditDetailName(null);
            showToast(`已刪除分類「${catName}」`);
          }
        }
      ]
    );
  };

  // 分類內頁：批次移出此分類
  const handleBatchRemoveFromCat = () => {
    if (!catEditDetailName || !selectedCatEditIds.length) return;
    const count = selectedCatEditIds.length;
    setProducts(prev => {
      const next = prev.map(p => {
        if (!selectedCatEditIds.includes(p.id)) return p;
        return {
          ...p,
          collections: Array.isArray(p.collections)
            ? p.collections.filter(c => c !== catEditDetailName)
            : p.collections,
          category: p.category === catEditDetailName ? '未分類' : p.category
        };
      });
      if (auth.logged) syncBackend('/api/sync', auth.email, next, true);
      return next;
    });
    setSelectedCatEditIds([]);
    setCatEditSelectMode(false);
    showToast(`已從「${catEditDetailName}」移出 ${count} 件商品`);
  };

  // 分類內頁：批次標記已丟棄（finished）
  const handleCatDetailBatchDiscard = () => {
    if (!selectedCatEditIds.length) return;
    const count = selectedCatEditIds.length;
    Alert.alert(
      '標記已丟棄（已空瓶）',
      `確定要將已選取的 ${count} 件商品標記為已空瓶嗎？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '確定標記',
          onPress: () => {
            setProducts(prev => {
              const next = prev.map(p =>
                selectedCatEditIds.includes(p.id) ? { ...p, status: 'finished' as const } : p
              );
              if (auth.logged) syncBackend('/api/sync', auth.email, next, true);
              return next;
            });
            setSelectedCatEditIds([]);
            setCatEditSelectMode(false);
            showToast(`已將 ${count} 件商品標記為已空瓶`);
          }
        }
      ]
    );
  };

  const openManagePage = () => {
    setShowManagePage(true);
  };

  const closeManagePage = () => {
    setShowManagePage(false);
    setManageSelectMode(false);
    setSelectedManageIds([]);
    setShowMoveCatModal(false);
  };

  const toggleManageSelect = (id: string) => {
    setSelectedManageIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  // 從管理頁或分類編輯內頁關閉詳情彈窗時，自動返回原本頁面
  const handleCloseDetail = () => {
    setDetailId(null);
    if (returnToManage) {
      setReturnToManage(false);
      setShowManagePage(true);
    } else if (returnToCatEdit) {
      setReturnToCatEdit(false);
      setShowCatEditPage(true);
    }
  };

  // 批次標記「已丟棄」（B：標記為已空瓶 finished）
  const handleBatchDiscard = () => {
    if (!selectedManageIds.length) return;
    Alert.alert(
      '標記已丟棄（已空瓶）',
      `確定要將已選取的 ${selectedManageIds.length} 件商品標記為已空瓶嗎？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '確定標記',
          onPress: () => {
            const count = selectedManageIds.length;
            setProducts(prev => {
              const next = prev.map(p =>
                selectedManageIds.includes(p.id) ? { ...p, status: 'finished' as const } : p
              );
              if (auth.logged) syncBackend('/api/sync', auth.email, next, true);
              return next;
            });
            setSelectedManageIds([]);
            setManageSelectMode(false);
            showToast(`已將 ${count} 件商品標記為已空瓶`);
          }
        }
      ]
    );
  };

  // 批次「移到某個分類」（B：新增進 collections 標籤，保留原本主分類 category）
  const handleBatchMoveToCategory = (targetCat: string) => {
    if (!selectedManageIds.length) return;
    const count = selectedManageIds.length;
    setProducts(prev => {
      const next = prev.map(p => {
        if (!selectedManageIds.includes(p.id)) return p;
        const curCols = Array.isArray(p.collections) ? p.collections : [];
        if (curCols.includes(targetCat)) return p;
        return { ...p, collections: [...curCols, targetCat] };
      });
      if (auth.logged) syncBackend('/api/sync', auth.email, next, true);
      return next;
    });
    setShowMoveCatModal(false);
    setSelectedManageIds([]);
    setManageSelectMode(false);
    showToast(`已將 ${count} 件商品加入「${targetCat}」分類`);
  };

  const [search, setSearch] = useState('');
  const [myReviewSearch, setMyReviewSearch] = useState('');
  const [bonus, setBonus] = useState(0);
  const [lastCheckInDate, setLastCheckInDate] = useState('');
  const [usedExpKeys, setUsedExpKeys] = useState<string[]>([]);

  // 輕量 Toast 與連續簽到狀態
  const [toastMsg, setToastMsg] = useState('');
  const toastTimer = useRef<any>(null);
  const [streak, setStreak] = useState(1);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(''), 2400);
  };

  const handlePetBunny = () => {
    const lines = [
      '今天適合擦溫柔奶茶色',
      '記得先用快到期的保養品喔',
      '小兔正在陪你整理化妝櫃',
      '今天也辛苦了，好好保養一下'
    ];
    const pick = lines[Math.floor(Math.random() * lines.length)];
    showToast(pick);
  };

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);
  const [myPostIds, setMyPostIds] = useState<string[]>([]);
  const [editingPost, setEditingPost] = useState<CommunityPost | null>(null);
  const [commState, setCommState] = useState({ loading: false, submitting: false, search: '', cat: '全部' });
  const [commForm, setCommForm] = useState(blankReview());

  const [auth, setAuth] = useState({
    logged: false, isReg: false, name: '', email: '', pass: '', api: 'https://noverdue-api.onrender.com', showApi: false
  });

  // 智慧收納盒 Wi-Fi 遠端設定狀態
  const [wifiForm, setWifiForm] = useState({ ssid: '', password: '' });
  const [showWifiPass, setShowWifiPass] = useState(false);
  const [wifiUpdating, setWifiUpdating] = useState(false);
  const [wifiStatusText, setWifiStatusText] = useState('輸入 2.4GHz Wi-Fi 帳密以遠端切換收納盒網路');

  const checked = lastCheckInDate === getTodayStr();

  // 左右滑動切換子分頁手勢
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const swipeResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponderCapture: (_, g) =>
        Math.abs(g.dx) > 15 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 15 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2,
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) < 35) return;
        const dir = g.dx < 0 ? 1 : -1;
        setSub(prev => {
          const cur = tabRef.current;
          if (cur === 'products') {
            const list: ('all' | 'using' | 'finished')[] = ['all', 'using', 'finished'];
            const next = Math.max(0, Math.min(list.length - 1, list.indexOf(prev.prod) + dir));
            return { ...prev, prod: list[next] };
          }
          if (cur === 'stats') {
            const list: ('badges' | 'charts')[] = ['badges', 'charts'];
            const next = Math.max(0, Math.min(list.length - 1, list.indexOf(prev.stat) + dir));
            return { ...prev, stat: list[next] };
          }
          if (cur === 'records') {
            const list: ('mine' | 'community')[] = ['mine', 'community'];
            const next = Math.max(0, Math.min(list.length - 1, list.indexOf(prev.rec) + dir));
            return { ...prev, rec: list[next] };
          }
          return prev;
        });
      }
    })
  ).current;

  // 讀取本機資料
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem('NOVERDUE_DATA');
        if (!raw) return setShowOnboarding(true);
        const d = JSON.parse(raw);
        if (Array.isArray(d.products)) setProducts(d.products);
        if (d.usageLogs && typeof d.usageLogs === 'object') setUsageLogs(pruneUsageLogs(d.usageLogs));
        if (Array.isArray(d.collections)) setCollections(d.collections);
        if (Array.isArray(d.categories) && d.categories.length) setCategories(d.categories);
        if (typeof d.bonus === 'number') setBonus(d.bonus);
        if (typeof d.lastCheckInDate === 'string') setLastCheckInDate(d.lastCheckInDate);
        if (typeof d.streak === 'number') setStreak(d.streak);
        if (Array.isArray(d.likedPostIds)) setLikedPostIds(d.likedPostIds);
        if (Array.isArray(d.myPostIds)) setMyPostIds(d.myPostIds);
        if (Array.isArray(d.usedExpKeys)) setUsedExpKeys(d.usedExpKeys);
        if (d.hasSeenOnboarding) setHasSeenOnboarding(true);
        else setShowOnboarding(true);
      } catch {
        setShowOnboarding(true);
      } finally {
        setIsLoaded(true);
      }
    })();
  }, []);

  // 儲存本機資料
  useEffect(() => {
    if (!isLoaded) return;
    AsyncStorage.setItem('NOVERDUE_DATA', JSON.stringify({
      products, usageLogs, collections, categories, bonus, lastCheckInDate, streak, likedPostIds, myPostIds, usedExpKeys, hasSeenOnboarding
    })).catch(() => {});
  }, [isLoaded, products, usageLogs, collections, categories, bonus, lastCheckInDate, streak, likedPostIds, myPostIds, usedExpKeys, hasSeenOnboarding]);

  // 讓 Firebase 監聽回呼永遠讀到最新的 state
  const productsRef = useRef(products);
  const usedExpKeysRef = useRef(usedExpKeys);
  const authRef = useRef(auth);
  useEffect(() => { productsRef.current = products; }, [products]);
  useEffect(() => { usedExpKeysRef.current = usedExpKeys; }, [usedExpKeys]);
  useEffect(() => { authRef.current = auth; }, [auth]);

  // Firebase Realtime Database 智慧收納盒即時監聽
  useEffect(() => {
    if (!isLoaded) return;
    const boxRef = ref(rtdb, '/');

    const unsubscribe = onValue(
      boxRef,
      async (snapshot) => {
        const rawData = snapshot.val();
        if (!rawData || typeof rawData !== 'object') return;

        const zonesSource = rawData.cabinet || rawData.zones || rawData.box || rawData;
        const rawSynced = await AsyncStorage.getItem(LAST_SYNCED_CYCLES_KEY);
        const syncedMap: Record<string, boolean | number> = rawSynced ? JSON.parse(rawSynced) : {};
        let syncedMapChanged = false;
        const pendingUpdates: { productId: string; diff: number; zoneKey: string }[] = [];

        for (let i = 1; i <= 20; i++) {
          const node =
            zonesSource[`slot_${i}`] ??
            zonesSource[`zone_${i}`] ??
            zonesSource[`zone${i}`] ??
            zonesSource[`grid${i}`] ??
            zonesSource[String(i)];

          if (node === undefined || node === null) continue;
          const zoneKey = `${i}區`;

          // 模式 A：微動開關布林值 { present: true/false }
          if (typeof node === 'object' && typeof node.present === 'boolean') {
            const currentPresent = node.present;
            const prevPresent = syncedMap[zoneKey];

            if (typeof prevPresent !== 'boolean') {
              syncedMap[zoneKey] = currentPresent;
              syncedMapChanged = true;
              continue;
            }

            if (currentPresent !== prevPresent) {
              syncedMap[zoneKey] = currentPresent;
              syncedMapChanged = true;

              if (prevPresent === true && currentPresent === false) {
                const targetProduct = productsRef.current.find(
                  (p) =>
                    normalizeZone(p.zone) === zoneKey &&
                    p.status === 'using' &&
                    !isProductExpired(p)
                );
                if (targetProduct) {
                  pendingUpdates.push({ productId: targetProduct.id, diff: 1, zoneKey });
                }
              }
            }
            continue;
          }

          // 模式 B：累計數字相容邏輯
          const currentCycle =
            typeof node === 'number'
              ? node
              : Number(node.cycleCount ?? node.count ?? node.takeCount ?? node.uses ?? 0);

          if (Number.isNaN(currentCycle)) continue;

          if (typeof syncedMap[zoneKey] !== 'number') {
            syncedMap[zoneKey] = currentCycle;
            syncedMapChanged = true;
            continue;
          }

          const diff = currentCycle - (syncedMap[zoneKey] as number);
          if (diff > 0) {
            syncedMap[zoneKey] = currentCycle;
            syncedMapChanged = true;

            const targetProduct = productsRef.current.find(
              (p) =>
                normalizeZone(p.zone) === zoneKey &&
                p.status === 'using' &&
                !isProductExpired(p)
            );
            if (targetProduct) {
              pendingUpdates.push({ productId: targetProduct.id, diff, zoneKey });
            }
          }
        }

        if (syncedMapChanged) {
          await AsyncStorage.setItem(LAST_SYNCED_CYCLES_KEY, JSON.stringify(syncedMap));
        }

        if (pendingUpdates.length > 0) {
          const today = getTodayStr();
          setUsageLogs((prev) => {
            const list = [...(prev[today] || [])];
            pendingUpdates.forEach((u) => {
              for (let k = 0; k < u.diff; k++) list.push(u.productId);
            });
            return pruneUsageLogs({ ...prev, [today]: list });
          });

          setProducts((prev) => {
            const next = prev.map((p) => {
              const hit = pendingUpdates.find((u) => u.productId === p.id);
              if (!hit) return p;
              const nextCount = (p.useCount || 0) + hit.diff;

              const expKey = `use_${p.id}_${today}`;
              if (!usedExpKeysRef.current.includes(expKey)) {
                setUsedExpKeys((keys) => (keys.includes(expKey) ? keys : [...keys, expKey]));
                setBonus((b) => b + 5);
              }

              showToast(`📦 ${hit.zoneKey}「${p.name}」自動計次（累計 ${nextCount} 次）`);
              return { ...p, useCount: nextCount };
            });

            if (authRef.current.logged) {
              fetch(`${authRef.current.api.replace(/\/$/, '')}/api/sync`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: authRef.current.email.trim(), products: next })
              }).catch(() => {});
            }
            return next;
          });
        }
      },
      (error) => {
        console.error('[Firebase RTDB 監聽錯誤]:', error);
      }
    );

    return () => unsubscribe();
  }, [isLoaded]);

  // 監聽 ESP32 遠端換網觸發狀態 (/config/wifi/update_trigger)
  useEffect(() => {
    if (!isLoaded) return;
    const triggerRef = ref(rtdb, '/config/wifi/update_trigger');
    const unsubscribe = onValue(triggerRef, (snapshot) => {
      const triggered = snapshot.val();
      if (triggered === true) {
        setWifiStatusText('指令已送出，等待收納盒接收並重啟...');
      } else if (triggered === false && wifiUpdating) {
        setWifiUpdating(false);
        setWifiStatusText('收納盒已收到新 Wi-Fi 並開始重新連線！');
        showToast('已成功傳送 Wi-Fi 設定給收納盒');
      }
    });
    return () => unsubscribe();
  }, [isLoaded, wifiUpdating]);

  // 寫入新 Wi-Fi 帳密至 Firebase，觸發 ESP32 換網
  const handleUpdateBoxWifi = async () => {
    const ssid = wifiForm.ssid.trim();
    if (!ssid) {
      return Alert.alert('請輸入 Wi-Fi 名稱', 'SSID 不能為空喔！');
    }
    try {
      setWifiUpdating(true);
      setWifiStatusText('正在傳送指令至雲端...');
      await set(ref(rtdb, '/config/wifi'), {
        ssid,
        password: wifiForm.password,
        update_trigger: true
      });
      showToast('已送出換網指令');
    } catch (e) {
      setWifiUpdating(false);
      setWifiStatusText('傳送失敗，請確認網路連線或 Firebase 規則');
      Alert.alert('設定失敗', '無法寫入 Firebase，請檢查網路狀態。');
    }
  };

  const postSheet = (body: object) =>
    fetch(COMMUNITY_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    });

  const fetchCommunityPosts = async () => {
    setCommState(st => ({ ...st, loading: true }));
    try {
      const json = await (await fetch(COMMUNITY_API_URL)).json();
      if (json.success && Array.isArray(json.data)) setPosts(json.data);
    } catch {
      Alert.alert('連線提示', '暫時無法讀取雲端評論，請確認網路連線後再試');
    } finally {
      setCommState(st => ({ ...st, loading: false }));
    }
  };

  useEffect(() => {
    if (tab === 'records' && sub.rec === 'community') fetchCommunityPosts();
  }, [tab, sub.rec]);

  const openProductForm = (target?: AppProduct) => {
    setEditingId(target ? target.id : null);
    setForm(target ? { ...target } : blankProduct(activeCat !== '全部' ? activeCat : categories[0] || '口紅'));
    setModal('productForm');
  };

  const openCommunityForm = () => {
    if (!products.length) {
      return Alert.alert('化妝櫃還是空的喔', '請先新增至少一件商品，才能選擇商品發表實測評論！', [
        { text: '取消', style: 'cancel' },
        { text: '前往新增', onPress: () => openProductForm() }
      ]);
    }
    setEditingPost(null);
    setCommForm(blankReview(products[0].id));
    setModal('community');
  };

  const openEditCommunityPost = (post: CommunityPost) => {
    setEditingPost(post);
    setCommForm({
      productId: '',
      anonName: post.anonName === '匿名美妝控' ? '' : (post.anonName || ''),
      persona: post.persona || '混肌代表',
      rating: post.rating || 5,
      tags: Array.isArray(post.tags) ? post.tags : [],
      text: post.text || ''
    });
    setModal('community');
  };

  const handlePublishReview = async () => {
    if (!commForm.text.trim()) return Alert.alert('請填寫總評論心得');

    // 編輯既有的自己的評論
    if (editingPost) {
      setCommState(st => ({ ...st, submitting: true }));
      const updatedFields = {
        anonName: commForm.anonName.trim() || '匿名美妝控',
        persona: commForm.persona,
        rating: commForm.rating,
        tags: commForm.tags,
        text: commForm.text.trim()
      };
      try {
        const json = await (await postSheet({
          action: 'edit',
          id: editingPost.id,
          ...updatedFields
        })).json();
        if (json.success) {
          setPosts(prev => prev.map(p => (p.id === editingPost.id ? { ...p, ...updatedFields } : p)));
          setEditingPost(null);
          setModal('none');
          showToast('已更新實測評論');
        } else {
          Alert.alert('更新失敗', '請確認 Google Apps Script 已支援 edit 功能');
        }
      } catch {
        Alert.alert('網路錯誤', '無法連線至 Google 試算表，請檢查網路狀態');
      } finally {
        setCommState(st => ({ ...st, submitting: false }));
      }
      return;
    }

    // 新增評論
    const targetProd = products.find(p => p.id === commForm.productId);
    if (!targetProd) return Alert.alert('請選擇要評論的商品');

    setCommState(st => ({ ...st, submitting: true }));
    const payload = {
      id: Date.now().toString(),
      anonName: commForm.anonName.trim() || '匿名美妝控',
      persona: commForm.persona,
      brand: targetProd.brand,
      name: targetProd.name,
      category: targetProd.category,
      rating: commForm.rating,
      tags: commForm.tags,
      text: commForm.text.trim()
    };

    try {
      const json = await (await postSheet(payload)).json();
      if (json.success) {
        setPosts(prev => [{ ...payload, timestamp: new Date().toISOString(), likes: 0 }, ...prev]);
        setMyPostIds(prev => (prev.includes(payload.id) ? prev : [...prev, payload.id]));
        setModal('none');
        showToast('已發佈至雲端社群牆');
      } else {
        Alert.alert('發佈失敗', 'Google 試算表寫入異常，請稍後再試');
      }
    } catch {
      Alert.alert('網路錯誤', '無法連線至 Google 試算表，請檢查網路狀態');
    } finally {
      setCommState(st => ({ ...st, submitting: false }));
    }
  };

  const handleDeleteCommunityPost = (post: CommunityPost) => {
    Alert.alert(
      '刪除評論',
      `確定要刪除「${post.brand} ${post.name}」的這篇實測評論嗎？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '刪除',
          style: 'destructive',
          onPress: async () => {
            try {
              const json = await (await postSheet({ action: 'delete', id: post.id })).json();
              if (json.success) {
                setPosts(prev => prev.filter(p => p.id !== post.id));
                setMyPostIds(prev => prev.filter(id => id !== post.id));
                showToast('已刪除評論');
              } else {
                Alert.alert('刪除失敗', '請確認 Google Apps Script 已支援 delete 功能');
              }
            } catch {
              Alert.alert('網路錯誤', '無法連線至 Google 試算表，請檢查網路狀態');
            }
          }
        }
      ]
    );
  };

  const handleLikePost = (post: CommunityPost) => {
    const liked = likedPostIds.includes(post.id);
    const delta = liked ? -1 : 1;
    setLikedPostIds(prev => (liked ? prev.filter(id => id !== post.id) : [...prev, post.id]));
    setPosts(prev => prev.map(p => (p.id === post.id ? { ...p, likes: Math.max(0, p.likes + delta) } : p)));
    postSheet({ action: 'like', id: post.id, delta }).catch(() => {});
  };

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
    if (!provider && (!mail.includes('@') || auth.pass.length < 4)) {
      return Alert.alert('帳號或密碼格式錯誤', '請輸入有效 Email 與至少 4 碼密碼');
    }
    setAuth(a => ({ ...a, logged: true, email: mail, name: a.name.trim() || mail.split('@')[0] }));
    syncBackend('/api/sync', mail, products, false);
  };

  const saveProduct = () => {
    if (!form.brand.trim() || !form.name.trim()) return Alert.alert('請填寫品牌與品名');
    const next: AppProduct[] = editingId
      ? products.map(p => (p.id === editingId ? { ...p, ...form } : p))
      : [{ ...form, id: Date.now().toString(), createdAt: new Date().toISOString() }, ...products];
    setProducts(next);
    if (auth.logged) syncBackend('/api/sync', auth.email, next, true);
    setModal('none');
    setEditingId(null);
    showToast(editingId ? '已更新商品資訊' : '已新增至化妝櫃');
    if (returnToManage) {
      setReturnToManage(false);
      setShowManagePage(true);
    } else if (returnToCatEdit) {
      setReturnToCatEdit(false);
      setShowCatEditPage(true);
    }
  };

  const capturePhoto = async (mode: 'camera' | 'library') => {
    try {
      const perm = mode === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== 'granted') return Alert.alert('需要權限', '請至手機設定允許存取相機或相簿');
      const res = mode === 'camera'
        ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
      if (!res.canceled && res.assets?.[0]) setForm(prev => ({ ...prev, photo: res.assets[0].uri }));
    } catch {
      Alert.alert('無法開啟相機或相簿');
    }
  };

  const using = products.filter(p => p.status === 'using');
  const finished = products.filter(p => p.status === 'finished');
  const pending = using.filter(p => getDaysLeft(p.expiry) <= 30);
  const rated = products.filter(p => typeof p.rating === 'number');
  const avg = rated.length ? (rated.reduce((sum, p) => sum + (p.rating || 0), 0) / rated.length).toFixed(1) : '0.0';

  // 我的評價分頁資料：拆成「已評價」與「待補心得的空瓶」，並支援商品名稱搜尋
  const myReviewQuery = myReviewSearch.trim().toLowerCase();
  const reviewedItems = useMemo(
    () =>
      products.filter(
        p =>
          ((typeof p.rating === 'number' && p.rating > 0) || !!String(p.review || '').trim()) &&
          (!myReviewQuery || `${p.brand} ${p.name} ${p.review || ''}`.toLowerCase().includes(myReviewQuery))
      ),
    [products, myReviewQuery]
  );
  const unreviewedFinished = useMemo(
    () =>
      products.filter(
        p =>
          p.status === 'finished' &&
          !p.rating &&
          !String(p.review || '').trim() &&
          (!myReviewQuery || `${p.brand} ${p.name}`.toLowerCase().includes(myReviewQuery))
      ),
    [products, myReviewQuery]
  );

  // ================= 統計頁數據計算 =================
  const statsData = useMemo(() => {
    const totalUses = products.reduce((sum, p) => sum + (p.useCount || 0), 0);

    const timestamps = products
      .map(p => (p.createdAt ? new Date(p.createdAt).getTime() : NaN))
      .filter(t => !Number.isNaN(t));
    const earliestTs = timestamps.length ? Math.min(...timestamps) : Date.now();
    const recordDays = Math.max(1, Math.floor((Date.now() - earliestTs) / 86400000) + 1);
    const estMonthlyUses = Math.round((totalUses / recordDays) * 30);

    const currentMonthPrefix = getTodayStr().slice(0, 7);
    const cutoff30 = new Date();
    cutoff30.setDate(cutoff30.getDate() - 29);
    const cutoff30Str = `${cutoff30.getFullYear()}-${String(cutoff30.getMonth() + 1).padStart(2, '0')}-${String(cutoff30.getDate()).padStart(2, '0')}`;

    let monthUses = 0;
    let last30Uses = 0;
    const usedIdsThisMonth = new Set<string>();

    Object.entries(usageLogs).forEach(([dateKey, ids]) => {
      if (!Array.isArray(ids)) return;
      if (dateKey.startsWith(currentMonthPrefix)) {
        monthUses += ids.length;
        ids.forEach(id => usedIdsThisMonth.add(id));
      }
      if (dateKey >= cutoff30Str) {
        last30Uses += ids.length;
      }
    });

    const usingIds = new Set(using.map(p => p.id));
    const activeUsedThisMonth = Array.from(usedIdsThisMonth).filter(id => usingIds.has(id)).length;
    const monthlyUsageRate = using.length ? Math.round((activeUsedThisMonth / using.length) * 100) : 0;

    const top3 = [...products]
      .filter(p => (p.useCount || 0) > 0)
      .sort((a, b) => (b.useCount || 0) - (a.useCount || 0))
      .slice(0, 3);

    const coldItems = using.filter(p => (p.useCount || 0) === 0);

    const catCountMap: Record<string, number> = {};
    products.forEach(p => {
      catCountMap[p.category] = (catCountMap[p.category] || 0) + 1;
    });
    const categoryStats = Object.entries(catCountMap)
      .map(([name, count], idx) => ({
        name,
        count,
        pct: products.length ? Math.round((count / products.length) * 100) : 0,
        color: CAT_BAR_COLORS[idx % CAT_BAR_COLORS.length]
      }))
      .sort((a, b) => b.count - a.count)
      .map((item, idx) => ({ ...item, color: CAT_BAR_COLORS[idx % CAT_BAR_COLORS.length] }));

    const emptyRate = products.length ? Math.round((finished.length / products.length) * 100) : 0;

    return {
      totalUses,
      recordDays,
      estMonthlyUses,
      monthUses,
      last30Uses,
      monthlyUsageRate,
      activeUsedThisMonth,
      top3,
      coldItems,
      categoryStats,
      emptyRate
    };
  }, [products, using, finished, usageLogs]);

  const badges = useMemo(() => {
    const countCat = (c: string) => products.filter(p => p.category === c).length;
    return [
      { animal: 'cat' as const, name: '初入美妝', desc: '收藏第 1 件商品', value: products.length, target: 1, tone: 'pink' as const },
      { animal: 'dog' as const, name: '底妝研究員', desc: '收藏 5 件底妝', value: countCat('粉底液'), target: 5, tone: 'melon' as const },
      { animal: 'fox' as const, name: '唇彩控', desc: '收藏 5 件口紅', value: countCat('口紅'), target: 5, tone: 'pink' as const },
      { animal: 'hamster' as const, name: '腮紅收藏家', desc: '收藏 5 件腮紅', value: countCat('腮紅'), target: 5, tone: 'yellow' as const },
      { animal: 'owl' as const, name: '眼妝玩家', desc: '收藏 5 盤眼影', value: countCat('眼影盤'), target: 5, tone: 'lilac' as const },
      { animal: 'bird' as const, name: '心得編輯', desc: '完成 5 筆評分心得', value: products.filter(p => Number(p.rating) > 0 && String(p.review || '').trim()).length, target: 5, tone: 'sky' as const },
      { animal: 'pig' as const, name: '整理達人', desc: '建立 3 個自訂分類', value: collections.filter(c => c !== '全部').length, target: 3, tone: 'melon' as const },
      { animal: 'crab' as const, name: '美妝典藏家', desc: '收藏總數達 30 件', value: products.length, target: 30, tone: 'yellow' as const }
    ].map(b => ({ ...b, isUnlocked: b.value >= b.target, progress: Math.min(100, Math.round((b.value / b.target) * 100)) }));
  }, [products, collections]);

  const unlocked = badges.filter(b => b.isUnlocked).length;
  const exp = products.length * 15 + finished.length * 30 + unlocked * 25 + bonus;
  const lv = Math.floor(exp / 100) + 1;
  const lvTitle = ['哈密瓜汽水兔', '四葉草幸運兔', '粉彩星星兔', '平成美妝女王'][Math.min(lv - 1, 3)];

  // 商品頁篩選：支援比對主分類或 collections 標籤
  const visibleProducts = products.filter(p =>
    (sub.prod === 'all' || p.status === sub.prod) &&
    isInCategory(p, activeCat) &&
    (!search || `${p.brand}${p.name}${p.category}`.toLowerCase().includes(search.toLowerCase()))
  );

  const visiblePosts = posts.filter(p => {
    const q = commState.search.trim().toLowerCase();
    return (commState.cat === '全部' || p.category === commState.cat) &&
      (!q || `${p.brand} ${p.name} ${p.category} ${p.anonName} ${p.persona} ${p.tags.join(' ')} ${p.text}`.toLowerCase().includes(q));
  });

  const todayStr = getTodayStr();

  return (
    <SafeAreaProvider>
      <View style={s.safe}>
        <HeiseiBackdrop />
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
          <View style={{ flex: 1 }}>
            <StatusBar barStyle="dark-content" />

            <View style={s.topBar}>
              {tab === 'dashboard' && <Text style={s.homeTitle}>首頁</Text>}
              {tab === 'products' && (
                <FlatTabs
                  items={[['all', '全部'], ['using', '使用中'], ['finished', '已空瓶']]}
                  current={sub.prod}
                  onChange={prod => setSub(v => ({ ...v, prod }))}
                />
              )}
              {tab === 'stats' && (
                <FlatTabs
                  items={[['badges', '徽章'], ['charts', '統計']]}
                  current={sub.stat}
                  onChange={stat => setSub(v => ({ ...v, stat }))}
                />
              )}
              {tab === 'records' && (
                <FlatTabs
                  items={[['mine', '我的'], ['community', '社群']]}
                  current={sub.rec}
                  onChange={rec => setSub(v => ({ ...v, rec }))}
                />
              )}
              {tab === 'profile' && <Text style={s.homeTitle}>我的</Text>}
              <PlusButton onPress={() => openProductForm()} />
            </View>

            <KeyboardAvoidingView
              style={{ flex: 1 }}
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              {...swipeResponder.panHandlers}
            >
              <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: 28 }}
              >
                {/* 1. 首頁 */}
                {tab === 'dashboard' && (
                  <>
                    <TamagotchiWidget
                      lv={lv}
                      title={lvTitle}
                      exp={exp}
                      checked={checked}
                      expiryCount={pending.length}
                      streak={streak}
                      onPet={handlePetBunny}
                      onCheckIn={() => {
                        if (checked) {
                          showToast('今天已經簽到過囉');
                          return;
                        }
                        setLastCheckInDate(getTodayStr());
                        setBonus(v => v + 20);
                        setStreak(prev => prev + 1);
                        showToast('收到 +20 EXP，明天見！');
                      }}
                    />
                    <View style={s.grid}>
                      {([
                        ['使用中', using.length, 'melon', () => { setSub(v => ({ ...v, prod: 'using' })); setTab('products'); }],
                        ['30天到期', pending.length, 'pink', () => setModal('expiry')],
                        ['已空瓶', finished.length, 'yellow', () => { setSub(v => ({ ...v, prod: 'finished' })); setTab('products'); }],
                        ['平均評分', avg, 'lilac', () => setTab('records')]
                      ] as [string, string | number, Tone, () => void][]).map(([k, v, t, onTap]) => {
                        const isExpiryAlert = k === '30天到期' && Number(v) > 0;
                        return (
                          <Pressable
                            key={k}
                            onPress={onTap}
                            style={({ pressed }) => [
                              { width: '48.2%' },
                              pressed && { transform: [{ scale: 0.96 }], opacity: 0.9 }
                            ]}
                          >
                            <PastelCard tone={t} style={[s.statBox, { width: '100%' }]}>
                              <View style={s.row}>
                                <Text style={s.sub}>{k}</Text>
                                {isExpiryAlert && <View style={s.alertDot} />}
                              </View>
                              <Text style={[s.num, isExpiryAlert && { color: HEISEI.colors.danger }]}>{v}</Text>
                            </PastelCard>
                          </Pressable>
                        );
                      })}
                    </View>
                    <DailyOmikuji cosmetics={using} onOpenProduct={p => setDetailId(p.id)} onGoAdd={() => openProductForm()} />
                  </>
                )}

                {/* 2. 我的化妝櫃 */}
                {tab === 'products' && (
                  <>
                    <SearchPill value={search} onChangeText={setSearch} placeholder="搜尋商品或分類..." />

                    <View style={s.secRow}>
                      <Text style={s.secTitle}>✦ 我的分類</Text>
                      <Pressable
                        onPress={openCatEditPage}
                        style={({ pressed }) => [s.addCatPill, pressed && { opacity: 0.65 }]}
                      >
                        <Text style={s.pillTxt}>查看全部</Text>
                      </Pressable>
                    </View>

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 16 }}>
                      {categories.slice(0, 4).map((cat, idx) => {
                        const isSelected = activeCat === cat;
                        const coverPhoto = products.find(p => isInCategory(p, cat) && !!p.photo)?.photo;
                        return (
                          <Pressable
                            key={cat}
                            onPress={() => setActiveCat(prev => (prev === cat ? '全部' : cat))}
                            style={({ pressed }) => [
                              { width: '48.2%' },
                              isSelected && { transform: [{ translateY: -2 }] },
                              pressed && { transform: [{ scale: 0.96 }], opacity: 0.88 }
                            ]}
                          >
                            <PixelBox
                              innerStyle={[
                                s.catPreviewCard,
                                {
                                  backgroundColor: isSelected ? HEISEI.colors.ink : '#FFFFFF',
                                  borderColor: isSelected ? HEISEI.colors.ink : HEISEI.colors.border
                                }
                              ]}
                            >
                              <View
                                style={[
                                  s.catMiniThumb,
                                  { backgroundColor: CAT_BAR_COLORS[idx % CAT_BAR_COLORS.length] }
                                ]}
                              >
                                {coverPhoto ? (
                                  <Image source={{ uri: coverPhoto }} style={{ width: '100%', height: '100%' }} />
                                ) : (
                                  <Text style={{ fontSize: 12, fontWeight: '700', color: 'rgba(60,50,40,0.55)' }}>
                                    {cat.slice(0, 2)}
                                  </Text>
                                )}
                              </View>
                              <Text
                                style={[
                                  s.title,
                                  { flex: 1 },
                                  isSelected && { color: '#FFFFFF' }
                                ]}
                                numberOfLines={1}
                              >
                                {cat}
                              </Text>
                            </PixelBox>
                          </Pressable>
                        );
                      })}
                    </View>

                    <View style={s.secRow}>
                      <Text style={s.secTitle}>✦ {activeCat === '全部' ? '全部單品' : activeCat}</Text>
                      <Pressable
                        onPress={openManagePage}
                        style={({ pressed }) => [s.addCatPill, pressed && { opacity: 0.65 }]}
                      >
                        <Text style={s.pillTxt}>管理</Text>
                      </Pressable>
                    </View>

                    {visibleProducts.length ? (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
                        {visibleProducts.map(p => {
                          const isFinished = p.status === 'finished';
                          const isSoon = !isFinished && getDaysLeft(p.expiry) <= 30;
                          return (
                            <Pressable
                              key={p.id}
                              onPress={() => setDetailId(p.id)}
                              style={s.prodCard}
                            >
                              <View style={s.prodImgBox}>
                                {p.photo ? <Image source={{ uri: p.photo }} style={{ width: '100%', height: '100%' }} /> : (
                                  <View style={[s.prodInitialBox, { backgroundColor: p.tone === '冷色調' ? HEISEI.colors.lilac : HEISEI.colors.melon }]}>
                                    <Text style={s.title}>{p.brand.slice(0, 2).toUpperCase() || 'HR'}</Text>
                                  </View>
                                )}

                                <Pressable
                                  onPress={e => {
                                    e.stopPropagation?.();
                                    setProducts(prev => prev.map(x => (x.id === p.id ? { ...x, liked: !x.liked } : x)));
                                    showToast(p.liked ? '已取消收藏' : '已加入最愛');
                                  }}
                                  style={s.favCircle}
                                >
                                  <Ionicons name={p.liked ? 'heart' : 'heart-outline'} size={14} color={p.liked ? HEISEI.colors.danger : HEISEI.colors.text} />
                                </Pressable>
                              </View>
                              <Text style={s.sub} numberOfLines={1}>{p.brand} / {p.category}</Text>
                              <Text style={[s.title, { marginVertical: 3 }]} numberOfLines={1}>{p.name}</Text>
                              <View style={s.row}>
                                <Text style={s.txt}>{p.zone}</Text>
                                <View style={[s.statusPill, isFinished && { backgroundColor: HEISEI.colors.yellow }, isSoon && { backgroundColor: HEISEI.colors.pink }]}>
                                  <Text style={s.pillTxt}>{isFinished ? '已空瓶' : (p.expiry || '使用中')}</Text>
                                </View>
                              </View>
                            </Pressable>
                          );
                        })}
                      </View>
                    ) : (
                      <PastelCard style={s.box}><Text style={[s.muted, { textAlign: 'center', paddingVertical: 14 }]}>尚無符合條件的商品，點擊右上角 + 新增單品</Text></PastelCard>
                    )}
                  </>
                )}

                {/* 3. 使用紀錄與徽章 */}
                {tab === 'stats' && (
                  sub.stat === 'badges' ? (
                    <View style={s.grid}>
                      {badges.map(b => (
                        <Pressable
                          key={b.name}
                          onPress={() => setSelectedBadge(b)}
                          style={({ pressed }) => [
                            s.badgeSlot,
                            pressed && { transform: [{ scale: 0.94 }] }
                          ]}
                        >
                          <EggBadgeButton
                            size={b.isUnlocked ? 92 : 80}
                            isOpen={b.isUnlocked}
                            dim={!b.isUnlocked}
                            accentColor={TONE_BG[b.tone] || '#FFFDF8'}
                          />
                          <Text
                            style={[
                              s.pillTxt,
                              { marginTop: 6, opacity: b.isUnlocked ? 1 : 0.5 }
                            ]}
                            numberOfLines={1}
                          >
                            {b.name}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : (
                    <>
                      {/* 1. 焦點大卡 (Hero Card) + 三欄無框摘要 */}
                      <PastelCard tone="melon" style={s.heroCard}>
                        <View style={s.row}>
                          <Text style={s.heroLabel}>✦ 本月使用品率</Text>
                          <View style={s.heroPill}>
                            <Text style={s.pillTxt}>近30天 {statsData.last30Uses} 次</Text>
                          </View>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 6 }}>
                          <Text style={s.heroNum}>{statsData.monthlyUsageRate}</Text>
                          <Text style={s.heroUnit}>%</Text>
                          <Text style={[s.sub, { marginLeft: 6 }]}>
                            ({statsData.activeUsedThisMonth} / {using.length} 件使用中)
                          </Text>
                        </View>
                        <View style={[s.barTrack, { backgroundColor: 'rgba(255,255,255,0.65)', height: 8, marginTop: 12 }]}>
                          <View style={[s.barFill, { width: `${statsData.monthlyUsageRate}%`, borderRadius: 4 }]} />
                        </View>

                        <View style={s.heroDivider} />
                        <View style={s.heroMetaRow}>
                          <View style={s.heroMetaItem}>
                            <Text style={s.heroMetaVal}>{statsData.monthUses}</Text>
                            <Text style={s.heroMetaLbl}>本月拿取</Text>
                          </View>
                          <View style={s.heroMetaSep} />
                          <View style={s.heroMetaItem}>
                            <Text style={s.heroMetaVal}>~{statsData.estMonthlyUses}</Text>
                            <Text style={s.heroMetaLbl}>預估月頻率</Text>
                          </View>
                          <View style={s.heroMetaSep} />
                          <View style={s.heroMetaItem}>
                            <Text style={s.heroMetaVal}>{statsData.emptyRate}%</Text>
                            <Text style={s.heroMetaLbl}>空瓶率</Text>
                          </View>
                        </View>
                      </PastelCard>

                      {/* 2. 最常使用 Top 3 */}
                      <View style={[s.secRow, { marginTop: 18 }]}>
                        <Text style={s.secTitle}>✦ 愛用品排行 Top 3</Text>
                        <Text style={s.sub}>累計 {statsData.totalUses} 次</Text>
                      </View>
                      {statsData.top3.length ? (
                        <PastelCard style={{ padding: 14, marginBottom: 18 }}>
                          {statsData.top3.map((p, idx) => {
                            const maxUse = statsData.top3[0]?.useCount || 1;
                            const ratio = Math.max(12, Math.round(((p.useCount || 0) / maxUse) * 100));
                            return (
                              <Pressable
                                key={p.id}
                                onPress={() => setDetailId(p.id)}
                                style={[s.rankRow, idx === statsData.top3.length - 1 && { borderBottomWidth: 0, paddingBottom: 4 }]}
                              >
                                <View style={[s.rankBadge, idx === 0 && { backgroundColor: HEISEI.colors.yellow }, idx === 1 && { backgroundColor: '#EFE8DC' }, idx === 2 && { backgroundColor: '#F5EFE6' }]}>
                                  <Text style={s.rankNum}>{idx + 1}</Text>
                                </View>
                                <View style={s.rankThumb}>
                                  {p.photo ? (
                                    <Image source={{ uri: p.photo }} style={{ width: '100%', height: '100%' }} />
                                  ) : (
                                    <Text style={s.sub}>{p.brand.slice(0, 2).toUpperCase() || 'HR'}</Text>
                                  )}
                                </View>
                                <View style={{ flex: 1 }}>
                                  <View style={s.row}>
                                    <Text style={[s.title, { flex: 1, marginRight: 8 }]} numberOfLines={1}>{p.brand} {p.name}</Text>
                                    <Text style={s.rankUseTxt}>{p.useCount || 0} 次</Text>
                                  </View>
                                  <View style={[s.barTrack, { height: 5, marginTop: 6 }]}>
                                    <View style={[s.barFill, { width: `${ratio}%`, backgroundColor: idx === 0 ? '#E8B84B' : HEISEI.colors.ink }]} />
                                  </View>
                                </View>
                              </Pressable>
                            );
                          })}
                        </PastelCard>
                      ) : (
                        <PastelCard style={[s.box, { marginBottom: 18 }]}>
                          <Text style={[s.muted, { textAlign: 'center', paddingVertical: 8 }]}>尚未有拿取紀錄，智慧收納盒感應使用後將自動排行</Text>
                        </PastelCard>
                      )}

                      {/* 3. 品類組成（iPhone 儲存空間風格堆疊彩條） */}
                      <View style={s.secRow}>
                        <Text style={s.secTitle}>✦ 化妝櫃品類組成</Text>
                        <Text style={s.sub}>共 {products.length} 件</Text>
                      </View>
                      <PastelCard style={{ padding: 16, marginBottom: 18 }}>
                        {statsData.categoryStats.length ? (
                          <>
                            <View style={s.stackedBar}>
                              {statsData.categoryStats.map((item, idx) => (
                                <View
                                  key={item.name}
                                  style={{
                                    flex: item.count,
                                    backgroundColor: item.color,
                                    marginRight: idx === statsData.categoryStats.length - 1 ? 0 : 2
                                  }}
                                />
                              ))}
                            </View>
                            <View style={s.legendGrid}>
                              {statsData.categoryStats.map(item => (
                                <View key={item.name} style={s.legendItem}>
                                  <View style={[s.legendDot, { backgroundColor: item.color }]} />
                                  <Text style={[s.txt, { flex: 1 }]} numberOfLines={1}>{item.name}</Text>
                                  <Text style={s.sub}>{item.count} ({item.pct}%)</Text>
                                </View>
                              ))}
                            </View>
                          </>
                        ) : (
                          <Text style={[s.muted, { textAlign: 'center', paddingVertical: 8 }]}>新增商品後即可查看各品類佔比</Text>
                        )}
                      </PastelCard>

                      {/* 4. 冷宮警示（橫向滑動卡片） */}
                      <View style={s.secRow}>
                        <Text style={s.secTitle}>✦ 冷宮警示</Text>
                        <Text style={[s.sub, statsData.coldItems.length > 0 && { color: HEISEI.colors.danger }]}>
                          {statsData.coldItems.length} 件尚未使用
                        </Text>
                      </View>
                      {statsData.coldItems.length ? (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
                          {statsData.coldItems.map(p => (
                            <Pressable key={p.id} onPress={() => setDetailId(p.id)} style={s.coldCard}>
                              <View style={s.coldImgBox}>
                                {p.photo ? (
                                  <Image source={{ uri: p.photo }} style={{ width: '100%', height: '100%' }} />
                                ) : (
                                  <Text style={s.title}>{p.brand.slice(0, 2).toUpperCase() || 'HR'}</Text>
                                )}
                                <View style={s.coldTag}>
                                  <Text style={s.coldTagTxt}>0 次</Text>
                                </View>
                              </View>
                              <Text style={s.sub} numberOfLines={1}>{p.brand}</Text>
                              <Text style={[s.title, { marginTop: 2 }]} numberOfLines={1}>{p.name}</Text>
                            </Pressable>
                          ))}
                        </ScrollView>
                      ) : (
                        <PastelCard style={[s.box, { marginBottom: 20 }]}>
                          <Text style={[s.muted, { textAlign: 'center', paddingVertical: 6 }]}>太棒了！所有使用中的單品都有被好好寵幸</Text>
                        </PastelCard>
                      )}

                      {/* 5. 已空瓶使用紀錄 */}
                      <Text style={[s.secTitle, { marginBottom: 10 }]}>✦ 已空瓶使用紀錄</Text>
                      {finished.length ? finished.map(p => <ProductRowCard key={p.id} p={p} onPress={x => setDetailId(x.id)} />) : (
                        <PastelCard style={s.box}><Text style={s.muted}>尚未有空瓶紀錄，可在商品詳細資料中標記空瓶</Text></PastelCard>
                      )}
                    </>
                  )
                )}

                {/* 4. 評價與靈感 */}
                {tab === 'records' && (
                  sub.rec === 'mine' ? (
                    <>
                      {/* 商品名稱搜尋列 */}
                      <SearchPill
                        value={myReviewSearch}
                        onChangeText={setMyReviewSearch}
                        placeholder="搜尋商品名稱、品牌或心得..."
                      />

                      {/* 頂部極簡摘要列 */}
                      <View style={s.myReviewSummary}>
                        <Text style={s.sub}>
                          已寫 <Text style={s.myReviewSummaryBold}>{reviewedItems.length}</Text> 篇心得
                          {' · '}
                          平均 <Text style={s.myReviewSummaryBold}>{avg}</Text> 星
                        </Text>
                      </View>

                      {/* 已評價心得筆記卡片（左側大商品圖＋右側星星/評論/商品名稱） */}
                      {reviewedItems.length ? (
                        reviewedItems.map(p => (
                          <Pressable
                            key={p.id}
                            onPress={() => {
                              setReviewTarget(p);
                              setLocalReview({ rating: p.rating || 5, text: p.review || '' });
                            }}
                            style={({ pressed }) => [
                              { marginBottom: 12 },
                              pressed && { opacity: 0.92 }
                            ]}
                          >
                            <PastelCard style={s.myReviewCard}>
                              <View style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
                                {/* 左側放大商品圖 */}
                                <Pressable
                                  onPress={e => {
                                    e.stopPropagation?.();
                                    setDetailId(p.id);
                                  }}
                                  style={s.myReviewLargeThumb}
                                >
                                  {p.photo ? (
                                    <Image source={{ uri: p.photo }} style={{ width: '100%', height: '100%' }} />
                                  ) : (
                                    <Text style={{ fontSize: 16, fontWeight: '700', color: HEISEI.colors.textMuted }}>
                                      {p.brand.slice(0, 2).toUpperCase() || 'HR'}
                                    </Text>
                                  )}
                                </Pressable>

                                {/* 右側：星星、評論文字、商品名稱膠囊 */}
                                <View style={{ flex: 1 }}>
                                  <View style={s.row}>
                                    <View style={{ flexDirection: 'row', gap: 2 }}>
                                      {[1, 2, 3, 4, 5].map(n => (
                                        <Ionicons
                                          key={n}
                                          name={n <= (p.rating || 0) ? 'star' : 'star-outline'}
                                          size={17}
                                          color={n <= (p.rating || 0) ? '#F4C64E' : '#D6C9B8'}
                                        />
                                      ))}
                                    </View>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                      {p.status === 'finished' && (
                                        <View style={[s.statusPill, { backgroundColor: HEISEI.colors.yellow, paddingHorizontal: 8, paddingVertical: 2 }]}>
                                          <Text style={s.pillTxt}>已空瓶</Text>
                                        </View>
                                      )}
                                      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                                        <Path
                                          d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"
                                          stroke={HEISEI.colors.textMuted}
                                          strokeWidth={1.8}
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        />
                                      </Svg>
                                    </View>
                                  </View>

                                  <Text
                                    style={[
                                      s.myReviewBody,
                                      !String(p.review || '').trim() && { color: HEISEI.colors.textMuted, fontStyle: 'italic' }
                                    ]}
                                  >
                                    {String(p.review || '').trim() || '已評分，點擊補上文字心得...'}
                                  </Text>

                                  <Pressable
                                    onPress={e => {
                                      e.stopPropagation?.();
                                      setDetailId(p.id);
                                    }}
                                    style={s.myReviewProdChip}
                                  >
                                    <Text style={[s.sub, { flex: 1, color: HEISEI.colors.text }]} numberOfLines={1}>
                                      {p.brand} · {p.name}
                                    </Text>
                                    <Ionicons name="chevron-forward" size={14} color={HEISEI.colors.textMuted} />
                                  </Pressable>
                                </View>
                              </View>
                            </PastelCard>
                          </Pressable>
                        ))
                      ) : (
                        <PastelCard style={s.box}>
                          <Text style={[s.muted, { textAlign: 'center', paddingVertical: 12 }]}>
                            {myReviewQuery
                              ? '找不到符合搜尋條件的心得喔'
                              : '還沒有寫下任何心得喔\n點擊化妝櫃裡任一商品的「心得」按鈕開始記錄吧'}
                          </Text>
                        </PastelCard>
                      )}

                      {/* 底部：待補心得的空瓶 */}
                      {unreviewedFinished.length > 0 && (
                        <View style={{ marginTop: 10 }}>
                          <Text style={[s.secTitle, { marginBottom: 10 }]}>✦ 待補心得的空瓶</Text>
                          {unreviewedFinished.map(p => (
                            <Pressable
                              key={p.id}
                              onPress={() => {
                                setReviewTarget(p);
                                setLocalReview({ rating: 5, text: '' });
                              }}
                              style={s.emptyDraftCard}
                            >
                              <Ionicons name="sparkles-outline" size={16} color={HEISEI.colors.textMuted} />
                              <Text style={[s.sub, { flex: 1 }]} numberOfLines={1}>
                                你空瓶了「{p.brand} {p.name}」，點擊記錄使用感受
                              </Text>
                              <Ionicons name="add-circle-outline" size={18} color={HEISEI.colors.ink} />
                            </Pressable>
                          ))}
                        </View>
                      )}
                    </>
                  ) : (
                    <>
                      <SearchPill value={commState.search} onChangeText={t => setCommState(st => ({ ...st, search: t }))} placeholder="搜尋品牌、品名、標籤或心得..." />
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                        {['全部', ...categories].map(cat => (
                          <Pressable key={cat} onPress={() => setCommState(st => ({ ...st, cat }))} style={[s.chipPill, commState.cat === cat && s.chipPillActive, { marginRight: 7 }]}>
                            <Text style={[s.chipTxt, commState.cat === cat && s.chipTxtActive]}>{cat}</Text>
                          </Pressable>
                        ))}
                      </ScrollView>

                      <View style={[s.row, { marginBottom: 10 }]}>
                        <Text style={s.secTitle}>✦ 匿名實測 ({visiblePosts.length})</Text>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <CandyButton small tone="cream" label={commState.loading ? '讀取中...' : '重新整理'} onPress={fetchCommunityPosts} />
                          <CandyButton small tone="melon" label="+ 發表實測" onPress={openCommunityForm} />
                        </View>
                      </View>

                      {commState.loading && !posts.length ? (
                        <PastelCard style={[s.box, { alignItems: 'center', paddingVertical: 28 }]}>
                          <ActivityIndicator color={HEISEI.colors.text} />
                          <Text style={[s.sub, { marginTop: 8 }]}>正在從雲端讀取最新實測評論...</Text>
                        </PastelCard>
                      ) : visiblePosts.length ? (
                        visiblePosts.map(c => {
                          const isLiked = likedPostIds.includes(c.id);
                          const isMine = myPostIds.includes(c.id);
                          return (
                            <PastelCard key={c.id} tone="cream" style={s.postCard}>
                              <View style={s.authorRow}>
                                <View style={s.avatarCircle}><Text style={s.title}>{(c.anonName || '匿').slice(0, 1)}</Text></View>
                                <View style={{ flex: 1 }}>
                                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                    <Text style={s.title}>{c.anonName || '匿名美妝控'}</Text>
                                    <View style={s.personaBadge}><Text style={s.pillTxt}>{c.persona || '混肌代表'}</Text></View>
                                  </View>
                                  <Text style={s.sub}>{formatPostTime(c.timestamp)}</Text>
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                  <View style={{ flexDirection: 'row', gap: 2 }}>
                                    {[1, 2, 3, 4, 5].map(n => (
                                      <Ionicons key={n} name={n <= c.rating ? 'star' : 'star-outline'} size={14} color={n <= c.rating ? '#F4C64E' : '#D6C9B8'} />
                                    ))}
                                  </View>
                                  {isMine && (
                                    <Pressable
                                      onPress={() => {
                                        Alert.alert(
                                          '管理這篇評論',
                                          '請選擇要執行的操作',
                                          [
                                            { text: '編輯評論', onPress: () => openEditCommunityPost(c) },
                                            { text: '刪除評論', style: 'destructive', onPress: () => handleDeleteCommunityPost(c) },
                                            { text: '取消', style: 'cancel' }
                                          ]
                                        );
                                      }}
                                      hitSlop={8}
                                      style={{ paddingLeft: 2, paddingVertical: 2 }}
                                    >
                                      <Ionicons name="ellipsis-horizontal" size={18} color={HEISEI.colors.textMuted} />
                                    </Pressable>
                                  )}
                                </View>
                              </View>
                              <View style={s.prodTagBox}>
                                <View style={s.catMiniBadge}><Text style={s.pillTxt}>{c.category}</Text></View>
                                <Text style={[s.txt, { flex: 1 }]} numberOfLines={1}>{c.brand} · {c.name}</Text>
                              </View>
                              {!!c.tags?.length && (
                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                                  {c.tags.map(t => <View key={t} style={s.reviewTagPill}><Text style={s.pillTxt}>#{t}</Text></View>)}
                                </View>
                              )}
                              <Text style={s.bodyTxt}>{c.text}</Text>
                              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 }}>
                                <Pressable onPress={() => handleLikePost(c)} style={[s.likeBtn, isLiked && { backgroundColor: 'rgba(246, 180, 200, 0.65)' }]}>
                                  <Ionicons name={isLiked ? 'heart' : 'heart-outline'} size={13} color={isLiked ? HEISEI.colors.danger : HEISEI.colors.text} />
                                  <Text style={s.pillTxt}>有幫助 {c.likes}</Text>
                                </Pressable>
                              </View>
                            </PastelCard>
                          );
                        })
                      ) : (
                        <PastelCard style={s.box}>
                          <Text style={[s.muted, { textAlign: 'center', paddingVertical: 16 }]}>目前還沒有符合條件的實測評論{'\n'}點擊右上角「+ 發表實測」搶先分享第一篇心得！</Text>
                        </PastelCard>
                      )}
                    </>
                  )
                )}

                {/* 5. 我的通行證 */}
                {tab === 'profile' && (
                  <>
                    {/* 智慧收納盒 Wi-Fi 獨立設定區（登入前後皆可設定） */}
                    <PastelCard tone="sky" style={{ padding: 18, marginBottom: 14 }}>
                      <View style={[s.row, { marginBottom: 8 }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Ionicons name="wifi" size={18} color={HEISEI.colors.text} />
                          <Text style={s.secTitle}>智慧收納盒 Wi-Fi</Text>
                        </View>
                        <View style={s.statusPill}>
                          <Text style={s.pillTxt}>遠端換網</Text>
                        </View>
                      </View>
                      <Text style={[s.sub, { marginBottom: 12 }]}>
                        {wifiStatusText}{'\n'}※ ESP32 僅支援 2.4GHz Wi-Fi（手機熱點請開啟相容性）
                      </Text>

                      <TextInput
                        value={wifiForm.ssid}
                        onChangeText={v => setWifiForm(f => ({ ...f, ssid: v }))}
                        placeholder="Wi-Fi 名稱 (SSID)"
                        placeholderTextColor={HEISEI.colors.textMuted}
                        autoCapitalize="none"
                        style={[s.input, { marginBottom: 8, backgroundColor: '#FFFFFF' }]}
                      />
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                        <TextInput
                          value={wifiForm.password}
                          onChangeText={v => setWifiForm(f => ({ ...f, password: v }))}
                          placeholder="Wi-Fi 密碼（無密碼可留空）"
                          placeholderTextColor={HEISEI.colors.textMuted}
                          secureTextEntry={!showWifiPass}
                          autoCapitalize="none"
                          style={[s.input, { flex: 1, backgroundColor: '#FFFFFF' }]}
                        />
                        <Pressable
                          onPress={() => setShowWifiPass(v => !v)}
                          style={{
                            width: 46, height: 48, borderRadius: 12,
                            backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center'
                          }}
                        >
                          <Ionicons name={showWifiPass ? 'eye-off-outline' : 'eye-outline'} size={20} color={HEISEI.colors.text} />
                        </Pressable>
                      </View>

                      <CandyButton
                        tone="melon"
                        label={wifiUpdating ? '傳送中...' : '更新收納盒網路'}
                        onPress={handleUpdateBoxWifi}
                      />
                    </PastelCard>

                    {!auth.logged ? (
                      <PastelCard style={{ padding: 20, marginTop: 4 }}>
                        <View style={{ alignItems: 'center', marginBottom: 18 }}>
                          <Text style={{ fontSize: 22, fontWeight: '800', letterSpacing: 2, color: HEISEI.colors.text }}>NOVERDUE</Text>
                          <Text style={[s.sub, { marginTop: 6, textAlign: 'center' }]}>登入開啟雲端化妝櫃與 30 天到期自動寄信提醒</Text>
                        </View>
                        {auth.isReg && <TextInput value={auth.name} onChangeText={v => setAuth({ ...auth, name: v })} placeholder="顯示暱稱" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginBottom: 10 }]} />}
                        <TextInput value={auth.email} onChangeText={v => setAuth({ ...auth, email: v })} placeholder="Gmail 信箱" placeholderTextColor={HEISEI.colors.textMuted} keyboardType="email-address" autoCapitalize="none" style={[s.input, { marginBottom: 10 }]} />
                        <TextInput value={auth.pass} onChangeText={v => setAuth({ ...auth, pass: v })} placeholder="密碼（至少 4 碼）" placeholderTextColor={HEISEI.colors.textMuted} secureTextEntry style={s.input} />
                        <CandyButton tone="melon" label={auth.isReg ? '註冊並登入' : '登入帳號'} style={{ marginTop: 14 }} onPress={() => handleLogin()} />
                        <CandyButton tone="cream" label="透過 Apple 帳號繼續" style={{ marginTop: 12, marginBottom: 8 }} onPress={() => handleLogin('Apple')} />
                        <CandyButton tone="pink" label="透過 Google 帳號繼續" onPress={() => handleLogin('Google')} />
                        <Pressable onPress={() => setAuth({ ...auth, isReg: !auth.isReg })} style={{ marginTop: 18, alignItems: 'center' }}>
                          <Text style={s.sub}>{auth.isReg ? '已經有帳號了？立即登入' : '還沒有帳號嗎？註冊新帳號'}</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => setShowOnboarding(true)}
                          style={{ marginTop: 14, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: HEISEI.colors.glassBlue, borderWidth: 1.5, borderColor: HEISEI.colors.border, borderRadius: HEISEI.radius.pill, paddingHorizontal: 14, paddingVertical: 6 }}
                        >
                          <Ionicons name="help-circle-outline" size={14} color={HEISEI.colors.text} />
                          <Text style={s.pillTxt}>重新觀看新手引導</Text>
                        </Pressable>
                      </PastelCard>
                    ) : (
                      <>
                        <PastelCard tone="yellow" style={{ padding: 16, marginBottom: 14 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                            <View style={[s.avatarCircle, { width: 56, height: 56, backgroundColor: HEISEI.colors.cream }]}>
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
                          {([
                            ['立即同步化妝櫃至雲端', () => syncBackend('/api/sync')],
                            ['發送 30 天到期提醒測試信', () => syncBackend('/api/test-notify')],
                            ['匯出備份 JSON', () => Share.share({ message: JSON.stringify({ email: auth.email, products, usageLogs, collections, categories }) })],
                            ['重新觀看新手引導', () => setShowOnboarding(true)],
                            [`設定後端伺服器 IP（目前 ${auth.api}）`, () => setAuth({ ...auth, showApi: !auth.showApi })]
                          ] as [string, () => void][]).map(([label, action], i) => (
                            <Pressable key={label} style={s.aiRow} onPress={action}>
                              <Text style={i === 4 ? s.sub : s.txt}>{label}</Text>
                            </Pressable>
                          ))}
                          {auth.showApi && <TextInput value={auth.api} onChangeText={v => setAuth({ ...auth, api: v })} placeholder="https://noverdue-api.onrender.com" placeholderTextColor={HEISEI.colors.textMuted} autoCapitalize="none" style={[s.input, { marginTop: 8 }]} />}
                          <Pressable style={[s.aiRow, { borderBottomWidth: 0 }]} onPress={() => setAuth({ ...auth, logged: false })}>
                            <Text style={{ color: HEISEI.colors.danger, fontSize: 13, fontWeight: '800' }}>登出帳號</Text>
                          </Pressable>
                        </PastelCard>
                      </>
                    )}
                  </>
                )}
              </ScrollView>
            </KeyboardAvoidingView>

            {/* 底部導覽列 */}
            <PixelBox style={s.navDockOuter} innerStyle={s.navDockInner}>
              {(['dashboard', 'products', 'stats', 'records', 'profile'] as Tab[]).map(id => (
                <Pressable key={id} onPress={() => setTab(id)} style={[s.navItem, tab === id && s.navItemActive]}>
                  <NavGlyph id={id} active={tab === id} />
                </Pressable>
              ))}
            </PixelBox>
          </View>

          {/* 輕量 Toast 提示條 */}
          {!!toastMsg && (
            <View pointerEvents="none" style={s.toastWrap}>
              <Text style={s.toastTxt}>{toastMsg}</Text>
            </View>
          )}

          {/* 獨立管理新頁面（從下方滑入、一排三個直式長方形無圓角緊密相連、新到舊、支援批次勾選） */}
          <Modal
            visible={showManagePage}
            animationType="slide"
            onRequestClose={closeManagePage}
          >
            <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }} edges={['top', 'bottom']}>
              {/* 頂部返回、標題、選取按鈕 */}
              <View
                style={{
                  height: 52,
                  paddingHorizontal: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottomWidth: 1,
                  borderColor: '#EDE5D8',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Pressable
                    onPress={closeManagePage}
                    style={{ paddingVertical: 8, paddingRight: 14 }}
                  >
                    <Text style={{ fontSize: 16, fontWeight: '600', color: HEISEI.colors.text }}>
                      ← 返回
                    </Text>
                  </Pressable>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: HEISEI.colors.text }}>
                    {manageSelectMode ? `已選 ${selectedManageIds.length} 件` : `全部商品（${manageProducts.length}）`}
                  </Text>
                </View>

                <Pressable
                  onPress={() => {
                    if (manageSelectMode) {
                      setManageSelectMode(false);
                      setSelectedManageIds([]);
                    } else {
                      setManageSelectMode(true);
                    }
                  }}
                  style={({ pressed }) => [
                    {
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 12,
                      backgroundColor: manageSelectMode ? HEISEI.colors.ink : '#F3ECE0',
                    },
                    pressed && { opacity: 0.7 }
                  ]}
                >
                  <Text style={{ fontSize: 13, fontWeight: '600', color: manageSelectMode ? '#FFFFFF' : HEISEI.colors.text }}>
                    {manageSelectMode ? '取消' : '選取'}
                  </Text>
                </Pressable>
              </View>

              {/* 頁面主體：一排三個直式長方形相簿網格（無圓角、緊密相連） */}
              <ScrollView contentContainerStyle={{ padding: 0, paddingBottom: manageSelectMode ? 88 : 16 }}>
                {manageProducts.length > 0 ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                    {manageProducts.map(p => {
                      const isFinished = p.status === 'finished';
                      const isSelected = selectedManageIds.includes(p.id);
                      return (
                        <Pressable
                          key={p.id}
                          onPress={() => {
                            if (manageSelectMode) {
                              toggleManageSelect(p.id);
                            } else {
                              setReturnToManage(true);
                              setShowManagePage(false);
                              setDetailId(p.id);
                            }
                          }}
                          style={({ pressed }) => [
                            { width: '33.333%' },
                            pressed && { opacity: 0.75 }
                          ]}
                        >
                          <View
                            style={{
                              width: '100%',
                              aspectRatio: 0.78,
                              borderRadius: 0,
                              overflow: 'hidden',
                              backgroundColor: '#F3ECE0',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {p.photo ? (
                              <Image source={{ uri: p.photo }} style={{ width: '100%', height: '100%' }} />
                            ) : (
                              <Text style={{ fontSize: 16, fontWeight: '700', color: HEISEI.colors.text }}>
                                {p.brand.slice(0, 2).toUpperCase() || 'HR'}
                              </Text>
                            )}

                            {/* 已空瓶小標籤 */}
                            {isFinished && (
                              <View
                                style={{
                                  position: 'absolute',
                                  top: 4,
                                  left: 4,
                                  backgroundColor: HEISEI.colors.yellow,
                                  borderRadius: 4,
                                  paddingHorizontal: 5,
                                  paddingVertical: 2,
                                }}
                              >
                                <Text style={{ fontSize: 10, fontWeight: '700', color: HEISEI.colors.text }}>
                                  空瓶
                                </Text>
                              </View>
                            )}

                            {/* 選取模式遮罩與勾選圈 */}
                            {manageSelectMode && (
                              <>
                                {isSelected && (
                                  <View
                                    style={{
                                      ...StyleSheet.absoluteFillObject,
                                      backgroundColor: 'rgba(45, 45, 45, 0.25)',
                                    }}
                                  />
                                )}
                                <View
                                  style={{
                                    position: 'absolute',
                                    top: 6,
                                    right: 6,
                                    width: 24,
                                    height: 24,
                                    borderRadius: 12,
                                    backgroundColor: isSelected ? HEISEI.colors.ink : 'rgba(255,255,255,0.85)',
                                    borderWidth: 1.5,
                                    borderColor: isSelected ? '#FFFFFF' : '#B8AA99',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                >
                                  {isSelected && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                                </View>
                              </>
                            )}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <Text style={{ textAlign: 'center', color: HEISEI.colors.textMuted, marginTop: 60 }}>
                    目前沒有商品
                  </Text>
                )}
              </ScrollView>

              {/* 選取模式底部操作列：已丟棄 ＆ 移到某個分類 */}
              {manageSelectMode && (
                <View
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    flexDirection: 'row',
                    gap: 10,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    backgroundColor: '#FFFFFF',
                    borderTopWidth: 1,
                    borderColor: '#EDE5D8',
                  }}
                >
                  <Pressable
                    onPress={handleBatchDiscard}
                    disabled={!selectedManageIds.length}
                    style={[
                      {
                        flex: 1,
                        paddingVertical: 13,
                        borderRadius: 12,
                        backgroundColor: HEISEI.colors.yellow,
                        alignItems: 'center',
                      },
                      !selectedManageIds.length && { opacity: 0.45 }
                    ]}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '700', color: HEISEI.colors.text }}>
                      已丟棄（{selectedManageIds.length}）
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      if (!selectedManageIds.length) return;
                      setShowMoveCatModal(true);
                    }}
                    disabled={!selectedManageIds.length}
                    style={[
                      {
                        flex: 1,
                        paddingVertical: 13,
                        borderRadius: 12,
                        backgroundColor: HEISEI.colors.ink,
                        alignItems: 'center',
                      },
                      !selectedManageIds.length && { opacity: 0.45 }
                    ]}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>
                      移到分類（{selectedManageIds.length}）
                    </Text>
                  </Pressable>
                </View>
              )}

              {/* 管理頁內部的分類選擇視窗 */}
              <Modal
                visible={showMoveCatModal}
                transparent
                animationType="fade"
                onRequestClose={() => setShowMoveCatModal(false)}
              >
                <Pressable
                  onPress={() => setShowMoveCatModal(false)}
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(0,0,0,0.45)',
                    justifyContent: 'center',
                    paddingHorizontal: 24,
                  }}
                >
                  <Pressable
                    onPress={e => e.stopPropagation?.()}
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: 18,
                      padding: 18,
                    }}
                  >
                    <Text style={{ fontSize: 16, fontWeight: '700', color: HEISEI.colors.text, marginBottom: 4 }}>
                      加入至分類標籤
                    </Text>
                    <Text style={[s.sub, { marginBottom: 14 }]}>
                      已選 {selectedManageIds.length} 件商品（保留原本主分類）
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                      {categories.map(cat => (
                        <Pressable
                          key={cat}
                          onPress={() => handleBatchMoveToCategory(cat)}
                          style={({ pressed }) => [
                            {
                              paddingHorizontal: 14,
                              paddingVertical: 9,
                              borderRadius: 12,
                              backgroundColor: '#F3ECE0',
                            },
                            pressed && { opacity: 0.7 }
                          ]}
                        >
                          <Text style={{ fontSize: 14, fontWeight: '600', color: HEISEI.colors.text }}>
                            {cat}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                    <Pressable
                      onPress={() => setShowMoveCatModal(false)}
                      style={{
                        paddingVertical: 12,
                        borderRadius: 12,
                        backgroundColor: '#EFE8DC',
                        alignItems: 'center',
                      }}
                    >
                      <Text style={s.title}>取消</Text>
                    </Pressable>
                  </Pressable>
                </Pressable>
              </Modal>
            </SafeAreaView>
          </Modal>

          {/* 獨立「分類編輯」頁面（從下方滑入、一排兩個相簿格子、新增／重新命名／刪除、點進查看商品） */}
          <Modal
            visible={showCatEditPage}
            animationType="slide"
            onRequestClose={() => {
              if (catEditDetailName) {
                setCatEditDetailName(null);
                setCatEditSelectMode(false);
                setSelectedCatEditIds([]);
              } else {
                closeCatEditPage();
              }
            }}
          >
            <SafeAreaView style={{ flex: 1, backgroundColor: '#FFFFFF' }} edges={['top', 'bottom']}>
              {/* 頂部導覽列 */}
              <View
                style={{
                  height: 52,
                  paddingHorizontal: 16,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottomWidth: 1,
                  borderColor: '#EDE5D8',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <Pressable
                    onPress={() => {
                      if (catEditDetailName) {
                        setCatEditDetailName(null);
                        setCatEditSelectMode(false);
                        setSelectedCatEditIds([]);
                      } else {
                        closeCatEditPage();
                      }
                    }}
                    style={{ paddingVertical: 8, paddingRight: 14 }}
                  >
                    <Text style={{ fontSize: 16, fontWeight: '600', color: HEISEI.colors.text }}>
                      ← 返回
                    </Text>
                  </Pressable>
                  <Text style={{ fontSize: 17, fontWeight: '700', color: HEISEI.colors.text }} numberOfLines={1}>
                    {catEditDetailName
                      ? (catEditSelectMode ? `已選 ${selectedCatEditIds.length} 件` : `${catEditDetailName}（${catEditDetailProducts.length}）`)
                      : `我的分類（${categories.length}）`}
                  </Text>
                </View>

                {catEditDetailName ? (
                  <Pressable
                    onPress={() => {
                      if (catEditSelectMode) {
                        setCatEditSelectMode(false);
                        setSelectedCatEditIds([]);
                      } else {
                        setCatEditSelectMode(true);
                      }
                    }}
                    style={({ pressed }) => [
                      {
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 12,
                        backgroundColor: catEditSelectMode ? HEISEI.colors.ink : '#F3ECE0',
                      },
                      pressed && { opacity: 0.7 }
                    ]}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '600', color: catEditSelectMode ? '#FFFFFF' : HEISEI.colors.text }}>
                      {catEditSelectMode ? '取消' : '選取'}
                    </Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => {
                      setCatInputText('');
                      setRenamingCatName(null);
                      setCatModalMode('add');
                    }}
                    style={({ pressed }) => [
                      {
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 12,
                        backgroundColor: HEISEI.colors.ink,
                      },
                      pressed && { opacity: 0.7 }
                    ]}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '600', color: '#FFFFFF' }}>
                      + 新增
                    </Text>
                  </Pressable>
                )}
              </View>

              {/* 主體內容：分類相簿（一排兩格）或 單一分類商品相簿（一排三格無縫長方形） */}
              {!catEditDetailName ? (
                <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 28 }}>
                  {categories.length > 0 ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 }}>
                      {categories.map((cat, idx) => {
                        const itemsInCat = manageProducts.filter(p => isInCategory(p, cat));
                        const coverPhoto = itemsInCat.find(p => !!p.photo)?.photo;
                        return (
                          <Pressable
                            key={cat}
                            onPress={() => {
                              setCatEditDetailName(cat);
                              setCatEditSelectMode(false);
                              setSelectedCatEditIds([]);
                            }}
                            style={({ pressed }) => [
                              { width: '48.2%' },
                              pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }
                            ]}
                          >
                            <View
                              style={{
                                width: '100%',
                                aspectRatio: 1,
                                borderRadius: 14,
                                overflow: 'hidden',
                                backgroundColor: CAT_BAR_COLORS[idx % CAT_BAR_COLORS.length],
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              {coverPhoto ? (
                                <Image source={{ uri: coverPhoto }} style={{ width: '100%', height: '100%' }} />
                              ) : (
                                <Text style={{ fontSize: 22, fontWeight: '700', color: 'rgba(60,50,40,0.45)' }}>
                                  {cat.slice(0, 2)}
                                </Text>
                              )}

                              {/* 右上角編輯按鈕（重新命名 / 刪除分類） */}
                              <Pressable
                                onPress={e => {
                                  e.stopPropagation?.();
                                  Alert.alert(
                                    `編輯「${cat}」`,
                                    '請選擇要執行的操作',
                                    [
                                      {
                                        text: '重新命名',
                                        onPress: () => {
                                          setRenamingCatName(cat);
                                          setCatInputText(cat);
                                          setCatModalMode('rename');
                                        }
                                      },
                                      {
                                        text: '刪除分類',
                                        style: 'destructive',
                                        onPress: () => handleDeleteCategory(cat)
                                      },
                                      { text: '取消', style: 'cancel' }
                                    ]
                                  );
                                }}
                                hitSlop={6}
                                style={{
                                  position: 'absolute',
                                  top: 8,
                                  right: 8,
                                  width: 30,
                                  height: 30,
                                  borderRadius: 15,
                                  backgroundColor: 'rgba(255,255,255,0.9)',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Ionicons name="ellipsis-horizontal" size={16} color={HEISEI.colors.text} />
                              </Pressable>
                            </View>

                            <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 }}>
                              <Text style={{ fontSize: 15, fontWeight: '700', color: HEISEI.colors.text, flex: 1 }} numberOfLines={1}>
                                {cat}
                              </Text>
                              <Text style={{ fontSize: 13, color: HEISEI.colors.textMuted }}>
                                {itemsInCat.length}
                              </Text>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : (
                    <Text style={{ textAlign: 'center', color: HEISEI.colors.textMuted, marginTop: 60 }}>
                      目前沒有分類，點擊右上角「+ 新增」建立第一個分類吧！
                    </Text>
                  )}
                </ScrollView>
              ) : (
                <>
                  <ScrollView contentContainerStyle={{ padding: 0, paddingBottom: catEditSelectMode ? 88 : 16 }}>
                    {catEditDetailProducts.length > 0 ? (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                        {catEditDetailProducts.map(p => {
                          const isFinished = p.status === 'finished';
                          const isSelected = selectedCatEditIds.includes(p.id);
                          return (
                            <Pressable
                              key={p.id}
                              onPress={() => {
                                if (catEditSelectMode) {
                                  toggleCatEditSelect(p.id);
                                } else {
                                  setReturnToCatEdit(true);
                                  setShowCatEditPage(false);
                                  setDetailId(p.id);
                                }
                              }}
                              style={({ pressed }) => [
                                { width: '33.333%' },
                                pressed && { opacity: 0.75 }
                              ]}
                            >
                              <View
                                style={{
                                  width: '100%',
                                  aspectRatio: 0.78,
                                  borderRadius: 0,
                                  overflow: 'hidden',
                                  backgroundColor: '#F3ECE0',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {p.photo ? (
                                  <Image source={{ uri: p.photo }} style={{ width: '100%', height: '100%' }} />
                                ) : (
                                  <Text style={{ fontSize: 16, fontWeight: '700', color: HEISEI.colors.text }}>
                                    {p.brand.slice(0, 2).toUpperCase() || 'HR'}
                                  </Text>
                                )}

                                {isFinished && (
                                  <View
                                    style={{
                                      position: 'absolute',
                                      top: 4,
                                      left: 4,
                                      backgroundColor: HEISEI.colors.yellow,
                                      borderRadius: 4,
                                      paddingHorizontal: 5,
                                      paddingVertical: 2,
                                    }}
                                  >
                                    <Text style={{ fontSize: 10, fontWeight: '700', color: HEISEI.colors.text }}>
                                      空瓶
                                    </Text>
                                  </View>
                                )}

                                {catEditSelectMode && (
                                  <>
                                    {isSelected && (
                                      <View
                                        style={{
                                          ...StyleSheet.absoluteFillObject,
                                          backgroundColor: 'rgba(45, 45, 45, 0.25)',
                                        }}
                                      />
                                    )}
                                    <View
                                      style={{
                                        position: 'absolute',
                                        top: 6,
                                        right: 6,
                                        width: 24,
                                        height: 24,
                                        borderRadius: 12,
                                        backgroundColor: isSelected ? HEISEI.colors.ink : 'rgba(255,255,255,0.85)',
                                        borderWidth: 1.5,
                                        borderColor: isSelected ? '#FFFFFF' : '#B8AA99',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                      }}
                                    >
                                      {isSelected && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                                    </View>
                                  </>
                                )}
                              </View>
                            </Pressable>
                          );
                        })}
                      </View>
                    ) : (
                      <Text style={{ textAlign: 'center', color: HEISEI.colors.textMuted, marginTop: 60 }}>
                        「{catEditDetailName}」目前還沒有收藏的商品
                      </Text>
                    )}
                  </ScrollView>

                  {catEditSelectMode && (
                    <View
                      style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        bottom: 0,
                        flexDirection: 'row',
                        gap: 10,
                        paddingHorizontal: 16,
                        paddingVertical: 12,
                        backgroundColor: '#FFFFFF',
                        borderTopWidth: 1,
                        borderColor: '#EDE5D8',
                      }}
                    >
                      <Pressable
                        onPress={handleCatDetailBatchDiscard}
                        disabled={!selectedCatEditIds.length}
                        style={[
                          {
                            flex: 1,
                            paddingVertical: 13,
                            borderRadius: 12,
                            backgroundColor: HEISEI.colors.yellow,
                            alignItems: 'center',
                          },
                          !selectedCatEditIds.length && { opacity: 0.45 }
                        ]}
                      >
                        <Text style={{ fontSize: 14, fontWeight: '700', color: HEISEI.colors.text }}>
                          已丟棄（{selectedCatEditIds.length}）
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={handleBatchRemoveFromCat}
                        disabled={!selectedCatEditIds.length}
                        style={[
                          {
                            flex: 1,
                            paddingVertical: 13,
                            borderRadius: 12,
                            backgroundColor: HEISEI.colors.ink,
                            alignItems: 'center',
                          },
                          !selectedCatEditIds.length && { opacity: 0.45 }
                        ]}
                      >
                        <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>
                          移出此分類（{selectedCatEditIds.length}）
                        </Text>
                      </Pressable>
                    </View>
                  )}
                </>
              )}

              {/* 分類編輯頁內部的新增 / 重新命名彈窗 */}
              <Modal
                visible={catModalMode !== 'none'}
                transparent
                animationType="fade"
                onRequestClose={() => setCatModalMode('none')}
              >
                <Pressable
                  onPress={() => setCatModalMode('none')}
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(0,0,0,0.45)',
                    justifyContent: 'center',
                    paddingHorizontal: 24,
                  }}
                >
                  <Pressable
                    onPress={e => e.stopPropagation?.()}
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: 18,
                      padding: 18,
                    }}
                  >
                    <Text style={{ fontSize: 16, fontWeight: '700', color: HEISEI.colors.text, marginBottom: 12 }}>
                      {catModalMode === 'rename' ? `重新命名「${renamingCatName}」` : '新增商品分類'}
                    </Text>
                    <TextInput
                      value={catInputText}
                      onChangeText={setCatInputText}
                      placeholder="輸入分類名稱（例如：香氛、防曬）"
                      placeholderTextColor={HEISEI.colors.textMuted}
                      autoFocus
                      style={[s.input, { marginBottom: 16 }]}
                    />
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <Pressable
                        onPress={() => setCatModalMode('none')}
                        style={s.btnCancel}
                      >
                        <Text style={s.title}>取消</Text>
                      </Pressable>
                      <Pressable
                        onPress={catModalMode === 'rename' ? handleRenameCategoryInPage : handleAddCategoryInPage}
                        style={s.btnConfirm}
                      >
                        <Text style={[s.title, { color: '#FFFFFF' }]}>
                          {catModalMode === 'rename' ? '確認更名' : '確認新增'}
                        </Text>
                      </Pressable>
                    </View>
                  </Pressable>
                </Pressable>
              </Modal>
            </SafeAreaView>
          </Modal>

          {/* 彈窗 A：新增 / 編輯商品（加上 ScrollView 防小螢幕溢位 + 日曆選效期） */}
          <SheetModal
            visible={modal === 'productForm'}
            onClose={() => {
              setModal('none');
              if (returnToManage) {
                setReturnToManage(false);
                setShowManagePage(true);
              } else if (returnToCatEdit) {
                setReturnToCatEdit(false);
                setShowCatEditPage(true);
              }
            }}
            title={`✦ ${editingId ? '編輯商品' : '新增商品'}`}
          >
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
                <Pressable
                  onPress={() => Alert.alert('加入商品照片', '請選擇照片來源', [
                    { text: '相機拍照', onPress: () => capturePhoto('camera') },
                    { text: '從相簿選擇', onPress: () => capturePhoto('library') },
                    { text: '取消', style: 'cancel' }
                  ])}
                  style={s.photoDrop}
                >
                  {form.photo ? <Image source={{ uri: form.photo }} style={{ width: '100%', height: '100%' }} /> : (
                    <View style={{ alignItems: 'center' }}>
                      <Ionicons name="camera-outline" size={24} color={HEISEI.colors.text} />
                      <Text style={[s.sub, { marginTop: 4 }]}>上傳照片</Text>
                    </View>
                  )}
                </Pressable>
                <View style={{ flex: 1, gap: 8 }}>
                  <TextInput value={form.brand} onChangeText={v => setForm({ ...form, brand: v })} placeholder="品牌（如 CHANEL）" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { paddingVertical: 9 }]} />
                  <TextInput value={form.name} onChangeText={v => setForm({ ...form, name: v })} placeholder="商品名稱..." placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { paddingVertical: 9 }]} />
                  <Pressable onPress={openDatePicker} style={[s.dateField, { paddingVertical: 9 }]}>
                    <Ionicons name="calendar-outline" size={16} color={form.expiry ? HEISEI.colors.ink : HEISEI.colors.textMuted} />
                    <Text style={[s.dateFieldTxt, !form.expiry && { color: HEISEI.colors.textMuted }]} numberOfLines={1}>
                      {form.expiry || '有效期限（選填）'}
                    </Text>
                    {!!form.expiry && (
                      <Pressable
                        onPress={e => {
                          e.stopPropagation?.();
                          setForm(prev => ({ ...prev, expiry: '' }));
                        }}
                        hitSlop={8}
                      >
                        <Ionicons name="close-circle" size={16} color={HEISEI.colors.textMuted} />
                      </Pressable>
                    )}
                  </Pressable>
                </View>
              </View>
              <TextInput value={form.notes} onChangeText={v => setForm({ ...form, notes: v })} placeholder="備註（選填）" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginTop: 8, paddingVertical: 9 }]} />
              <Text style={s.secLabel}>選擇分類</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {categories.map(c => (
                  <Pressable key={c} onPress={() => setForm({ ...form, category: c })} style={[s.chip, form.category === c && s.chipOn]}>
                    <Text style={[s.pillTxt, form.category === c && { color: '#FFFFFF' }]}>{c}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <Text style={s.secLabel}>收納盒分區（1~20區）</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {Array.from({ length: 20 }, (_, i) => `${i + 1}區`).map(z => (
                  <Pressable key={z} onPress={() => setForm({ ...form, zone: z })} style={[s.chip, form.zone === z && s.chipOn]}>
                    <Text style={[s.pillTxt, form.zone === z && { color: '#FFFFFF' }]}>{z}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                {(['暖色調', '冷色調'] as const).map(t => (
                  <Pressable key={t} onPress={() => setForm({ ...form, tone: t })} style={[s.chip, form.tone === t && s.chipOn]}>
                    <Text style={[s.pillTxt, form.tone === t && { color: '#FFFFFF' }]}>{t}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, marginBottom: 8 }}>
                <Pressable
                  onPress={() => {
                    setModal('none');
                    if (returnToManage) {
                      setReturnToManage(false);
                      setShowManagePage(true);
                    } else if (returnToCatEdit) {
                      setReturnToCatEdit(false);
                      setShowCatEditPage(true);
                    }
                  }}
                  style={s.btnCancel}
                >
                  <Text style={s.title}>取消</Text>
                </Pressable>
                <Pressable onPress={saveProduct} style={s.btnConfirm}><Text style={[s.title, { color: HEISEI.colors.cream }]}>儲存</Text></Pressable>
              </View>
            </ScrollView>
          </SheetModal>

          {/* 彈窗 A-2：內建日曆選擇有效期限（直接點選年份／月份） */}
          <CenterModal visible={showDatePicker} onClose={() => setShowDatePicker(false)} title="選擇有效期限" rightLabel="取消">
            <View style={s.calSelectorRow}>
              <Pressable
                onPress={() => setCalMode(prev => (prev === 'year' ? 'day' : 'year'))}
                style={[s.calSelectorBtn, calMode === 'year' && s.calSelectorBtnActive]}
              >
                <Text style={[s.calSelectorTxt, calMode === 'year' && { color: '#FFFFFF' }]}>
                  {calCursor.year} 年
                </Text>
                <Ionicons
                  name={calMode === 'year' ? 'chevron-up' : 'chevron-down'}
                  size={15}
                  color={calMode === 'year' ? '#FFFFFF' : HEISEI.colors.ink}
                />
              </Pressable>

              <Pressable
                onPress={() => setCalMode(prev => (prev === 'month' ? 'day' : 'month'))}
                style={[s.calSelectorBtn, calMode === 'month' && s.calSelectorBtnActive]}
              >
                <Text style={[s.calSelectorTxt, calMode === 'month' && { color: '#FFFFFF' }]}>
                  {calCursor.month + 1} 月
                </Text>
                <Ionicons
                  name={calMode === 'month' ? 'chevron-up' : 'chevron-down'}
                  size={15}
                  color={calMode === 'month' ? '#FFFFFF' : HEISEI.colors.ink}
                />
              </Pressable>
            </View>

            {calMode === 'year' && (
              <ScrollView style={{ maxHeight: 240 }} showsVerticalScrollIndicator={false}>
                <View style={s.calPickGrid}>
                  {yearOptions.map(y => {
                    const active = calCursor.year === y;
                    return (
                      <Pressable
                        key={y}
                        onPress={() => {
                          setCalCursor(prev => ({ ...prev, year: y }));
                          setCalMode('month');
                        }}
                        style={[s.calPickItem, active && s.calPickItemActive]}
                      >
                        <Text style={[s.calPickTxt, active && { color: '#FFFFFF', fontWeight: '700' }]}>
                          {y}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            )}

            {calMode === 'month' && (
              <View style={[s.calPickGrid, { paddingVertical: 8 }]}>
                {Array.from({ length: 12 }, (_, m) => {
                  const active = calCursor.month === m;
                  return (
                    <Pressable
                      key={m}
                      onPress={() => {
                        setCalCursor(prev => ({ ...prev, month: m }));
                        setCalMode('day');
                      }}
                      style={[s.calPickItem, active && s.calPickItemActive]}
                    >
                      <Text style={[s.calPickTxt, active && { color: '#FFFFFF', fontWeight: '700' }]}>
                        {m + 1} 月
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {calMode === 'day' && (
              <>
                <View style={s.calWeekRow}>
                  {['日', '一', '二', '三', '四', '五', '六'].map(w => (
                    <Text key={w} style={s.calWeekTxt}>{w}</Text>
                  ))}
                </View>

                <View style={s.calGrid}>
                  {calendarCells.map((day, idx) => {
                    if (day === null) return <View key={`empty_${idx}`} style={s.calCell} />;
                    const dateStr = formatDateStr(calCursor.year, calCursor.month, day);
                    const isSelected = form.expiry === dateStr;
                    const isToday = todayStr === dateStr;
                    return (
                      <Pressable
                        key={dateStr}
                        onPress={() => {
                          setForm(prev => ({ ...prev, expiry: dateStr }));
                          setShowDatePicker(false);
                        }}
                        style={s.calCell}
                      >
                        <View
                          style={[
                            s.calDayCircle,
                            isToday && !isSelected && s.calDayToday,
                            isSelected && s.calDaySelected
                          ]}
                        >
                          <Text style={[s.calDayTxt, isSelected && { color: '#FFFFFF', fontWeight: '700' }]}>
                            {day}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <Pressable
                onPress={() => {
                  setForm(prev => ({ ...prev, expiry: '' }));
                  setShowDatePicker(false);
                }}
                style={[s.btnCancel, { paddingVertical: 11 }]}
              >
                <Text style={s.sub}>清除日期</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setForm(prev => ({ ...prev, expiry: todayStr }));
                  setShowDatePicker(false);
                }}
                style={[s.btnConfirm, { paddingVertical: 11 }]}
              >
                <Text style={[s.sub, { color: '#FFFFFF', fontWeight: '600' }]}>設為今天</Text>
              </Pressable>
            </View>
          </CenterModal>

          {/* 彈窗 B：發表 / 編輯匿名實測評論 */}
          <SheetModal
            visible={modal === 'community'}
            onClose={() => {
              setEditingPost(null);
              setModal('none');
            }}
            title={editingPost ? '✦ 編輯匿名實測評論' : '✦ 發表匿名實測評論'}
            maxHeight="88%"
          >
            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 8 }}>
              <Text style={s.secLabel}>1. {editingPost ? '評論的單品（固定不可更改）' : '選擇要評論的化妝櫃單品'}</Text>
              {editingPost ? (
                <View style={[s.prodTagBox, { marginTop: 0, marginBottom: 6 }]}>
                  <View style={s.catMiniBadge}><Text style={s.pillTxt}>{editingPost.category}</Text></View>
                  <Text style={[s.txt, { flex: 1 }]} numberOfLines={1}>{editingPost.brand} · {editingPost.name}</Text>
                </View>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
                  {products.map(p => {
                    const isSel = commForm.productId === p.id;
                    return (
                      <Pressable key={p.id} onPress={() => setCommForm(f => ({ ...f, productId: p.id }))} style={[s.selectProdChip, isSel && { backgroundColor: HEISEI.colors.ink, borderColor: HEISEI.colors.ink }]}>
                        <Text style={[s.sub, isSel && { color: HEISEI.colors.cream }]}>{p.category}</Text>
                        <Text style={[s.title, isSel && { color: HEISEI.colors.cream }]} numberOfLines={1}>{p.brand} {p.name}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}
              <Text style={s.secLabel}>2. 設定匿名身分（Dcard 風格）</Text>
              <TextInput value={commForm.anonName} onChangeText={v => setCommForm(f => ({ ...f, anonName: v }))} placeholder="自訂匿名暱稱（留空則顯示「匿名美妝控」）" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginBottom: 8 }]} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {PERSONA_OPTIONS.map(p => (
                  <Pressable key={p} onPress={() => setCommForm(f => ({ ...f, persona: p }))} style={[s.chip, commForm.persona === p && { backgroundColor: HEISEI.colors.pink }]}>
                    <Text style={s.pillTxt}>{p}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={s.secLabel}>3. 整體推薦星級（{commForm.rating} / 5 星）</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 6 }}>
                {[1, 2, 3, 4, 5].map(n => (
                  <Pressable key={n} onPress={() => setCommForm(f => ({ ...f, rating: n }))} style={s.starBtn}>
                    <Ionicons
                      name={n <= commForm.rating ? 'star' : 'star-outline'}
                      size={28}
                      color={n <= commForm.rating ? '#F4C64E' : '#D6C9B8'}
                    />
                  </Pressable>
                ))}
              </View>
              <Text style={s.secLabel}>4. 選擇實測感受標籤（可多選）</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {REVIEW_TAGS.map(tag => {
                  const active = commForm.tags.includes(tag);
                  return (
                    <Pressable key={tag} onPress={() => setCommForm(f => ({ ...f, tags: active ? f.tags.filter(t => t !== tag) : [...f.tags, tag] }))} style={[s.chip, active && { backgroundColor: HEISEI.colors.sky }]}>
                      <Text style={s.pillTxt}>#{tag}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={s.secLabel}>5. 撰寫總評論心得</Text>
              <TextInput value={commForm.text} onChangeText={v => setCommForm(f => ({ ...f, text: v }))} placeholder="分享質地、持妝度、顯色度或是否會回購..." placeholderTextColor={HEISEI.colors.textMuted} multiline numberOfLines={4} textAlignVertical="top" style={[s.input, { minHeight: 92 }]} />
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 18, marginBottom: 10 }}>
                <Pressable onPress={() => { setEditingPost(null); setModal('none'); }} style={s.btnCancel}><Text style={s.title}>取消</Text></Pressable>
                <Pressable onPress={handlePublishReview} disabled={commState.submitting} style={[s.btnConfirm, commState.submitting && { opacity: 0.6 }]}>
                  <Text style={[s.title, { color: HEISEI.colors.cream }]}>
                    {commState.submitting ? (editingPost ? '儲存中...' : '發佈中...') : (editingPost ? '儲存修改' : '送出匿名評論')}
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </SheetModal>

          {/* 彈窗 C：新增分類 */}
          <CenterModal visible={modal === 'addCat'} onClose={() => setModal('none')} title="新增商品分類" rightLabel="取消">
            <TextInput value={newCol} onChangeText={setNewCol} placeholder="輸入分類名稱（例如：香氛、防曬）" placeholderTextColor={HEISEI.colors.textMuted} style={[s.input, { marginVertical: 14 }]} />
            <CandyButton tone="melon" label="確認新增" onPress={() => {
              const t = newCol.trim();
              if (!t) return;
              if (!categories.includes(t)) setCategories([...categories, t]);
              if (!collections.includes(t)) setCollections([...collections, t]);
              setActiveCat(t);
              setModal('none');
              showToast(`已新增分類「${t}」`);
            }} />
          </CenterModal>

          {/* 彈窗 D：30天內到期提醒 */}
          <CenterModal visible={modal === 'expiry'} onClose={() => setModal('none')} title={`30天內到期 (${pending.length})`}>
            <ScrollView style={{ maxHeight: 300, marginVertical: 12 }}>
              {pending.length ? pending.map(p => (
                <Pressable key={p.id} onPress={() => { setModal('none'); setDetailId(p.id); }} style={[s.prodTagBox, { marginBottom: 8 }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.sub}>{getDaysLeft(p.expiry) < 0 ? `已過期 ${Math.abs(getDaysLeft(p.expiry))} 天` : `剩餘 ${getDaysLeft(p.expiry)} 天`} · {p.zone}</Text>
                    <Text style={s.title}>{p.brand} {p.name}</Text>
                  </View>
                  <Text style={{ color: HEISEI.colors.danger, fontSize: 11, fontWeight: '800' }}>{p.expiry}</Text>
                </Pressable>
              )) : (
                <Text style={[s.muted, { textAlign: 'center', paddingVertical: 20 }]}>目前無 30 天內即將過期的商品</Text>
              )}
            </ScrollView>
            <CandyButton tone="melon" label="我知道了" onPress={() => setModal('none')} />
          </CenterModal>

          {/* 彈窗 E：商品詳情（加上 ScrollView 防小螢幕溢位） */}
          <SheetModal visible={!!detail} onClose={handleCloseDetail} bg={HEISEI.colors.bgSoft}>
            {detail && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={s.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.brand}>{detail.brand} / {detail.zone}</Text>
                    <Text style={s.h1}>{detail.name}</Text>
                  </View>
                  <CandyButton small tone="pink" label="關閉" onPress={handleCloseDetail} />
                </View>
                {!!detail.photo && (
                  <View style={[s.photoFrame, { width: '100%', height: 150, marginVertical: 10 }]}>
                    <Image source={{ uri: detail.photo }} style={{ width: '100%', height: '100%' }} />
                  </View>
                )}
                <View style={[s.grid, { marginTop: 10 }]}>
                  {([
                    ['分類', detail.category],
                    ['色調', detail.tone],
                    ['效期', detail.expiry || '無期限'],
                    ['狀態', detail.status === 'finished' ? '已空瓶' : '使用中'],
                    ['累計使用', `${detail.useCount || 0} 次`]
                  ] as [string, string][]).map(([k, v]) => (
                    <View key={k} style={s.specItem}><Text style={s.sub}>{k}</Text><Text style={s.txt}>{v}</Text></View>
                  ))}
                </View>
                {!!detail.notes && <Text style={[s.sub, { marginBottom: 8 }]}>備註：{detail.notes}</Text>}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 8 }}>
                  <CandyButton small tone="sky" label="編輯" onPress={() => { const t = detail; setDetailId(null); openProductForm(t); }} />
                  <CandyButton small tone="yellow" label="心得" onPress={() => { setReviewTarget(detail); setLocalReview({ rating: detail.rating || 5, text: detail.review || '' }); }} />
                  <CandyButton small tone="melon" label="空瓶 +30EXP" onPress={() => {
                    setProducts(v => v.map(x => (x.id === detail.id ? { ...x, status: 'finished' } : x)));
                    handleCloseDetail();
                    showToast('已標記空瓶！+30 EXP');
                  }} />
                  <CandyButton small tone="pink" label="刪除" onPress={() => {
                    setProducts(v => v.filter(x => x.id !== detail.id));
                    handleCloseDetail();
                    showToast('已刪除商品');
                  }} />
                </View>
              </ScrollView>
            )}
          </SheetModal>

          {/* 彈窗 F：個人商品評分心得 */}
          <CenterModal visible={!!reviewTarget} onClose={() => setReviewTarget(null)} title="商品評分與心得">
            <View style={{ flexDirection: 'row', gap: 10, marginVertical: 14, justifyContent: 'center' }}>
              {[1, 2, 3, 4, 5].map(n => (
                <Pressable
                  key={n}
                  onPress={() => setLocalReview(r => ({ ...r, rating: n }))}
                  style={s.starBtn}
                >
                  <Ionicons
                    name={n <= localReview.rating ? 'star' : 'star-outline'}
                    size={28}
                    color={n <= localReview.rating ? '#F4C64E' : '#D6C9B8'}
                  />
                </Pressable>
              ))}
            </View>
            <TextInput value={localReview.text} onChangeText={t => setLocalReview(r => ({ ...r, text: t }))} placeholder="寫下使用心得..." placeholderTextColor={HEISEI.colors.textMuted} style={s.input} />
            <CandyButton tone="melon" label="儲存心得" style={{ marginTop: 14 }} onPress={() => {
              if (reviewTarget) {
                setProducts(v => v.map(p => (p.id === reviewTarget.id ? { ...p, rating: localReview.rating, review: localReview.text } : p)));
                setReviewTarget(null);
                showToast('已儲存心得評價');
              }
            }} />
          </CenterModal>

          {/* 彈窗 G：成就徽章 */}
          {selectedBadge && (
            <OraclePaperModal
              visible={!!selectedBadge}
              onClose={() => setSelectedBadge(null)}
              sub="NOVERDUE BADGE ORACLE"
              title={selectedBadge.isUnlocked ? '已解鎖' : '挑戰中'}
              tag={selectedBadge.isUnlocked ? 'UNLOCKED 達成成就' : `進度 ${Math.min(selectedBadge.value, selectedBadge.target)} / ${selectedBadge.target}`}
              tagTone={selectedBadge.isUnlocked ? 'green' : 'blue'}
            >
              <View style={{ alignItems: 'center', marginVertical: 10 }}>
                <EggBadgeButton
                  size={140}
                  isOpen={selectedBadge.isUnlocked}
                  dim={!selectedBadge.isUnlocked}
                  accentColor={TONE_BG[selectedBadge.tone] || '#FFFDF8'}
                />
              </View>
              <View style={s.poemBox}>
                <Text style={s.poemTitle}>{selectedBadge.name}</Text>
                <Text style={s.poemTxt}>達成條件：{selectedBadge.desc}</Text>
                <View style={[s.barTrack, { marginTop: 10 }]}>
                  <View style={[s.barFill, { width: `${selectedBadge.progress}%`, backgroundColor: selectedBadge.isUnlocked ? '#9ED670' : '#CBE0E6' }]} />
                </View>
              </View>
              <Pressable onPress={() => setSelectedBadge(null)} style={s.paperCloseBtn}>
                <Text style={s.paperCloseTxt}>{selectedBadge.isUnlocked ? '收下這份成就' : '繼續努力'}</Text>
              </Pressable>
            </OraclePaperModal>
          )}

          {/* 新手引導 */}
          <OnboardingModal
            visible={showOnboarding}
            onDone={() => {
              setShowOnboarding(false);
              setHasSeenOnboarding(true);
            }}
          />
        </SafeAreaView>
      </View>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: HEISEI.colors.bg },
  topBar: { marginHorizontal: 16, marginTop: 8, marginBottom: 8, minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  homeTitle: { fontSize: 24, fontWeight: '700', color: HEISEI.colors.text, letterSpacing: 1 },
  flatTabRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 22, flex: 1 },
  flatTabItem: { alignItems: 'center', paddingBottom: 4 },
  flatTabTxt: { fontSize: 16, fontWeight: '400', color: '#A89888' },
  flatTabTxtActive: { fontSize: 23, fontWeight: '700', color: HEISEI.colors.text },
  flatTabIndicator: { marginTop: 4, width: 20, height: 2.5, borderRadius: 2, backgroundColor: HEISEI.colors.ink },
  brand: { fontSize: 12, letterSpacing: 1.2, color: HEISEI.colors.textMuted, fontWeight: '500' },
  plusBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  h1: { fontSize: 21, color: HEISEI.colors.text, fontWeight: '700' },
  title: { fontSize: 15, color: HEISEI.colors.text, fontWeight: '600' },
  txt: { fontSize: 14, color: HEISEI.colors.text, fontWeight: '500' },
  sub: { fontSize: 13, color: HEISEI.colors.textMuted, fontWeight: '400' },
  muted: { fontSize: 14, color: HEISEI.colors.textMuted, fontWeight: '400' },
  pillTxt: { fontSize: 12, color: HEISEI.colors.text, fontWeight: '500' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  secRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  secTitle: { fontSize: 16, fontWeight: '600', color: HEISEI.colors.text, letterSpacing: 0.3 },
  secLabel: { fontSize: 14, fontWeight: '600', color: HEISEI.colors.text, marginTop: 14, marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 16 },
  statBox: { width: '100%', padding: 18 },
  badgeSlot: { width: '31.5%', minHeight: 96, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  num: { fontSize: 28, color: HEISEI.colors.text, fontWeight: '600', marginTop: 6 },
  alertDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: HEISEI.colors.danger },
  box: { padding: 18, marginBottom: 14 },
  barTrack: { height: 6, backgroundColor: '#EDE5D8', borderRadius: 3, overflow: 'hidden', marginTop: 10 },
  barFill: { height: '100%', backgroundColor: HEISEI.colors.ink, borderRadius: 3 },

  dateField: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F5EFE6', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14 },
  dateFieldTxt: { flex: 1, color: HEISEI.colors.text, fontSize: 15, fontWeight: '400' },
  calSelectorRow: { flexDirection: 'row', gap: 10, marginTop: 14, marginBottom: 12 },
  calSelectorBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#F5EFE6', borderRadius: 12, paddingVertical: 10 },
  calSelectorBtnActive: { backgroundColor: HEISEI.colors.ink },
  calSelectorTxt: { fontSize: 15, fontWeight: '700', color: HEISEI.colors.text },
  calPickGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  calPickItem: { width: '31.5%', paddingVertical: 12, borderRadius: 12, backgroundColor: '#F5EFE6', alignItems: 'center', justifyContent: 'center' },
  calPickItemActive: { backgroundColor: HEISEI.colors.ink },
  calPickTxt: { fontSize: 14, fontWeight: '600', color: HEISEI.colors.text },
  calWeekRow: { flexDirection: 'row', marginBottom: 6 },
  calWeekTxt: { width: '14.285%', textAlign: 'center', fontSize: 12, fontWeight: '600', color: HEISEI.colors.textMuted },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: '14.285%', height: 40, alignItems: 'center', justifyContent: 'center' },
  calDayCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  calDayToday: { borderWidth: 1.5, borderColor: HEISEI.colors.ink },
  calDaySelected: { backgroundColor: HEISEI.colors.ink },
  calDayTxt: { fontSize: 14, color: HEISEI.colors.text, fontWeight: '500' },

  heroCard: { padding: 20, marginBottom: 4 },
  heroLabel: { fontSize: 14, fontWeight: '600', color: HEISEI.colors.text },
  heroPill: { backgroundColor: 'rgba(255,255,255,0.7)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  heroNum: { fontSize: 44, fontWeight: '700', color: HEISEI.colors.text, lineHeight: 50 },
  heroUnit: { fontSize: 20, fontWeight: '600', color: HEISEI.colors.text },
  heroDivider: { height: 1, backgroundColor: 'rgba(0,0,0,0.06)', marginVertical: 14 },
  heroMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  heroMetaItem: { alignItems: 'center', flex: 1 },
  heroMetaVal: { fontSize: 18, fontWeight: '700', color: HEISEI.colors.text },
  heroMetaLbl: { fontSize: 12, color: HEISEI.colors.textMuted, marginTop: 2 },
  heroMetaSep: { width: 1, height: 24, backgroundColor: 'rgba(0,0,0,0.08)' },

  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: '#F1EAE0' },
  rankBadge: { width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  rankNum: { fontSize: 13, fontWeight: '700', color: HEISEI.colors.text },
  rankThumb: { width: 42, height: 42, borderRadius: 10, backgroundColor: '#F3ECE0', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  rankUseTxt: { fontSize: 13, fontWeight: '700', color: HEISEI.colors.text },

  stackedBar: { flexDirection: 'row', height: 16, borderRadius: 8, overflow: 'hidden', backgroundColor: '#F3ECE0', marginBottom: 14 },
  legendGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  legendItem: { width: '48%', flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },

  coldCard: { width: 118, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 8, marginRight: 10, ...HEISEI.shadow },
  coldImgBox: { width: '100%', height: 96, borderRadius: 10, backgroundColor: '#F3ECE0', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  coldTag: { position: 'absolute', bottom: 6, right: 6, backgroundColor: 'rgba(45,45,45,0.75)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  coldTagTxt: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },

  // 我的評價分頁樣式
  myReviewSummary: { backgroundColor: '#FAF5EE', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14, marginBottom: 12, alignItems: 'center' },
  myReviewSummaryBold: { fontWeight: '700', color: HEISEI.colors.text },
  myReviewCard: { padding: 14 },
  myReviewLargeThumb: { width: 72, height: 72, borderRadius: 12, backgroundColor: '#EFE8DC', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  myReviewBody: { fontSize: 15, lineHeight: 22, color: HEISEI.colors.text, marginTop: 8, marginBottom: 10 },
  myReviewProdChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F8F3EB', borderRadius: 9, paddingVertical: 6, paddingHorizontal: 10 },
  emptyDraftCard: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#D6C9B8', backgroundColor: '#FAF5EE', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 8 },

  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  photoFrame: { width: 60, height: 60, borderRadius: 12, backgroundColor: '#F3ECE0', overflow: 'hidden' },
  thumb: { width: '100%', height: '100%' },
  center: { backgroundColor: '#EFE8DC', alignItems: 'center', justifyContent: 'center' },
  statusPill: { borderRadius: 10, backgroundColor: '#F3ECE0', paddingHorizontal: 10, paddingVertical: 4 },
  chipPill: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 12, backgroundColor: '#FFFFFF', ...HEISEI.shadow },
  chipPillActive: { backgroundColor: HEISEI.colors.ink },
  chipTxt: { fontSize: 14, fontWeight: '500', color: HEISEI.colors.text },
  chipTxtActive: { color: '#FFFFFF' },
  addCatPill: { backgroundColor: '#FFFFFF', borderRadius: 12, paddingVertical: 6, paddingHorizontal: 12, ...HEISEI.shadow },
  catPreviewCard: { paddingVertical: 8, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  catMiniThumb: { width: 38, height: 38, borderRadius: 8, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  prodCard: { width: '48.2%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 10, ...HEISEI.shadow },
  prodImgBox: { width: '100%', height: 164, borderRadius: 12, backgroundColor: '#F3ECE0', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', marginBottom: 10 },
  prodInitialBox: { width: 52, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAE1D3' },
  favCircle: { position: 'absolute', top: 8, right: 8, width: 30, height: 30, borderRadius: 10, backgroundColor: 'rgba(255, 255, 255, 0.92)', alignItems: 'center', justifyContent: 'center' },
  postCard: { padding: 16, marginBottom: 14 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarCircle: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#EFE8DC', alignItems: 'center', justifyContent: 'center' },
  personaBadge: { backgroundColor: '#F3ECE0', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  prodTagBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F8F3EB', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12, marginTop: 12 },
  catMiniBadge: { backgroundColor: '#EFE8DC', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  reviewTagPill: { backgroundColor: '#F3ECE0', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  bodyTxt: { fontSize: 15, lineHeight: 22, fontWeight: '400', color: HEISEI.colors.text, marginTop: 12 },
  likeBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F5EFE6', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6 },
  selectProdChip: { backgroundColor: '#F5EFE6', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14, marginRight: 8, maxWidth: 185 },
  aiRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderColor: '#EDE5D8' },
  input: { backgroundColor: '#F5EFE6', borderRadius: 12, padding: 14, color: HEISEI.colors.text, fontSize: 15, fontWeight: '400' },
  chip: { borderRadius: 12, backgroundColor: '#F3ECE0', paddingVertical: 8, paddingHorizontal: 14, marginRight: 8 },
  chipOn: { backgroundColor: HEISEI.colors.ink },
  specItem: { width: '48.2%', backgroundColor: '#F5EFE6', borderRadius: 12, padding: 12 },
  starBtn: { padding: 4, alignItems: 'center', justifyContent: 'center' },
  navDockOuter: { marginHorizontal: 16, marginBottom: 10, height: 64, borderRadius: 18 },
  navDockInner: { backgroundColor: HEISEI.colors.dock, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 10, borderRadius: 18 },
  navItem: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  navItemActive: { backgroundColor: '#F3ECE0' },
  photoDrop: { width: 112, height: 136, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#D6C9B8', backgroundColor: '#F5EFE6', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  btnCancel: { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: '#EFE8DC', alignItems: 'center' },
  btnConfirm: { flex: 1, paddingVertical: 14, borderRadius: 14, backgroundColor: HEISEI.colors.ink, alignItems: 'center' },
  poemBox: { backgroundColor: '#F5EFE6', paddingVertical: 16, paddingHorizontal: 16, borderRadius: 14, marginTop: 10, marginBottom: 18 },
  poemTitle: { fontSize: 16, fontWeight: '600', color: HEISEI.colors.text, textAlign: 'center', marginBottom: 6 },
  poemTxt: { fontSize: 14, textAlign: 'center', lineHeight: 22, color: HEISEI.colors.textMuted, fontWeight: '400' },
  paperCloseBtn: { width: '100%', paddingVertical: 14, borderRadius: 14, backgroundColor: HEISEI.colors.ink, alignItems: 'center' },
  paperCloseTxt: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  toastWrap: {
    position: 'absolute',
    bottom: 84,
    alignSelf: 'center',
    backgroundColor: HEISEI.colors.ink,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    ...HEISEI.shadow
  },
  toastTxt: { color: '#FFFFFF', fontSize: 13, fontWeight: '600', letterSpacing: 0.3 },
});