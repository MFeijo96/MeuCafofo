import { ExpenseList } from "../../ui/ExpenseList";

export default function Revisar() {
  return <ExpenseList pendingOnly emptyText="Nada para revisar. Toque em uma despesa para alterar a categoria." />;
}
