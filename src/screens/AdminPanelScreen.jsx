import { useState, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  Modal,
  Alert,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import api from "../services/api";
import AppHeader from "../components/AppHeader";
import { useAuth } from "../context/AuthContext";
import { COLORS } from "../utils/theme";

const INITIAL_ITEM_FORM = {
  codigo: "",
  nombre: "",
  deporte: "",
  estadoFisico: "NUEVO",
  cantidadTotal: "10",
};

const AdminPanelScreen = () => {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState("ITEMS");

  // Estados de datos
  const [items, setItems] = useState([]);
  const [loans, setLoans] = useState([]);
  const [users, setUsers] = useState([]);

  // Estados de carga y retroalimentación
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Sección B4.1: Alta y Edición de Ítems (Modal)
  const [itemModalVisible, setItemModalVisible] = useState(false);
  const [itemForm, setItemForm] = useState(INITIAL_ITEM_FORM);
  const [editingItemId, setEditingItemId] = useState(null);
  const [modalError, setModalError] = useState("");
  const [itemSearch, setItemSearch] = useState("");
  const [submittingItem, setSubmittingItem] = useState(false);

  // Sección B4.2: Recepción de Material
  const [returnInputs, setReturnInputs] = useState({});
  const [processingLoanId, setProcessingLoanId] = useState(null);

  // Sección B4.3: Gestión de Usuarios
  const [userSearch, setUserSearch] = useState("");
  const [updatingUserId, setUpdatingUserId] = useState(null);

  const showFeedback = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 4000);
  };

  const fetchAllAdminData = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError("");

      const [itemsRes, loansRes, usersRes] = await Promise.all([
        api.get("/api/sports/items"),
        api.get("/api/sports/loans"),
        api.get("/api/users"),
      ]);

      const itemsList = Array.isArray(itemsRes.data)
        ? itemsRes.data
        : itemsRes.data.items || [];
      const loansList = Array.isArray(loansRes.data)
        ? loansRes.data
        : loansRes.data.loans || [];
      const usersList = Array.isArray(usersRes.data)
        ? usersRes.data
        : usersRes.data.users || [];

      setItems(itemsList);
      setLoans(loansList);
      setUsers(usersList);
    } catch (err) {
      setError(
        err.customMessage ||
          "Error al cargar los datos de Coordinación Deportiva.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchAllAdminData();
    }, []),
  );

  // --- MANEJADORES SECCIÓN B4.1: ALTA Y EDICIÓN DE ÍTEMS ---
  const handleOpenNewItem = () => {
    setEditingItemId(null);
    setItemForm(INITIAL_ITEM_FORM);
    setModalError("");
    setItemModalVisible(true);
  };

  const handleSelect = (item) => {
    setEditingItemId(item.id);
    setItemForm({
      codigo: item.codigo || "",
      nombre: item.nombre || "",
      deporte: item.deporte || "",
      estadoFisico: item.estadoFisico || "BUENO",
      cantidadTotal: String(item.cantidadTotal ?? item.disponibles ?? 1),
    });
    setModalError("");
    setItemModalVisible(true);
  };

  const handleChange = (name, value) => {
    setItemForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    setModalError("");

    const total = Number(itemForm.cantidadTotal);
    if (
      !itemForm.codigo.trim() ||
      !itemForm.nombre.trim() ||
      !itemForm.deporte.trim()
    ) {
      setModalError("Código, nombre y disciplina deportiva son obligatorios.");
      return;
    }
    if (!total || total < 1) {
      setModalError("La cantidad total debe ser mayor o igual a 1.");
      return;
    }

    try {
      setSubmittingItem(true);
      if (editingItemId) {
        await api.patch(`/api/sports/items/${editingItemId}`, {
          nombre: itemForm.nombre.trim(),
          deporte: itemForm.deporte.trim(),
          estadoFisico: itemForm.estadoFisico,
          cantidadTotal: total,
        });
        showFeedback(`Artículo "${itemForm.nombre.trim()}" actualizado.`);
      } else {
        await api.post("/api/sports/items", {
          codigo: itemForm.codigo.trim().toUpperCase(),
          nombre: itemForm.nombre.trim(),
          deporte: itemForm.deporte.trim(),
          estadoFisico: itemForm.estadoFisico,
          cantidadTotal: total,
        });
        showFeedback(`Artículo "${itemForm.nombre.trim()}" registrado.`);
      }

      setItemModalVisible(false);
      setEditingItemId(null);
      setItemForm(INITIAL_ITEM_FORM);
      await fetchAllAdminData();
    } catch (err) {
      setModalError(
        err.customMessage || "No se pudo guardar el artículo deportivo.",
      );
    } finally {
      setSubmittingItem(false);
    }
  };

  // --- MANEJADORES SECCIÓN B4.2: RECEPCIÓN DE MATERIAL ---
  const handleReturnFieldChange = (loanId, field, value) => {
    setReturnInputs((prev) => ({
      ...prev,
      [loanId]: {
        estadoDevolucion: prev[loanId]?.estadoDevolucion || "BUENO",
        notas: prev[loanId]?.notas || "",
        [field]: value,
      },
    }));
  };

  const handleReturn = async (loanId) => {
    setError("");
    const currentInput = returnInputs[loanId] || {
      estadoDevolucion: "BUENO",
      notas: "",
    };

    try {
      setProcessingLoanId(loanId);
      await api.patch(`/api/sports/loans/${loanId}/return`, {
        estadoDevolucion: currentInput.estadoDevolucion,
        notas: currentInput.notas.trim() || "Entregado sin observaciones",
      });

      showFeedback(`Devolución del folio #${loanId} registrada correctamente.`);
      await fetchAllAdminData();
    } catch (err) {
      setError(
        err.customMessage || "No se pudo procesar la recepción del material.",
      );
    } finally {
      setProcessingLoanId(null);
    }
  };

  // --- MANEJADORES SECCIÓN B4.3: GESTIÓN DE USUARIOS ---
  const handleRoleChange = async (userId, newRole) => {
    setError("");
    try {
      setUpdatingUserId(userId);
      await api.patch(`/api/users/${userId}/role`, { rol: newRole });
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, rol: newRole } : u)),
      );
      showFeedback(`Rol actualizado a ${newRole}.`);
    } catch (err) {
      setError(
        err.customMessage || "No se pudo actualizar el rol del usuario.",
      );
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleRemoveUser = (targetUser) => {
    const isSelf = Number(targetUser.id) === Number(currentUser?.id);
    if (isSelf) return;

    Alert.alert(
      "Confirmar baja",
      `¿Seguro que deseas dar de baja o eliminar al usuario "${targetUser.nombre}" (${targetUser.email})?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Dar de baja",
          style: "destructive",
          onPress: async () => {
            setError("");
            try {
              setUpdatingUserId(targetUser.id);
              const { data } = await api.delete(`/api/users/${targetUser.id}`);

              if (data?.user && data.user.activo === false) {
                setUsers((prev) =>
                  prev.map((u) =>
                    u.id === targetUser.id ? { ...u, activo: false } : u,
                  ),
                );
              } else {
                setUsers((prev) => prev.filter((u) => u.id !== targetUser.id));
              }

              showFeedback(
                `Usuario "${targetUser.nombre}" dado de baja correctamente.`,
              );
            } catch (err) {
              setError(
                err.customMessage ||
                  "No se pudo dar de baja al usuario. Verifica que no tenga préstamos activos.",
              );
            } finally {
              setUpdatingUserId(null);
            }
          },
        },
      ],
    );
  };

  // Filtros locales
  const filteredItems = items.filter((item) => {
    const q = itemSearch.toLowerCase();
    return (
      item.codigo?.toLowerCase().includes(q) ||
      item.nombre?.toLowerCase().includes(q) ||
      item.deporte?.toLowerCase().includes(q)
    );
  });

  const activeLoans = loans.filter((l) => l.estatus === "ACTIVO");

  const filteredUsers = users.filter((u) => {
    const q = userSearch.toLowerCase();
    return (
      u.nombre?.toLowerCase().includes(q) ||
      u.matricula?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q)
    );
  });

  const formatDateTime = (isoString) => {
    if (!isoString) return "Reciente";
    return new Date(isoString).toLocaleString("es-MX", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusBadgeStyle = (estado = "BUENO") => {
    const key = estado.toUpperCase();
    if (key === "NUEVO") return { bg: COLORS.navyLight, text: COLORS.navy };
    if (key === "DESGASTADO")
      return { bg: COLORS.redSoft, text: COLORS.redAccent };
    return { bg: "#dcfce7", text: "#15803d" };
  };

  // --- RENDERIZADO DE TARJETAS POR SECCIÓN ---
  const renderItemCard = ({ item }) => {
    const badge = getStatusBadgeStyle(item.estadoFisico);
    return (
      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.codeKicker}>{item.codigo}</Text>
            <Text style={styles.cardTitle}>{item.nombre}</Text>
            <Text style={styles.cardSub}>{item.deporte}</Text>
          </View>

          <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.statusBadgeText, { color: badge.text }]}>
              {item.estadoFisico || "BUENO"}
            </Text>
          </View>
        </View>

        <View style={styles.cardFooterRow}>
          <Text style={styles.stockLabel}>
            Disponibles:{" "}
            <Text style={styles.stockBold}>
              {item.disponibles}
              {item.cantidadTotal != null ? ` / ${item.cantidadTotal}` : ""}
            </Text>
          </Text>

          <Pressable style={styles.editBtn} onPress={() => handleSelect(item)}>
            <Text style={styles.editBtnText}>Editar</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const renderReturnCard = ({ item: loan }) => {
    const id = loan.loanId ?? loan.id;
    const itemName =
      typeof loan.item === "object" ? loan.item?.nombre : loan.item;
    const userName =
      typeof loan.usuario === "object" ? loan.usuario?.nombre : loan.usuario;
    const rowState = returnInputs[id] || {
      estadoDevolucion: "BUENO",
      notas: "",
    };
    const isProcessing = processingLoanId === id;

    return (
      <View style={[styles.card, styles.cardAccentNavy]}>
        <View style={styles.cardTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.codeKicker}>FOLIO #{id}</Text>
            <Text style={styles.cardTitle}>
              {itemName} (x{loan.cantidad})
            </Text>
            <Text style={styles.cardSub}>
              {userName || "Estudiante UTR"} ·{" "}
              {loan.canchaOActividad || "Campus UTR"}
            </Text>
            <Text style={styles.dateHint}>
              Salida: {formatDateTime(loan.horaSalida)}
            </Text>
          </View>
        </View>

        <View style={styles.returnControlsBox}>
          <Text style={styles.controlLabel}>Estado de devolución:</Text>
          <View style={styles.pillToggleRow}>
            <Pressable
              style={[
                styles.togglePill,
                rowState.estadoDevolucion === "BUENO" && styles.togglePillGood,
              ]}
              onPress={() =>
                handleReturnFieldChange(id, "estadoDevolucion", "BUENO")
              }
            >
              <Text
                style={[
                  styles.togglePillText,
                  rowState.estadoDevolucion === "BUENO" &&
                    styles.togglePillTextActive,
                ]}
              >
                BUENO
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.togglePill,
                rowState.estadoDevolucion === "DANADO" &&
                  styles.togglePillDamaged,
              ]}
              onPress={() =>
                handleReturnFieldChange(id, "estadoDevolucion", "DANADO")
              }
            >
              <Text
                style={[
                  styles.togglePillText,
                  rowState.estadoDevolucion === "DANADO" &&
                    styles.togglePillTextActive,
                ]}
              >
                DAÑADO
              </Text>
            </Pressable>
          </View>

          <TextInput
            style={styles.notesInput}
            placeholder="Notas u observaciones (opcional)..."
            placeholderTextColor={COLORS.textMuted}
            value={rowState.notas}
            onChangeText={(text) => handleReturnFieldChange(id, "notas", text)}
          />

          <Pressable
            style={[styles.receiveBtn, isProcessing && { opacity: 0.7 }]}
            disabled={isProcessing}
            onPress={() => handleReturn(id)}
          >
            {isProcessing ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.receiveBtnText}>Recibir Material</Text>
            )}
          </Pressable>
        </View>
      </View>
    );
  };

  const renderUserCard = ({ item: u }) => {
    const isSelf = Number(u.id) === Number(currentUser?.id);
    const isUpdating = updatingUserId === u.id;

    return (
      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>
              {u.nombre} {isSelf ? "(Tú)" : ""}
            </Text>
            <Text style={styles.codeKicker}>
              {u.matricula || "Sin matrícula"}
            </Text>
            <Text style={styles.cardSub}>{u.email}</Text>
          </View>

          <View style={styles.activeStatusRow}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor:
                    u.activo === false ? "#94a3b8" : COLORS.emerald,
                },
              ]}
            />
            <Text
              style={[
                styles.activeStatusText,
                { color: u.activo === false ? "#94a3b8" : COLORS.emerald },
              ]}
            >
              {u.activo === false ? "Inactivo" : "Activo"}
            </Text>
          </View>
        </View>

        <View style={styles.cardFooterRow}>
          <Text style={styles.stockLabel}>Permisos de acceso:</Text>

          <View style={styles.roleSwitchGroup}>
            <Pressable
              style={[
                styles.roleOptionBtn,
                u.rol === "USER" && styles.roleOptionUserActive,
              ]}
              disabled={isUpdating || isSelf || u.rol === "USER"}
              onPress={() => handleRoleChange(u.id, "USER")}
            >
              <Text
                style={[
                  styles.roleOptionText,
                  u.rol === "USER" && styles.roleOptionTextWhite,
                ]}
              >
                USER
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.roleOptionBtn,
                u.rol === "ADMIN" && styles.roleOptionAdminActive,
              ]}
              disabled={isUpdating || isSelf || u.rol === "ADMIN"}
              onPress={() => handleRoleChange(u.id, "ADMIN")}
            >
              <Text
                style={[
                  styles.roleOptionText,
                  u.rol === "ADMIN" && styles.roleOptionTextWhite,
                ]}
              >
                ADMIN
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.userDangerRow}>
          <Pressable
            style={[
              styles.dangerBtn,
              (isUpdating || isSelf) && styles.dangerBtnDisabled,
            ]}
            disabled={isUpdating || isSelf}
            onPress={() => handleRemoveUser(u)}
          >
            <Text style={styles.dangerBtnText}>
              {isUpdating ? "Procesando..." : "Dar de baja"}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const listData =
    activeTab === "ITEMS"
      ? filteredItems
      : activeTab === "RETURNS"
        ? activeLoans
        : filteredUsers;

  const renderActiveItem =
    activeTab === "ITEMS"
      ? renderItemCard
      : activeTab === "RETURNS"
        ? renderReturnCard
        : renderUserCard;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <AppHeader />

      <FlatList
        data={loading ? [] : listData}
        keyExtractor={(item, idx) =>
          `${activeTab}-${item.loanId ?? item.id ?? idx}`
        }
        renderItem={renderActiveItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchAllAdminData(true)}
            colors={[COLORS.navy]}
          />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.headerBlock}>
              <Text style={styles.kicker}>PANEL DE COORDINACIÓN DEPORTIVA</Text>
              <Text style={styles.pageTitle}>Administración</Text>
              <Text style={styles.pageSub}>
                Gestión de inventario, devoluciones y roles UTR.
              </Text>
            </View>

            {successMsg ? (
              <View style={styles.successBox}>
                <Text style={styles.successText}>{successMsg}</Text>
              </View>
            ) : null}

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* 3 Pestañas de Sección (B4.1, B4.2, B4.3) */}
            <View style={styles.tabsBar}>
              <Pressable
                style={[
                  styles.tabBtn,
                  activeTab === "ITEMS" && styles.tabBtnActive,
                ]}
                onPress={() => setActiveTab("ITEMS")}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === "ITEMS" && styles.tabTextActive,
                  ]}
                >
                  1. Ítems ({items.length})
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.tabBtn,
                  activeTab === "RETURNS" && styles.tabBtnActive,
                ]}
                onPress={() => setActiveTab("RETURNS")}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === "RETURNS" && styles.tabTextActive,
                  ]}
                >
                  2. Recepción ({activeLoans.length})
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.tabBtn,
                  activeTab === "USERS" && styles.tabBtnActive,
                ]}
                onPress={() => setActiveTab("USERS")}
              >
                <Text
                  style={[
                    styles.tabText,
                    activeTab === "USERS" && styles.tabTextActive,
                  ]}
                >
                  3. Usuarios ({users.length})
                </Text>
              </Pressable>
            </View>

            {/* Controles Superiores Contextuales por Pestaña */}
            {activeTab === "ITEMS" && (
              <View style={styles.subHeaderPanel}>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Buscar por código o nombre..."
                  placeholderTextColor={COLORS.textMuted}
                  value={itemSearch}
                  onChangeText={setItemSearch}
                />
                <Pressable style={styles.addBtn} onPress={handleOpenNewItem}>
                  <Text style={styles.addBtnText}>+ Nuevo Ítem</Text>
                </Pressable>
              </View>
            )}

            {activeTab === "RETURNS" && (
              <View style={styles.returnsBanner}>
                <Text style={styles.returnsBannerTitle}>
                  Préstamos activos pendientes
                </Text>
                <View style={styles.pendingPill}>
                  <Text style={styles.pendingPillText}>
                    {activeLoans.length} por recibir
                  </Text>
                </View>
              </View>
            )}

            {activeTab === "USERS" && (
              <View style={styles.subHeaderPanel}>
                <TextInput
                  style={[styles.searchInput, { flex: 1 }]}
                  placeholder="Buscar por nombre o matrícula..."
                  placeholderTextColor={COLORS.textMuted}
                  value={userSearch}
                  onChangeText={setUserSearch}
                />
              </View>
            )}

            {loading ? (
              <ActivityIndicator
                size="large"
                color={COLORS.navy}
                style={{ marginVertical: 28 }}
              />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          !loading ? (
            <Text style={styles.emptyText}>
              {activeTab === "ITEMS"
                ? "No se encontraron artículos registrados."
                : activeTab === "RETURNS"
                  ? "No hay préstamos activos pendientes de devolución."
                  : "No se encontraron usuarios con ese criterio."}
            </Text>
          ) : null
        }
      />

      {/* Modal B4.1: Alta y Edición de Ítems */}
      <Modal
        visible={itemModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setItemModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.codeKicker}>
                  {editingItemId
                    ? `EDITANDO ÍTEM #${editingItemId}`
                    : "NUEVO REGISTRO"}
                </Text>
                <Text style={styles.modalTitle}>Datos del ítem</Text>
              </View>
              <Pressable onPress={() => setItemModalVisible(false)}>
                <Text style={styles.closeBtn}>✕</Text>
              </Pressable>
            </View>

            {modalError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{modalError}</Text>
              </View>
            ) : null}

            <Text style={styles.inputLabel}>Código</Text>
            <TextInput
              style={[
                styles.modalInput,
                editingItemId && {
                  backgroundColor: "#f1f5f9",
                  color: COLORS.textMuted,
                },
              ]}
              placeholder="Ej. DEP-13"
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="characters"
              editable={!editingItemId}
              value={itemForm.codigo}
              onChangeText={(text) => handleChange("codigo", text)}
            />

            <Text style={styles.inputLabel}>Nombre del artículo</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Ej. Balón medicinal"
              placeholderTextColor={COLORS.textMuted}
              value={itemForm.nombre}
              onChangeText={(text) => handleChange("nombre", text)}
            />

            <Text style={styles.inputLabel}>Deporte / Disciplina</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Ej. Fútbol, Básquetbol, Atletismo"
              placeholderTextColor={COLORS.textMuted}
              value={itemForm.deporte}
              onChangeText={(text) => handleChange("deporte", text)}
            />

            <Text style={styles.inputLabel}>Estado Físico</Text>
            <View style={styles.pillToggleRow}>
              {["NUEVO", "BUENO", "DESGASTADO"].map((estado) => {
                const selected = itemForm.estadoFisico === estado;
                return (
                  <Pressable
                    key={estado}
                    style={[
                      styles.stateOptionPill,
                      selected && styles.stateOptionPillActive,
                    ]}
                    onPress={() => handleChange("estadoFisico", estado)}
                  >
                    <Text
                      style={[
                        styles.stateOptionText,
                        selected && styles.stateOptionTextActive,
                      ]}
                    >
                      {estado}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.inputLabel, { marginTop: 10 }]}>
              Cantidad Total
            </Text>
            <TextInput
              style={styles.modalInput}
              keyboardType="number-pad"
              value={itemForm.cantidadTotal}
              onChangeText={(text) => handleChange("cantidadTotal", text)}
            />

            <View style={styles.modalActions}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setItemModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </Pressable>

              <Pressable
                style={[styles.saveBtn, submittingItem && { opacity: 0.7 }]}
                disabled={submittingItem}
                onPress={handleSubmit}
              >
                {submittingItem ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.saveBtnText}>
                    {editingItemId ? "Actualizar" : "Guardar Ítem"}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.bgPage },
  listContent: { padding: 16, paddingBottom: 36 },
  headerBlock: { marginBottom: 12 },
  kicker: { fontSize: 11, fontWeight: "800", color: COLORS.redAccent },
  pageTitle: { fontSize: 22, fontWeight: "800", color: COLORS.navy },
  pageSub: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  tabsBar: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    marginBottom: 14,
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabBtnActive: { borderBottomColor: COLORS.crimson },
  tabText: { fontSize: 12, fontWeight: "700", color: COLORS.textMuted },
  tabTextActive: { color: COLORS.navy, fontWeight: "800" },
  subHeaderPanel: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: COLORS.textMain,
  },
  addBtn: {
    backgroundColor: COLORS.crimson,
    paddingHorizontal: 14,
    borderRadius: 10,
    justifyContent: "center",
  },
  addBtnText: { color: COLORS.white, fontWeight: "700", fontSize: 13 },
  returnsBanner: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  returnsBannerTitle: { fontSize: 13, fontWeight: "700", color: COLORS.navy },
  pendingPill: {
    backgroundColor: COLORS.redSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pendingPillText: { fontSize: 11, fontWeight: "800", color: COLORS.redAccent },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: 12,
    elevation: 1,
  },
  cardAccentNavy: { borderTopWidth: 3, borderTopColor: COLORS.navy },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  codeKicker: { fontSize: 11, fontWeight: "800", color: COLORS.redAccent },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.navy,
    marginTop: 2,
  },
  cardSub: { fontSize: 13, color: COLORS.textMuted, marginTop: 2 },
  dateHint: { fontSize: 11, color: COLORS.textMuted, marginTop: 3 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusBadgeText: { fontSize: 10, fontWeight: "800" },
  cardFooterRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stockLabel: { fontSize: 13, color: COLORS.textMuted },
  stockBold: { fontWeight: "800", color: COLORS.navy },
  editBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.white,
  },
  editBtnText: { fontSize: 12, fontWeight: "700", color: COLORS.navy },
  returnControlsBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    gap: 8,
  },
  controlLabel: { fontSize: 12, fontWeight: "700", color: COLORS.textMain },
  pillToggleRow: { flexDirection: "row", gap: 8 },
  togglePill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    backgroundColor: COLORS.bgPage,
  },
  togglePillGood: {
    backgroundColor: COLORS.emerald,
    borderColor: COLORS.emerald,
  },
  togglePillDamaged: {
    backgroundColor: COLORS.crimson,
    borderColor: COLORS.crimson,
  },
  togglePillText: { fontSize: 12, fontWeight: "800", color: COLORS.textMuted },
  togglePillTextActive: { color: COLORS.white },
  notesInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: COLORS.textMain,
  },
  receiveBtn: {
    backgroundColor: COLORS.navy,
    paddingVertical: 11,
    borderRadius: 9,
    alignItems: "center",
    marginTop: 2,
  },
  receiveBtnText: { color: COLORS.white, fontWeight: "700", fontSize: 13 },
  activeStatusRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  activeStatusText: { fontSize: 12, fontWeight: "700" },
  roleSwitchGroup: { flexDirection: "row", gap: 6 },
  roleOptionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgPage,
  },
  roleOptionUserActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  roleOptionAdminActive: {
    backgroundColor: COLORS.crimson,
    borderColor: COLORS.crimson,
  },
  roleOptionText: { fontSize: 11, fontWeight: "800", color: COLORS.textMuted },
  roleOptionTextWhite: { color: COLORS.white },
  userDangerRow: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    alignItems: "flex-end",
  },
  dangerBtn: {
    backgroundColor: COLORS.redSoft,
    borderWidth: 1,
    borderColor: "#fecaca",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  dangerBtnDisabled: {
    opacity: 0.45,
  },
  dangerBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.redAccent,
  },
  successBox: {
    backgroundColor: COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: "#a7f3d0",
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  successText: { color: COLORS.emerald, fontSize: 13, fontWeight: "700" },
  errorBox: {
    backgroundColor: COLORS.redSoft,
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  errorText: { color: COLORS.redAccent, fontSize: 13, fontWeight: "600" },
  emptyText: {
    textAlign: "center",
    color: COLORS.textMuted,
    marginTop: 28,
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(9, 25, 47, 0.65)",
    justifyContent: "center",
    padding: 18,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    borderTopWidth: 4,
    borderTopColor: COLORS.crimson,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  modalTitle: { fontSize: 19, fontWeight: "800", color: COLORS.navy },
  closeBtn: { fontSize: 18, color: COLORS.textMuted, padding: 4 },
  inputLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textMain,
    marginBottom: 5,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.textMain,
    marginBottom: 10,
  },
  stateOptionPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  stateOptionPillActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  stateOptionText: { fontSize: 11, fontWeight: "800", color: COLORS.textMuted },
  stateOptionTextActive: { color: COLORS.white },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 14 },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  cancelBtnText: { color: "#334155", fontWeight: "700", fontSize: 14 },
  saveBtn: {
    flex: 1,
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  saveBtnText: { color: COLORS.white, fontWeight: "700", fontSize: 14 },
});

export default AdminPanelScreen;
