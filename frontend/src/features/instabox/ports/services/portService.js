import apiClient from "../../../../api/axiosInstance";

export const getAllMachinesPorts = async () => {
    const res = await apiClient.get("/machines/ports");
    return res.data;
}