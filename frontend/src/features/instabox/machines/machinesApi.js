import apiClient from "../../../api/axiosInstance";

const MACHINES_BASE_URL = "/instabox/machines";

export const getMachineList = async (organizationId = "") => {
    const params = organizationId ? { organizationId } : {};
    const response = await apiClient.get(MACHINES_BASE_URL, { params });
    return response.data;
};

export const getMachineById = async (id) => {
    const response = await apiClient.get(`${MACHINES_BASE_URL}/${id}`);
    return response.data;
};

export const deleteMachineById = async (id) => {
    const response = await apiClient.delete(`${MACHINES_BASE_URL}/${id}`);
    return response.data;
};

export const getMachinePorts = async (machinId) => {
    // /instabox/native/machines/m_abcdefghijklmnopqrstuvwxyz/ports'
    const response = await apiClient.get(`/instabox/native/machines/${machinId}/ports`);
    return response.data;
}

export const addMachinePorts = async (machinId, port, name) => {
    const response = await apiClient.post(`/machines/${machinId}/ports`,
        {"port": port, "name": name, "rotateToken": false}
    );
    return response.data;
}

export const deleteMachinePorts = async (machinId, port) => {
    const response = await apiClient.delete(`/machines/${machinId}/ports/${port}`);
    return response.data;
}

