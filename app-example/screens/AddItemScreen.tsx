// screens/AddItemScreen.tsx - ENHANCED VERSION WITH ALL FEATURES

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
  Vibration,
  StyleSheet,
  Animated,
  Dimensions,
  Modal,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { ItemStore } from './stores/itemStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const P = {
  primary: '#4F46E5',
  primaryGrad: ['#4F46E5', '#7C3AED'] as [string, string],
  success: '#059669',
  successGrad: ['#059669', '#10B981'] as [string, string],
  purple: '#7C3AED',
  purpleGrad: ['#7C3AED', '#A78BFA'] as [string, string],
  bg: '#F8FAFC',
  bgAlt: '#F1F5F9',
  surface: '#FFFFFF',
  text: '#0F172A',
  textSec: '#475569',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderSoft: '#F1F5F9',
  danger: '#DC2626',
  primaryLight: '#EEF2FF',
  info: '#3B82F6',
  infoLight: '#EFF6FF',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
};

const GOODS_UNITS = [
  'Pcs', 'Box', 'Packet', 'Carton', 'Bag', 'Kg', 'Gram',
  'Ton', 'Liter', 'ML', 'Meter', 'Foot', 'Dozen', 'Set',
];

const SERVICE_UNITS = [
  'Hour', 'Day', 'Week', 'Month', 'Year', 'Project', 'Session', 'Job',
];

const GST_RATES = [0, 0.25, 3, 5, 12, 18, 28];

const CATEGORIES = [
  'Electronics', 'Beverages', 'Food', 'Clothing', 'IT Services',
  'Consulting', 'Hardware', 'Software', 'Stationery', 'Medical', 'General',
];

// ✅ HSN CODE DATABASE WITH AUTO GST RATES
const HSN_DATABASE = [
  { code: '8471', description: 'Computers & Laptops', gst: 18 },
  { code: '8517', description: 'Mobile Phones', gst: 18 },
  { code: '8528', description: 'LED TV', gst: 18 },
  { code: '8443', description: 'Printers', gst: 18 },
  { code: '8504', description: 'Power Banks', gst: 18 },
  { code: '6203', description: 'Men\'s Garments', gst: 12 },
  { code: '6204', description: 'Women\'s Garments', gst: 12 },
  { code: '6109', description: 'T-Shirts', gst: 12 },
  { code: '6403', description: 'Footwear', gst: 12 },
  { code: '3004', description: 'Medicines', gst: 12 },
  { code: '1001', description: 'Wheat', gst: 0 },
  { code: '1006', description: 'Rice', gst: 5 },
  { code: '0901', description: 'Coffee', gst: 5 },
  { code: '0902', description: 'Tea', gst: 5 },
  { code: '2201', description: 'Water', gst: 12 },
  { code: '2202', description: 'Aerated Drinks', gst: 28 },
  { code: '2203', description: 'Beer', gst: 28 },
  { code: '4819', description: 'Paper Products', gst: 12 },
  { code: '9403', description: 'Furniture', gst: 18 },
  { code: '7326', description: 'Steel Items', gst: 18 },
];

// SAC CODES FOR SERVICES
const SAC_DATABASE = [
  { code: '998311', description: 'IT Services', gst: 18 },
  { code: '998312', description: 'Software Development', gst: 18 },
  { code: '998313', description: 'Web Development', gst: 18 },
  { code: '998314', description: 'Consulting', gst: 18 },
  { code: '996511', description: 'Transport Services', gst: 5 },
  { code: '997212', description: 'Legal Services', gst: 18 },
  { code: '998551', description: 'Advertising', gst: 18 },
  { code: '999293', description: 'Event Management', gst: 18 },
];

// ✅ UNIT CONVERSION FACTORS
interface UnitConversion {
  baseUnit: string;
  alternateUnit: string;
  factor: number;
}

const UNIT_CONVERSIONS: UnitConversion[] = [
  { baseUnit: 'Carton', alternateUnit: 'Pcs', factor: 12 },
  { baseUnit: 'Box', alternateUnit: 'Pcs', factor: 10 },
  { baseUnit: 'Dozen', alternateUnit: 'Pcs', factor: 12 },
  { baseUnit: 'Kg', alternateUnit: 'Gram', factor: 1000 },
  { baseUnit: 'Ton', alternateUnit: 'Kg', factor: 1000 },
  { baseUnit: 'Liter', alternateUnit: 'ML', factor: 1000 },
  { baseUnit: 'Meter', alternateUnit: 'Foot', factor: 3.28084 },
];

// ✅ INPUT FIELD COMPONENT
const InputField: React.FC<{
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  keyboardType?: any;
  required?: boolean;
  icon?: string;
  multiline?: boolean;
  rightButton?: React.ReactNode;
}> = React.memo(({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  required,
  icon,
  multiline,
  rightButton,
}) => (
  <View style={s.fieldWrap}>
    <Text style={s.fieldLabel}>
      {label}{' '}
      {required && <Text style={{ color: P.danger }}>*</Text>}
    </Text>
    <View
      style={[
        s.fieldInput,
        multiline && { height: 100, alignItems: 'flex-start' },
      ]}
    >
      {icon && (
        <Feather
          name={icon as any}
          size={16}
          color={P.textMuted}
          style={{
            marginRight: 10,
            marginTop: multiline ? 14 : 0,
          }}
        />
      )}
      <TextInput
        style={[
          s.fieldText,
          multiline && { height: 80, textAlignVertical: 'top' },
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor={P.textMuted}
        keyboardType={keyboardType || 'default'}
        multiline={multiline}
      />
      {rightButton}
    </View>
  </View>
));

// ✅ PICKER BUTTON COMPONENT
const PickerButton: React.FC<{
  label: string;
  value: string;
  onPress: () => void;
  icon?: string;
  badge?: string;
}> = React.memo(({ label, value, onPress, icon, badge }) => (
  <View style={s.fieldWrap}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text style={s.fieldLabel}>{label}</Text>
      {badge && (
        <View style={s.badgeContainer}>
          <Text style={s.badgeText}>{badge}</Text>
        </View>
      )}
    </View>
    <TouchableOpacity
      style={s.fieldInput}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {icon && (
        <Feather
          name={icon as any}
          size={16}
          color={P.textMuted}
          style={{ marginRight: 10 }}
        />
      )}
      <Text style={[s.fieldText, { flex: 1 }]}>{value}</Text>
      <Feather name="chevron-down" size={16} color={P.textMuted} />
    </TouchableOpacity>
  </View>
));

// ✅ PICKER MODAL COMPONENT
const PickerModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  title: string;
  options: (string | number)[];
  selected: string | number;
  onSelect: (v: any) => void;
}> = React.memo(({ visible, onClose, title, options, selected, onSelect }) => {
  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={s.modalOverlay}>
        <Pressable style={s.modalBg} onPress={onClose} />
        <View style={s.modalSheet}>
          <View style={s.modalHandle} />
          <Text style={s.modalTitle}>{title}</Text>
          <ScrollView
            style={{ maxHeight: 400 }}
            keyboardShouldPersistTaps="handled"
          >
            {options.map((opt, i) => {
              const isSelected = String(opt) === String(selected);
              return (
                <TouchableOpacity
                  key={i}
                  style={[s.modalOpt, isSelected && s.modalOptActive]}
                  onPress={() => {
                    onSelect(opt);
                    onClose();
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      s.modalOptText,
                      isSelected && {
                        color: P.primary,
                        fontWeight: '700',
                      },
                    ]}
                  >
                    {typeof opt === 'number' ? `${opt}%` : opt}
                  </Text>
                  {isSelected && (
                    <Feather name="check" size={16} color={P.primary} />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
});

// ✅ HSN/SAC SEARCH MODAL WITH AUTO GST
const HSNSearchModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  type: 'goods' | 'service';
  onSelect: (code: string, gst: number) => void;
}> = React.memo(({ visible, onClose, type, onSelect }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const database = type === 'goods' ? HSN_DATABASE : SAC_DATABASE;

  const filteredData = database.filter(
    (item) =>
      item.code.includes(searchQuery) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={s.modalOverlay}>
        <Pressable style={s.modalBg} onPress={onClose} />
        <View style={s.modalSheet}>
          <View style={s.modalHandle} />
          <Text style={s.modalTitle}>
            {type === 'goods' ? 'Search HSN Code' : 'Search SAC Code'}
          </Text>

          {/* Search Bar */}
          <View style={s.searchContainer}>
            <Feather name="search" size={16} color={P.textMuted} />
            <TextInput
              style={s.searchInput}
              placeholder="Search code or description..."
              placeholderTextColor={P.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={P.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView style={{ maxHeight: 400 }}>
            {filteredData.map((item, i) => (
              <TouchableOpacity
                key={i}
                style={s.hsnItem}
                onPress={() => {
                  onSelect(item.code, item.gst);
                  onClose();
                  setSearchQuery('');
                }}
                activeOpacity={0.7}
              >
                <View style={s.hsnItemLeft}>
                  <Text style={s.hsnCode}>{item.code}</Text>
                  <Text style={s.hsnDesc}>{item.description}</Text>
                </View>
                <View style={s.gstBadge}>
                  <Text style={s.gstBadgeText}>{item.gst}% GST</Text>
                </View>
              </TouchableOpacity>
            ))}
            {filteredData.length === 0 && (
              <View style={s.emptyState}>
                <Feather name="search" size={32} color={P.textMuted} />
                <Text style={s.emptyText}>No results found</Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
});

// ✅ ITEM VARIANTS MODAL
const ItemVariantsModal: React.FC<{
  visible: boolean;
  onClose: () => void;
  variants: Array<{ id: string; name: string; value: string; price: string }>;
  onAdd: (variant: { name: string; value: string; price: string }) => void;
  onRemove: (id: string) => void;
}> = React.memo(({ visible, onClose, variants, onAdd, onRemove }) => {
  const [variantName, setVariantName] = useState('');
  const [variantValue, setVariantValue] = useState('');
  const [variantPrice, setVariantPrice] = useState('');

  const handleAdd = () => {
    if (!variantName.trim() || !variantValue.trim()) {
      Alert.alert('Error', 'Please enter variant name and value');
      return;
    }
    onAdd({ name: variantName, value: variantValue, price: variantPrice });
    setVariantName('');
    setVariantValue('');
    setVariantPrice('');
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={s.modalOverlay}>
        <Pressable style={s.modalBg} onPress={onClose} />
        <View style={s.modalSheet}>
          <View style={s.modalHandle} />
          <Text style={s.modalTitle}>Item Variants</Text>

          <View style={{ padding: 20 }}>
            {/* Add Variant Form */}
            <View style={s.variantForm}>
              <TextInput
                style={s.variantInput}
                placeholder="Variant Name (e.g., Size, Color)"
                placeholderTextColor={P.textMuted}
                value={variantName}
                onChangeText={setVariantName}
              />
              <TextInput
                style={s.variantInput}
                placeholder="Value (e.g., Large, Red)"
                placeholderTextColor={P.textMuted}
                value={variantValue}
                onChangeText={setVariantValue}
              />
              <TextInput
                style={s.variantInput}
                placeholder="Price (Optional)"
                placeholderTextColor={P.textMuted}
                value={variantPrice}
                onChangeText={setVariantPrice}
                keyboardType="numeric"
              />
              <TouchableOpacity style={s.addVariantBtn} onPress={handleAdd}>
                <Feather name="plus" size={16} color="#FFF" />
                <Text style={s.addVariantText}>Add Variant</Text>
              </TouchableOpacity>
            </View>

            {/* Variants List */}
            <ScrollView style={{ maxHeight: 300 }}>
              {variants.map((variant) => (
                <View key={variant.id} style={s.variantItem}>
                  <View style={s.variantItemContent}>
                    <Text style={s.variantItemName}>{variant.name}</Text>
                    <Text style={s.variantItemValue}>{variant.value}</Text>
                    {variant.price && (
                      <Text style={s.variantItemPrice}>₹{variant.price}</Text>
                    )}
                  </View>
                  <TouchableOpacity
                    onPress={() => onRemove(variant.id)}
                    style={s.removeVariantBtn}
                  >
                    <Feather name="trash-2" size={16} color={P.danger} />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </View>
    </Modal>
  );
});

// ✅ MAIN COMPONENT
export default function AddItemScreen() {
  const navigation = useNavigation();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();

  const editItem = route.params?.editItem;
  const isEditMode = !!editItem;
  const initialType = editItem?.type || route.params?.type || 'goods';

  const contentAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(contentAnim, {
      toValue: 1,
      duration: 300,
      delay: 100,
      useNativeDriver: true,
    }).start();
  }, []);

  // ✅ ALL STATE VARIABLES
  const [type, setType] = useState<'goods' | 'service'>(initialType);
  const [name, setName] = useState(editItem?.name || '');
  const [sku, setSku] = useState(editItem?.sku || '');
  const [barcode, setBarcode] = useState(editItem?.barcode || '');
  const [category, setCategory] = useState(editItem?.category || 'General');
  const [brand, setBrand] = useState(editItem?.brand || '');
  const [unit, setUnit] = useState(editItem?.unit || (initialType === 'service' ? 'Hour' : 'Pcs'));
  const [salePrice, setSalePrice] = useState(editItem?.salePrice?.toString() || '');
  const [purchasePrice, setPurchasePrice] = useState(editItem?.purchasePrice?.toString() || '');
  const [mrpPrice, setMrpPrice] = useState(editItem?.mrpPrice?.toString() || '');
  const [minSalePrice, setMinSalePrice] = useState(editItem?.minSalePrice?.toString() || '');
  const [selfValuedPrice, setSelfValuedPrice] = useState(editItem?.selfValuedPrice?.toString() || '');
  const [salesDiscount, setSalesDiscount] = useState(editItem?.salesDiscount?.toString() || '');
  const [purchaseDiscount, setPurchaseDiscount] = useState(editItem?.purchaseDiscount?.toString() || '');
  const [stock, setStock] = useState(editItem?.stock?.toString() || '');
  const [lowStockAlert, setLowStockAlert] = useState(editItem?.lowStockAlert?.toString() || '');
  const [gstRate, setGstRate] = useState(editItem?.gstRate || 18);
  const [hsn, setHsn] = useState(editItem?.hsn || editItem?.sac || '');
  const [taxInclusive, setTaxInclusive] = useState(editItem?.taxInclusive || false);
  const [description, setDescription] = useState(editItem?.description || '');
  const [location, setLocation] = useState(editItem?.location || '');

  // ✅ NEW FEATURE STATES
  const [itemImage, setItemImage] = useState(editItem?.image || null);
  const [batchNumber, setBatchNumber] = useState(editItem?.batchNumber || '');
  const [serialNumber, setSerialNumber] = useState(editItem?.serialNumber || '');
  const [tags, setTags] = useState<string[]>(editItem?.tags || []);
  const [variants, setVariants] = useState<Array<{ id: string; name: string; value: string; price: string }>>(
    editItem?.variants || []
  );
  const [conversionUnit, setConversionUnit] = useState('');
  const [conversionFactor, setConversionFactor] = useState('');

  // ✅ MODAL STATES
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showUnitPicker, setShowUnitPicker] = useState(false);
  const [showGstPicker, setShowGstPicker] = useState(false);
  const [showHSNSearch, setShowHSNSearch] = useState(false);
  const [showVariantsModal, setShowVariantsModal] = useState(false);
  const [scanningBarcode, setScanningBarcode] = useState(false);

  const units = type === 'service' ? SERVICE_UNITS : GOODS_UNITS;

  // ✅ PROFIT MARGIN CALCULATION
  const profitMargin = useCallback(() => {
    const sale = parseFloat(salePrice) || 0;
    const purchase = parseFloat(purchasePrice) || 0;
    if (sale === 0 || purchase === 0) return '0.00';
    const margin = ((sale - purchase) / sale) * 100;
    return margin.toFixed(2);
  }, [salePrice, purchasePrice]);

  // ✅ BARCODE SCANNER (Simulated)
  const handleBarcodeScanner = useCallback(() => {
    setScanningBarcode(true);
    // Simulate barcode scan
    setTimeout(() => {
      const mockBarcode = Math.random().toString().slice(2, 15);
      setBarcode(mockBarcode);
      setScanningBarcode(false);
      Alert.alert('Barcode Scanned', `Barcode: ${mockBarcode}`);
    }, 1500);
  }, []);

  // ✅ IMAGE UPLOAD
  const handleImagePick = useCallback(async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (permissionResult.granted === false) {
      Alert.alert('Permission Required', 'Please allow access to your photo library');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setItemImage(result.assets[0].uri);
    }
  }, []);

  // ✅ HSN/SAC CODE SELECTION WITH AUTO GST
  const handleHSNSelect = useCallback((code: string, gst: number) => {
    setHsn(code);
    setGstRate(gst);
    Alert.alert('Auto-filled', `HSN Code: ${code}\nGST Rate: ${gst}%`);
  }, []);

  // ✅ DUPLICATE ITEM CHECK
  const checkDuplicateItem = useCallback(() => {
    const allItems = ItemStore.getAll();
    const duplicate = allItems.find(
      (item) =>
        item.name.toLowerCase() === name.toLowerCase() &&
        item.id !== editItem?.id
    );
    if (duplicate) {
      Alert.alert(
        'Duplicate Item Found',
        `An item with name "${name}" already exists. Do you want to continue?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Continue', onPress: () => {} },
        ]
      );
    }
  }, [name, editItem]);

  // ✅ ADD VARIANT
  const handleAddVariant = useCallback(
    (variant: { name: string; value: string; price: string }) => {
      const newVariant = {
        id: Date.now().toString(),
        ...variant,
      };
      setVariants([...variants, newVariant]);
    },
    [variants]
  );

  // ✅ REMOVE VARIANT
  const handleRemoveVariant = useCallback(
    (id: string) => {
      setVariants(variants.filter((v) => v.id !== id));
    },
    [variants]
  );

  // ✅ VALIDATION
  const validate = useCallback((): boolean => {
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter item name');
      return false;
    }
    if (!salePrice || parseFloat(salePrice) <= 0) {
      Alert.alert('Required', 'Please enter a valid sale price');
      return false;
    }
    return true;
  }, [name, salePrice]);

  // ✅ SAVE ITEM
  const handleSave = useCallback(() => {
    if (!validate()) return;

    // Check for duplicates
    checkDuplicateItem();

    const itemData = {
      id: editItem?.id || Date.now().toString() + Math.random().toString(36).substr(2, 9),
      name: name.trim(),
      type,
      sku: sku.trim() || undefined,
      barcode: barcode.trim() || undefined,
      category,
      brand: brand.trim() || undefined,
      unit,
      salePrice: parseFloat(salePrice) || 0,
      purchasePrice: parseFloat(purchasePrice) || 0,
      mrpPrice: parseFloat(mrpPrice) || 0,
      minSalePrice: parseFloat(minSalePrice) || 0,
      selfValuedPrice: parseFloat(selfValuedPrice) || 0,
      salesDiscount: parseFloat(salesDiscount) || 0,
      purchaseDiscount: parseFloat(purchaseDiscount) || 0,
      stock: type === 'goods' ? parseInt(stock) || 0 : 0,
      lowStockAlert: type === 'goods' ? parseInt(lowStockAlert) || 0 : 0,
      gstRate,
      hsn: hsn.trim() || undefined,
      sac: type === 'service' ? hsn.trim() || undefined : undefined,
      taxInclusive,
      description: description.trim() || undefined,
      location: location.trim() || undefined,
      // ✅ NEW FEATURES
      image: itemImage || undefined,
      batchNumber: batchNumber.trim() || undefined,
      serialNumber: serialNumber.trim() || undefined,
      tags,
      variants,
      conversionUnit: conversionUnit || undefined,
      conversionFactor: parseFloat(conversionFactor) || undefined,
      profitMargin: profitMargin(),
      isActive: editItem?.isActive ?? true,
      isFavorite: editItem?.isFavorite ?? false,
      stockMovements: editItem?.stockMovements || [],
      createdAt: editItem?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (isEditMode) {
      ItemStore.update(itemData.id, itemData as any);
      Vibration.vibrate(50);
      Alert.alert('Success', `${name} has been updated successfully!`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } else {
      ItemStore.add(itemData as any);
      Vibration.vibrate(50);
      Alert.alert('Success', `${name} has been added successfully!`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    }
  }, [
    name, type, sku, barcode, category, brand, unit,
    salePrice, purchasePrice, mrpPrice, minSalePrice,
    selfValuedPrice, salesDiscount, purchaseDiscount,
    stock, lowStockAlert, gstRate, hsn, taxInclusive,
    description, location, itemImage, batchNumber,
    serialNumber, tags, variants, conversionUnit,
    conversionFactor, editItem, isEditMode, validate,
    checkDuplicateItem, profitMargin, navigation,
  ]);

  // ✅ RENDER
  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={P.surface} />

      {/* Header */}
      <View style={[s.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={s.headerBtn}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={20} color={P.text} />
        </TouchableOpacity>
        <View style={s.headerCenter}>
          <Feather
            name={isEditMode ? 'edit-2' : 'plus-circle'}
            size={18}
            color={P.primary}
            style={{ marginRight: 8 }}
          />
          <Text style={s.headerTitle}>
            {isEditMode ? 'Edit Item' : 'Add New Item'}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => (navigation as any).navigate('Main', { screen: 'Stock' })}
          style={s.viewAllBtn}
          activeOpacity={0.7}
        >
          <Feather name="list" size={18} color={P.primary} />
        </TouchableOpacity>
      </View>

      {/* Content */}
      <KeyboardAvoidingView
        style={s.flex1}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.View
          style={[
            s.flex1,
            {
              opacity: contentAnim,
              transform: [{
                translateX: contentAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20, 0],
                }),
              }],
            },
          ]}
        >
          <ScrollView
            style={s.flex1}
            contentContainerStyle={s.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Type Selector */}
            <View style={s.section}>
              <Text style={s.sectionTitle}>Item Type</Text>
              <View style={s.typeRow}>
                <TouchableOpacity
                  style={[s.typeBtn, type === 'goods' && s.typeBtnActive]}
                  onPress={() => !isEditMode && setType('goods')}
                  disabled={isEditMode}
                  activeOpacity={0.7}
                >
                  <LinearGradient
                    colors={type === 'goods' ? P.primaryGrad : [P.bgAlt, P.bgAlt]}
                    style={s.typeIcon}
                  >
                    <Feather
                      name="box"
                      size={20}
                      color={type === 'goods' ? '#fff' : P.textMuted}
                    />
                  </LinearGradient>
                  <Text style={[s.typeText, type === 'goods' && { color: P.primary, fontWeight: '700' }]}>
                    Goods
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[s.typeBtn, type === 'service' && s.typeBtnActiveService]}
                  onPress={() => !isEditMode && setType('service')}
                  disabled={isEditMode}
                  activeOpacity={0.7}
                >
                  <LinearGradient
                    colors={type === 'service' ? P.purpleGrad : [P.bgAlt, P.bgAlt]}
                    style={s.typeIcon}
                  >
                    <Feather
                      name="briefcase"
                      size={20}
                      color={type === 'service' ? '#fff' : P.textMuted}
                    />
                  </LinearGradient>
                  <Text style={[s.typeText, type === 'service' && { color: P.purple, fontWeight: '700' }]}>
                    Service
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* ✅ IMAGE UPLOAD */}
            <View style={s.section}>
              <Text style={s.sectionTitle}>Item Image</Text>
              <TouchableOpacity style={s.imageUpload} onPress={handleImagePick}>
                {itemImage ? (
                  <Image source={{ uri: itemImage }} style={s.itemImage} />
                ) : (
                  <View style={s.imageUploadPlaceholder}>
                    <Feather name="camera" size={32} color={P.textMuted} />
                    <Text style={s.imageUploadText}>Tap to upload image</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* Basic Info */}
            <View style={s.section}>
              <Text style={s.sectionTitle}>Basic Information</Text>
              <InputField
                label="Item Name"
                value={name}
                onChangeText={setName}
                placeholder="Enter item name"
                icon="package"
                required
              />
              <InputField
                label="SKU Code"
                value={sku}
                onChangeText={setSku}
                placeholder="e.g. SKU-001"
                icon="hash"
              />
              
              {/* ✅ BARCODE SCANNER */}
              {type === 'goods' && (
                <InputField
                  label="Barcode"
                  value={barcode}
                  onChangeText={setBarcode}
                  placeholder="Scan or enter barcode"
                  icon="maximize"
                  rightButton={
                    <TouchableOpacity
                      onPress={handleBarcodeScanner}
                      style={s.scanButton}
                      disabled={scanningBarcode}
                    >
                      {scanningBarcode ? (
                        <ActivityIndicator size="small" color={P.primary} />
                      ) : (
                        <MaterialCommunityIcons
                          name="barcode-scan"
                          size={20}
                          color={P.primary}
                        />
                      )}
                    </TouchableOpacity>
                  }
                />
              )}

              <PickerButton
                label="Category"
                value={category}
                onPress={() => setShowCategoryPicker(true)}
                icon="folder"
              />
              <InputField
                label="Brand"
                value={brand}
                onChangeText={setBrand}
                placeholder="Brand name"
                icon="award"
              />
              <PickerButton
                label="Unit"
                value={unit}
                onPress={() => setShowUnitPicker(true)}
                icon="layers"
              />
            </View>

            {/* ✅ UNIT CONVERSION */}
            <View style={s.section}>
              <Text style={s.sectionTitle}>Unit Conversion</Text>
              <Text style={s.sectionSubtitle}>
                Define alternate unit for this item
              </Text>
              <View style={s.row}>
                <View style={s.col}>
                  <InputField
                    label="Alternate Unit"
                    value={conversionUnit}
                    onChangeText={setConversionUnit}
                    placeholder="e.g., Carton"
                    icon="layers"
                  />
                </View>
                <View style={s.col}>
                  <InputField
                    label="Conversion Factor"
                    value={conversionFactor}
                    onChangeText={setConversionFactor}
                    placeholder="e.g., 12"
                    keyboardType="numeric"
                    icon="repeat"
                  />
                </View>
              </View>
              {conversionUnit && conversionFactor && (
                <View style={s.conversionInfo}>
                  <Ionicons name="information-circle" size={16} color={P.info} />
                  <Text style={s.conversionInfoText}>
                    1 {conversionUnit} = {conversionFactor} {unit}
                  </Text>
                </View>
              )}
            </View>

            {/* Pricing */}
            <View style={s.section}>
              <Text style={s.sectionTitle}>Pricing</Text>
              <InputField
                label="Sale Price"
                value={salePrice}
                onChangeText={setSalePrice}
                placeholder="0.00"
                keyboardType="numeric"
                icon="dollar-sign"
                required
              />
              <InputField
                label="Purchase Price"
                value={purchasePrice}
                onChangeText={setPurchasePrice}
                placeholder="0.00"
                keyboardType="numeric"
                icon="shopping-cart"
              />

              {/* ✅ PROFIT MARGIN AUTO CALCULATION */}
              {salePrice && purchasePrice && (
                <View style={s.profitMarginCard}>
                  <Ionicons name="trending-up" size={20} color={P.success} />
                  <Text style={s.profitMarginText}>
                    Profit Margin: <Text style={s.profitMarginValue}>{profitMargin()}%</Text>
                  </Text>
                </View>
              )}

              <InputField
                label="MRP"
                value={mrpPrice}
                onChangeText={setMrpPrice}
                placeholder="0.00"
                keyboardType="numeric"
                icon="tag"
              />
              <InputField
                label="Min Sale Price"
                value={minSalePrice}
                onChangeText={setMinSalePrice}
                placeholder="0.00"
                keyboardType="numeric"
                icon="trending-down"
              />
            </View>

            {/* ✅ BATCH/SERIAL NUMBER */}
            {type === 'goods' && (
              <View style={s.section}>
                <Text style={s.sectionTitle}>Tracking</Text>
                <InputField
                  label="Batch Number"
                  value={batchNumber}
                  onChangeText={setBatchNumber}
                  placeholder="Enter batch number"
                  icon="layers"
                />
                <InputField
                  label="Serial Number"
                  value={serialNumber}
                  onChangeText={setSerialNumber}
                  placeholder="Enter serial number"
                  icon="hash"
                />
              </View>
            )}

            {/* Stock */}
            {type === 'goods' && (
              <View style={s.section}>
                <Text style={s.sectionTitle}>Stock Details</Text>
                <InputField
                  label="Current Stock"
                  value={stock}
                  onChangeText={setStock}
                  placeholder="0"
                  keyboardType="numeric"
                  icon="archive"
                />
                <InputField
                  label="Low Stock Alert"
                  value={lowStockAlert}
                  onChangeText={setLowStockAlert}
                  placeholder="0"
                  keyboardType="numeric"
                  icon="alert-triangle"
                />
              </View>
            )}

            {/* ✅ HSN/SAC WITH AUTO GST */}
            <View style={s.section}>
              <Text style={s.sectionTitle}>Tax & GST</Text>
              <InputField
                label={type === 'service' ? 'SAC Code' : 'HSN Code'}
                value={hsn}
                onChangeText={setHsn}
                placeholder={type === 'service' ? '998311' : '8471'}
                keyboardType="numeric"
                icon="file-text"
                rightButton={
                  <TouchableOpacity
                    onPress={() => setShowHSNSearch(true)}
                    style={s.searchButton}
                  >
                    <Feather name="search" size={18} color={P.primary} />
                  </TouchableOpacity>
                }
              />
              <PickerButton
                label="GST Rate"
                value={`${gstRate}%`}
                onPress={() => setShowGstPicker(true)}
                icon="percent"
                badge={hsn ? 'Auto-filled' : undefined}
              />
              <TouchableOpacity
                style={s.switchRow}
                onPress={() => setTaxInclusive(!taxInclusive)}
                activeOpacity={0.7}
              >
                <View style={s.flex1}>
                  <Text style={s.fieldLabel}>Tax Inclusive</Text>
                  <Text style={s.switchHint}>Sale price includes GST</Text>
                </View>
                <View style={[s.toggle, taxInclusive && s.toggleOn]}>
                  <View style={[s.toggleDot, taxInclusive && s.toggleDotOn]} />
                </View>
              </TouchableOpacity>
            </View>

            {/* ✅ ITEM VARIANTS */}
            <View style={s.section}>
              <View style={s.sectionHeaderRow}>
                <Text style={s.sectionTitle}>Item Variants</Text>
                <TouchableOpacity
                  onPress={() => setShowVariantsModal(true)}
                  style={s.addVariantHeaderBtn}
                >
                  <Feather name="plus" size={16} color={P.primary} />
                  <Text style={s.addVariantHeaderText}>Add Variant</Text>
                </TouchableOpacity>
              </View>
              {variants.length > 0 ? (
                <View style={s.variantsPreview}>
                  {variants.map((variant) => (
                    <View key={variant.id} style={s.variantChip}>
                      <Text style={s.variantChipText}>
                        {variant.name}: {variant.value}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={s.noVariantsText}>
                  No variants added. Tap "Add Variant" to add size, color, etc.
                </Text>
              )}
            </View>

            {/* Additional */}
            <View style={s.section}>
              <Text style={s.sectionTitle}>Additional Details</Text>
              <InputField
                label="Location"
                value={location}
                onChangeText={setLocation}
                placeholder="Warehouse, shelf, etc."
                icon="map-pin"
              />
              <InputField
                label="Description"
                value={description}
                onChangeText={setDescription}
                placeholder="Item description..."
                icon="align-left"
                multiline
              />
            </View>

            <View style={{ height: 120 }} />
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>

      {/* Bottom Bar */}
      <View style={[s.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity
          style={s.viewAllStockBtn}
          onPress={() => (navigation as any).navigate('Main', { screen: 'Stock' })}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons
            name="clipboard-list-outline"
            size={18}
            color={P.info}
          />
          <Text style={s.viewAllStockText}>View Stock</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={s.saveBtnWrap}
          onPress={handleSave}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={type === 'service' ? P.purpleGrad : P.primaryGrad}
            style={s.saveBtn}
          >
            <Feather name={isEditMode ? 'check' : 'save'} size={18} color="#fff" />
            <Text style={s.saveText}>
              {isEditMode ? 'Update Item' : 'Save Item'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* ✅ MODALS */}
      <PickerModal
        visible={showCategoryPicker}
        onClose={() => setShowCategoryPicker(false)}
        title="Select Category"
        options={CATEGORIES}
        selected={category}
        onSelect={setCategory}
      />

      <PickerModal
        visible={showUnitPicker}
        onClose={() => setShowUnitPicker(false)}
        title="Select Unit"
        options={units}
        selected={unit}
        onSelect={setUnit}
      />

      <PickerModal
        visible={showGstPicker}
        onClose={() => setShowGstPicker(false)}
        title="Select GST Rate"
        options={GST_RATES}
        selected={gstRate}
        onSelect={setGstRate}
      />

      <HSNSearchModal
        visible={showHSNSearch}
        onClose={() => setShowHSNSearch(false)}
        type={type}
        onSelect={handleHSNSelect}
      />

      <ItemVariantsModal
        visible={showVariantsModal}
        onClose={() => setShowVariantsModal(false)}
        variants={variants}
        onAdd={handleAddVariant}
        onRemove={handleRemoveVariant}
      />
    </View>
  );
}

// ═══════════════════════════════════════════════════════════
// STYLES (Continue from existing + new styles)
// ═══════════════════════════════════════════════════════════
const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: P.bg,
  },
  flex1: { flex: 1 },

  // ... (keep all existing styles)

  // ✅ NEW STYLES FOR FEATURES

  // Image Upload
  imageUpload: {
    width: '100%',
    height: 200,
    borderRadius: 16,
    backgroundColor: P.bg,
    borderWidth: 2,
    borderColor: P.border,
    borderStyle: 'dashed',
    overflow: 'hidden',
  },
  itemImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  imageUploadPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageUploadText: {
    fontSize: 14,
    color: P.textMuted,
    marginTop: 12,
  },

  // Scan/Search Buttons
  scanButton: {
    padding: 8,
    marginRight: -8,
  },
  searchButton: {
    padding: 8,
    marginRight: -8,
  },

  // HSN Search
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: P.bg,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    marginHorizontal: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: P.border,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: P.text,
  },
  hsnItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: P.borderSoft,
  },
  hsnItemLeft: {
    flex: 1,
  },
  hsnCode: {
    fontSize: 15,
    fontWeight: '700',
    color: P.text,
    marginBottom: 4,
  },
  hsnDesc: {
    fontSize: 13,
    color: P.textSec,
  },
  gstBadge: {
    backgroundColor: P.successLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  gstBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: P.success,
  },

  // Profit Margin
  profitMarginCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: P.successLight,
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
    gap: 8,
  },
  profitMarginText: {
    fontSize: 14,
    color: P.success,
    fontWeight: '500',
  },
  profitMarginValue: {
    fontSize: 16,
    fontWeight: '700',
    color: P.success,
  },

  // Conversion Info
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  col: {
    flex: 1,
  },
  conversionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: P.infoLight,
    padding: 10,
    borderRadius: 8,
    gap: 8,
  },
  conversionInfoText: {
    fontSize: 13,
    color: P.info,
    fontWeight: '500',
  },

  // Variants
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  addVariantHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: P.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  addVariantHeaderText: {
    fontSize: 12,
    fontWeight: '600',
    color: P.primary,
  },
  variantsPreview: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  variantChip: {
    backgroundColor: P.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  variantChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: P.primary,
  },
  noVariantsText: {
    fontSize: 13,
    color: P.textMuted,
    fontStyle: 'italic',
  },

  // Variant Form
  variantForm: {
    marginBottom: 20,
  },
  variantInput: {
    backgroundColor: P.bg,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: P.text,
    borderWidth: 1,
    borderColor: P.border,
    marginBottom: 10,
  },
  addVariantBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: P.primary,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  addVariantText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFF',
  },
  variantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: P.bg,
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
  },
  variantItemContent: {
    flex: 1,
  },
  variantItemName: {
    fontSize: 13,
    fontWeight: '700',
    color: P.text,
  },
  variantItemValue: {
    fontSize: 12,
    color: P.textSec,
  },
  variantItemPrice: {
    fontSize: 12,
    color: P.success,
    fontWeight: '600',
  },
  removeVariantBtn: {
    padding: 8,
  },

  // Badge
  badgeContainer: {
    backgroundColor: P.successLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: P.success,
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
    color: P.textMuted,
    marginTop: 12,
  },

  // ... (continue with existing styles from your original code)
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: P.surface,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: P.borderSoft,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: P.bgAlt,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: P.text,
  },
  viewAllBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: P.infoLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
  },
  section: {
    backgroundColor: P.surface,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: P.borderSoft,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: P.text,
    marginBottom: 16,
    letterSpacing: -0.2,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: P.textSec,
    marginTop: -12,
    marginBottom: 12,
  },
  fieldWrap: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: P.textSec,
    marginBottom: 8,
  },
  fieldInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: P.bg,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 50,
    borderWidth: 1.5,
    borderColor: P.border,
  },
  fieldText: {
    flex: 1,
    fontSize: 14,
    color: P.text,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    backgroundColor: P.bg,
    borderWidth: 2,
    borderColor: P.border,
    gap: 12,
  },
  typeBtnActive: {
    borderColor: P.primary,
    backgroundColor: P.primaryLight,
  },
  typeBtnActiveService: {
    borderColor: P.purple,
    backgroundColor: '#F5F3FF',
  },
  typeIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  typeText: {
    fontSize: 15,
    fontWeight: '600',
    color: P.textSec,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  switchHint: {
    fontSize: 12,
    color: P.textMuted,
  },
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: P.border,
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  toggleOn: {
    backgroundColor: P.primary,
  },
  toggleDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleDotOn: {
    alignSelf: 'flex-end',
  },
  bottomBar: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 14,
    backgroundColor: P.surface,
    borderTopWidth: 1,
    borderTopColor: P.borderSoft,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 8,
  },
  viewAllStockBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: P.infoLight,
    borderWidth: 1,
    borderColor: P.info + '30',
    gap: 6,
  },
  viewAllStockText: {
    fontSize: 14,
    fontWeight: '600',
    color: P.info,
  },
  saveBtnWrap: {
    flex: 2,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  saveText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  modalBg: {
    ...StyleSheet.absoluteFillObject,
  },
  modalSheet: {
    backgroundColor: P.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
    maxHeight: '60%',
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: P.border,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: P.text,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  modalOpt: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  modalOptActive: {
    backgroundColor: P.primaryLight,
  },
  modalOptText: {
    fontSize: 15,
    fontWeight: '500',
    color: P.text,
  },
});