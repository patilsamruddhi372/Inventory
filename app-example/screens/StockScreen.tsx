// // screens/StockScreen.tsx
// import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
// import {
//   View,
//   StyleSheet,
//   FlatList,
//   RefreshControl,
//   StatusBar,
//   TouchableOpacity,
//   Text,
//   TextInput,
//   ScrollView,
//   Modal,
//   Animated,
//   Alert,
//   Platform,
//   KeyboardAvoidingView,
//   Dimensions,
// } from 'react-native';
// import { useNavigation, useFocusEffect } from '@react-navigation/native';
// import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
// import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
// import { useSafeAreaInsets } from 'react-native-safe-area-context';
// import { Header } from '../components/common/Header';
// import { ItemStore } from './stores/itemStore';
// import type { RootStackParamList } from '../types';

// type RootStackNav = NativeStackNavigationProp<RootStackParamList>;
// const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// // ═══════════════════════════════════════════════════════════
// // COLORS
// // ═══════════════════════════════════════════════════════════
// const COLORS = {
//   primary: '#4F46E5',
//   primaryLight: '#EEF2FF',
//   primaryDark: '#4338CA',
//   purple: '#8B5CF6',
//   purpleLight: '#F5F3FF',
//   success: '#10B981',
//   successLight: '#ECFDF5',
//   successDark: '#059669',
//   warning: '#F59E0B',
//   warningLight: '#FFFBEB',
//   warningDark: '#D97706',
//   error: '#EF4444',
//   errorLight: '#FEF2F2',
//   errorDark: '#DC2626',
//   info: '#3B82F6',
//   infoLight: '#EFF6FF',
//   teal: '#14B8A6',
//   tealLight: '#F0FDFA',
//   orange: '#F97316',
//   orangeLight: '#FFF7ED',
//   text: '#111827',
//   textSecondary: '#6B7280',
//   textMuted: '#9CA3AF',
//   bg: '#F8FAFC',
//   card: '#FFFFFF',
//   border: '#E5E7EB',
//   borderLight: '#F3F4F6',
//   surface: '#F9FAFB',
//   overlay: 'rgba(0,0,0,0.5)',
// } as const;

// const SHADOWS = {
//   small: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
//   medium: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 },
//   large: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 24, elevation: 8 },
// };

// // ═══════════════════════════════════════════════════════════
// // TYPES
// // ═══════════════════════════════════════════════════════════
// type ValuationMethod = 'FIFO' | 'LIFO' | 'Average';
// type MovementType = 'stock_in' | 'stock_out' | 'adjustment' | 'sale' | 'purchase' | 'return';

// interface BatchInfo {
//   batchNo: string;
//   mfgDate?: string;
//   expiryDate?: string;
//   qty: number;
//   purchasePrice: number;
// }

// interface StockMovement {
//   id: string;
//   date: string;
//   type: MovementType;
//   qty: number;
//   previousStock: number;
//   newStock: number;
//   reason?: string;
//   batchNo?: string;
//   partyName?: string;
//   invoiceNo?: string;
//   createdBy?: string;
// }

// interface StockItem {
//   id: string;
//   name: string;
//   type: 'goods' | 'service';
//   sku?: string;
//   barcode?: string;
//   category: string;
//   brand?: string;
//   unit: string;
//   salePrice: number;
//   purchasePrice: number;
//   mrpPrice: number;
//   minSalePrice: number;
//   selfValuedPrice: number;
//   salesDiscount: number;
//   purchaseDiscount: number;
//   stock: number;
//   lowStockAlert: number;
//   reorderLevel?: number;
//   gstRate: number;
//   hsn?: string;
//   sac?: string;
//   taxInclusive: boolean;
//   description?: string;
//   location?: string;
//   isActive: boolean;
//   isFavorite: boolean;
//   createdAt: string;
//   updatedAt: string;
//   lastSoldAt?: string;
//   valuationMethod?: ValuationMethod;
//   batches?: BatchInfo[];
//   movements?: StockMovement[];
// }

// // ═══════════════════════════════════════════════════════════
// // HELPERS
// // ═══════════════════════════════════════════════════════════
// const formatCurrency = (amount: number) => {
//   if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
//   if (amount >= 1000) return `₹${(amount / 1000).toFixed(1)}K`;
//   return `₹${amount.toLocaleString('en-IN')}`;
// };

// const formatCurrencyFull = (amount: number) =>
//   `₹${amount.toLocaleString('en-IN')}`;

// const formatDate = (dateStr: string) =>
//   new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

// const getDaysSince = (dateStr?: string): number => {
//   if (!dateStr) return 999;
//   return Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
// };

// const isDeadStock = (item: StockItem): boolean => {
//   if (item.type === 'service' || item.stock === 0) return false;
//   return getDaysSince(item.lastSoldAt) >= 90;
// };

// const getExpiringBatches = (batches?: BatchInfo[]): BatchInfo[] => {
//   if (!batches) return [];
//   const now = new Date();
//   const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
//   return batches.filter(b => b.expiryDate && new Date(b.expiryDate) <= in30Days);
// };

// // ═══════════════════════════════════════════════════════════
// // MOCK DATA
// // ═══════════════════════════════════════════════════════════
// const MOCK_MOVEMENTS: StockMovement[] = [
//   { id: 'm1', date: '2024-02-20', type: 'purchase', qty: 50, previousStock: 10, newStock: 60, partyName: 'ABC Suppliers', invoiceNo: 'PUR-001' },
//   { id: 'm2', date: '2024-02-22', type: 'sale', qty: 5, previousStock: 60, newStock: 55, partyName: 'XYZ Traders', invoiceNo: 'INV-045' },
//   { id: 'm3', date: '2024-03-01', type: 'adjustment', qty: -3, previousStock: 55, newStock: 52, reason: 'Physical count mismatch' },
//   { id: 'm4', date: '2024-03-05', type: 'stock_out', qty: 10, previousStock: 52, newStock: 42, reason: 'Internal use' },
//   { id: 'm5', date: '2024-03-10', type: 'stock_in', qty: 20, previousStock: 42, newStock: 62, reason: 'Received from warehouse' },
// ];

// const MOCK_BATCHES: BatchInfo[] = [
//   { batchNo: 'B2401', mfgDate: '2024-01-01', expiryDate: '2024-04-01', qty: 20, purchasePrice: 45 },
//   { batchNo: 'B2402', mfgDate: '2024-02-01', expiryDate: '2025-02-01', qty: 30, purchasePrice: 48 },
//   { batchNo: 'B2403', mfgDate: '2024-03-01', expiryDate: '2025-09-01', qty: 12, purchasePrice: 50 },
// ];

// const MOCK_ITEMS: StockItem[] = [
//   {
//     id: '1', name: 'Paracetamol 500mg', type: 'goods', sku: 'MED-001', barcode: '8901234567890',
//     category: 'Medicine', brand: 'Cipla', unit: 'Strip', salePrice: 45, purchasePrice: 30,
//     mrpPrice: 50, minSalePrice: 35, selfValuedPrice: 40, salesDiscount: 0, purchaseDiscount: 5,
//     stock: 62, lowStockAlert: 20, reorderLevel: 25, gstRate: 12, hsn: '30049099',
//     taxInclusive: false, location: 'Rack A-1', isActive: true, isFavorite: true,
//     createdAt: '2024-01-01', updatedAt: '2024-03-10', lastSoldAt: '2024-03-10',
//     valuationMethod: 'FIFO', batches: MOCK_BATCHES, movements: MOCK_MOVEMENTS,
//   },
//   {
//     id: '2', name: 'Samsung Galaxy S24', type: 'goods', sku: 'ELEC-002', barcode: '8901234567891',
//     category: 'Electronics', brand: 'Samsung', unit: 'Piece', salePrice: 79999, purchasePrice: 72000,
//     mrpPrice: 79999, minSalePrice: 75000, selfValuedPrice: 77000, salesDiscount: 0, purchaseDiscount: 3,
//     stock: 3, lowStockAlert: 5, reorderLevel: 8, gstRate: 18, hsn: '85171200',
//     taxInclusive: true, isActive: true, isFavorite: false,
//     createdAt: '2024-01-05', updatedAt: '2024-03-08', lastSoldAt: '2024-03-08',
//     valuationMethod: 'Average', movements: MOCK_MOVEMENTS.slice(0, 3),
//   },
//   {
//     id: '3', name: 'Cotton T-Shirt (L)', type: 'goods', sku: 'CLO-003', barcode: '8901234567892',
//     category: 'Clothing', brand: 'Generic', unit: 'Piece', salePrice: 299, purchasePrice: 150,
//     mrpPrice: 399, minSalePrice: 200, selfValuedPrice: 250, salesDiscount: 10, purchaseDiscount: 0,
//     stock: 0, lowStockAlert: 10, reorderLevel: 15, gstRate: 5, hsn: '61091000',
//     taxInclusive: false, isActive: true, isFavorite: false,
//     createdAt: '2024-01-10', updatedAt: '2024-02-01', lastSoldAt: '2024-01-15',
//     valuationMethod: 'LIFO', movements: MOCK_MOVEMENTS.slice(1, 4),
//   },
//   {
//     id: '4', name: 'Engine Oil 5W-30', type: 'goods', sku: 'AUTO-004',
//     category: 'Automotive', brand: 'Castrol', unit: 'Litre', salePrice: 650, purchasePrice: 500,
//     mrpPrice: 700, minSalePrice: 580, selfValuedPrice: 600, salesDiscount: 5, purchaseDiscount: 8,
//     stock: 25, lowStockAlert: 8, reorderLevel: 12, gstRate: 18, hsn: '27101990',
//     taxInclusive: false, isActive: true, isFavorite: false,
//     createdAt: '2024-01-15', updatedAt: '2024-01-20', lastSoldAt: '2023-11-20',
//     valuationMethod: 'Average', movements: MOCK_MOVEMENTS.slice(2),
//   },
//   {
//     id: '5', name: 'Web Design Service', type: 'service', sku: 'SRV-001',
//     category: 'IT Services', unit: 'Hour', salePrice: 1500, purchasePrice: 0,
//     mrpPrice: 0, minSalePrice: 1200, selfValuedPrice: 1500, salesDiscount: 0, purchaseDiscount: 0,
//     stock: 0, lowStockAlert: 0, gstRate: 18, sac: '998313',
//     taxInclusive: false, isActive: true, isFavorite: true,
//     createdAt: '2024-01-20', updatedAt: '2024-03-01',
//     valuationMethod: 'Average',
//   },
//   {
//     id: '6', name: 'Notebook A4 200 Pages', type: 'goods', sku: 'STN-005',
//     category: 'Stationery', unit: 'Piece', salePrice: 85, purchasePrice: 55,
//     mrpPrice: 99, minSalePrice: 70, selfValuedPrice: 80, salesDiscount: 0, purchaseDiscount: 0,
//     stock: 8, lowStockAlert: 10, reorderLevel: 15, gstRate: 12, hsn: '48202000',
//     taxInclusive: false, isActive: true, isFavorite: false,
//     createdAt: '2024-02-01', updatedAt: '2024-03-12', lastSoldAt: '2024-03-12',
//     valuationMethod: 'FIFO', movements: MOCK_MOVEMENTS.slice(0, 2),
//   },
// ];

// // ═══════════════════════════════════════════════════════════
// // STOCK MOVEMENT LOG MODAL
// // ═══════════════════════════════════════════════════════════
// const MovementLogModal: React.FC<{
//   visible: boolean;
//   item: StockItem | null;
//   onClose: () => void;
// }> = ({ visible, item, onClose }) => {
//   const insets = useSafeAreaInsets();
//   const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
//   const fadeAnim = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     if (visible) {
//       Animated.parallel([
//         Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
//         Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
//       ]).start();
//     } else {
//       Animated.parallel([
//         Animated.timing(slideAnim, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }),
//         Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
//       ]).start();
//     }
//   }, [visible]);

//   if (!item) return null;

//   const movements = item.movements || [];

//   const getMovementColor = (type: MovementType) => {
//     switch (type) {
//       case 'stock_in': case 'purchase': case 'return': return COLORS.success;
//       case 'stock_out': case 'sale': return COLORS.error;
//       case 'adjustment': return COLORS.warning;
//       default: return COLORS.textSecondary;
//     }
//   };

//   const getMovementIcon = (type: MovementType) => {
//     switch (type) {
//       case 'stock_in': return 'arrow-down-circle';
//       case 'stock_out': return 'arrow-up-circle';
//       case 'purchase': return 'cart';
//       case 'sale': return 'pricetag';
//       case 'adjustment': return 'build';
//       case 'return': return 'return-up-back';
//       default: return 'swap-horizontal';
//     }
//   };

//   const getMovementLabel = (type: MovementType) => {
//     const labels: Record<MovementType, string> = {
//       stock_in: 'Stock In', stock_out: 'Stock Out',
//       purchase: 'Purchase', sale: 'Sale',
//       adjustment: 'Adjustment', return: 'Return',
//     };
//     return labels[type] || type;
//   };

//   return (
//     <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
//       <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
//         <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
//       </Animated.View>
//       <Animated.View style={[styles.bottomSheet, { paddingBottom: insets.bottom + 16, transform: [{ translateY: slideAnim }] }]}>
//         <View style={styles.dragHandle} />
//         <View style={styles.sheetHeader}>
//           <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose}>
//             <Ionicons name="close" size={22} color={COLORS.textSecondary} />
//           </TouchableOpacity>
//           <View style={{ flex: 1, alignItems: 'center' }}>
//             <Text style={styles.sheetTitle}>Stock Movement Log</Text>
//             <Text style={styles.sheetSubtitle}>{item.name}</Text>
//           </View>
//           <View style={{ width: 36 }} />
//         </View>

//         {/* Summary Row */}
//         <View style={styles.movementSummaryRow}>
//           <View style={styles.movementSummaryItem}>
//             <Ionicons name="arrow-down-circle" size={16} color={COLORS.success} />
//             <Text style={[styles.movementSummaryValue, { color: COLORS.success }]}>
//               {movements.filter(m => ['stock_in', 'purchase', 'return'].includes(m.type)).reduce((s, m) => s + m.qty, 0)}
//             </Text>
//             <Text style={styles.movementSummaryLabel}>In</Text>
//           </View>
//           <View style={styles.movementSummaryDivider} />
//           <View style={styles.movementSummaryItem}>
//             <Ionicons name="arrow-up-circle" size={16} color={COLORS.error} />
//             <Text style={[styles.movementSummaryValue, { color: COLORS.error }]}>
//               {movements.filter(m => ['stock_out', 'sale'].includes(m.type)).reduce((s, m) => s + Math.abs(m.qty), 0)}
//             </Text>
//             <Text style={styles.movementSummaryLabel}>Out</Text>
//           </View>
//           <View style={styles.movementSummaryDivider} />
//           <View style={styles.movementSummaryItem}>
//             <Ionicons name="swap-horizontal" size={16} color={COLORS.warning} />
//             <Text style={[styles.movementSummaryValue, { color: COLORS.warning }]}>
//               {movements.filter(m => m.type === 'adjustment').length}
//             </Text>
//             <Text style={styles.movementSummaryLabel}>Adj.</Text>
//           </View>
//           <View style={styles.movementSummaryDivider} />
//           <View style={styles.movementSummaryItem}>
//             <MaterialCommunityIcons name="package-variant" size={16} color={COLORS.primary} />
//             <Text style={[styles.movementSummaryValue, { color: COLORS.primary }]}>{item.stock}</Text>
//             <Text style={styles.movementSummaryLabel}>Current</Text>
//           </View>
//         </View>

//         {movements.length > 0 ? (
//           <FlatList
//             data={[...movements].reverse()}
//             keyExtractor={m => m.id}
//             contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }}
//             showsVerticalScrollIndicator={false}
//             ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
//             renderItem={({ item: mv, index }) => {
//               const color = getMovementColor(mv.type);
//               const isPositive = mv.qty > 0;
//               return (
//                 <View style={styles.movementRow}>
//                   <View style={styles.movementTimeline}>
//                     <View style={[styles.movementDot, { backgroundColor: color }]}>
//                       <Ionicons name={getMovementIcon(mv.type) as any} size={10} color="#FFF" />
//                     </View>
//                     {index < movements.length - 1 && <View style={styles.movementLine} />}
//                   </View>
//                   <View style={styles.movementContent}>
//                     <View style={styles.movementContentHeader}>
//                       <View style={[styles.movementTypeBadge, { backgroundColor: color + '18' }]}>
//                         <Text style={[styles.movementTypeText, { color }]}>{getMovementLabel(mv.type)}</Text>
//                       </View>
//                       <Text style={[styles.movementQty, { color: isPositive ? COLORS.success : COLORS.error }]}>
//                         {isPositive ? '+' : ''}{mv.qty} {item.unit}
//                       </Text>
//                     </View>
//                     <View style={styles.movementContentBody}>
//                       <Text style={styles.movementDate}>{formatDate(mv.date)}</Text>
//                       {mv.partyName && <Text style={styles.movementMeta}> · {mv.partyName}</Text>}
//                       {mv.invoiceNo && <Text style={styles.movementMeta}> · {mv.invoiceNo}</Text>}
//                       {mv.reason && <Text style={styles.movementReason}>Reason: {mv.reason}</Text>}
//                       {mv.batchNo && <Text style={styles.movementBatch}>Batch: {mv.batchNo}</Text>}
//                     </View>
//                     <View style={styles.movementStockChange}>
//                       <Text style={styles.movementStockText}>{mv.previousStock}</Text>
//                       <Ionicons name="arrow-forward" size={12} color={COLORS.textMuted} />
//                       <Text style={[styles.movementStockText, { color: COLORS.primary, fontWeight: '700' }]}>{mv.newStock}</Text>
//                       <Text style={styles.movementStockUnit}>{item.unit}</Text>
//                     </View>
//                   </View>
//                 </View>
//               );
//             }}
//           />
//         ) : (
//           <View style={styles.emptyMovements}>
//             <Ionicons name="swap-horizontal-outline" size={48} color={COLORS.textMuted} />
//             <Text style={styles.emptyMovementsText}>No movements recorded yet</Text>
//           </View>
//         )}
//       </Animated.View>
//     </Modal>
//   );
// };

// // ═══════════════════════════════════════════════════════════
// // STOCK IN/OUT MODAL
// // ═══════════════════════════════════════════════════════════
// const StockInOutModal: React.FC<{
//   visible: boolean;
//   item: StockItem | null;
//   mode: 'in' | 'out' | 'adjust';
//   onClose: () => void;
//   onConfirm: (item: StockItem, qty: number, reason: string, batchInfo?: Partial<BatchInfo>) => void;
// }> = ({ visible, item, mode, onClose, onConfirm }) => {
//   const insets = useSafeAreaInsets();
//   const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
//   const fadeAnim = useRef(new Animated.Value(0)).current;

//   const [qty, setQty] = useState('');
//   const [reason, setReason] = useState('');
//   const [batchNo, setBatchNo] = useState('');
//   const [expiryDate, setExpiryDate] = useState('');
//   const [showBatch, setShowBatch] = useState(false);

//   const REASONS = {
//     in: ['Purchased from supplier', 'Stock transfer received', 'Return from customer', 'Opening stock', 'Other'],
//     out: ['Sold to customer', 'Stock transfer sent', 'Damaged/Expired', 'Internal use', 'Other'],
//     adjust: ['Physical count mismatch', 'Damaged goods', 'Expiry write-off', 'Theft/Loss', 'System correction', 'Other'],
//   };

//   useEffect(() => {
//     if (visible) {
//       setQty(''); setReason(''); setBatchNo(''); setExpiryDate(''); setShowBatch(false);
//       Animated.parallel([
//         Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
//         Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
//       ]).start();
//     } else {
//       Animated.parallel([
//         Animated.timing(slideAnim, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }),
//         Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
//       ]).start();
//     }
//   }, [visible]);

//   if (!item) return null;

//   const modeConfig = {
//     in: { title: 'Stock In', icon: 'arrow-down-circle', color: COLORS.success, label: 'Add to stock' },
//     out: { title: 'Stock Out', icon: 'arrow-up-circle', color: COLORS.error, label: 'Remove from stock' },
//     adjust: { title: 'Stock Adjustment', icon: 'build', color: COLORS.warning, label: 'Adjust quantity (+ or -)' },
//   }[mode];

//   const handleConfirm = () => {
//     const q = parseFloat(qty);
//     if (isNaN(q) || q === 0) {
//       Alert.alert('Invalid Quantity', 'Please enter a valid quantity.');
//       return;
//     }
//     if (!reason) {
//       Alert.alert('Reason Required', 'Please select or enter a reason.');
//       return;
//     }
//     if (mode === 'out' && q > item.stock) {
//       Alert.alert('Insufficient Stock', `Only ${item.stock} ${item.unit} available.`);
//       return;
//     }
//     const finalQty = mode === 'out' ? -q : q;
//     const batchInfo = batchNo ? { batchNo, expiryDate, qty: q } : undefined;
//     onConfirm(item, finalQty, reason, batchInfo);
//     onClose();
//   };

//   return (
//     <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
//       <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
//         <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
//           <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
//         </Animated.View>
//         <Animated.View style={[styles.bottomSheet, { paddingBottom: insets.bottom + 16, transform: [{ translateY: slideAnim }] }]}>
//           <View style={styles.dragHandle} />
//           <View style={styles.sheetHeader}>
//             <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose}>
//               <Ionicons name="close" size={22} color={COLORS.textSecondary} />
//             </TouchableOpacity>
//             <View style={{ flex: 1, alignItems: 'center' }}>
//               <Text style={styles.sheetTitle}>{modeConfig.title}</Text>
//               <Text style={styles.sheetSubtitle}>{item.name}</Text>
//             </View>
//             <View style={{ width: 36 }} />
//           </View>

//           <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
//             {/* Current Stock Display */}
//             <View style={[styles.currentStockBanner, { backgroundColor: modeConfig.color + '12', borderColor: modeConfig.color + '30' }]}>
//               <View style={[styles.currentStockIcon, { backgroundColor: modeConfig.color + '20' }]}>
//                 <Ionicons name={modeConfig.icon as any} size={22} color={modeConfig.color} />
//               </View>
//               <View>
//                 <Text style={styles.currentStockLabel}>Current Stock</Text>
//                 <Text style={[styles.currentStockValue, { color: modeConfig.color }]}>
//                   {item.stock} {item.unit}
//                 </Text>
//               </View>
//             </View>

//             {/* Quantity Input */}
//             <View style={styles.inputGroup}>
//               <Text style={styles.inputLabel}>
//                 Quantity ({modeConfig.label})
//                 <Text style={{ color: COLORS.error }}> *</Text>
//               </Text>
//               <View style={styles.qtyInputRow}>
//                 <TouchableOpacity
//                   style={styles.qtyStepBtn}
//                   onPress={() => setQty(v => Math.max(0, (parseFloat(v) || 0) - 1).toString())}
//                 >
//                   <Ionicons name="remove" size={20} color={COLORS.text} />
//                 </TouchableOpacity>
//                 <TextInput
//                   style={styles.qtyInput}
//                   placeholder={mode === 'adjust' ? 'e.g. +10 or -5' : '0'}
//                   placeholderTextColor={COLORS.textMuted}
//                   value={qty}
//                   onChangeText={setQty}
//                   keyboardType="numeric"
//                 />
//                 <TouchableOpacity
//                   style={styles.qtyStepBtn}
//                   onPress={() => setQty(v => ((parseFloat(v) || 0) + 1).toString())}
//                 >
//                   <Ionicons name="add" size={20} color={COLORS.text} />
//                 </TouchableOpacity>
//               </View>
//               {qty && !isNaN(parseFloat(qty)) && (
//                 <View style={styles.newStockPreview}>
//                   <Text style={styles.newStockPreviewLabel}>New stock will be: </Text>
//                   <Text style={[styles.newStockPreviewValue, {
//                     color: mode === 'out'
//                       ? (item.stock - parseFloat(qty) <= 0 ? COLORS.error : COLORS.success)
//                       : COLORS.success
//                   }]}>
//                     {mode === 'out'
//                       ? item.stock - parseFloat(qty)
//                       : item.stock + parseFloat(qty)
//                     } {item.unit}
//                   </Text>
//                 </View>
//               )}
//             </View>

//             {/* Quick Reason Chips */}
//             <View style={styles.inputGroup}>
//               <Text style={styles.inputLabel}>Reason <Text style={{ color: COLORS.error }}>*</Text></Text>
//               <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
//                 {REASONS[mode].map(r => (
//                   <TouchableOpacity
//                     key={r}
//                     style={[styles.reasonChip, reason === r && { backgroundColor: modeConfig.color, borderColor: modeConfig.color }]}
//                     onPress={() => setReason(r)}
//                   >
//                     <Text style={[styles.reasonChipText, reason === r && { color: '#FFF' }]}>{r}</Text>
//                   </TouchableOpacity>
//                 ))}
//               </ScrollView>
//               <TextInput
//                 style={styles.reasonInput}
//                 placeholder="Or type custom reason..."
//                 placeholderTextColor={COLORS.textMuted}
//                 value={reason}
//                 onChangeText={setReason}
//               />
//             </View>

//             {/* Batch Tracking Toggle */}
//             {mode === 'in' && (
//               <View style={styles.inputGroup}>
//                 <TouchableOpacity style={styles.batchToggle} onPress={() => setShowBatch(!showBatch)}>
//                   <View style={{ flex: 1 }}>
//                     <Text style={styles.inputLabel}>Batch Details (Optional)</Text>
//                     <Text style={styles.batchToggleDesc}>Add batch/expiry for pharma & FMCG</Text>
//                   </View>
//                   <View style={[styles.toggleSwitch, showBatch && { backgroundColor: modeConfig.color }]}>
//                     <View style={[styles.toggleThumb, showBatch && { transform: [{ translateX: 18 }] }]} />
//                   </View>
//                 </TouchableOpacity>

//                 {showBatch && (
//                   <View style={styles.batchFields}>
//                     <TextInput
//                       style={styles.batchInput}
//                       placeholder="Batch Number (e.g. B2401)"
//                       placeholderTextColor={COLORS.textMuted}
//                       value={batchNo}
//                       onChangeText={setBatchNo}
//                     />
//                     <TextInput
//                       style={styles.batchInput}
//                       placeholder="Expiry Date (YYYY-MM-DD)"
//                       placeholderTextColor={COLORS.textMuted}
//                       value={expiryDate}
//                       onChangeText={setExpiryDate}
//                     />
//                   </View>
//                 )}
//               </View>
//             )}
//           </ScrollView>

//           <View style={styles.sheetFooter}>
//             <TouchableOpacity style={styles.sheetCancelBtn} onPress={onClose} activeOpacity={0.8}>
//               <Text style={styles.sheetCancelText}>Cancel</Text>
//             </TouchableOpacity>
//             <TouchableOpacity
//               style={[styles.sheetConfirmBtn, { backgroundColor: modeConfig.color }]}
//               onPress={handleConfirm} activeOpacity={0.8}
//             >
//               <Ionicons name={modeConfig.icon as any} size={18} color="#FFF" />
//               <Text style={styles.sheetConfirmText}>{modeConfig.title}</Text>
//             </TouchableOpacity>
//           </View>
//         </Animated.View>
//       </KeyboardAvoidingView>
//     </Modal>
//   );
// };

// // ═══════════════════════════════════════════════════════════
// // BATCH TRACKING MODAL
// // ═══════════════════════════════════════════════════════════
// const BatchTrackingModal: React.FC<{
//   visible: boolean;
//   item: StockItem | null;
//   onClose: () => void;
// }> = ({ visible, item, onClose }) => {
//   const insets = useSafeAreaInsets();
//   const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
//   const fadeAnim = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     if (visible) {
//       Animated.parallel([
//         Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
//         Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
//       ]).start();
//     } else {
//       Animated.parallel([
//         Animated.timing(slideAnim, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }),
//         Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
//       ]).start();
//     }
//   }, [visible]);

//   if (!item) return null;
//   const batches = item.batches || [];
//   const expiring = getExpiringBatches(batches);

//   const getBatchStatus = (batch: BatchInfo) => {
//     if (!batch.expiryDate) return { color: COLORS.textMuted, label: 'No expiry' };
//     const daysLeft = Math.ceil((new Date(batch.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
//     if (daysLeft < 0) return { color: COLORS.error, label: 'Expired' };
//     if (daysLeft <= 30) return { color: COLORS.warning, label: `${daysLeft}d left` };
//     if (daysLeft <= 90) return { color: COLORS.orange, label: `${daysLeft}d left` };
//     return { color: COLORS.success, label: `${daysLeft}d left` };
//   };

//   return (
//     <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
//       <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
//         <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
//       </Animated.View>
//       <Animated.View style={[styles.bottomSheet, { paddingBottom: insets.bottom + 16, transform: [{ translateY: slideAnim }] }]}>
//         <View style={styles.dragHandle} />
//         <View style={styles.sheetHeader}>
//           <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose}>
//             <Ionicons name="close" size={22} color={COLORS.textSecondary} />
//           </TouchableOpacity>
//           <View style={{ flex: 1, alignItems: 'center' }}>
//             <Text style={styles.sheetTitle}>Batch Tracking</Text>
//             <Text style={styles.sheetSubtitle}>{item.name} · {batches.length} batches</Text>
//           </View>
//           <View style={{ width: 36 }} />
//         </View>

//         {expiring.length > 0 && (
//           <View style={styles.expiryWarningBanner}>
//             <Ionicons name="warning" size={16} color={COLORS.warning} />
//             <Text style={styles.expiryWarningText}>
//               {expiring.length} batch{expiring.length > 1 ? 'es' : ''} expiring within 30 days!
//             </Text>
//           </View>
//         )}

//         {batches.length > 0 ? (
//           <FlatList
//             data={batches}
//             keyExtractor={b => b.batchNo}
//             contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }}
//             showsVerticalScrollIndicator={false}
//             ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
//             renderItem={({ item: batch }) => {
//               const status = getBatchStatus(batch);
//               return (
//                 <View style={[styles.batchCard, { borderLeftColor: status.color, borderLeftWidth: 3 }]}>
//                   <View style={styles.batchCardHeader}>
//                     <View style={styles.batchCardLeft}>
//                       <Text style={styles.batchNo}>#{batch.batchNo}</Text>
//                       <Text style={styles.batchQty}>{batch.qty} {item.unit}</Text>
//                     </View>
//                     <View style={[styles.batchStatusBadge, { backgroundColor: status.color + '18' }]}>
//                       <Text style={[styles.batchStatusText, { color: status.color }]}>{status.label}</Text>
//                     </View>
//                   </View>
//                   <View style={styles.batchCardBody}>
//                     {batch.mfgDate && (
//                       <View style={styles.batchInfoItem}>
//                         <Feather name="calendar" size={12} color={COLORS.textMuted} />
//                         <Text style={styles.batchInfoText}>Mfg: {formatDate(batch.mfgDate)}</Text>
//                       </View>
//                     )}
//                     {batch.expiryDate && (
//                       <View style={styles.batchInfoItem}>
//                         <Ionicons name="time-outline" size={12} color={status.color} />
//                         <Text style={[styles.batchInfoText, { color: status.color }]}>
//                           Exp: {formatDate(batch.expiryDate)}
//                         </Text>
//                       </View>
//                     )}
//                     <View style={styles.batchInfoItem}>
//                       <Ionicons name="pricetag-outline" size={12} color={COLORS.textMuted} />
//                       <Text style={styles.batchInfoText}>
//                         Cost: {formatCurrencyFull(batch.purchasePrice)}/{item.unit}
//                       </Text>
//                     </View>
//                   </View>
//                 </View>
//               );
//             }}
//           />
//         ) : (
//           <View style={styles.emptyMovements}>
//             <MaterialCommunityIcons name="package-variant-closed" size={48} color={COLORS.textMuted} />
//             <Text style={styles.emptyMovementsText}>No batch information available</Text>
//           </View>
//         )}
//       </Animated.View>
//     </Modal>
//   );
// };

// // ═══════════════════════════════════════════════════════════
// // BARCODE SCANNER MODAL (Mock UI)
// // ═══════════════════════════════════════════════════════════
// const BarcodeScannerModal: React.FC<{
//   visible: boolean;
//   onClose: () => void;
//   onScan: (barcode: string) => void;
// }> = ({ visible, onClose, onScan }) => {
//   const fadeAnim = useRef(new Animated.Value(0)).current;
//   const scanLineAnim = useRef(new Animated.Value(0)).current;
//   const [manualCode, setManualCode] = useState('');

//   useEffect(() => {
//     if (visible) {
//       setManualCode('');
//       Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
//       // Animate scan line
//       Animated.loop(
//         Animated.sequence([
//           Animated.timing(scanLineAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
//           Animated.timing(scanLineAnim, { toValue: 0, duration: 1500, useNativeDriver: true }),
//         ])
//       ).start();
//     } else {
//       Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }).start();
//       scanLineAnim.stopAnimation();
//     }
//   }, [visible]);

//   const scanLineY = scanLineAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 200] });

//   return (
//     <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
//       <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.92)', opacity: fadeAnim }]}>
//         <View style={styles.scannerContainer}>
//           {/* Header */}
//           <View style={styles.scannerHeader}>
//             <TouchableOpacity style={styles.scannerCloseBtn} onPress={onClose}>
//               <Ionicons name="close" size={26} color="#FFF" />
//             </TouchableOpacity>
//             <Text style={styles.scannerTitle}>Scan Barcode</Text>
//             <View style={{ width: 40 }} />
//           </View>

//           {/* Viewfinder */}
//           <View style={styles.scannerViewfinder}>
//             <View style={styles.scannerFrame}>
//               {/* Corner markers */}
//               {[['top', 'left'], ['top', 'right'], ['bottom', 'left'], ['bottom', 'right']].map(([v, h]) => (
//                 <View key={`${v}-${h}`} style={[styles.scannerCorner, { [v]: 0, [h]: 0 }]} />
//               ))}
//               {/* Scan line */}
//               <Animated.View style={[styles.scanLine, { transform: [{ translateY: scanLineY }] }]} />
//             </View>
//             <Text style={styles.scannerHint}>Point camera at barcode to scan</Text>
//           </View>

//           {/* Quick Select Mock */}
//           <View style={styles.scannerQuickItems}>
//             <Text style={styles.scannerQuickTitle}>Or tap to select item:</Text>
//             {['8901234567890', '8901234567891', '8901234567892'].map(code => (
//               <TouchableOpacity
//                 key={code}
//                 style={styles.scannerQuickItem}
//                 onPress={() => { onScan(code); onClose(); }}
//               >
//                 <MaterialCommunityIcons name="barcode" size={18} color={COLORS.primary} />
//                 <Text style={styles.scannerQuickCode}>{code}</Text>
//                 <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
//               </TouchableOpacity>
//             ))}
//           </View>

//           {/* Manual Entry */}
//           <View style={styles.scannerManual}>
//             <TextInput
//               style={styles.scannerManualInput}
//               placeholder="Enter barcode manually..."
//               placeholderTextColor="rgba(255,255,255,0.4)"
//               value={manualCode}
//               onChangeText={setManualCode}
//               keyboardType="numeric"
//             />
//             <TouchableOpacity
//               style={[styles.scannerManualBtn, !manualCode && { opacity: 0.5 }]}
//               onPress={() => { if (manualCode) { onScan(manualCode); onClose(); } }}
//               disabled={!manualCode}
//             >
//               <Text style={styles.scannerManualBtnText}>Search</Text>
//             </TouchableOpacity>
//           </View>
//         </View>
//       </Animated.View>
//     </Modal>
//   );
// };

// // ═══════════════════════════════════════════════════════════
// // EXPORT MODAL
// // ═══════════════════════════════════════════════════════════
// const ExportModal: React.FC<{
//   visible: boolean;
//   onClose: () => void;
//   itemCount: number;
//   totalValue: number;
// }> = ({ visible, onClose, itemCount, totalValue }) => {
//   const insets = useSafeAreaInsets();
//   const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
//   const fadeAnim = useRef(new Animated.Value(0)).current;
//   const [selectedFormat, setSelectedFormat] = useState<'pdf' | 'excel' | null>(null);
//   const [exporting, setExporting] = useState(false);

//   useEffect(() => {
//     if (visible) {
//       setSelectedFormat(null); setExporting(false);
//       Animated.parallel([
//         Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
//         Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
//       ]).start();
//     } else {
//       Animated.parallel([
//         Animated.timing(slideAnim, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }),
//         Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
//       ]).start();
//     }
//   }, [visible]);

//   const handleExport = () => {
//     if (!selectedFormat) { Alert.alert('Select Format', 'Please select PDF or Excel format.'); return; }
//     setExporting(true);
//     setTimeout(() => {
//       setExporting(false);
//       onClose();
//       Alert.alert('Export Successful', `Stock report exported as ${selectedFormat.toUpperCase()}!\n\n${itemCount} items · ${formatCurrencyFull(totalValue)} total value`);
//     }, 1500);
//   };

//   const formats = [
//     { key: 'pdf', label: 'PDF Report', desc: 'Formatted report for CA/audit', icon: 'file-text', color: COLORS.error },
//     { key: 'excel', label: 'Excel Sheet', desc: 'Editable spreadsheet format', icon: 'grid', color: COLORS.success },
//   ];

//   const reportSections = [
//     { label: 'Stock Summary', included: true },
//     { label: 'Item-wise Stock', included: true },
//     { label: 'Category-wise Breakup', included: true },
//     { label: 'Low Stock / Out of Stock', included: true },
//     { label: 'Dead Stock List', included: true },
//     { label: 'Stock Valuation', included: true },
//     { label: 'Batch Information', included: false },
//   ];

//   return (
//     <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
//       <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
//         <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
//       </Animated.View>
//       <Animated.View style={[styles.bottomSheet, { paddingBottom: insets.bottom + 16, transform: [{ translateY: slideAnim }] }]}>
//         <View style={styles.dragHandle} />
//         <View style={styles.sheetHeader}>
//           <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose}>
//             <Ionicons name="close" size={22} color={COLORS.textSecondary} />
//           </TouchableOpacity>
//           <Text style={styles.sheetTitle}>Export Stock Report</Text>
//           <View style={{ width: 36 }} />
//         </View>

//         <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }} showsVerticalScrollIndicator={false}>
//           {/* Summary Banner */}
//           <View style={styles.exportSummaryBanner}>
//             <View style={styles.exportSummaryItem}>
//               <Text style={styles.exportSummaryValue}>{itemCount}</Text>
//               <Text style={styles.exportSummaryLabel}>Items</Text>
//             </View>
//             <View style={styles.exportSummaryDivider} />
//             <View style={styles.exportSummaryItem}>
//               <Text style={styles.exportSummaryValue}>{formatCurrency(totalValue)}</Text>
//               <Text style={styles.exportSummaryLabel}>Total Value</Text>
//             </View>
//           </View>

//           {/* Format Selection */}
//           <Text style={styles.exportSectionLabel}>Select Format</Text>
//           <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
//             {formats.map(f => (
//               <TouchableOpacity
//                 key={f.key}
//                 style={[styles.formatCard, selectedFormat === f.key && { borderColor: f.color, backgroundColor: f.color + '10' }]}
//                 onPress={() => setSelectedFormat(f.key as 'pdf' | 'excel')}
//                 activeOpacity={0.7}
//               >
//                 <View style={[styles.formatIcon, { backgroundColor: f.color + '20' }]}>
//                   <Feather name={f.icon as any} size={22} color={f.color} />
//                 </View>
//                 <Text style={[styles.formatLabel, selectedFormat === f.key && { color: f.color }]}>{f.label}</Text>
//                 <Text style={styles.formatDesc}>{f.desc}</Text>
//                 {selectedFormat === f.key && (
//                   <View style={[styles.formatCheckmark, { backgroundColor: f.color }]}>
//                     <Ionicons name="checkmark" size={12} color="#FFF" />
//                   </View>
//                 )}
//               </TouchableOpacity>
//             ))}
//           </View>

//           {/* Report Sections */}
//           <Text style={styles.exportSectionLabel}>Report Includes</Text>
//           <View style={styles.reportSectionsList}>
//             {reportSections.map((s, i) => (
//               <View key={i} style={[styles.reportSectionItem, i === reportSections.length - 1 && { borderBottomWidth: 0 }]}>
//                 <Ionicons
//                   name={s.included ? 'checkmark-circle' : 'ellipse-outline'}
//                   size={16}
//                   color={s.included ? COLORS.success : COLORS.textMuted}
//                 />
//                 <Text style={[styles.reportSectionText, !s.included && { color: COLORS.textMuted }]}>{s.label}</Text>
//                 {!s.included && <Text style={styles.reportSectionTag}>Pro</Text>}
//               </View>
//             ))}
//           </View>
//         </ScrollView>

//         <View style={styles.sheetFooter}>
//           <TouchableOpacity style={styles.sheetCancelBtn} onPress={onClose} activeOpacity={0.8}>
//             <Text style={styles.sheetCancelText}>Cancel</Text>
//           </TouchableOpacity>
//           <TouchableOpacity
//             style={[styles.sheetConfirmBtn, { backgroundColor: COLORS.primary, opacity: exporting ? 0.7 : 1 }]}
//             onPress={handleExport} activeOpacity={0.8} disabled={exporting}
//           >
//             {exporting
//               ? <Text style={styles.sheetConfirmText}>Generating...</Text>
//               : <><Feather name="download" size={18} color="#FFF" /><Text style={styles.sheetConfirmText}>Export Report</Text></>
//             }
//           </TouchableOpacity>
//         </View>
//       </Animated.View>
//     </Modal>
//   );
// };

// // ═══════════════════════════════════════════════════════════
// // VALUATION METHOD MODAL
// // ═══════════════════════════════════════════════════════════
// const ValuationModal: React.FC<{
//   visible: boolean;
//   currentMethod: ValuationMethod;
//   onClose: () => void;
//   onSelect: (method: ValuationMethod) => void;
// }> = ({ visible, currentMethod, onClose, onSelect }) => {
//   const insets = useSafeAreaInsets();
//   const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
//   const fadeAnim = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     if (visible) {
//       Animated.parallel([
//         Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
//         Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
//       ]).start();
//     } else {
//       Animated.parallel([
//         Animated.timing(slideAnim, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }),
//         Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
//       ]).start();
//     }
//   }, [visible]);

//   const methods: { key: ValuationMethod; title: string; desc: string; example: string }[] = [
//     { key: 'FIFO', title: 'FIFO', desc: 'First In, First Out — Oldest stock sold first', example: 'Used in perishables, pharma' },
//     { key: 'LIFO', title: 'LIFO', desc: 'Last In, First Out — Newest stock sold first', example: 'Used in raw materials' },
//     { key: 'Average', title: 'Weighted Average', desc: 'Average cost of all stock', example: 'Most common in retail' },
//   ];

//   return (
//     <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
//       <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
//         <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
//       </Animated.View>
//       <Animated.View style={[styles.bottomSheet, { paddingBottom: insets.bottom + 16, transform: [{ translateY: slideAnim }] }]}>
//         <View style={styles.dragHandle} />
//         <View style={styles.sheetHeader}>
//           <TouchableOpacity style={styles.sheetCloseBtn} onPress={onClose}>
//             <Ionicons name="close" size={22} color={COLORS.textSecondary} />
//           </TouchableOpacity>
//           <View style={{ flex: 1, alignItems: 'center' }}>
//             <Text style={styles.sheetTitle}>Stock Valuation Method</Text>
//             <Text style={styles.sheetSubtitle}>Select accounting method</Text>
//           </View>
//           <View style={{ width: 36 }} />
//         </View>
//         <View style={{ paddingHorizontal: 16, paddingBottom: 8, gap: 10 }}>
//           {methods.map(m => (
//             <TouchableOpacity
//               key={m.key}
//               style={[styles.valuationCard, currentMethod === m.key && { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight }]}
//               onPress={() => { onSelect(m.key); onClose(); }}
//               activeOpacity={0.7}
//             >
//               <View style={styles.valuationCardLeft}>
//                 <View style={[styles.valuationBadge, { backgroundColor: currentMethod === m.key ? COLORS.primary : COLORS.borderLight }]}>
//                   <Text style={[styles.valuationBadgeText, { color: currentMethod === m.key ? '#FFF' : COLORS.textSecondary }]}>
//                     {m.key}
//                   </Text>
//                 </View>
//                 <View style={{ flex: 1 }}>
//                   <Text style={[styles.valuationTitle, currentMethod === m.key && { color: COLORS.primary }]}>{m.title}</Text>
//                   <Text style={styles.valuationDesc}>{m.desc}</Text>
//                   <Text style={styles.valuationExample}>{m.example}</Text>
//                 </View>
//               </View>
//               {currentMethod === m.key && <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />}
//             </TouchableOpacity>
//           ))}
//         </View>
//       </Animated.View>
//     </Modal>
//   );
// };

// // ═══════════════════════════════════════════════════════════
// // BIG STATS CARD
// // ═══════════════════════════════════════════════════════════
// const BigStatsCard: React.FC<{
//   totalValue: number;
//   totalItems: number;
//   lowStock: number;
//   outOfStock: number;
//   deadStock: number;
//   reorderNeeded: number;
//   shouldAnimate: boolean;
// }> = ({ totalValue, totalItems, lowStock, outOfStock, deadStock, reorderNeeded, shouldAnimate }) => {
//   const scaleAnim = useRef(new Animated.Value(0)).current;
//   const fadeAnim = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     if (shouldAnimate) {
//       scaleAnim.setValue(0.9); fadeAnim.setValue(0);
//       Animated.parallel([
//         Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 7, useNativeDriver: true }),
//         Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
//       ]).start();
//     }
//   }, [shouldAnimate]);

//   return (
//     <Animated.View style={[styles.bigStatsCard, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
//       <View style={styles.mainAmountSection}>
//         <Text style={styles.mainAmountLabel}>Total Stock Value</Text>
//         <Text style={styles.mainAmount}>{formatCurrencyFull(totalValue)}</Text>
//         <View style={styles.itemCountBadge}>
//           <MaterialCommunityIcons name="package-variant" size={14} color={COLORS.primary} />
//           <Text style={styles.itemCountText}>{totalItems} Items</Text>
//         </View>
//       </View>
//       <View style={styles.statsDivider} />
//       <View style={styles.subStatsGrid}>
//         <View style={styles.subStatGridItem}>
//           <View style={[styles.subStatIcon, { backgroundColor: COLORS.warningLight }]}>
//             <Ionicons name="alert-circle" size={16} color={COLORS.warning} />
//           </View>
//           <Text style={[styles.subStatAmount, { color: COLORS.warning }]}>{lowStock}</Text>
//           <Text style={styles.subStatLabel}>Low Stock</Text>
//         </View>
//         <View style={styles.subStatGridDivider} />
//         <View style={styles.subStatGridItem}>
//           <View style={[styles.subStatIcon, { backgroundColor: COLORS.errorLight }]}>
//             <Ionicons name="close-circle" size={16} color={COLORS.error} />
//           </View>
//           <Text style={[styles.subStatAmount, { color: COLORS.error }]}>{outOfStock}</Text>
//           <Text style={styles.subStatLabel}>Out of Stock</Text>
//         </View>
//         <View style={styles.subStatGridDivider} />
//         <View style={styles.subStatGridItem}>
//           <View style={[styles.subStatIcon, { backgroundColor: COLORS.orangeLight }]}>
//             <Ionicons name="time" size={16} color={COLORS.orange} />
//           </View>
//           <Text style={[styles.subStatAmount, { color: COLORS.orange }]}>{deadStock}</Text>
//           <Text style={styles.subStatLabel}>Dead Stock</Text>
//         </View>
//         <View style={styles.subStatGridDivider} />
//         <View style={styles.subStatGridItem}>
//           <View style={[styles.subStatIcon, { backgroundColor: COLORS.infoLight }]}>
//             <Ionicons name="refresh" size={16} color={COLORS.info} />
//           </View>
//           <Text style={[styles.subStatAmount, { color: COLORS.info }]}>{reorderNeeded}</Text>
//           <Text style={styles.subStatLabel}>Reorder</Text>
//         </View>
//       </View>
//     </Animated.View>
//   );
// };

// // ═══════════════════════════════════════════════════════════
// // CATEGORY VIEW
// // ═══════════════════════════════════════════════════════════
// const CategoryView: React.FC<{
//   items: StockItem[];
//   onCategoryPress: (cat: string) => void;
// }> = ({ items, onCategoryPress }) => {
//   const categoryMap = useMemo(() => {
//     const map: Record<string, { count: number; value: number; lowCount: number; items: StockItem[] }> = {};
//     items.filter(i => i.type === 'goods').forEach(item => {
//       if (!map[item.category]) map[item.category] = { count: 0, value: 0, lowCount: 0, items: [] };
//       map[item.category].count++;
//       map[item.category].value += item.stock * item.salePrice;
//       map[item.category].items.push(item);
//       if (item.stock <= item.lowStockAlert) map[item.category].lowCount++;
//     });
//     return map;
//   }, [items]);

//   const CATEGORY_COLORS: Record<string, string> = {
//     'Medicine': '#EF4444', 'Electronics': '#3B82F6', 'Clothing': '#8B5CF6',
//     'Automotive': '#F97316', 'Stationery': '#10B981', 'IT Services': '#4F46E5',
//   };

//   return (
//     <View style={styles.categorySection}>
//       <Text style={styles.categorySectionTitle}>Category-wise Stock</Text>
//       <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingBottom: 4 }}>
//         {Object.entries(categoryMap).map(([cat, data]) => {
//           const color = CATEGORY_COLORS[cat] || COLORS.primary;
//           return (
//             <TouchableOpacity
//               key={cat}
//               style={[styles.categoryCard, { borderTopColor: color }]}
//               onPress={() => onCategoryPress(cat)}
//               activeOpacity={0.7}
//             >
//               <Text style={[styles.categoryCardName, { color }]}>{cat}</Text>
//               <Text style={styles.categoryCardCount}>{data.count} items</Text>
//               <Text style={styles.categoryCardValue}>{formatCurrency(data.value)}</Text>
//               {data.lowCount > 0 && (
//                 <View style={styles.categoryCardAlert}>
//                   <Ionicons name="alert-circle" size={10} color={COLORS.warning} />
//                   <Text style={styles.categoryCardAlertText}>{data.lowCount} low</Text>
//                 </View>
//               )}
//             </TouchableOpacity>
//           );
//         })}
//       </ScrollView>
//     </View>
//   );
// };

// // ═══════════════════════════════════════════════════════════
// // STATUS FILTERS
// // ═══════════════════════════════════════════════════════════
// const StatusFilters: React.FC<{
//   activeFilter: string;
//   counts: { all: number; inStock: number; lowStock: number; outOfStock: number; services: number; deadStock: number; reorder: number };
//   onFilterChange: (filter: string) => void;
// }> = ({ activeFilter, counts, onFilterChange }) => {
//   const filters = [
//     { key: 'all', label: 'All', count: counts.all, color: COLORS.primary, icon: 'grid' },
//     { key: 'inStock', label: 'In Stock', count: counts.inStock, color: COLORS.success, icon: 'checkmark-circle' },
//     { key: 'lowStock', label: 'Low', count: counts.lowStock, color: COLORS.warning, icon: 'alert-circle' },
//     { key: 'outOfStock', label: 'Out', count: counts.outOfStock, color: COLORS.error, icon: 'close-circle' },
//     { key: 'deadStock', label: 'Dead Stock', count: counts.deadStock, color: COLORS.orange, icon: 'time' },
//     { key: 'reorder', label: 'Reorder', count: counts.reorder, color: COLORS.info, icon: 'refresh' },
//     { key: 'services', label: 'Services', count: counts.services, color: COLORS.purple, icon: 'briefcase' },
//   ];

//   return (
//     <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersScrollContent}>
//       {filters.map((filter) => {
//         const isActive = activeFilter === filter.key;
//         return (
//           <TouchableOpacity
//             key={filter.key}
//             style={[styles.filterTab, isActive && { backgroundColor: filter.color, borderColor: filter.color }]}
//             onPress={() => onFilterChange(filter.key)}
//             activeOpacity={0.7}
//           >
//             <Ionicons name={filter.icon as any} size={13} color={isActive ? '#FFF' : COLORS.textSecondary} />
//             <Text style={[styles.filterTabLabel, isActive && { color: '#FFF' }]}>{filter.label}</Text>
//             <View style={[styles.filterTabBadge, isActive && { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
//               <Text style={[styles.filterTabCount, isActive && { color: '#FFF' }]}>{filter.count}</Text>
//             </View>
//           </TouchableOpacity>
//         );
//       })}
//     </ScrollView>
//   );
// };

// // ═══════════════════════════════════════════════════════════
// // REORDER ALERT BANNER
// // ═══════════════════════════════════════════════════════════
// const ReorderAlertBanner: React.FC<{ items: StockItem[]; onPress: () => void }> = ({ items, onPress }) => {
//   const reorderItems = items.filter(i => i.type === 'goods' && i.reorderLevel && i.stock <= i.reorderLevel);
//   if (reorderItems.length === 0) return null;

//   return (
//     <TouchableOpacity style={styles.reorderBanner} onPress={onPress} activeOpacity={0.8}>
//       <View style={styles.reorderBannerLeft}>
//         <View style={styles.reorderBannerIcon}>
//           <Ionicons name="notifications" size={18} color={COLORS.info} />
//         </View>
//         <View>
//           <Text style={styles.reorderBannerTitle}>Reorder Alert</Text>
//           <Text style={styles.reorderBannerDesc}>
//             {reorderItems.length} item{reorderItems.length > 1 ? 's' : ''} need reordering: {reorderItems.map(i => i.name).slice(0, 2).join(', ')}{reorderItems.length > 2 ? '...' : ''}
//           </Text>
//         </View>
//       </View>
//       <Ionicons name="chevron-forward" size={18} color={COLORS.info} />
//     </TouchableOpacity>
//   );
// };

// // ═══════════════════════════════════════════════════════════
// // DEAD STOCK BANNER
// // ═══════════════════════════════════════════════════════════
// const DeadStockBanner: React.FC<{ items: StockItem[]; onPress: () => void }> = ({ items, onPress }) => {
//   const dead = items.filter(isDeadStock);
//   if (dead.length === 0) return null;

//   return (
//     <TouchableOpacity style={styles.deadStockBanner} onPress={onPress} activeOpacity={0.8}>
//       <View style={styles.reorderBannerLeft}>
//         <View style={[styles.reorderBannerIcon, { backgroundColor: COLORS.orangeLight }]}>
//           <Ionicons name="time" size={18} color={COLORS.orange} />
//         </View>
//         <View>
//           <Text style={[styles.reorderBannerTitle, { color: COLORS.orange }]}>Dead Stock Alert</Text>
//           <Text style={styles.reorderBannerDesc}>
//             {dead.length} item{dead.length > 1 ? 's' : ''} not sold in 90+ days
//           </Text>
//         </View>
//       </View>
//       <Ionicons name="chevron-forward" size={18} color={COLORS.orange} />
//     </TouchableOpacity>
//   );
// };

// // ═══════════════════════════════════════════════════════════
// // ITEM DETAIL MODAL (Enhanced)
// // ═══════════════════════════════════════════════════════════
// const ItemDetailModal: React.FC<{
//   visible: boolean;
//   item: StockItem | null;
//   onClose: () => void;
//   onEdit: () => void;
//   onDelete: () => void;
//   onStockIn: () => void;
//   onStockOut: () => void;
//   onAdjust: () => void;
//   onViewMovements: () => void;
//   onViewBatches: () => void;
//   onChangeValuation: () => void;
// }> = ({ visible, item, onClose, onEdit, onDelete, onStockIn, onStockOut, onAdjust, onViewMovements, onViewBatches, onChangeValuation }) => {
//   const insets = useSafeAreaInsets();
//   const slideAnim = useRef(new Animated.Value(600)).current;
//   const fadeAnim = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     if (visible && item) {
//       Animated.parallel([
//         Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 8, useNativeDriver: true }),
//         Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
//       ]).start();
//     } else {
//       Animated.parallel([
//         Animated.timing(slideAnim, { toValue: 600, duration: 250, useNativeDriver: true }),
//         Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
//       ]).start();
//     }
//   }, [visible, item]);

//   if (!item) return null;

//   const stockValue = item.stock * item.salePrice;
//   const profit = item.salePrice - item.purchasePrice;
//   const profitPercent = item.purchasePrice > 0 ? ((profit / item.purchasePrice) * 100).toFixed(1) : '0';
//   const dead = isDeadStock(item);
//   const daysSinceLastSale = getDaysSince(item.lastSoldAt);
//   const expiringBatches = getExpiringBatches(item.batches);

//   const getStockStatus = () => {
//     if (item.type === 'service') return { label: 'Service', color: COLORS.purple, bg: COLORS.purpleLight, icon: 'briefcase' };
//     if (item.stock === 0) return { label: 'Out of Stock', color: COLORS.error, bg: COLORS.errorLight, icon: 'close-circle' };
//     if (item.stock <= item.lowStockAlert) return { label: 'Low Stock', color: COLORS.warning, bg: COLORS.warningLight, icon: 'alert-circle' };
//     return { label: 'In Stock', color: COLORS.success, bg: COLORS.successLight, icon: 'checkmark-circle' };
//   };

//   const status = getStockStatus();
//   const initials = item.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

//   return (
//     <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
//       <View style={styles.detailModalOverlay}>
//         <Animated.View style={[styles.detailModalBackdrop, { opacity: fadeAnim }]}>
//           <TouchableOpacity style={{ flex: 1 }} onPress={onClose} />
//         </Animated.View>
//         <Animated.View style={[styles.detailModal, { paddingBottom: insets.bottom + 20, transform: [{ translateY: slideAnim }] }]}>
//           <View style={styles.dragHandle} />
//           <View style={styles.detailModalHeader}>
//             <TouchableOpacity style={styles.detailModalCloseBtn} onPress={onClose}>
//               <Ionicons name="close" size={22} color={COLORS.textSecondary} />
//             </TouchableOpacity>
//             <Text style={styles.detailModalTitle}>Item Details</Text>
//             <TouchableOpacity style={styles.detailModalDeleteBtn} onPress={onDelete}>
//               <Feather name="trash-2" size={18} color={COLORS.error} />
//             </TouchableOpacity>
//           </View>

//           <ScrollView showsVerticalScrollIndicator={false}>
//             {/* Profile */}
//             <View style={styles.detailProfile}>
//               <View style={[styles.detailAvatar, item.type === 'service' && { backgroundColor: COLORS.purple }]}>
//                 <Text style={styles.detailAvatarText}>{initials}</Text>
//               </View>
//               <Text style={styles.detailName}>{item.name}</Text>
//               <View style={styles.detailMetaRow}>
//                 {item.sku && <Text style={styles.detailSku}>{item.sku}</Text>}
//                 {item.sku && <View style={styles.detailMetaDot} />}
//                 <Text style={styles.detailCategory}>{item.category}</Text>
//                 {item.barcode && (
//                   <>
//                     <View style={styles.detailMetaDot} />
//                     <MaterialCommunityIcons name="barcode" size={14} color={COLORS.textSecondary} />
//                   </>
//                 )}
//               </View>
//               {item.brand && <Text style={styles.detailBrand}>Brand: {item.brand}</Text>}
//               <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
//                 <View style={[styles.detailStatusBadge, { backgroundColor: status.bg }]}>
//                   <Ionicons name={status.icon as any} size={14} color={status.color} />
//                   <Text style={[styles.detailStatusText, { color: status.color }]}>{status.label}</Text>
//                 </View>
//                 {dead && (
//                   <View style={[styles.detailStatusBadge, { backgroundColor: COLORS.orangeLight }]}>
//                     <Ionicons name="time" size={14} color={COLORS.orange} />
//                     <Text style={[styles.detailStatusText, { color: COLORS.orange }]}>Dead Stock ({daysSinceLastSale}d)</Text>
//                   </View>
//                 )}
//                 {expiringBatches.length > 0 && (
//                   <View style={[styles.detailStatusBadge, { backgroundColor: COLORS.warningLight }]}>
//                     <Ionicons name="warning" size={14} color={COLORS.warning} />
//                     <Text style={[styles.detailStatusText, { color: COLORS.warning }]}>{expiringBatches.length} Batch Expiring</Text>
//                   </View>
//                 )}
//               </View>
//             </View>

//             {/* Valuation Method */}
//             <TouchableOpacity style={styles.valuationMethodRow} onPress={onChangeValuation} activeOpacity={0.7}>
//               <View style={styles.valuationMethodLeft}>
//                 <View style={[styles.valuationMethodIcon, { backgroundColor: COLORS.primaryLight }]}>
//                   <Ionicons name="calculator-outline" size={16} color={COLORS.primary} />
//                 </View>
//                 <View>
//                   <Text style={styles.valuationMethodLabel}>Valuation Method</Text>
//                   <Text style={styles.valuationMethodValue}>{item.valuationMethod || 'Average'}</Text>
//                 </View>
//               </View>
//               <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
//             </TouchableOpacity>

//             {/* Stock In/Out Quick Buttons */}
//             {item.type === 'goods' && (
//               <View style={styles.quickStockActions}>
//                 <TouchableOpacity style={[styles.quickStockBtn, { backgroundColor: COLORS.successLight, borderColor: COLORS.success + '30' }]} onPress={onStockIn} activeOpacity={0.7}>
//                   <Ionicons name="arrow-down-circle" size={20} color={COLORS.success} />
//                   <Text style={[styles.quickStockBtnText, { color: COLORS.success }]}>Stock In</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity style={[styles.quickStockBtn, { backgroundColor: COLORS.errorLight, borderColor: COLORS.error + '30' }]} onPress={onStockOut} activeOpacity={0.7}>
//                   <Ionicons name="arrow-up-circle" size={20} color={COLORS.error} />
//                   <Text style={[styles.quickStockBtnText, { color: COLORS.error }]}>Stock Out</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity style={[styles.quickStockBtn, { backgroundColor: COLORS.warningLight, borderColor: COLORS.warning + '30' }]} onPress={onAdjust} activeOpacity={0.7}>
//                   <Ionicons name="build-outline" size={20} color={COLORS.warning} />
//                   <Text style={[styles.quickStockBtnText, { color: COLORS.warning }]}>Adjust</Text>
//                 </TouchableOpacity>
//               </View>
//             )}

//             {/* Stock Overview */}
//             {item.type === 'goods' && (
//               <View style={styles.detailSection}>
//                 <Text style={styles.detailSectionTitle}>Stock Overview</Text>
//                 <View style={styles.stockOverviewGrid}>
//                   <View style={styles.stockOverviewCard}>
//                     <View style={[styles.stockOverviewIcon, { backgroundColor: COLORS.primaryLight }]}>
//                       <MaterialCommunityIcons name="package-variant" size={20} color={COLORS.primary} />
//                     </View>
//                     <Text style={styles.stockOverviewLabel}>Current Stock</Text>
//                     <Text style={styles.stockOverviewValue}>{item.stock} {item.unit}</Text>
//                   </View>
//                   <View style={styles.stockOverviewCard}>
//                     <View style={[styles.stockOverviewIcon, { backgroundColor: COLORS.warningLight }]}>
//                       <Ionicons name="alert-circle" size={20} color={COLORS.warning} />
//                     </View>
//                     <Text style={styles.stockOverviewLabel}>Low Stock Alert</Text>
//                     <Text style={styles.stockOverviewValue}>{item.lowStockAlert} {item.unit}</Text>
//                   </View>
//                   {item.reorderLevel && (
//                     <View style={styles.stockOverviewCard}>
//                       <View style={[styles.stockOverviewIcon, { backgroundColor: COLORS.infoLight }]}>
//                         <Ionicons name="refresh" size={20} color={COLORS.info} />
//                       </View>
//                       <Text style={styles.stockOverviewLabel}>Reorder Level</Text>
//                       <Text style={styles.stockOverviewValue}>{item.reorderLevel} {item.unit}</Text>
//                     </View>
//                   )}
//                   {item.lastSoldAt && (
//                     <View style={styles.stockOverviewCard}>
//                       <View style={[styles.stockOverviewIcon, { backgroundColor: dead ? COLORS.orangeLight : COLORS.tealLight }]}>
//                         <Ionicons name="time-outline" size={20} color={dead ? COLORS.orange : COLORS.teal} />
//                       </View>
//                       <Text style={styles.stockOverviewLabel}>Last Sold</Text>
//                       <Text style={[styles.stockOverviewValue, { color: dead ? COLORS.orange : COLORS.text, fontSize: 12 }]}>
//                         {daysSinceLastSale}d ago
//                       </Text>
//                     </View>
//                   )}
//                 </View>

//                 {/* Stock level bar */}
//                 {item.stock > 0 && (
//                   <View style={styles.stockLevelBar}>
//                     <View style={styles.stockLevelBarBg}>
//                       <View style={[styles.stockLevelBarFill, {
//                         width: `${Math.min((item.stock / Math.max(item.stock, item.lowStockAlert * 3)) * 100, 100)}%` as any,
//                         backgroundColor: item.stock <= item.lowStockAlert ? COLORS.error : item.stock <= item.lowStockAlert * 1.5 ? COLORS.warning : COLORS.success,
//                       }]} />
//                       {/* Low stock marker */}
//                       <View style={[styles.stockLevelMarker, {
//                         left: `${Math.min((item.lowStockAlert / Math.max(item.stock, item.lowStockAlert * 3)) * 100, 100)}%` as any,
//                       }]} />
//                     </View>
//                     <View style={styles.stockLevelBarLabels}>
//                       <Text style={styles.stockLevelBarLabel}>0</Text>
//                       <Text style={[styles.stockLevelBarLabel, { color: COLORS.warning }]}>Alert: {item.lowStockAlert}</Text>
//                       <Text style={styles.stockLevelBarLabel}>{item.stock}</Text>
//                     </View>
//                   </View>
//                 )}
//               </View>
//             )}

//             {/* Action Rows */}
//             {item.type === 'goods' && (
//               <View style={styles.detailActionRows}>
//                 <TouchableOpacity style={styles.detailActionRow} onPress={onViewMovements} activeOpacity={0.7}>
//                   <View style={[styles.detailActionRowIcon, { backgroundColor: COLORS.primaryLight }]}>
//                     <Ionicons name="swap-horizontal" size={18} color={COLORS.primary} />
//                   </View>
//                   <View style={{ flex: 1 }}>
//                     <Text style={styles.detailActionRowTitle}>Stock Movement Log</Text>
//                     <Text style={styles.detailActionRowDesc}>{(item.movements || []).length} entries recorded</Text>
//                   </View>
//                   <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
//                 </TouchableOpacity>

//                 {item.batches && item.batches.length > 0 && (
//                   <TouchableOpacity style={styles.detailActionRow} onPress={onViewBatches} activeOpacity={0.7}>
//                     <View style={[styles.detailActionRowIcon, { backgroundColor: COLORS.tealLight }]}>
//                       <MaterialCommunityIcons name="package-variant" size={18} color={COLORS.teal} />
//                     </View>
//                     <View style={{ flex: 1 }}>
//                       <Text style={styles.detailActionRowTitle}>Batch Tracking</Text>
//                       <Text style={styles.detailActionRowDesc}>
//                         {item.batches.length} batches · {expiringBatches.length > 0 ? `${expiringBatches.length} expiring soon` : 'All OK'}
//                       </Text>
//                     </View>
//                     {expiringBatches.length > 0 && <Ionicons name="warning" size={16} color={COLORS.warning} />}
//                     <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
//                   </TouchableOpacity>
//                 )}
//               </View>
//             )}

//             {/* Pricing */}
//             <View style={styles.detailSection}>
//               <Text style={styles.detailSectionTitle}>Pricing Details</Text>
//               <View style={styles.detailPricingGrid}>
//                 {item.type === 'goods' && (
//                   <View style={styles.pricingCard}>
//                     <Text style={styles.pricingLabel}>Stock Value</Text>
//                     <Text style={[styles.pricingValue, { color: COLORS.primary }]}>{formatCurrencyFull(stockValue)}</Text>
//                     <Text style={styles.pricingSubtext}>{item.stock} × {formatCurrency(item.salePrice)}</Text>
//                   </View>
//                 )}
//                 <View style={styles.pricingCard}>
//                   <Text style={styles.pricingLabel}>Sale Price</Text>
//                   <Text style={[styles.pricingValue, { color: COLORS.success }]}>{formatCurrencyFull(item.salePrice)}</Text>
//                   <Text style={styles.pricingSubtext}>per {item.unit}</Text>
//                 </View>
//                 <View style={styles.pricingCard}>
//                   <Text style={styles.pricingLabel}>Purchase Price</Text>
//                   <Text style={styles.pricingValue}>{formatCurrencyFull(item.purchasePrice)}</Text>
//                   <Text style={styles.pricingSubtext}>per {item.unit}</Text>
//                 </View>
//                 {item.mrpPrice > 0 && (
//                   <View style={styles.pricingCard}>
//                     <Text style={styles.pricingLabel}>MRP</Text>
//                     <Text style={styles.pricingValue}>{formatCurrencyFull(item.mrpPrice)}</Text>
//                     <Text style={styles.pricingSubtext}>per {item.unit}</Text>
//                   </View>
//                 )}
//                 <View style={styles.pricingCard}>
//                   <Text style={styles.pricingLabel}>Profit Margin</Text>
//                   <Text style={[styles.pricingValue, { color: COLORS.success }]}>{profitPercent}%</Text>
//                   <Text style={styles.pricingSubtext}>{formatCurrency(profit)} per {item.unit}</Text>
//                 </View>
//               </View>

//               <View style={styles.gstInfo}>
//                 <Ionicons name="shield-checkmark" size={16} color={COLORS.primary} />
//                 <Text style={styles.gstInfoText}>
//                   GST {item.gstRate}% {item.taxInclusive ? '(Inclusive)' : '(Exclusive)'}
//                   {(item.hsn || item.sac) ? ` · ${item.type === 'service' ? 'SAC' : 'HSN'}: ${item.hsn || item.sac}` : ''}
//                 </Text>
//               </View>
//             </View>

//             {/* Additional Info */}
//             {(item.description || item.location) && (
//               <View style={styles.detailSection}>
//                 <Text style={styles.detailSectionTitle}>Additional Information</Text>
//                 {item.location && (
//                   <View style={styles.infoRow}>
//                     <Ionicons name="location" size={16} color={COLORS.textSecondary} />
//                     <Text style={styles.infoText}>{item.location}</Text>
//                   </View>
//                 )}
//                 {item.description && (
//                   <View style={styles.descriptionBox}>
//                     <Text style={styles.descriptionText}>{item.description}</Text>
//                   </View>
//                 )}
//               </View>
//             )}

//             <View style={styles.lastUpdatedSection}>
//               <Ionicons name="time-outline" size={14} color={COLORS.textMuted} />
//               <Text style={styles.lastUpdatedText}>Last updated on {formatDate(item.updatedAt)}</Text>
//             </View>
//           </ScrollView>

//           <View style={styles.detailModalFooter}>
//             <TouchableOpacity
//               style={[styles.detailActionBtn, { backgroundColor: COLORS.error, flex: 1 }]}
//               onPress={onDelete} activeOpacity={0.8}
//             >
//               <Feather name="trash-2" size={16} color="#FFF" />
//               <Text style={styles.detailActionBtnText}>Delete</Text>
//             </TouchableOpacity>
//             <TouchableOpacity
//               style={[styles.detailActionBtn, { backgroundColor: COLORS.primary, flex: 2 }]}
//               onPress={onEdit} activeOpacity={0.8}
//             >
//               <Feather name="edit-2" size={16} color="#FFF" />
//               <Text style={styles.detailActionBtnText}>Edit Item</Text>
//             </TouchableOpacity>
//           </View>
//         </Animated.View>
//       </View>
//     </Modal>
//   );
// };

// // ═══════════════════════════════════════════════════════════
// // STOCK ITEM CARD (Enhanced)
// // ═══════════════════════════════════════════════════════════
// const StockItemCard: React.FC<{
//   item: StockItem;
//   onPress: () => void;
//   onEdit: () => void;
//   onDelete: () => void;
//   onStockIn: () => void;
//   onStockOut: () => void;
//   index: number;
//   animationKey: number;
// }> = ({ item, onPress, onEdit, onDelete, onStockIn, onStockOut, index, animationKey }) => {
//   const fadeAnim = useRef(new Animated.Value(0)).current;
//   const slideAnim = useRef(new Animated.Value(30)).current;
//   const scaleAnim = useRef(new Animated.Value(1)).current;

//   useEffect(() => {
//     fadeAnim.setValue(0); slideAnim.setValue(30);
//     Animated.parallel([
//       Animated.timing(fadeAnim, { toValue: 1, duration: 400, delay: Math.min(index * 50, 400), useNativeDriver: true }),
//       Animated.spring(slideAnim, { toValue: 0, tension: 50, friction: 7, delay: Math.min(index * 50, 400), useNativeDriver: true }),
//     ]).start();
//   }, [animationKey]);

//   const getStockStatus = () => {
//     if (item.type === 'service') return { status: 'service' as const, label: 'Service', color: COLORS.purple, bg: COLORS.purpleLight, icon: 'briefcase' };
//     if (item.stock === 0) return { status: 'out' as const, label: 'Out', color: COLORS.error, bg: COLORS.errorLight, icon: 'close-circle' };
//     if (item.stock <= item.lowStockAlert) return { status: 'low' as const, label: 'Low', color: COLORS.warning, bg: COLORS.warningLight, icon: 'alert-circle' };
//     return { status: 'ok' as const, label: 'In Stock', color: COLORS.success, bg: COLORS.successLight, icon: 'checkmark-circle' };
//   };

//   const status = getStockStatus();
//   const stockValue = item.stock * item.salePrice;
//   const initials = item.name.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
//   const dead = isDeadStock(item);
//   const expiringBatches = getExpiringBatches(item.batches);
//   const needsReorder = item.reorderLevel && item.stock <= item.reorderLevel;

//   // Color-coded left border based on stock status
//   const cardBorderColor = item.type === 'goods'
//     ? item.stock === 0 ? COLORS.error
//     : item.stock <= item.lowStockAlert ? COLORS.warning
//     : dead ? COLORS.orange
//     : COLORS.success
//     : COLORS.purple;

//   return (
//     <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: scaleAnim }] }}>
//       <TouchableOpacity
//         style={[styles.itemCard, { borderLeftWidth: 3, borderLeftColor: cardBorderColor }]}
//         onPress={onPress}
//         onPressIn={() => Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true }).start()}
//         onPressOut={() => Animated.spring(scaleAnim, { toValue: 1, friction: 3, useNativeDriver: true }).start()}
//         activeOpacity={1}
//       >
//         <View style={styles.itemHeader}>
//           <View style={[styles.itemAvatar, { backgroundColor: cardBorderColor }]}>
//             <Text style={styles.itemAvatarText}>{initials}</Text>
//           </View>
//           <View style={styles.itemInfo}>
//             <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
//               <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
//               {dead && <Ionicons name="time" size={13} color={COLORS.orange} />}
//               {expiringBatches.length > 0 && <Ionicons name="warning" size={13} color={COLORS.warning} />}
//               {needsReorder && <Ionicons name="refresh" size={13} color={COLORS.info} />}
//             </View>
//             <View style={styles.itemMeta}>
//               {item.sku && <><Text style={styles.itemSku}>{item.sku}</Text><View style={styles.metaDot} /></>}
//               <Text style={styles.itemCategory}>{item.category}</Text>
//               {item.barcode && <><View style={styles.metaDot} /><MaterialCommunityIcons name="barcode" size={12} color={COLORS.textMuted} /></>}
//             </View>
//           </View>
//           <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
//             <Ionicons name={status.icon as any} size={13} color={status.color} />
//             <Text style={[styles.statusLabel, { color: status.color }]}>{status.label}</Text>
//           </View>
//         </View>

//         {/* Valuation badge */}
//         {item.valuationMethod && item.type === 'goods' && (
//           <View style={styles.valuationPill}>
//             <Text style={styles.valuationPillText}>{item.valuationMethod}</Text>
//           </View>
//         )}

//         {/* Dead stock / reorder warnings */}
//         {dead && (
//           <View style={[styles.warningRow, { backgroundColor: COLORS.orangeLight }]}>
//             <Ionicons name="time" size={13} color={COLORS.orange} />
//             <Text style={[styles.warningRowText, { color: COLORS.orange }]}>
//               Dead Stock — Not sold in {getDaysSince(item.lastSoldAt)} days
//             </Text>
//           </View>
//         )}
//         {needsReorder && !dead && (
//           <View style={[styles.warningRow, { backgroundColor: COLORS.infoLight }]}>
//             <Ionicons name="refresh" size={13} color={COLORS.info} />
//             <Text style={[styles.warningRowText, { color: COLORS.info }]}>
//               Reorder needed — Stock at {item.stock} (Level: {item.reorderLevel})
//             </Text>
//           </View>
//         )}
//         {expiringBatches.length > 0 && (
//           <View style={[styles.warningRow, { backgroundColor: COLORS.warningLight }]}>
//             <Ionicons name="warning" size={13} color={COLORS.warning} />
//             <Text style={[styles.warningRowText, { color: COLORS.warning }]}>
//               {expiringBatches.length} batch{expiringBatches.length > 1 ? 'es' : ''} expiring soon
//             </Text>
//           </View>
//         )}

//         {/* Stock section */}
//         <View style={styles.stockSection}>
//           <View style={styles.stockRow}>
//             {item.type === 'goods' ? (
//               <>
//                 <View style={styles.stockGroup}>
//                   <Text style={styles.stockLabel}>Current Stock</Text>
//                   <View style={styles.stockValueRow}>
//                     <Text style={[styles.stockValue, {
//                       color: item.stock === 0 ? COLORS.error : item.stock <= item.lowStockAlert ? COLORS.warning : COLORS.text
//                     }]}>{item.stock}</Text>
//                     <Text style={styles.stockUnit}>{item.unit}</Text>
//                   </View>
//                 </View>
//                 <View style={styles.stockDivider} />
//                 <View style={styles.stockGroup}>
//                   <Text style={styles.stockLabel}>Alert Level</Text>
//                   <View style={styles.stockValueRow}>
//                     <Text style={[styles.stockValue, { color: COLORS.textSecondary }]}>{item.lowStockAlert}</Text>
//                     <Text style={styles.stockUnit}>{item.unit}</Text>
//                   </View>
//                 </View>
//               </>
//             ) : (
//               <View style={styles.stockGroup}>
//                 <Text style={styles.stockLabel}>Service Rate</Text>
//                 <View style={styles.stockValueRow}>
//                   <Text style={styles.stockValue}>{formatCurrency(item.salePrice)}</Text>
//                   <Text style={styles.stockUnit}>/{item.unit}</Text>
//                 </View>
//               </View>
//             )}
//             <View style={styles.valueSection}>
//               <Text style={styles.valueLabel}>{item.type === 'goods' ? 'Value' : 'Rate'}</Text>
//               <Text style={styles.valueAmount}>
//                 {item.type === 'goods' ? formatCurrency(stockValue) : formatCurrency(item.salePrice)}
//               </Text>
//             </View>
//           </View>
//         </View>

//         {/* Quick actions */}
//         <View style={styles.cardActions}>
//           {item.type === 'goods' && (
//             <>
//               <TouchableOpacity style={[styles.cardActionBtn, { backgroundColor: COLORS.successLight, borderColor: COLORS.success + '30' }]} onPress={onStockIn} activeOpacity={0.7}>
//                 <Ionicons name="arrow-down-circle" size={16} color={COLORS.success} />
//                 <Text style={[styles.cardActionText, { color: COLORS.success }]}>In</Text>
//               </TouchableOpacity>
//               <TouchableOpacity style={[styles.cardActionBtn, { backgroundColor: COLORS.errorLight, borderColor: COLORS.error + '30' }]} onPress={onStockOut} activeOpacity={0.7}>
//                 <Ionicons name="arrow-up-circle" size={16} color={COLORS.error} />
//                 <Text style={[styles.cardActionText, { color: COLORS.error }]}>Out</Text>
//               </TouchableOpacity>
//             </>
//           )}
//           <TouchableOpacity style={styles.cardActionBtn} onPress={onPress} activeOpacity={0.7}>
//             <Ionicons name="eye-outline" size={16} color={COLORS.textSecondary} />
//             <Text style={styles.cardActionText}>View</Text>
//           </TouchableOpacity>
//           <TouchableOpacity style={styles.cardActionBtn} onPress={onEdit} activeOpacity={0.7}>
//             <Feather name="edit-2" size={15} color={COLORS.primary} />
//             <Text style={[styles.cardActionText, { color: COLORS.primary }]}>Edit</Text>
//           </TouchableOpacity>
//           <TouchableOpacity style={[styles.cardActionBtn, { backgroundColor: COLORS.errorLight, borderColor: COLORS.error + '20' }]} onPress={onDelete} activeOpacity={0.7}>
//             <Feather name="trash-2" size={15} color={COLORS.error} />
//           </TouchableOpacity>
//         </View>
//       </TouchableOpacity>
//     </Animated.View>
//   );
// };

// // ═══════════════════════════════════════════════════════════
// // EMPTY STATE
// // ═══════════════════════════════════════════════════════════
// const EmptyState: React.FC<{ onAction: () => void; shouldAnimate: boolean }> = ({ onAction, shouldAnimate }) => {
//   const scaleAnim = useRef(new Animated.Value(0)).current;
//   const fadeAnim = useRef(new Animated.Value(0)).current;
//   useEffect(() => {
//     if (shouldAnimate) {
//       Animated.parallel([
//         Animated.spring(scaleAnim, { toValue: 1, tension: 40, friction: 7, useNativeDriver: true }),
//         Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
//       ]).start();
//     }
//   }, [shouldAnimate]);
//   return (
//     <Animated.View style={[styles.emptyState, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
//       <View style={styles.emptyIconBg}>
//         <MaterialCommunityIcons name="package-variant-closed" size={48} color={COLORS.textMuted} />
//       </View>
//       <Text style={styles.emptyTitle}>No Items Yet</Text>
//       <Text style={styles.emptyDesc}>Start adding items to track inventory and manage stock levels</Text>
//       <TouchableOpacity style={styles.emptyBtn} onPress={onAction} activeOpacity={0.8}>
//         <Ionicons name="add" size={20} color="#FFF" />
//         <Text style={styles.emptyBtnText}>Add First Item</Text>
//       </TouchableOpacity>
//     </Animated.View>
//   );
// };

// // ═══════════════════════════════════════════════════════════
// // FAB
// // ═══════════════════════════════════════════════════════════
// const AnimatedFAB: React.FC<{ onPress: () => void; bottom: number; shouldAnimate: boolean }> = ({ onPress, bottom, shouldAnimate }) => {
//   const scaleAnim = useRef(new Animated.Value(0)).current;
//   useEffect(() => {
//     if (shouldAnimate) {
//       Animated.spring(scaleAnim, { toValue: 1, tension: 50, friction: 5, delay: 300, useNativeDriver: true }).start();
//     }
//   }, [shouldAnimate]);
//   return (
//     <Animated.View style={[styles.fab, { bottom, transform: [{ scale: scaleAnim }] }]}>
//       <TouchableOpacity style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }} onPress={onPress} activeOpacity={0.9}>
//         <Ionicons name="add" size={28} color="#FFF" />
//       </TouchableOpacity>
//     </Animated.View>
//   );
// };

// // ═══════════════════════════════════════════════════════════
// // MAIN SCREEN
// // ═══════════════════════════════════════════════════════════
// export default function StockScreen() {
//   const navigation = useNavigation<RootStackNav>();
//   const insets = useSafeAreaInsets();
//   const searchInputRef = useRef<TextInput>(null);

//   const [refreshing, setRefreshing] = useState(false);
//   const [searchQuery, setSearchQuery] = useState('');
//   const [activeFilter, setActiveFilter] = useState('all');
//   const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
//   const [items, setItems] = useState<StockItem[]>(MOCK_ITEMS);
//   const [animationKey, setAnimationKey] = useState(1);
//   const [globalValuation, setGlobalValuation] = useState<ValuationMethod>('Average');

//   // Modal states
//   const [detailModal, setDetailModal] = useState<{ visible: boolean; item: StockItem | null }>({ visible: false, item: null });
//   const [movementModal, setMovementModal] = useState<{ visible: boolean; item: StockItem | null }>({ visible: false, item: null });
//   const [stockInOutModal, setStockInOutModal] = useState<{ visible: boolean; item: StockItem | null; mode: 'in' | 'out' | 'adjust' }>({ visible: false, item: null, mode: 'in' });
//   const [batchModal, setBatchModal] = useState<{ visible: boolean; item: StockItem | null }>({ visible: false, item: null });
//   const [scannerVisible, setScannerVisible] = useState(false);
//   const [exportVisible, setExportVisible] = useState(false);
//   const [valuationVisible, setValuationVisible] = useState(false);

//   const loadItems = useCallback(() => {
//     // Use MOCK_ITEMS for demo — replace with ItemStore.getAll() in production
//     setItems(MOCK_ITEMS);
//     setAnimationKey(prev => prev + 1);
//   }, []);

//   useFocusEffect(useCallback(() => { loadItems(); }, [loadItems]));

//   const stats = useMemo(() => {
//     const goods = items.filter(i => i.type === 'goods');
//     const services = items.filter(i => i.type === 'service');
//     return {
//       totalItems: items.length,
//       lowStock: goods.filter(i => i.stock <= i.lowStockAlert && i.stock > 0).length,
//       outOfStock: goods.filter(i => i.stock === 0).length,
//       inStock: goods.filter(i => i.stock > i.lowStockAlert).length,
//       deadStock: goods.filter(isDeadStock).length,
//       reorder: goods.filter(i => i.reorderLevel && i.stock <= i.reorderLevel).length,
//       totalValue: goods.reduce((s, i) => s + i.stock * i.salePrice, 0),
//       services: services.length,
//     };
//   }, [items]);

//   const filteredItems = useMemo(() => {
//     let result = [...items];

//     // Category filter
//     if (selectedCategory) result = result.filter(i => i.category === selectedCategory);

//     // Text search
//     if (searchQuery) {
//       const q = searchQuery.toLowerCase();
//       result = result.filter(i =>
//         i.name.toLowerCase().includes(q) ||
//         i.sku?.toLowerCase().includes(q) ||
//         i.category.toLowerCase().includes(q) ||
//         i.barcode?.includes(q)
//       );
//     }

//     // Status filter
//     if (activeFilter === 'inStock') result = result.filter(i => i.type === 'goods' && i.stock > i.lowStockAlert);
//     else if (activeFilter === 'lowStock') result = result.filter(i => i.type === 'goods' && i.stock <= i.lowStockAlert && i.stock > 0);
//     else if (activeFilter === 'outOfStock') result = result.filter(i => i.type === 'goods' && i.stock === 0);
//     else if (activeFilter === 'deadStock') result = result.filter(isDeadStock);
//     else if (activeFilter === 'reorder') result = result.filter(i => i.type === 'goods' && i.reorderLevel && i.stock <= i.reorderLevel);
//     else if (activeFilter === 'services') result = result.filter(i => i.type === 'service');

//     result.sort((a, b) => {
//       if (a.type === 'service' && b.type === 'goods') return 1;
//       if (a.type === 'goods' && b.type === 'service') return -1;
//       if (a.type === 'goods' && b.type === 'goods') {
//         if (a.stock === 0 && b.stock !== 0) return -1;
//         if (b.stock === 0 && a.stock !== 0) return 1;
//         if (a.stock <= a.lowStockAlert && b.stock > b.lowStockAlert) return -1;
//         if (b.stock <= b.lowStockAlert && a.stock > a.lowStockAlert) return 1;
//       }
//       return a.name.localeCompare(b.name);
//     });
//     return result;
//   }, [items, searchQuery, activeFilter, selectedCategory]);

//   const handleStockInOut = useCallback((item: StockItem, qty: number, reason: string, batchInfo?: Partial<BatchInfo>) => {
//     setItems(prev => prev.map(i => {
//       if (i.id !== item.id) return i;
//       const newStock = Math.max(0, i.stock + qty);
//       const newMovement: StockMovement = {
//         id: `m${Date.now()}`,
//         date: new Date().toISOString().split('T')[0],
//         type: qty > 0 ? 'stock_in' : qty < 0 ? 'stock_out' : 'adjustment',
//         qty, previousStock: i.stock, newStock, reason,
//         batchNo: batchInfo?.batchNo,
//       };
//       const updatedBatches = batchInfo?.batchNo
//         ? [...(i.batches || []), { batchNo: batchInfo.batchNo!, expiryDate: batchInfo.expiryDate, qty: Math.abs(qty), purchasePrice: i.purchasePrice }]
//         : i.batches;
//       return { ...i, stock: newStock, updatedAt: new Date().toISOString(), movements: [...(i.movements || []), newMovement], batches: updatedBatches };
//     }));
//     Alert.alert('Success', `Stock ${qty > 0 ? 'added' : 'removed'} successfully!\nNew stock: ${Math.max(0, item.stock + qty)} ${item.unit}`);
//   }, []);

//   const handleBarcodeScan = useCallback((barcode: string) => {
//     const found = items.find(i => i.barcode === barcode);
//     if (found) {
//       setDetailModal({ visible: true, item: found });
//       Alert.alert('Item Found', `Found: ${found.name}`);
//     } else {
//       Alert.alert('Not Found', `No item with barcode ${barcode}. Add it as a new item?`, [
//         { text: 'Cancel', style: 'cancel' },
//         { text: 'Add Item', onPress: () => navigation.navigate('AddItem' as never) },
//       ]);
//     }
//   }, [items, navigation]);

//   const handleDeleteItem = (item: StockItem) => {
//     Alert.alert('Delete Item', `Delete "${item.name}"? This cannot be undone.`, [
//       { text: 'Cancel', style: 'cancel' },
//       {
//         text: 'Delete', style: 'destructive',
//         onPress: () => {
//           setItems(prev => prev.filter(i => i.id !== item.id));
//           setDetailModal({ visible: false, item: null });
//         },
//       },
//     ]);
//   };

//   const handleEditItem = (item: StockItem) => {
//     setDetailModal({ visible: false, item: null });
//     navigation.navigate('AddItem' as never, { editItem: item } as never);
//   };

//   const openStockIn = (item: StockItem) => { setDetailModal({ visible: false, item: null }); setTimeout(() => setStockInOutModal({ visible: true, item, mode: 'in' }), 300); };
//   const openStockOut = (item: StockItem) => { setDetailModal({ visible: false, item: null }); setTimeout(() => setStockInOutModal({ visible: true, item, mode: 'out' }), 300); };
//   const openAdjust = (item: StockItem) => { setDetailModal({ visible: false, item: null }); setTimeout(() => setStockInOutModal({ visible: true, item, mode: 'adjust' }), 300); };

//   const onRefresh = useCallback(() => {
//     setRefreshing(true);
//     loadItems();
//     setTimeout(() => setRefreshing(false), 600);
//   }, [loadItems]);

//   const renderHeader = () => (
//     <View>
//       {/* Title */}
//       <View style={styles.pageTitleSection}>
//         <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
//           <View>
//             <Text style={styles.pageTitle}>Stock & Inventory</Text>
//             <Text style={styles.pageSubtitle}>
//               {stats.totalItems} items · {formatCurrency(stats.totalValue)} total value
//             </Text>
//           </View>
//           <View style={{ flexDirection: 'row', gap: 8 }}>
//             {/* Barcode Scanner */}
//             <TouchableOpacity style={styles.headerIconBtn} onPress={() => setScannerVisible(true)} activeOpacity={0.7}>
//               <MaterialCommunityIcons name="barcode-scan" size={20} color={COLORS.primary} />
//             </TouchableOpacity>
//             {/* Export */}
//             <TouchableOpacity style={styles.headerIconBtn} onPress={() => setExportVisible(true)} activeOpacity={0.7}>
//               <Feather name="download" size={18} color={COLORS.primary} />
//             </TouchableOpacity>
//             {/* Valuation */}
//             <TouchableOpacity style={styles.headerIconBtn} onPress={() => setValuationVisible(true)} activeOpacity={0.7}>
//               <Ionicons name="calculator-outline" size={18} color={COLORS.primary} />
//             </TouchableOpacity>
//           </View>
//         </View>
//       </View>

//       {/* Stats Card */}
//       <BigStatsCard
//         totalValue={stats.totalValue}
//         totalItems={stats.totalItems}
//         lowStock={stats.lowStock}
//         outOfStock={stats.outOfStock}
//         deadStock={stats.deadStock}
//         reorderNeeded={stats.reorder}
//         shouldAnimate={animationKey > 0}
//       />

//       {/* Alert Banners */}
//       <ReorderAlertBanner items={items} onPress={() => setActiveFilter('reorder')} />
//       <DeadStockBanner items={items} onPress={() => setActiveFilter('deadStock')} />

//       {/* Category View */}
//       <CategoryView items={items} onCategoryPress={cat => {
//         setSelectedCategory(prev => prev === cat ? null : cat);
//         setActiveFilter('all');
//       }} />
//       {selectedCategory && (
//         <TouchableOpacity style={styles.clearCategoryBtn} onPress={() => setSelectedCategory(null)}>
//           <Ionicons name="close-circle" size={16} color={COLORS.primary} />
//           <Text style={styles.clearCategoryText}>Clear: {selectedCategory}</Text>
//         </TouchableOpacity>
//       )}

//       {/* Search */}
//       <View style={styles.searchSection}>
//         <View style={styles.searchBar}>
//           <Ionicons name="search" size={20} color={COLORS.textMuted} />
//           <TextInput
//             ref={searchInputRef}
//             style={styles.searchInput}
//             placeholder="Search name, SKU, barcode, category..."
//             placeholderTextColor={COLORS.textMuted}
//             value={searchQuery}
//             onChangeText={setSearchQuery}
//           />
//           {searchQuery.length > 0
//             ? <TouchableOpacity onPress={() => setSearchQuery('')}><Ionicons name="close-circle" size={20} color={COLORS.textMuted} /></TouchableOpacity>
//             : <TouchableOpacity onPress={() => setScannerVisible(true)}><MaterialCommunityIcons name="barcode-scan" size={20} color={COLORS.textMuted} /></TouchableOpacity>
//           }
//         </View>
//       </View>

//       {/* Filters */}
//       <StatusFilters
//         activeFilter={activeFilter}
//         counts={{ all: items.length, inStock: stats.inStock, lowStock: stats.lowStock, outOfStock: stats.outOfStock, services: stats.services, deadStock: stats.deadStock, reorder: stats.reorder }}
//         onFilterChange={setActiveFilter}
//       />

//       {/* Valuation Method Badge */}
//       <TouchableOpacity style={styles.valuationGlobalBadge} onPress={() => setValuationVisible(true)} activeOpacity={0.7}>
//         <Ionicons name="calculator-outline" size={14} color={COLORS.primary} />
//         <Text style={styles.valuationGlobalText}>Global Valuation: {globalValuation}</Text>
//         <Ionicons name="chevron-down" size={14} color={COLORS.primary} />
//       </TouchableOpacity>

//       <View style={styles.sectionHeader}>
//         <Text style={styles.sectionTitle}>
//           {activeFilter === 'all' ? 'All Items'
//             : activeFilter === 'inStock' ? 'In Stock'
//             : activeFilter === 'lowStock' ? 'Low Stock'
//             : activeFilter === 'outOfStock' ? 'Out of Stock'
//             : activeFilter === 'deadStock' ? 'Dead Stock'
//             : activeFilter === 'reorder' ? 'Needs Reorder'
//             : 'Services'}
//         </Text>
//         <Text style={styles.sectionCount}>{filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}</Text>
//       </View>
//     </View>
//   );

//   return (
//     <View style={styles.container}>
//       <StatusBar barStyle="dark-content" backgroundColor="#FFF" />
//       <Header onSearchPress={() => searchInputRef.current?.focus()} onNotificationPress={() => { }} />

//       <FlatList
//         data={filteredItems}
//         keyExtractor={item => item.id}
//         renderItem={({ item, index }) => (
//           <StockItemCard
//             item={item}
//             onPress={() => setDetailModal({ visible: true, item })}
//             onEdit={() => handleEditItem(item)}
//             onDelete={() => handleDeleteItem(item)}
//             onStockIn={() => setStockInOutModal({ visible: true, item, mode: 'in' })}
//             onStockOut={() => setStockInOutModal({ visible: true, item, mode: 'out' })}
//             index={index}
//             animationKey={animationKey}
//           />
//         )}
//         showsVerticalScrollIndicator={false}
//         contentContainerStyle={styles.listContent}
//         ListHeaderComponent={renderHeader}
//         ListEmptyComponent={<EmptyState onAction={() => navigation.navigate('AddItem' as never)} shouldAnimate={animationKey > 0} />}
//         ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
//         refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} tintColor={COLORS.primary} />}
//       />

//       <AnimatedFAB onPress={() => navigation.navigate('AddItem' as never)} bottom={insets.bottom + 80} shouldAnimate={animationKey > 0} />

//       {/* All Modals */}
//       <ItemDetailModal
//         visible={detailModal.visible}
//         item={detailModal.item}
//         onClose={() => setDetailModal({ visible: false, item: null })}
//         onEdit={() => detailModal.item && handleEditItem(detailModal.item)}
//         onDelete={() => detailModal.item && handleDeleteItem(detailModal.item)}
//         onStockIn={() => detailModal.item && openStockIn(detailModal.item)}
//         onStockOut={() => detailModal.item && openStockOut(detailModal.item)}
//         onAdjust={() => detailModal.item && openAdjust(detailModal.item)}
//         onViewMovements={() => { setMovementModal({ visible: true, item: detailModal.item }); setDetailModal({ visible: false, item: null }); }}
//         onViewBatches={() => { setBatchModal({ visible: true, item: detailModal.item }); setDetailModal({ visible: false, item: null }); }}
//         onChangeValuation={() => setValuationVisible(true)}
//       />

//       <MovementLogModal
//         visible={movementModal.visible}
//         item={movementModal.item}
//         onClose={() => setMovementModal({ visible: false, item: null })}
//       />

//       <StockInOutModal
//         visible={stockInOutModal.visible}
//         item={stockInOutModal.item}
//         mode={stockInOutModal.mode}
//         onClose={() => setStockInOutModal({ visible: false, item: null, mode: 'in' })}
//         onConfirm={handleStockInOut}
//       />

//       <BatchTrackingModal
//         visible={batchModal.visible}
//         item={batchModal.item}
//         onClose={() => setBatchModal({ visible: false, item: null })}
//       />

//       <BarcodeScannerModal
//         visible={scannerVisible}
//         onClose={() => setScannerVisible(false)}
//         onScan={handleBarcodeScan}
//       />

//       <ExportModal
//         visible={exportVisible}
//         onClose={() => setExportVisible(false)}
//         itemCount={filteredItems.length}
//         totalValue={stats.totalValue}
//       />

//       <ValuationModal
//         visible={valuationVisible}
//         currentMethod={globalValuation}
//         onClose={() => setValuationVisible(false)}
//         onSelect={setGlobalValuation}
//       />
//     </View>
//   );
// }

// // ═══════════════════════════════════════════════════════════
// // STYLES
// // ═══════════════════════════════════════════════════════════
// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: COLORS.bg },
//   listContent: { padding: 16, paddingBottom: 120 },

//   pageTitleSection: { marginBottom: 20 },
//   pageTitle: { fontSize: 32, fontWeight: '800', color: COLORS.text, marginBottom: 4, letterSpacing: -0.5 },
//   pageSubtitle: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '500' },

//   headerIconBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },

//   // Big Stats Card
//   bigStatsCard: { backgroundColor: COLORS.card, borderRadius: 20, padding: 20, marginBottom: 12, ...SHADOWS.medium, borderWidth: 1, borderColor: COLORS.borderLight },
//   mainAmountSection: { alignItems: 'center', paddingBottom: 16 },
//   mainAmountLabel: { fontSize: 13, fontWeight: '500', color: COLORS.textSecondary, marginBottom: 6 },
//   mainAmount: { fontSize: 32, fontWeight: '800', color: COLORS.text, letterSpacing: -0.5 },
//   itemCountBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primaryLight, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginTop: 10, gap: 6 },
//   itemCountText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
//   statsDivider: { height: 1, backgroundColor: COLORS.borderLight, marginVertical: 16 },
//   subStatsGrid: { flexDirection: 'row', justifyContent: 'space-around' },
//   subStatGridItem: { alignItems: 'center', gap: 6 },
//   subStatGridDivider: { width: 1, backgroundColor: COLORS.borderLight },
//   subStatIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
//   subStatAmount: { fontSize: 20, fontWeight: '800' },
//   subStatLabel: { fontSize: 10, color: COLORS.textSecondary, textAlign: 'center' },

//   // Reorder / Dead Stock Banners
//   reorderBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.infoLight, borderRadius: 14, padding: 14, marginBottom: 8, gap: 10 },
//   deadStockBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.orangeLight, borderRadius: 14, padding: 14, marginBottom: 8, gap: 10 },
//   reorderBannerLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
//   reorderBannerIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.infoLight, alignItems: 'center', justifyContent: 'center' },
//   reorderBannerTitle: { fontSize: 13, fontWeight: '700', color: COLORS.info, marginBottom: 2 },
//   reorderBannerDesc: { fontSize: 12, color: COLORS.textSecondary },

//   // Category View
//   categorySection: { marginBottom: 16 },
//   categorySectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 10 },
//   categoryCard: { backgroundColor: COLORS.card, borderRadius: 14, padding: 14, width: 120, borderTopWidth: 3, ...SHADOWS.small },
//   categoryCardName: { fontSize: 13, fontWeight: '700', marginBottom: 4 },
//   categoryCardCount: { fontSize: 11, color: COLORS.textSecondary, marginBottom: 2 },
//   categoryCardValue: { fontSize: 12, fontWeight: '600', color: COLORS.text },
//   categoryCardAlert: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4 },
//   categoryCardAlertText: { fontSize: 10, color: COLORS.warning, fontWeight: '600' },

//   clearCategoryBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: COLORS.primaryLight, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginBottom: 12 },
//   clearCategoryText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },

//   // Valuation
//   valuationGlobalBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: COLORS.primaryLight, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, marginBottom: 12 },
//   valuationGlobalText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },

//   // Search
//   searchSection: { marginBottom: 16 },
//   searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.card, borderRadius: 14, paddingHorizontal: 14, height: 48, gap: 10, borderWidth: 1, borderColor: COLORS.border },
//   searchInput: { flex: 1, fontSize: 15, color: COLORS.text },

//   // Filters
//   filtersScrollContent: { paddingBottom: 8, gap: 8 },
//   filterTab: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 22, backgroundColor: COLORS.card, borderWidth: 1.5, borderColor: COLORS.border, gap: 5 },
//   filterTabLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
//   filterTabBadge: { backgroundColor: COLORS.borderLight, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
//   filterTabCount: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },

//   sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, marginBottom: 12 },
//   sectionTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
//   sectionCount: { fontSize: 13, fontWeight: '500', color: COLORS.textMuted },

//   // Item Card
//   itemCard: { backgroundColor: COLORS.card, borderRadius: 18, padding: 16, ...SHADOWS.small, borderWidth: 1, borderColor: COLORS.borderLight },
//   itemHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
//   itemAvatar: { width: 48, height: 48, borderRadius: 14, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
//   itemAvatarText: { fontSize: 16, fontWeight: '700', color: '#FFF' },
//   itemInfo: { flex: 1, marginLeft: 12 },
//   itemName: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
//   itemMeta: { flexDirection: 'row', alignItems: 'center' },
//   itemSku: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
//   metaDot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: COLORS.border, marginHorizontal: 6 },
//   itemCategory: { fontSize: 12, color: COLORS.textSecondary },
//   statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20, gap: 4 },
//   statusLabel: { fontSize: 11, fontWeight: '600' },

//   valuationPill: { alignSelf: 'flex-start', backgroundColor: COLORS.primaryLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, marginBottom: 8 },
//   valuationPillText: { fontSize: 10, fontWeight: '700', color: COLORS.primary },

//   warningRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 10, padding: 8, marginBottom: 8, gap: 6 },
//   warningRowText: { fontSize: 12, fontWeight: '600', flex: 1 },

//   stockSection: { backgroundColor: COLORS.surface, borderRadius: 12, padding: 14 },
//   stockRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
//   stockGroup: { alignItems: 'flex-start' },
//   stockLabel: { fontSize: 11, color: COLORS.textSecondary, marginBottom: 3 },
//   stockValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
//   stockValue: { fontSize: 18, fontWeight: '800', color: COLORS.text },
//   stockUnit: { fontSize: 11, color: COLORS.textMuted },
//   stockDivider: { width: 1, height: 36, backgroundColor: COLORS.border, marginHorizontal: 10 },
//   valueSection: { alignItems: 'flex-end' },
//   valueLabel: { fontSize: 11, color: COLORS.textSecondary, marginBottom: 3 },
//   valueAmount: { fontSize: 15, fontWeight: '700', color: COLORS.text },

//   cardActions: { flexDirection: 'row', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: COLORS.borderLight, gap: 6 },
//   cardActionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 9, borderRadius: 10, backgroundColor: COLORS.surface, gap: 4, borderWidth: 1, borderColor: COLORS.border },
//   cardActionText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },

//   emptyState: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 40 },
//   emptyIconBg: { width: 100, height: 100, borderRadius: 30, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
//   emptyTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
//   emptyDesc: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 28 },
//   emptyBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, gap: 8 },
//   emptyBtnText: { fontSize: 16, fontWeight: '600', color: '#FFF' },

//   fab: { position: 'absolute', right: 20, width: 60, height: 60, borderRadius: 18, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 10 },

//   // Modal / Bottom Sheet
//   modalOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: COLORS.overlay },
//   bottomSheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: SCREEN_HEIGHT * 0.88, ...SHADOWS.large },
//   dragHandle: { width: 36, height: 4, backgroundColor: COLORS.border, borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 8 },
//   sheetHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
//   sheetCloseBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center' },
//   sheetTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
//   sheetSubtitle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
//   sheetFooter: { flexDirection: 'row', padding: 16, paddingBottom: 8, borderTopWidth: 1, borderTopColor: COLORS.borderLight, gap: 12 },
//   sheetCancelBtn: { flex: 1, paddingVertical: 15, borderRadius: 14, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center' },
//   sheetCancelText: { fontSize: 15, fontWeight: '600', color: COLORS.text },
//   sheetConfirmBtn: { flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 15, borderRadius: 14, gap: 8 },
//   sheetConfirmText: { fontSize: 15, fontWeight: '700', color: '#FFF' },

//   // Movement Log
//   movementSummaryRow: { flexDirection: 'row', backgroundColor: COLORS.surface, marginHorizontal: 16, borderRadius: 14, padding: 14, marginBottom: 12 },
//   movementSummaryItem: { flex: 1, alignItems: 'center', gap: 4 },
//   movementSummaryValue: { fontSize: 18, fontWeight: '800' },
//   movementSummaryLabel: { fontSize: 11, color: COLORS.textSecondary },
//   movementSummaryDivider: { width: 1, backgroundColor: COLORS.border },
//   movementRow: { flexDirection: 'row', paddingBottom: 12 },
//   movementTimeline: { alignItems: 'center', marginRight: 12, paddingTop: 2 },
//   movementDot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
//   movementLine: { width: 2, flex: 1, backgroundColor: COLORS.borderLight, borderRadius: 1 },
//   movementContent: { flex: 1, backgroundColor: COLORS.surface, borderRadius: 14, padding: 12 },
//   movementContentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
//   movementTypeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
//   movementTypeText: { fontSize: 11, fontWeight: '700' },
//   movementQty: { fontSize: 15, fontWeight: '800' },
//   movementContentBody: { marginBottom: 6 },
//   movementDate: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
//   movementMeta: { fontSize: 12, color: COLORS.textSecondary },
//   movementReason: { fontSize: 12, color: COLORS.textSecondary, fontStyle: 'italic', marginTop: 2 },
//   movementBatch: { fontSize: 11, color: COLORS.primary, marginTop: 2 },
//   movementStockChange: { flexDirection: 'row', alignItems: 'center', gap: 6 },
//   movementStockText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
//   movementStockUnit: { fontSize: 11, color: COLORS.textMuted },
//   emptyMovements: { alignItems: 'center', padding: 40 },
//   emptyMovementsText: { fontSize: 15, color: COLORS.textMuted, marginTop: 12, fontWeight: '500' },

//   // Stock In/Out
//   currentStockBanner: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 14, marginBottom: 16, gap: 12, borderWidth: 1 },
//   currentStockIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
//   currentStockLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 2 },
//   currentStockValue: { fontSize: 20, fontWeight: '800' },
//   inputGroup: { marginBottom: 16 },
//   inputLabel: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
//   qtyInputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
//   qtyStepBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center' },
//   qtyInput: { flex: 1, backgroundColor: COLORS.surface, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 13, fontSize: 18, fontWeight: '700', color: COLORS.text, borderWidth: 1.5, borderColor: COLORS.border, textAlign: 'center' },
//   newStockPreview: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 4 },
//   newStockPreviewLabel: { fontSize: 13, color: COLORS.textSecondary },
//   newStockPreviewValue: { fontSize: 15, fontWeight: '700' },
//   reasonChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: COLORS.surface, borderWidth: 1.5, borderColor: COLORS.border },
//   reasonChipText: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
//   reasonInput: { backgroundColor: COLORS.surface, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: COLORS.text, borderWidth: 1.5, borderColor: COLORS.border, marginTop: 8 },
//   batchToggle: { flexDirection: 'row', alignItems: 'center', gap: 10 },
//   batchToggleDesc: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
//   toggleSwitch: { width: 44, height: 26, borderRadius: 13, backgroundColor: COLORS.border, justifyContent: 'center', paddingHorizontal: 2 },
//   toggleThumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFF', ...SHADOWS.small },
//   batchFields: { gap: 8, marginTop: 12 },
//   batchInput: { backgroundColor: COLORS.surface, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: COLORS.text, borderWidth: 1.5, borderColor: COLORS.border },

//   // Batch Tracking
//   expiryWarningBanner: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.warningLight, marginHorizontal: 16, borderRadius: 12, padding: 12, marginBottom: 8, gap: 8 },
//   expiryWarningText: { fontSize: 13, fontWeight: '600', color: COLORS.warning, flex: 1 },
//   batchCard: { backgroundColor: COLORS.surface, borderRadius: 14, padding: 14 },
//   batchCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
//   batchCardLeft: {},
//   batchNo: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
//   batchQty: { fontSize: 13, color: COLORS.textSecondary },
//   batchStatusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
//   batchStatusText: { fontSize: 12, fontWeight: '700' },
//   batchCardBody: { gap: 6 },
//   batchInfoItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
//   batchInfoText: { fontSize: 12, color: COLORS.textSecondary },

//   // Barcode Scanner
//   scannerContainer: { flex: 1 },
//   scannerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20 },
//   scannerCloseBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
//   scannerTitle: { fontSize: 18, fontWeight: '700', color: '#FFF' },
//   scannerViewfinder: { alignItems: 'center', paddingVertical: 24 },
//   scannerFrame: { width: 240, height: 240, position: 'relative', overflow: 'hidden' },
//   scannerCorner: { position: 'absolute', width: 30, height: 30, borderColor: COLORS.primary, borderWidth: 3 },
//   scanLine: { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: COLORS.primary, opacity: 0.8 },
//   scannerHint: { color: 'rgba(255,255,255,0.6)', fontSize: 14, marginTop: 16 },
//   scannerQuickItems: { paddingHorizontal: 20 },
//   scannerQuickTitle: { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginBottom: 10 },
//   scannerQuickItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: 14, marginBottom: 8, gap: 12 },
//   scannerQuickCode: { flex: 1, color: '#FFF', fontSize: 14, fontWeight: '500' },
//   scannerManual: { flexDirection: 'row', margin: 20, gap: 10 },
//   scannerManualInput: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, color: '#FFF', fontSize: 14 },
//   scannerManualBtn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 18, justifyContent: 'center' },
//   scannerManualBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },

//   // Export
//   exportSummaryBanner: { flexDirection: 'row', backgroundColor: COLORS.primaryLight, borderRadius: 14, padding: 16, marginBottom: 20 },
//   exportSummaryItem: { flex: 1, alignItems: 'center' },
//   exportSummaryValue: { fontSize: 20, fontWeight: '800', color: COLORS.primary },
//   exportSummaryLabel: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
//   exportSummaryDivider: { width: 1, backgroundColor: COLORS.border, marginHorizontal: 10 },
//   exportSectionLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
//   formatCard: { flex: 1, backgroundColor: COLORS.surface, borderRadius: 14, padding: 16, borderWidth: 2, borderColor: COLORS.borderLight, alignItems: 'center', gap: 8, position: 'relative' },
//   formatIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
//   formatLabel: { fontSize: 14, fontWeight: '700', color: COLORS.text },
//   formatDesc: { fontSize: 11, color: COLORS.textMuted, textAlign: 'center' },
//   formatCheckmark: { position: 'absolute', top: 8, right: 8, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
//   reportSectionsList: { backgroundColor: COLORS.surface, borderRadius: 14, overflow: 'hidden' },
//   reportSectionItem: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
//   reportSectionText: { flex: 1, fontSize: 14, fontWeight: '500', color: COLORS.text },
//   reportSectionTag: { fontSize: 10, fontWeight: '700', color: COLORS.primary, backgroundColor: COLORS.primaryLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },

//   // Valuation Modal
//   valuationCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: 14, padding: 16, borderWidth: 2, borderColor: COLORS.borderLight },
//   valuationCardLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
//   valuationBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
//   valuationBadgeText: { fontSize: 13, fontWeight: '700' },
//   valuationTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
//   valuationDesc: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 2 },
//   valuationExample: { fontSize: 11, color: COLORS.textMuted, fontStyle: 'italic' },

//   // Detail Modal
//   detailModalOverlay: { flex: 1, justifyContent: 'flex-end' },
//   detailModalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
//   detailModal: { backgroundColor: COLORS.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '93%' },
//   detailModalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
//   detailModalCloseBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center' },
//   detailModalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.text },
//   detailModalDeleteBtn: { width: 36, height: 36, borderRadius: 12, backgroundColor: COLORS.errorLight, alignItems: 'center', justifyContent: 'center' },

//   detailProfile: { alignItems: 'center', paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight, marginBottom: 16 },
//   detailAvatar: { width: 80, height: 80, borderRadius: 20, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
//   detailAvatarText: { fontSize: 28, fontWeight: '700', color: '#FFF' },
//   detailName: { fontSize: 22, fontWeight: '800', color: COLORS.text, marginBottom: 6, textAlign: 'center' },
//   detailMetaRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
//   detailSku: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '600' },
//   detailMetaDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: COLORS.border, marginHorizontal: 8 },
//   detailCategory: { fontSize: 14, color: COLORS.textSecondary },
//   detailBrand: { fontSize: 13, color: COLORS.textMuted, marginBottom: 8 },
//   detailStatusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, gap: 5 },
//   detailStatusText: { fontSize: 12, fontWeight: '600' },

//   valuationMethodRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: 14, padding: 14, marginBottom: 16, gap: 12 },
//   valuationMethodLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
//   valuationMethodIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
//   valuationMethodLabel: { fontSize: 11, color: COLORS.textSecondary, marginBottom: 2 },
//   valuationMethodValue: { fontSize: 14, fontWeight: '700', color: COLORS.primary },

//   quickStockActions: { flexDirection: 'row', gap: 8, marginBottom: 16 },
//   quickStockBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 14, gap: 6, borderWidth: 1 },
//   quickStockBtnText: { fontSize: 13, fontWeight: '700' },

//   detailSection: { marginBottom: 20 },
//   detailSectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 12 },

//   stockOverviewGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
//   stockOverviewCard: { flex: 1, minWidth: '45%', backgroundColor: COLORS.surface, borderRadius: 14, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: COLORS.borderLight },
//   stockOverviewIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
//   stockOverviewLabel: { fontSize: 11, color: COLORS.textSecondary, marginBottom: 4, textAlign: 'center' },
//   stockOverviewValue: { fontSize: 14, fontWeight: '700', color: COLORS.text },

//   stockLevelBar: { marginTop: 4 },
//   stockLevelBarBg: { height: 8, backgroundColor: COLORS.borderLight, borderRadius: 4, overflow: 'hidden', position: 'relative' },
//   stockLevelBarFill: { height: 8, borderRadius: 4 },
//   stockLevelMarker: { position: 'absolute', top: 0, width: 2, height: 8, backgroundColor: COLORS.warning },
//   stockLevelBarLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
//   stockLevelBarLabel: { fontSize: 10, color: COLORS.textMuted },

//   detailActionRows: { gap: 8, marginBottom: 20 },
//   detailActionRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: 14, padding: 14, gap: 12 },
//   detailActionRowIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
//   detailActionRowTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
//   detailActionRowDesc: { fontSize: 12, color: COLORS.textSecondary },

//   detailPricingGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
//   pricingCard: { flex: 1, minWidth: '47%', backgroundColor: COLORS.surface, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: COLORS.borderLight },
//   pricingLabel: { fontSize: 11, color: COLORS.textSecondary, marginBottom: 6, fontWeight: '500' },
//   pricingValue: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
//   pricingSubtext: { fontSize: 11, color: COLORS.textMuted },
//   gstInfo: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primaryLight, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, gap: 6 },
//   gstInfoText: { fontSize: 13, fontWeight: '600', color: COLORS.primary, flex: 1 },
//   infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
//   infoText: { fontSize: 14, color: COLORS.text, flex: 1 },
//   descriptionBox: { backgroundColor: COLORS.surface, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: COLORS.borderLight },
//   descriptionText: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 20 },

//   lastUpdatedSection: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, gap: 6 },
//   lastUpdatedText: { fontSize: 12, color: COLORS.textMuted },

//   detailModalFooter: { flexDirection: 'row', gap: 12, paddingTop: 16, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
//   detailActionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 12, gap: 6 },
//   detailActionBtnText: { fontSize: 14, fontWeight: '700', color: '#FFF' },
// });