import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    FormControl,
    IconButton,
    InputAdornment,
    InputLabel,
    LinearProgress,
    MenuItem,
    OutlinedInput,
    Paper,
    Select,
    Snackbar,
    Stack,
    Tab,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Tabs,
    TextField,
    Tooltip,
    Typography,
    useTheme,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import SyncIcon from "@mui/icons-material/Sync";
import SearchIcon from "@mui/icons-material/Search";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import ClearIcon from "@mui/icons-material/Clear";
import ViewInArIcon from "@mui/icons-material/ViewInAr";
import LayersIcon from "@mui/icons-material/Layers";
import StorageIcon from "@mui/icons-material/Storage";
import HubIcon from "@mui/icons-material/Hub";
import PageHeader from "../../../../components/common/PageHeader";

const API_BASE = "/api/instabox/docker";
const FILTER_HEIGHT = 40;

const TABS = [
    { key: "containers", label: "Containers", icon: ViewInArIcon },
    { key: "images", label: "Images", icon: LayersIcon },
    { key: "volumes", label: "Volumes", icon: StorageIcon },
    { key: "networks", label: "Networks", icon: HubIcon },
];

const copyToClipboardFallback = async (text) => {
    if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return;
    }
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    if (!ok) {
        throw new Error("Copy command failed");
    }
};

const formatBytes = (bytes) => {
    if (bytes == null || Number.isNaN(Number(bytes))) return "-";
    const num = Number(bytes);
    if (num === 0) return "0 B";
    const units = ["B", "KB", "MB", "GB", "TB"];
    const idx = Math.min(Math.floor(Math.log(num) / Math.log(1024)), units.length - 1);
    return `${(num / Math.pow(1024, idx)).toFixed(1)} ${units[idx]}`;
};

const formatTimestamp = (value) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString();
};

export default function DockerPage() {
    const muiTheme = useTheme();
    const isDark = muiTheme.palette.mode === "dark";

    const ui = useMemo(
        () =>
            isDark
                ? {
                    pageBg: "#0D1117",
                    surfaceBg: "#161B22",
                    elevatedBg: "#1F2630",
                    inputBg: "#0D1117",
                    border: "#2A3341",
                    borderStrong: "#3E4B5E",
                    textPrimary: "#E6EDF3",
                    textSecondary: "#9BA7B4",
                    chipBg: "#212936",
                    accent: "#0052CC",
                    accentHover: "#0747A6",
                    accentText: "#4C9AFF",
                    resetAccent: "#FF5630",
                    resetHoverBg: "rgba(255, 86, 48, 0.12)",
                }
                : {
                    pageBg: "#F4F5F7",
                    surfaceBg: "#FFFFFF",
                    elevatedBg: "#F4F5F7",
                    inputBg: "#FAFBFC",
                    border: "#DFE1E6",
                    borderStrong: "#C1C7D0",
                    textPrimary: "#172B4D",
                    textSecondary: "#5E6C84",
                    chipBg: "#EBECF0",
                    accent: "#0052CC",
                    accentHover: "#0747A6",
                    accentText: "#0052CC",
                    resetAccent: "#DE350B",
                    resetHoverBg: "rgba(222, 53, 11, 0.08)",
                },
        [isDark]
    );

    const [activeTab, setActiveTab] = useState("containers");
    const [loading, setLoading] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [error, setError] = useState(null);

    const [containers, setContainers] = useState([]);
    const [images, setImages] = useState([]);
    const [volumes, setVolumes] = useState([]);
    const [networks, setNetworks] = useState([]);
    const [knownMachines, setKnownMachines] = useState([]);

    // Filters
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedMachine, setSelectedMachine] = useState("ALL");
    const [stateFilter, setStateFilter] = useState("ALL");

    const [toast, setToast] = useState(null);

    const showToast = useCallback((severity, message) => {
        setToast({ severity, message, key: `${Date.now()}-${Math.random()}` });
    }, []);

    const fetchDockerResources = useCallback(
        async (machineId = "ALL") => {
            setLoading(true);
            setError(null);
            try {
                const params = new URLSearchParams();
                if (machineId && machineId !== "ALL") {
                    params.set("machineId", machineId);
                }
                const query = params.toString();
                const res = await fetch(query ? `${API_BASE}/fleet?${query}` : `${API_BASE}/fleet`);
                if (!res.ok) {
                    throw new Error(`Failed to fetch Docker resources (${res.status})`);
                }
                const data = await res.json();

                const normalizedContainers = (Array.isArray(data?.containers) ? data.containers : []).map(
                    (entry) => {
                        const c = entry?.container || entry || {};
                        const portsList = Array.isArray(entry?.ports) ? entry.ports : [];
                        const portsLabel =
                            portsList.length > 0
                                ? portsList
                                      .map((p) =>
                                          p?.publicPort
                                              ? `${p.publicPort}->${p.privatePort}/${p.portType || "tcp"}`
                                              : `${p?.privatePort}/${p?.portType || "tcp"}`
                                      )
                                      .join(", ")
                                : c?.ports || "-";
                        return {
                            ...c,
                            id: c?.containerId || c?.id,
                            name: c?.containerName || c?.name || c?.names,
                            machineId: c?.machineId || entry?.machineId,
                            ports: portsLabel,
                        };
                    }
                );

                const nextImages = Array.isArray(data?.images) ? data.images : [];
                const nextVolumes = Array.isArray(data?.volumes) ? data.volumes : [];
                const nextNetworks = Array.isArray(data?.networks) ? data.networks : [];

                setContainers(normalizedContainers);
                setImages(nextImages);
                setVolumes(nextVolumes);
                setNetworks(nextNetworks);

                setKnownMachines((prev) => {
                    const merged = new Set(prev);
                    [...normalizedContainers, ...nextImages, ...nextVolumes, ...nextNetworks].forEach(
                        (item) => {
                            const id = String(item?.machineId || "").trim();
                            if (id) merged.add(id);
                        }
                    );
                    return Array.from(merged).sort();
                });
            } catch (err) {
                setError(err?.message || "Failed to fetch Docker resources");
            } finally {
                setLoading(false);
            }
        },
        []
    );

    useEffect(() => {
        void fetchDockerResources(selectedMachine);
    }, [fetchDockerResources, selectedMachine]);

    const handleSyncNow = async () => {
        setSyncing(true);
        setError(null);
        try {
            const url =
                selectedMachine && selectedMachine !== "ALL"
                    ? `${API_BASE}/sync/${encodeURIComponent(selectedMachine)}`
                    : `${API_BASE}/sync`;
            const res = await fetch(url, { method: "POST" });
            if (!res.ok) {
                throw new Error(`Docker sync failed (${res.status})`);
            }
            showToast(
                "success",
                selectedMachine !== "ALL"
                    ? `Synced Docker data for ${selectedMachine}`
                    : "Triggered Docker sync across machines"
            );
            await fetchDockerResources(selectedMachine);
        } catch (err) {
            setError(err?.message || "Failed triggering Docker sync");
        } finally {
            setSyncing(false);
        }
    };

    const handleTabChange = (_, newTab) => {
        setActiveTab(newTab);
        setStateFilter("ALL");
    };

    const machineOptions = useMemo(() => {
        const map = new Map();
        const allItems = [...containers, ...images, ...volumes, ...networks, ...knownMachines.map((id) => ({ machineId: id }))];
        for (const item of allItems) {
            const id = String(item?.machineId || "").trim();
            if (!id) continue;
            const name = String(item?.machineName || "").trim();
            const label = name ? `${name} (${id})` : id;
            if (!map.has(id)) map.set(id, label);
        }
        return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
    }, [containers, images, volumes, networks, knownMachines]);

    const currentItems = useMemo(() => {
        if (activeTab === "containers") return containers;
        if (activeTab === "images") return images;
        if (activeTab === "volumes") return volumes;
        return networks;
    }, [activeTab, containers, images, volumes, networks]);

    const filteredItems = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return currentItems.filter((item) => {
            if (selectedMachine !== "ALL" && String(item?.machineId || "").trim() !== selectedMachine) {
                return false;
            }
            if (activeTab === "containers" && stateFilter !== "ALL") {
                const st = String(item?.state || item?.status || "").trim().toLowerCase();
                if (stateFilter === "running" && !st.startsWith("running") && !st.startsWith("up")) {
                    return false;
                }
                if (stateFilter === "stopped" && (st.startsWith("running") || st.startsWith("up"))) {
                    return false;
                }
            }
            if (!q) return true;
            return JSON.stringify(item).toLowerCase().includes(q);
        });
    }, [currentItems, selectedMachine, activeTab, stateFilter, searchQuery]);

    const hasActiveFilters =
        Boolean(searchQuery.trim()) ||
        selectedMachine !== "ALL" ||
        (activeTab === "containers" && stateFilter !== "ALL");

    const resetFilters = () => {
        setSearchQuery("");
        setSelectedMachine("ALL");
        setStateFilter("ALL");
    };

    const handleCopyValue = async (label, value) => {
        if (!value) {
            showToast("warning", `No ${label} available to copy`);
            return;
        }
        try {
            await copyToClipboardFallback(String(value));
            showToast("success", `Copied ${label}: ${value}`);
        } catch {
            showToast("warning", `Could not copy ${label}`);
        }
    };

    const tabCounts = {
        containers: containers.length,
        images: images.length,
        volumes: volumes.length,
        networks: networks.length,
    };

    const activeTabMeta = TABS.find((t) => t.key === activeTab) || TABS[0];

    const cardSx = {
        bgcolor: ui.surfaceBg,
        border: `1px solid ${ui.border}`,
        borderRadius: "6px",
        color: ui.textPrimary,
    };
    const btnOutlinedSx = {
        height: 34,
        textTransform: "none",
        fontWeight: 600,
        borderRadius: "4px",
        borderColor: ui.borderStrong,
        color: ui.textPrimary,
        whiteSpace: "nowrap",
    };
    const btnResetSx = {
        height: FILTER_HEIGHT,
        textTransform: "none",
        fontWeight: 600,
        borderRadius: "4px",
        borderColor: ui.resetAccent,
        color: ui.resetAccent,
        bgcolor: ui.inputBg,
        whiteSpace: "nowrap",
        "&:hover": {
            borderColor: ui.resetAccent,
            bgcolor: ui.resetHoverBg,
        },
    };
    const inputSx = {
        "& .MuiInputLabel-root": { color: ui.textSecondary },
        "& .MuiOutlinedInput-root": {
            height: FILTER_HEIGHT,
            bgcolor: ui.inputBg,
            color: ui.textPrimary,
            borderRadius: "4px",
            "& fieldset": { borderColor: ui.borderStrong },
        },
    };
    const selectFormControlSx = {
        "& .MuiInputLabel-root": { color: ui.textSecondary },
        "& .MuiOutlinedInput-root": {
            height: FILTER_HEIGHT,
            bgcolor: ui.inputBg,
            color: ui.textPrimary,
            borderRadius: "4px",
            "& fieldset": { borderColor: ui.borderStrong },
        },
    };

    const headerActions = (
        <Stack direction="row" spacing={0.75} alignItems="center">
            <Button
                size="small"
                variant="outlined"
                startIcon={
                    loading ? <CircularProgress size={14} color="inherit" /> : <RefreshIcon fontSize="small" />
                }
                disabled={loading || syncing}
                onClick={() => void fetchDockerResources(selectedMachine)}
                sx={btnOutlinedSx}
            >
                {loading ? "Loading..." : "Reload Docker"}
            </Button>
            <Button
                size="small"
                variant="contained"
                startIcon={
                    syncing ? <CircularProgress size={14} color="inherit" /> : <SyncIcon fontSize="small" />
                }
                disabled={loading || syncing}
                onClick={() => void handleSyncNow()}
                sx={{
                    height: 34,
                    textTransform: "none",
                    fontWeight: 600,
                    borderRadius: "4px",
                    bgcolor: ui.accent,
                    whiteSpace: "nowrap",
                    "&:hover": { bgcolor: ui.accentHover },
                }}
            >
                {syncing ? "Syncing..." : "Sync Now"}
            </Button>
        </Stack>
    );

    return (
        <Box
            sx={{
                height: "100vh",
                bgcolor: ui.pageBg,
                color: ui.textPrimary,
                display: "flex",
                flexDirection: "column",
                boxSizing: "border-box",
                overflow: "hidden",
                minWidth: 0,
            }}
        >
            <PageHeader
                title="Fleet Docker Explorer"
                subtitle={`${containers.length} Containers · ${images.length} Images · ${volumes.length} Volumes · ${networks.length} Networks`}
                count={loading ? undefined : filteredItems.length}
                countLabel={activeTabMeta.label}
                countIcon={activeTabMeta.icon}
                action={headerActions}
            />

            <Box
                sx={{
                    flex: 1,
                    minHeight: 0,
                    p: 2,
                    display: "flex",
                    flexDirection: "column",
                    overflow: "hidden",
                }}
            >
                <Paper
                    elevation={0}
                    sx={{
                        ...cardSx,
                        flex: 1,
                        minHeight: 0,
                        display: "flex",
                        flexDirection: "column",
                        overflow: "hidden",
                    }}
                >
                    <Box
                        sx={{
                            px: 1.5,
                            borderBottom: `1px solid ${ui.border}`,
                            bgcolor: ui.elevatedBg,
                            flexShrink: 0,
                        }}
                    >
                        <Tabs
                            value={activeTab}
                            onChange={handleTabChange}
                            variant="scrollable"
                            scrollButtons="auto"
                            sx={{
                                minHeight: 44,
                                "& .MuiTabs-indicator": {
                                    backgroundColor: ui.accentText,
                                    height: 2.5,
                                },
                                "& .MuiTab-root": {
                                    minHeight: 44,
                                    textTransform: "none",
                                    fontWeight: 600,
                                    fontSize: "0.82rem",
                                    color: ui.textSecondary,
                                    "&.Mui-selected": {
                                        color: ui.accentText,
                                        fontWeight: 700,
                                    },
                                },
                            }}
                        >
                            {TABS.map((tab) => {
                                const IconComp = tab.icon;
                                return (
                                    <Tab
                                        key={tab.key}
                                        value={tab.key}
                                        label={
                                            <Stack direction="row" spacing={0.75} alignItems="center">
                                                <IconComp sx={{ fontSize: 16 }} />
                                                <span>{tab.label}</span>
                                                <Chip
                                                    size="small"
                                                    label={tabCounts[tab.key]}
                                                    sx={{
                                                        height: 18,
                                                        fontSize: "0.68rem",
                                                        fontFamily: "monospace",
                                                        fontWeight: 700,
                                                        bgcolor: ui.chipBg,
                                                        color:
                                                            activeTab === tab.key
                                                                ? ui.accentText
                                                                : ui.textSecondary,
                                                    }}
                                                />
                                            </Stack>
                                        }
                                    />
                                );
                            })}
                        </Tabs>
                    </Box>

                    <Box
                        sx={{
                            p: 1.5,
                            flex: 1,
                            minHeight: 0,
                            display: "flex",
                            flexDirection: "column",
                            overflow: "hidden",
                        }}
                    >
                        {(loading || syncing) && (
                            <LinearProgress sx={{ mb: 1.25, borderRadius: "4px", flexShrink: 0 }} />
                        )}

                        <Stack spacing={1.25} sx={{ flex: 1, minHeight: 0 }}>
                            <Stack
                                direction="row"
                                spacing={1}
                                flexWrap="wrap"
                                useFlexGap
                                alignItems="center"
                                sx={{ flexShrink: 0 }}
                            >
                                <TextField
                                    size="small"
                                    label="Search"
                                    InputLabelProps={{ shrink: true }}
                                    placeholder={`Search ${activeTab}...`}
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    InputProps={{
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <SearchIcon fontSize="small" sx={{ color: ui.textSecondary }} />
                                            </InputAdornment>
                                        ),
                                        endAdornment: searchQuery ? (
                                            <InputAdornment position="end">
                                                <IconButton size="small" onClick={() => setSearchQuery("")}>
                                                    <ClearIcon fontSize="small" sx={{ color: ui.textSecondary }} />
                                                </IconButton>
                                            </InputAdornment>
                                        ) : null,
                                    }}
                                    sx={{ ...inputSx, flex: "1 1 220px", minWidth: 180 }}
                                />

                                <FormControl size="small" sx={{ ...selectFormControlSx, width: 220 }}>
                                    <InputLabel id="docker-vm-label" shrink>
                                        VM
                                    </InputLabel>
                                    <Select
                                        labelId="docker-vm-label"
                                        value={selectedMachine}
                                        onChange={(e) => setSelectedMachine(e.target.value)}
                                        input={<OutlinedInput label="VM" notched />}
                                    >
                                        <MenuItem value="ALL">All VMs</MenuItem>
                                        {machineOptions.map((opt) => (
                                            <MenuItem key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>

                                {activeTab === "containers" && (
                                    <FormControl size="small" sx={{ ...selectFormControlSx, width: 155 }}>
                                        <InputLabel id="docker-state-label" shrink>
                                            State
                                        </InputLabel>
                                        <Select
                                            labelId="docker-state-label"
                                            value={stateFilter}
                                            onChange={(e) => setStateFilter(e.target.value)}
                                            input={<OutlinedInput label="State" notched />}
                                        >
                                            <MenuItem value="ALL">All States</MenuItem>
                                            <MenuItem value="running">Running</MenuItem>
                                            <MenuItem value="stopped">Stopped / Exited</MenuItem>
                                        </Select>
                                    </FormControl>
                                )}

                                {hasActiveFilters && (
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        startIcon={<ClearIcon fontSize="small" />}
                                        onClick={resetFilters}
                                        sx={btnResetSx}
                                    >
                                        Reset All
                                    </Button>
                                )}
                            </Stack>

                            {error && (
                                <Alert severity="error" sx={{ py: 0.5, flexShrink: 0 }}>
                                    {error}
                                </Alert>
                            )}

                            <TableContainer
                                sx={{ border: `1px solid ${ui.border}`, borderRadius: "4px", flex: 1, minHeight: 0 }}
                            >
                                <Table size="small" stickyHeader>
                                    <TableHead>
                                        {activeTab === "containers" && (
                                            <TableRow>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Container Name & ID
                                                </TableCell>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Image
                                                </TableCell>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Machine
                                                </TableCell>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    State / Status
                                                </TableCell>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Ports
                                                </TableCell>
                                            </TableRow>
                                        )}

                                        {activeTab === "images" && (
                                            <TableRow>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Repository & Tag
                                                </TableCell>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Image ID
                                                </TableCell>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Machine
                                                </TableCell>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Size
                                                </TableCell>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Created
                                                </TableCell>
                                            </TableRow>
                                        )}

                                        {activeTab === "volumes" && (
                                            <TableRow>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Volume Name
                                                </TableCell>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Driver
                                                </TableCell>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Machine
                                                </TableCell>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Mountpoint
                                                </TableCell>
                                            </TableRow>
                                        )}

                                        {activeTab === "networks" && (
                                            <TableRow>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Network Name & ID
                                                </TableCell>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Driver
                                                </TableCell>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Scope
                                                </TableCell>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Machine
                                                </TableCell>
                                                <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                                    Subnet
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableHead>

                                    <TableBody>
                                        {activeTab === "containers" &&
                                            filteredItems.map((c, idx) => {
                                                const state = String(c?.state || c?.status || "-");
                                                const isUp =
                                                    state.toLowerCase().startsWith("running") ||
                                                    state.toLowerCase().startsWith("up");
                                                const containerId = c?.id || c?.containerId || "";
                                                return (
                                                    <TableRow key={containerId || idx} hover>
                                                        <TableCell>
                                                            <Typography variant="body2" sx={{ fontFamily: "monospace", fontSize: "0.78rem", fontWeight: 700 }}>
                                                                {c?.name || c?.names || "-"}
                                                            </Typography>
                                                            <Stack direction="row" spacing={0.5} alignItems="center">
                                                                <Typography variant="caption" sx={{ fontFamily: "monospace", fontSize: "0.68rem", color: ui.textSecondary }}>
                                                                    {containerId || "-"}
                                                                </Typography>
                                                                {containerId && (
                                                                    <Tooltip title="Copy Container ID">
                                                                        <IconButton
                                                                            size="small"
                                                                            onClick={() => void handleCopyValue("Container ID", containerId)}
                                                                            sx={{ p: 0.25, color: ui.textSecondary }}
                                                                        >
                                                                            <ContentCopyIcon sx={{ fontSize: 12 }} />
                                                                        </IconButton>
                                                                    </Tooltip>
                                                                )}
                                                            </Stack>
                                                        </TableCell>
                                                        <TableCell sx={{ fontFamily: "monospace", fontSize: "0.76rem" }}>
                                                            {c?.image || "-"}
                                                        </TableCell>
                                                        <TableCell sx={{ fontFamily: "monospace", fontSize: "0.76rem" }}>
                                                            {c?.machineName || c?.machineId || "-"}
                                                        </TableCell>
                                                        <TableCell>
                                                            <Chip
                                                                size="small"
                                                                label={state}
                                                                color={isUp ? "success" : "default"}
                                                                variant={isUp ? "filled" : "outlined"}
                                                                sx={{ fontFamily: "monospace", fontWeight: 600, fontSize: "0.7rem", height: 22 }}
                                                            />
                                                        </TableCell>
                                                        <TableCell sx={{ fontFamily: "monospace", fontSize: "0.74rem", color: ui.textSecondary }}>
                                                            {c?.ports || "-"}
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}

                                        {activeTab === "images" &&
                                            filteredItems.map((img, idx) => {
                                                const imgId = img?.imageId || img?.id || "";
                                                return (
                                                    <TableRow key={`${img?.machineId || ""}-${imgId || idx}`} hover>
                                                        <TableCell sx={{ fontFamily: "monospace", fontSize: "0.78rem", fontWeight: 700 }}>
                                                            {`${img?.repository || "<none>"}:${img?.tag || "<none>"}`}
                                                        </TableCell>
                                                        <TableCell sx={{ fontFamily: "monospace", fontSize: "0.74rem" }}>
                                                            <Stack direction="row" spacing={0.5} alignItems="center">
                                                                <span>{imgId ? imgId.replace(/^sha256:/, "").slice(0, 12) : "-"}</span>
                                                                {imgId && (
                                                                    <Tooltip title="Copy Image ID">
                                                                        <IconButton
                                                                            size="small"
                                                                            onClick={() => void handleCopyValue("Image ID", imgId)}
                                                                            sx={{ p: 0.25, color: ui.textSecondary }}
                                                                        >
                                                                            <ContentCopyIcon sx={{ fontSize: 12 }} />
                                                                        </IconButton>
                                                                    </Tooltip>
                                                                )}
                                                            </Stack>
                                                        </TableCell>
                                                        <TableCell sx={{ fontFamily: "monospace", fontSize: "0.76rem" }}>
                                                            {img?.machineName || img?.machineId || "-"}
                                                        </TableCell>
                                                        <TableCell sx={{ fontFamily: "monospace", fontSize: "0.76rem" }}>
                                                            {formatBytes(img?.sizeBytes ?? img?.size)}
                                                        </TableCell>
                                                        <TableCell sx={{ fontFamily: "monospace", fontSize: "0.74rem", color: ui.textSecondary }}>
                                                            {formatTimestamp(img?.createdAt ?? img?.created)}
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}

                                        {activeTab === "volumes" &&
                                            filteredItems.map((vol, idx) => (
                                                <TableRow key={`${vol?.machineId || ""}-${vol?.volumeName || idx}`} hover>
                                                    <TableCell sx={{ fontFamily: "monospace", fontSize: "0.78rem", fontWeight: 700 }}>
                                                        {vol?.volumeName || vol?.name || "-"}
                                                    </TableCell>
                                                    <TableCell sx={{ fontFamily: "monospace", fontSize: "0.76rem" }}>
                                                        {vol?.driver || "-"}
                                                    </TableCell>
                                                    <TableCell sx={{ fontFamily: "monospace", fontSize: "0.76rem" }}>
                                                        {vol?.machineName || vol?.machineId || "-"}
                                                    </TableCell>
                                                    <TableCell sx={{ fontFamily: "monospace", fontSize: "0.74rem", color: ui.textSecondary }}>
                                                        {vol?.mountpoint || "-"}
                                                    </TableCell>
                                                </TableRow>
                                            ))}

                                        {activeTab === "networks" &&
                                            filteredItems.map((net, idx) => {
                                                const netId = net?.networkId || net?.id || "";
                                                return (
                                                    <TableRow key={`${net?.machineId || ""}-${netId || idx}`} hover>
                                                        <TableCell sx={{ fontFamily: "monospace", fontSize: "0.78rem", fontWeight: 700 }}>
                                                            <div>{net?.networkName || net?.name || "-"}</div>
                                                            <Typography variant="caption" sx={{ fontFamily: "monospace", fontSize: "0.68rem", color: ui.textSecondary }}>
                                                                {netId ? netId.slice(0, 12) : "-"}
                                                            </Typography>
                                                        </TableCell>
                                                        <TableCell sx={{ fontFamily: "monospace", fontSize: "0.76rem" }}>
                                                            {net?.driver || "-"}
                                                        </TableCell>
                                                        <TableCell sx={{ fontFamily: "monospace", fontSize: "0.76rem" }}>
                                                            {net?.scope || "-"}
                                                        </TableCell>
                                                        <TableCell sx={{ fontFamily: "monospace", fontSize: "0.76rem" }}>
                                                            {net?.machineName || net?.machineId || "-"}
                                                        </TableCell>
                                                        <TableCell sx={{ fontFamily: "monospace", fontSize: "0.74rem", color: ui.textSecondary }}>
                                                            {net?.subnet || "-"}
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}

                                        {!loading && filteredItems.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={5} align="center" sx={{ py: 4, color: ui.textSecondary }}>
                                                    No {activeTab} found
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Stack>
                    </Box>
                </Paper>
            </Box>

            <Snackbar
                open={Boolean(toast)}
                autoHideDuration={3000}
                onClose={() => setToast(null)}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            >
                {toast && (
                    <Alert
                        key={toast.key}
                        severity={toast.severity}
                        onClose={() => setToast(null)}
                        variant="filled"
                    >
                        {toast.message}
                    </Alert>
                )}
            </Snackbar>
        </Box>
    );
}