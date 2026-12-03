import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Alert,
    Box,
    Button,
    Checkbox,
    Chip,
    CircularProgress,
    Collapse,
    Dialog,
    Divider,
    FormControl,
    IconButton,
    InputAdornment,
    InputLabel,
    LinearProgress,
    ListItemText,
    MenuItem,
    OutlinedInput,
    Paper,
    Select,
    Snackbar,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TableSortLabel,
    TextField,
    Tooltip,
    Typography,
    useTheme,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import ClearIcon from "@mui/icons-material/Clear";
import FilterListIcon from "@mui/icons-material/FilterList";
import RouterIcon from "@mui/icons-material/Router";
import { EditIcon } from "lucide-react";
import PageHeader from "../../../../components/common/PageHeader";
import { getAllMachinesPorts, updateMachinesPorts } from "../services/portService";
import RenamePort from "../components/RenamePort";
import useNotification from "../../../../hooks/useNotification";

const FILTER_HEIGHT = 40;

const MENU_PROPS = {
    PaperProps: {
        style: {
            maxHeight: 320,
            minWidth: 220,
        },
    },
};

const formatCreatedAt = (iso) => {
    if (!iso) return "-";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString();
};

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

export default function Ports() {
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

    const [ports, setPorts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Search & Multi-Select Filters
    const [searchQuery, setSearchQuery] = useState("");
    const [searchField, setSearchField] = useState("ALL");
    const [selectedMachines, setSelectedMachines] = useState([]);
    const [selectedProtocols, setSelectedProtocols] = useState([]);
    const [selectedAccesses, setSelectedAccesses] = useState([]);

    // Multi-Select Include / Exclude Ports & URL Filter
    const [showAdvanced, setShowAdvanced] = useState(true);
    const [includePorts, setIncludePorts] = useState([]);
    const [excludePorts, setExcludePorts] = useState([]);
    const [urlKeyword, setUrlKeyword] = useState("");

    // Sorting
    const [orderBy, setOrderBy] = useState("portNumber");
    const [orderDir, setOrderDir] = useState("asc");

    const [toast, setToast] = useState(null);

    const showToast = useCallback((severity, message) => {
        setToast({ severity, message, key: `${Date.now()}-${Math.random()}` });
    }, []);

    const fetchPorts = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await getAllMachinesPorts();
            const data = response?.data ?? response;
            setPorts(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err?.message || "Failed to fetch ports");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchPorts();
    }, [fetchPorts]);



useEffect(() => {
    const streamUrl = "/api/events/ports/stream";
    const eventSource = new EventSource(streamUrl);

    const handlePortUpdate = (event) => {
        console.log("SSE event received:", event.type, event.data);
        const raw = typeof event.data === "string" ? event.data.trim() : "";
        let isDbUpdate = raw === "DB-UPDATE";

        if (!isDbUpdate && raw) {
            try {
                const parsed = JSON.parse(raw);
                isDbUpdate =
                    parsed === "DB-UPDATE" ||
                    parsed?.message === "DB-UPDATE" ||
                    parsed?.event === "DB-UPDATE";
            } catch {
                // Plain text other than "DB-UPDATE"
            }
        }

        if (isDbUpdate) {
            void fetchPorts();
        }
    };

    eventSource.addEventListener("port-updated", handlePortUpdate);
    eventSource.onmessage = handlePortUpdate;

    eventSource.onerror = (err) => {
        console.warn("SSE error/reconnect:", err);
    };

    return () => {
        eventSource.removeEventListener("port-update", handlePortUpdate);
        eventSource.onmessage = null;
        eventSource.close();
    };
}, [fetchPorts]);










    const portNumberOptions = useMemo(() => {
        const nums = new Set();
        for (const p of ports) {
            const raw = p?.portNumber;
            if (raw === null || raw === undefined || String(raw).trim() === "") continue;
            const n = Number(raw);
            if (Number.isFinite(n)) nums.add(n);
        }
        return Array.from(nums).sort((a, b) => a - b);
    }, [ports]);

    const machineOptions = useMemo(() => {
        const map = new Map();
        for (const p of ports) {
            const id = String(p?.machineId || "").trim();
            if (!id) continue;
            const name = String(p?.machineName || "").trim();
            const label = name ? `${name} (${id})` : id;
            if (!map.has(id)) map.set(id, label);
        }
        return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
    }, [ports]);

    const allMachineIds = useMemo(() => machineOptions.map((m) => m.value), [machineOptions]);

    const machineLabelById = useMemo(() => {
        const map = new Map();
        for (const opt of machineOptions) map.set(opt.value, opt.label);
        return map;
    }, [machineOptions]);

    const protocolOptions = useMemo(() => {
        const set = new Set(
            ports.map((p) => String(p?.protocol || "").trim().toLowerCase()).filter(Boolean)
        );
        return Array.from(set).sort();
    }, [ports]);

    const accessOptions = useMemo(() => {
        const set = new Set(
            ports.map((p) => String(p?.access || "").trim().toLowerCase()).filter(Boolean)
        );
        return Array.from(set).sort();
    }, [ports]);


    const [open, setOpen] = useState(false);
    const [selectedPort, setSelectedPort] = useState({
        machineId: "",
        portNumber: null,
        name: null,
        rotateToken: false,
    });

    const notify = useNotification();

    const handleRenamePort = async (data) => {
        console.log("Rename port request:", data);

        const machineId = data?.machineId;
        if (!machineId) {
            const msg = "Machine ID is missing for port update";
            notify.error(msg);
            throw new Error(msg);
        }

        try {
            await updateMachinesPorts(
                machineId,
                data.portNumber,
                data.name,
                data.rotateToken
            );
            notify.success(`Port ${data.portNumber} renamed to "${data.name}".`);
            setOpen(false);
        } catch (error) {
            console.error(error);
            const msg = error?.response?.data?.message || error?.message || "Failed to rename port";
            notify.error(msg);
            throw error;
        }
    };


    const machineSet = useMemo(() => new Set(selectedMachines), [selectedMachines]);
    const protocolSet = useMemo(() => new Set(selectedProtocols), [selectedProtocols]);
    const accessSet = useMemo(() => new Set(selectedAccesses), [selectedAccesses]);
    const includeSet = useMemo(() => new Set(includePorts.map(Number)), [includePorts]);
    const excludeSet = useMemo(() => new Set(excludePorts.map(Number)), [excludePorts]);

    const filteredPorts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const urlQ = urlKeyword.trim().toLowerCase();

        return ports.filter((p) => {
            const pNum = Number(p?.portNumber);
            const hasValidPortNum =
                p?.portNumber !== null &&
                p?.portNumber !== undefined &&
                String(p?.portNumber).trim() !== "" &&
                Number.isFinite(pNum);

            const mId = String(p?.machineId || "").trim();
            const proto = String(p?.protocol || "").trim().toLowerCase();
            const acc = String(p?.access || "").trim().toLowerCase();

            if (includeSet.size > 0 && (!hasValidPortNum || !includeSet.has(pNum))) {
                return false;
            }
            if (excludeSet.size > 0 && hasValidPortNum && excludeSet.has(pNum)) {
                return false;
            }
            if (machineSet.size > 0 && !machineSet.has(mId)) {
                return false;
            }
            if (protocolSet.size > 0 && !protocolSet.has(proto)) {
                return false;
            }
            if (accessSet.size > 0 && !accessSet.has(acc)) {
                return false;
            }
            if (urlQ && !String(p?.url || "").toLowerCase().includes(urlQ)) {
                return false;
            }

            if (!q) return true;

            if (searchField === "portName") {
                return String(p?.portName || "").toLowerCase().includes(q);
            }
            if (searchField === "portNumber") {
                return String(p?.portNumber ?? "").toLowerCase().includes(q);
            }
            if (searchField === "portId") {
                return String(p?.portId || "").toLowerCase().includes(q);
            }
            if (searchField === "machine") {
                return `${p?.machineName || ""} ${p?.machineId || ""}`.toLowerCase().includes(q);
            }
            if (searchField === "url") {
                return String(p?.url || "").toLowerCase().includes(q);
            }

            const hay = [
                p?.portName,
                p?.portNumber,
                p?.portId,
                p?.machineName,
                p?.machineId,
                p?.url,
                p?.protocol,
                p?.access,
            ]
                .filter((v) => v !== null && v !== undefined)
                .join(" ")
                .toLowerCase();
            return hay.includes(q);
        });
    }, [
        ports,
        includeSet,
        excludeSet,
        machineSet,
        protocolSet,
        accessSet,
        urlKeyword,
        searchQuery,
        searchField,
    ]);

    const sortedPorts = useMemo(() => {
        const list = [...filteredPorts];
        const factor = orderDir === "asc" ? 1 : -1;
        list.sort((a, b) => {
            if (orderBy === "portNumber") {
                const na = Number(a?.portNumber);
                const nb = Number(b?.portNumber);
                const va = Number.isFinite(na) ? na : Number.MAX_SAFE_INTEGER;
                const vb = Number.isFinite(nb) ? nb : Number.MAX_SAFE_INTEGER;
                return (va - vb) * factor;
            }
            if (orderBy === "createdAt") {
                const ta = new Date(a?.createdAt || 0).getTime() || 0;
                const tb = new Date(b?.createdAt || 0).getTime() || 0;
                return (ta - tb) * factor;
            }
            const va = String(a?.[orderBy] ?? "").toLowerCase();
            const vb = String(b?.[orderBy] ?? "").toLowerCase();
            return va.localeCompare(vb) * factor;
        });
        return list;
    }, [filteredPorts, orderBy, orderDir]);

    const hasActiveFilters =
        Boolean(searchQuery.trim()) ||
        searchField !== "ALL" ||
        selectedMachines.length > 0 ||
        selectedProtocols.length > 0 ||
        selectedAccesses.length > 0 ||
        includePorts.length > 0 ||
        excludePorts.length > 0 ||
        Boolean(urlKeyword.trim());

    const resetFilters = () => {
        setSearchQuery("");
        setSearchField("ALL");
        setSelectedMachines([]);
        setSelectedProtocols([]);
        setSelectedAccesses([]);
        setIncludePorts([]);
        setExcludePorts([]);
        setUrlKeyword("");
    };

    const handleSort = (col) => {
        if (orderBy === col) {
            setOrderDir((prev) => (prev === "asc" ? "desc" : "asc"));
        } else {
            setOrderBy(col);
            setOrderDir("asc");
        }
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

    const renderSelectAllUnselectAllHeader = (selectedValues, allValues, setSelectedValues) => {
        const allSelected = allValues.length > 0 && selectedValues.length === allValues.length;
        const noneSelected = selectedValues.length === 0;

        return (
            <Box
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                sx={{
                    px: 1,
                    py: 0.5,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1,
                    bgcolor: ui.elevatedBg,
                }}
            >




                <Button
                    size="small"
                    disabled={allSelected || allValues.length === 0}
                    onClick={() => setSelectedValues([...allValues])}
                    sx={{
                        textTransform: "none",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        minWidth: "unset",
                        px: 0.75,
                        py: 0.25,
                        color: ui.accentText,
                    }}
                >
                    Select All
                </Button>
                <Button
                    size="small"
                    disabled={noneSelected}
                    onClick={() => setSelectedValues([])}
                    sx={{
                        textTransform: "none",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        minWidth: "unset",
                        px: 0.75,
                        py: 0.25,
                        color: ui.textSecondary,
                    }}
                >
                    Unselect All
                </Button>
            </Box>
        );
    };

    const renderFixedHeightSummary = (selected, placeholder, formatter = (v) => String(v)) => {
        if (!selected || selected.length === 0) {
            return (
                <Typography
                    variant="body2"
                    noWrap
                    sx={{ fontFamily: "monospace", fontSize: "0.76rem", color: ui.textSecondary }}
                >
                    {placeholder}
                </Typography>
            );
        }
        if (selected.length === 1) {
            return (
                <Typography
                    variant="body2"
                    noWrap
                    sx={{ fontFamily: "monospace", fontSize: "0.76rem", fontWeight: 700, color: ui.textPrimary }}
                >
                    {formatter(selected[0])}
                </Typography>
            );
        }
        return (
            <Typography
                variant="body2"
                noWrap
                sx={{ fontFamily: "monospace", fontSize: "0.76rem", fontWeight: 700, color: ui.accentText }}
            >
                {selected.length} selected
            </Typography>
        );
    };

    const cardSx = {
        bgcolor: ui.surfaceBg,
        border: `1px solid ${ui.border}`,
        borderRadius: "6px",
        color: ui.textPrimary,
    };
    const panelSx = {
        p: 1.25,
        bgcolor: ui.elevatedBg,
        border: `1px solid ${ui.border}`,
        borderRadius: "4px",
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
        "& .MuiInputLabel-root": {
            color: ui.textSecondary,
        },
        "& .MuiOutlinedInput-root": {
            height: FILTER_HEIGHT,
            bgcolor: ui.inputBg,
            color: ui.textPrimary,
            borderRadius: "4px",
            "& fieldset": { borderColor: ui.borderStrong },
        },
    };
    const selectFormControlSx = {
        "& .MuiInputLabel-root": {
            color: ui.textSecondary,
        },
        "& .MuiOutlinedInput-root": {
            height: FILTER_HEIGHT,
            bgcolor: ui.inputBg,
            color: ui.textPrimary,
            borderRadius: "4px",
            "& fieldset": { borderColor: ui.borderStrong },
        },
        "& .MuiSelect-select": {
            display: "flex",
            alignItems: "center",
            py: 0,
            pr: "28px !important",
        },
    };

    const headerSubtitle = loading
        ? "Syncing port mappings across fleet VMs..."
        : `${machineOptions.length} VMs · ${ports.length} total ports`;

    const headerActions = (
        <Stack direction="row" spacing={0.75} alignItems="center">
            <Button
                size="small"
                variant={showAdvanced ? "contained" : "outlined"}
                disableElevation
                startIcon={<FilterListIcon fontSize="small" />}
                onClick={() => setShowAdvanced((prev) => !prev)}
                sx={
                    showAdvanced
                        ? {
                            height: 34,
                            textTransform: "none",
                            fontWeight: 600,
                            borderRadius: "4px",
                            bgcolor: ui.accent,
                            "&:hover": { bgcolor: ui.accentHover },
                            whiteSpace: "nowrap",
                        }
                        : btnOutlinedSx
                }
            >
                Advanced Filters
            </Button>
            <Button
                size="small"
                variant="outlined"
                startIcon={
                    loading ? <CircularProgress size={14} color="inherit" /> : <RefreshIcon fontSize="small" />
                }
                disabled={loading}
                onClick={() => void fetchPorts()}
                sx={btnOutlinedSx}
            >
                {loading ? "Reloading..." : "Reload Ports"}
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
                title="Fleet Ports Explorer"
                subtitle={headerSubtitle}
                count={loading ? undefined : sortedPorts.length}
                countLabel="Shown"
                countIcon={RouterIcon}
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
                        p: 1.5,
                        flex: 1,
                        minHeight: 0,
                        display: "flex",
                        flexDirection: "column",
                        overflow: "hidden",
                    }}
                >
                    {loading && <LinearProgress sx={{ mb: 1.25, borderRadius: "4px", flexShrink: 0 }} />}

                    <Stack spacing={1.25} sx={{ flex: 1, minHeight: 0 }}>
                        {/* Primary Search & Fixed-Height Multi-Select Dropdown Filters */}
                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center" sx={{ flexShrink: 0 }}>
                            <TextField
                                select
                                size="small"
                                label="Search In"
                                InputLabelProps={{ shrink: true }}
                                value={searchField}
                                onChange={(e) => setSearchField(e.target.value)}
                                sx={{ ...inputSx, width: 140 }}
                            >
                                <MenuItem value="ALL">All Fields</MenuItem>
                                <MenuItem value="portName">Port Name</MenuItem>
                                <MenuItem value="portNumber">Port Number</MenuItem>
                                <MenuItem value="portId">Port ID</MenuItem>
                                <MenuItem value="machine">VM Name / ID</MenuItem>
                                <MenuItem value="url">URL</MenuItem>
                            </TextField>

                            <TextField
                                size="small"
                                label="Search"
                                InputLabelProps={{ shrink: true }}
                                placeholder="Search ports, VMs, IDs, URLs..."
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
                                sx={{ ...inputSx, flex: "1 1 200px", minWidth: 180 }}
                            />

                            {/* VMs Multi-Select */}
                            <FormControl size="small" sx={{ ...selectFormControlSx, width: 190 }}>
                                <InputLabel id="filter-vms-label" shrink>
                                    VMs
                                </InputLabel>
                                <Select
                                    labelId="filter-vms-label"
                                    multiple
                                    displayEmpty
                                    value={selectedMachines}
                                    onChange={(e) => setSelectedMachines(e.target.value)}
                                    input={<OutlinedInput label="VMs" notched />}
                                    MenuProps={MENU_PROPS}
                                    renderValue={(selected) =>
                                        renderFixedHeightSummary(
                                            selected,
                                            "All VMs",
                                            (id) => machineLabelById.get(id) || id
                                        )
                                    }
                                >
                                    {renderSelectAllUnselectAllHeader(
                                        selectedMachines,
                                        allMachineIds,
                                        setSelectedMachines
                                    )}
                                    <Divider />
                                    {machineOptions.map((opt) => (
                                        <MenuItem key={opt.value} value={opt.value} dense>
                                            <Checkbox size="small" checked={selectedMachines.includes(opt.value)} />
                                            <ListItemText
                                                primary={opt.label}
                                                primaryTypographyProps={{ fontFamily: "monospace", fontSize: "0.78rem" }}
                                            />
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>

                            {/* Protocols Multi-Select */}
                            <FormControl size="small" sx={{ ...selectFormControlSx, width: 155 }}>
                                <InputLabel id="filter-protocols-label" shrink>
                                    Protocols
                                </InputLabel>
                                <Select
                                    labelId="filter-protocols-label"
                                    multiple
                                    displayEmpty
                                    value={selectedProtocols}
                                    onChange={(e) => setSelectedProtocols(e.target.value)}
                                    input={<OutlinedInput label="Protocols" notched />}
                                    MenuProps={MENU_PROPS}
                                    renderValue={(selected) =>
                                        renderFixedHeightSummary(selected, "All", (v) => String(v).toUpperCase())
                                    }
                                >
                                    {renderSelectAllUnselectAllHeader(
                                        selectedProtocols,
                                        protocolOptions,
                                        setSelectedProtocols
                                    )}
                                    <Divider />
                                    {protocolOptions.map((proto) => (
                                        <MenuItem key={proto} value={proto} dense>
                                            <Checkbox size="small" checked={selectedProtocols.includes(proto)} />
                                            <ListItemText
                                                primary={proto.toUpperCase()}
                                                primaryTypographyProps={{ fontFamily: "monospace", fontSize: "0.78rem" }}
                                            />
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>

                            {/* Access Multi-Select */}
                            <FormControl size="small" sx={{ ...selectFormControlSx, width: 155 }}>
                                <InputLabel id="filter-access-label" shrink>
                                    Access
                                </InputLabel>
                                <Select
                                    labelId="filter-access-label"
                                    multiple
                                    displayEmpty
                                    value={selectedAccesses}
                                    onChange={(e) => setSelectedAccesses(e.target.value)}
                                    input={<OutlinedInput label="Access" notched />}
                                    MenuProps={MENU_PROPS}
                                    renderValue={(selected) => renderFixedHeightSummary(selected, "All")}
                                >
                                    {renderSelectAllUnselectAllHeader(
                                        selectedAccesses,
                                        accessOptions,
                                        setSelectedAccesses
                                    )}
                                    <Divider />
                                    {accessOptions.map((acc) => (
                                        <MenuItem key={acc} value={acc} dense>
                                            <Checkbox size="small" checked={selectedAccesses.includes(acc)} />
                                            <ListItemText
                                                primary={acc}
                                                primaryTypographyProps={{ fontFamily: "monospace", fontSize: "0.78rem" }}
                                            />
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>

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

                        {/* Advanced Multi-Select Include / Exclude Ports Panel */}
                        <Collapse in={showAdvanced} sx={{ flexShrink: 0 }}>
                            <Box sx={panelSx}>
                                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
                                    <FormControl size="small" sx={{ ...selectFormControlSx, width: 190 }}>
                                        <InputLabel id="include-ports-label" shrink>
                                            Include Ports
                                        </InputLabel>
                                        <Select
                                            labelId="include-ports-label"
                                            multiple
                                            displayEmpty
                                            value={includePorts}
                                            onChange={(e) => setIncludePorts(e.target.value)}
                                            input={<OutlinedInput label="Include Ports" notched />}
                                            MenuProps={MENU_PROPS}
                                            renderValue={(selected) => renderFixedHeightSummary(selected, "Any port")}
                                        >
                                            {renderSelectAllUnselectAllHeader(
                                                includePorts,
                                                portNumberOptions,
                                                setIncludePorts
                                            )}
                                            <Divider />
                                            {portNumberOptions.map((num) => (
                                                <MenuItem key={num} value={num} dense>
                                                    <Checkbox size="small" checked={includePorts.includes(num)} />
                                                    <ListItemText
                                                        primary={num}
                                                        primaryTypographyProps={{ fontFamily: "monospace", fontSize: "0.78rem" }}
                                                    />
                                                </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>

                                    <FormControl size="small" sx={{ ...selectFormControlSx, width: 190 }}>
                                        <InputLabel id="exclude-ports-label" shrink>
                                            Exclude Ports
                                        </InputLabel>
                                        <Select
                                            labelId="exclude-ports-label"
                                            multiple
                                            displayEmpty
                                            value={excludePorts}
                                            onChange={(e) => setExcludePorts(e.target.value)}
                                            input={<OutlinedInput label="Exclude Ports" notched />}
                                            MenuProps={MENU_PROPS}
                                            renderValue={(selected) =>
                                                renderFixedHeightSummary(selected, "None excluded")
                                            }
                                        >
                                            {renderSelectAllUnselectAllHeader(
                                                excludePorts,
                                                portNumberOptions,
                                                setExcludePorts
                                            )}
                                            <Divider />
                                            {portNumberOptions.map((num) => (
                                                <MenuItem key={num} value={num} dense>
                                                    <Checkbox size="small" checked={excludePorts.includes(num)} />
                                                    <ListItemText
                                                        primary={num}
                                                        primaryTypographyProps={{ fontFamily: "monospace", fontSize: "0.78rem" }}
                                                    />
                                                </MenuItem>
                                            ))}
                                        </Select>
                                    </FormControl>

                                    <TextField
                                        size="small"
                                        label="URL Contains"
                                        InputLabelProps={{ shrink: true }}
                                        placeholder="instabox.tech"
                                        value={urlKeyword}
                                        onChange={(e) => setUrlKeyword(e.target.value)}
                                        sx={{ ...inputSx, flex: "1 1 180px", minWidth: 160 }}
                                    />
                                </Stack>
                            </Box>
                        </Collapse>

                        {error && (
                            <Alert severity="error" sx={{ py: 0.5, flexShrink: 0 }}>
                                {error}
                            </Alert>
                        )}

                        <TableContainer sx={{ border: `1px solid ${ui.border}`, borderRadius: "4px", flex: 1, minHeight: 0 }}>
                            <Table size="small" stickyHeader>
                                <TableHead>
                                    <TableRow>
                                        <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                            <TableSortLabel
                                                active={orderBy === "portName"}
                                                direction={orderBy === "portName" ? orderDir : "asc"}
                                                onClick={() => handleSort("portName")}
                                            >
                                                Port & ID
                                            </TableSortLabel>
                                        </TableCell>
                                        <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                            <TableSortLabel
                                                active={orderBy === "portNumber"}
                                                direction={orderBy === "portNumber" ? orderDir : "asc"}
                                                onClick={() => handleSort("portNumber")}
                                            >
                                                Port
                                            </TableSortLabel>
                                        </TableCell>
                                        <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                            <TableSortLabel
                                                active={orderBy === "machineName"}
                                                direction={orderBy === "machineName" ? orderDir : "asc"}
                                                onClick={() => handleSort("machineName")}
                                            >
                                                Machine & ID
                                            </TableSortLabel>
                                        </TableCell>
                                        <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                            <TableSortLabel
                                                active={orderBy === "url"}
                                                direction={orderBy === "url" ? orderDir : "asc"}
                                                onClick={() => handleSort("url")}
                                            >
                                                URL
                                            </TableSortLabel>
                                        </TableCell>
                                        <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                            <TableSortLabel
                                                active={orderBy === "protocol"}
                                                direction={orderBy === "protocol" ? orderDir : "asc"}
                                                onClick={() => handleSort("protocol")}
                                            >
                                                Protocol
                                            </TableSortLabel>
                                        </TableCell>
                                        <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                            <TableSortLabel
                                                active={orderBy === "access"}
                                                direction={orderBy === "access" ? orderDir : "asc"}
                                                onClick={() => handleSort("access")}
                                            >
                                                Access
                                            </TableSortLabel>
                                        </TableCell>
                                        <TableCell sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                            <TableSortLabel
                                                active={orderBy === "createdAt"}
                                                direction={orderBy === "createdAt" ? orderDir : "asc"}
                                                onClick={() => handleSort("createdAt")}
                                            >
                                                Created At
                                            </TableSortLabel>
                                        </TableCell>
                                        <TableCell align="right" sx={{ bgcolor: ui.elevatedBg, color: ui.textSecondary, fontWeight: 700, fontSize: "0.72rem" }}>
                                            Actions
                                        </TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {loading && sortedPorts.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={8} align="center" sx={{ py: 3, color: ui.textSecondary }}>
                                                <Stack direction="row" spacing={1} justifyContent="center" alignItems="center">
                                                    <CircularProgress size={16} />
                                                    <Typography variant="caption">Loading ports...</Typography>
                                                </Stack>
                                            </TableCell>
                                        </TableRow>
                                    )}

                                    {!loading &&
                                        sortedPorts.map((port, index) => {
                                            const isPublic = String(port?.access || "").toLowerCase() === "public";
                                            const rowKey =
                                                port?.portId || `${port?.machineId || "vm"}-${port?.portNumber ?? "p"}-${index}`;
                                            return (
                                                <TableRow key={rowKey} hover>
                                                    <TableCell>
                                                        <Typography
                                                            variant="body2"
                                                            sx={{ fontFamily: "monospace", fontSize: "0.78rem", fontWeight: 700, color: ui.textPrimary }}
                                                        >
                                                            {port?.portName || "-"}
                                                        </Typography>
                                                        <Stack direction="row" spacing={0.5} alignItems="center">
                                                            <Typography
                                                                variant="caption"
                                                                noWrap
                                                                sx={{ fontFamily: "monospace", fontSize: "0.68rem", color: ui.textSecondary }}
                                                            >
                                                                {port?.portId || "-"}
                                                            </Typography>
                                                            {port?.portId && (
                                                                <Tooltip title="Copy Port ID">
                                                                    <IconButton
                                                                        size="small"
                                                                        onClick={() => void handleCopyValue("Port ID", port.portId)}
                                                                        sx={{ p: 0.25, color: ui.textSecondary }}
                                                                    >
                                                                        <ContentCopyIcon sx={{ fontSize: 12 }} />
                                                                    </IconButton>
                                                                </Tooltip>
                                                            )}
                                                        </Stack>
                                                    </TableCell>

                                                    <TableCell>
                                                        <Chip
                                                            size="small"
                                                            label={port?.portNumber ?? "-"}
                                                            sx={{
                                                                bgcolor: ui.chipBg,
                                                                color: ui.accentText,
                                                                fontFamily: "monospace",
                                                                fontWeight: 700,
                                                                fontSize: "0.74rem",
                                                            }}
                                                        />
                                                    </TableCell>

                                                    <TableCell>
                                                        <Typography
                                                            variant="body2"
                                                            sx={{ fontFamily: "monospace", fontSize: "0.78rem", fontWeight: 600, color: ui.textPrimary }}
                                                        >
                                                            {port?.machineName || port?.machineId || "-"}
                                                        </Typography>
                                                        <Stack direction="row" spacing={0.5} alignItems="center">
                                                            <Typography
                                                                variant="caption"
                                                                noWrap
                                                                sx={{ fontFamily: "monospace", fontSize: "0.68rem", color: ui.textSecondary }}
                                                            >
                                                                {port?.machineId || "-"}
                                                            </Typography>
                                                            {port?.machineId && (
                                                                <Tooltip title="Copy Machine ID">
                                                                    <IconButton
                                                                        size="small"
                                                                        onClick={() => void handleCopyValue("Machine ID", port.machineId)}
                                                                        sx={{ p: 0.25, color: ui.textSecondary }}
                                                                    >
                                                                        <ContentCopyIcon sx={{ fontSize: 12 }} />
                                                                    </IconButton>
                                                                </Tooltip>
                                                            )}
                                                        </Stack>
                                                    </TableCell>

                                                    <TableCell>
                                                        {port?.url ? (
                                                            <Typography
                                                                component="a"
                                                                href={port.url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                variant="body2"
                                                                sx={{
                                                                    fontFamily: "monospace",
                                                                    fontSize: "0.76rem",
                                                                    color: ui.accentText,
                                                                    textDecoration: "none",
                                                                    "&:hover": { textDecoration: "underline" },
                                                                }}
                                                            >
                                                                {port.url}
                                                            </Typography>
                                                        ) : (
                                                            "-"
                                                        )}
                                                    </TableCell>

                                                    <TableCell sx={{ fontFamily: "monospace", fontSize: "0.74rem", color: ui.textSecondary }}>
                                                        {String(port?.protocol || "-").toUpperCase()}
                                                    </TableCell>

                                                    <TableCell>
                                                        <Chip
                                                            size="small"
                                                            label={port?.access || "-"}
                                                            color={isPublic ? "success" : "default"}
                                                            variant={isPublic ? "filled" : "outlined"}
                                                            sx={{ fontFamily: "monospace", fontWeight: 600, fontSize: "0.7rem", height: 22 }}
                                                        />
                                                    </TableCell>

                                                    <TableCell sx={{ fontFamily: "monospace", fontSize: "0.74rem", color: ui.textSecondary, whiteSpace: "nowrap" }}>
                                                        {formatCreatedAt(port?.createdAt)}
                                                    </TableCell>

                                                    <TableCell align="right">
                                                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                                                            <Tooltip title="Edit">
                                                                <span>
                                                                    <IconButton
                                                                        size="small"
                                                                        onClick={() => {
                                                                            setOpen(true);
                                                                            setSelectedPort({
                                                                                machineId: port.machineId,
                                                                                portNumber: port.portNumber,
                                                                                name: port.portName,
                                                                                rotateToken: false
                                                                            });
                                                                        }}
                                                                        sx={{ color: ui.textSecondary }}
                                                                    >
                                                                        <EditIcon size={15} color="orange" />
                                                                    </IconButton>
                                                                </span>
                                                            </Tooltip>
                                                            <Tooltip title="Copy URL">
                                                                <span>
                                                                    <IconButton
                                                                        size="small"
                                                                        disabled={!port?.url}
                                                                        onClick={() => void handleCopyValue("URL", port.url)}
                                                                        sx={{ color: ui.textSecondary }}
                                                                    >
                                                                        <ContentCopyIcon sx={{ fontSize: 15 }} />
                                                                    </IconButton>
                                                                </span>
                                                            </Tooltip>
                                                            <Tooltip title="Open URL">
                                                                <span>
                                                                    <IconButton
                                                                        size="small"
                                                                        disabled={!port?.url}
                                                                        component="a"
                                                                        href={port?.url}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        sx={{ color: ui.accentText }}
                                                                    >
                                                                        <OpenInNewIcon sx={{ fontSize: 15 }} />
                                                                    </IconButton>
                                                                </span>
                                                            </Tooltip>
                                                        </Stack>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}

                                    {!loading && sortedPorts.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={8} align="center" sx={{ py: 3, color: ui.textSecondary }}>
                                                {error
                                                    ? "Unable to load ports."
                                                    : hasActiveFilters
                                                        ? "No ports match the active filters."
                                                        : "No ports available."}
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Stack>
                </Paper>
            </Box>

            <Snackbar
                key={toast?.key}
                open={Boolean(toast)}
                autoHideDuration={2500}
                onClose={(_, reason) => {
                    if (reason !== "clickaway") setToast(null);
                }}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            >
                <Alert
                    severity={toast?.severity || "info"}
                    onClose={() => setToast(null)}
                    sx={{ bgcolor: ui.surfaceBg, color: ui.textPrimary, border: `1px solid ${ui.borderStrong}` }}
                >
                    {toast?.message}
                </Alert>
            </Snackbar>

            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                fullWidth
                maxWidth="xs"
            >
                <RenamePort
                    machineId={selectedPort.machineId}
                    portNumber={selectedPort.portNumber}
                    name={selectedPort.name}
                    rotateToken={selectedPort.rotateToken}
                    onSubmit={handleRenamePort}
                    onCancel={() => setOpen(false)}
                />
            </Dialog>

        </Box>
    );
}