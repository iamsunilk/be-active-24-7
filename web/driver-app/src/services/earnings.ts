import api from "./api";

export interface DriverEarnings {
  totalRides: number;
  totalFare: number;
  commissionDue: number;
  netEarnings: number;
}

export async function getDriverEarnings(): Promise<DriverEarnings> {
  const response = await api.get("/driver/earnings");
  return response.data;
}