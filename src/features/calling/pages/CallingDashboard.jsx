import CallingDetails from "./CallingDetails";

// Read-only reporting surface reuses the established calling-details filters,
// table, pagination and Excel export while omitting bulk upload controls.
export default function CallingDashboard() {
    return <CallingDetails dashboardMode />;
}
