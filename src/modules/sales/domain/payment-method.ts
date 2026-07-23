export enum PaymentMethod {
  Cash = 'cash',
  Card = 'card',
  BankTransfer = 'bank_transfer',
}

export const PAYMENT_METHODS: readonly PaymentMethod[] =
  Object.values(PaymentMethod);
