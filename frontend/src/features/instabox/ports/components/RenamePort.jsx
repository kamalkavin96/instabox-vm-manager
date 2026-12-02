import React, { useState } from "react";
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    DialogActions,
    DialogContent,
    FormControlLabel,
    IconButton,
    Stack,
    Switch,
    TextField,
    Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import SettingsEthernetIcon from "@mui/icons-material/SettingsEthernet";

const RenamePort = ({
    machineId,
    portNumber,
    name = "",
    rotateToken = false,
    onSubmit,
    onCancel,
}) => {
    const [draft, setDraft] = useState({
        portNumber,
        name,
        rotateToken: Boolean(rotateToken),
    });

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setSaving(true);

        try {
            await onSubmit({
                machineId: machineId,
                portNumber: draft.portNumber,
                name: draft.name.trim(),
                rotateToken: draft.rotateToken,
            });
        } catch (err) {
            setError(err?.message || "Failed to rename port");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Box
            component="form"
            onSubmit={handleSubmit}
            sx={{
                bgcolor: "#FFFFFF",
                color: "#172B4D",
                borderTop: "3px solid #0052CC",
            }}
        >
            {/* Header */}
            <Box
                sx={{
                    px: 3,
                    py: 2,
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #DFE1E6",
                }}
            >
                <Stack direction="row" spacing={1.5} alignItems="center">
                    <Box
                        sx={{
                            width: 36,
                            height: 36,
                            borderRadius: "6px",
                            bgcolor: "#E9F2FF",
                            color: "#0052CC",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                        }}
                    >
                        <SettingsEthernetIcon fontSize="small" />
                    </Box>
                    <Box>
                        <Typography
                            variant="subtitle1"
                            sx={{
                                fontWeight: 700,
                                fontSize: "1rem",
                                lineHeight: 1.3,
                                color: "#172B4D",
                            }}
                        >
                            Rename port
                        </Typography>
                        <Typography
                            variant="body2"
                            sx={{
                                fontSize: "0.8rem",
                                color: "#5E6C84",
                                mt: 0.25,
                            }}
                        >
                            Update port display name and access token
                        </Typography>
                    </Box>
                </Stack>

                <IconButton
                    size="small"
                    onClick={onCancel}
                    disabled={saving}
                    aria-label="Close"
                    sx={{ color: "#5E6C84", mt: -0.25, mr: -0.5 }}
                >
                    <CloseIcon fontSize="small" />
                </IconButton>
            </Box>

            {/* Body */}
            <DialogContent sx={{ px: 3, py: 2.5 }}>
                <Stack spacing={2.25}>
                    {error && (
                        <Alert severity="error" sx={{ borderRadius: "4px" }}>
                            {error}
                        </Alert>
                    )}

                    <TextField
                        disabled
                        fullWidth
                        label="Port Number"
                        value={draft.portNumber ?? ""}
                        helperText="Assigned port on the target machine."
                        slotProps={{
                            input: {
                                readOnly: true,
                            },
                        }}
                        sx={{
                            "& .MuiOutlinedInput-root": {
                                borderRadius: "4px",
                                bgcolor: "#FAFBFC",
                            },
                            "& .MuiOutlinedInput-input": {
                                fontFamily: "monospace",
                                fontWeight: 600,
                                color: "#172B4D",
                            },
                            "& .MuiFormHelperText-root": {
                                mx: 0,
                                color: "#5E6C84",
                            },
                        }}
                    />

                    <TextField
                        fullWidth
                        required
                        autoFocus
                        label="Port Name"
                        placeholder="Enter port name"
                        value={draft.name}
                        disabled={saving}
                        helperText="Visible across your port cards and machine details."
                        onChange={(event) =>
                            setDraft((previous) => ({
                                ...previous,
                                name: event.target.value,
                            }))
                        }
                        sx={{
                            "& .MuiOutlinedInput-root": {
                                borderRadius: "4px",
                            },
                            "& .MuiFormHelperText-root": {
                                mx: 0,
                                color: "#5E6C84",
                            },
                        }}
                    />

                    <Box
                        sx={{
                            border: "1px solid #DFE1E6",
                            borderRadius: "4px",
                            px: 2,
                            py: 1.5,
                            bgcolor: "#FAFBFC",
                        }}
                    >
                        <FormControlLabel
                            sx={{ m: 0, width: "100%", justifyContent: "space-between" }}
                            labelPlacement="start"
                            label={
                                <Typography
                                    variant="body2"
                                    sx={{ fontWeight: 600, color: "#172B4D" }}
                                >
                                    Rotate Token
                                </Typography>
                            }
                            control={
                                <Switch
                                    size="small"
                                    checked={draft.rotateToken}
                                    disabled={saving}
                                    onChange={(event) =>
                                        setDraft((previous) => ({
                                            ...previous,
                                            rotateToken: event.target.checked,
                                        }))
                                    }
                                    sx={{
                                        "& .MuiSwitch-switchBase.Mui-checked": {
                                            color: "#0052CC",
                                        },
                                        "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                                            bgcolor: "#0052CC",
                                        },
                                    }}
                                />
                            }
                        />

                        <Typography
                            variant="caption"
                            sx={{
                                color: "#5E6C84",
                                display: "block",
                                mt: 0.5,
                                lineHeight: 1.4,
                            }}
                        >
                            Generate a new access token for this port. Existing access URLs may become invalid.
                        </Typography>
                    </Box>
                </Stack>
            </DialogContent>

            {/* Footer */}
            <DialogActions
                sx={{
                    px: 3,
                    py: 1.75,
                    justifyContent: "flex-start",
                    gap: 1,
                    borderTop: "1px solid #DFE1E6",
                }}
            >
                <Button
                    type="button"
                    variant="outlined"
                    disabled={saving}
                    onClick={onCancel}
                    sx={{
                        textTransform: "none",
                        fontWeight: 600,
                        borderRadius: "4px",
                        borderColor: "#DFE1E6",
                        color: "#172B4D",
                        bgcolor: "#FFFFFF",
                        px: 2.25,
                        "&:hover": {
                            borderColor: "#C1C7D0",
                            bgcolor: "#F4F5F7",
                        },
                    }}
                >
                    Cancel
                </Button>

                <Button
                    type="submit"
                    variant="contained"
                    disableElevation
                    disabled={saving || !draft.name.trim()}
                    startIcon={
                        saving ? <CircularProgress size={14} color="inherit" /> : null
                    }
                    sx={{
                        textTransform: "none",
                        fontWeight: 600,
                        borderRadius: "4px",
                        bgcolor: "#0052CC",
                        color: "#FFFFFF",
                        px: 2.5,
                        "&:hover": {
                            bgcolor: "#0747A6",
                        },
                    }}
                >
                    {saving ? "Saving..." : "Save"}
                </Button>
            </DialogActions>
        </Box>
    );
};

export default RenamePort;