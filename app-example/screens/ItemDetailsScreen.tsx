// ─── screens/ItemDetailsScreen.tsx ──────────────────────────────────
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, StyleSheet, ScrollView, TouchableOpacity, Text,
  StatusBar, Animated, Dimensions, Platform, Alert,
  Vibration, Share,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { ItemStore, ItemData, StockMovement } from '../screens/stores/itemStore';

const { width: SW } = Dimensions.get('window');

// ─── Design Tokens ──────────────────────────────────────────────────
const C = {
  primary:'#4F46E5', primarySoft:'#818CF8', primaryLight:'#EEF2FF',
  primaryGrad:['#4F46E5','#7C3AED'] as const,
  success:'#059669', successLight:'#ECFDF5', successGrad:['#059669','#10B981'] as const,
  warning:'#D97706', warningLight:'#FFFBEB', warningGrad:['#D97706','#F59E0B'] as const,
  danger:'#DC2626', dangerLight:'#FEF2F2', dangerGrad:['#DC2626','#EF4444'] as const,
  info:'#0284C7', infoLight:'#E0F2FE',
  purple:'#7C3AED', purpleLight:'#F3E8FF', purpleGrad:['#7C3AED','#A78BFA'] as const,
  pink:'#EC4899',
  bg:'#F8FAFC', bgAlt:'#F1F5F9', surface:'#FFFFFF',
  text:'#0F172A', textSec:'#475569', textMuted:'#94A3B8', textLight:'#CBD5E1',
  border:'#E2E8F0', borderSoft:'#F1F5F9', divider:'#F1F5F9',
};
const R = { sm:8, md:12, lg:16, xl:20, xxl:24 };

// ─── Helpers ────────────────────────────────────────────────────────
const fmt = (n:number) => `₹${n.toLocaleString('en-IN',{minimumFractionDigits:0,maximumFractionDigits:2})}`;
const fmtCompact = (n:number) => {
  if(n>=10000000) return `₹${(n/10000000).toFixed(1)}Cr`;
  if(n>=100000) return `₹${(n/100000).toFixed(1)}L`;
  if(n>=1000) return `₹${(n/1000).toFixed(1)}K`;
  return fmt(n);
};
const fmtDate = (d:string) => { try{return new Date(d).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});}catch{return d;} };
const isValidHSN = (c:string) => /^\d{4}(\d{2})?(\d{2})?$/.test((c||'').trim());
const isValidSAC = (c:string) => /^\d{6,8}$/.test((c||'').trim());

// ═══════════════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════════════

const AnimCounter: React.FC<{value:number;style?:any;prefix?:string}> = ({value,style,prefix=''}) => {
  const a = useRef(new Animated.Value(0)).current;
  const [d,setD] = useState(0);
  useEffect(()=>{a.setValue(0);Animated.timing(a,{toValue:value,duration:1200,useNativeDriver:false}).start();const l=a.addListener(({value:v})=>setD(Math.round(v)));return()=>a.removeListener(l);},[value]);
  return <Text style={style}>{prefix}{d.toLocaleString('en-IN')}</Text>;
};

const PulseDot: React.FC<{color:string}> = ({color}) => {
  const a = useRef(new Animated.Value(1)).current;
  useEffect(()=>{Animated.loop(Animated.sequence([Animated.timing(a,{toValue:1.6,duration:800,useNativeDriver:true}),Animated.timing(a,{toValue:1,duration:800,useNativeDriver:true})])).start();},[]);
  return <View style={{width:10,height:10}}><Animated.View style={{position:'absolute',width:10,height:10,borderRadius:5,backgroundColor:color,opacity:0.3,transform:[{scale:a}]}}/><View style={{position:'absolute',top:2,left:2,width:6,height:6,borderRadius:3,backgroundColor:color}}/></View>;
};

// Stock Gauge
const StockGauge: React.FC<{current:number;threshold:number;opening:number;unit:string}> = ({current,threshold,opening,unit}) => {
  const fillAnim = useRef(new Animated.Value(0)).current;
  const maxRef = Math.max(opening,current,threshold)*1.2||100;
  const pct = Math.min(100,(current/maxRef)*100);
  const thresholdPct = Math.min(100,(threshold/maxRef)*100);
  useEffect(()=>{Animated.timing(fillAnim,{toValue:pct,duration:1000,useNativeDriver:false}).start();},[pct]);
  const fillWidth = fillAnim.interpolate({inputRange:[0,100],outputRange:['0%','100%']});
  const barColor = current===0?C.dangerGrad:current<=threshold?C.warningGrad:C.successGrad;
  return (
    <View style={{marginTop:16}}>
      <View style={{flexDirection:'row',justifyContent:'space-between',marginBottom:8}}>
        <Text style={{fontSize:12,fontWeight:'600',color:C.textSec,textTransform:'uppercase',letterSpacing:0.5}}>Stock Level</Text>
        <Text style={{fontSize:12,fontWeight:'700',color:C.text}}>{Math.round(pct)}%</Text>
      </View>
      <View style={{height:8,borderRadius:4,backgroundColor:C.borderSoft,overflow:'visible',position:'relative'}}>
        <Animated.View style={{height:'100%',borderRadius:4,overflow:'hidden',width:fillWidth}}>
          <LinearGradient colors={[...barColor]} style={{flex:1,borderRadius:4}} start={{x:0,y:0}} end={{x:1,y:0}}/>
        </Animated.View>
        {threshold>0&&<View style={{position:'absolute',top:-4,left:`${thresholdPct}%`,width:2,height:16,backgroundColor:C.warning}}><View style={{position:'absolute',top:-2,left:-3,width:8,height:8,borderRadius:4,backgroundColor:C.warning,borderWidth:2,borderColor:C.surface}}/></View>}
      </View>
      <View style={{flexDirection:'row',gap:16,marginTop:8}}>
        <View style={{flexDirection:'row',alignItems:'center',gap:5}}><View style={{width:6,height:6,borderRadius:3,backgroundColor:C.success}}/><Text style={{fontSize:11,color:C.textMuted}}>Current: {current} {unit}</Text></View>
        {threshold>0&&<View style={{flexDirection:'row',alignItems:'center',gap:5}}><View style={{width:6,height:6,borderRadius:3,backgroundColor:C.warning}}/><Text style={{fontSize:11,color:C.textMuted}}>Alert: {threshold} {unit}</Text></View>}
      </View>
    </View>
  );
};

// Info Row
const InfoRow: React.FC<{icon:string;lib?:'ion'|'feather'|'mci';label:string;value:string|number;valueColor?:string;badge?:{label:string;color:string;bg:string}|null;mono?:boolean}> = ({icon,lib='ion',label,value,valueColor,badge,mono}) => (
  <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingVertical:13,borderBottomWidth:1,borderBottomColor:C.borderSoft}}>
    <View style={{flexDirection:'row',alignItems:'center',flex:1}}>
      <View style={{width:28,height:28,borderRadius:8,backgroundColor:C.bgAlt,justifyContent:'center',alignItems:'center',marginRight:10}}>
        {lib==='ion'&&<Ionicons name={icon as any} size={15} color={C.textMuted}/>}
        {lib==='feather'&&<Feather name={icon as any} size={14} color={C.textMuted}/>}
        {lib==='mci'&&<MaterialCommunityIcons name={icon as any} size={15} color={C.textMuted}/>}
      </View>
      <Text style={{fontSize:14,color:C.textSec}}>{label}</Text>
    </View>
    <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
      <Text style={[{fontSize:14,fontWeight:'600',color:C.text},valueColor?{color:valueColor}:undefined,mono?{fontFamily:Platform.OS==='ios'?'Menlo':'monospace'}:undefined]}>{value}</Text>
      {badge&&<View style={{paddingHorizontal:8,paddingVertical:3,borderRadius:8,backgroundColor:badge.bg}}><Text style={{fontSize:10,fontWeight:'700',color:badge.color}}>{badge.label}</Text></View>}
    </View>
  </View>
);

// Expandable Section
const Section: React.FC<{icon:React.ReactNode;title:string;subtitle?:string;children:React.ReactNode;defaultOpen?:boolean;accentColor?:string}> = ({icon,title,subtitle,children,defaultOpen=true,accentColor=C.primary}) => {
  const [open,setOpen] = useState(defaultOpen);
  const rot = useRef(new Animated.Value(defaultOpen?1:0)).current;
  const toggle = () => { const next=!open; setOpen(next); Animated.timing(rot,{toValue:next?1:0,duration:300,useNativeDriver:true}).start(); };
  const rotate = rot.interpolate({inputRange:[0,1],outputRange:['0deg','180deg']});
  return (
    <View style={{backgroundColor:C.surface,borderRadius:R.xl,marginBottom:12,overflow:'hidden',borderWidth:1,borderColor:C.borderSoft}}>
      <TouchableOpacity style={{flexDirection:'row',alignItems:'center',padding:16,gap:12}} onPress={toggle} activeOpacity={0.7}>
        <View style={{width:36,height:36,borderRadius:10,backgroundColor:accentColor+'15',justifyContent:'center',alignItems:'center'}}>{icon}</View>
        <View style={{flex:1}}><Text style={{fontSize:15,fontWeight:'700',color:C.text}}>{title}</Text>{subtitle&&<Text style={{fontSize:11,color:C.textMuted,marginTop:1}}>{subtitle}</Text>}</View>
        <Animated.View style={{transform:[{rotate}]}}><Feather name="chevron-down" size={18} color={C.textMuted}/></Animated.View>
      </TouchableOpacity>
      {open && <View style={{paddingHorizontal:16,paddingBottom:16}}>{children}</View>}
    </View>
  );
};

// Movement Card
const MovementCard: React.FC<{m:StockMovement;unit:string;index:number}> = ({m,unit,index}) => {
  const isIn = m.type==='in';
  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(20)).current;
  useEffect(()=>{Animated.parallel([Animated.timing(fade,{toValue:1,duration:350,delay:index*60,useNativeDriver:true}),Animated.timing(slide,{toValue:0,duration:400,delay:index*60,useNativeDriver:true})]).start();},[]);
  return (
    <Animated.View style={{opacity:fade,transform:[{translateY:slide}]}}>
      <View style={{flexDirection:'row',marginBottom:4,paddingVertical:8}}>
        <View style={{width:24,alignItems:'center',paddingTop:4}}>
          <View style={{width:10,height:10,borderRadius:5,backgroundColor:isIn?C.success:C.danger,borderWidth:2,borderColor:C.surface,zIndex:2}}/>
          <View style={{width:2,flex:1,backgroundColor:C.borderSoft,marginTop:-2}}/>
        </View>
        <View style={{flex:1,backgroundColor:C.bgAlt,borderRadius:R.md,padding:12,marginLeft:8,borderWidth:1,borderColor:C.borderSoft}}>
          <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:6}}>
            <View style={{flexDirection:'row',alignItems:'center',paddingHorizontal:8,paddingVertical:3,borderRadius:8,gap:4,backgroundColor:isIn?C.successLight:C.dangerLight}}>
              <Feather name={isIn?'arrow-down-left':'arrow-up-right'} size={12} color={isIn?C.success:C.danger}/><Text style={{fontSize:11,fontWeight:'600',color:isIn?C.success:C.danger}}>{isIn?'Stock In':'Stock Out'}</Text>
            </View>
            <Text style={{fontSize:11,color:C.textMuted}}>{fmtDate(m.date)}</Text>
          </View>
          <Text style={{fontSize:14,fontWeight:'600',color:C.text,marginBottom:4}}>{m.reason}</Text>
          {m.reference&&<View style={{flexDirection:'row',alignItems:'center',gap:5,marginTop:2}}><Feather name="file-text" size={12} color={C.textMuted}/><Text style={{fontSize:12,color:C.primary,fontWeight:'500'}}>{m.reference}</Text></View>}
          {m.remarks&&<Text style={{fontSize:12,color:C.textMuted,fontStyle:'italic',marginTop:4}}>"{m.remarks}"</Text>}
          {m.user&&<View style={{flexDirection:'row',alignItems:'center',gap:4,marginTop:6}}><Feather name="user" size={11} color={C.textMuted}/><Text style={{fontSize:11,color:C.textMuted}}>{m.user}</Text></View>}
        </View>
        <View style={{alignItems:'flex-end',justifyContent:'center',paddingLeft:12,minWidth:60}}>
          <Text style={{fontSize:22,fontWeight:'800',color:isIn?C.success:C.danger}}>{isIn?'+':'-'}{m.quantity}</Text>
          <Text style={{fontSize:10,color:C.textMuted,marginTop:1}}>{unit}</Text>
        </View>
      </View>
    </Animated.View>
  );
};

// Price Bar
const PriceBar: React.FC<{label:string;value:number;max:number;color:string;gradient:readonly[string,string]}> = ({label,value,max,gradient,color}) => {
  const w = useRef(new Animated.Value(0)).current;
  const pct = max>0?Math.min(100,(value/max)*100):0;
  useEffect(()=>{Animated.timing(w,{toValue:pct,duration:800,useNativeDriver:false}).start();},[pct]);
  const width = w.interpolate({inputRange:[0,100],outputRange:['0%','100%']});
  return (
    <View style={{marginBottom:14}}>
      <View style={{flexDirection:'row',justifyContent:'space-between',marginBottom:5}}><Text style={{fontSize:12,color:C.textSec}}>{label}</Text><Text style={{fontSize:13,fontWeight:'700',color}}>{fmt(value)}</Text></View>
      <View style={{height:6,borderRadius:3,backgroundColor:C.borderSoft,overflow:'hidden'}}><Animated.View style={{height:'100%',borderRadius:3,overflow:'hidden',width}}><LinearGradient colors={[...gradient]} style={{flex:1}} start={{x:0,y:0}} end={{x:1,y:0}}/></Animated.View></View>
    </View>
  );
};

// ═══════════════════════════════════════════════════════════════════
// MAIN SCREEN
// ═══════════════════════════════════════════════════════════════════
export default function ItemDetailsScreen() {
  const navigation = useNavigation();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<'details'|'history'>('details');
  const [item, setItem] = useState<ItemData|null>(null);
  const [loading, setLoading] = useState(true);
  const [isFav, setIsFav] = useState(false);
  const headerFade = useRef(new Animated.Value(0)).current;

  const itemId = route.params?.itemId;

  // ── Load item from shared store ─────────────────────────────────
  useEffect(() => {
    if (itemId) {
      const found = ItemStore.getById(itemId);
      if (found) {
        setItem(found);
        setIsFav(found.isFavorite || false);
      }
    }
    setLoading(false);
    Animated.timing(headerFade,{toValue:1,duration:500,useNativeDriver:true}).start();
  }, [itemId]);

  // Re-fetch when screen is focused (after edit etc.)
  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      if (itemId) {
        const found = ItemStore.getById(itemId);
        if (found) {
          setItem(found);
          setIsFav(found.isFavorite || false);
        }
      }
    });
    return unsub;
  }, [navigation, itemId]);

  const handleShare = async () => {
    if (!item) return;
    try {
      await Share.share({ message: `${item.name}\nSKU: ${item.sku}\nPrice: ${fmt(item.salePrice)}\nStock: ${item.stock} ${item.unit}` });
    } catch {}
  };

  const handleDelete = () => {
    Alert.alert('Delete Item', `Delete "${item?.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => {
        if (item) ItemStore.remove(item.id);
        Vibration.vibrate(80);
        navigation.goBack();
      }},
    ]);
  };

  const toggleFav = () => {
    if (item) {
      ItemStore.toggleFavorite(item.id);
      setIsFav(!isFav);
      Vibration.vibrate(20);
    }
  };

  // ── Loading / Error ─────────────────────────────────────────────
  if (loading) {
    return <View style={[s.container,{justifyContent:'center',alignItems:'center'}]}><Text style={{color:C.textMuted}}>Loading...</Text></View>;
  }

  if (!item) {
    return (
      <View style={[s.container,{justifyContent:'center',alignItems:'center',padding:40}]}>
        <View style={{width:80,height:80,borderRadius:24,backgroundColor:C.bgAlt,justifyContent:'center',alignItems:'center',marginBottom:20}}>
          <MaterialCommunityIcons name="package-variant-closed-remove" size={40} color={C.textMuted}/>
        </View>
        <Text style={{fontSize:18,fontWeight:'700',color:C.text,marginBottom:6}}>Item Not Found</Text>
        <Text style={{fontSize:14,color:C.textMuted,textAlign:'center',marginBottom:24}}>This item may have been deleted or doesn't exist.</Text>
        <TouchableOpacity onPress={()=>navigation.goBack()} activeOpacity={0.85}>
          <LinearGradient colors={[...C.primaryGrad]} style={{paddingHorizontal:28,paddingVertical:14,borderRadius:R.md}} start={{x:0,y:0}} end={{x:1,y:0}}>
            <Text style={{color:'#fff',fontWeight:'600',fontSize:15}}>Go Back</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Derived values ──────────────────────────────────────────────
  const status = (() => {
    if (item.type==='service') return {color:C.purple,bg:C.purpleLight,label:'Service',icon:'briefcase'};
    if (item.stock===0) return {color:C.danger,bg:C.dangerLight,label:'Out of Stock',icon:'alert-circle'};
    if (item.lowStockAlert&&item.stock<=item.lowStockAlert) return {color:C.warning,bg:C.warningLight,label:'Low Stock',icon:'alert-triangle'};
    return {color:C.success,bg:C.successLight,label:'In Stock',icon:'check-circle'};
  })();

  const stockValue = item.stock * item.salePrice;
  const costValue = item.stock * item.purchasePrice;
  const profit = stockValue - costValue;
  const margin = item.purchasePrice>0 ? ((item.salePrice-item.purchasePrice)/item.purchasePrice*100).toFixed(1) : '0';
  const effectivePrice = Math.max(0, item.salePrice-(item.discount||0));
  const codeLabel = item.type==='service' ? 'SAC Code' : 'HSN Code';
  const codeValue = item.type==='service' ? (item.sac||item.hsn) : item.hsn;
  const codeValid = item.type==='service' ? isValidSAC(codeValue||'') : isValidHSN(codeValue||'');
  const initials = item.name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
  const maxPrice = Math.max(item.mrpPrice||0,item.salePrice,item.purchasePrice,item.minSalePrice||0,item.selfValuedPrice||0);
  const movements = item.stockMovements || [];
  const totalIn = movements.filter(m=>m.type==='in').reduce((s,m)=>s+m.quantity,0);
  const totalOut = movements.filter(m=>m.type==='out').reduce((s,m)=>s+m.quantity,0);

  return (
    <View style={s.container}>
      <StatusBar barStyle="dark-content" backgroundColor={C.surface}/>

      {/* Header */}
      <Animated.View style={[s.header,{paddingTop:insets.top+8,opacity:headerFade}]}>
        <TouchableOpacity onPress={()=>navigation.goBack()} style={s.headerBtn} activeOpacity={0.7}><Feather name="arrow-left" size={20} color={C.text}/></TouchableOpacity>
        <Text style={s.headerTitle} numberOfLines={1}>{item.name}</Text>
        <View style={s.headerRight}>
          <TouchableOpacity onPress={toggleFav} style={s.headerBtn} activeOpacity={0.7}><Ionicons name={isFav?'heart':'heart-outline'} size={20} color={isFav?C.pink:C.textMuted}/></TouchableOpacity>
          <TouchableOpacity onPress={handleShare} style={s.headerBtn} activeOpacity={0.7}><Feather name="share-2" size={18} color={C.textSec}/></TouchableOpacity>
          <TouchableOpacity style={s.headerBtn} activeOpacity={0.7} onPress={()=>Alert.alert('Options','',[{text:'Edit'},{text:'Duplicate'},{text:'Delete',style:'destructive',onPress:handleDelete},{text:'Cancel',style:'cancel'}])}>
            <Feather name="more-vertical" size={18} color={C.textSec}/>
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Content */}
      <ScrollView style={{flex:1}} contentContainerStyle={{paddingBottom:20}} showsVerticalScrollIndicator={false}>
        {/* Hero Card */}
        <View style={s.heroCard}>
          <LinearGradient colors={item.type==='service'?[...C.purpleGrad]:[...C.primaryGrad]} style={s.heroGrad} start={{x:0,y:0}} end={{x:1,y:1}}>
            <View style={[s.heroCircle,{top:-30,right:-30,width:120,height:120,opacity:0.08}]}/>
            <View style={[s.heroCircle,{bottom:-20,left:-20,width:80,height:80,opacity:0.06}]}/>
            <View style={s.heroTop}>
              <View style={s.heroAvatar}><Text style={s.heroAvatarText}>{initials}</Text></View>
              <View style={s.heroInfo}>
                <Text style={s.heroName}>{item.name}</Text>
                <View style={s.heroMeta}>
                  <Text style={s.heroMetaText}>{item.sku||'No SKU'}</Text>
                  {item.brand&&<><View style={s.heroDot}/><Text style={s.heroMetaText}>{item.brand}</Text></>}
                  <View style={s.heroDot}/><Text style={s.heroMetaText}>{item.category}</Text>
                </View>
              </View>
            </View>
            <View style={s.heroTagsRow}>
              <View style={[s.heroStatusBadge,{backgroundColor:'rgba(255,255,255,0.2)'}]}>
                {status.label==='Low Stock'?<PulseDot color="#fff"/>:<Feather name={status.icon as any} size={12} color="#fff"/>}
                <Text style={s.heroStatusText}>{status.label}</Text>
              </View>
              {item.taxInclusive&&<View style={[s.heroStatusBadge,{backgroundColor:'rgba(255,255,255,0.15)'}]}><Text style={s.heroStatusText}>Tax Inclusive</Text></View>}
              {item.tags?.slice(0,2).map(t=><View key={t} style={[s.heroStatusBadge,{backgroundColor:'rgba(255,255,255,0.1)'}]}><Text style={s.heroStatusText}>{t}</Text></View>)}
            </View>
          </LinearGradient>

          {/* Quick Stats */}
          <View style={s.heroStats}>
            <View style={s.heroStatItem}><Text style={s.heroStatLabel}>Sale Price</Text><Text style={s.heroStatValue}>{fmt(item.salePrice)}</Text><Text style={s.heroStatSub}>per {item.unit}</Text></View>
            <View style={s.heroStatDivider}/>
            {item.type==='goods' ? (
              <><View style={s.heroStatItem}><Text style={s.heroStatLabel}>Stock</Text><AnimCounter value={item.stock} style={[s.heroStatValue,{color:status.color}]}/><Text style={s.heroStatSub}>{item.unit}</Text></View>
              <View style={s.heroStatDivider}/>
              <View style={s.heroStatItem}><Text style={s.heroStatLabel}>Value</Text><Text style={[s.heroStatValue,{color:C.success}]}>{fmtCompact(stockValue)}</Text><Text style={s.heroStatSub}>stock value</Text></View></>
            ) : (
              <View style={s.heroStatItem}><Text style={s.heroStatLabel}>GST</Text><Text style={s.heroStatValue}>{item.gstRate}%</Text><Text style={s.heroStatSub}>{codeValue?`${codeLabel.split(' ')[0]}: ${codeValue}`:''}</Text></View>
            )}
            {item.purchasePrice>0&&<><View style={s.heroStatDivider}/><View style={s.heroStatItem}><Text style={s.heroStatLabel}>Margin</Text><Text style={[s.heroStatValue,{color:C.success}]}>{margin}%</Text><Text style={s.heroStatSub}>{fmt(item.salePrice-item.purchasePrice)}</Text></View></>}
          </View>

          {item.type==='goods'&&<View style={{paddingHorizontal:20,paddingBottom:16}}><StockGauge current={item.stock} threshold={item.lowStockAlert||0} opening={item.stock+totalOut-totalIn||item.stock} unit={item.unit}/></View>}
        </View>

        {/* Tab Switcher */}
        <View style={s.tabBar}>
          {(['details',...(item.type==='goods'?['history']:[])] as const).map(tab=>{const on=activeTab===tab;return(
            <TouchableOpacity key={tab} style={[s.tab,on&&s.tabActive]} onPress={()=>setActiveTab(tab as any)} activeOpacity={0.7}>
              <Feather name={tab==='details'?'info':'clock'} size={15} color={on?C.primary:C.textMuted}/>
              <Text style={[s.tabText,on&&s.tabTextActive]}>{tab==='details'?'Details':`History (${movements.length})`}</Text>
            </TouchableOpacity>
          );})}
        </View>

        {/* Tab: Details */}
        {activeTab==='details'&&(
          <View style={s.sections}>
            <Section icon={<Feather name="info" size={16} color={C.primary}/>} title="Basic Information" subtitle={`${item.type==='goods'?'Goods':'Service'} · ${item.category}`} accentColor={C.primary}>
              <InfoRow icon="pricetag-outline" label="Type" value={item.type==='goods'?'Goods':'Service'}/>
              <InfoRow icon="folder-outline" label="Category" value={item.category}/>
              <InfoRow icon="barcode-outline" label="SKU" value={item.sku||'—'} mono/>
              {item.barcode&&<InfoRow icon="scan-outline" label="Barcode" value={item.barcode} mono/>}
              <InfoRow icon="cube-outline" label="Unit" value={item.unit}/>
              {item.brand&&<InfoRow icon="award" lib="feather" label="Brand" value={item.brand}/>}
              {item.location&&<InfoRow icon="map-pin" lib="feather" label="Location" value={item.location}/>}
              {item.weight&&<InfoRow icon="scale" lib="mci" label="Weight" value={`${item.weight} ${item.weightUnit||'g'}`}/>}
              {item.warranty&&<InfoRow icon="shield" lib="feather" label="Warranty" value={item.warranty}/>}
              {item.batchNo&&<InfoRow icon="hash" lib="feather" label="Batch No." value={item.batchNo} mono/>}
              {item.expiryDate&&<InfoRow icon="calendar" lib="feather" label="Expiry" value={fmtDate(item.expiryDate)} valueColor={new Date(item.expiryDate)<new Date()?C.danger:undefined}/>}
              <InfoRow icon="time-outline" label="Created" value={fmtDate(item.createdAt)}/>
              {item.updatedAt&&<InfoRow icon="refresh-cw" lib="feather" label="Updated" value={fmtDate(item.updatedAt)}/>}
            </Section>

            <Section icon={<MaterialCommunityIcons name="percent" size={16} color={C.info}/>} title="Tax & GST" accentColor={C.info}>
              <InfoRow icon="receipt-outline" label={codeLabel} value={codeValue||'—'} mono badge={codeValue?(codeValid?{label:'Valid',color:C.success,bg:C.successLight}:{label:'Invalid',color:C.danger,bg:C.dangerLight}):null}/>
              <InfoRow icon="percent" lib="feather" label="GST Rate" value={`${item.gstRate}%`}/>
              <InfoRow icon="check-circle" lib="feather" label="Tax Inclusive" value={item.taxInclusive?'Yes':'No'} valueColor={item.taxInclusive?C.success:undefined}/>
              {item.salePrice>0&&(
                <View style={{backgroundColor:C.infoLight,borderRadius:R.md,padding:14,marginTop:12,borderWidth:1,borderColor:'rgba(2,132,199,0.1)'}}>
                  <Text style={{fontSize:11,fontWeight:'700',color:C.info,textTransform:'uppercase',letterSpacing:0.5,marginBottom:10}}>Tax Breakdown</Text>
                  {[{l:'Base Price',v:fmt(item.taxInclusive?item.salePrice/(1+item.gstRate/100):item.salePrice)},{l:`CGST (${item.gstRate/2}%)`,v:fmt((item.taxInclusive?item.salePrice/(1+item.gstRate/100):item.salePrice)*item.gstRate/200)},{l:`SGST (${item.gstRate/2}%)`,v:fmt((item.taxInclusive?item.salePrice/(1+item.gstRate/100):item.salePrice)*item.gstRate/200)}].map((r,i)=>
                    <View key={i} style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:4}}><Text style={{fontSize:13,color:C.textSec}}>{r.l}</Text><Text style={{fontSize:13,fontWeight:'600',color:C.text}}>{r.v}</Text></View>
                  )}
                  <View style={{height:1,backgroundColor:'rgba(2,132,199,0.15)',marginVertical:6}}/>
                  <View style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:4}}><Text style={{fontSize:13,fontWeight:'700',color:C.text}}>Total</Text><Text style={{fontSize:13,fontWeight:'800',color:C.primary}}>{fmt(item.taxInclusive?item.salePrice:item.salePrice*(1+item.gstRate/100))}</Text></View>
                </View>
              )}
            </Section>

            <Section icon={<Feather name="dollar-sign" size={16} color={C.success}/>} title="Pricing & Valuation" subtitle={item.discount?`${fmt(item.discount)} discount applied`:undefined} accentColor={C.success}>
              <View style={{marginBottom:8}}>
                <PriceBar label="MRP" value={item.mrpPrice||0} max={maxPrice} color={C.textSec} gradient={['#94A3B8','#CBD5E1']}/>
                <PriceBar label={`Sale Price (per ${item.unit})`} value={item.salePrice} max={maxPrice} color={C.primary} gradient={C.primaryGrad}/>
                {item.purchasePrice>0&&<PriceBar label="Purchase Price" value={item.purchasePrice} max={maxPrice} color={C.warning} gradient={C.warningGrad}/>}
                <PriceBar label="Min Sale Price" value={item.minSalePrice||0} max={maxPrice} color={C.info} gradient={['#0284C7','#38BDF8']}/>
              </View>
              <InfoRow icon="pricetags-outline" label="Discount" value={item.discount?fmt(item.discount):'—'} valueColor={item.discount?C.danger:undefined}/>
              <InfoRow icon="checkmark-circle-outline" label="Effective Price" value={fmt(effectivePrice)} valueColor={C.success}/>
              <InfoRow icon="calculator-outline" label="Self Valued" value={fmt(item.selfValuedPrice||0)}/>
              {item.type==='goods'&&item.purchasePrice>0&&(
                <View style={{backgroundColor:C.bgAlt,borderRadius:R.md,padding:14,marginTop:12,borderWidth:1,borderColor:C.borderSoft}}>
                  <View style={{flexDirection:'row',alignItems:'center',gap:6,marginBottom:12}}><Feather name="trending-up" size={14} color={C.success}/><Text style={{fontSize:12,fontWeight:'700',color:C.success,textTransform:'uppercase',letterSpacing:0.5}}>Profit Analysis</Text></View>
                  <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
                    {[{l:'Stock Value (Sale)',v:fmt(stockValue),c:C.text},{l:'Stock Value (Cost)',v:fmt(costValue),c:C.text},{l:'Potential Profit',v:fmt(profit),c:C.success,bg:C.successLight},{l:'Margin',v:`${margin}%`,c:C.primary,bg:C.primaryLight}].map((p,i)=>
                      <View key={i} style={{width:'47%',padding:10,...(p.bg?{backgroundColor:p.bg,borderRadius:R.sm}:{})}}><Text style={{fontSize:11,color:p.bg?p.c:C.textMuted,marginBottom:3}}>{p.l}</Text><Text style={{fontSize:15,fontWeight:p.bg?'800':'700',color:p.c}}>{p.v}</Text></View>
                    )}
                  </View>
                </View>
              )}
            </Section>

            {item.description&&(
              <Section icon={<Feather name="align-left" size={16} color={C.purple}/>} title="Description" accentColor={C.purple} defaultOpen={false}>
                <Text style={{fontSize:14,color:C.textSec,lineHeight:22}}>{item.description}</Text>
              </Section>
            )}

            {item.type==='goods'&&(
              <Section icon={<Feather name="package" size={16} color={C.warning}/>} title="Inventory Summary" accentColor={C.warning} defaultOpen={false}>
                <InfoRow icon="log-in" lib="feather" label="Total Stock In" value={`${totalIn} ${item.unit}`} valueColor={C.success}/>
                <InfoRow icon="log-out" lib="feather" label="Total Stock Out" value={`${totalOut} ${item.unit}`} valueColor={C.danger}/>
                <InfoRow icon="package" lib="feather" label="Current Stock" value={`${item.stock} ${item.unit}`} valueColor={status.color}/>
                <InfoRow icon="alert-triangle" lib="feather" label="Low Stock Alert" value={`${item.lowStockAlert||0} ${item.unit}`} valueColor={C.warning}/>
              </Section>
            )}
          </View>
        )}

        {/* Tab: History */}
        {activeTab==='history'&&(
          <View style={s.sections}>
            <View style={{flexDirection:'row',gap:10,marginBottom:16}}>
              {[{l:'Total In',v:`+${totalIn} ${item.unit}`,c:C.success,bc:C.success},{l:'Total Out',v:`-${totalOut} ${item.unit}`,c:C.danger,bc:C.danger}].map((s,i)=>
                <View key={i} style={{flex:1,flexDirection:'row',alignItems:'center',gap:10,backgroundColor:C.surface,borderRadius:R.md,padding:14,borderWidth:1,borderColor:C.borderSoft,borderLeftWidth:3,borderLeftColor:s.bc}}>
                  <Feather name={i===0?'arrow-down-left':'arrow-up-right'} size={16} color={s.c}/>
                  <View><Text style={{fontSize:11,color:C.textMuted}}>{s.l}</Text><Text style={{fontSize:16,fontWeight:'800',color:s.c}}>{s.v}</Text></View>
                </View>
              )}
            </View>
            {movements.length>0 ? movements.map((m,i)=><MovementCard key={m.id} m={m} unit={item.unit} index={i}/>) : (
              <View style={{alignItems:'center',paddingVertical:48}}>
                <View style={{width:72,height:72,borderRadius:20,backgroundColor:C.bgAlt,justifyContent:'center',alignItems:'center',marginBottom:16}}><MaterialCommunityIcons name="swap-horizontal" size={36} color={C.textMuted}/></View>
                <Text style={{fontSize:16,fontWeight:'700',color:C.text,marginBottom:6}}>No Stock History</Text>
                <Text style={{fontSize:13,color:C.textMuted,textAlign:'center',maxWidth:260,lineHeight:18}}>Stock movements will appear here as transactions are recorded.</Text>
              </View>
            )}
          </View>
        )}

        <View style={{height:120}}/>
      </ScrollView>

      {/* Bottom Bar */}
      <View style={[s.bottomBar,{paddingBottom:insets.bottom+12}]}>
        <TouchableOpacity style={s.bottomOutline} activeOpacity={0.7}><Feather name="edit-2" size={18} color={C.primary}/><Text style={s.bottomOutlineText}>Edit</Text></TouchableOpacity>
        {item.type==='goods'&&(
          <>
            <TouchableOpacity style={s.bottomGradWrap} activeOpacity={0.85}><LinearGradient colors={[...C.successGrad]} style={s.bottomGrad} start={{x:0,y:0}} end={{x:1,y:0}}><Feather name="arrow-down-left" size={18} color="#fff"/><Text style={s.bottomGradText}>Stock In</Text></LinearGradient></TouchableOpacity>
            <TouchableOpacity style={s.bottomGradWrap} activeOpacity={0.85}><LinearGradient colors={[...C.dangerGrad]} style={s.bottomGrad} start={{x:0,y:0}} end={{x:1,y:0}}><Feather name="arrow-up-right" size={18} color="#fff"/><Text style={s.bottomGradText}>Stock Out</Text></LinearGradient></TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container:{flex:1,backgroundColor:C.bg},
  header:{flexDirection:'row',alignItems:'center',backgroundColor:C.surface,paddingHorizontal:16,paddingBottom:14,borderBottomWidth:1,borderBottomColor:C.borderSoft},
  headerBtn:{width:40,height:40,borderRadius:R.md,backgroundColor:C.bgAlt,justifyContent:'center',alignItems:'center'},
  headerTitle:{flex:1,fontSize:17,fontWeight:'700',color:C.text,marginHorizontal:12,letterSpacing:-0.2},
  headerRight:{flexDirection:'row',gap:6},
  heroCard:{backgroundColor:C.surface,margin:16,marginBottom:0,borderRadius:R.xxl,overflow:'hidden',borderWidth:1,borderColor:C.borderSoft},
  heroGrad:{paddingHorizontal:20,paddingTop:24,paddingBottom:20,overflow:'hidden'},
  heroCircle:{position:'absolute',borderRadius:999,backgroundColor:'#FFFFFF'},
  heroTop:{flexDirection:'row',alignItems:'center',marginBottom:14},
  heroAvatar:{width:56,height:56,borderRadius:18,backgroundColor:'rgba(255,255,255,0.2)',justifyContent:'center',alignItems:'center',borderWidth:1,borderColor:'rgba(255,255,255,0.15)'},
  heroAvatarText:{fontSize:20,fontWeight:'800',color:'#fff'},
  heroInfo:{flex:1,marginLeft:14},
  heroName:{fontSize:20,fontWeight:'800',color:'#fff',letterSpacing:-0.3},
  heroMeta:{flexDirection:'row',alignItems:'center',marginTop:4,flexWrap:'wrap'},
  heroMetaText:{fontSize:12,color:'rgba(255,255,255,0.7)',fontWeight:'500'},
  heroDot:{width:3,height:3,borderRadius:1.5,backgroundColor:'rgba(255,255,255,0.4)',marginHorizontal:6},
  heroTagsRow:{flexDirection:'row',flexWrap:'wrap',gap:6},
  heroStatusBadge:{flexDirection:'row',alignItems:'center',paddingHorizontal:10,paddingVertical:5,borderRadius:12,gap:5,borderWidth:1,borderColor:'rgba(255,255,255,0.1)'},
  heroStatusText:{fontSize:11,fontWeight:'600',color:'#fff'},
  heroStats:{flexDirection:'row',paddingHorizontal:16,paddingVertical:16,borderBottomWidth:1,borderBottomColor:C.divider},
  heroStatItem:{flex:1,alignItems:'center'},
  heroStatLabel:{fontSize:10,fontWeight:'600',color:C.textMuted,textTransform:'uppercase',letterSpacing:0.5,marginBottom:4},
  heroStatValue:{fontSize:18,fontWeight:'800',color:C.text},
  heroStatSub:{fontSize:10,color:C.textMuted,marginTop:2},
  heroStatDivider:{width:1,backgroundColor:C.divider},
  tabBar:{flexDirection:'row',marginHorizontal:16,marginTop:16,marginBottom:12,backgroundColor:C.bgAlt,borderRadius:R.lg,padding:4,borderWidth:1,borderColor:C.borderSoft},
  tab:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',paddingVertical:11,borderRadius:R.md,gap:6},
  tabActive:{backgroundColor:C.surface,shadowColor:'#000',shadowOffset:{width:0,height:1},shadowOpacity:0.06,shadowRadius:4,elevation:2},
  tabText:{fontSize:13,fontWeight:'600',color:C.textMuted},
  tabTextActive:{color:C.text},
  sections:{paddingHorizontal:16},
  bottomBar:{flexDirection:'row',gap:10,paddingHorizontal:16,paddingTop:14,backgroundColor:C.surface,borderTopWidth:1,borderTopColor:C.borderSoft,shadowColor:'#000',shadowOffset:{width:0,height:-4},shadowOpacity:0.05,shadowRadius:12,elevation:8},
  bottomOutline:{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center',paddingVertical:14,borderRadius:R.md,backgroundColor:C.primaryLight,gap:6,borderWidth:1,borderColor:'rgba(79,70,229,0.15)'},
  bottomOutlineText:{fontSize:14,fontWeight:'600',color:C.primary},
  bottomGradWrap:{flex:1,borderRadius:R.md,overflow:'hidden'},
  bottomGrad:{flexDirection:'row',alignItems:'center',justifyContent:'center',paddingVertical:14,gap:6},
  bottomGradText:{fontSize:14,fontWeight:'700',color:'#fff'},
});