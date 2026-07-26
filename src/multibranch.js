export const BRANCHES = [
  { id: 'suc-centro', name: 'Sucursal Centro', city: 'Santiago' },
  { id: 'suc-norte', name: 'Sucursal Norte', city: 'Santiago' },
];

export const CASH_REGISTERS = [
  { id: 'caja-centro-01', branchId: 'suc-centro', name: 'Caja 01' },
  { id: 'caja-centro-02', branchId: 'suc-centro', name: 'Caja 02' },
  { id: 'caja-norte-01', branchId: 'suc-norte', name: 'Caja 01' },
];

const CONTEXT_KEY = 'punto-simple-operating-context';
const SALES_KEY = 'punto-simple-local-sales';

export const defaultContext = { branchId: 'suc-centro', registerId: 'caja-centro-01' };

export function loadOperatingContext() {
  try {
    const saved = JSON.parse(localStorage.getItem(CONTEXT_KEY));
    const branchExists = BRANCHES.some(branch => branch.id === saved?.branchId);
    const registerMatchesBranch = CASH_REGISTERS.some(register => register.id === saved?.registerId && register.branchId === saved?.branchId);
    return branchExists && registerMatchesBranch ? saved : defaultContext;
  } catch {
    return defaultContext;
  }
}

export function loadLocalSales() {
  try {
    const saved = JSON.parse(localStorage.getItem(SALES_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function saveOperatingContext(context) {
  localStorage.setItem(CONTEXT_KEY, JSON.stringify(context));
}

export function saveLocalSales(sales) {
  localStorage.setItem(SALES_KEY, JSON.stringify(sales));
}
