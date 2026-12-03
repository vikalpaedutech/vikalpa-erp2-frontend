import apiClient from "../../../api/apiClient";
const base = "/inventory-management";
export const listInventory = (kind, params={}) => apiClient.get(`${base}/${kind}`, { params });
export const createInventory = (kind, data) => apiClient.post(`${base}/${kind}`, data);
export const updateInventory = (kind, id, data) => apiClient.patch(`${base}/${kind}/${id}`, data);
export const deleteInventory = (kind, id) => apiClient.delete(`${base}/${kind}/${id}`);
export const getAssignmentOptions = () => apiClient.get(`${base}/assignments/options`);
export const listAssignments = () => apiClient.get(`${base}/assignments`);
export const createAssignment = (data) => apiClient.post(`${base}/assignments`, data);
export const cancelAssignment = (id) => apiClient.patch(`${base}/assignments/${id}/cancel`);
export const listInventoryTransactions = (params={}) => apiClient.get(`${base}/transactions`, { params });

export const uploadInventoryInvoice = (file) => {
  const data = new FormData();
  data.append("invoice", file);
  return apiClient.post(`${base}/assets/upload-invoice`, data, { headers: { "Content-Type": "multipart/form-data" } });
};
export const getInventoryInvoiceUrl = (id) => apiClient.get(`${base}/assets/${id}/invoice-url`);
