// screens/NewInvoiceScreen.tsx
import React, {
  useState, useEffect, useRef, useCallback, useMemo,
} from 'react';
import {
  View, StyleSheet, Text, ScrollView, TouchableOpacity,
  TextInput, StatusBar, Alert, Animated, KeyboardAvoidingView,
  Platform, ActivityIndicator, Modal, Switch, PanResponder,
  Dimensions, FlatList,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

type RootStackNav = NativeStackNavigationProp<any>;
const { width: SW } = Dimensions.get('window');

// ─── Types ────────────────────────────────────────────
interface Customer {
  id: string;
  name: string;
  gstin: string;
  address: string;
  phone: string;
  email: string;
  stateCode: string;
  recentlyUsed?: boolean;
}

interface InvoiceItem {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  unit: string;
  rate: number;
  gst: number;
  discount: number;
  amount: number;
  hsnCode?: string;
}

type GstMode = 'cgst_sgst' | 'igst';
type InvoiceTemplate = 'classic' | 'modern' | 'minimal';
type InvoiceStatus = 'unpaid' | 'paid' | 'partial' | 'overdue' | 'draft';

interface InvoiceData {
  id: string;
  invoiceNumber: string;
  partyName: string;
  gstin: string;
  address: string;
  phone: string;
  email: string;
  items: InvoiceItem[];
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  discountAmount: number;
  roundOff: number;
  notes: string;
  termsAndConditions: string;
  invoiceDate: string;
  dueDate: string;
  status: InvoiceStatus;
  gstMode: GstMode;
  template: InvoiceTemplate;
  upiId?: string;
  fromQuotation: boolean;
  quotationNumber?: string;
  quotationId?: string;
  createdAt: string;
}

// ─── Constants ────────────────────────────────────────
const C = {
  primary:       '#4F46E5',
  primaryLight:  '#EEF2FF',
  success:       '#10B981',
  successLight:  '#ECFDF5',
  warning:       '#F59E0B',
  warningLight:  '#FFFBEB',
  danger:        '#EF4444',
  dangerLight:   '#FEF2F2',
  purple:        '#8B5CF6',
  purpleLight:   '#F5F3FF',
  bg:            '#F1F5F9',
  card:          '#FFFFFF',
  text:          '#111827',
  sub:           '#6B7280',
  hint:          '#9CA3AF',
  border:        '#E5E7EB',
  borderLight:   '#F3F4F6',
} as const;

const SH = {
  sm: { shadowColor:'#000', shadowOffset:{width:0,height:2}, shadowOpacity:0.04, shadowRadius:8,  elevation:2 },
  md: { shadowColor:'#000', shadowOffset:{width:0,height:4}, shadowOpacity:0.08, shadowRadius:16, elevation:4 },
  lg: { shadowColor:'#000', shadowOffset:{width:0,height:8}, shadowOpacity:0.12, shadowRadius:24, elevation:8 },
} as const;

const INVOICES_KEY     = '@invoices_list';
const DRAFTS_KEY       = '@invoice_drafts';
const RECENT_ITEMS_KEY = '@recent_items';
const CUSTOMERS_KEY    = '@customers_list';
const MY_STATE         = '29';

const UNITS    = ['pcs','kg','l','m','box','set','nos','pack','dozen'];
const GST_RATES = [0, 5, 12, 18, 28];

const DEFAULT_TERMS =
  '1. Payment due within 30 days.\n' +
  '2. Goods once sold will not be taken back.\n' +
  '3. Interest @18% p.a. on delayed payments.\n' +
  '4. Subject to local jurisdiction.';

// ─── Mock Data ────────────────────────────────────────
const MOCK_CUSTOMERS: Customer[] = [
  { id:'c1', name:'ABC Traders',       gstin:'29AABCT1234Q1ZP', address:'MG Road, Bangalore',      phone:'9876543210', email:'abc@traders.com',   stateCode:'29' },
  { id:'c2', name:'XYZ Enterprises',   gstin:'27AABXE5678R1Z5', address:'Andheri, Mumbai',          phone:'9876543211', email:'xyz@enterprises.in', stateCode:'27' },
  { id:'c3', name:'Global Industries', gstin:'29AABGI9012S1Z3', address:'Whitefield, Bangalore',    phone:'9876543212', email:'info@global.com',    stateCode:'29' },
  { id:'c4', name:'Tech Solutions',    gstin:'07AABTS3456T1Z1', address:'Connaught Place, Delhi',   phone:'9876543213', email:'tech@solutions.in',  stateCode:'07' },
  { id:'c5', name:'Sharma Electronics',gstin:'29AABSE7890U1Z9', address:'Jayanagar, Bangalore',     phone:'9876543214', email:'sharma@electronics.com', stateCode:'29' },
  { id:'c6', name:'Kumar Distributors',gstin:'33AABKD1234V1Z7', address:'T Nagar, Chennai',         phone:'9876543215', email:'kumar@distributors.in',  stateCode:'33' },
];

const CATALOG_ITEMS: InvoiceItem[] = [
  { id:'i1', name:'Laptop Pro 15"',     unit:'pcs', rate:75000, gst:18, discount:0, quantity:1, amount:88500,  hsnCode:'8471', description:'15.6" Display, 16GB RAM' },
  { id:'i2', name:'Wireless Mouse',     unit:'pcs', rate:1200,  gst:18, discount:0, quantity:1, amount:1416,   hsnCode:'8471', description:'Bluetooth, Ergonomic' },
  { id:'i3', name:'USB-C Hub 7-in-1',   unit:'pcs', rate:2500,  gst:18, discount:0, quantity:1, amount:2950,   hsnCode:'8473', description:'USB, HDMI, SD, PD' },
  { id:'i4', name:'Office Chair',       unit:'pcs', rate:8500,  gst:18, discount:0, quantity:1, amount:10030,  hsnCode:'9401', description:'Ergonomic, Mesh Back' },
  { id:'i5', name:'A4 Paper (Ream)',    unit:'box', rate:350,   gst:12, discount:0, quantity:1, amount:392,    hsnCode:'4802' },
  { id:'i6', name:'Printer Ink Black',  unit:'pcs', rate:800,   gst:18, discount:0, quantity:1, amount:944,    hsnCode:'3215' },
  { id:'i7', name:'HDMI Cable 2m',      unit:'pcs', rate:600,   gst:18, discount:0, quantity:1, amount:708,    hsnCode:'8544' },
  { id:'i8', name:'Steel Almirah',      unit:'pcs', rate:12000, gst:18, discount:0, quantity:1, amount:14160,  hsnCode:'9403' },
  { id:'i9', name:'Desk Lamp LED',      unit:'pcs', rate:1500,  gst:18, discount:0, quantity:1, amount:1770,   hsnCode:'9405', description:'Touch dimmer, 3 modes' },
  { id:'i10',name:'Keyboard Mechanical',unit:'pcs', rate:3500,  gst:18, discount:0, quantity:1, amount:4130,   hsnCode:'8471', description:'Cherry MX Blue' },
];

const TEMPLATES: { key: InvoiceTemplate; label: string; icon: string; desc: string }[] = [
  { key:'classic', label:'Classic',  icon:'document-text',        desc:'Traditional look' },
  { key:'modern',  label:'Modern',   icon:'layers',               desc:'Contemporary'     },
  { key:'minimal', label:'Minimal',  icon:'remove-circle-outline',desc:'Simple & clean'   },
];

// ─── Utilities ────────────────────────────────────────
const fmt = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
const genInvNum = () => {
  const n = new Date();
  return `INV-${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}${String(n.getDate()).padStart(2,'0')}-${Math.floor(Math.random()*1000).toString().padStart(3,'0')}`;
};
const genId = () => `${Date.now()}_${Math.random().toString(36).substr(2,9)}`;
const calcAmt = (qty: number, rate: number, gst: number, disc: number) => {
  const base    = qty * rate;
  const discAmt = (base * disc) / 100;
  const taxable = base - discAmt;
  return taxable + (taxable * gst) / 100;
};
const getInitials = (name: string) =>
  name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0,2);

const AVATAR_COLORS = ['#4F46E5','#7C3AED','#EC4899','#EF4444','#F59E0B','#10B981','#3B82F6','#6366F1'];
const getAvatarColor = (name: string) => {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
};

// ─── Section Card Wrapper ─────────────────────────────
const Section: React.FC<{
  icon: React.ReactNode; title: string; badge?: React.ReactNode; children: React.ReactNode;
}> = ({ icon, title, badge, children }) => (
  <View style={st.sectionCard}>
    <View style={st.sectionHeader}>
      <View style={st.sectionIcon}>{icon}</View>
      <Text style={st.sectionTitle}>{title}</Text>
      {badge}
    </View>
    {children}
  </View>
);

const LabelField: React.FC<{
  label: string; required?: boolean; children: React.ReactNode; style?: any;
}> = ({ label, required, children, style }) => (
  <View style={[st.fieldGroup, style]}>
    <Text style={st.fieldLabel}>
      {label}{required && <Text style={{ color:C.danger }}> *</Text>}
    </Text>
    {children}
  </View>
);

// ═══════════════════════════════════════════════════════
// CUSTOMER PICKER MODAL
// ═══════════════════════════════════════════════════════
const CustomerPickerModal: React.FC<{
  visible: boolean;
  onSelect: (c: Customer) => void;
  onCreateNew: () => void;
  onClose: () => void;
}> = ({ visible, onSelect, onCreateNew, onClose }) => {
  const [search, setSearch] = useState('');
  const [customers, setCustomers] = useState<Customer[]>(MOCK_CUSTOMERS);
  const slideY = useRef(new Animated.Value(700)).current;

  useEffect(() => {
    Animated.spring(slideY, {
      toValue: visible ? 0 : 700,
      tension: 65, friction: 11, useNativeDriver: true,
    }).start();
  }, [visible]);

  const filtered = useMemo(() => {
    if (!search.trim()) return customers;
    const q = search.toLowerCase();
    return customers.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.gstin.toLowerCase().includes(q)
    );
  }, [search, customers]);

  const recent = useMemo(
    () => customers.filter(c => c.recentlyUsed).slice(0, 3),
    [customers]
  );

  if (!visible) return null;

  return (
    <Modal transparent visible animationType="none">
      <TouchableOpacity style={cpS.overlay} activeOpacity={1} onPress={onClose} />
      <Animated.View style={[cpS.sheet, { transform:[{ translateY: slideY }] }]}>
        <View style={cpS.handle} />

        {/* Title row */}
        <View style={cpS.titleRow}>
          <Text style={cpS.title}>Select Customer</Text>
          <TouchableOpacity style={cpS.newBtn} onPress={() => { onClose(); onCreateNew(); }} activeOpacity={0.8}>
            <Ionicons name="add" size={16} color="#FFF" />
            <Text style={cpS.newBtnText}>New</Text>
          </TouchableOpacity>
        </View>

        {/* Search bar */}
        <View style={cpS.searchBar}>
          <Ionicons name="search" size={17} color={C.hint} />
          <TextInput
            style={cpS.searchInput}
            placeholder="Search by name, phone, GSTIN..."
            placeholderTextColor={C.hint}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={17} color={C.hint} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
          {/* Recently used */}
          {!search.trim() && recent.length > 0 && (
            <>
              <View style={cpS.groupHeader}>
                <Ionicons name="time-outline" size={13} color={C.sub} />
                <Text style={cpS.groupLabel}>Recently Used</Text>
              </View>
              {recent.map(c => (
                <CustomerRow key={`r-${c.id}`} customer={c} onPress={() => { onSelect(c); onClose(); }} />
              ))}
            </>
          )}

          {/* All customers */}
          <View style={cpS.groupHeader}>
            <Ionicons name="people-outline" size={13} color={C.sub} />
            <Text style={cpS.groupLabel}>All Customers ({filtered.length})</Text>
          </View>
          {filtered.length === 0 ? (
            <View style={cpS.empty}>
              <Ionicons name="search-outline" size={36} color={C.hint} />
              <Text style={cpS.emptyText}>No customers found</Text>
              <TouchableOpacity style={cpS.emptyBtn} onPress={() => { onClose(); onCreateNew(); }}>
                <Ionicons name="add" size={16} color={C.primary} />
                <Text style={cpS.emptyBtnText}>Add New Customer</Text>
              </TouchableOpacity>
            </View>
          ) : (
            filtered.map(c => (
              <CustomerRow key={c.id} customer={c} onPress={() => { onSelect(c); onClose(); }} />
            ))
          )}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
};

const CustomerRow: React.FC<{
  customer: Customer; onPress: () => void;
}> = ({ customer, onPress }) => (
  <TouchableOpacity style={cpS.row} onPress={onPress} activeOpacity={0.7}>
    <View style={[cpS.avatar, { backgroundColor: getAvatarColor(customer.name) }]}>
      <Text style={cpS.avatarText}>{getInitials(customer.name)}</Text>
    </View>
    <View style={cpS.rowInfo}>
      <Text style={cpS.rowName}>{customer.name}</Text>
      <View style={cpS.rowMeta}>
        {customer.phone ? <Text style={cpS.rowMetaText}>📞 {customer.phone}</Text> : null}
        {customer.gstin ? <Text style={cpS.rowMetaText}>GST: {customer.gstin.slice(0,6)}...</Text> : null}
      </View>
      {customer.address ? (
        <Text style={cpS.rowAddr} numberOfLines={1}>📍 {customer.address}</Text>
      ) : null}
    </View>
    <View style={cpS.stateTag}>
      <Text style={cpS.stateText}>
        {customer.stateCode === MY_STATE ? 'Same' : 'Other'} State
      </Text>
    </View>
  </TouchableOpacity>
);

const cpS = StyleSheet.create({
  overlay:     { ...StyleSheet.absoluteFillObject, backgroundColor:'rgba(0,0,0,0.45)', zIndex:50 },
  sheet:       { position:'absolute', bottom:0, left:0, right:0, backgroundColor:C.card, borderTopLeftRadius:24, borderTopRightRadius:24, padding:20, paddingBottom:40, zIndex:51, maxHeight:'80%' },
  handle:      { width:40, height:4, borderRadius:2, backgroundColor:C.border, alignSelf:'center', marginBottom:14 },
  titleRow:    { flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:14 },
  title:       { fontSize:19, fontWeight:'800', color:C.text },
  newBtn:      { flexDirection:'row', alignItems:'center', gap:4, backgroundColor:C.primary, paddingHorizontal:12, paddingVertical:7, borderRadius:10 },
  newBtnText:  { fontSize:12, fontWeight:'700', color:'#FFF' },
  searchBar:   { flexDirection:'row', alignItems:'center', backgroundColor:C.bg, borderRadius:12, paddingHorizontal:12, height:44, gap:8, borderWidth:1.5, borderColor:C.border, marginBottom:12 },
  searchInput: { flex:1, fontSize:14, color:C.text },
  groupHeader: { flexDirection:'row', alignItems:'center', gap:5, paddingVertical:8, paddingHorizontal:4 },
  groupLabel:  { fontSize:11, fontWeight:'700', color:C.sub, textTransform:'uppercase', letterSpacing:0.5 },
  row:         { flexDirection:'row', alignItems:'center', paddingVertical:11, paddingHorizontal:10, borderRadius:12, marginBottom:6, backgroundColor:C.bg, gap:10 },
  avatar:      { width:42, height:42, borderRadius:13, alignItems:'center', justifyContent:'center' },
  avatarText:  { fontSize:14, fontWeight:'800', color:'#FFF' },
  rowInfo:     { flex:1 },
  rowName:     { fontSize:14, fontWeight:'700', color:C.text, marginBottom:2 },
  rowMeta:     { flexDirection:'row', gap:10 },
  rowMetaText: { fontSize:11, color:C.sub },
  rowAddr:     { fontSize:11, color:C.hint, marginTop:2 },
  stateTag:    { backgroundColor:C.primaryLight, paddingHorizontal:7, paddingVertical:3, borderRadius:6 },
  stateText:   { fontSize:9, fontWeight:'700', color:C.primary },
  empty:       { alignItems:'center', paddingVertical:30, gap:8 },
  emptyText:   { fontSize:14, color:C.hint, fontWeight:'500' },
  emptyBtn:    { flexDirection:'row', alignItems:'center', gap:5, backgroundColor:C.primaryLight, paddingHorizontal:14, paddingVertical:8, borderRadius:10, marginTop:6 },
  emptyBtnText:{ fontSize:13, fontWeight:'700', color:C.primary },
});

// ═══════════════════════════════════════════════════════
// NEW CUSTOMER INLINE FORM
// ═══════════════════════════════════════════════════════
const NewCustomerForm: React.FC<{
  visible: boolean;
  onSave: (c: Customer) => void;
  onCancel: () => void;
}> = ({ visible, onSave, onCancel }) => {
  const [name, setName]       = useState('');
  const [gstin, setGstin]     = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone]     = useState('');
  const [email, setEmail]     = useState('');

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Customer name is required');
      return;
    }
    const sc = gstin.length >= 2 ? gstin.slice(0,2) : MY_STATE;
    const customer: Customer = {
      id: genId(),
      name: name.trim(),
      gstin: gstin.trim(),
      address: address.trim(),
      phone: phone.trim(),
      email: email.trim(),
      stateCode: sc,
    };
    onSave(customer);
    setName(''); setGstin(''); setAddress(''); setPhone(''); setEmail('');
  };

  if (!visible) return null;

  return (
    <View style={ncS.wrap}>
      <View style={ncS.header}>
        <Ionicons name="person-add-outline" size={16} color={C.primary} />
        <Text style={ncS.headerText}>New Customer</Text>
        <TouchableOpacity onPress={onCancel}>
          <Ionicons name="close" size={18} color={C.sub} />
        </TouchableOpacity>
      </View>

      <LabelField label="Name" required>
        <TextInput style={st.fieldInput} value={name} onChangeText={setName}
          placeholder="Customer name" placeholderTextColor={C.hint} />
      </LabelField>
      <LabelField label="GSTIN">
        <TextInput style={st.fieldInput} value={gstin} onChangeText={setGstin}
          placeholder="GSTIN (auto-detects state)" placeholderTextColor={C.hint}
          autoCapitalize="characters" maxLength={15} />
      </LabelField>
      <View style={st.fieldRow}>
        <View style={st.fieldHalf}>
          <LabelField label="Phone">
            <TextInput style={st.fieldInput} value={phone} onChangeText={setPhone}
              placeholder="Phone" placeholderTextColor={C.hint} keyboardType="phone-pad" />
          </LabelField>
        </View>
        <View style={st.fieldHalf}>
          <LabelField label="Email">
            <TextInput style={st.fieldInput} value={email} onChangeText={setEmail}
              placeholder="Email" placeholderTextColor={C.hint}
              keyboardType="email-address" autoCapitalize="none" />
          </LabelField>
        </View>
      </View>
      <LabelField label="Address">
        <TextInput style={[st.fieldInput, st.textArea]} value={address}
          onChangeText={setAddress} placeholder="Address" placeholderTextColor={C.hint}
          multiline numberOfLines={2} />
      </LabelField>

      <TouchableOpacity style={ncS.saveBtn} onPress={handleSave} activeOpacity={0.85}>
        <Ionicons name="checkmark-circle" size={17} color="#FFF" />
        <Text style={ncS.saveBtnText}>Save Customer</Text>
      </TouchableOpacity>
    </View>
  );
};

const ncS = StyleSheet.create({
  wrap:       { backgroundColor:C.successLight, borderRadius:16, padding:14, marginBottom:14, borderWidth:1.5, borderColor:'rgba(16,185,129,0.2)' },
  header:     { flexDirection:'row', alignItems:'center', gap:6, marginBottom:12 },
  headerText: { fontSize:14, fontWeight:'800', color:C.primary, flex:1 },
  saveBtn:    { flexDirection:'row', alignItems:'center', justifyContent:'center', gap:6, backgroundColor:C.success, paddingVertical:11, borderRadius:11, marginTop:4 },
  saveBtnText:{ fontSize:14, fontWeight:'700', color:'#FFF' },
});

// ═══════════════════════════════════════════════════════
// ITEM PICKER MODAL
// ═══════════════════════════════════════════════════════
const ItemPickerModal: React.FC<{
  visible: boolean;
  recentItems: InvoiceItem[];
  onSelectExisting: (item: InvoiceItem) => void;
  onCreateNew: () => void;
  onBarcode: () => void;
  onClose: () => void;
}> = ({ visible, recentItems, onSelectExisting, onCreateNew, onBarcode, onClose }) => {
  const [search, setSearch] = useState('');
  const slideY = useRef(new Animated.Value(700)).current;

  useEffect(() => {
    Animated.spring(slideY, {
      toValue: visible ? 0 : 700,
      tension: 65, friction: 11, useNativeDriver: true,
    }).start();
  }, [visible]);

  const catalog = useMemo(() => {
    if (!search.trim()) return CATALOG_ITEMS;
    const q = search.toLowerCase();
    return CATALOG_ITEMS.filter(i =>
      i.name.toLowerCase().includes(q) ||
      (i.hsnCode && i.hsnCode.includes(q))
    );
  }, [search]);

  const recent = useMemo(() =>
    !search.trim() ? recentItems.slice(0, 4) : [],
    [search, recentItems]
  );

  if (!visible) return null;

  return (
    <Modal transparent visible animationType="none">
      <TouchableOpacity style={ipS.overlay} activeOpacity={1} onPress={onClose} />
      <Animated.View style={[ipS.sheet, { transform:[{ translateY: slideY }] }]}>
        <View style={ipS.handle} />

        {/* Title + New + Barcode */}
        <View style={ipS.titleRow}>
          <Text style={ipS.title}>Add Item</Text>
          <View style={ipS.titleActions}>
            <TouchableOpacity style={ipS.barcodeBtn} onPress={onBarcode} activeOpacity={0.8}>
              <MaterialCommunityIcons name="barcode-scan" size={19} color={C.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={ipS.newItemBtn} onPress={() => { onClose(); onCreateNew(); }} activeOpacity={0.8}>
              <Ionicons name="add" size={16} color="#FFF" />
              <Text style={ipS.newItemBtnText}>Custom</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Search */}
        <View style={ipS.searchBar}>
          <Ionicons name="search" size={17} color={C.hint} />
          <TextInput
            style={ipS.searchInput}
            placeholder="Search items, HSN code..."
            placeholderTextColor={C.hint}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={17} color={C.hint} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 400 }}>
          {/* Recently used */}
          {recent.length > 0 && (
            <>
              <View style={ipS.groupHeader}>
                <Ionicons name="time-outline" size={13} color={C.sub} />
                <Text style={ipS.groupLabel}>Recently Used</Text>
              </View>
              {recent.map(item => (
                <CatalogItemRow
                  key={`r-${item.id}`}
                  item={item}
                  highlight
                  onPress={() => { onSelectExisting(item); onClose(); }}
                />
              ))}
            </>
          )}

          {/* All items */}
          <View style={ipS.groupHeader}>
            <Ionicons name="cube-outline" size={13} color={C.sub} />
            <Text style={ipS.groupLabel}>All Items ({catalog.length})</Text>
          </View>
          {catalog.length === 0 ? (
            <View style={ipS.empty}>
              <Ionicons name="search-outline" size={36} color={C.hint} />
              <Text style={ipS.emptyText}>No items found</Text>
              <TouchableOpacity style={ipS.emptyBtn} onPress={() => { onClose(); onCreateNew(); }}>
                <Ionicons name="add" size={16} color={C.primary} />
                <Text style={ipS.emptyBtnText}>Create Custom Item</Text>
              </TouchableOpacity>
            </View>
          ) : (
            catalog.map(item => (
              <CatalogItemRow
                key={item.id}
                item={item}
                onPress={() => { onSelectExisting(item); onClose(); }}
              />
            ))
          )}
        </ScrollView>
      </Animated.View>
    </Modal>
  );
};

const CatalogItemRow: React.FC<{
  item: InvoiceItem; highlight?: boolean; onPress: () => void;
}> = ({ item, highlight, onPress }) => (
  <TouchableOpacity
    style={[ipS.itemRow, highlight && { backgroundColor:'#FFFBEB' }]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <View style={ipS.itemIconWrap}>
      <Ionicons name="cube" size={16} color={highlight ? C.warning : C.primary} />
    </View>
    <View style={ipS.itemInfo}>
      <Text style={ipS.itemName}>{item.name}</Text>
      <View style={ipS.itemMetaRow}>
        {item.hsnCode && <Text style={ipS.itemMeta}>HSN: {item.hsnCode}</Text>}
        <Text style={ipS.itemMeta}>GST {item.gst}%</Text>
        <Text style={ipS.itemMeta}>{item.unit}</Text>
      </View>
      {item.description && <Text style={ipS.itemDesc} numberOfLines={1}>{item.description}</Text>}
    </View>
    <View style={ipS.itemRight}>
      <Text style={ipS.itemRate}>{fmt(item.rate)}</Text>
      <Ionicons name="add-circle" size={22} color={C.primary} />
    </View>
  </TouchableOpacity>
);

const ipS = StyleSheet.create({
  overlay:      { ...StyleSheet.absoluteFillObject, backgroundColor:'rgba(0,0,0,0.45)', zIndex:60 },
  sheet:        { position:'absolute', bottom:0, left:0, right:0, backgroundColor:C.card, borderTopLeftRadius:24, borderTopRightRadius:24, padding:20, paddingBottom:40, zIndex:61, maxHeight:'82%' },
  handle:       { width:40, height:4, borderRadius:2, backgroundColor:C.border, alignSelf:'center', marginBottom:14 },
  titleRow:     { flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:14 },
  title:        { fontSize:19, fontWeight:'800', color:C.text },
  titleActions: { flexDirection:'row', gap:8 },
  barcodeBtn:   { width:40, height:40, borderRadius:11, backgroundColor:C.primaryLight, alignItems:'center', justifyContent:'center', borderWidth:1.5, borderColor:'rgba(79,70,229,0.15)' },
  newItemBtn:   { flexDirection:'row', alignItems:'center', gap:4, backgroundColor:C.primary, paddingHorizontal:12, paddingVertical:8, borderRadius:10 },
  newItemBtnText:{ fontSize:12, fontWeight:'700', color:'#FFF' },
  searchBar:    { flexDirection:'row', alignItems:'center', backgroundColor:C.bg, borderRadius:12, paddingHorizontal:12, height:44, gap:8, borderWidth:1.5, borderColor:C.border, marginBottom:12 },
  searchInput:  { flex:1, fontSize:14, color:C.text },
  groupHeader:  { flexDirection:'row', alignItems:'center', gap:5, paddingVertical:8, paddingHorizontal:4 },
  groupLabel:   { fontSize:11, fontWeight:'700', color:C.sub, textTransform:'uppercase', letterSpacing:0.5 },
  itemRow:      { flexDirection:'row', alignItems:'center', paddingVertical:11, paddingHorizontal:10, borderRadius:12, marginBottom:6, backgroundColor:C.bg, gap:10 },
  itemIconWrap: { width:36, height:36, borderRadius:10, backgroundColor:C.primaryLight, alignItems:'center', justifyContent:'center' },
  itemInfo:     { flex:1 },
  itemName:     { fontSize:14, fontWeight:'700', color:C.text, marginBottom:2 },
  itemMetaRow:  { flexDirection:'row', gap:8 },
  itemMeta:     { fontSize:10, color:C.sub, fontWeight:'500' },
  itemDesc:     { fontSize:11, color:C.hint, marginTop:2 },
  itemRight:    { alignItems:'flex-end', gap:4 },
  itemRate:     { fontSize:15, fontWeight:'800', color:C.primary },
  empty:        { alignItems:'center', paddingVertical:30, gap:8 },
  emptyText:    { fontSize:14, color:C.hint },
  emptyBtn:     { flexDirection:'row', alignItems:'center', gap:5, backgroundColor:C.primaryLight, paddingHorizontal:14, paddingVertical:8, borderRadius:10, marginTop:6 },
  emptyBtnText: { fontSize:13, fontWeight:'700', color:C.primary },
});

// ═══════════════════════════════════════════════════════
// NEW ITEM INLINE FORM
// ═══════════════════════════════════════════════════════
const NewItemForm: React.FC<{
  visible: boolean;
  onSave: (item: InvoiceItem) => void;
  onCancel: () => void;
}> = ({ visible, onSave, onCancel }) => {
  const [name, setName]     = useState('');
  const [desc, setDesc]     = useState('');
  const [hsn, setHsn]       = useState('');
  const [rate, setRate]     = useState('');
  const [qty, setQty]       = useState('1');
  const [unit, setUnit]     = useState('pcs');
  const [gst, setGst]       = useState(18);
  const [disc, setDisc]     = useState('0');

  const handleSave = () => {
    if (!name.trim()) { Alert.alert('Error', 'Item name is required'); return; }
    if (!rate.trim() || isNaN(parseFloat(rate))) { Alert.alert('Error', 'Enter valid rate'); return; }
    const q = parseInt(qty) || 1;
    const r = parseFloat(rate) || 0;
    const d = parseFloat(disc) || 0;
    const item: InvoiceItem = {
      id: genId(), name: name.trim(), description: desc.trim() || undefined,
      hsnCode: hsn.trim() || undefined, quantity: q, unit, rate: r,
      gst, discount: d, amount: calcAmt(q, r, gst, d),
    };
    onSave(item);
    setName(''); setDesc(''); setHsn(''); setRate(''); setQty('1'); setUnit('pcs'); setGst(18); setDisc('0');
  };

  if (!visible) return null;

  return (
    <View style={niS.wrap}>
      <View style={niS.header}>
        <Ionicons name="cube-outline" size={16} color={C.purple} />
        <Text style={niS.headerText}>New Custom Item</Text>
        <TouchableOpacity onPress={onCancel}>
          <Ionicons name="close" size={18} color={C.sub} />
        </TouchableOpacity>
      </View>

      <LabelField label="Item Name" required>
        <TextInput style={st.fieldInput} value={name} onChangeText={setName}
          placeholder="Item name" placeholderTextColor={C.hint} />
      </LabelField>

      <LabelField label="Description">
        <TextInput style={st.fieldInput} value={desc} onChangeText={setDesc}
          placeholder="Description (optional)" placeholderTextColor={C.hint} />
      </LabelField>

      <View style={st.fieldRow}>
        <View style={st.fieldHalf}>
          <LabelField label="Rate (₹)" required>
            <TextInput style={st.fieldInput} value={rate} onChangeText={setRate}
              placeholder="0.00" placeholderTextColor={C.hint} keyboardType="numeric" />
          </LabelField>
        </View>
        <View style={st.fieldHalf}>
          <LabelField label="HSN Code">
            <TextInput style={st.fieldInput} value={hsn} onChangeText={setHsn}
              placeholder="HSN" placeholderTextColor={C.hint} keyboardType="number-pad" />
          </LabelField>
        </View>
      </View>

      <View style={st.fieldRow}>
        <View style={st.fieldHalf}>
          <LabelField label="Quantity">
            <TextInput style={st.fieldInput} value={qty} onChangeText={setQty}
              placeholder="1" placeholderTextColor={C.hint} keyboardType="numeric" />
          </LabelField>
        </View>
        <View style={st.fieldHalf}>
          <LabelField label="Discount %">
            <TextInput style={st.fieldInput} value={disc} onChangeText={setDisc}
              placeholder="0" placeholderTextColor={C.hint} keyboardType="numeric" />
          </LabelField>
        </View>
      </View>

      {/* Unit pills */}
      <LabelField label="Unit">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={niS.pillRow}>
            {UNITS.map(u => (
              <TouchableOpacity
                key={u}
                style={[niS.pill, unit === u && niS.pillActive]}
                onPress={() => setUnit(u)}
              >
                <Text style={[niS.pillText, unit === u && niS.pillTextActive]}>{u}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </LabelField>

      {/* GST pills */}
      <LabelField label="GST Rate">
        <View style={niS.pillRow}>
          {GST_RATES.map(g => (
            <TouchableOpacity
              key={g}
              style={[niS.pill, gst === g && niS.pillActive]}
              onPress={() => setGst(g)}
            >
              <Text style={[niS.pillText, gst === g && niS.pillTextActive]}>{g}%</Text>
            </TouchableOpacity>
          ))}
        </View>
      </LabelField>

      {/* Preview amount */}
      {name.trim() && rate.trim() && (
        <View style={niS.previewRow}>
          <Text style={niS.previewLabel}>Estimated Amount</Text>
          <Text style={niS.previewAmt}>
            {fmt(calcAmt(parseInt(qty)||1, parseFloat(rate)||0, gst, parseFloat(disc)||0))}
          </Text>
        </View>
      )}

      <TouchableOpacity style={niS.saveBtn} onPress={handleSave} activeOpacity={0.85}>
        <Ionicons name="add-circle" size={17} color="#FFF" />
        <Text style={niS.saveBtnText}>Add Item to Invoice</Text>
      </TouchableOpacity>
    </View>
  );
};

const niS = StyleSheet.create({
  wrap:          { backgroundColor:C.purpleLight, borderRadius:16, padding:14, marginBottom:14, borderWidth:1.5, borderColor:'rgba(139,92,246,0.2)' },
  header:        { flexDirection:'row', alignItems:'center', gap:6, marginBottom:12 },
  headerText:    { fontSize:14, fontWeight:'800', color:C.purple, flex:1 },
  pillRow:       { flexDirection:'row', gap:6, flexWrap:'wrap' },
  pill:          { paddingHorizontal:12, paddingVertical:6, borderRadius:9, backgroundColor:C.card, borderWidth:1.5, borderColor:C.borderLight },
  pillActive:    { backgroundColor:C.primaryLight, borderColor:C.primary },
  pillText:      { fontSize:12, fontWeight:'600', color:C.sub },
  pillTextActive:{ color:C.primary, fontWeight:'800' },
  previewRow:    { flexDirection:'row', justifyContent:'space-between', alignItems:'center', backgroundColor:C.card, borderRadius:10, padding:10, marginTop:8, marginBottom:4, borderWidth:1, borderColor:C.borderLight },
  previewLabel:  { fontSize:12, color:C.sub, fontWeight:'600' },
  previewAmt:    { fontSize:17, fontWeight:'800', color:C.success },
  saveBtn:       { flexDirection:'row', alignItems:'center', justifyContent:'center', gap:6, backgroundColor:C.purple, paddingVertical:11, borderRadius:11, marginTop:8 },
  saveBtnText:   { fontSize:14, fontWeight:'700', color:'#FFF' },
});

// ─── Swipeable Item Row ───────────────────────────────
const SwipeItemRow: React.FC<{
  item: InvoiceItem; index: number; gstMode: GstMode;
  onQty: (id:string, q:number) => void;
  onDisc: (id:string, d:number) => void;
  onDel: (id:string) => void;
}> = ({ item, index, gstMode, onQty, onDisc, onDel }) => {
  const swX = useRef(new Animated.Value(0)).current;
  const delOp = swX.interpolate({ inputRange:[-100,-40,0], outputRange:[1,0.4,0], extrapolate:'clamp' });

  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_,g) => Math.abs(g.dx) > 8 && Math.abs(g.dy) < 10,
    onPanResponderMove: (_,g) => swX.setValue(Math.max(-100, Math.min(0, g.dx))),
    onPanResponderRelease: (_,g) => {
      if (g.dx < -65) {
        Animated.spring(swX, { toValue:0, useNativeDriver:true }).start();
        onDel(item.id);
      } else {
        Animated.spring(swX, { toValue:0, useNativeDriver:true }).start();
      }
    },
  })).current;

  return (
    <View style={{ marginBottom:10 }}>
      <Animated.View style={[siS.delBg, { opacity:delOp }]}>
        <Ionicons name="trash" size={18} color="#FFF" />
        <Text style={siS.delText}>Delete</Text>
      </Animated.View>

      <Animated.View {...pan.panHandlers} style={{ transform:[{ translateX:swX }] }}>
        <View style={st.invoiceItem}>
          <View style={st.invoiceItemHeader}>
            <View style={st.invoiceItemIndex}>
              <Text style={st.invoiceItemIndexText}>{index+1}</Text>
            </View>
            <View style={st.invoiceItemInfo}>
              <Text style={st.invoiceItemName}>{item.name}</Text>
              {item.hsnCode && <Text style={st.invoiceItemHsn}>HSN: {item.hsnCode}</Text>}
            </View>
            <Text style={st.swipeHint}>← swipe</Text>
          </View>

          <View style={siS.controls}>
            <View style={st.qtyControl}>
              <TouchableOpacity style={st.qtyBtn} onPress={() => item.quantity > 1 && onQty(item.id, item.quantity-1)}>
                <Ionicons name="remove" size={13} color={C.primary} />
              </TouchableOpacity>
              <Text style={st.qtyText}>{item.quantity} {item.unit}</Text>
              <TouchableOpacity style={st.qtyBtn} onPress={() => onQty(item.id, item.quantity+1)}>
                <Ionicons name="add" size={13} color={C.primary} />
              </TouchableOpacity>
            </View>

            <View style={siS.mid}>
              <Text style={siS.rateText}>{fmt(item.rate)}</Text>
              <View style={siS.discRow}>
                <Ionicons name="pricetag-outline" size={10} color={C.warning} />
                <TextInput style={siS.discInput}
                  value={item.discount > 0 ? String(item.discount) : ''}
                  onChangeText={v => onDisc(item.id, parseFloat(v)||0)}
                  placeholder="0%" placeholderTextColor={C.hint}
                  keyboardType="numeric" maxLength={3} />
                <Text style={siS.discLbl}>off</Text>
              </View>
            </View>

            <View style={{ alignItems:'flex-end' }}>
              <Text style={st.invoiceItemTotal}>{fmt(item.amount)}</Text>
              {item.gst > 0 && (
                <Text style={siS.gstInfo}>
                  {gstMode==='cgst_sgst' ? `C${item.gst/2}%+S${item.gst/2}%` : `IGST ${item.gst}%`}
                </Text>
              )}
            </View>
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

const siS = StyleSheet.create({
  delBg:    { position:'absolute', right:0, top:0, bottom:0, width:90, borderRadius:14, backgroundColor:C.danger, alignItems:'center', justifyContent:'center', gap:3 },
  delText:  { fontSize:10, fontWeight:'700', color:'#FFF' },
  controls: { flexDirection:'row', alignItems:'center', justifyContent:'space-between', marginTop:8 },
  mid:      { alignItems:'center' },
  rateText: { fontSize:12, color:C.sub, fontWeight:'600' },
  discRow:  { flexDirection:'row', alignItems:'center', gap:2, marginTop:3 },
  discInput:{ fontSize:11, color:C.warning, fontWeight:'700', width:26, textAlign:'center', borderBottomWidth:1, borderBottomColor:C.border, paddingVertical:0 },
  discLbl:  { fontSize:9, color:C.warning },
  gstInfo:  { fontSize:9, color:C.hint, marginTop:2, textAlign:'right' },
});

// ─── Template Picker ──────────────────────────────────
const TemplatePicker: React.FC<{
  selected: InvoiceTemplate; onSelect: (t:InvoiceTemplate) => void;
}> = ({ selected, onSelect }) => (
  <View style={tpS.row}>
    {TEMPLATES.map(t => (
      <TouchableOpacity key={t.key} style={[tpS.card, selected===t.key && tpS.cardActive]}
        onPress={() => onSelect(t.key)} activeOpacity={0.8}>
        <Ionicons name={t.icon as any} size={20} color={selected===t.key ? C.primary : C.sub} />
        <Text style={[tpS.lbl, selected===t.key && { color:C.primary }]}>{t.label}</Text>
        <Text style={tpS.desc}>{t.desc}</Text>
        {selected===t.key && <View style={tpS.chk}><Ionicons name="checkmark-circle" size={15} color={C.primary} /></View>}
      </TouchableOpacity>
    ))}
  </View>
);

const tpS = StyleSheet.create({
  row:       { flexDirection:'row', gap:8 },
  card:      { flex:1, backgroundColor:C.bg, borderRadius:12, padding:10, alignItems:'center', gap:4, borderWidth:1.5, borderColor:C.borderLight },
  cardActive:{ borderColor:C.primary, backgroundColor:C.primaryLight },
  lbl:       { fontSize:12, fontWeight:'700', color:C.sub },
  desc:      { fontSize:9, color:C.hint, textAlign:'center' },
  chk:       { position:'absolute', top:5, right:5 },
});

// ─── Preview Modal ────────────────────────────────────
const PreviewModal: React.FC<{
  visible: boolean;
  data: any;
  onClose: () => void;
  onSave: () => void;
}> = ({ visible, data, onClose, onSave }) => {
  const tCol = data.template==='modern' ? C.primary : data.template==='minimal' ? '#374151' : '#1F2937';

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={prS.container}>
        <View style={prS.header}>
          <TouchableOpacity onPress={onClose} style={prS.closeBtn}>
            <Ionicons name="close" size={20} color={C.text} />
          </TouchableOpacity>
          <Text style={prS.headerTitle}>Invoice Preview</Text>
          <TouchableOpacity style={prS.saveBtn} onPress={onSave} activeOpacity={0.85}>
            <Ionicons name="checkmark-circle" size={16} color="#FFF" />
            <Text style={prS.saveBtnText}>Save</Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={{ flex:1 }} contentContainerStyle={{ padding:20 }}>
          <View style={[prS.card, data.template==='modern' && { borderTopWidth:6, borderTopColor:C.primary }]}>
            <View style={[prS.titleBar, { backgroundColor: tCol }]}>
              <Text style={prS.invTitle}>TAX INVOICE</Text>
              <Text style={prS.invNum}>{data.invoiceNumber}</Text>
            </View>
            <View style={prS.metaRow}>
              <View style={{ flex:1 }}>
                <Text style={prS.metaLabel}>Bill To</Text>
                <Text style={prS.metaVal}>{data.partyName || '—'}</Text>
              </View>
              <View style={{ alignItems:'flex-end' }}>
                <Text style={prS.metaLabel}>Date: {fmtDate(data.invoiceDate)}</Text>
                <Text style={prS.metaLabel}>Due:  {fmtDate(data.dueDate)}</Text>
              </View>
            </View>
            <View style={prS.table}>
              <View style={prS.tHead}>
                <Text style={[prS.th, { flex:3 }]}>Item</Text>
                <Text style={[prS.th, { flex:1, textAlign:'center' }]}>Qty</Text>
                <Text style={[prS.th, { flex:1.5, textAlign:'right' }]}>Rate</Text>
                <Text style={[prS.th, { flex:1.5, textAlign:'right' }]}>Amt</Text>
              </View>
              {data.items.map((it: InvoiceItem, i: number) => (
                <View key={it.id} style={[prS.tRow, i%2===0 && { backgroundColor:'#F9FAFB' }]}>
                  <View style={{ flex:3 }}>
                    <Text style={prS.tdName}>{it.name}</Text>
                    {it.gst > 0 && <Text style={prS.tdGst}>
                      {data.gstMode==='cgst_sgst' ? `CGST ${it.gst/2}% + SGST ${it.gst/2}%` : `IGST ${it.gst}%`}
                    </Text>}
                  </View>
                  <Text style={[prS.td, { flex:1, textAlign:'center' }]}>{it.quantity}</Text>
                  <Text style={[prS.td, { flex:1.5, textAlign:'right' }]}>{fmt(it.rate)}</Text>
                  <Text style={[prS.td, { flex:1.5, textAlign:'right' }]}>{fmt(it.amount)}</Text>
                </View>
              ))}
            </View>
            <View style={prS.totals}>
              <View style={prS.totRow}><Text style={prS.totLabel}>Subtotal</Text><Text style={prS.totVal}>{fmt(data.subtotal)}</Text></View>
              {data.discountAmount > 0 && <View style={prS.totRow}><Text style={prS.totLabel}>Discount</Text><Text style={[prS.totVal,{color:C.danger}]}>- {fmt(data.discountAmount)}</Text></View>}
              <View style={prS.totRow}><Text style={prS.totLabel}>GST</Text><Text style={prS.totVal}>{fmt(data.taxAmount)}</Text></View>
              {data.roundOff !== 0 && <View style={prS.totRow}><Text style={prS.totLabel}>Round Off</Text><Text style={prS.totVal}>{data.roundOff>0?'+':''}{fmt(data.roundOff)}</Text></View>}
              <View style={[prS.totRow, prS.grandRow]}>
                <Text style={prS.grandLabel}>Total</Text>
                <Text style={[prS.grandVal, { color:tCol }]}>{fmt(data.totalAmount)}</Text>
              </View>
            </View>
            {data.upiId ? (
              <View style={prS.upiWrap}>
                <MaterialCommunityIcons name="qrcode" size={50} color={C.text} />
                <Text style={prS.upiLabel}>Scan to Pay</Text>
                <Text style={prS.upiId}>{data.upiId}</Text>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const prS = StyleSheet.create({
  container: { flex:1, backgroundColor:C.bg },
  header:    { flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal:16, paddingVertical:12, backgroundColor:C.card, borderBottomWidth:1, borderBottomColor:C.borderLight },
  closeBtn:  { width:36, height:36, borderRadius:10, backgroundColor:C.bg, alignItems:'center', justifyContent:'center' },
  headerTitle:{ fontSize:16, fontWeight:'800', color:C.text },
  saveBtn:   { flexDirection:'row', alignItems:'center', gap:4, backgroundColor:C.primary, paddingHorizontal:13, paddingVertical:8, borderRadius:10 },
  saveBtnText:{ fontSize:13, fontWeight:'700', color:'#FFF' },
  card:      { backgroundColor:C.card, borderRadius:16, overflow:'hidden', ...SH.md },
  titleBar:  { paddingHorizontal:16, paddingVertical:12, flexDirection:'row', justifyContent:'space-between', alignItems:'center' },
  invTitle:  { fontSize:13, fontWeight:'800', color:'#FFF', letterSpacing:1 },
  invNum:    { fontSize:11, fontWeight:'600', color:'rgba(255,255,255,0.85)' },
  metaRow:   { flexDirection:'row', padding:16, borderBottomWidth:1, borderBottomColor:C.borderLight },
  metaLabel: { fontSize:11, color:C.sub, marginBottom:2 },
  metaVal:   { fontSize:14, fontWeight:'700', color:C.text },
  table:     { margin:12 },
  tHead:     { flexDirection:'row', paddingVertical:7, paddingHorizontal:6, backgroundColor:C.borderLight, borderRadius:8, marginBottom:4 },
  th:        { fontSize:10, fontWeight:'700', color:C.sub, textTransform:'uppercase' },
  tRow:      { flexDirection:'row', paddingVertical:7, paddingHorizontal:6, borderRadius:6 },
  tdName:    { fontSize:12, fontWeight:'600', color:C.text },
  tdGst:     { fontSize:9, color:C.hint },
  td:        { fontSize:12, color:C.sub },
  totals:    { paddingHorizontal:16, paddingVertical:12, borderTopWidth:1, borderTopColor:C.borderLight },
  totRow:    { flexDirection:'row', justifyContent:'space-between', marginBottom:5 },
  totLabel:  { fontSize:12, color:C.sub },
  totVal:    { fontSize:12, fontWeight:'600', color:C.text },
  grandRow:  { borderTopWidth:1, borderTopColor:C.borderLight, paddingTop:8, marginTop:4 },
  grandLabel:{ fontSize:15, fontWeight:'800', color:C.text },
  grandVal:  { fontSize:18, fontWeight:'800' },
  upiWrap:   { padding:16, alignItems:'center', borderTopWidth:1, borderTopColor:C.borderLight },
  upiLabel:  { fontSize:10, fontWeight:'600', color:C.sub, marginTop:4 },
  upiId:     { fontSize:12, fontWeight:'700', color:C.primary, marginTop:2 },
});

// ═══════════════════════════════════════════════════════
// MAIN SCREEN
// ═══════════════════════════════════════════════════════
export default function NewInvoiceScreen() {
  const navigation = useNavigation<RootStackNav>();
  const route      = useRoute<any>();
  const insets     = useSafeAreaInsets();
  const params     = route.params || {};

  const [saving, setSaving]               = useState(false);
  const [invoiceNumber, setInvoiceNumber] = useState(params.invoiceNumber || genInvNum());
  const [partyName, setPartyName]         = useState(params.partyName  || '');
  const [gstin, setGstin]                 = useState(params.gstin      || '');
  const [address, setAddress]             = useState(params.address    || '');
  const [phone, setPhone]                 = useState(params.phone      || '');
  const [email, setEmail]                 = useState(params.email      || '');
  const [invoiceDate, setInvoiceDate]     = useState(params.invoiceDate || new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate]             = useState(params.dueDate || new Date(Date.now()+30*86400000).toISOString().split('T')[0]);
  const [notes, setNotes]                 = useState(params.notes || '');
  const [terms, setTerms]                 = useState(params.termsAndConditions || DEFAULT_TERMS);
  const [upiId, setUpiId]                 = useState(params.upiId || '');
  const [items, setItems]                 = useState<InvoiceItem[]>(params.items || []);

  const [gstMode, setGstMode]               = useState<GstMode>('cgst_sgst');
  const [overallDisc, setOverallDisc]        = useState('0');
  const [roundOffOn, setRoundOffOn]          = useState(false);
  const [template, setTemplate]              = useState<InvoiceTemplate>('classic');
  const [recentItems, setRecentItems]        = useState<InvoiceItem[]>([]);

  // Modal / form visibility
  const [showCustomerPicker, setShowCustomerPicker] = useState(false);
  const [showNewCustomer, setShowNewCustomer]       = useState(false);
  const [showItemPicker, setShowItemPicker]         = useState(false);
  const [showNewItem, setShowNewItem]               = useState(false);
  const [showPreview, setShowPreview]               = useState(false);

  const [selectedCustomer, setSelectedCustomer]     = useState<Customer|null>(null);

  const fromQuotation   = params.fromQuotation  || false;
  const quotationNumber = params.quotationNumber || '';
  const quotationId     = params.quotationId     || '';

  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue:1, duration:450, useNativeDriver:true }),
      Animated.spring(slideAnim, { toValue:0, tension:50, friction:8, useNativeDriver:true }),
    ]).start();
    loadRecentItems();
  }, []);

  const loadRecentItems = async () => {
    try {
      const raw = await AsyncStorage.getItem(RECENT_ITEMS_KEY);
      if (raw) setRecentItems(JSON.parse(raw));
    } catch {}
  };

  // Auto-detect GST mode
  useEffect(() => {
    if (gstin.length >= 2) {
      setGstMode(gstin.slice(0,2) === MY_STATE ? 'cgst_sgst' : 'igst');
    }
  }, [gstin]);

  // Computed totals
  const { subtotal, taxAmount, discountAmount, roundOff, totalAmount } = useMemo(() => {
    const sub  = items.reduce((s,it) => s + it.quantity * it.rate, 0);
    const disc = items.reduce((s,it) => s + (it.quantity * it.rate * it.discount) / 100, 0);
    const tax  = items.reduce((s,it) => {
      const taxable = it.quantity * it.rate * (1 - it.discount/100);
      return s + (taxable * it.gst) / 100;
    }, 0);
    const od  = parseFloat(overallDisc) || 0;
    const pre = sub - disc + tax - od;
    const ro  = roundOffOn ? Math.round(pre) - pre : 0;
    return { subtotal:sub, taxAmount:tax, discountAmount:disc+od, roundOff:ro, totalAmount:pre+ro };
  }, [items, overallDisc, roundOffOn]);

  // ── Customer selection ──
  const handleSelectCustomer = useCallback((c: Customer) => {
    setSelectedCustomer(c);
    setPartyName(c.name);
    setGstin(c.gstin);
    setAddress(c.address);
    setPhone(c.phone);
    setEmail(c.email);
  }, []);

  const handleNewCustomerSave = useCallback((c: Customer) => {
    handleSelectCustomer(c);
    setShowNewCustomer(false);
  }, []);

  const handleClearCustomer = useCallback(() => {
    setSelectedCustomer(null);
    setPartyName(''); setGstin(''); setAddress(''); setPhone(''); setEmail('');
  }, []);

  // ── Item operations ──
  const addExistingItem = useCallback(async (catalogItem: InvoiceItem) => {
    const newItem: InvoiceItem = {
      ...catalogItem, id: genId(), quantity: 1, discount: 0,
      amount: calcAmt(1, catalogItem.rate, catalogItem.gst, 0),
    };
    setItems(prev => [...prev, newItem]);
    try {
      const raw = await AsyncStorage.getItem(RECENT_ITEMS_KEY);
      const exist: InvoiceItem[] = raw ? JSON.parse(raw) : [];
      const updated = [catalogItem, ...exist.filter(i => i.id !== catalogItem.id)].slice(0,8);
      await AsyncStorage.setItem(RECENT_ITEMS_KEY, JSON.stringify(updated));
      setRecentItems(updated);
    } catch {}
  }, []);

  const addNewItem = useCallback((item: InvoiceItem) => {
    setItems(prev => [...prev, item]);
    setShowNewItem(false);
  }, []);

  const updateQty  = useCallback((id:string, q:number) => setItems(p => p.map(it => it.id===id ? { ...it, quantity:q, amount:calcAmt(q, it.rate, it.gst, it.discount) } : it)), []);
  const updateDisc = useCallback((id:string, d:number) => setItems(p => p.map(it => it.id===id ? { ...it, discount:d, amount:calcAmt(it.quantity, it.rate, it.gst, d) } : it)), []);
  const deleteItem = useCallback((id:string) => {
    Alert.alert('Remove Item', 'Remove this item?', [
      { text:'Cancel', style:'cancel' },
      { text:'Remove', style:'destructive', onPress:() => setItems(p => p.filter(i => i.id !== id)) },
    ]);
  }, []);

  // Save draft
  const saveDraft = useCallback(async () => {
    try {
      const draft = buildData('draft');
      const raw = await AsyncStorage.getItem(DRAFTS_KEY);
      const drafts: InvoiceData[] = raw ? JSON.parse(raw) : [];
      await AsyncStorage.setItem(DRAFTS_KEY, JSON.stringify([draft, ...drafts]));
      Alert.alert('Draft Saved', `Saved as ${invoiceNumber}`);
    } catch { Alert.alert('Error', 'Failed to save draft'); }
  }, [invoiceNumber, partyName, items]);

  // Build data
  const buildData = (status: InvoiceStatus = 'unpaid'): InvoiceData => ({
    id: genId(), invoiceNumber, partyName:partyName.trim(), gstin:gstin.trim(),
    address:address.trim(), phone:phone.trim(), email:email.trim(),
    items, subtotal, taxAmount, totalAmount, discountAmount, roundOff,
    notes:notes.trim(), termsAndConditions:terms.trim(), invoiceDate, dueDate,
    status, gstMode, template, upiId:upiId.trim()||undefined,
    fromQuotation, quotationNumber:quotationNumber||undefined, quotationId:quotationId||undefined,
    createdAt: new Date().toISOString(),
  });

  // Save invoice
  const handleSave = useCallback(async () => {
    if (!partyName.trim()) { Alert.alert('Error','Enter customer name'); return; }
    if (!items.length) { Alert.alert('Error','Add at least one item'); return; }
    setSaving(true);
    try {
      const inv = buildData('unpaid');
      const raw = await AsyncStorage.getItem(INVOICES_KEY);
      const ex: InvoiceData[] = raw ? JSON.parse(raw) : [];
      await AsyncStorage.setItem(INVOICES_KEY, JSON.stringify([inv, ...ex]));
      console.log('[Stock] Deducting:', items.map(i => ({ name:i.name, qty:i.quantity })));
      setSaving(false);
      Alert.alert('✅ Invoice Created!', `${invoiceNumber} saved.`, [{
        text:'View Invoices',
        onPress:() => navigation.reset({
          index:0,
          routes:[{ name:'Main', state:{ index:1, routes:[
            { name:'Dashboard' },
            { name:'Sales', params:{ newInvoiceId:inv.id, refreshList:true } },
            { name:'Stock' }, { name:'Reports' },
          ]}}],
        }),
      }]);
    } catch { setSaving(false); Alert.alert('Error','Failed to save'); }
  }, [partyName, items, subtotal, taxAmount, totalAmount, discountAmount,
      roundOff, notes, terms, invoiceDate, dueDate, gstMode, template, upiId, invoiceNumber]);

  const handleBack = () => {
    if (items.length > 0 || partyName) {
      Alert.alert('Discard?', 'Unsaved changes will be lost.', [
        { text:'Stay', style:'cancel' },
        { text:'Discard', style:'destructive', onPress:() => navigation.goBack() },
      ]);
    } else navigation.goBack();
  };

  const previewData = { invoiceNumber, partyName, invoiceDate, dueDate, items,
    subtotal, taxAmount, discountAmount, roundOff, totalAmount, gstMode, template, upiId };

  return (
    <View style={st.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFF" />

      {/* Header */}
      <View style={st.header}>
        <TouchableOpacity style={st.headerBtn} onPress={handleBack} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={C.text} />
        </TouchableOpacity>
        <View style={st.headerCenter}>
          <Text style={st.headerTitle}>New Invoice</Text>
          {fromQuotation && (
            <View style={st.fromQBadge}>
              <Ionicons name="link" size={10} color={C.primary} />
              <Text style={st.fromQText}>From {quotationNumber}</Text>
            </View>
          )}
        </View>
        <View style={st.headerRight}>
          <TouchableOpacity style={st.draftBtn} onPress={saveDraft} activeOpacity={0.8}>
            <Ionicons name="save-outline" size={16} color={C.sub} />
          </TouchableOpacity>
          <TouchableOpacity style={st.previewBtn} onPress={() => setShowPreview(true)} activeOpacity={0.8}>
            <Ionicons name="eye-outline" size={15} color={C.primary} />
            <Text style={st.previewBtnText}>Preview</Text>
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{ flex:1 }}>
        <ScrollView showsVerticalScrollIndicator={false}
          contentContainerStyle={[st.scrollContent, { paddingBottom:insets.bottom+110 }]}>
          <Animated.View style={{ opacity:fadeAnim, transform:[{ translateY:slideAnim }] }}>

            {/* GST Mode Banner */}
            <View style={st.gstBanner}>
              <View style={st.gstLeft}>
                <View style={st.gstDot} />
                <Text style={st.gstText}>{gstMode==='cgst_sgst'?'Intra-State (CGST+SGST)':'Inter-State (IGST)'}</Text>
              </View>
              <View style={st.gstPills}>
                {(['cgst_sgst','igst'] as GstMode[]).map(m => (
                  <TouchableOpacity key={m} style={[st.gstPill, gstMode===m && st.gstPillActive]} onPress={() => setGstMode(m)}>
                    <Text style={[st.gstPillText, gstMode===m && st.gstPillTextActive]}>
                      {m==='cgst_sgst'?'CGST+SGST':'IGST'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Invoice Details */}
            <Section icon={<MaterialCommunityIcons name="file-document-outline" size={15} color={C.primary} />} title="Invoice Details">
              <View style={st.fieldRow}>
                <View style={st.fieldHalf}>
                  <LabelField label="Invoice No.">
                    <TextInput style={st.fieldInput} value={invoiceNumber} onChangeText={setInvoiceNumber}
                      placeholder="INV-001" placeholderTextColor={C.hint} />
                  </LabelField>
                </View>
                <View style={st.fieldHalf}>
                  <LabelField label="Date">
                    <View style={st.dateDisplay}>
                      <Ionicons name="calendar-outline" size={14} color={C.sub} />
                      <Text style={st.dateText}>{fmtDate(invoiceDate)}</Text>
                    </View>
                  </LabelField>
                </View>
              </View>
              <View style={st.fieldRow}>
                <View style={st.fieldHalf}>
                  <LabelField label="Due Date">
                    <View style={st.dateDisplay}>
                      <Ionicons name="calendar-outline" size={14} color={C.sub} />
                      <Text style={st.dateText}>{fmtDate(dueDate)}</Text>
                    </View>
                  </LabelField>
                </View>
                <View style={st.fieldHalf}>
                  <LabelField label="Status">
                    <View style={st.statusPill}>
                      <View style={st.statusDot} />
                      <Text style={st.statusPillText}>Unpaid</Text>
                    </View>
                  </LabelField>
                </View>
              </View>
            </Section>

            {/* ══════ Customer Section ══════ */}
            <Section
              icon={<Ionicons name="person-outline" size={15} color={C.primary} />}
              title="Customer"
              badge={
                fromQuotation
                  ? <View style={st.autoFillBadge}><Text style={st.autoFillText}>Auto-filled</Text></View>
                  : selectedCustomer
                  ? <View style={st.selectedBadge}><Ionicons name="checkmark" size={11} color={C.success} /><Text style={st.selectedBadgeText}>Selected</Text></View>
                  : undefined
              }
            >
              {/* Selected customer display */}
              {selectedCustomer && !showNewCustomer ? (
                <View style={custS.selected}>
                  <View style={[custS.avatar, { backgroundColor: getAvatarColor(selectedCustomer.name) }]}>
                    <Text style={custS.avatarText}>{getInitials(selectedCustomer.name)}</Text>
                  </View>
                  <View style={custS.selectedInfo}>
                    <Text style={custS.selectedName}>{selectedCustomer.name}</Text>
                    <View style={custS.selectedMeta}>
                      {selectedCustomer.phone ? <Text style={custS.metaText}>📞 {selectedCustomer.phone}</Text> : null}
                      {selectedCustomer.gstin ? <Text style={custS.metaText}>GST: {selectedCustomer.gstin.slice(0,8)}...</Text> : null}
                    </View>
                    {selectedCustomer.address ? <Text style={custS.addrText} numberOfLines={1}>📍 {selectedCustomer.address}</Text> : null}
                    <View style={custS.gstTag}>
                      <Ionicons name="swap-horizontal" size={10} color={C.primary} />
                      <Text style={custS.gstTagText}>
                        {gstMode==='cgst_sgst'?'Same State → CGST+SGST':'Other State → IGST'}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity style={custS.changeBtn} onPress={handleClearCustomer}>
                    <Ionicons name="swap-horizontal-outline" size={14} color={C.primary} />
                    <Text style={custS.changeBtnText}>Change</Text>
                  </TouchableOpacity>
                </View>
              ) : !showNewCustomer ? (
                /* Customer picker buttons */
                <View style={custS.pickRow}>
                  <TouchableOpacity style={custS.pickBtn} onPress={() => setShowCustomerPicker(true)} activeOpacity={0.8}>
                    <View style={custS.pickIcon}><Ionicons name="people" size={20} color={C.primary} /></View>
                    <Text style={custS.pickLabel}>Select Existing</Text>
                    <Text style={custS.pickSub}>{MOCK_CUSTOMERS.length} customers</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[custS.pickBtn, { borderColor:'rgba(16,185,129,0.2)' }]} onPress={() => setShowNewCustomer(true)} activeOpacity={0.8}>
                    <View style={[custS.pickIcon, { backgroundColor:C.successLight }]}><Ionicons name="person-add" size={20} color={C.success} /></View>
                    <Text style={custS.pickLabel}>Add New</Text>
                    <Text style={custS.pickSub}>Create customer</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {/* New customer inline form */}
              <NewCustomerForm
                visible={showNewCustomer}
                onSave={handleNewCustomerSave}
                onCancel={() => setShowNewCustomer(false)}
              />
            </Section>

            {/* ══════ Items Section ══════ */}
            <Section
              icon={<Ionicons name="cube-outline" size={15} color={C.primary} />}
              title={`Items (${items.length})`}
            >
              {items.length === 0 && !showNewItem ? (
                <View style={st.emptyItems}>
                  <MaterialCommunityIcons name="package-variant-closed" size={40} color={C.hint} />
                  <Text style={st.emptyItemsText}>No items added yet</Text>
                  <Text style={st.emptyItemsSub}>Select existing or create new</Text>
                </View>
              ) : (
                items.map((it, idx) => (
                  <SwipeItemRow key={it.id} item={it} index={idx} gstMode={gstMode}
                    onQty={updateQty} onDisc={updateDisc} onDel={deleteItem} />
                ))
              )}

              {/* New item inline form */}
              <NewItemForm
                visible={showNewItem}
                onSave={addNewItem}
                onCancel={() => setShowNewItem(false)}
              />

              {/* Add item buttons */}
              {!showNewItem && (
                <View style={itemS.addRow}>
                  <TouchableOpacity style={itemS.addExistBtn} onPress={() => setShowItemPicker(true)} activeOpacity={0.8}>
                    <Ionicons name="cube" size={16} color={C.primary} />
                    <Text style={itemS.addExistText}>Existing Item</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={itemS.addNewBtn} onPress={() => setShowNewItem(true)} activeOpacity={0.8}>
                    <Ionicons name="add-circle" size={16} color={C.purple} />
                    <Text style={itemS.addNewText}>New Item</Text>
                  </TouchableOpacity>
                </View>
              )}
            </Section>

            {/* Amount Summary */}
            <Section icon={<Ionicons name="calculator-outline" size={15} color={C.primary} />} title="Amount Summary">
              <View style={st.summaryRow}><Text style={st.summaryLabel}>Subtotal</Text><Text style={st.summaryValue}>{fmt(subtotal)}</Text></View>
              {items.some(i => i.discount > 0) && (
                <View style={st.summaryRow}><Text style={st.summaryLabel}>Item Discounts</Text><Text style={[st.summaryValue,{color:C.danger}]}>- {fmt(items.reduce((s,i) => s+(i.quantity*i.rate*i.discount/100),0))}</Text></View>
              )}
              <View style={st.summaryRow}>
                <View style={{ flexDirection:'row', alignItems:'center', gap:5 }}>
                  <Ionicons name="pricetag-outline" size={14} color={C.warning} />
                  <Text style={st.summaryLabel}>Overall Discount (₹)</Text>
                </View>
                <TextInput style={st.discInput} value={overallDisc} onChangeText={setOverallDisc}
                  keyboardType="numeric" placeholder="0" placeholderTextColor={C.hint} />
              </View>
              <View style={st.summaryRow}>
                <Text style={st.summaryLabel}>{gstMode==='cgst_sgst'?'CGST + SGST':'IGST'}</Text>
                <Text style={st.summaryValue}>{fmt(taxAmount)}</Text>
              </View>
              <View style={[st.summaryRow, st.roundRow]}>
                <View style={{ flexDirection:'row', alignItems:'center', gap:5 }}>
                  <Ionicons name="refresh-circle-outline" size={15} color={C.primary} />
                  <Text style={st.summaryLabel}>Round Off</Text>
                </View>
                <View style={{ flexDirection:'row', alignItems:'center', gap:8 }}>
                  {roundOffOn && <Text style={{ fontSize:13, fontWeight:'600', color:C.primary }}>{roundOff>0?'+':''}{fmt(roundOff)}</Text>}
                  <Switch value={roundOffOn} onValueChange={setRoundOffOn}
                    trackColor={{ false:C.borderLight, true:C.primaryLight }}
                    thumbColor={roundOffOn ? C.primary : '#FFF'} />
                </View>
              </View>
              <View style={st.summaryDivider} />
              <View style={st.summaryRow}>
                <Text style={st.totalLabel}>Total Amount</Text>
                <Text style={st.totalValue}>{fmt(totalAmount)}</Text>
              </View>
            </Section>

            {/* UPI */}
            <Section icon={<MaterialCommunityIcons name="qrcode-scan" size={15} color={C.primary} />} title="UPI Payment">
              <LabelField label="UPI ID">
                <TextInput style={st.fieldInput} value={upiId} onChangeText={setUpiId}
                  placeholder="yourname@upi" placeholderTextColor={C.hint}
                  autoCapitalize="none" keyboardType="email-address" />
              </LabelField>
              {upiId.length > 3 && (
                <View style={st.upiPreview}>
                  <MaterialCommunityIcons name="qrcode" size={34} color={C.text} />
                  <View style={{ flex:1 }}><Text style={st.upiLabel}>QR on invoice</Text><Text style={st.upiIdText}>{upiId}</Text></View>
                </View>
              )}
            </Section>

            {/* Template */}
            <Section icon={<Ionicons name="color-palette-outline" size={15} color={C.primary} />} title="Template">
              <TemplatePicker selected={template} onSelect={setTemplate} />
            </Section>

            {/* Notes */}
            <Section icon={<Ionicons name="document-text-outline" size={15} color={C.primary} />} title="Notes & Terms">
              <LabelField label="Notes">
                <TextInput style={[st.fieldInput, st.textArea]} value={notes} onChangeText={setNotes}
                  placeholder="Notes..." placeholderTextColor={C.hint} multiline numberOfLines={3} />
              </LabelField>
              <LabelField label="Terms & Conditions">
                <TextInput style={[st.fieldInput, st.textArea, { minHeight:88 }]} value={terms}
                  onChangeText={setTerms} placeholder="Terms..." placeholderTextColor={C.hint}
                  multiline numberOfLines={4} />
              </LabelField>
            </Section>

          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom bar */}
      <View style={[st.bottomBar, { paddingBottom:insets.bottom||20 }]}>
        <View style={st.bottomTotal}>
          <Text style={st.bottomTotalLbl}>Total</Text>
          <Text style={st.bottomTotalVal}>{fmt(totalAmount)}</Text>
        </View>
        <View style={st.bottomActions}>
          <TouchableOpacity style={st.bottomPreviewBtn} onPress={() => setShowPreview(true)} activeOpacity={0.8}>
            <Ionicons name="eye-outline" size={19} color={C.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={[st.saveBtn, saving && st.saveBtnOff]} onPress={handleSave} activeOpacity={0.85} disabled={saving}>
            {saving ? <ActivityIndicator size="small" color="#FFF" /> : <>
              <Ionicons name="checkmark-circle" size={18} color="#FFF" />
              <Text style={st.saveBtnText}>Save Invoice</Text>
            </>}
          </TouchableOpacity>
        </View>
      </View>

      {/* Modals */}
      <CustomerPickerModal
        visible={showCustomerPicker}
        onSelect={handleSelectCustomer}
        onCreateNew={() => setShowNewCustomer(true)}
        onClose={() => setShowCustomerPicker(false)}
      />
      <ItemPickerModal
        visible={showItemPicker}
        recentItems={recentItems}
        onSelectExisting={addExistingItem}
        onCreateNew={() => setShowNewItem(true)}
        onBarcode={() => { setShowItemPicker(false); Alert.alert('Barcode','Camera scanner would open here'); }}
        onClose={() => setShowItemPicker(false)}
      />
      <PreviewModal
        visible={showPreview}
        data={previewData}
        onClose={() => setShowPreview(false)}
        onSave={() => { setShowPreview(false); handleSave(); }}
      />
    </View>
  );
}

// ─── Customer Section Styles ──────────────────────────
const custS = StyleSheet.create({
  pickRow:       { flexDirection:'row', gap:10 },
  pickBtn:       { flex:1, backgroundColor:C.bg, borderRadius:14, padding:14, alignItems:'center', gap:6, borderWidth:1.5, borderColor:C.borderLight },
  pickIcon:      { width:44, height:44, borderRadius:13, backgroundColor:C.primaryLight, alignItems:'center', justifyContent:'center', marginBottom:2 },
  pickLabel:     { fontSize:13, fontWeight:'700', color:C.text },
  pickSub:       { fontSize:11, color:C.hint },
  selected:      { flexDirection:'row', backgroundColor:C.bg, borderRadius:14, padding:12, gap:10, borderWidth:1, borderColor:C.borderLight },
  avatar:        { width:44, height:44, borderRadius:13, alignItems:'center', justifyContent:'center' },
  avatarText:    { fontSize:14, fontWeight:'800', color:'#FFF' },
  selectedInfo:  { flex:1 },
  selectedName:  { fontSize:15, fontWeight:'700', color:C.text, marginBottom:3 },
  selectedMeta:  { flexDirection:'row', gap:10, marginBottom:2 },
  metaText:      { fontSize:11, color:C.sub },
  addrText:      { fontSize:11, color:C.hint, marginBottom:4 },
  gstTag:        { flexDirection:'row', alignItems:'center', gap:4, backgroundColor:C.primaryLight, paddingHorizontal:7, paddingVertical:3, borderRadius:6, alignSelf:'flex-start' },
  gstTagText:    { fontSize:10, fontWeight:'600', color:C.primary },
  changeBtn:     { flexDirection:'row', alignItems:'center', gap:3, backgroundColor:C.primaryLight, paddingHorizontal:10, paddingVertical:6, borderRadius:9, alignSelf:'flex-start' },
  changeBtnText: { fontSize:11, fontWeight:'700', color:C.primary },
});

// ─── Item Add Row Styles ──────────────────────────────
const itemS = StyleSheet.create({
  addRow:       { flexDirection:'row', gap:8, marginTop:6 },
  addExistBtn:  { flex:1, flexDirection:'row', alignItems:'center', justifyContent:'center', gap:6, paddingVertical:12, borderRadius:11, borderWidth:1.5, borderColor:C.primary, borderStyle:'dashed' },
  addExistText: { fontSize:13, fontWeight:'700', color:C.primary },
  addNewBtn:    { flex:1, flexDirection:'row', alignItems:'center', justifyContent:'center', gap:6, paddingVertical:12, borderRadius:11, borderWidth:1.5, borderColor:C.purple, borderStyle:'dashed' },
  addNewText:   { fontSize:13, fontWeight:'700', color:C.purple },
});

// ─── Main Styles ──────────────────────────────────────
const st = StyleSheet.create({
  container:    { flex:1, backgroundColor:C.bg },
  header:       { flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal:16, paddingVertical:11, backgroundColor:C.card, borderBottomWidth:1, borderBottomColor:C.border, ...SH.sm },
  headerBtn:    { width:38, height:38, borderRadius:11, backgroundColor:C.bg, alignItems:'center', justifyContent:'center' },
  headerCenter: { flex:1, alignItems:'center' },
  headerTitle:  { fontSize:17, fontWeight:'800', color:C.text },
  headerRight:  { flexDirection:'row', alignItems:'center', gap:7 },
  draftBtn:     { width:36, height:36, borderRadius:10, backgroundColor:C.bg, alignItems:'center', justifyContent:'center', borderWidth:1, borderColor:C.borderLight },
  previewBtn:   { flexDirection:'row', alignItems:'center', gap:4, backgroundColor:C.primaryLight, paddingHorizontal:10, paddingVertical:7, borderRadius:9 },
  previewBtnText:{ fontSize:11, fontWeight:'700', color:C.primary },
  fromQBadge:   { flexDirection:'row', alignItems:'center', backgroundColor:C.primaryLight, paddingHorizontal:8, paddingVertical:3, borderRadius:6, gap:4, marginTop:3 },
  fromQText:    { fontSize:10, fontWeight:'600', color:C.primary },

  scrollContent: { padding:16 },

  // GST banner
  gstBanner:       { flexDirection:'row', alignItems:'center', justifyContent:'space-between', backgroundColor:C.card, borderRadius:14, paddingHorizontal:13, paddingVertical:10, marginBottom:14, borderWidth:1.5, borderColor:'rgba(79,70,229,0.12)', ...SH.sm },
  gstLeft:         { flexDirection:'row', alignItems:'center', gap:6 },
  gstDot:          { width:7, height:7, borderRadius:3.5, backgroundColor:C.primary },
  gstText:         { fontSize:12, fontWeight:'700', color:C.text },
  gstPills:        { flexDirection:'row', gap:5 },
  gstPill:         { paddingHorizontal:9, paddingVertical:5, borderRadius:8, backgroundColor:C.borderLight, borderWidth:1, borderColor:C.border },
  gstPillActive:   { backgroundColor:C.primaryLight, borderColor:C.primary },
  gstPillText:     { fontSize:10, fontWeight:'600', color:C.sub },
  gstPillTextActive:{ color:C.primary, fontWeight:'800' },

  // Section
  sectionCard:   { backgroundColor:C.card, borderRadius:18, padding:16, marginBottom:14, ...SH.sm, borderWidth:1, borderColor:C.borderLight },
  sectionHeader: { flexDirection:'row', alignItems:'center', marginBottom:14, gap:8 },
  sectionIcon:   { width:30, height:30, borderRadius:9, backgroundColor:C.primaryLight, alignItems:'center', justifyContent:'center' },
  sectionTitle:  { fontSize:15, fontWeight:'800', color:C.text, flex:1 },

  autoFillBadge: { backgroundColor:C.successLight, paddingHorizontal:8, paddingVertical:3, borderRadius:7 },
  autoFillText:  { fontSize:10, fontWeight:'700', color:C.success },
  selectedBadge: { flexDirection:'row', alignItems:'center', gap:3, backgroundColor:C.successLight, paddingHorizontal:8, paddingVertical:3, borderRadius:7 },
  selectedBadgeText: { fontSize:10, fontWeight:'700', color:C.success },

  // Fields
  fieldGroup:    { marginBottom:12 },
  fieldRow:      { flexDirection:'row', gap:10 },
  fieldHalf:     { flex:1 },
  fieldLabel:    { fontSize:10, fontWeight:'700', color:C.sub, marginBottom:5, textTransform:'uppercase', letterSpacing:0.3 },
  fieldInput:    { backgroundColor:C.bg, borderRadius:11, paddingHorizontal:12, paddingVertical:10, fontSize:14, color:C.text, borderWidth:1, borderColor:C.borderLight },
  textArea:      { minHeight:60, textAlignVertical:'top' },
  dateDisplay:   { flexDirection:'row', alignItems:'center', backgroundColor:C.bg, borderRadius:11, paddingHorizontal:12, paddingVertical:11, gap:6, borderWidth:1, borderColor:C.borderLight },
  dateText:      { fontSize:13, color:C.text, fontWeight:'600' },
  statusPill:    { flexDirection:'row', alignItems:'center', backgroundColor:C.warningLight, paddingHorizontal:12, paddingVertical:10, borderRadius:11, gap:6 },
  statusDot:     { width:7, height:7, borderRadius:3.5, backgroundColor:C.warning },
  statusPillText:{ fontSize:13, fontWeight:'600', color:C.warning },

  // Items
  emptyItems:     { alignItems:'center', paddingVertical:24, gap:5 },
  emptyItemsText: { fontSize:14, fontWeight:'600', color:C.sub },
  emptyItemsSub:  { fontSize:12, color:C.hint },
  invoiceItem:        { backgroundColor:C.bg, borderRadius:14, padding:12, borderWidth:1, borderColor:C.borderLight },
  invoiceItemHeader:  { flexDirection:'row', alignItems:'flex-start', marginBottom:6 },
  invoiceItemIndex:   { width:22, height:22, borderRadius:7, backgroundColor:C.primaryLight, alignItems:'center', justifyContent:'center' },
  invoiceItemIndexText:{ fontSize:10, fontWeight:'800', color:C.primary },
  invoiceItemInfo:    { flex:1, marginLeft:9 },
  invoiceItemName:    { fontSize:14, fontWeight:'700', color:C.text },
  invoiceItemHsn:     { fontSize:10, color:C.hint, marginTop:2 },
  invoiceItemTotal:   { fontSize:15, fontWeight:'800', color:C.success },
  swipeHint:          { fontSize:9, color:C.hint, fontWeight:'500', marginTop:3 },
  qtyControl: { flexDirection:'row', alignItems:'center', backgroundColor:C.card, borderRadius:9, borderWidth:1, borderColor:C.borderLight },
  qtyBtn:     { width:28, height:28, alignItems:'center', justifyContent:'center' },
  qtyText:    { fontSize:12, fontWeight:'700', color:C.text, paddingHorizontal:5 },

  // Summary
  summaryRow:    { flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:9 },
  summaryLabel:  { fontSize:13, color:C.sub, fontWeight:'500' },
  summaryValue:  { fontSize:14, fontWeight:'700', color:C.text },
  discInput:     { fontSize:14, fontWeight:'700', color:C.warning, minWidth:48, textAlign:'right', borderBottomWidth:1.5, borderBottomColor:C.warning, paddingVertical:2 },
  roundRow:      { borderTopWidth:1, borderTopColor:C.borderLight, paddingTop:10 },
  summaryDivider:{ height:1, backgroundColor:C.borderLight, marginVertical:8 },
  totalLabel:    { fontSize:16, fontWeight:'800', color:C.text },
  totalValue:    { fontSize:22, fontWeight:'800', color:C.success },

  // UPI
  upiPreview:  { flexDirection:'row', alignItems:'center', gap:10, backgroundColor:C.bg, borderRadius:12, padding:10, marginTop:6, borderWidth:1, borderColor:C.borderLight },
  upiLabel:    { fontSize:11, color:C.sub, fontWeight:'500' },
  upiIdText:   { fontSize:13, fontWeight:'700', color:C.primary, marginTop:1 },

  // Bottom
  bottomBar:       { flexDirection:'row', alignItems:'center', justifyContent:'space-between', backgroundColor:C.card, paddingHorizontal:16, paddingTop:12, borderTopWidth:1, borderTopColor:C.border, ...SH.md },
  bottomTotal:     { flex:1 },
  bottomTotalLbl:  { fontSize:11, color:C.sub, fontWeight:'500' },
  bottomTotalVal:  { fontSize:22, fontWeight:'800', color:C.text },
  bottomActions:   { flexDirection:'row', alignItems:'center', gap:9 },
  bottomPreviewBtn:{ width:42, height:42, borderRadius:12, backgroundColor:C.primaryLight, alignItems:'center', justifyContent:'center', borderWidth:1.5, borderColor:'rgba(79,70,229,0.15)' },
  saveBtn:         { flexDirection:'row', alignItems:'center', backgroundColor:C.primary, paddingHorizontal:20, paddingVertical:12, borderRadius:13, gap:6, ...SH.md, shadowColor:C.primary, shadowOpacity:0.35 },
  saveBtnOff:      { opacity:0.7 },
  saveBtnText:     { fontSize:15, fontWeight:'800', color:'#FFF' },
});