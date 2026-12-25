"use client";

import { Users } from "lucide-react";
import { EmptyRows } from "@/components/admin/list/ListState";
import { Pagination } from "@/components/admin/list/Pagination";
import { SortableTh } from "@/components/admin/list/SortableTh";
import { Badge } from "@/components/ui/Badge";
import { TableCard, Td } from "@/components/ui/Table";
import { formatDate, formatMoney } from "@/lib/format";
import type { AdminCustomer, PageMeta } from "@/types/admin";

const COLUMNS = 5;

export function CustomersTable({ rows, meta }: { rows: AdminCustomer[]; meta: PageMeta }) {
  return (
    <TableCard caption="Customers">
      <thead>
        <tr>
          <SortableTh field="name" activeSort={meta.sort} activeDir={meta.dir}>Customer</SortableTh>
          <SortableTh field="email" activeSort={meta.sort} activeDir={meta.dir}>Email Address</SortableTh>
          <SortableTh field="totalBookings" activeSort={meta.sort} activeDir={meta.dir}>Total bookings</SortableTh>
          <SortableTh field="totalSpent" activeSort={meta.sort} activeDir={meta.dir}>Total spent</SortableTh>
          <SortableTh field="joinedAt" activeSort={meta.sort} activeDir={meta.dir}>Joined</SortableTh>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {rows.length === 0 && (
          <EmptyRows icon={Users} title="No customers match" colSpan={COLUMNS}>Try a different name or email.</EmptyRows>
        )}
        {rows.map((customer) => (
          <tr key={customer.id}>
            <Td>
              <span className="font-semibold">{customer.name}</span>
              {!customer.hasAccount && <span className="ml-2 align-middle"><Badge tone="neutral">Guest checkout</Badge></span>}
            </Td>
            <Td>{customer.email}</Td>
            <Td className="tabular-nums">{customer.totalBookings}</Td>
            <Td className="font-semibold tabular-nums">{formatMoney(customer.totalSpent, customer.currency)}</Td>
            <Td className="text-muted whitespace-nowrap">{formatDate(customer.joinedAt.slice(0, 10))}</Td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td colSpan={COLUMNS} className="p-0"><Pagination meta={meta} noun="customers" /></td>
        </tr>
      </tfoot>
    </TableCard>
  );
}
