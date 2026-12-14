import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { MapScreenProps } from '../navigation/types';
import { MAP_CONFIG } from '../config/map';
import {
  PLACE_CATEGORIES,
  Place,
  PlaceCategory,
  distanceKm,
  fetchPlaces,
  formatDistance,
  googleMapsDirectionsUrl,
  isInRegion,
  openStatus,
  placeCategoryInfo,
  walkingMinutes,
} from '../services/places';
import { getUserLocation, turnOnLocation } from '../services/location';
import { useSavedPlaces } from '../services/savedPlaces';
import { markVisited } from '../services/tour';
import { isConnectionError } from '../services/http';
import { useOnline, useOnReconnect } from '../services/network';
import { peekSession } from '../services/session';
import {
  DEFAULT_FILTERS,
  MapFilters,
  applyFilters,
  extraFilterCount,
} from '../services/mapSearch';
import {
  BottomSheet,
  Chip,
  DetailLine,
  ErrorBox,
  GhostButton,
  IconBag,
  IconAlert,
  IconBookmark,
  IconButton,
  IconFilter,
  IconFlask,
  IconGrid,
  IconList,
  IconLocate,
  IconMapPin,
  IconNavigation,
  IconPaw,
  IconPhone,
  IconScissors,
  IconSearch,
  MapCamera,
  MapCanvas,
  MapMarker,
  MapPoint,
  PrimaryButton,
  StateView,
  TextButton,
  TopBar,
  TourTip,
  useToast,
} from '../components';
import { MapFilterSheet } from '../components/map/MapFilterSheet';
import { MapSearch } from '../components/map/MapSearch';
import { PlaceListRow } from '../components/map/PlaceListRow';
import {
  colors,
  fabShadow,
  openNow,
  placeStyle,
  radii,
  sheetShadow,
  type as t,
} from '../theme';

type Bounds = [number, number, number, number];

const NEAR_KM = 3;
const CARD_GAP = 12;
const SIDE = 16;
const SHEET_BODY = 172;
const URGENT_COUNT = 4;
const CAROUSEL_SYNC_DELAY = 200;

function sharePlace(place: Place) {
  const lines = [
    place.nombre,
    `${placeCategoryInfo(place.categoria).label} · ${place.direccion}`,
    place.telefono ? `Teléfono: ${place.telefono}` : null,
    googleMapsPlaceUrl(place),
  ].filter(Boolean);
  Share.share({ message: lines.join('\n'), title: place.nombre }).catch(() => undefined);
}

function googleMapsPlaceUrl(place: Place): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.nombre} ${place.direccion}`)}`;
}

const PIN_BY_CATEGORY: Record<PlaceCategory, MapMarker['pin']> = {
  veterinaria: 'veterinaria',
  laboratorio: 'laboratorio',
  peluqueria: 'peluqueria',
  pet_shop: 'tienda',
};

const FILTER_ICONS: Record<PlaceCategory, { icon: (color: string) => React.ReactNode; color: string }> = {
  veterinaria: { icon: (c) => <IconPaw size={18} color={c} />, color: colors.teal },
  laboratorio: { icon: (c) => <IconFlask size={18} color={c} />, color: colors.tealDeep },
  peluqueria: { icon: (c) => <IconScissors size={18} color={c} />, color: colors.ballInk },
  pet_shop: { icon: (c) => <IconBag size={18} color={c} />, color: colors.inkLabel },
};

const GLYPHS: Record<PlaceCategory, (color: string) => React.ReactNode> = {
  veterinaria: (c) => <IconPaw size={28} color={c} />,
  laboratorio: (c) => <IconFlask size={26} color={c} />,
  peluqueria: (c) => <IconScissors size={26} color={c} />,
  pet_shop: (c) => <IconBag size={26} color={c} />,
};

function boundsOf(points: MapPoint[]): Bounds {
  const lngs = points.map((p) => p.longitude);
  const lats = points.map((p) => p.latitude);
  let west = Math.min(...lngs);
  let east = Math.max(...lngs);
  let south = Math.min(...lats);
  let north = Math.max(...lats);
  if (west === east) {
    west -= 0.01;
    east += 0.01;
  }
  if (south === north) {
    south -= 0.01;
    north += 0.01;
  }
  return [west, south, east, north];
}

function placePoint(place: Place): MapPoint {
  return { latitude: place.latitud, longitude: place.longitud };
}

function PlaceGlyph({ category }: { category: PlaceCategory }) {
  const style = placeStyle[category];
  return (
    <View style={[styles.glyph, { backgroundColor: style.bg }]}>
      {GLYPHS[category](style.fg)}
    </View>
  );
}

function PlaceCard({
  place,
  selected,
  width,
  km,
  showCall,
  onPress,
  onDirections,
  onCall,
}: {
  place: Place;
  selected: boolean;
  width: number;
  km: number | null;
  showCall: boolean;
  onPress: () => void;
  onDirections: () => void;
  onCall: () => void;
}) {
  const accent = placeStyle[place.categoria].bg;
  const status = openStatus(place.horario);
  const minutes = km !== null ? walkingMinutes(km) : null;

  return (
    <View style={[styles.card, { width, borderColor: selected ? accent : 'transparent' }]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${place.nombre}, ${placeCategoryInfo(place.categoria).label}${
          status ? `, ${status.text}` : ''
        }${km !== null ? `, a ${formatDistance(km)}` : ''}. Ver detalle`}
        accessibilityState={{ selected }}
        style={styles.cardTop}
      >
        <PlaceGlyph category={place.categoria} />
        <View style={styles.cardText}>
          <Text numberOfLines={1} style={[t.placeName, { color: colors.ink }]}>
            {place.nombre}
          </Text>
          <View style={styles.statusRow}>
            {status ? (
              <>
                <View
                  style={[styles.dot, { backgroundColor: status.open ? openNow : colors.danger }]}
                />
                <Text numberOfLines={1} style={[t.small, { color: colors.inkSoft }]}>
                  {status.text}
                </Text>
              </>
            ) : (
              <Text numberOfLines={1} style={[t.small, { color: colors.inkSoft }]}>
                {placeCategoryInfo(place.categoria).label}
              </Text>
            )}
          </View>
        </View>
        {km !== null ? (
          <View style={styles.cardDistance}>
            <Text style={[t.distance, { color: accent }]}>{formatDistance(km)}</Text>
            {minutes !== null ? (
              <Text style={[t.small, { color: colors.inkSoft }]}>{minutes} min</Text>
            ) : null}
          </View>
        ) : null}
      </Pressable>
      <View style={styles.cardButtons}>
        <Pressable
          onPress={onDirections}
          accessibilityRole="button"
          accessibilityLabel={`Cómo llegar a ${place.nombre}`}
          style={({ pressed }) => [
            styles.directions,
            { backgroundColor: accent },
            pressed && { opacity: 0.85 },
          ]}
        >
          <IconNavigation size={18} color={colors.onTeal} />
          <Text style={[t.bodySemi, { color: colors.onTeal }]}>Cómo llegar</Text>
        </Pressable>
        {showCall ? (
          <Pressable
            onPress={onCall}
            accessibilityRole="button"
            accessibilityLabel={`Llamar a ${place.nombre}`}
            style={({ pressed }) => [styles.call, pressed && { opacity: 0.7 }]}
          >
            <IconPhone size={20} color={colors.ink} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export default function MapScreen({ navigation, route: screenRoute }: MapScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const columnWidth = Math.min(windowWidth, 480);
  const cardWidth = Math.min(318, columnWidth - 72);
  const interval = cardWidth + CARD_GAP;
  const sheetBottom = Math.max(insets.bottom, 16) + 24;

  const online = useOnline();
  const [guest] = useState(() => peekSession() === null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [filters, setFilters] = useState<MapFilters>(DEFAULT_FILTERS);
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [listMode, setListMode] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);

  const [userLocation, setUserLocation] = useState<MapPoint | null>(null);
  const [serverDistances, setServerDistances] = useState<Record<number, number>>({});
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState<{
    text: string;
    needsSettings: boolean;
    gpsOff?: boolean;
  } | null>(null);
  const [onlySaved, setOnlySaved] = useState(false);
  const [urgentOpen, setUrgentOpen] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const toast = useToast();
  const { saved, toggle: toggleSaved } = useSavedPlaces();

  const [headerHeight, setHeaderHeight] = useState(0);
  const [sheetHeight, setSheetHeight] = useState(0);

  const cameraKey = useRef(0);
  const listRef = useRef<FlatList<{ place: Place; km: number | null; inRegion: boolean }>>(null);
  const carouselSyncRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const carouselDragRef = useRef(false);
  const [camera, setCamera] = useState<MapCamera>({
    kind: 'bounds',
    bounds: MAP_CONFIG.REGION_BOUNDS,
    key: 0,
  });
  const [mapFailed, setMapFailed] = useState(false);
  const [mapKey, setMapKey] = useState(0);

  const focusPoint = useCallback((center: MapPoint, zoom: number) => {
    cameraKey.current += 1;
    setCamera({ kind: 'center', center, zoom, key: cameraKey.current });
  }, []);

  const focusBounds = useCallback((bounds: Bounds) => {
    cameraKey.current += 1;
    setCamera({ kind: 'bounds', bounds, key: cameraKey.current });
  }, []);

  const loadPlaces = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setPlaces(await fetchPlaces());
    } catch (error) {
      setLoadError(error ?? new Error('No se pudieron cargar los lugares.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlaces();
    markVisited('mapa');
  }, [loadPlaces]);

  const askedCategory = screenRoute.params?.categoria;

  useEffect(() => {
    if (!askedCategory) return;
    setOnlySaved(false);
    setFilters((current) => ({ ...current, category: askedCategory }));
    navigation.setParams({ categoria: undefined });
  }, [askedCategory, navigation]);

  useOnReconnect(loadPlaces);

  const kmFor = useCallback(
    (place: Place): number | null => {
      if (!userLocation) return null;
      const fromServer = serverDistances[place.id];
      return fromServer !== undefined ? fromServer / 1000 : distanceKm(userLocation, placePoint(place));
    },
    [userLocation, serverDistances]
  );

  const carousel = useMemo(() => {
    const withKm = places.map((place) => ({
      place,
      km: kmFor(place),
      inRegion: isInRegion(place),
    }));
    const filtered = applyFilters(withKm, filters).filter((item) => !onlySaved || saved.includes(item.place.id));
    return filtered.sort((a, b) => {
      if (a.km !== null && b.km !== null) return a.km - b.km;
      if (a.inRegion !== b.inRegion) return a.inRegion ? -1 : 1;
      return a.place.nombre.localeCompare(b.place.nombre);
    });
  }, [places, kmFor, filters, onlySaved, saved]);

  const visible = useMemo(() => carousel.map((item) => item.place), [carousel]);

  const visibleInRegion = useMemo(() => visible.filter(isInRegion), [visible]);
  const visibleKey = useMemo(() => visibleInRegion.map((place) => place.id).join(','), [visibleInRegion]);

  useEffect(() => {
    if (loading || loadError) return;
    if (visibleInRegion.length === 0) {
      focusBounds(MAP_CONFIG.REGION_BOUNDS);
    } else if (visibleInRegion.length === 1) {
      focusPoint(placePoint(visibleInRegion[0]), MAP_CONFIG.PLACE_ZOOM);
    } else {
      focusBounds(boundsOf(visibleInRegion.map(placePoint)));
    }
  }, [visibleKey, loading, loadError]);

  const markers = useMemo<MapMarker[]>(
    () =>
      visible.map((place) => ({
        id: place.id,
        latitude: place.latitud,
        longitude: place.longitud,
        pin: PIN_BY_CATEGORY[place.categoria],
      })),
    [visible]
  );

  const selectedPlace = useMemo(
    () => places.find((place) => place.id === selectedId) ?? null,
    [places, selectedId]
  );

  const route = useMemo<[MapPoint, MapPoint] | null>(
    () => (userLocation && selectedPlace ? [userLocation, placePoint(selectedPlace)] : null),
    [userLocation, selectedPlace]
  );

  const detailPlace = useMemo(
    () => places.find((place) => place.id === detailId) ?? null,
    [places, detailId]
  );
  const [shownPlace, setShownPlace] = useState<Place | null>(null);

  useEffect(() => {
    if (detailPlace) setShownPlace(detailPlace);
  }, [detailPlace]);

  const shownKm = shownPlace ? kmFor(shownPlace) : null;

  const insetsForMap = useMemo(
    () => ({ top: headerHeight, bottom: carousel.length > 0 && !mapFailed ? sheetHeight : 0 }),
    [headerHeight, sheetHeight, carousel.length, mapFailed]
  );

  useEffect(() => {
    if (selectedId === null) return;
    const index = carousel.findIndex((item) => item.place.id === selectedId);
    if (index >= 0) {
      carouselDragRef.current = false;
      if (carouselSyncRef.current) clearTimeout(carouselSyncRef.current);
      listRef.current?.scrollToOffset({ offset: index * interval, animated: true });
    }
  }, [selectedId, carousel, interval]);

  useEffect(
    () => () => {
      if (carouselSyncRef.current) clearTimeout(carouselSyncRef.current);
    },
    []
  );

  const goBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Login');
    }
  };

  const selectPlace = useCallback(
    (id: number) => {
      const place = places.find((item) => item.id === id);
      setSelectedId(id);
      if (place) focusPoint(placePoint(place), MAP_CONFIG.PLACE_ZOOM);
    },
    [places, focusPoint]
  );

  const syncCarousel = (offsetX: number) => {
    const index = Math.round(offsetX / interval);
    const item = carousel[Math.max(0, Math.min(index, carousel.length - 1))];
    if (item && item.place.id !== selectedId) selectPlace(item.place.id);
  };

  const handleCarouselBeginDrag = () => {
    carouselDragRef.current = true;
  };

  const handleCarouselEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!carouselDragRef.current) return;
    carouselDragRef.current = false;
    syncCarousel(event.nativeEvent.contentOffset.x);
  };

  const handleCarouselDragEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!carouselDragRef.current) return;
    if (Math.abs(event.nativeEvent.velocity?.x ?? 0) > 0.05) return;
    carouselDragRef.current = false;
    syncCarousel(event.nativeEvent.contentOffset.x);
  };

  const handleCarouselScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!carouselDragRef.current) return;
    const offsetX = event.nativeEvent.contentOffset.x;
    if (carouselSyncRef.current) clearTimeout(carouselSyncRef.current);
    carouselSyncRef.current = setTimeout(() => {
      if (carouselDragRef.current) {
        carouselDragRef.current = false;
        syncCarousel(offsetX);
      }
    }, CAROUSEL_SYNC_DELAY);
  };

  const handleLocate = async () => {
    setLocationNote(null);
    setLocating(true);
    const result = await getUserLocation();
    setLocating(false);

    if (result.status === 'ok') {
      const point = { latitude: result.latitude, longitude: result.longitude };
      setUserLocation(point);
      fetchPlaces({ lat: point.latitude, lng: point.longitude })
        .then((nearby) => {
          const next: Record<number, number> = {};
          for (const place of nearby) {
            if (place.distanciaM !== null) next[place.id] = place.distanciaM;
          }
          setServerDistances(next);
        })
        .catch(() => setServerDistances({}));
      const closest = visible
        .map((place) => ({ place, km: distanceKm(point, placePoint(place)) }))
        .sort((a, b) => a.km - b.km)[0];
      if (closest) setSelectedId(closest.place.id);
      if (closest && closest.km > NEAR_KM) {
        focusBounds(boundsOf([point, placePoint(closest.place)]));
      } else {
        focusPoint(point, MAP_CONFIG.USER_ZOOM);
      }
      return;
    }

    if (result.status === 'denied') {
      if (isWeb) {
        setLocationNote({
          text: 'Tu navegador bloqueó la ubicación. Permítela desde el candado de la barra de direcciones.',
          needsSettings: false,
        });
      } else if (result.canAskAgain) {
        setLocationNote({
          text: 'Necesitamos tu ubicación para mostrarte lo que tienes cerca. Toca de nuevo y acepta el permiso.',
          needsSettings: false,
        });
      } else {
        setLocationNote({
          text: 'El permiso de ubicación está desactivado. Actívalo en los ajustes de tu teléfono.',
          needsSettings: true,
        });
      }
      return;
    }

    if (result.status === 'off') {
      setLocationNote({
        text: 'La ubicación del teléfono está apagada. Enciéndela para ver lugares cerca de ti.',
        needsSettings: false,
        gpsOff: true,
      });
      return;
    }

    setLocationNote({
      text: 'No pudimos obtener tu ubicación. Revisa que el GPS esté encendido e intenta de nuevo.',
      needsSettings: false,
    });
  };

  const handleTurnOn = async () => {
    if (await turnOnLocation()) handleLocate();
  };

  const urgentPlaces = useMemo(() => {
    const vets = places
      .filter((place) => place.categoria === 'veterinaria' && isInRegion(place))
      .map((place) => ({ place, km: kmFor(place), always: openStatus(place.horario)?.text === 'Abierto 24 h' }));
    return vets
      .sort((a, b) => {
        if (a.always !== b.always) return a.always ? -1 : 1;
        if (a.km !== null && b.km !== null) return a.km - b.km;
        if (Boolean(a.place.telefono) !== Boolean(b.place.telefono)) return a.place.telefono ? -1 : 1;
        return a.place.nombre.localeCompare(b.place.nombre);
      })
      .slice(0, URGENT_COUNT);
  }, [places, kmFor]);
  const hasAllDay = urgentPlaces.some((item) => item.always);

  const retryMap = () => {
    setMapFailed(false);
    setMapKey((value) => value + 1);
  };

  const callPlace = (place: Place) => {
    if (place.telefono) Linking.openURL(`tel:${place.telefono.replace(/[^\d+]/g, '')}`);
  };

  const filtering = filters.category !== 'all' || extraFilterCount(filters) > 0 || onlySaved;
  const noPlaces = !loading && !loadError && places.length === 0;
  const noRegionMatches =
    !loading && !loadError && places.length > 0 && visibleInRegion.length === 0;
  const hasSheet = carousel.length > 0 && !mapFailed && !listMode;
  const bottomOffset = hasSheet ? sheetHeight : sheetBottom - 24;
  const extraFilters = extraFilterCount(filters);

  const openDetail = (place: Place) => {
    setSearchOpen(false);
    setSelectedId(place.id);
    setDetailId(place.id);
    if (!listMode) focusPoint(placePoint(place), MAP_CONFIG.PLACE_ZOOM);
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.column}>
        <View style={StyleSheet.absoluteFill}>
          {mapFailed ? (
            <View style={styles.mapFailed}>
              <StateView
                pose={online ? 'tranquila' : 'sinConexion'}
                size={170}
                title={online ? 'No pudimos cargar el mapa' : 'Sin conexión'}
                message={
                  online
                    ? 'El problema es nuestro, no de tu internet. Inténtalo en un momento.'
                    : 'Revisa tu internet e inténtalo de nuevo. Tus datos siguen guardados.'
                }
                actionLabel="Reintentar"
                onAction={retryMap}
              />
            </View>
          ) : (
            <MapCanvas
              key={mapKey}
              markers={markers}
              selectedId={selectedId}
              userLocation={userLocation}
              route={route}
              camera={camera}
              insets={insetsForMap}
              onSelect={selectPlace}
              onLoadError={() => setMapFailed(true)}
            />
          )}
        </View>

        <View style={styles.header} onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}>
          <TopBar
            title="Mapa"
            onBack={guest ? goBack : undefined}
            ring
            right={
              <View style={styles.headerActions}>
                <IconButton label="Urgencia: veterinarias más cercanas" onPress={() => setUrgentOpen(true)} ring>
                  <IconAlert color={colors.danger} />
                </IconButton>
                <IconButton label="Buscar un lugar o una comuna" onPress={() => setSearchOpen(true)} ring>
                  <IconSearch color={colors.ink} />
                </IconButton>
                <View>
                  <IconButton
                    label={extraFilters > 0 ? `Filtros, ${extraFilters} activos` : 'Filtros'}
                    onPress={() => setFilterOpen(true)}
                    ring
                  >
                    <IconFilter color={colors.ink} />
                  </IconButton>
                  {extraFilters > 0 ? <View style={styles.filterDot} /> : null}
                </View>
              </View>
            }
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            <Chip
              label="Todos"
              selected={filters.category === 'all' && !onlySaved}
              onPress={() => {
                setOnlySaved(false);
                setFilters({ ...filters, category: 'all' });
              }}
              icon={(c) => <IconGrid size={18} color={c} />}
            />
            <Chip
              label="Mis lugares"
              selected={onlySaved}
              onPress={() => setOnlySaved((value) => !value)}
              icon={(c) => <IconBookmark size={18} color={c} filled={onlySaved} />}
            />
            {PLACE_CATEGORIES.map((item) => (
              <Chip
                key={item.key}
                label={item.chip}
                selected={filters.category === item.key}
                onPress={() =>
                  setFilters({ ...filters, category: filters.category === item.key ? 'all' : item.key })
                }
                icon={FILTER_ICONS[item.key].icon}
                iconColor={FILTER_ICONS[item.key].color}
              />
            ))}
          </ScrollView>
        </View>

        {!mapFailed ? (
          <View style={[styles.overlayTop, { top: headerHeight + 12 }]}>
            {loading && places.length === 0 ? (
              <View style={styles.statusCard}>
                <ActivityIndicator color={colors.teal} />
                <Text style={[t.body, { color: colors.inkSoft }]}>Cargando lugares…</Text>
              </View>
            ) : null}

            {loadError ? (
              <View style={styles.statusCard}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[t.rowTitle, { color: colors.ink }]}>
                    {isConnectionError(loadError) ? 'Sin conexión' : 'No pudimos cargar los lugares'}
                  </Text>
                  <Text style={[t.small, { color: colors.inkSoft }]}>
                    {isConnectionError(loadError)
                      ? 'Revisa tu internet e inténtalo de nuevo.'
                      : 'Algo falló de nuestro lado. Inténtalo en un momento.'}
                  </Text>
                </View>
                <TextButton label="Reintentar" onPress={loadPlaces} />
              </View>
            ) : null}

            {noPlaces ? (
              <View style={styles.statusCard}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[t.rowTitle, { color: colors.ink }]}>Aún no hay lugares cargados</Text>
                  <Text style={[t.small, { color: colors.inkSoft }]}>
                    Cuando se agreguen veterinarias y tiendas, aparecerán aquí.
                  </Text>
                </View>
                <TextButton label="Actualizar" onPress={loadPlaces} />
              </View>
            ) : null}

            {noRegionMatches ? (
              <View style={styles.statusCard}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[t.rowTitle, { color: colors.ink }]}>
                    {!filtering
                      ? 'Aún no hay lugares en la región'
                      : onlySaved && saved.length === 0
                        ? 'Guarda tus lugares'
                        : filters.category === 'laboratorio'
                        ? 'Aún no hay laboratorios en el mapa'
                        : 'Sin lugares con estos filtros en la región'}
                  </Text>
                  <Text style={[t.small, { color: colors.inkSoft }]}>
                    {!filtering
                      ? 'Estamos cargando los de la Región de Valparaíso.'
                      : onlySaved && saved.length === 0
                        ? guest
                          ? 'Entra a tu cuenta y guarda los lugares que quieras tener a mano.'
                          : 'Toca un lugar y luego «Guardar» para tenerlo siempre a mano.'
                        : filters.category === 'laboratorio'
                        ? 'Pregunta en tu veterinaria dónde hacen exámenes.'
                        : 'Prueba con otro tipo o quita los filtros.'}
                  </Text>
                </View>
                {!filtering ? (
                  <TextButton label="Actualizar" onPress={loadPlaces} />
                ) : (
                  <TextButton
                    label={onlySaved && saved.length === 0 ? 'Ver todos' : 'Quitar filtros'}
                    onPress={() => {
                      setOnlySaved(false);
                      setFilters(DEFAULT_FILTERS);
                    }}
                  />
                )}
              </View>
            ) : null}

            {locationNote ? (
              <View style={styles.noteCard}>
                <ErrorBox message={locationNote.text} />
                {locationNote.needsSettings ? (
                  <TextButton label="Abrir ajustes" onPress={() => Linking.openSettings()} />
                ) : null}
                {locationNote.gpsOff ? (
                  <View style={styles.noteActions}>
                    {!isWeb ? <TextButton label="Encender ubicación" onPress={handleTurnOn} /> : null}
                    <TextButton
                      label="Elegir mi zona a mano"
                      onPress={() => {
                        setLocationNote(null);
                        setSearchOpen(true);
                      }}
                    />
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}

        {!mapFailed && !listMode ? (
          <Pressable
            onPress={handleLocate}
            disabled={locating}
            accessibilityRole="button"
            accessibilityLabel="Ver lugares cerca de mí"
            style={({ pressed }) => [
              styles.fab,
              { bottom: bottomOffset + SIDE },
              pressed && { opacity: 0.85 },
            ]}
          >
            {locating ? (
              <ActivityIndicator color={colors.onTeal} />
            ) : (
              <IconLocate size={24} color={colors.onTeal} />
            )}
          </Pressable>
        ) : null}

        {!mapFailed && !listMode ? (
          <Pressable
            onPress={() => Linking.openURL(MAP_CONFIG.COPYRIGHT_URL)}
            accessibilityRole="link"
            accessibilityLabel="Datos del mapa de OpenStreetMap. Abrir derechos de autor"
            style={[styles.attribution, { bottom: bottomOffset }]}
          >
            <View style={styles.attributionPill}>
              <Text style={[t.tiny, { color: colors.inkLabel }]}>{MAP_CONFIG.ATTRIBUTION}</Text>
            </View>
          </Pressable>
        ) : null}

        {hasSheet ? (
          <View
            style={[styles.sheet, { paddingBottom: sheetBottom }]}
            onLayout={(e) => setSheetHeight(e.nativeEvent.layout.height)}
          >
            <View style={styles.handle} />
            <View style={styles.sheetHeader}>
              <Text style={[t.label, { color: colors.inkLabel, flex: 1 }]}>
                {carousel.length === 1 ? '1 lugar' : `${carousel.length} lugares`}
                {userLocation ? ' · de más cerca a más lejos' : ''}
              </Text>
              <TextButton
                label="Ver lista"
                onPress={() => setListMode(true)}
                icon={<IconList size={18} color={colors.teal} />}
              />
            </View>
            <FlatList
              ref={listRef}
              data={carousel}
              keyExtractor={(item) => String(item.place.id)}
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={interval}
              snapToAlignment="start"
              decelerationRate="fast"
              contentContainerStyle={styles.carousel}
              ItemSeparatorComponent={() => <View style={{ width: CARD_GAP }} />}
              onScrollBeginDrag={handleCarouselBeginDrag}
              onMomentumScrollEnd={handleCarouselEnd}
              onScrollEndDrag={handleCarouselDragEnd}
              onScroll={handleCarouselScroll}
              scrollEventThrottle={32}
              renderItem={({ item }) => (
                <PlaceCard
                  place={item.place}
                  selected={item.place.id === selectedId}
                  width={cardWidth}
                  km={item.km}
                  showCall={!isWeb && Boolean(item.place.telefono)}
                  onPress={() => {
                    setSelectedId(item.place.id);
                    setDetailId(item.place.id);
                  }}
                  onDirections={() => Linking.openURL(googleMapsDirectionsUrl(item.place))}
                  onCall={() => callPlace(item.place)}
                />
              )}
            />
          </View>
        ) : null}

        {listMode && !mapFailed ? (
          <View style={[styles.listOverlay, { top: headerHeight }]}>
            <FlatList
              data={carousel}
              keyExtractor={(item) => String(item.place.id)}
              contentContainerStyle={[styles.listContent, { paddingBottom: sheetBottom + 72 }]}
              ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
              ListHeaderComponent={
                <View style={styles.listHead}>
                  <Text style={[t.small, { color: colors.inkSoft, flex: 1 }]}>
                    {carousel.length === 1 ? '1 lugar' : `${carousel.length} lugares`}
                    {userLocation && carousel.length > 0 ? ' · de más cerca a más lejos' : ''}
                  </Text>
                  <TextButton label="¿Falta un lugar?" onPress={() => navigation.navigate('SuggestPlace')} />
                </View>
              }
              ListEmptyComponent={
                loading ? null : filtering ? (
                  <StateView
                    pose="buscando"
                    size={150}
                    title="No hay lugares con estos filtros"
                    message="Prueba con más distancia o quita un filtro."
                    actionLabel="Quitar filtros"
                    onAction={() => {
                      setOnlySaved(false);
                      setFilters(DEFAULT_FILTERS);
                    }}
                    style={{ paddingTop: 24 }}
                  />
                ) : (
                  <StateView
                    pose="buscando"
                    size={150}
                    title="Aún no hay lugares cargados"
                    message="Cuando se agreguen veterinarias y tiendas, aparecerán aquí."
                    actionLabel="Actualizar"
                    onAction={loadPlaces}
                    style={{ paddingTop: 24 }}
                  />
                )
              }
              renderItem={({ item }) => (
                <PlaceListRow place={item.place} km={item.km} onPress={() => openDetail(item.place)} />
              )}
            />
            <View style={[styles.listFooter, { bottom: sheetBottom - 8 }]}>
              <PrimaryButton
                label="Ver mapa"
                onPress={() => setListMode(false)}
                icon={<IconMapPin size={20} color={colors.onTeal} />}
                style={{ paddingHorizontal: 28, height: 52, borderRadius: radii.round }}
              />
            </View>
          </View>
        ) : null}

        {searchOpen ? (
          <MapSearch
            places={places}
            kmFor={kmFor}
            onClose={() => setSearchOpen(false)}
            onPick={openDetail}
          />
        ) : null}
      </View>

      <TourTip tab="Map" bottom={140} />

      <MapFilterSheet
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        filters={filters}
        onChange={setFilters}
        count={carousel.length}
        hasLocation={userLocation !== null}
      />

      <BottomSheet
        visible={detailPlace !== null}
        onClose={() => setDetailId(null)}
        title={shownPlace?.nombre}
      >
        {shownPlace ? (
          <View style={{ gap: 14, paddingTop: 4 }}>
            <DetailLine label="Tipo" value={placeCategoryInfo(shownPlace.categoria).label} />
            <DetailLine label="Dirección" value={shownPlace.direccion} />
            {shownPlace.telefono ? <DetailLine label="Teléfono" value={shownPlace.telefono} /> : null}
            {shownPlace.horario ? <DetailLine label="Horario" value={shownPlace.horario} /> : null}
            {shownKm !== null ? (
              <DetailLine label="Distancia" value={`A ${formatDistance(shownKm)} de ti`} />
            ) : null}
            <PrimaryButton
              label="Cómo llegar"
              onPress={() => Linking.openURL(googleMapsDirectionsUrl(shownPlace))}
              icon={<IconNavigation color={colors.onTeal} size={20} />}
              style={{ height: 52, borderRadius: radii.button }}
            />
            {shownPlace.telefono && !isWeb ? (
              <GhostButton
                label="Llamar"
                onPress={() => callPlace(shownPlace)}
                style={{ height: 52, borderRadius: radii.button }}
              />
            ) : null}
            <GhostButton
              label={saved.includes(shownPlace.id) ? 'Guardado en tus lugares' : 'Guardar'}
              onPress={() => {
                if (guest) {
                  setSignInOpen(true);
                  return;
                }
                toggleSaved(shownPlace.id).catch((error) =>
                  toast.show(error instanceof Error ? error.message : 'No pudimos guardar el lugar.')
                );
              }}
              style={{ height: 52, borderRadius: radii.button }}
            />
            <View style={styles.noteActions}>
              <TextButton
                label="Reseñas en Google Maps"
                onPress={() => Linking.openURL(googleMapsPlaceUrl(shownPlace))}
              />
              <TextButton label="Compartir" onPress={() => sharePlace(shownPlace)} />
              <TextButton
                label="Reportar un problema"
                color={colors.inkSoft}
                onPress={() => {
                  setDetailId(null);
                  navigation.navigate('ReportPlace', {
                    placeId: shownPlace.id,
                    name: shownPlace.nombre,
                    address: shownPlace.direccion,
                  });
                }}
              />
            </View>
          </View>
        ) : null}
      </BottomSheet>

      <BottomSheet visible={signInOpen} onClose={() => setSignInOpen(false)} title="Guarda tus lugares">
        <View style={{ gap: 12 }}>
          <Text style={[t.body, { color: colors.inkSoft }]}>
            Tus lugares guardados quedan en tu cuenta, junto a tus mascotas. Crea una en un minuto o
            entra si ya tienes.
          </Text>
          <PrimaryButton
            label="Crear cuenta"
            onPress={() => {
              setSignInOpen(false);
              navigation.navigate('Register');
            }}
          />
          <GhostButton
            label="Ya tengo cuenta"
            onPress={() => {
              setSignInOpen(false);
              navigation.navigate('Login');
            }}
          />
          <TextButton label="Ahora no" onPress={() => setSignInOpen(false)} style={{ alignSelf: 'center' }} />
        </View>
      </BottomSheet>

      <BottomSheet visible={urgentOpen} onClose={() => setUrgentOpen(false)} title="Urgencia">
        <View style={{ gap: 12, paddingTop: 4 }}>
          <Text style={[t.body, { color: colors.ink }]}>
            {hasAllDay
              ? 'Estas atienden las 24 horas. Si es grave, llama antes de salir para que te esperen.'
              : 'Aún no hay urgencias 24 h en el mapa. Llama antes de salir: estas son las veterinarias más cercanas.'}
          </Text>
          {!userLocation ? (
            <TextButton
              label="Usar mi ubicación para ordenarlas"
              onPress={() => {
                setUrgentOpen(false);
                handleLocate();
              }}
            />
          ) : null}
          <View style={styles.urgentList}>
            {urgentPlaces.map(({ place, km }, index) => (
              <View key={place.id} style={[styles.urgentRow, index > 0 && styles.urgentDivider]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text numberOfLines={1} style={[t.rowTitle, { color: colors.ink }]}>
                    {place.nombre}
                  </Text>
                  <Text numberOfLines={1} style={[t.small, { color: colors.inkSoft }]}>
                    {km !== null ? `${formatDistance(km)} · ` : ''}
                    {place.telefono ?? 'Sin teléfono registrado'}
                  </Text>
                </View>
                {place.telefono && !isWeb ? (
                  <IconButton label={`Llamar a ${place.nombre}`} onPress={() => callPlace(place)} ring>
                    <IconPhone color={colors.danger} />
                  </IconButton>
                ) : null}
                <IconButton
                  label={`Cómo llegar a ${place.nombre}`}
                  onPress={() => Linking.openURL(googleMapsDirectionsUrl(place))}
                  ring
                >
                  <IconNavigation color={colors.teal} />
                </IconButton>
              </View>
            ))}
          </View>
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  listHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  noteActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  urgentList: {
    backgroundColor: colors.ground,
    borderRadius: radii.row,
    paddingHorizontal: 12,
  },
  urgentRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  urgentDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.ground,
  },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: colors.ground,
    overflow: 'hidden',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingBottom: 14,
    backgroundColor: colors.ground,
  },
  chips: {
    paddingHorizontal: SIDE,
    paddingTop: 4,
    gap: 8,
  },
  mapFailed: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: colors.ground,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 10,
    height: 10,
    borderRadius: radii.round,
    backgroundColor: colors.teal,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: SIDE,
    paddingRight: 8,
    marginBottom: 4,
  },
  listOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.ground,
  },
  listContent: {
    paddingHorizontal: SIDE,
    paddingTop: 4,
  },
  listFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  overlayTop: {
    position: 'absolute',
    left: SIDE,
    right: SIDE,
    gap: 8,
    pointerEvents: 'box-none',
  },
  statusCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  noteCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.row,
    padding: 12,
    gap: 4,
  },
  fab: {
    position: 'absolute',
    right: SIDE,
    width: 48,
    height: 48,
    borderRadius: radii.round,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    ...fabShadow,
  },
  attribution: {
    position: 'absolute',
    left: 0,
    right: 76,
    minHeight: 44,
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  attributionPill: {
    alignSelf: 'flex-start',
    minHeight: 24,
    paddingHorizontal: 8,
    justifyContent: 'center',
    borderRadius: radii.chip,
    backgroundColor: colors.surface,
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    minHeight: SHEET_BODY,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.card,
    borderTopRightRadius: radii.card,
    ...sheetShadow,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: radii.round,
    backgroundColor: colors.line,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 12,
  },
  carousel: {
    paddingHorizontal: SIDE,
  },
  card: {
    borderRadius: radii.field,
    backgroundColor: colors.ground,
    borderWidth: 2,
    padding: 14,
    gap: 14,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  glyph: {
    width: 52,
    height: 52,
    borderRadius: radii.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: {
    flex: 1,
    minWidth: 0,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radii.round,
  },
  cardDistance: {
    alignItems: 'flex-end',
    gap: 2,
  },
  cardButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  directions: {
    flex: 1,
    height: 48,
    borderRadius: radii.round,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  call: {
    width: 48,
    height: 48,
    borderRadius: radii.round,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
