/**
 * Lightweight CRM record for attaching a name to a sale. Mobile only reads
 * customers (the POS checkout's optional customer picker) - creating and
 * editing them stays on tindaventory-web for now, so there's no request
 * factory here yet.
 */
export interface Customer {
  id: string;
  name: string;
  phone: string | null;
  createdAt: Date;
  updatedAt: Date;
}
