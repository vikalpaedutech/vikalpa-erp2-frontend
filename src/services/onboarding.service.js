import apiClient from "../api/apiClient";

export const getOnboardingOptions = async () => {
  const response = await apiClient.get("/user-management/users/onboarding/options");
  return response.data;
};

export const getOnboardingInvitations = async () => {
  const response = await apiClient.get("/user-management/users/onboarding/invitations");
  return response.data;
};

export const sendOnboardingInvitation = async (data) => {
  const response = await apiClient.post("/user-management/users/onboarding/invitations", data);
  return response.data;
};

export const getPublicOnboardingInvitation = async (token) => {
  const response = await apiClient.get(`/auth/onboarding/${token}`);
  return response.data;
};

export const completePublicOnboarding = async (token, formData) => {
  const response = await apiClient.post(`/auth/onboarding/${token}/complete`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
};
