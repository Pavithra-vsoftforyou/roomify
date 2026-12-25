import "server-only";
import { apiGet, type ApiResult } from "@/lib/api";
import { getSession } from "@/lib/session";
import { listQueryString, type UrlParams } from "@/lib/listQuery";
import type {
  AdminBooking,
  AdminCustomer,
  AdminHotel,
  AdminRoom,
  CityOption,
  ConflictRow,
  DashboardStats,
  InventoryResult,
  Paged,
  PricingRow,
  RoomTypeOption,
} from "@/types/admin";

/** Every admin call carries the console session's token; the backend checks the role. */
async function adminGet<T>(path: string): Promise<ApiResult<T>> {
  const session = await getSession();
  return apiGet<T>(`/admin${path}`, session?.token);
}

/** Paged endpoints return rows and meta at the top level rather than under `data`. */
async function adminPaged<T>(path: string): Promise<ApiResult<T>> {
  const session = await getSession();
  const result = await apiGet<T>(`/admin${path}`, session?.token);
  return result;
}

export const getDashboardStats = (params: UrlParams) => adminGet<DashboardStats>(`/stats${listQueryString(params)}`);
export const listHotels = (params: UrlParams) => adminPaged<Paged<AdminHotel>>(`/hotels${listQueryString(params)}`);
export const listCities = () => adminGet<CityOption[]>("/cities");
export const listRoomTypes = (hotelId?: string) => adminGet<RoomTypeOption[]>(`/room-types${hotelId ? `?hotelId=${hotelId}` : ""}`);
export const listRooms = (params: UrlParams) => adminPaged<Paged<AdminRoom>>(`/rooms${listQueryString(params)}`);
export const listBookings = (params: UrlParams) => adminPaged<Paged<AdminBooking>>(`/bookings${listQueryString(params)}`);
export const listCustomers = (params: UrlParams) => adminPaged<Paged<AdminCustomer>>(`/customers${listQueryString(params)}`);
export const listPricing = (params: UrlParams) => adminPaged<Paged<PricingRow>>(`/pricing${listQueryString(params)}`);
export const getInventory = (params: UrlParams) => adminPaged<InventoryResult>(`/inventory${listQueryString(params)}`);
export const listConflicts = (params: UrlParams) => adminPaged<Paged<ConflictRow>>(`/conflicts${listQueryString(params)}`);

/** Every hotel as a select option, for the filter bars. */
export async function hotelOptions(): Promise<{ value: string; label: string }[]> {
  const result = await listHotels({ pageSize: "100", sort: "name" });
  return result.ok ? result.data.rows.map((hotel) => ({ value: hotel.id, label: hotel.name })) : [];
}
