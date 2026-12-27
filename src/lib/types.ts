export type Expense = {
  id: string;
  expense_date: string;
  batch_shed: string | null;
  category: string;
  description: string | null;
  quantity: number | null;
  unit: string | null;
  amount: number;
  paid_to: string | null;
  payment_method: string | null;
  created_by: string;
};
