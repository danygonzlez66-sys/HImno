import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Text, View, StyleSheet, TextInput, TouchableOpacity, 
  Modal, Image, SafeAreaView, ScrollView, StatusBar, 
  Platform, KeyboardAvoidingView
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// IMPORTACIÓN DE DATOS - Asegúrate de que los nombres de archivos en /assets coincidan
const LISTA_HIMNOS = require('./assets/himnos.json');
const DATA_COROS = require('./assets/coros.json'); 
const DATA_ADORACION = require('./assets/adoracion.json');

const LISTA_COROS = DATA_COROS; 
const LISTA_ADORACION = DATA_ADORACION.adoracion || DATA_ADORACION;

const BookmarkIcon = ({ color, size = 24 }) => (
  <View style={{ width: size, height: size * 1.2, alignItems: 'center' }}>
    <View style={{ 
      width: '100%', height: '80%', 
      backgroundColor: color, 
      borderTopLeftRadius: 2, borderTopRightRadius: 2 
    }} />
    <View style={{
      width: 0, height: 0,
      backgroundColor: 'transparent',
      borderStyle: 'solid',
      borderLeftWidth: size / 2, borderRightWidth: size / 2,
      borderBottomWidth: size / 3,
      borderLeftColor: 'transparent', borderRightColor: 'transparent',
      borderBottomColor: 'transparent', borderTopColor: color,
      borderTopWidth: size / 3,
    }} />
  </View>
);

export default function App() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [view, setView] = useState('inicio'); 
  const [activeTab, setActiveTab] = useState('himnos'); 
  const [search, setSearch] = useState('');
  
  const [modalVisible, setModalVisible] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentList, setCurrentList] = useState([]); 

  const [groups, setGroups] = useState({}); 
  const [menuMarcadorVisible, setMenuMarcadorVisible] = useState(false);
  const [crearGrupoVisible, setCrearGrupoVisible] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');

  const [showBackToTop, setShowBackToTop] = useState(false);
  const scrollRef = useRef(null);

  // Estado seguro para controlar el tamaño de la letra del canto
  const [fontSizeCanto, setFontSizeCanto] = useState(20);

  const theme = {
    bg: isDarkMode ? '#121212' : '#F8F9FA',
    card: isDarkMode ? '#1E1E1E' : '#FFFFFF',
    text: isDarkMode ? '#FFFFFF' : '#1A237E',
    subText: isDarkMode ? '#AAAAAA' : '#666666',
    border: isDarkMode ? '#333333' : '#EEEEEE',
    input: isDarkMode ? '#2C2C2C' : '#F1F3F4',
    accent: activeTab === 'himnos' ? '#1A237E' : (activeTab === 'coros' ? '#2E7D32' : '#6A1B9A') 
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      const savedGroups = await AsyncStorage.getItem('@mis_grupos_pacto');
      if (savedGroups) setGroups(JSON.parse(savedGroups));
      const savedTheme = await AsyncStorage.getItem('@modo_oscuro');
      if (savedTheme !== null) setIsDarkMode(JSON.parse(savedTheme));
      
      const savedFontSize = await AsyncStorage.getItem('@font_size_canto');
      if (savedFontSize !== null) setFontSizeCanto(JSON.parse(savedFontSize));
    } catch (e) { console.log(e); }
    setTimeout(() => setShowSplash(false), 2000); 
  };

  const cambiarTamañoLetra = async (accion) => {
    let nuevoTamaño = fontSizeCanto;
    if (accion === 'aumentar' && fontSizeCanto < 36) nuevoTamaño = fontSizeCanto + 1;
    if (accion === 'reducir' && fontSizeCanto > 14) nuevoTamaño = fontSizeCanto - 1;
    
    setFontSizeCanto(nuevoTamaño);
    try {
      await AsyncStorage.setItem('@font_size_canto', JSON.stringify(nuevoTamaño));
    } catch (e) { console.log(e); }
  };

  const abrirLector = (index = 0, listaForzada = null) => {
    let listaAUsar = listaForzada;
    if (!listaAUsar) {
      if (activeTab === 'himnos') listaAUsar = LISTA_HIMNOS;
      else if (activeTab === 'coros') listaAUsar = LISTA_COROS;
      else listaAUsar = LISTA_ADORACION;
    }
    setCurrentList(listaAUsar);
    setCurrentIndex(index);
    setModalVisible(true);
    setMenuMarcadorVisible(false);
  };

  const saveToGroup = async (groupName, numero) => {
    let newGroups = { ...groups };
    const prefijo = activeTab === 'himnos' ? 'H' : (activeTab === 'coros' ? 'C' : 'A');
    const idUnico = `${prefijo}-${numero}`;
    
    if (!newGroups[groupName].includes(idUnico)) {
      newGroups[groupName].push(idUnico);
      setGroups(newGroups);
      await AsyncStorage.setItem('@mis_grupos_pacto', JSON.stringify(newGroups));
    }
    setMenuMarcadorVisible(false);
  };

  const crearNuevoGrupo = async () => {
    if (!newGroupName.trim()) return;
    const item = currentList[currentIndex];
    const prefijo = activeTab === 'himnos' ? 'H' : (activeTab === 'coros' ? 'C' : 'A');
    const idUnico = `${prefijo}-${item.numero}`;
    
    let newGroups = { ...groups, [newGroupName]: [idUnico] };
    setGroups(newGroups);
    await AsyncStorage.setItem('@mis_grupos_pacto', JSON.stringify(newGroups));
    setNewGroupName('');
    setCrearGrupoVisible(false);
    setMenuMarcadorVisible(false);
  };

  const filteredData = useMemo(() => {
    let fuente = LISTA_HIMNOS;
    if (activeTab === 'coros') fuente = LISTA_COROS;
    else if (activeTab === 'adoracion') fuente = LISTA_ADORACION;

    if (!search.trim()) return fuente;
    const term = search.toLowerCase().trim();
    return fuente.filter(item => 
      item.numero.toString().includes(term) || item.titulo.toLowerCase().includes(term)
    );
  }, [search, activeTab]);

  const formatearLetra = (texto) => {
    if (!texto) return '';
    return texto.replace(/\\n/g, '\n').replace(/\b(Coro|CORO)\b/g, '\n[ CORO ]\n').trim();
  };

  if (showSplash) {
    return (
      <View style={[styles.splash, { backgroundColor: theme.card }]}>
        <Image source={require('./assets/logo.png')} style={styles.logoSplash} />
        <Text style={[styles.splashTitle, { color: theme.text }]}>Himnario de Iglesia Evangélica</Text>
        <Text style={[styles.splashSubtitle, { color: theme.text }]}>NUEVO PACTO</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg }]}>
      <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />
      
      <View style={[styles.topHeader, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.logoContainer}>
          <Image source={require('./assets/logo.png')} style={styles.headerLogo} />
          <Text style={[styles.churchName, { color: theme.text }]}>IGLESIA EVANGÉLICA{"\n"}NUEVO PACTO</Text>
        </View>
        <TouchableOpacity onPress={() => setIsDarkMode(!isDarkMode)}>
          <Text style={{ fontSize: 24 }}>{isDarkMode ? '☀️' : '🌙'}</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.tabContainer, { backgroundColor: theme.card }]}>
        <TouchableOpacity style={[styles.tab, activeTab === 'himnos' && { borderBottomColor: '#1A237E', borderBottomWidth: 3 }]} onPress={() => { setActiveTab('himnos'); setView('inicio'); setSearch(''); }}>
          <Text style={[styles.tabText, { color: theme.text, opacity: activeTab === 'himnos' ? 1 : 0.6 }]}>HIMNARIO</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'coros' && { borderBottomColor: '#2E7D32', borderBottomWidth: 3 }]} onPress={() => { setActiveTab('coros'); setView('inicio'); setSearch(''); }}>
          <Text style={[styles.tabText, { color: theme.text, opacity: activeTab === 'coros' ? 1 : 0.6 }]}>COROS</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'adoracion' && { borderBottomColor: '#6A1B9A', borderBottomWidth: 3 }]} onPress={() => { setActiveTab('adoracion'); setView('inicio'); setSearch(''); }}>
          <Text style={[styles.tabText, { color: theme.text, opacity: activeTab === 'adoracion' ? 1 : 0.6 }]}>ADORACIÓN</Text>
        </TouchableOpacity>
      </View>

      <ScrollView ref={scrollRef} onScroll={(e) => setShowBackToTop(e.nativeEvent.contentOffset.y > 300)} scrollEventThrottle={16} contentContainerStyle={{padding: 20}}>
        
        <TouchableOpacity style={[styles.heroCard, { backgroundColor: theme.accent }]} onPress={() => abrirLector(0)}>
          <Text style={styles.heroTitle}>📖 ABRIR {activeTab.toUpperCase()}</Text>
          <Text style={styles.heroSub}>Lectura fluida</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.indexBtn, { borderColor: theme.accent }]} onPress={() => setView(view === 'lista' ? 'inicio' : 'lista')}>
          <Text style={[styles.indexBtnText, { color: theme.accent }]}>{view === 'lista' ? "🏠 INICIO" : "📜 ÍNDICE COMPLETO"}</Text>
        </TouchableOpacity>

        <View style={[styles.searchBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <TextInput style={[styles.input, { color: theme.text }]} placeholder="Buscar número o título..." placeholderTextColor={theme.subText} value={search} onChangeText={(txt) => { setSearch(txt); if(txt.length > 0) setView('lista'); }} />
        </View>

        {view === 'inicio' ? (
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 15 }}>
              <BookmarkIcon color={theme.accent} size={20} />
              <Text style={[styles.sectionTitle, { color: theme.text, marginLeft: 10, marginBottom: 0 }]}>Mis Seleccionados</Text>
            </View>
            {Object.keys(groups).length === 0 ? (
              <Text style={{color: theme.subText, fontStyle: 'italic'}}>Crea grupos guardando una alabanza.</Text>
            ) : (
              Object.keys(groups).map(name => (
                <View key={name} style={{marginBottom: 20}}>
                  <Text style={[styles.groupLabel, { color: theme.text, borderLeftColor: theme.accent }]}>{name}</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {groups[name].map(id => {
                      const esCoro = id.startsWith('C-');
                      const esAdoracion = id.startsWith('A-');
                      const num = id.split('-')[1];
                      
                      let lista = LISTA_HIMNOS;
                      let label = 'Himno';
                      let colorMarcador = '#1A237E';

                      if (esCoro) {
                        lista = LISTA_COROS; label = 'Coro'; colorMarcador = '#2E7D32';
                      } else if (esAdoracion) {
                        lista = LISTA_ADORACION; label = 'Adoración'; colorMarcador = '#6A1B9A';
                      }

                      const idx = lista.findIndex(x => x.numero.toString() === num.toString());
                      if (idx === -1) return null;
                      return (
                        <TouchableOpacity key={id} style={[styles.favItem, { backgroundColor: theme.card, borderColor: theme.border }]} onPress={() => { 
                          if (esCoro) setActiveTab('coros');
                          else if (esAdoracion) setActiveTab('adoracion');
                          else setActiveTab('himnos');
                          abrirLector(idx, lista); 
                        }}>
                          <View style={{ position: 'absolute', top: 0, right: 10 }}>
                            <BookmarkIcon color={colorMarcador} size={12} />
                          </View>
                          <Text style={{fontSize: 8, color: theme.subText}}>{label}</Text>
                          <Text style={{fontWeight: 'bold', color: theme.text, fontSize: 18}}>{num}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              ))
            )}
          </View>
        ) : (
          <View>
            {filteredData.map((item) => {
              let fuente = LISTA_HIMNOS;
              if (activeTab === 'coros') fuente = LISTA_COROS;
              else if (activeTab === 'adoracion') fuente = LISTA_ADORACION;
              
              const idx = fuente.findIndex(x => x.numero === item.numero);
              return (
                <TouchableOpacity key={item.numero} style={[styles.resultItem, { backgroundColor: theme.card, borderColor: theme.border }]} onPress={() => abrirLector(idx)}>
                  <Text style={[styles.itemNum, { color: theme.accent }]}>{item.numero}</Text>
                  <Text style={{color: theme.text, flex: 1}} numberOfLines={1}>{item.titulo}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide">
        <SafeAreaView style={[styles.modal, { backgroundColor: theme.bg }]}>
          <View style={[styles.modalHeader, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <TouchableOpacity onPress={() => setModalVisible(false)}><Text style={{color: '#FF3B30', fontWeight: 'bold'}}>✕ CERRAR</Text></TouchableOpacity>
            
            <View style={styles.headerCenterContainer}>
              <Text style={[styles.headerNum, { color: theme.text }]}>{activeTab.toUpperCase()} {currentList[currentIndex]?.numero}</Text>
              
              {/* Controles rápidos para ajustar tamaño en tiempo real */}
              <View style={styles.fontSizeControlBox}>
                <TouchableOpacity style={styles.fontSizeBtn} onPress={() => cambiarTamañoLetra('reducir')}>
                  <Text style={[styles.fontSizeBtnText, { color: theme.text }]}>A-</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.fontSizeBtn} onPress={() => cambiarTamañoLetra('aumentar')}>
                  <Text style={[styles.fontSizeBtnText, { color: theme.text }]}>A+</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity onPress={() => setMenuMarcadorVisible(!menuMarcadorVisible)}>
              <BookmarkIcon color={theme.accent} size={24} />
            </TouchableOpacity>
          </View>

          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{flex: 1}}>
            {/* Contenedor ScrollView con distribución adaptable y segura */}
            <ScrollView contentContainerStyle={styles.fixedContentContainer}>
              <Text style={[styles.lTitle, { color: theme.text }]}>{currentList[currentIndex]?.titulo}</Text>
              <View style={[styles.line, { backgroundColor: theme.accent, marginVertical: 15 }]} />
              
              <Text style={[styles.lText, { color: isDarkMode ? '#DDD' : '#222', fontSize: fontSizeCanto, lineHeight: fontSizeCanto * 1.5 }]}>
                {formatearLetra(currentList[currentIndex]?.letra)}
              </Text>
              
              <View style={{height: 40}} />
            </ScrollView>

            {(menuMarcadorVisible || crearGrupoVisible) && (
              <View style={[styles.groupMenu, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Text style={[styles.menuTitle, { color: theme.text }]}>{crearGrupoVisible ? "Nuevo Grupo" : "Guardar en:"}</Text>
                {crearGrupoVisible ? (
                  <View>
                    <TextInput style={[styles.inputMenu, { color: theme.text, borderColor: theme.accent }]} value={newGroupName} onChangeText={setNewGroupName} placeholder="Nombre del grupo..." placeholderTextColor={theme.subText} autoFocus />
                    <View style={{flexDirection: 'row', justifyContent: 'space-around'}}>
                      <TouchableOpacity onPress={() => setCrearGrupoVisible(false)}><Text style={{color: theme.subText, padding: 10}}>Cancelar</Text></TouchableOpacity>
                      <TouchableOpacity onPress={crearNuevoGrupo}><Text style={{color: theme.accent, fontWeight: 'bold', padding: 10}}>Guardar</Text></TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <View>
                    <ScrollView style={{maxHeight: 150}}>
                      {Object.keys(groups).map(name => (
                        <TouchableOpacity key={name} style={styles.menuOption} onPress={() => saveToGroup(name, currentList[currentIndex].numero)}>
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <BookmarkIcon color={theme.accent} size={14} />
                            <Text style={{color: theme.text, marginLeft: 10}}>{name}</Text>
                          </View>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                    <TouchableOpacity style={[styles.btnNew, { backgroundColor: theme.accent }]} onPress={() => setCrearGrupoVisible(true)}>
                      <Text style={{color: '#FFF', fontWeight: 'bold'}}>+ Crear Nuevo Grupo</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            <View style={[styles.navContainer, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <TouchableOpacity disabled={currentIndex === 0} style={[styles.navBtn, { backgroundColor: theme.accent, opacity: currentIndex === 0 ? 0.3 : 1 }]} onPress={() => setCurrentIndex(currentIndex - 1)}>
                <Text style={styles.navText}>◀ ANTERIOR</Text>
              </TouchableOpacity>
              <TouchableOpacity disabled={currentIndex === currentList.length - 1} style={[styles.navBtn, { backgroundColor: theme.accent, opacity: currentIndex === currentList.length - 1 ? 0.3 : 1 }]} onPress={() => setCurrentIndex(currentIndex + 1)}>
                <Text style={styles.navText}>SIGUIENTE ▶</Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {showBackToTop && (
        <TouchableOpacity style={[styles.fab, { backgroundColor: theme.accent }]} onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}>
          <Text style={{color: '#FFF', fontSize: 24, fontWeight: 'bold'}}>↑</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  splash: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  logoSplash: { width: 140, height: 140, marginBottom: 20 },
  splashTitle: { fontSize: 15, textAlign: 'center' },
  splashSubtitle: { fontSize: 28, fontWeight: 'bold', letterSpacing: 2 },
  topHeader: { padding: 15, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, paddingTop: Platform.OS === 'ios' ? 10 : 40 },
  logoContainer: { flexDirection: 'row', alignItems: 'center' },
  headerLogo: { width: 35, height: 35, marginRight: 10 },
  churchName: { fontSize: 10, fontWeight: 'bold' },
  tabContainer: { flexDirection: 'row', height: 50 },
  tab: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  tabText: { fontWeight: 'bold', fontSize: 13 },
  heroCard: { padding: 25, borderRadius: 20, alignItems: 'center', marginBottom: 15, elevation: 4 },
  heroTitle: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  heroSub: { color: '#FFF', opacity: 0.8, fontSize: 12 },
  indexBtn: { padding: 15, borderRadius: 15, borderWidth: 2, alignItems: 'center', marginBottom: 20 },
  indexBtnText: { fontWeight: 'bold', fontSize: 14 },
  searchBox: { padding: 5, borderRadius: 15, borderWidth: 1, marginBottom: 25 },
  input: { padding: 12, fontSize: 16 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15 },
  groupLabel: { fontSize: 16, fontWeight: 'bold', marginBottom: 10, borderLeftWidth: 4, paddingLeft: 10 },
  favItem: { width: 80, height: 80, borderRadius: 15, justifyContent: 'center', alignItems: 'center', marginRight: 15, borderWidth: 1, position: 'relative', overflow: 'hidden' },
  resultItem: { flexDirection: 'row', padding: 15, marginBottom: 8, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  itemNum: { fontWeight: 'bold', fontSize: 18, width: 45 },
  modal: { flex: 1 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 15, alignItems: 'center', borderBottomWidth: 1, paddingTop: Platform.OS === 'ios' ? 10 : 40 },
  headerNum: { fontWeight: 'bold' },
  lTitle: { fontSize: 26, fontWeight: 'bold', textAlign: 'center' },
  line: { height: 4, width: 50, alignSelf: 'center' },
  lText: { textAlign: 'center' }, 
  navContainer: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, borderTopWidth: 1, paddingBottom: Platform.OS === 'ios' ? 30 : 20 },
  navBtn: { padding: 18, borderRadius: 15, width: '47%', alignItems: 'center' },
  navText: { color: '#FFF', fontWeight: 'bold' },
  fab: { position: 'absolute', bottom: 30, right: 25, width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', elevation: 10 },
  groupMenu: { position: 'absolute', bottom: 100, left: 20, right: 20, padding: 20, borderRadius: 25, borderWidth: 1, elevation: 20 },
  menuTitle: { fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  menuOption: { padding: 12, borderBottomWidth: 1, borderColor: '#EEE' },
  btnNew: { padding: 15, borderRadius: 12, marginTop: 10, alignItems: 'center' },
  inputMenu: { borderBottomWidth: 2, padding: 10, marginBottom: 15, fontSize: 16 },

  headerCenterContainer: { flexDirection: 'row', alignItems: 'center' },
  fontSizeControlBox: { flexDirection: 'row', marginLeft: 15, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, overflow: 'hidden' },
  fontSizeBtn: { paddingHorizontal: 10, paddingVertical: 4, backgroundColor: 'rgba(0,0,0,0.05)' },
  fontSizeBtnText: { fontWeight: 'bold', fontSize: 14 },
  
  // Contenedor centrado y elástico para que el contenido se ajuste de forma segura
  fixedContentContainer: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 25, paddingVertical: 15 }
});