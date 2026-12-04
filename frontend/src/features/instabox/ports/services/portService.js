import apiClient from "../../../../api/axiosInstance";

export const getAllMachinesPorts = async () => {
    const res = await apiClient.get("/machines/ports");
    return res.data;
}


export const updateMachinesPorts = async (machineId, portNumber, name, rotateToken) => {
    const res = await apiClient.put(`/machines/${machineId}/ports`,
        {
            port: portNumber,
            name: name,
            rotateToken: rotateToken
        });
    return res.data;
}